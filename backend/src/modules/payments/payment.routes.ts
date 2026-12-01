import { Router } from 'express';
import { PaymentController } from './payment.controller.js';
import { authenticateJwt, requireRoles } from '../../middleware/auth.js';

const router = Router();
const controller = new PaymentController();

// Flow 1: Member scans Counter QR & pays
router.post('/scan-branch-qr', authenticateJwt, (req, res, next) => controller.scanBranchQr(req, res, next));
router.post('/pay-branch', authenticateJwt, (req, res, next) => controller.payBranch(req, res, next));

// Flow 2: Cashier creates intent, Member confirms/rejects
router.post(
  '/create-intent',
  authenticateJwt,
  requireRoles('CASHIER', 'MERCHANT_OWNER', 'MERCHANT_MANAGER', 'ADMIN'),
  (req, res, next) => controller.createIntent(req, res, next)
);
router.get('/pending-intent/:intent_code', (req, res, next) => controller.getPendingIntent(req, res, next));
router.post('/confirm-intent', authenticateJwt, (req, res, next) => controller.confirmIntent(req, res, next));

// Realtime SSE sync
router.get('/sse/:intent_code', (req, res) => controller.listenIntentSSE(req, res));
router.get('/sse/member/:user_id', (req, res) => controller.listenMemberSSE(req, res));

// History & Ledger
router.get('/member-history', authenticateJwt, (req, res, next) => controller.getMemberTransactions(req, res, next));
router.get('/branch-history', authenticateJwt, (req, res, next) => controller.getBranchTransactions(req, res, next));
router.get('/branch-history/:branch_id', authenticateJwt, (req, res, next) => controller.getBranchTransactions(req, res, next));
router.get('/wallet-ledger', authenticateJwt, (req, res, next) => controller.getWalletLedger(req, res, next));

export default router;
