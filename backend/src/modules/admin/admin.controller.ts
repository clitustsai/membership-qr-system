import { Request, Response, NextFunction } from 'express';
import { AdminService } from './admin.service.js';
import { AuthenticatedRequest } from '../../middleware/auth.js';

const adminService = new AdminService();

export class AdminController {
  async getMetrics(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await adminService.getMetrics();
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async getMerchants(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await adminService.getMerchantsWithBranches();
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async getUsers(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { search } = req.query;
      const data = await adminService.getUsers(search as string);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async createManagedUser(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await adminService.createManagedUser(req.user?.userId, req.body);
      res.status(201).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async assignUserRole(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.params.userId as string;
      const data = await adminService.assignUserRole(req.user?.userId, userId, req.body);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async revokeRoleAssignment(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const roleId = req.params.roleId as string;
      const data = await adminService.revokeRoleAssignment(req.user?.userId, roleId);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async updateUserStatus(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.params.userId as string;
      const { status } = req.body;
      const data = await adminService.updateUserStatus(req.user?.userId, userId, status);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async getPackages(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await adminService.getAllPackages();
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async createPackage(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await adminService.createPackage(req.user?.userId, req.body);
      res.status(201).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async updatePackage(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await adminService.updatePackage(req.user?.userId, id, req.body);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async deletePackage(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await adminService.deletePackage(req.user?.userId, id);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async getCommissionRules(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await adminService.getCommissionRules();
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async createCommissionRule(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await adminService.createCommissionRule(req.user?.userId, req.body);
      res.status(201).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async updateCommissionRule(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await adminService.updateCommissionRule(req.user?.userId, id, req.body);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async getSettlementBatches(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await adminService.getSettlementBatches();
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async createSettlementBatch(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { merchant_id, period_start, period_end } = req.body;
      const data = await adminService.createSettlementBatch(req.user?.userId, merchant_id, period_start, period_end);
      res.status(201).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async submitSettlement(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await adminService.transitionSettlementBatch(req.user?.userId, id, 'SUBMITTED', req.body?.audit_note);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async approveSettlement(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await adminService.transitionSettlementBatch(req.user?.userId, id, 'APPROVED', req.body?.audit_note);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async rejectSettlement(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await adminService.transitionSettlementBatch(req.user?.userId, id, 'REJECTED', req.body?.audit_note);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async deleteSettlement(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await adminService.deleteSettlementBatch(req.user?.userId, id);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async adjustWallet(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.params.userId as string;
      const { amount, type, note } = req.body;
      if (!amount || !type) {
        res.status(400).json({ success: false, error: 'amount và type (TOPUP/WITHDRAW) là bắt buộc.' });
        return;
      }
      const data = await adminService.adjustWalletBalance(req.user?.userId, userId, Number(amount), type, note);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async getPlatformFund(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await adminService.getPlatformFund();
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }

  async adminWithdrawProfit(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { amount, bank_name, bank_account } = req.body;
      if (!amount || !bank_name || !bank_account) {
        res.status(400).json({ success: false, error: 'Vui lòng nhập đầy đủ số tiền, ngân hàng và số tài khoản.' });
        return;
      }
      const data = await adminService.adminWithdrawProfit(req.user?.userId, { amount: Number(amount), bank_name, bank_account });
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }

  async getMerchantStats(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await adminService.getMerchantStats();
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }

  async getWithdrawRequests(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      // Owner chỉ thấy withdraw của merchant mình
      const merchantId = req.user?.activeRole === 'MERCHANT_OWNER' ? req.user?.merchantId || undefined : undefined;
      const data = await adminService.getWithdrawRequests(merchantId);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }

  async submitWithdrawRequest(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { merchant_id, bank_name, bank_account, amount } = req.body;
      // Lấy merchantId từ request hoặc từ user token
      const targetMerchantId = merchant_id || req.user?.merchantId;
      if (!targetMerchantId) {
        res.status(400).json({ success: false, error: 'Không xác định được cơ sở.' });
        return;
      }
      const data = await adminService.submitWithdrawRequest(req.user?.userId, targetMerchantId, { bank_name, bank_account, amount });
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async approveWithdraw(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await adminService.approveWithdraw(req.user?.userId, req.params.id);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }

  async deleteUser(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.params.userId as string;
      const data = await adminService.deleteUser(req.user?.userId, userId);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async getFullLedger(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await adminService.getFullLedger();
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
}
