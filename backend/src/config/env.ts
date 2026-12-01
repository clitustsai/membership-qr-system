import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Always resolve backend root regardless of current working directory (works for both src/ and dist/)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, '../..');

// Load environment variables exclusively from backend/.env
dotenv.config({ path: path.resolve(backendRoot, '.env') });

const rawSqlitePath = process.env.SQLITE_DB_PATH || './data/local.sqlite';
const resolvedSqlitePath = path.isAbsolute(rawSqlitePath)
  ? rawSqlitePath
  : path.resolve(backendRoot, rawSqlitePath);

export const env = {
  PORT: parseInt(process.env.PORT || '5000', 10),
  NODE_ENV: process.env.NODE_ENV || 'development',
  JWT_SECRET: process.env.JWT_SECRET || 'super_secure_jwt_secret_membership_system_2026',

  // Gmail SMTP
  GMAIL_USER: process.env.GMAIL_USER || '',
  GMAIL_PASS: (process.env.GMAIL_PASS || '').replace(/\s+/g, ''),
  SMTP_HOST: process.env.SMTP_HOST || 'smtp.gmail.com',
  SMTP_PORT: parseInt(process.env.SMTP_PORT || '465', 10),
  SMTP_SECURE: process.env.SMTP_SECURE !== 'false',

  // Database (Supabase PostgreSQL or local SQLite fallback)
  DATABASE_URL: process.env.DATABASE_URL || '',
  SQLITE_DB_PATH: resolvedSqlitePath,

  // VietQR / SePay
  SEPAY_BANK_CODE: process.env.SEPAY_BANK_CODE || 'MBBank',
  SEPAY_ACCOUNT_NUMBER: process.env.SEPAY_ACCOUNT_NUMBER || '0987654321',
  SEPAY_ACCOUNT_NAME: process.env.SEPAY_ACCOUNT_NAME || 'CONG TY CONG NGHE & DICH VU',
};
