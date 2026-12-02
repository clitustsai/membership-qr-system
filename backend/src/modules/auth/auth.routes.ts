import { Router } from 'express';
import { AuthController } from './auth.controller.js';
import { authenticateJwt } from '../../middleware/auth.js';

const router = Router();
const controller = new AuthController();

router.post('/send-otp', (req, res, next) => controller.sendOtp(req, res, next));
router.post('/verify-otp', (req, res, next) => controller.verifyOtp(req, res, next));
router.post('/register', (req, res, next) => controller.register(req, res, next));
router.post('/quick-login', (req, res, next) => controller.quickLogin(req, res, next));
router.post('/admin-login', (req, res, next) => controller.adminLogin(req, res, next));
router.get('/me', authenticateJwt, (req, res, next) => controller.getMe(req, res, next));
router.post('/switch-role', authenticateJwt, (req, res, next) => controller.switchRole(req, res, next));
router.get('/member-qr', authenticateJwt, (req, res, next) => controller.getMemberQr(req, res, next));

export default router;
