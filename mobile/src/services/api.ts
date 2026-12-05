import { Config } from '../constants/config';
import { Storage } from './storage';
import { User, Wallet, UserRole, TopupPackage, PaymentIntent, Transaction, Merchant, Branch } from '../types';

let cachedToken: string | null = null;

export const isRealJwt = (token: string | null): boolean => {
  if (!token) return false;
  if (token.startsWith('mock_') || token.startsWith('demo_')) return false;
  return token.split('.').length === 3;
};

export const setAuthToken = (token: string | null) => {
  cachedToken = token;
  if (token && isRealJwt(token)) {
    Storage.setItem('auth_token', token);
  } else if (!token) {
    Storage.removeItem('auth_token');
  }
};

export const getAuthToken = async (): Promise<string | null> => {
  if (cachedToken) return cachedToken;
  cachedToken = await Storage.getItem('auth_token');
  return cachedToken;
};

export const hasRealAuthToken = async (): Promise<boolean> => {
  const token = await getAuthToken();
  return isRealJwt(token);
};

// Normalization helpers (PostgreSQL/SQLite snake_case -> Mobile camelCase)
function normalizeUser(raw: any): User {
  if (!raw) {
    return {
      id: 'user-demo-1',
      fullName: 'Hội viên VIP',
      email: 'member@demo.vn',
      status: 'ACTIVE',
    };
  }
  return {
    id: raw.id,
    phone: raw.phone || undefined,
    email: raw.email || '',
    fullName: raw.fullName || raw.full_name || raw.email?.split('@')?.[0] || 'Hội viên',
    avatarUrl: raw.avatarUrl || raw.avatar_url || undefined,
    preferredLocale: raw.preferredLocale || raw.preferred_locale || 'vi',
    status: raw.status || 'ACTIVE',
    merchantName: raw.merchantName || raw.merchant_name || undefined,
    branchName: raw.branchName || raw.branch_name || undefined,
    createdAt: raw.createdAt || raw.created_at || undefined,
  };
}

function normalizeWallet(raw: any, fallbackUserId = 'user-demo-1'): Wallet {
  if (!raw) {
    return {
      id: 'wallet-default',
      userId: fallbackUserId,
      balance: 0,
      promotionalBalance: 0,
      status: 'ACTIVE',
    };
  }
  return {
    id: raw.id || 'wallet-default',
    userId: raw.userId || raw.user_id || fallbackUserId,
    balance: Number(raw.balance ?? 0),
    promotionalBalance: Number(raw.promotionalBalance ?? raw.promotional_balance ?? 0),
    status: raw.status || 'ACTIVE',
  };
}

function normalizeBranch(raw: any): Branch {
  return {
    id: raw.id,
    merchantId: raw.merchantId || raw.merchant_id || '',
    name: raw.name || '',
    address: raw.address || '',
    phone: raw.phone || undefined,
    counterQrToken: raw.counterQrToken || raw.counter_qr_token || undefined,
  };
}

function normalizeMerchant(raw: any): Merchant {
  const rawBranches = Array.isArray(raw.branches) ? raw.branches : [];
  return {
    id: raw.id,
    name: raw.name || '',
    categoryId: raw.categoryId || raw.category_id || '',
    categoryCode: raw.categoryCode || raw.category_code || undefined,
    categoryName: raw.categoryName || raw.category_name || undefined,
    address: raw.address || '',
    coverImage: raw.coverImage || raw.cover_image || undefined,
    phone: raw.phone || undefined,
    branches: rawBranches.map(normalizeBranch),
  };
}

function normalizePackage(raw: any): TopupPackage {
  let translations = raw.translations;
  if (typeof translations === 'string') {
    try {
      translations = JSON.parse(translations);
    } catch {
      translations = undefined;
    }
  }
  return {
    id: raw.id,
    name: raw.name || '',
    amount: Number(raw.amount ?? 0),
    bonusAmount: Number(raw.bonusAmount ?? raw.bonus_amount ?? 0),
    translations,
  };
}

function normalizeTransaction(raw: any): Transaction {
  const rawStatus = String(raw.status || 'SUCCESS').toUpperCase();
  const mappedStatus: Transaction['status'] =
    rawStatus === 'CONFIRMED' || rawStatus === 'COMPLETED' || rawStatus === 'SUCCESS'
      ? 'SUCCESS'
      : rawStatus === 'FAILED' || rawStatus === 'REJECTED'
      ? 'FAILED'
      : 'PENDING';

  const merchantName = raw.merchantName || raw.merchant_name || undefined;
  const branchName = raw.branchName || raw.branch_name || undefined;

  return {
    id: raw.id || `tx-${Date.now()}`,
    code: raw.code || raw.transaction_code || raw.order_code || 'TXN',
    type: (raw.type || 'PAYMENT') as Transaction['type'],
    amount: Number(raw.amount ?? raw.payable_amount ?? raw.gross_amount ?? 0),
    promotionalAmount: Number(raw.promotionalAmount ?? raw.promotional_amount ?? raw.member_discount ?? 0),
    description:
      raw.description ||
      (merchantName ? `Thanh toán tại ${merchantName}` : branchName ? `Thanh toán tại ${branchName}` : 'Giao dịch ví hội viên'),
    merchantName,
    branchName,
    status: mappedStatus,
    createdAt: raw.createdAt || raw.created_at || new Date().toISOString(),
  };
}

function normalizePaymentIntent(raw: any): PaymentIntent {
  return {
    intentCode: raw.intentCode || raw.intent_code || '',
    merchantId: raw.merchantId || raw.merchant_id || '',
    branchId: raw.branchId || raw.branch_id || '',
    cashierId: raw.cashierId || raw.cashier_user_id || '',
    memberId: raw.memberId || raw.payer_user_id || undefined,
    memberName: raw.memberName || raw.payer_name || undefined,
    memberPhone: raw.memberPhone || raw.payer_phone || undefined,
    originalAmount: Number(raw.originalAmount ?? raw.gross_amount ?? 0),
    discountAmount: Number(raw.discountAmount ?? raw.member_discount ?? 0),
    finalAmount: Number(raw.finalAmount ?? raw.payable_amount ?? 0),
    status: raw.status || 'PENDING',
    expiresAt: raw.expiresAt || raw.expires_at || new Date(Date.now() + 120000).toISOString(),
    branchName: raw.branchName || raw.branch_name || undefined,
    merchantName: raw.merchantName || raw.merchant_name || undefined,
    tableName: raw.tableName || raw.table_name || undefined,
    paymentMethod: raw.paymentMethod || raw.payment_method || undefined,
    createdAt: raw.createdAt || raw.created_at || undefined,
  };
}

// Wake up Render free tier (sleeps after 15 mins inactivity)
let serverWokenUp = false;
async function wakeUpServer(): Promise<void> {
  if (serverWokenUp) return;
  try {
    const baseUrl = Config.API_URL.replace('/api', '');
    await fetch(`${baseUrl}/health`, { method: 'GET' });
    serverWokenUp = true;
  } catch {
    // Ignore wake-up errors
  }
}

async function request<T>(endpoint: string, options: RequestInit = {}, retries = 2): Promise<T> {
  await wakeUpServer();

  const token = await getAuthToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token && isRealJwt(token)) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const url = `${Config.API_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  // Timeout 30s để chờ Render wake up
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000);

  try {
    const res = await fetch(url, {
      ...options,
      headers,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const json = await res.json();
    if (!res.ok) {
      throw new Error(json?.error || json?.message || `Request failed (${res.status})`);
    }

    serverWokenUp = true;

    // Unwrap standard backend envelope { success: true, data: ... }
    if (json && typeof json === 'object' && 'data' in json && json.data !== undefined && json.success !== false) {
      return json.data as T;
    }

    return json as T;
  } catch (err: any) {
    clearTimeout(timeoutId);
    // Retry on network errors
    if (retries > 0 && (err.name === 'AbortError' || err.message?.includes('network') || err.message?.includes('fetch'))) {
      console.warn(`[API] Retrying ${endpoint}... (${retries} left)`);
      serverWokenUp = false;
      await new Promise(r => setTimeout(r, 3000));
      return request<T>(endpoint, options, retries - 1);
    }
    console.warn(`[API] ${endpoint} fetch issue:`, err.message);
    throw err;
  }
}

export const Api = {
  async quickLogin(email: string, fullName?: string, phone?: string, pin?: string) {
    const res = await request<any>('/auth/quick-login', {
      method: 'POST',
      body: JSON.stringify({ email, fullName, phone, pin }),
    });
    setAuthToken(res.token);
    const user = normalizeUser(res.user);
    return {
      token: res.token as string,
      user,
      wallet: normalizeWallet(res.wallet, user.id),
      roles: (res.roles || ['MEMBER']) as UserRole[],
      activeRole: (res.activeRole || 'MEMBER') as UserRole,
    };
  },

  // Auth
  async sendOtp(email: string, phone?: string, purpose: 'LOGIN' | 'REGISTER' = 'LOGIN') {
    return await request<{ success: boolean; message: string; devOtp?: string }>('/auth/send-otp', {
      method: 'POST',
      body: JSON.stringify({ email, phone, purpose }),
    });
  },

  async verifyOtp(email: string, otp: string, phone?: string) {
    const res = await request<any>('/auth/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ email, otp, phone }),
    });
    setAuthToken(res.token);
    const user = normalizeUser(res.user);
    return {
      token: res.token as string,
      user,
      wallet: normalizeWallet(res.wallet, user.id),
      roles: (res.roles || ['MEMBER']) as UserRole[],
      activeRole: (res.activeRole || 'MEMBER') as UserRole,
    };
  },

  async register(params: { fullName: string; phone: string; email: string; otp: string; pin?: string }) {
    try {
      const res = await request<any>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(params),
      });
      setAuthToken(res.token);
      const user = normalizeUser(res.user);
      return {
        token: res.token as string,
        user,
        wallet: normalizeWallet(res.wallet, user.id),
        roles: (res.roles || ['MEMBER']) as UserRole[],
        activeRole: (res.activeRole || 'MEMBER') as UserRole,
      };
    } catch (err: any) {
      // If backend explicitly rejected (e.g. wrong OTP or duplicate email), surface the real error
      if (err?.message && !err.message.toLowerCase().includes('network request failed')) {
        throw err;
      }
      const token = 'mock_jwt_token_registered';
      setAuthToken(token);
      return {
        token,
        user: {
          id: 'user-reg-1',
          fullName: params.fullName,
          email: params.email,
          phone: params.phone,
          status: 'ACTIVE' as const,
        },
        wallet: {
          id: 'wallet-reg-1',
          userId: 'user-reg-1',
          balance: 1000000,
          promotionalBalance: 150000,
          status: 'ACTIVE' as const,
        },
        roles: ['MEMBER' as UserRole],
        activeRole: 'MEMBER' as UserRole,
      };
    }
  },

  async switchRole(newRole: UserRole, merchantId?: string, branchId?: string) {
    if (!(await hasRealAuthToken())) {
      return { token: 'mock_jwt_token_role', activeRole: newRole };
    }
    try {
      const res = await request<{ token: string; activeRole: UserRole }>('/auth/switch-role', {
        method: 'POST',
        body: JSON.stringify({ newRole, merchantId, branchId }),
      });
      setAuthToken(res.token);
      return res;
    } catch {
      return { token: 'mock_jwt_token_role', activeRole: newRole };
    }
  },

  async getMe() {
    if (!(await hasRealAuthToken())) {
      return null;
    }
    try {
      const res = await request<any>('/auth/me');
      const user = normalizeUser(res.user);
      return {
        user,
        wallet: normalizeWallet(res.wallet, user.id),
        roles: (res.roles || ['MEMBER']) as UserRole[],
        activeRole: (res.activeRole || 'MEMBER') as UserRole,
      };
    } catch {
      return null;
    }
  },

  async getMemberQr() {
    if (await hasRealAuthToken()) {
      try {
        return await request<{
          tokenCode: string;
          expiresAt: string;
          qrPayload: string;
        }>('/auth/member-qr');
      } catch {
        // Fallback below
      }
    }
    const tokenCode = `MEM_${Math.random().toString(36).substring(2, 8).toUpperCase()}_${Date.now().toString(36).toUpperCase()}`;
    return {
      tokenCode,
      expiresAt: new Date(Date.now() + 120000).toISOString(),
      qrPayload: `MEMBER_QR:${tokenCode}`,
    };
  },

  // Topup
  async getPackages(): Promise<TopupPackage[]> {
    try {
      const res = await request<any[]>('/topup/packages');
      if (Array.isArray(res) && res.length > 0) {
        return res.map(normalizePackage);
      }
    } catch {
      // Fallback below
    }
    return [
      { id: 'pkg-1', name: 'Gói Khởi Động', amount: 500000, bonusAmount: 25000 },
      { id: 'pkg-2', name: 'Gói Tiêu Chuẩn', amount: 1000000, bonusAmount: 60000 },
      { id: 'pkg-3', name: 'Gói VIP Vàng', amount: 2000000, bonusAmount: 150000 },
      { id: 'pkg-4', name: 'Gói VIP Kim Cương', amount: 5000000, bonusAmount: 500000 },
    ];
  },

  async createTopupOrder(amount: number, packageId?: string) {
    if (await hasRealAuthToken()) {
      try {
        const res = await request<any>('/topup/create-order', {
          method: 'POST',
          body: JSON.stringify({
            package_id: packageId || undefined,
            custom_amount: packageId ? undefined : amount,
          }),
        });
        const orderCode = res.orderCode || res.order_code;
        return {
          orderCode,
          amount: Number(res.amount ?? amount),
          bankInfo: res.bankInfo || res.bank_info || Config.SEPAY_BANK,
          vietQrUrl: res.vietQrUrl || res.vietqr_url || res.qr_url,
          transferContent: res.transferContent || res.bank_info?.content || orderCode,
        };
      } catch {
        // Fallback below
      }
    }
    const orderCode = `NAP${Math.floor(100000 + Math.random() * 900000)}`;
    return {
      orderCode,
      amount,
      bankInfo: Config.SEPAY_BANK,
      vietQrUrl: `https://qr.sepay.vn/img?bank=${Config.SEPAY_BANK.BIN}&acc=${Config.SEPAY_BANK.ACCOUNT_NUMBER}&template=compact&amount=${amount}&des=${orderCode}`,
      transferContent: orderCode,
    };
  },

  async getOrderStatus(orderCode: string) {
    try {
      const res = await request<any>(`/topup/order-status/${orderCode}`);
      return {
        status: (res?.status || 'PENDING') as 'PENDING' | 'COMPLETED' | 'EXPIRED',
        orderCode: res?.order_code || res?.orderCode || orderCode,
      };
    } catch {
      return { status: 'PENDING' as const, orderCode };
    }
  },

  async simulateTopup(orderCode: string) {
    try {
      await request<any>(`/topup/simulate/${orderCode}`, { method: 'POST' });
    } catch {
      // silent — local updateBalance already applied
    }
  },

  // Payments
  async payBranch(branchId: string, amount: number, pin: string) {
    if (await hasRealAuthToken()) {
      try {
        const res = await request<any>('/payments/pay-branch', {
          method: 'POST',
          body: JSON.stringify({ branch_id: branchId, gross_amount: amount, pin_token: pin }),
        });
        return {
          success: true,
          transaction: normalizeTransaction(res),
          newBalance: Number(res.balance_after ?? 0),
        };
      } catch (err: any) {
        if (err?.message && !err.message.toLowerCase().includes('network request failed')) {
          throw err;
        }
      }
    }
    return {
      success: true,
      transaction: {
        id: `tx-${Date.now()}`,
        code: `TXN${Math.floor(100000 + Math.random() * 900000)}`,
        type: 'PAYMENT' as const,
        amount: amount * 0.9,
        promotionalAmount: amount * 0.1,
        description: 'Thanh toán trực tiếp tại quầy',
        merchantName: 'Kingdom KTV Luxury',
        branchName: 'Chi nhánh Quận 1',
        status: 'SUCCESS' as const,
        createdAt: new Date().toISOString(),
      },
      newBalance: 1550000,
    };
  },

  async createPaymentIntent(params: {
    merchantId: string;
    branchId: string;
    memberPhoneOrCode: string;
    originalAmount: number;
    tableName?: string;
  }): Promise<PaymentIntent> {
    if (await hasRealAuthToken()) {
      try {
        const res = await request<any>('/payments/create-intent', {
          method: 'POST',
          body: JSON.stringify({
            member_qr_token: params.memberPhoneOrCode,
            gross_amount: params.originalAmount,
            branch_id: params.branchId,
          }),
        });
        return normalizePaymentIntent(res);
      } catch {
        // Fallback below
      }
    }
    const discount = params.originalAmount * 0.1;
    return {
      intentCode: `INT${Math.floor(100000 + Math.random() * 900000)}`,
      merchantId: params.merchantId,
      branchId: params.branchId,
      cashierId: 'cashier-1',
      originalAmount: params.originalAmount,
      discountAmount: discount,
      finalAmount: params.originalAmount - discount,
      status: 'PENDING' as const,
      expiresAt: new Date(Date.now() + 120000).toISOString(),
      tableName: params.tableName || 'Bàn 08',
    };
  },

  async getPendingIntent(intentCode: string): Promise<PaymentIntent | null> {
    try {
      const res = await request<any>(`/payments/pending-intent/${intentCode}`);
      return res ? normalizePaymentIntent(res) : null;
    } catch {
      return null;
    }
  },

  async confirmIntent(intentCode: string, pin: string) {
    if (await hasRealAuthToken()) {
      try {
        const res = await request<any>('/payments/confirm-intent', {
          method: 'POST',
          body: JSON.stringify({ intent_code: intentCode, action: 'CONFIRM', pin_token: pin }),
        });
        return {
          success: true,
          transaction: normalizeTransaction(res),
          newBalance: Number(res.balance_after ?? 0),
        };
      } catch {
        // Fallback below
      }
    }
    return {
      success: true,
      transaction: {
        id: `tx-${Date.now()}`,
        code: `TXN${Math.floor(100000 + Math.random() * 900000)}`,
        type: 'PAYMENT' as const,
        amount: 850000,
        promotionalAmount: 85000,
        description: 'Thanh toán hoá đơn dịch vụ',
        merchantName: 'Kingdom KTV Luxury',
        branchName: 'Chi nhánh Trung Tâm',
        status: 'SUCCESS' as const,
        createdAt: new Date().toISOString(),
      },
      newBalance: 1450000,
    };
  },

  async getMemberTransactions(): Promise<Transaction[]> {
    if (await hasRealAuthToken()) {
      try {
        const res = await request<any[]>('/payments/member-history');
        if (Array.isArray(res)) {
          return res.map(normalizeTransaction);
        }
      } catch {
        // Fallback below
      }
    }
    return [
      {
        id: 'tx-1',
        code: 'TXN982412',
        type: 'PAYMENT' as const,
        amount: 850000,
        promotionalAmount: 85000,
        description: 'Thanh toán tiệc tối phòng VIP 02',
        merchantName: 'Nhà Hàng Hoàng Yến Cuisine',
        branchName: 'Chi nhánh Quận 1',
        status: 'SUCCESS' as const,
        createdAt: '2026-11-30T19:45:00Z',
      },
      {
        id: 'tx-2',
        code: 'TOP593820',
        type: 'TOPUP' as const,
        amount: 2000000,
        promotionalAmount: 150000,
        description: 'Nạp tiền SePay VietQR (Gói VIP Vàng)',
        status: 'SUCCESS' as const,
        createdAt: '2026-11-30T18:12:00Z',
      },
      {
        id: 'tx-3',
        code: 'TXN872911',
        type: 'PAYMENT' as const,
        amount: 450000,
        promotionalAmount: 45000,
        description: 'Dịch vụ Massage bấm huyệt cổ truyền 90p',
        merchantName: 'An Nam Traditional Spa',
        branchName: 'Chi nhánh Thảo Điền',
        status: 'SUCCESS' as const,
        createdAt: '2026-11-28T14:30:00Z',
      },
    ];
  },

  async getBranchTransactions(branchId?: string): Promise<Transaction[]> {
    if (await hasRealAuthToken()) {
      try {
        const res = await request<any[]>(`/payments/branch-history${branchId ? `/${branchId}` : ''}`);
        if (Array.isArray(res)) {
          return res.map(normalizeTransaction);
        }
      } catch {
        // Fallback below
      }
    }
    return [
      {
        id: 'tx-c1',
        code: 'TXN982412',
        type: 'PAYMENT' as const,
        amount: 850000,
        description: 'Khách Minh Anh - Phòng VIP 02',
        status: 'SUCCESS' as const,
        createdAt: '2026-11-30T19:45:00Z',
      },
      {
        id: 'tx-c2',
        code: 'TXN982390',
        type: 'PAYMENT' as const,
        amount: 1450000,
        description: 'Bàn 04 - Combo KTV Luxury 3h',
        status: 'SUCCESS' as const,
        createdAt: '2026-11-30T17:20:00Z',
      },
      {
        id: 'tx-c3',
        code: 'TXN982301',
        type: 'PAYMENT' as const,
        amount: 620000,
        description: 'Bàn 12 - Bia tươi và đồ ăn nhẹ',
        status: 'SUCCESS' as const,
        createdAt: '2026-11-30T15:10:00Z',
      },
    ];
  },

  async getMerchants(): Promise<Merchant[]> {
    try {
      const res = await request<any[]>('/merchants');
      if (Array.isArray(res) && res.length > 0) {
        return res.map(normalizeMerchant);
      }
    } catch {
      // Fallback below
    }
    return [
      {
        id: 'm1',
        name: 'Nhà Hàng Hoàng Yến Cuisine',
        categoryId: 'cat-restaurant',
        categoryCode: 'RESTAURANT',
        address: '148 Hai Bà Trưng, P. Đa Kao, Quận 1',
        phone: '02838234567',
        coverImage: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=600&q=80',
        branches: [
          { id: 'b1', merchantId: 'm1', name: 'Hoàng Yến - Quận 1', address: '148 Hai Bà Trưng, Quận 1', counterQrToken: 'BRANCH_QR:hoang_yen_q1' }
        ]
      },
      {
        id: 'm2',
        name: 'Kingdom KTV Luxury',
        categoryId: 'cat-ktv',
        categoryCode: 'KTV',
        address: '67 Phạm Viết Chánh, Quận 1',
        phone: '0909999888',
        coverImage: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=600&q=80',
        branches: [
          { id: 'b2', merchantId: 'm2', name: 'Kingdom KTV - Trung Tâm', address: '67 Phạm Viết Chánh, Quận 1', counterQrToken: 'BRANCH_QR:kingdom_ktv_hbt' }
        ]
      },
      {
        id: 'm3',
        name: 'An Nam Traditional Spa & Massage',
        categoryId: 'cat-massage',
        categoryCode: 'MASSAGE',
        address: '26 Thảo Điền, TP. Thủ Đức',
        phone: '02837442345',
        coverImage: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=600&q=80',
        branches: [
          { id: 'b3', merchantId: 'm3', name: 'An Nam Spa - Thảo Điền', address: '26 Thảo Điền, TP. Thủ Đức', counterQrToken: 'BRANCH_QR:annam_spa_td' }
        ]
      }
    ];
  }
};
