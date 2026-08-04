const nodemailer = require('nodemailer');
const fs = require('fs');
const path = require('path');

// Lazily create transporter so missing env vars don't crash import
let _transporter = null;
let _mailDisabledReason = null;
const emailPreviewDir = path.join(__dirname, '..', 'tmp');
const emailPreviewFile = path.join(emailPreviewDir, 'email-previews.log');

async function saveEmailPreview({ to, subject, html }) {
  try {
    await fs.promises.mkdir(emailPreviewDir, { recursive: true });
    const content = [
      `=== Email Preview ${new Date().toISOString()} ===`,
      `To: ${to}`,
      `Subject: ${subject}`,
      `Body:`,
      html,
      '\n',
    ].join('\n');
    await fs.promises.appendFile(emailPreviewFile, content, 'utf8');
    console.warn('Email delivery disabled: OTP preview saved to', emailPreviewFile);
  } catch (err) {
    console.warn('Email delivery disabled and preview failed to save:', err.message);
  }
}

function getTransporter() {
  if (!_transporter) {
    const emailUser = process.env.EMAIL_USER?.trim();
    const emailPass = process.env.EMAIL_PASS?.trim();
    const emailHost = process.env.EMAIL_HOST?.trim();

    if (!emailHost && !emailUser && !emailPass) {
      _mailDisabledReason = 'SMTP credentials are not configured.';
      _transporter = {
        disabled: true,
      };
      return _transporter;
    }

    _transporter = nodemailer.createTransport({
      host: emailHost || 'smtp.gmail.com',
      port: parseInt(process.env.EMAIL_PORT || '587', 10),
      secure: false, // true for 465, false for 587
      auth: emailUser && emailPass ? { user: emailUser, pass: emailPass } : undefined,
    });
  }
  return _transporter;
}

async function sendEmail({ to, subject, html }) {
  const transporter = getTransporter();
  if (transporter.disabled) {
    await saveEmailPreview({ to, subject, html });
    return null;
  }

  await transporter.sendMail({
    from: `"PostSystem" <${process.env.EMAIL_FROM || process.env.EMAIL_USER || 'noreply@example.com'}>`,
    to,
    subject,
    html,
  });
}

/**
 * Sends a 6-digit email verification OTP to the given address.
 */
async function sendVerificationOTP(email, name, otp) {
  await sendEmail({
    to: email,
    subject: '✉️ Verify your email – PostSystem',
    html: `
      <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;border:1px solid #e5e7eb;border-radius:12px;overflow:hidden;">
        <div style="background:#1d4ed8;padding:28px 32px;">
          <h1 style="color:#fff;margin:0;font-size:1.4rem;">📋 PostSystem</h1>
        </div>
        <div style="padding:32px;">
          <h2 style="margin-top:0;color:#111827;">Hello, ${name}!</h2>
          <p style="color:#374151;">Use the code below to verify your email address. It expires in <strong>10 minutes</strong>.</p>
          <div style="font-size:2.8rem;font-weight:700;letter-spacing:10px;text-align:center;
               background:#eff6ff;padding:24px;border-radius:10px;margin:24px 0;color:#1d4ed8;
               border:2px dashed #bfdbfe;">
            ${otp}
          </div>
          <p style="color:#6b7280;font-size:0.85rem;">If you didn't create an account, you can safely ignore this email.</p>
        </div>
      </div>
    `,
  });
}

/**
 * Sends a 6-digit password reset OTP to the given address.
 */
async function sendPasswordResetOTP(email, name, otp) {
  await sendEmail({
    to: email,
    subject: '🔑 Reset your password – PostSystem',
    html: `
      <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;border:1px solid #e5e7eb;border-radius:12px;overflow:hidden;">
        <div style="background:#ea580c;padding:28px 32px;">
          <h1 style="color:#fff;margin:0;font-size:1.4rem;">📋 PostSystem</h1>
        </div>
        <div style="padding:32px;">
          <h2 style="margin-top:0;color:#111827;">Password Reset</h2>
          <p style="color:#374151;">Hi <strong>${name}</strong>, enter the code below to reset your password. It expires in <strong>10 minutes</strong>.</p>
          <div style="font-size:2.8rem;font-weight:700;letter-spacing:10px;text-align:center;
               background:#fff7ed;padding:24px;border-radius:10px;margin:24px 0;color:#ea580c;
               border:2px dashed #fed7aa;">
            ${otp}
          </div>
          <p style="color:#6b7280;font-size:0.85rem;">If you didn't request a password reset, you can safely ignore this email.</p>
        </div>
      </div>
    `,
  });
}

module.exports = { sendVerificationOTP, sendPasswordResetOTP };
