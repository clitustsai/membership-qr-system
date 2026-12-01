import { Router } from 'express';
import { MerchantController } from './merchant.controller.js';

const router = Router();
const controller = new MerchantController();

router.get('/categories', (req, res, next) => controller.getCategories(req, res, next));
router.get('/', (req, res, next) => controller.getMerchants(req, res, next));
router.get('/branch/:branch_id', (req, res, next) => controller.getBranchById(req, res, next));
router.get('/:id', (req, res, next) => controller.getMerchantById(req, res, next));

export default router;
