import nodemailer from 'nodemailer';
import { env } from './env.js';

export const mailer = nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: env.SMTP_PORT,
  secure: env.SMTP_SECURE, // true for 465
  auth: {
    user: env.GMAIL_USER,
    pass: env.GMAIL_PASS,
  },
});

export async function verifyMailerConnection(): Promise<boolean> {
  try {
    await mailer.verify();
    console.log(`[Mailer] SMTP connection verified successfully (${env.GMAIL_USER})`);
    return true;
  } catch (error: any) {
    console.warn(`[Mailer] SMTP verification failed: ${error?.message || error}`);
    return false;
  }
}

export async function sendOtpEmail(toEmail: string, otp: string, purpose: string = 'LOGIN'): Promise<boolean> {
  const isRegister = purpose === 'REGISTER';
  const title = isRegister ? 'Xác thực tài khoản mới (Registration OTP)' : 'Mã xác thực đăng nhập (Login OTP)';
  const subtitle = isRegister
    ? 'Cảm ơn bạn đã đăng ký tài khoản thành viên hệ thống thanh toán QR đa dịch vụ.'
    : 'Bạn vừa yêu cầu đăng nhập vào tài khoản hệ thống thanh toán QR.';

  const htmlContent = `
  <!DOCTYPE html>
  <html>
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${title}</title>
    <style>
      body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f4f6f9; margin: 0; padding: 20px; }
      .container { max-width: 520px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.08); }
      .header { background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); padding: 32px 24px; text-align: center; color: white; }
      .header h1 { margin: 0; font-size: 24px; font-weight: 700; letter-spacing: -0.5px; }
      .header p { margin: 8px 0 0; font-size: 14px; opacity: 0.9; }
      .content { padding: 32px 24px; color: #1e293b; }
      .otp-card { background: #f8fafc; border: 2px dashed #cbd5e1; border-radius: 12px; padding: 24px; text-align: center; margin: 24px 0; }
      .otp-code { font-size: 36px; font-weight: 800; letter-spacing: 8px; color: #4f46e5; font-family: 'Courier New', monospace; }
      .otp-meta { margin-top: 8px; font-size: 13px; color: #64748b; }
      .notice { background: #fffbeb; border-left: 4px solid #f59e0b; padding: 12px 16px; font-size: 13px; color: #92400e; border-radius: 4px; margin-bottom: 24px; }
      .footer { border-top: 1px solid #e2e8f0; padding: 20px 24px; font-size: 12px; color: #94a3b8; text-align: center; line-height: 1.5; }
    </style>
  </head>
  <body>
    <div class="container">
      <div class="header">
        <h1>VIETQR MEMBERSHIP</h1>
        <p>Hệ thống Hội viên & Thanh toán QR Đa Dịch Vụ</p>
      </div>
      <div class="content">
        <p>Xin chào,</p>
        <p>${subtitle}</p>
        
        <div class="otp-card">
          <div class="otp-code">${otp}</div>
          <div class="otp-meta">Mã có hiệu lực trong vòng <strong>5 phút</strong></div>
        </div>

        <div class="notice">
          <strong>Lưu ý bảo mật:</strong> Tuyệt đối không chia sẻ mã này cho bất kỳ ai, kể cả nhân viên hỗ trợ hoặc thu ngân.
        </div>

        <p style="font-size: 13px; color: #64748b;">
          Nếu bạn không thực hiện yêu cầu này, vui lòng bỏ qua email hoặc liên hệ với bộ phận hỗ trợ khách hàng để được trợ giúp.
        </p>
      </div>
      <div class="footer">
        © 2026 Multi-service Membership & QR Payment Platform. All rights reserved.<br>
        Hỗ trợ: Restaurant, KTV, Massage • Bảo mật thanh toán SePay VietQR
      </div>
    </div>
  </body>
  </html>
  `;

  try {
    const info = await mailer.sendMail({
      from: `"VietQR Membership" <${env.GMAIL_USER}>`,
      to: toEmail,
      subject: `[${otp}] ${title}`,
      text: `Mã xác thực của bạn là: ${otp}. Mã có hiệu lực trong 5 phút. Vui lòng không chia sẻ mã này.`,
      html: htmlContent,
    });
    console.log(`[Mailer] OTP sent to ${toEmail}, MessageId: ${info.messageId}`);
    return true;
  } catch (error: any) {
    console.error(`[Mailer] Failed to send email to ${toEmail}:`, error?.message || error);
    return false;
  }
}
