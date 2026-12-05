import { Request, Response, NextFunction } from 'express';
import { TopupService } from './topup.service.js';
import { AuthenticatedRequest } from '../../middleware/auth.js';
import { sseBroker } from '../../realtime/sse.js';

const topupService = new TopupService();

export class TopupController {
  async getPackages(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const packages = await topupService.getPackages();
      res.json({ success: true, data: packages });
    } catch (err) {
      next(err);
    }
  }

  async createOrder(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, error: 'Unauthorized' });
        return;
      }

      const { package_id, custom_amount } = req.body;
      const order = await topupService.createTopupOrder(
        req.user.userId,
        package_id,
        custom_amount ? Number(custom_amount) : undefined
      );

      res.status(201).json({ success: true, data: order });
    } catch (err) {
      next(err);
    }
  }

  async getOrderStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const order_code = req.params.order_code as string;
      const order = await topupService.getOrderStatus(order_code);
      if (!order) {
        res.status(404).json({ success: false, error: 'Order not found' });
        return;
      }
      res.json({ success: true, data: order });
    } catch (err) {
      next(err);
    }
  }

  async listenOrderSSE(req: Request, res: Response): Promise<void> {
    const { order_code } = req.params;
    const clientId = `topup_sse_${order_code}_${Date.now()}`;
    sseBroker.addClient(clientId, `topup_${order_code}`, res);
  }

  async handleSepayWebhook(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await topupService.processSepayWebhook(req.body);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }

  async simulateSuccess(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) { res.status(401).json({ success: false, error: 'Unauthorized' }); return; }
      const { order_code } = req.params;

      // Fetch the order first to get the correct amount
      const order = await topupService.getOrderStatus(order_code);
      if (!order) {
        res.status(404).json({ success: false, error: 'Order not found' });
        return;
      }

      // Trigger the same webhook processing as a real SePay payment
      const result = await topupService.processSepayWebhook({
        id: Date.now(),
        gateway: 'MBBank',
        transactionDate: new Date().toISOString(),
        accountNumber: '0901234821',
        subAccount: null,
        code: order_code,
        content: order_code,
        transferType: 'in',
        description: `SIMULATE ${order_code}`,
        transferAmount: order.amount, // use actual order amount
        referenceCode: order_code,
        accumulated: 0,
      });
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
}
