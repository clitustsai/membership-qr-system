# VietQR Multi-service Membership & Payment Backend

Production-ready Node.js + TypeScript + Express backend for the multi-service membership & QR payment system (Restaurant, KTV, Massage) with SePay VietQR integration, Gmail OTP authentication, and dual database support (Supabase PostgreSQL / local SQLite fallback).

---

## 🌟 Key Features

1. **Dual Database Architecture (ACID & Immutable Ledger)**:
   - Full Supabase PostgreSQL migration file: `supabase/migrations/001_initial_schema.sql`.
   - Automatic local SQLite fallback (`data/local.sqlite`) for offline development or testing without remote DB dependencies.
   - Immutable audit ledger table `wallet_ledger_entries` (strictly append-only `CREDIT` / `DEBIT` entries).

2. **Gmail SMTP OTP Authentication**:
   - Secure SMTP connection using Gmail App Password via `nodemailer`.
   - Beautiful, responsive HTML email templates with 6-digit OTP code.
   - 5-minute expiration, max 5 attempts rate limiting, and automatic JWT issuance with RBAC roles (`MEMBER`, `CASHIER`, `MERCHANT_OWNER`, `MERCHANT_MANAGER`, `ADMIN`).

3. **SePay Webhook & VietQR Payment**:
   - `POST /api/topup/create-order`: Generates unique order codes (`NAPxxxxxx`), VietQR dynamic URL, and bank transfer metadata.
   - `POST /api/webhooks/sepay`: Idempotent webhook receiver that prevents double crediting, atomically updates order status to `COMPLETED`, credits regular & promotional wallet balances, and appends to the immutable ledger.
   - Server-Sent Events (`GET /api/topup/sse/:order_code`) for instant zero-latency UI transition upon payment confirmation.

4. **Realtime QR Payment Handshake (Flow 1 & Flow 2)**:
   - **Flow 1 (B → A: Member scans Counter QR)**: Member scans branch QR (`POST /api/payments/scan-branch-qr`), reviews bill with member discount, and confirms (`POST /api/payments/pay-branch`).
   - **Flow 2 (A → B: Cashier scans Member Dynamic QR)**: Cashier enters amount and scans member's one-time QR token (`POST /api/payments/create-intent`), member app prompts confirmation in realtime, member confirms (`POST /api/payments/confirm-intent`), cashier screen updates instantly via SSE.

5. **Multi-language Support (i18n)**:
   - Dynamic JSONB translations (`{ "vi": "...", "en": "...", "zh": "..." }`) across categories, merchants, packages, and transaction descriptions.

---

## 🛠️ Project Structure

```
backend/
├── src/
│   ├── config/
│   │   ├── env.ts          # Environment variables & defaults
│   │   └── mailer.ts       # Nodemailer Gmail SMTP transporter & templates
│   ├── db/
│   │   ├── index.ts        # Universal DB client (Postgres & SQLite)
│   │   ├── migrations.ts   # Automatic migration runner
│   │   └── seed.ts         # Pre-seeds packages, categories, merchants & demo users
│   ├── middleware/
│   │   ├── auth.ts         # JWT verification, Role-Based Access Control (RBAC)
│   │   └── error.ts        # Global error & 404 handler
│   ├── modules/
│   │   ├── auth/           # OTP send/verify, /me, switch-role, dynamic member QR
│   │   ├── topup/          # Packages, order creation, status, SSE
│   │   ├── payments/       # Scan counter QR, pay branch, create intent, confirm intent, history
│   │   ├── merchants/      # Categories, merchants, branches discovery
│   │   ├── admin/          # Platform metrics, user management, commission rules, settlements
│   │   └── webhooks/       # SePay webhook handler
│   ├── realtime/
│   │   └── sse.ts          # Server-Sent Events broker
│   ├── types/
│   │   └── index.ts        # TypeScript interfaces & types
│   ├── app.ts              # Express application setup
│   └── index.ts            # Server entrypoint
├── test-backend.js         # Comprehensive 50-assertion test suite
├── tsconfig.json
└── package.json
```

---

## 🚀 Getting Started

### 1. Install Dependencies
```bash
cd backend
npm install
```

### 2. Configure Environment (`.env`)
Copy `.env.example` to `.env` inside `backend/`:
```ini
PORT=5000
NODE_ENV=development
JWT_SECRET=replace_with_strong_random_secret

# Gmail SMTP Configuration
GMAIL_USER=your_email@gmail.com
GMAIL_PASS=your_16_char_gmail_app_password
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true

# Database (Supabase PostgreSQL or fallback to local SQLite)
DATABASE_URL=
SQLITE_DB_PATH=./data/local.sqlite

# VietQR / SePay Settings
SEPAY_BANK_CODE=MBBank
SEPAY_ACCOUNT_NUMBER=0987654321
SEPAY_ACCOUNT_NAME=CONG TY CONG NGHE & DICH VU
```

### 3. Build & Run Tests
```bash
npm run build
npm test
```
*Executes all 50 verification assertions covering DB migrations, SMTP connection, OTP lifecycle, SePay webhook idempotency, immutable ledger balances, and payment handshakes.*

### 4. Start Server
```bash
# Development (with auto-reload)
npm run dev

# Production
npm run build
npm start
```

---

## 📡 API Endpoints Reference

### Authentication (`/api/auth`)
| Method | Endpoint | Description | Auth |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/send-otp` | Sends 6-digit OTP to email via Gmail SMTP | Public |
| `POST` | `/api/auth/verify-otp` | Validates OTP, creates user & wallet, returns JWT | Public |
| `GET` | `/api/auth/me` | Returns user profile, active role, wallet balance | Bearer JWT |
| `POST` | `/api/auth/switch-role` | Switches active workspace (Member / Cashier / Owner) | Bearer JWT |
| `GET` | `/api/auth/member-qr` | Generates 120s dynamic one-time QR for member | Bearer JWT |

### Topup & SePay VietQR (`/api/topup` & `/api/webhooks`)
| Method | Endpoint | Description | Auth |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/topup/packages` | List all active topup packages with bonus & i18n | Public |
| `POST` | `/api/topup/create-order` | Creates topup order & returns SePay VietQR payment info | Bearer JWT |
| `GET` | `/api/topup/order-status/:order_code` | Polls topup order status | Public |
| `GET` | `/api/topup/sse/:order_code` | Server-Sent Events stream for instant completion sync | Public |
| `POST` | `/api/webhooks/sepay` | SePay webhook receiver with idempotent crediting | Public |

### Payments & QR Handshake (`/api/payments`)
| Method | Endpoint | Description | Auth |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/payments/scan-branch-qr` | Flow 1: Member scans counter QR to preview branch | Bearer JWT |
| `POST` | `/api/payments/pay-branch` | Flow 1: Member pays counter bill with wallet & discount | Bearer JWT |
| `POST` | `/api/payments/create-intent` | Flow 2: Cashier scans member QR and creates intent | Cashier/Owner/Admin |
| `GET` | `/api/payments/pending-intent/:intent_code` | Flow 2: Member retrieves pending payment intent | Public |
| `POST` | `/api/payments/confirm-intent` | Flow 2: Member accepts or rejects payment intent | Bearer JWT |
| `GET` | `/api/payments/sse/:intent_code` | SSE channel for realtime cashier/member handshake | Public |
| `GET` | `/api/payments/member-history` | List member's past payment transactions | Bearer JWT |
| `GET` | `/api/payments/branch-history/:branch_id` | List branch's transactions | Cashier/Owner/Admin |
| `GET` | `/api/payments/wallet-ledger` | List member's immutable ledger audit records | Bearer JWT |

### Merchants Discovery (`/api/merchants`)
| Method | Endpoint | Description | Auth |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/merchants/categories` | List Restaurant, KTV, Massage categories | Public |
| `GET` | `/api/merchants` | List active merchants with filters & branches | Public |
| `GET` | `/api/merchants/:id` | Get merchant detail | Public |
| `GET` | `/api/merchants/branch/:branch_id` | Get branch detail and counter QR info | Public |

### Admin & Operations (`/api/admin`)
| Method | Endpoint | Description | Auth |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/admin/metrics` | System KPIs (total volume, members, fees) | Admin |
| `GET` | `/api/admin/users` | User management & balances | Admin |
| `GET` | `/api/admin/rules` | List commission & discount rules | Admin |
| `POST` | `/api/admin/rules` | Create new commission rule | Admin |
| `GET` | `/api/admin/settlements` | List settlement batches for merchants | Admin |
| `POST` | `/api/admin/settlements/create` | Create settlement batch for period | Admin |

---

## 🔒 Pre-seeded Demo Accounts

| Role | Email | Phone | Notes |
| :--- | :--- | :--- | :--- |
| **Member (Hội viên)** | `member@demo.com` | `0901234567` | Pre-funded with 1,500,000 VND balance & 100,000 VND promo |
| **Cashier (Thu ngân)** | `cashier@demo.com` | `0902345678` | Assigned to Kingdom KTV - Chi nhánh Trung Tâm |
| **Merchant Owner (Chủ quán)** | `owner@demo.com` | `0903456789` | Assigned to Kingdom KTV Luxury |
| **Admin** | `admin@demo.com` | `0904567890` | System Super Admin |
