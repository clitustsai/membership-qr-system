import { Router } from 'express';
import { AdminController } from './admin.controller.js';
import { authenticateJwt, requireRoles } from '../../middleware/auth.js';

const router = Router();
const controller = new AdminController();

// Admin protected endpoints
router.use(authenticateJwt, requireRoles('ADMIN'));

router.get('/metrics', (req, res, next) => controller.getMetrics(req, res, next));
router.get('/merchants', (req, res, next) => controller.getMerchants(req, res, next));

// Users & RBAC Role Assignments
router.get('/users', (req, res, next) => controller.getUsers(req, res, next));
router.post('/users', (req, res, next) => controller.createManagedUser(req, res, next));
router.post('/users/:userId/role', (req, res, next) => controller.assignUserRole(req, res, next));
router.patch('/users/:userId/status', (req, res, next) => controller.updateUserStatus(req, res, next));
router.post('/users/:userId/wallet/adjust', (req, res, next) => controller.adjustWallet(req, res, next));
router.delete('/roles/:roleId', (req, res, next) => controller.revokeRoleAssignment(req, res, next));

// Topup Packages Management
router.get('/packages', (req, res, next) => controller.getPackages(req, res, next));
router.post('/packages', (req, res, next) => controller.createPackage(req, res, next));
router.patch('/packages/:id', (req, res, next) => controller.updatePackage(req, res, next));

// Commission Rules
router.get('/rules', (req, res, next) => controller.getCommissionRules(req, res, next));
router.get('/commission-rules', (req, res, next) => controller.getCommissionRules(req, res, next));
router.post('/rules', (req, res, next) => controller.createCommissionRule(req, res, next));
router.patch('/rules/:id', (req, res, next) => controller.updateCommissionRule(req, res, next));

// Financial Settlement & Maker-Checker Approval
router.get('/settlements', (req, res, next) => controller.getSettlementBatches(req, res, next));
router.post('/settlements/create', (req, res, next) => controller.createSettlementBatch(req, res, next));
router.post('/settlements/:id/submit', (req, res, next) => controller.submitSettlement(req, res, next));
router.post('/settlements/:id/approve', (req, res, next) => controller.approveSettlement(req, res, next));
router.post('/settlements/:id/reject', (req, res, next) => controller.rejectSettlement(req, res, next));

// Merchant Stats & Withdraw Requests
router.get('/merchant-stats', (req, res, next) => controller.getMerchantStats(req, res, next));
router.get('/withdraw-requests', (req, res, next) => controller.getWithdrawRequests(req, res, next));
router.post('/withdraw-requests/:id/approve', (req, res, next) => controller.approveWithdraw(req, res, next));

// Immutable Ledger
router.get('/ledger', (req, res, next) => controller.getFullLedger(req, res, next));

export default router;
