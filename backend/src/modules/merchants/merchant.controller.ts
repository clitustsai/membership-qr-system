import { Request, Response, NextFunction } from 'express';
import { MerchantService } from './merchant.service.js';

const merchantService = new MerchantService();

export class MerchantController {
  async getCategories(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const categories = await merchantService.getCategories();
      res.json({ success: true, data: categories });
    } catch (err) {
      next(err);
    }
  }

  async getMerchants(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { category_id, search } = req.query;
      const merchants = await merchantService.getMerchants(
        category_id as string,
        search as string
      );
      res.json({ success: true, data: merchants });
    } catch (err) {
      next(err);
    }
  }

  async getMerchantById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const merchant = await merchantService.getMerchantById(id);
      res.json({ success: true, data: merchant });
    } catch (err) {
      next(err);
    }
  }

  async getBranchById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const branch_id = req.params.branch_id as string;
      const branch = await merchantService.getBranchById(branch_id);
      res.json({ success: true, data: branch });
    } catch (err) {
      next(err);
    }
  }
}
