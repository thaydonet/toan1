export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface EmailSendResult {
  ok: boolean;
  id?: string;
  error?: string;
}

export type EmailSender = (message: EmailMessage) => Promise<EmailSendResult>;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Creates a Resend HTTP API email sender suitable for Cloudflare Workers.
 */
export function createResendEmailSender(apiKey: string, from: string): EmailSender {
  return async (message: EmailMessage): Promise<EmailSendResult> => {
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: [message.to],
          subject: message.subject,
          html: message.html,
          text: message.text,
        }),
      });

      const payload = (await response.json().catch(() => null)) as {
        id?: string;
        message?: string;
        error?: string;
      } | null;

      if (!response.ok) {
        return {
          ok: false,
          error: payload?.message || payload?.error || `Resend HTTP ${response.status}`,
        };
      }

      return { ok: true, id: payload?.id };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Resend request failed',
      };
    }
  };
}

export function buildVerificationEmail(params: { fullName: string; verifyUrl: string }): {
  subject: string;
  html: string;
  text: string;
} {
  const safeName = escapeHtml(params.fullName || 'bạn');
  const safeUrl = escapeHtml(params.verifyUrl);
  const subject = '[TOAN1.COM] Kích hoạt tài khoản học tập của bạn';

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#f4faf6;border-radius:14px;border:1px solid #c4dfcf;color:#12201a;">
      <h2 style="margin:0 0 12px;color:#007f4f;">Chào ${safeName}, chào mừng đến với TOAN1.COM!</h2>
      <p style="margin:0 0 16px;line-height:1.55;">
        Vui lòng bấm nút bên dưới để xác thực địa chỉ email và kích hoạt tài khoản của bạn. Liên kết có hiệu lực trong <strong>24 giờ</strong>.
      </p>
      <p style="margin:20px 0;">
        <a href="${safeUrl}" style="display:inline-block;padding:12px 22px;background:#00b06f;color:#ffffff;text-decoration:none;font-weight:700;border-radius:10px;">
          Kích hoạt tài khoản ngay
        </a>
      </p>
      <p style="margin:0 0 8px;font-size:13px;color:#4f685d;">
        Nếu nút không hoạt động, hãy sao chép đường dẫn sau vào trình duyệt:
      </p>
      <p style="margin:0 0 16px;font-size:12px;word-break:break-all;color:#12201a;">${safeUrl}</p>
      <p style="margin:0;font-size:12px;color:#64748b;">
        Nếu bạn không đăng ký tài khoản tại TOAN1.COM, vui lòng bỏ qua email này.
      </p>
    </div>
  `.trim();

  const text = [
    `Chào ${params.fullName || 'bạn'},`,
    '',
    'Vui lòng mở liên kết sau để kích hoạt tài khoản TOAN1.COM (hiệu lực 24 giờ):',
    params.verifyUrl,
    '',
    'Nếu bạn không thực hiện đăng ký này, hãy bỏ qua email.',
  ].join('\n');

  return { subject, html, text };
}

export function buildPasswordResetEmail(params: { fullName: string; resetUrl: string }): {
  subject: string;
  html: string;
  text: string;
} {
  const safeName = escapeHtml(params.fullName || 'bạn');
  const safeUrl = escapeHtml(params.resetUrl);
  const subject = '[TOAN1.COM] Đặt lại mật khẩu tài khoản';

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#f4faf6;border-radius:14px;border:1px solid #c4dfcf;color:#12201a;">
      <h2 style="margin:0 0 12px;color:#007f4f;">Yêu cầu đặt lại mật khẩu TOAN1.COM</h2>
      <p style="margin:0 0 16px;line-height:1.55;">
        Xin chào ${safeName}, hệ thống nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn. Liên kết dưới đây có hiệu lực trong <strong>30 phút</strong>.
      </p>
      <p style="margin:20px 0;">
        <a href="${safeUrl}" style="display:inline-block;padding:12px 22px;background:#00b06f;color:#ffffff;text-decoration:none;font-weight:700;border-radius:10px;">
          Đặt lại mật khẩu mới
        </a>
      </p>
      <p style="margin:0 0 8px;font-size:13px;color:#4f685d;">
        Hoặc sao chép đường dẫn sau vào trình duyệt:
      </p>
      <p style="margin:0 0 16px;font-size:12px;word-break:break-all;color:#12201a;">${safeUrl}</p>
      <p style="margin:0;font-size:12px;color:#64748b;">
        Nếu bạn không yêu cầu đổi mật khẩu, hãy bỏ qua email này. Mật khẩu hiện tại của bạn vẫn an toàn.
      </p>
    </div>
  `.trim();

  const text = [
    `Xin chào ${params.fullName || 'bạn'},`,
    '',
    'Mở liên kết sau để đặt lại mật khẩu tài khoản TOAN1.COM (hiệu lực 30 phút):',
    params.resetUrl,
    '',
    'Nếu bạn không yêu cầu thao tác này, vui lòng bỏ qua email.',
  ].join('\n');

  return { subject, html, text };
}
