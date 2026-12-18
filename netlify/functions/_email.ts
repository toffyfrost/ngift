export interface EmailResult {
  sent: boolean;
  provider: 'gas' | 'resend' | 'unconfigured';
  error?: string;
}

const RESEND_ENDPOINT = 'https://api.resend.com/emails';

async function sendGasEmail(
  to: string,
  subject: string,
  html: string,
  plainText: string,
): Promise<EmailResult> {
  const webhookUrl = process.env.GAS_MAIL_WEBHOOK_URL?.trim();
  if (!webhookUrl) {
    return { sent: false, provider: 'unconfigured' };
  }

  const secret = process.env.GAS_MAIL_SECRET?.trim() || '';
  const senderName = process.env.MAIL_SENDER_NAME?.trim() || 'ngift Team';

  try {
    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
      },
      redirect: 'follow',
      body: JSON.stringify({
        secret,
        to,
        subject,
        html,
        text: plainText,
        senderName,
      }),
    });

    const text = await res.text().catch(() => '');
    if (!res.ok) {
      return { sent: false, provider: 'gas', error: text.slice(0, 200) || `HTTP ${res.status}` };
    }

    try {
      const json = JSON.parse(text) as { ok?: boolean; error?: string };
      if (json.ok === false) {
        return { sent: false, provider: 'gas', error: json.error || 'GAS returned ok=false' };
      }
    } catch {
      // Some GAS deployments return plain text after redirect; treat HTTP 200 as success
    }

    return { sent: true, provider: 'gas' };
  } catch (err) {
    return {
      sent: false,
      provider: 'gas',
      error: err instanceof Error ? err.message : 'Network error calling GAS webhook',
    };
  }
}

async function sendResendEmail(to: string, subject: string, html: string): Promise<EmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return { sent: false, provider: 'unconfigured' };
  }

  const from = process.env.MAIL_FROM?.trim() || 'ngift <onboarding@resend.dev>';

  try {
    const res = await fetch(RESEND_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json; charset=utf-8',
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject,
        html,
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      return { sent: false, provider: 'resend', error: errText.slice(0, 200) };
    }
    return { sent: true, provider: 'resend' };
  } catch (err) {
    return {
      sent: false,
      provider: 'resend',
      error: err instanceof Error ? err.message : 'Network error',
    };
  }
}

async function dispatchEmail(
  to: string,
  subject: string,
  html: string,
  plainText: string,
): Promise<EmailResult> {
  if (process.env.GAS_MAIL_WEBHOOK_URL?.trim()) {
    return sendGasEmail(to, subject, html, plainText);
  }
  if (process.env.RESEND_API_KEY?.trim()) {
    return sendResendEmail(to, subject, html);
  }
  return { sent: false, provider: 'unconfigured' };
}

export async function sendOtpEmail(
  to: string,
  name: string,
  otp: string,
  originUrl: string,
): Promise<EmailResult> {
  const safeName = name.replace(/[<>&"]/g, '');
  const logoUrl = `${originUrl.replace(/\/+$/, '')}/ngift-logo-email.png`;
  const html = `<!doctype html><html lang="th"><head><meta charset="UTF-8" /></head><body style="margin:0;padding:0;background:#040b17;">
  <div style="margin:0;padding:32px 16px;background:#040b17;font-family:'Segoe UI',Arial,sans-serif;color:#f5efe6;">
    <div style="max-width:520px;margin:0 auto;background:#09172b;border:1px solid rgba(211,172,108,0.4);border-radius:20px;padding:32px;text-align:center;">
      <div style="margin-bottom:10px;text-align:center;">
        <img src="${logoUrl}" alt="ngift" width="156" height="52" style="display:inline-block;max-width:156px;height:auto;border:0;outline:none;text-decoration:none;" />
      </div>
      <div style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#9eb1c8;margin-bottom:24px;">Team Workspace Verification</div>
      <p style="font-size:16px;line-height:1.6;color:#fff5df;margin:0 0 12px;">สวัสดีคุณ ${safeName}</p>
      <p style="font-size:14px;line-height:1.7;color:#c9d6e6;margin:0 0 24px;">
        กรุณานำรหัส OTP 6 หลักด้านล่างไปกรอกเพื่อยืนยันการสมัครสมาชิก ngift Team Workspace<br/>
        (รหัสมีอายุการใช้งาน 10 นาที)
      </p>
      <div style="display:inline-block;padding:16px 32px;border-radius:14px;background:#040d1a;border:1px solid #f1cb94;font-size:32px;font-weight:700;letter-spacing:8px;color:#ffe1ac;">
        ${otp}
      </div>
      <p style="font-size:12px;color:#7e93ad;margin:24px 0 0;">
        หากคุณไม่ได้เป็นผู้สมัครสมาชิก สามารถละเว้นอีเมลฉบับนี้ได้เลยครับ
      </p>
    </div>
  </div></body></html>`;

  const plainText = `สวัสดีคุณ ${safeName}\n\nรหัสยืนยัน OTP สำหรับสมัครสมาชิก ngift Team Workspace ของคุณคือ: ${otp}\n(รหัสมีอายุการใช้งาน 10 นาที)\n\nหากคุณไม่ได้เป็นผู้สมัครสมาชิก สามารถละเว้นอีเมลฉบับนี้ได้`;

  return dispatchEmail(to, `[ngift] รหัสยืนยัน OTP ของคุณคือ ${otp}`, html, plainText);
}

export async function sendWelcomeEmail(
  to: string,
  name: string,
  teamName: string,
  originUrl: string,
): Promise<EmailResult> {
  const safeName = name.replace(/[<>&"]/g, '');
  const safeTeam = teamName.replace(/[<>&"]/g, '');
  const baseOrigin = originUrl.replace(/\/+$/, '');
  const teamUrl = `${baseOrigin}/team`;
  const logoUrl = `${baseOrigin}/ngift-logo-email.png`;

  const html = `<!doctype html><html lang="th"><head><meta charset="UTF-8" /></head><body style="margin:0;padding:0;background:#040b17;">
  <div style="margin:0;padding:32px 16px;background:#040b17;font-family:'Segoe UI',Arial,sans-serif;color:#f5efe6;">
    <div style="max-width:540px;margin:0 auto;background:#09172b;border:1px solid rgba(211,172,108,0.45);border-radius:20px;padding:36px 32px;text-align:center;">
      <div style="margin-bottom:10px;text-align:center;">
        <img src="${logoUrl}" alt="ngift" width="162" height="54" style="display:inline-block;max-width:162px;height:auto;border:0;outline:none;text-decoration:none;" />
      </div>
      <div style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#9eb1c8;margin-bottom:24px;">Welcome to ngift Team</div>
      <h1 style="font-size:22px;color:#fff5df;margin:0 0 12px;">ขอบคุณที่สมัครสมาชิกครับ คุณ${safeName}</h1>
      <div style="font-size:16px;color:#f1cb94;margin:0 0 16px;letter-spacing:8px;">&#10022; &#10022; &#10022;</div>
      <p style="font-size:14px;line-height:1.75;color:#d2dfef;margin:0 0 24px;">
        บัญชี Team Workspace สำหรับ <strong style="color:#ffe1ac;">${safeTeam}</strong> ยืนยันตัวตนเรียบร้อยแล้ว<br/>
        คุณสามารถเริ่มสร้างการ์ดของขวัญดิจิทัล บันทึก Brand Kit ส่วนตัว สร้างลิงก์จำนวนมากจาก CSV และติดตามยอดเปิดการ์ดได้ทันที
      </p>
      <a href="${teamUrl}" style="display:inline-block;padding:13px 28px;border-radius:999px;background:linear-gradient(135deg,#f6d7a0,#d39c4c);color:#0b192c;font-weight:700;font-size:14px;text-decoration:none;">
        เข้าสู่ ngift Team Workspace
      </a>
      <p style="font-size:12px;color:#7e93ad;margin:28px 0 0;">
        หากพบปัญหาการใช้งาน สามารถแจ้งเคสผ่านหน้า &quot;แจ้งปัญหา / Support&quot; ในระบบ Team ได้ตลอดเวลา
      </p>
    </div>
  </div></body></html>`;

  const plainText = `ขอบคุณที่สมัครสมาชิกครับ คุณ${safeName}\n\nบัญชี Team Workspace สำหรับ ${safeTeam} ยืนยันตัวตนเรียบร้อยแล้ว\nเข้าสู่ระบบได้ที่: ${teamUrl}`;

  return dispatchEmail(
    to,
    `ยินดีต้อนรับสู่ ngift Team Workspace — ขอบคุณที่สมัครสมาชิก`,
    html,
    plainText,
  );
}
