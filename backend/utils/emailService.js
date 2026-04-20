import nodemailer from 'nodemailer';

/**
 * Creates a reusable transporter using Gmail SMTP.
 * Requires in .env:
 *   EMAIL_USER = your Gmail address (e.g. yourname@gmail.com)
 *   EMAIL_PASS = Gmail App Password (NOT your normal password)
 *
 * To get an App Password:
 *   1. Go to https://myaccount.google.com/security
 *   2. Enable 2-Step Verification
 *   3. Search "App Passwords" → generate one for "Mail"
 */
const createTransporter = () => {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
};

/**
 * Sends a password reset email.
 * @param {string} toEmail  - Recipient email
 * @param {string} name     - Recipient's name
 * @param {string} token    - Reset token (JWT)
 */
export const sendPasswordResetEmail = async (toEmail, name, token) => {
  const transporter = createTransporter();

  const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password/${token}`;

  const mailOptions = {
    from: `"Smart Campus Lost & Found" <${process.env.EMAIL_USER}>`,
    to: toEmail,
    subject: 'Password Reset Request — Smart Campus',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px;">
        <div style="text-align: center; margin-bottom: 24px;">
          <div style="background: #2563eb; border-radius: 12px; display: inline-block; padding: 12px 16px;">
            <span style="font-size: 28px;">📦</span>
          </div>
          <h1 style="color: #111827; font-size: 20px; margin-top: 12px;">Smart Campus Lost & Found</h1>
        </div>

        <h2 style="color: #111827; font-size: 18px;">Hi ${name},</h2>
        <p style="color: #4b5563; line-height: 1.6;">
          We received a request to reset your password. Click the button below to set a new password.
          This link will expire in <strong>1 hour</strong>.
        </p>

        <div style="text-align: center; margin: 32px 0;">
          <a href="${resetUrl}"
             style="background: #2563eb; color: white; padding: 12px 32px; border-radius: 8px;
                    text-decoration: none; font-weight: bold; font-size: 15px; display: inline-block;">
            Reset My Password
          </a>
        </div>

        <p style="color: #6b7280; font-size: 13px;">
          If you didn't request this, you can safely ignore this email. Your password will not change.
        </p>

        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;" />
        <p style="color: #9ca3af; font-size: 12px; text-align: center;">
          Smart Campus Lost &amp; Found System · SRM Institute
        </p>
      </div>
    `,
  };

  await transporter.sendMail(mailOptions);
};
