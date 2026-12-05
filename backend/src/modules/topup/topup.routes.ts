import { Router } from 'express';
import { TopupController } from './topup.controller.js';
import { authenticateJwt } from '../../middleware/auth.js';

const router = Router();
const controller = new TopupController();

router.get('/packages', (req, res, next) => controller.getPackages(req, res, next));
router.post('/create-order', authenticateJwt, (req, res, next) => controller.createOrder(req, res, next));
router.post('/orders', authenticateJwt, (req, res, next) => controller.createOrder(req, res, next));
router.get('/order-status/:order_code', (req, res, next) => controller.getOrderStatus(req, res, next));
router.get('/orders/:order_code', (req, res, next) => controller.getOrderStatus(req, res, next));
router.get('/sse/:order_code', (req, res) => controller.listenOrderSSE(req, res));
router.post('/simulate/:order_code', authenticateJwt, (req, res, next) => controller.simulateSuccess(req, res, next));

export default router;
