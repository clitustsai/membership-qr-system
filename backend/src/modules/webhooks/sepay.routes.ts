import { Router } from 'express';
import { TopupController } from '../topup/topup.controller.js';

const router = Router();
const controller = new TopupController();

router.post('/sepay', (req, res, next) => controller.handleSepayWebhook(req, res, next));

export default router;
