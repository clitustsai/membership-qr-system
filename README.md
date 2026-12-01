# Hệ Thống Hội Viên & Thanh Toán QR Đa Dịch Vụ (Nhà hàng • KTV • Massage)

Nền tảng ví hội viên và thanh toán QR đa dịch vụ chuẩn **Stitch Design System**, gồm:
- **Backend API & Web Admin (`/admin`)**: Node.js, Express, TypeScript — host trực tiếp giao diện Quản trị & Đối soát tại cổng `5000`.
- **Mobile App (`mobile/`)**: Expo React Native (SDK 58) cho iOS & Android (tối ưu Safe Area cho máy thật và máy ảo).
- **Cơ sở dữ liệu**: PostgreSQL (Supabase `supabase/migrations/001_initial_schema.sql`) với cơ chế fallback SQLite cục bộ (`backend/data/local.sqlite`) để chạy phát triển ngay không cần cấu hình phức tạp.
- **Thanh toán & Xác thực**: Tích hợp Webhook nạp tiền tự động (idempotent), Sổ cái bất biến (`wallet_ledger_entries`), Realtime SSE và gửi mã OTP qua Gmail SMTP.

---

## 1. Yêu cầu môi trường

- **Node.js** `>= 20` và `npm`
- **Expo Go (SDK 58)** trên điện thoại thật (Android/iOS) hoặc **Android Emulator** (có `adb` nếu chạy máy ảo Android)

---

## 2. Cấu trúc thư mục

```text
demo-du-an-1/
├── backend/                 # Express + TypeScript API & Web Admin
│   ├── .env                 # Biến môi trường BE (tạo từ backend/.env.example)
│   ├── .env.example         # Mẫu biến môi trường BE
│   ├── data/                # SQLite DB cục bộ (tự tạo khi chạy lần đầu)
│   ├── public/admin/        # Web Admin được BE host trực tiếp tại /admin
│   └── src/
│       ├── config/          # Cấu hình env & Gmail SMTP mailer
│       ├── db/              # Kết nối PostgreSQL/SQLite, migrations & seed
│       ├── middleware/      # JWT Auth, RBAC & error handler
│       ├── modules/         # auth, topup, payments, merchants, admin, webhooks
│       └── realtime/        # Server-Sent Events (SSE)
├── mobile/                  # Expo React Native App (SDK 58)
│   └── src/
│       ├── components/      # auth, member, cashier, common (Header, ProfileScreen, SafeContainer)
│       ├── constants/       # API URL config & Stitch theme tokens
│       ├── context/         # AppContext (Session, Role, i18n)
│       ├── i18n/            # Đa ngôn ngữ VI / EN / 中文
│       └── services/        # API client & AsyncStorage
├── supabase/migrations/     # DDL PostgreSQL cho Supabase (17 bảng + indexes)
└── package.json             # Scripts điều phối gốc
```

---

## 3. Cài đặt thư viện

Chạy tại thư mục gốc dự án:

```bash
npm --prefix backend install
npm --prefix mobile install
```

---

## 4. Cấu hình biến môi trường (`backend/.env`)

Copy file mẫu từ `backend/.env.example` sang `backend/.env` (mọi biến môi trường của Backend chỉ đặt trong `backend/`):

```bash
cp backend/.env.example backend/.env
```

Các biến được Backend sử dụng trong `backend/.env`:

```env
PORT=5000
NODE_ENV=development
JWT_SECRET=replace_with_strong_random_secret

# Gmail SMTP OTP (dùng Gmail App Password)
GMAIL_USER=your_email@gmail.com
GMAIL_PASS=your_16_char_gmail_app_password
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true

# Database: điền connection string Supabase PostgreSQL nếu dùng Supabase,
# hoặc để trống để tự động dùng SQLite cục bộ tại backend/data/local.sqlite
DATABASE_URL=
SQLITE_DB_PATH=./data/local.sqlite

# VietQR / SePay
SEPAY_BANK_CODE=MBBank
SEPAY_ACCOUNT_NUMBER=0987654321
SEPAY_ACCOUNT_NAME=CONG TY CONG NGHE & DICH VU
```

### Lưu ý kết nối Mobile App tới Backend (`mobile/src/constants/config.ts`)
- **Android Emulator**: Mặc định dùng `http://10.0.2.2:5000/api` (trỏ tự động về cổng `5000` trên máy tính).
- **iOS Simulator**: Mặc định dùng `http://localhost:5000/api`.
- **Điện thoại thật (Wi-Fi LAN)**: Sửa `API_URL` trong `mobile/src/constants/config.ts` thành IP LAN của máy tính chạy backend, ví dụ: `http://192.168.x.x:5000/api`.

---

## 5. Khởi chạy dự án

Mở 2 cửa sổ terminal tại thư mục gốc:

### Terminal 1 — Khởi chạy Backend & Web Admin (Cổng `5000`)
```bash
npm run dev:backend
```
- Backend API chạy tại: `http://localhost:5000/api`
- Health Check: `http://localhost:5000/health`
- **Web Admin** (BE host trực tiếp): `http://localhost:5000/admin`

### Terminal 2 — Khởi chạy Mobile App (Expo)
```bash
npm run dev:mobile
```
- Nhấn `a` trong terminal Metro để mở trên **Android Emulator**, hoặc `i` cho **iOS Simulator**, hoặc quét QR bằng **Expo Go (SDK 58)** trên điện thoại thật.
- Nếu cần xoá cache Metro khi cập nhật thư viện:
  ```bash
  npx --prefix mobile expo start -c
  ```

---

## 6. Quy tắc Tài khoản & Phân quyền

### A. Web Admin (`http://localhost:5000/admin`)
- Chỉ dành cho tài khoản có quyền **`ADMIN`** (không mở đăng ký tự do).
- Tài khoản Admin mặc định được seed sẵn:
  - Email: `admin@system.vn`
  - Mật khẩu mặc định: `admin123` (hoặc bấm **Gửi OTP qua Gmail** để đăng nhập bằng mã OTP 6 số).
- Các chức năng chính trên Web Admin:
  - **Tổng quan**: Thống kê tài khoản, tổng nạp, GMV, kỳ đối soát chờ duyệt và sổ cái gần đây.
  - **Quản lý Phân quyền**: Tìm kiếm user, cấp tài khoản nội bộ, gán/đổi vai trò (`ADMIN`, `MERCHANT_OWNER`, `CASHIER`, `MEMBER`), gán cơ sở/chi nhánh, khoá/mở khoá tài khoản.
  - **Quản lý Gói nạp**: Tạo gói nạp mới, bật/tắt trạng thái và xem trước thẻ trên Mobile.
  - **Chính sách Phí & %**: Bật/tắt quy tắc chiết khấu/hoa hồng và mô phỏng công thức tính.
  - **Đối soát & Phê duyệt**: Tạo kỳ đối soát từ giao dịch DB thật và phê duyệt/từ chối Maker-Checker 2 cấp.
  - **Sổ cái Tài chính**: Theo dõi toàn bộ bút toán `CREDIT` / `DEBIT` lưu trong DB.
  - Hỗ trợ chuyển đổi đa ngôn ngữ **VI | EN | 中文**.

### B. Mobile App (`mobile/`)
- Đăng nhập bằng **Email + OTP** (hoặc đăng ký tài khoản mới cho khách hàng) — hệ thống tự phân luồng giao diện theo vai trò:
  - **`phamtheants@gmail.com`** → **Chủ cơ sở (`MERCHANT_OWNER`)** → mở thẳng giao diện Quản lý quầy / Đối tác.
  - **`anmsat8@gmail.com`** → **Nhân viên thu ngân (`CASHIER`)** → mở thẳng giao diện Thu ngân tại quầy.
  - **Các email khác** → **Khách hàng / Hội viên (`MEMBER`)** → mở Trang chủ Ví hội viên, Tìm kiếm & lọc Dịch vụ Cơ sở (`Khám phá` / `Xem tất cả`), Quét mã QR thanh toán giảm 10%, Nạp tiền VietQR, Lịch sử giao dịch và Tab `Hồ sơ` (xem thông tin cá nhân & Đăng xuất).

---

## 7. Lệnh Kiểm tra & Build

Chạy tại thư mục gốc:

```bash
# 1. Build TypeScript Backend
npm run build:backend

# 2. Kiểm tra kiểu TypeScript Mobile
npm run typecheck:mobile

# 3. Chạy toàn bộ bộ kiểm thử Backend (50 test) + HTTP E2E (25 test)
npm test

# 4. Kiểm tra tương thích gói Expo SDK 58 (chạy trong mobile/)
cd mobile && npx expo-doctor
```

---

## 8. Xử lý sự cố thường gặp

1. **Android Emulator báo `Cannot connect to Expo CLI` / không tải được bundle Metro**:
   ```bash
   adb reverse tcp:8081 tcp:8081
   ```
   Sau đó nhấn `r` trong terminal Metro hoặc mở lại `exp://127.0.0.1:8081` trong Expo Go.
2. **Mobile trên điện thoại thật báo lỗi mạng khi gọi API**:
   - Đảm bảo điện thoại và máy tính dùng chung Wi-Fi.
   - Đổi `API_URL` trong `mobile/src/constants/config.ts` từ `10.0.2.2` sang IP LAN của máy tính (xem bằng lệnh `ipconfig` trên Windows) và đảm bảo Windows Firewall không chặn cổng `5000`.
3. **Lỗi database khi chuyển đổi giữa PostgreSQL và SQLite**:
   - Nếu chạy local chưa có DB Supabase, hãy để trống `DATABASE_URL` trong `.env`; hệ thống sẽ tự khởi tạo bảng và seed dữ liệu mẫu vào `data/local.sqlite`.
   - Nếu dùng Supabase PostgreSQL, chạy file SQL `supabase/migrations/001_initial_schema.sql` trong Supabase SQL Editor hoặc cấu hình đúng `DATABASE_URL` trong `.env`.
