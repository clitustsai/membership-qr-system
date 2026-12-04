import { Request, Response, NextFunction } from 'express';
import { AuthService } from './auth.service.js';
import { AuthenticatedRequest } from '../../middleware/auth.js';

const authService = new AuthService();

export class AuthController {
  async sendOtp(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email, phone, purpose } = req.body;
      if (!email) {
        res.status(400).json({ success: false, error: 'Email là bắt buộc.' });
        return;
      }

      const result = await authService.sendOtp(email, phone, purpose);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }

  async verifyOtp(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email, otp, phone } = req.body;
      if (!email || !otp) {
        res.status(400).json({ success: false, error: 'Email và mã OTP là bắt buộc.' });
        return;
      }

      const result = await authService.verifyOtp(email, otp, phone);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { fullName, phone, email, otp, pin } = req.body;
      const result = await authService.register({ fullName, phone, email, otp, pin });
      res.status(201).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async quickLogin(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email, fullName, phone, pin } = req.body;
      if (!email) {
        res.status(400).json({ success: false, error: 'Email là bắt buộc.' });
        return;
      }
      const result = await authService.quickLogin({ email, fullName, phone, pin });
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async adminLogin(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email, otpOrPassword } = req.body;
      if (!email) {
        res.status(400).json({ success: false, error: 'Email là bắt buộc.' });
        return;
      }
      const result = await authService.adminLogin({ email, otpOrPassword });
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async getMe(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, error: 'Unauthorized' });
        return;
      }

      const result = await authService.getCurrentUser(req.user.userId, req.user.activeRole);
      res.json({ success: true, data: result });
    } catch (err: any) {
      if (err.message === 'User not found') {
        res.status(401).json({ success: false, error: 'User not found' });
        return;
      }
      next(err);
    }
  }

  async switchRole(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, error: 'Unauthorized' });
        return;
      }

      const { newRole, merchantId, branchId } = req.body;
      if (!newRole) {
        res.status(400).json({ success: false, error: 'newRole là bắt buộc.' });
        return;
      }

      const result = await authService.switchRole(req.user.userId, newRole, merchantId, branchId);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async getMemberQr(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, error: 'Unauthorized' });
        return;
      }

      const result = await authService.generateMemberOneTimeQr(req.user.userId);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
}
