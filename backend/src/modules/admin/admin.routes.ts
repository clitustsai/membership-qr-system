import { Router } from 'express';
import { AdminController } from './admin.controller.js';
import { authenticateJwt, requireRoles } from '../../middleware/auth.js';

const router = Router();
const controller = new AdminController();

// ============================================================
// SHARED: Các route cho cả ADMIN + MERCHANT_OWNER + CASHIER
// ============================================================
router.use(authenticateJwt);

// Merchant stats & withdraw — ADMIN + MERCHANT_OWNER đều xem được
router.get('/merchant-stats', requireRoles('ADMIN', 'MERCHANT_OWNER'), (req, res, next) => controller.getMerchantStats(req, res, next));
router.get('/withdraw-requests', requireRoles('ADMIN', 'MERCHANT_OWNER'), (req, res, next) => controller.getWithdrawRequests(req, res, next));
router.post('/withdraw-requests/submit', requireRoles('ADMIN', 'MERCHANT_OWNER'), (req, res, next) => controller.submitWithdrawRequest(req, res, next));

// Packages: ADMIN + MERCHANT_OWNER xem được
router.get('/packages', requireRoles('ADMIN', 'MERCHANT_OWNER', 'CASHIER'), (req, res, next) => controller.getPackages(req, res, next));

// Merchants: ADMIN + MERCHANT_OWNER + CASHIER xem được
router.get('/merchants', requireRoles('ADMIN', 'MERCHANT_OWNER', 'CASHIER'), (req, res, next) => controller.getMerchants(req, res, next));

// Users list: ADMIN + MERCHANT_OWNER xem được (owner xem cashier của mình)
router.get('/users', requireRoles('ADMIN', 'MERCHANT_OWNER'), (req, res, next) => controller.getUsers(req, res, next));

// Ledger: ADMIN + MERCHANT_OWNER + CASHIER xem được
router.get('/ledger', requireRoles('ADMIN', 'MERCHANT_OWNER', 'CASHIER'), (req, res, next) => controller.getFullLedger(req, res, next));

// ============================================================
// ADMIN ONLY: Các route chỉ dành cho ADMIN
// ============================================================
router.get('/metrics', requireRoles('ADMIN'), (req, res, next) => controller.getMetrics(req, res, next));

router.post('/users', requireRoles('ADMIN', 'MERCHANT_OWNER'), (req, res, next) => controller.createManagedUser(req, res, next));
router.post('/users/:userId/role', requireRoles('ADMIN'), (req, res, next) => controller.assignUserRole(req, res, next));
router.patch('/users/:userId/status', requireRoles('ADMIN'), (req, res, next) => controller.updateUserStatus(req, res, next));
router.delete('/users/:userId', requireRoles('ADMIN'), (req, res, next) => controller.deleteUser(req, res, next));
router.post('/users/:userId/wallet/adjust', requireRoles('ADMIN'), (req, res, next) => controller.adjustWallet(req, res, next));
router.delete('/roles/:roleId', requireRoles('ADMIN'), (req, res, next) => controller.revokeRoleAssignment(req, res, next));

router.post('/packages', requireRoles('ADMIN'), (req, res, next) => controller.createPackage(req, res, next));
router.patch('/packages/:id', requireRoles('ADMIN'), (req, res, next) => controller.updatePackage(req, res, next));
router.delete('/packages/:id', requireRoles('ADMIN'), (req, res, next) => controller.deletePackage(req, res, next));

router.get('/rules', requireRoles('ADMIN'), (req, res, next) => controller.getCommissionRules(req, res, next));
router.get('/commission-rules', requireRoles('ADMIN'), (req, res, next) => controller.getCommissionRules(req, res, next));
router.post('/rules', requireRoles('ADMIN'), (req, res, next) => controller.createCommissionRule(req, res, next));
router.patch('/rules/:id', requireRoles('ADMIN'), (req, res, next) => controller.updateCommissionRule(req, res, next));

router.get('/settlements', requireRoles('ADMIN'), (req, res, next) => controller.getSettlementBatches(req, res, next));
router.post('/settlements/create', requireRoles('ADMIN'), (req, res, next) => controller.createSettlementBatch(req, res, next));
router.post('/settlements/:id/submit', requireRoles('ADMIN'), (req, res, next) => controller.submitSettlement(req, res, next));
router.post('/settlements/:id/approve', requireRoles('ADMIN'), (req, res, next) => controller.approveSettlement(req, res, next));
router.post('/settlements/:id/reject', requireRoles('ADMIN'), (req, res, next) => controller.rejectSettlement(req, res, next));
router.delete('/settlements/:id', requireRoles('ADMIN'), (req, res, next) => controller.deleteSettlement(req, res, next));

router.post('/withdraw-requests/:id/approve', requireRoles('ADMIN'), (req, res, next) => controller.approveWithdraw(req, res, next));

// Platform Fund (Admin only)
router.get('/platform-fund', requireRoles('ADMIN'), (req, res, next) => controller.getPlatformFund(req, res, next));
router.post('/platform-fund/withdraw', requireRoles('ADMIN'), (req, res, next) => controller.adminWithdrawProfit(req, res, next));

export default router;
