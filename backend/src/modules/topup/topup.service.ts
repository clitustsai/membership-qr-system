import { getDB, uuidv4 } from '../../db/index.js';
import { env } from '../../config/env.js';
import { sseBroker } from '../../realtime/sse.js';
import { TopupOrder, TopupPackage } from '../../types/index.js';

export class TopupService {
  private db = getDB();

  async getPackages(): Promise<TopupPackage[]> {
    return this.db.query<TopupPackage>(
      `SELECT * FROM topup_packages WHERE is_active = 1 ORDER BY amount ASC`
    );
  }

  async createTopupOrder(userId: string, packageId?: string, customAmount?: number): Promise<{
    order_code: string;
    qr_url: string;
    vietqr_url: string;
    bank_info: {
      bank_code: string;
      account_number: string;
      account_name: string;
      amount: number;
      content: string;
    };
    amount: number;
    bonus_amount: number;
    expires_at: string;
  }> {
    let amount = 0;
    let bonusAmount = 0;

    if (packageId) {
      const pkg = await this.db.queryOne<TopupPackage>(
        `SELECT * FROM topup_packages WHERE id = $1 AND is_active = 1`,
        [packageId]
      );
      if (!pkg) {
        throw new Error('Gói nạp không tồn tại hoặc đã ngưng hoạt động.');
      }
      amount = pkg.amount;
      bonusAmount = pkg.bonus_amount;
    } else if (customAmount && customAmount >= 50000) {
      amount = customAmount;
      bonusAmount = 0; // standard bonus calculation if needed
    } else {
      throw new Error('Vui lòng chọn gói nạp hoặc nhập số tiền tối thiểu 50,000 VND.');
    }

    // Generate unique order code: NAP + 6 uppercase alphanumeric
    const randomSuffix = Math.random().toString(36).substring(2, 8).toUpperCase();
    const orderCode = `NAP${randomSuffix}`;
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString(); // 15 mins expiry
    const orderId = uuidv4();

    await this.db.execute(
      `INSERT INTO topup_orders (id, order_code, user_id, package_id, amount, bonus_amount, status, payment_method, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6, 'PENDING', 'SEPAY_VIETQR', $7)`,
      [orderId, orderCode, userId, packageId || null, amount, bonusAmount, expiresAt]
    );

    // SePay Dynamic QR URL format
    const sepayQrUrl = `https://qr.sepay.vn/img?acc=${env.SEPAY_ACCOUNT_NUMBER}&bank=${env.SEPAY_BANK_CODE}&amount=${amount}&des=${orderCode}`;
    // VietQR Standard compact QR format
    const vietqrUrl = `https://img.vietqr.io/image/${env.SEPAY_BANK_CODE}-${env.SEPAY_ACCOUNT_NUMBER}-compact2.png?amount=${amount}&addInfo=${orderCode}&accountName=${encodeURIComponent(env.SEPAY_ACCOUNT_NAME)}`;

    return {
      order_code: orderCode,
      qr_url: sepayQrUrl,
      vietqr_url: vietqrUrl,
      bank_info: {
        bank_code: env.SEPAY_BANK_CODE,
        account_number: env.SEPAY_ACCOUNT_NUMBER,
        account_name: env.SEPAY_ACCOUNT_NAME,
        amount,
        content: orderCode,
      },
      amount,
      bonus_amount: bonusAmount,
      expires_at: expiresAt,
    };
  }

  async getOrderStatus(orderCode: string): Promise<TopupOrder | null> {
    const order = await this.db.queryOne<TopupOrder>(
      `SELECT * FROM topup_orders WHERE order_code = $1`,
      [orderCode]
    );
    return order;
  }

  async processSepayWebhook(payload: any): Promise<{ success: boolean; message: string; order?: any }> {
    console.log('[SePay Webhook] Received payload:', JSON.stringify(payload));

    const {
      id: sepayId,
      code,
      content,
      description,
      transferAmount,
      referenceCode,
    } = payload;

    // Search for orderCode NAP... in content, code, or description
    const fullText = `${content || ''} ${code || ''} ${description || ''}`.toUpperCase();
    const match = fullText.match(/NAP[A-Z0-9]{4,10}/);

    if (!match) {
      console.warn('[SePay Webhook] No order code matching /NAP[A-Z0-9]+/ found in payload.');
      return { success: false, message: 'No valid NAP order code found in payment reference.' };
    }

    const orderCode = match[0];

    // Find the order
    const order = await this.db.queryOne<TopupOrder>(
      `SELECT * FROM topup_orders WHERE order_code = $1`,
      [orderCode]
    );

    if (!order) {
      console.warn(`[SePay Webhook] Order code not found in database: ${orderCode}`);
      return { success: false, message: `Order code ${orderCode} not found.` };
    }

    // IDEMPOTENCY CHECK: If already COMPLETED, return success immediately without double crediting!
    if (order.status === 'COMPLETED') {
      console.log(`[SePay Webhook] Order ${orderCode} is already completed. Idempotent return.`);
      return { success: true, message: 'Order already completed (idempotent)', order };
    }

    // Verify transfer amount
    const paidAmount = Number(transferAmount || payload.amount || 0);
    if (paidAmount < order.amount) {
      console.warn(`[SePay Webhook] Insufficient transfer amount for ${orderCode}: expected ${order.amount}, received ${paidAmount}`);
      return { success: false, message: `Transfer amount ${paidAmount} is less than required order amount ${order.amount}.` };
    }

    // Atomic transaction for wallet credit & ledger entry
    const completedAt = new Date().toISOString();
    const sepayRef = sepayId ? String(sepayId) : (referenceCode || 'SEPAY_MANUAL');

    const result = await this.db.transaction(async (tx) => {
      // 1. Mark order COMPLETED
      await tx.execute(
        `UPDATE topup_orders 
         SET status = 'COMPLETED', completed_at = $1, sepay_reference = $2 
         WHERE id = $3`,
        [completedAt, sepayRef, order.id]
      );

      // 2. Fetch and lock wallet
      let wallet = await tx.queryOne(
        `SELECT * FROM member_wallets WHERE user_id = $1`,
        [order.user_id]
      );

      if (!wallet) {
        const walletId = uuidv4();
        await tx.execute(
          `INSERT INTO member_wallets (id, user_id, balance, promotional_balance, status)
           VALUES ($1, $2, 0, 0, 'ACTIVE')`,
          [walletId, order.user_id]
        );
        wallet = await tx.queryOne(`SELECT * FROM member_wallets WHERE id = $1`, [walletId]);
      }

      const newBalance = Number(wallet.balance) + Number(order.amount);
      const newPromotional = Number(wallet.promotional_balance) + Number(order.bonus_amount);

      // 3. Update wallet balance
      await tx.execute(
        `UPDATE member_wallets 
         SET balance = $1, promotional_balance = $2, updated_at = $3 
         WHERE id = $4`,
        [newBalance, newPromotional, completedAt, wallet.id]
      );

      // 4. Record Immutable Ledger Entry
      const ledgerId = uuidv4();
      await tx.execute(
        `INSERT INTO wallet_ledger_entries 
         (id, wallet_id, entry_type, amount, promotional_amount, balance_after, promotional_after, reference_type, reference_id, description, created_at)
         VALUES ($1, $2, 'CREDIT', $3, $4, $5, $6, 'TOPUP', $7, $8, $9)`,
        [
          ledgerId,
          wallet.id,
          order.amount,
          order.bonus_amount,
          newBalance,
          newPromotional,
          order.id,
          `Nạp tiền SePay VietQR [Mã: ${order.order_code}]`,
          completedAt,
        ]
      );

      return {
        order_code: order.order_code,
        amount: order.amount,
        bonus_amount: order.bonus_amount,
        balance_after: newBalance,
        promotional_after: newPromotional,
      };
    });

    console.log(`[SePay Webhook] Order ${orderCode} processed successfully. Client wallet credited.`);

    // 5. Notify Realtime Client via SSE
    sseBroker.emitTopupSuccess(orderCode, {
      status: 'COMPLETED',
      order_code: orderCode,
      amount: order.amount,
      bonus_amount: order.bonus_amount,
      completed_at: completedAt,
    });

    return {
      success: true,
      message: 'Processed successfully',
      order: result,
    };
  }
}
