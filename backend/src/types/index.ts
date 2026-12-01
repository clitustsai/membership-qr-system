export type UserRole = 'MEMBER' | 'MERCHANT_OWNER' | 'MERCHANT_MANAGER' | 'CASHIER' | 'ADMIN';
export type UserStatus = 'ACTIVE' | 'SUSPENDED' | 'BLOCKED';
export type WalletStatus = 'ACTIVE' | 'FROZEN' | 'LOCKED';
export type LedgerEntryType = 'CREDIT' | 'DEBIT';
export type LedgerReferenceType = 'TOPUP' | 'PAYMENT' | 'ADJUSTMENT' | 'REFUND';
export type TopupOrderStatus = 'PENDING' | 'COMPLETED' | 'EXPIRED' | 'FAILED';
export type PaymentIntentStatus = 'PENDING' | 'CONFIRMED' | 'REJECTED' | 'EXPIRED' | 'CANCELLED';
export type PaymentTransactionStatus = 'CONFIRMED' | 'REVERSED' | 'FAILED';
export type CommissionRuleType = 'MEMBER_DISCOUNT' | 'PLATFORM_COMMISSION' | 'PARTNER_FEE';
export type SettlementBatchStatus = 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'REJECTED';
export type ReconciliationStatus = 'MATCHED' | 'MISMATCH' | 'UNMATCHED';

export interface Translations {
  vi: string;
  en: string;
  zh: string;
  [key: string]: string;
}

export interface User {
  id: string;
  phone?: string | null;
  email: string;
  full_name?: string | null;
  avatar_url?: string | null;
  preferred_locale: string;
  status: UserStatus;
  pin_hash?: string | null;
  created_at: string;
  updated_at: string;
}

export interface RoleAssignment {
  id: string;
  user_id: string;
  role: UserRole;
  merchant_id?: string | null;
  branch_id?: string | null;
  created_at: string;
}

export interface MemberWallet {
  id: string;
  user_id: string;
  balance: number;
  promotional_balance: number;
  status: WalletStatus;
  updated_at: string;
}

export interface WalletLedgerEntry {
  id: string;
  wallet_id: string;
  entry_type: LedgerEntryType;
  amount: number;
  promotional_amount: number;
  balance_after: number;
  promotional_after: number;
  reference_type: LedgerReferenceType;
  reference_id?: string | null;
  description?: string | null;
  created_at: string;
}

export interface TopupPackage {
  id: string;
  name: string;
  translations: Translations;
  amount: number;
  bonus_amount: number;
  is_active: boolean;
  created_at: string;
}

export interface TopupOrder {
  id: string;
  order_code: string;
  user_id: string;
  package_id?: string | null;
  amount: number;
  bonus_amount: number;
  status: TopupOrderStatus;
  payment_method: string;
  sepay_reference?: string | null;
  expires_at: string;
  created_at: string;
  completed_at?: string | null;
}

export interface Category {
  id: string;
  code: string;
  name: string;
  translations: Translations;
  icon?: string | null;
  is_active: boolean;
  created_at: string;
}

export interface Merchant {
  id: string;
  name: string;
  category_id?: string | null;
  translations: Translations;
  status: string;
  address?: string | null;
  cover_image?: string | null;
  phone?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Branch {
  id: string;
  merchant_id: string;
  name: string;
  address?: string | null;
  phone?: string | null;
  counter_qr_token?: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface PaymentIntent {
  id: string;
  intent_code: string;
  qr_token_hash?: string | null;
  payer_user_id?: string | null;
  merchant_id: string;
  branch_id: string;
  gross_amount: number;
  member_discount: number;
  payable_amount: number;
  platform_fee: number;
  merchant_net_amount: number;
  status: PaymentIntentStatus;
  expires_at: string;
  created_at: string;
  updated_at: string;
}

export interface PaymentTransaction {
  id: string;
  transaction_code: string;
  intent_id?: string | null;
  payer_user_id: string;
  merchant_id: string;
  branch_id: string;
  gross_amount: number;
  member_discount: number;
  payable_amount: number;
  platform_fee: number;
  merchant_net_amount: number;
  status: PaymentTransactionStatus;
  created_at: string;
}

export interface CommissionRule {
  id: string;
  rule_type: CommissionRuleType;
  category_id?: string | null;
  merchant_id?: string | null;
  percentage: number;
  fixed_amount: number;
  min_amount: number;
  max_amount?: number | null;
  is_active: boolean;
  priority: number;
  created_at: string;
}

export interface AuthTokenPayload {
  userId: string;
  email: string;
  phone?: string | null;
  roles: UserRole[];
  activeRole: UserRole;
  merchantId?: string | null;
  branchId?: string | null;
}
