import { Router, Request, Response, NextFunction } from 'express';
import { getDB, uuidv4 } from '../../db/index.js';
import { authenticateJwt, requireRoles } from '../../middleware/auth.js';
import { AuthenticatedRequest } from '../../middleware/auth.js';

const router = Router();
const db = getDB();

// ── PUBLIC: Get menu items for a merchant/branch (mobile app) ──────────────
router.get('/public/:merchantId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { merchantId } = req.params;
    const { branch_id } = req.query;
    let sql = `SELECT * FROM merchant_menu_items WHERE merchant_id = $1 AND is_active = 1`;
    const params: any[] = [merchantId];
    if (branch_id) { sql += ` AND (branch_id = $2 OR branch_id IS NULL)`; params.push(branch_id); }
    sql += ` ORDER BY sort_order ASC, created_at ASC`;
    const items = await db.query(sql, params);
    res.json({ success: true, data: items });
  } catch (err) { next(err); }
});

// ── PUBLIC: Get menu by branch QR token ───────────────────────────────────
router.get('/by-token/:token', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { token } = req.params;
    const branch = await db.queryOne(`SELECT id, merchant_id, name FROM branches WHERE counter_qr_token = $1`, [token]);
    if (!branch) { res.json({ success: true, data: [] }); return; }
    const items = await db.query(
      `SELECT * FROM merchant_menu_items WHERE merchant_id = $1 AND (branch_id = $2 OR branch_id IS NULL) AND is_active = 1 ORDER BY sort_order ASC, created_at ASC`,
      [branch.merchant_id, branch.id]
    );
    res.json({ success: true, data: items, branch });
  } catch (err) { next(err); }
});

// ── MERCHANT PORTAL: Register merchant user ────────────────────────────────
router.post('/portal/register', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password, merchant_name, full_name, phone } = req.body;
    if (!email || !password || !merchant_name) {
      res.status(400).json({ success: false, error: 'Email, mật khẩu và tên cơ sở là bắt buộc.' }); return;
    }
    const cleanEmail = email.trim().toLowerCase();
    const existing = await db.queryOne(`SELECT id FROM users WHERE email = $1`, [cleanEmail]);
    if (existing) { res.status(400).json({ success: false, error: 'Email này đã được sử dụng.' }); return; }

    // Create user
    const userId = uuidv4();
    await db.execute(
      `INSERT INTO users (id, email, full_name, phone, preferred_locale, status, pin_hash) VALUES ($1,$2,$3,$4,'vi','ACTIVE',$5)`,
      [userId, cleanEmail, (full_name || merchant_name).trim(), phone || null, password]
    );

    // Create merchant
    const merchantId = uuidv4();
    // Map biz_type to category
    const { biz_type } = req.body;
    let categoryId: string | null = null;
    if (biz_type) {
      const catMap: Record<string, string> = { restaurant: 'RESTAURANT', ktv: 'KTV', spa: 'MASSAGE', other: '' };
      const catCode = catMap[biz_type] || '';
      if (catCode) {
        const cat = await db.queryOne(`SELECT id FROM categories WHERE code = $1`, [catCode]);
        categoryId = cat?.id || null;
      }
    }
    const coverImages: Record<string, string> = {
      restaurant: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80',
      ktv: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=800&q=80',
      spa: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80',
      other: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=800&q=80',
    };
    const coverImage = coverImages[biz_type || 'other'] || coverImages.other;
    await db.execute(
      `INSERT INTO merchants (id, name, translations, status, category_id, cover_image) VALUES ($1,$2,$3,'ACTIVE',$4,$5)`,
      [merchantId, merchant_name.trim(), JSON.stringify({ vi: merchant_name.trim(), en: merchant_name.trim(), zh: merchant_name.trim() }), categoryId, coverImage]
    );

    // Create branch
    const branchId = uuidv4();
    const qrToken = `BRANCH_QR:${merchantId.substring(0, 8)}`;
    await db.execute(
      `INSERT INTO branches (id, merchant_id, name, counter_qr_token, is_active) VALUES ($1,$2,$3,$4,1)`,
      [branchId, merchantId, merchant_name.trim(), qrToken]
    );

    // Assign MERCHANT_OWNER role
    await db.execute(
      `INSERT INTO role_assignments (id, user_id, role, merchant_id, branch_id) VALUES ($1,$2,'MERCHANT_OWNER',$3,$4)`,
      [uuidv4(), userId, merchantId, branchId]
    );

    res.json({ success: true, data: { userId, merchantId, branchId, qrToken, message: 'Đăng ký thành công! Vui lòng đăng nhập.' } });
  } catch (err) { next(err); }
});

// ── MERCHANT PORTAL: Login ─────────────────────────────────────────────────
router.post('/portal/login', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) { res.status(400).json({ success: false, error: 'Email và mật khẩu là bắt buộc.' }); return; }
    const cleanEmail = email.trim().toLowerCase();
    const user = await db.queryOne(`SELECT * FROM users WHERE email = $1`, [cleanEmail]);
    if (!user) { res.status(401).json({ success: false, error: 'Email hoặc mật khẩu không đúng.' }); return; }
    if (user.pin_hash !== password) { res.status(401).json({ success: false, error: 'Email hoặc mật khẩu không đúng.' }); return; }

    const role = await db.queryOne(
      `SELECT ra.*, m.name as merchant_name, b.name as branch_name, b.counter_qr_token
       FROM role_assignments ra
       LEFT JOIN merchants m ON ra.merchant_id = m.id
       LEFT JOIN branches b ON ra.branch_id = b.id
       WHERE ra.user_id = $1 AND ra.role = 'MERCHANT_OWNER' LIMIT 1`,
      [user.id]
    );
    if (!role) { res.status(403).json({ success: false, error: 'Tài khoản không có quyền chủ cơ sở.' }); return; }

    // Simple token: base64 encode userId:merchantId:timestamp
    const tokenData = Buffer.from(`${user.id}:${role.merchant_id}:${role.branch_id}:${Date.now()}`).toString('base64');
    res.json({ success: true, data: { token: tokenData, userId: user.id, merchantId: role.merchant_id, branchId: role.branch_id, merchantName: role.merchant_name, branchName: role.branch_name, qrToken: role.counter_qr_token, fullName: user.full_name } });
  } catch (err) { next(err); }
});

// ── MERCHANT PORTAL: Menu CRUD (simple token auth) ──────────────────────────
function verifyMerchantToken(req: Request, res: Response): { userId: string; merchantId: string; branchId: string } | null {
  const auth = req.headers.authorization || '';
  const token = auth.replace('Bearer ', '');
  if (!token) { res.status(401).json({ success: false, error: 'Chưa đăng nhập.' }); return null; }
  try {
    const decoded = Buffer.from(token, 'base64').toString('utf-8');
    const [userId, merchantId, branchId] = decoded.split(':');
    if (!userId || !merchantId) { res.status(401).json({ success: false, error: 'Token không hợp lệ.' }); return null; }
    return { userId, merchantId, branchId };
  } catch { res.status(401).json({ success: false, error: 'Token không hợp lệ.' }); return null; }
}

router.get('/portal/menu', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const auth = verifyMerchantToken(req, res);
    if (!auth) return;
    const items = await db.query(`SELECT * FROM merchant_menu_items WHERE merchant_id = $1 ORDER BY sort_order ASC, created_at ASC`, [auth.merchantId]);
    res.json({ success: true, data: items });
  } catch (err) { next(err); }
});

router.post('/portal/menu', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const auth = verifyMerchantToken(req, res);
    if (!auth) return;
    const { name, price, unit, category, description, sort_order } = req.body;
    if (!name || price === undefined) { res.status(400).json({ success: false, error: 'Tên và giá là bắt buộc.' }); return; }
    const id = uuidv4();
    const now = new Date().toISOString();
    await db.execute(
      `INSERT INTO merchant_menu_items (id, merchant_id, branch_id, name, description, price, unit, category, is_active, sort_order, created_at, updated_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,1,$9,$10,$10)`,
      [id, auth.merchantId, auth.branchId || null, name.trim(), description || '', Number(price), unit || '', category || '', Number(sort_order || 0), now]
    );
    const created = await db.queryOne(`SELECT * FROM merchant_menu_items WHERE id = $1`, [id]);
    res.json({ success: true, data: created });
  } catch (err) { next(err); }
});

router.patch('/portal/menu/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const auth = verifyMerchantToken(req, res);
    if (!auth) return;
    const item = await db.queryOne(`SELECT * FROM merchant_menu_items WHERE id = $1 AND merchant_id = $2`, [req.params.id, auth.merchantId]);
    if (!item) { res.status(404).json({ success: false, error: 'Không tìm thấy.' }); return; }
    const { name, price, unit, category, description, is_active, sort_order } = req.body;
    const now = new Date().toISOString();
    await db.execute(
      `UPDATE merchant_menu_items SET name=$1, price=$2, unit=$3, category=$4, description=$5, is_active=$6, sort_order=$7, updated_at=$8 WHERE id=$9`,
      [name ?? item.name, price !== undefined ? Number(price) : item.price, unit ?? item.unit, category ?? item.category, description ?? item.description, is_active !== undefined ? (is_active ? 1 : 0) : item.is_active, sort_order !== undefined ? Number(sort_order) : item.sort_order, now, item.id]
    );
    const updated = await db.queryOne(`SELECT * FROM merchant_menu_items WHERE id = $1`, [item.id]);
    res.json({ success: true, data: updated });
  } catch (err) { next(err); }
});

router.delete('/portal/menu/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const auth = verifyMerchantToken(req, res);
    if (!auth) return;
    const item = await db.queryOne(`SELECT id FROM merchant_menu_items WHERE id = $1 AND merchant_id = $2`, [req.params.id, auth.merchantId]);
    if (!item) { res.status(404).json({ success: false, error: 'Không tìm thấy.' }); return; }
    await db.execute(`DELETE FROM merchant_menu_items WHERE id = $1`, [item.id]);
    res.json({ success: true, data: { deleted: true } });
  } catch (err) { next(err); }
});

// ── Merchant Portal: Withdraw request ─────────────────────────────────────
router.post('/portal/withdraw', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const auth = verifyMerchantToken(req, res);
    if (!auth) return;
    const { bank_name, bank_account, amount } = req.body;
    if (!bank_name || !bank_account || !amount) {
      res.status(400).json({ success: false, error: 'Thiếu thông tin rút tiền.' }); return;
    }
    const id = uuidv4();
    const now = new Date().toISOString();
    await db.execute(
      `INSERT INTO withdraw_requests (id, merchant_id, requested_by, amount, bank_name, bank_account, status, created_at, updated_at) VALUES ($1,$2,$3,$4,$5,$6,'PENDING',$7,$7)`,
      [id, auth.merchantId, auth.userId, Number(amount), bank_name, bank_account, now]
    );
    res.json({ success: true, data: { id, status: 'PENDING' } });
  } catch (err) { next(err); }
});

router.get('/portal/withdrawals', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const auth = verifyMerchantToken(req, res);
    if (!auth) return;
    const items = await db.query(
      `SELECT * FROM withdraw_requests WHERE merchant_id = $1 ORDER BY created_at DESC LIMIT 20`,
      [auth.merchantId]
    );
    res.json({ success: true, data: items });
  } catch (err) { next(err); }
});

export default router;
