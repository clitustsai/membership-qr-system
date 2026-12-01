import { Request, Response, NextFunction } from 'express';
import { PaymentService } from './payment.service.js';
import { AuthenticatedRequest } from '../../middleware/auth.js';
import { sseBroker } from '../../realtime/sse.js';

const paymentService = new PaymentService();

export class PaymentController {
  async scanBranchQr(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, error: 'Unauthorized' });
        return;
      }
      const { qr_data } = req.body;
      if (!qr_data) {
        res.status(400).json({ success: false, error: 'qr_data là bắt buộc.' });
        return;
      }
      const result = await paymentService.scanBranchQr(req.user.userId, qr_data);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async payBranch(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, error: 'Unauthorized' });
        return;
      }
      const { branch_id, gross_amount, pin_token } = req.body;
      if (!branch_id || !gross_amount) {
        res.status(400).json({ success: false, error: 'branch_id và gross_amount là bắt buộc.' });
        return;
      }
      const result = await paymentService.payBranch(
        req.user.userId,
        branch_id,
        Number(gross_amount),
        pin_token
      );
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async createIntent(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, error: 'Unauthorized' });
        return;
      }
      const { member_qr_token, gross_amount, branch_id } = req.body;
      if (!member_qr_token || !gross_amount) {
        res.status(400).json({ success: false, error: 'member_qr_token và gross_amount là bắt buộc.' });
        return;
      }

      const result = await paymentService.createPaymentIntent(
        req.user.userId,
        member_qr_token,
        Number(gross_amount),
        branch_id || req.user.branchId || undefined
      );

      res.status(201).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async getPendingIntent(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const intent_code = req.params.intent_code as string;
      const result = await paymentService.getPendingIntent(intent_code);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async confirmIntent(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, error: 'Unauthorized' });
        return;
      }
      const { intent_code, action, pin_token } = req.body;
      if (!intent_code || !action) {
        res.status(400).json({ success: false, error: 'intent_code và action (CONFIRM|REJECT) là bắt buộc.' });
        return;
      }

      const result = await paymentService.confirmPaymentIntent(
        req.user.userId,
        intent_code,
        action,
        pin_token
      );
      res.json(result);
    } catch (err) {
      next(err);
    }
  }

  async listenIntentSSE(req: Request, res: Response): Promise<void> {
    const { intent_code } = req.params;
    const clientId = `intent_sse_${intent_code}_${Date.now()}`;
    sseBroker.addClient(clientId, `payment_${intent_code}`, res);
  }

  async listenMemberSSE(req: Request, res: Response): Promise<void> {
    const { user_id } = req.params;
    const clientId = `member_sse_${user_id}_${Date.now()}`;
    sseBroker.addClient(clientId, `member_${user_id}`, res);
  }

  async getMemberTransactions(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, error: 'Unauthorized' });
        return;
      }
      const result = await paymentService.getMemberTransactions(req.user.userId);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async getBranchTransactions(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const branch_id = (req.params.branch_id || req.user?.branchId) as string;
      if (!branch_id) {
        res.status(400).json({ success: false, error: 'branch_id is required' });
        return;
      }
      const result = await paymentService.getBranchTransactions(branch_id);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async getWalletLedger(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, error: 'Unauthorized' });
        return;
      }
      const result = await paymentService.getWalletLedger(req.user.userId);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
}
