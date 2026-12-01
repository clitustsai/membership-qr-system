import { Platform } from 'react-native';

// ============================================================
// PRODUCTION: Thay RENDER_URL bằng URL thật từ Render.com
// Ví dụ: 'https://membership-qr-backend.onrender.com'
// ============================================================
const RENDER_BACKEND_URL = 'https://membership-qr-backend.onrender.com';

// Tự động chọn URL theo môi trường
const getApiUrl = (): string => {
  // Nếu đã có Render URL (production build)
  if (RENDER_BACKEND_URL && !RENDER_BACKEND_URL.includes('your-app')) {
    return `${RENDER_BACKEND_URL}/api`;
  }
  // Local development fallback
  return Platform.select({
    android: 'http://10.0.2.2:5000/api',
    default: 'http://localhost:5000/api',
  }) as string;
};

export const Config = {
  // Base API configuration
  API_URL: getApiUrl(),

  // SePay VietQR default mock bank info
  SEPAY_BANK: {
    BANK_NAME: 'MBBank (Quân Đội)',
    ACCOUNT_NUMBER: '0901234821',
    ACCOUNT_HOLDER: 'CONG TY HE THONG HOI VIEN VN',
    BIN: '970422',
  },

  // Discount rule
  MEMBER_DISCOUNT_PERCENT: 10,

  // Device Safe Area specifications
  DEVICE_SPECS: {
    REALME_Q5_PRO: {
      modelName: 'Realme Q5 Pro (RMX3372)',
      screenSize: '6.62" AMOLED 120Hz',
      punchHole: 'top-left',
      punchHoleRadius: 18,
      punchHoleMarginLeft: 22,
      statusBarHeight: 36,
      gestureBarHeight: 20,
    },
    IPHONE_DYNAMIC_ISLAND: {
      modelName: 'iPhone 15 / 16 Pro',
      notchType: 'Dynamic Island',
      topInset: 54,
      bottomInset: 34,
    },
  },
};
