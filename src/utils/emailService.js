'use strict';

const nodemailer = require('nodemailer');

/**
 * Create a reusable transporter from environment variables.
 * Supports Gmail, SMTP providers, and Ethereal (dev/test).
 */
const createTransporter = () => {
  // Ethereal catch-all for development when no SMTP is configured
  if (process.env.NODE_ENV === 'development' && !process.env.EMAIL_HOST) {
    console.warn('⚠️  EMAIL_HOST not set. Using Ethereal test account (preview only).');
    return null; // handled in sendEmail
  }

  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: parseInt(process.env.EMAIL_PORT) || 587,
    secure: process.env.EMAIL_SECURE === 'true', // true for 465, false for 587
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
};

/**
 * Send an email.
 * In development without SMTP config, creates an Ethereal preview link.
 *
 * @param {object} options - { to, subject, html, text }
 */
const sendEmail = async ({ to, subject, html, text }) => {
  let transporter = createTransporter();

  // Fallback: create a throwaway Ethereal account for development preview
  if (!transporter) {
    const testAccount = await nodemailer.createTestAccount();
    transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: { user: testAccount.user, pass: testAccount.pass },
    });
  }

  const mailOptions = {
    from: `"${process.env.EMAIL_FROM_NAME || 'DMS Portal'}" <${process.env.EMAIL_FROM || process.env.EMAIL_USER || 'noreply@dms.com'}>`,
    to,
    subject,
    html,
    text: text || html.replace(/<[^>]*>/g, ''), // strip tags for plain text fallback
  };

  const info = await transporter.sendMail(mailOptions);

  // Log Ethereal preview URL in development
  if (process.env.NODE_ENV === 'development') {
    const previewUrl = nodemailer.getTestMessageUrl(info);
    if (previewUrl) {
      console.log(`📧 Email Preview URL: ${previewUrl}`);
    }
  }

  return info;
};

/**
 * Build the password reset email HTML
 */
const buildResetPasswordEmail = (fullName, resetUrl) => ({
  subject: 'DMS — Password Reset Request',
  html: `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"></head>
    <body style="font-family: Arial, sans-serif; background: #f8fafc; margin: 0; padding: 20px;">
      <div style="max-width: 520px; margin: 0 auto; background: #fff; border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.08); overflow: hidden;">
        <div style="background: #2563eb; padding: 28px 32px;">
          <h1 style="color: #fff; margin: 0; font-size: 20px;">📄 DMS Portal</h1>
          <p style="color: #bfdbfe; margin: 4px 0 0; font-size: 13px;">Document Management System</p>
        </div>
        <div style="padding: 32px;">
          <h2 style="color: #1e293b; margin: 0 0 12px;">Password Reset Request</h2>
          <p style="color: #475569; font-size: 14px; line-height: 1.6;">
            Hi <strong>${fullName}</strong>,<br><br>
            We received a request to reset your DMS Portal password.
            Click the button below to choose a new password. This link expires in <strong>15 minutes</strong>.
          </p>
          <div style="text-align: center; margin: 28px 0;">
            <a href="${resetUrl}"
               style="display: inline-block; background: #2563eb; color: #fff; text-decoration: none;
                      padding: 13px 32px; border-radius: 8px; font-weight: 600; font-size: 14px;">
              Reset My Password
            </a>
          </div>
          <p style="color: #94a3b8; font-size: 12px; line-height: 1.6;">
            If you didn't request a password reset, you can safely ignore this email —
            your password will not be changed.<br><br>
            Or copy this URL into your browser:<br>
            <a href="${resetUrl}" style="color: #2563eb; word-break: break-all;">${resetUrl}</a>
          </p>
        </div>
        <div style="background: #f8fafc; padding: 16px 32px; border-top: 1px solid #e2e8f0;">
          <p style="color: #94a3b8; font-size: 11px; margin: 0; text-align: center;">
            &copy; ${new Date().getFullYear()} DMS Portal. This is an automated message — do not reply.
          </p>
        </div>
      </div>
    </body>
    </html>
  `,
});

module.exports = { sendEmail, buildResetPasswordEmail };

