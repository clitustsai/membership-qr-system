import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import authRoutes from './modules/auth/auth.routes.js';
import topupRoutes from './modules/topup/topup.routes.js';
import paymentRoutes from './modules/payments/payment.routes.js';
import merchantRoutes from './modules/merchants/merchant.routes.js';
import adminRoutes from './modules/admin/admin.routes.js';
import webhookRoutes from './modules/webhooks/sepay.routes.js';
import menuRoutes from './modules/menu/menu.routes.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp() {
  const app = express();

  // Core Middlewares
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Request logger
  app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
      const duration = Date.now() - start;
      console.log(`[HTTP] ${req.method} ${req.originalUrl} ${res.statusCode} (${duration}ms)`);
    });
    next();
  });

  // Health check endpoint
  app.get('/health', (req, res) => {
    res.json({
      status: 'UP',
      service: 'VietQR Multi-service Membership Backend',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    });
  });

  app.get('/api/health', (req, res) => {
    res.json({
      status: 'UP',
      service: 'VietQR Multi-service Membership Backend',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    });
  });

  // API Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/topup', topupRoutes);
  app.use('/api/payments', paymentRoutes);
  app.use('/api/merchants', merchantRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/webhooks', webhookRoutes);
  app.use('/api/menu', menuRoutes);

  // Web Admin Hosted by Backend (Port 5000 /admin)
  const adminStaticDir = path.resolve(__dirname, '../public/admin');
  app.use('/admin', express.static(adminStaticDir));
  app.get('/admin', (req, res) => {
    res.sendFile(path.join(adminStaticDir, 'index.html'));
  });

  // Merchant Portal
  const merchantStaticDir = path.resolve(__dirname, '../public/merchant');
  app.use('/merchant', express.static(merchantStaticDir));
  app.get('/merchant', (req, res) => {
    res.sendFile(path.join(merchantStaticDir, 'index.html'));
  });

  app.get('/', (req, res) => {
    res.redirect('/admin');
  });

  // 404 & Error Handlers
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
