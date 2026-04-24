import User from '../models/User.js';
import generateToken from '../utils/generateToken.js';
import dns from 'dns';
import { promisify } from 'util';
import crypto from 'crypto';
import nodemailer from 'nodemailer';

const resolveMx = promisify(dns.resolveMx);

// ─── Regex helpers ────────────────────────────────────────────────────────────
const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/;
const nameRegex  = /^[a-zA-Z\s]+$/;
const phoneRegex = /^\+91[0-9]{10}$/;

// ─── Allowed college email domain ─────────────────────────────────────────────
const ALLOWED_EMAIL_DOMAIN = 'srmist.edu.in';

// ─── MX DNS domain verification ───────────────────────────────────────────────
async function verifyEmailDomain(email) {
  const domain = email.split('@')[1];
  if (!domain) return false;
  try {
    const records = await resolveMx(domain);
    return records && records.length > 0;
  } catch {
    return false; // domain has no MX records → cannot receive email
  }
}

// ─── REGISTER ─────────────────────────────────────────────────────────────────
// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
export const registerUser = async (req, res) => {
  try {
    const { name, email, phone, department, password, role } = req.body;

    if (!name || !email || !phone || !department || !password) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    if (!nameRegex.test(name)) {
      return res.status(400).json({ message: 'Name must only contain letters and spaces' });
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({ message: 'Please enter a valid email address' });
    }

    // ── College domain restriction ────────────────────────────────
    const emailDomain = normalizedEmail.split('@')[1];
    if (emailDomain !== ALLOWED_EMAIL_DOMAIN) {
      return res.status(400).json({
        message: `Only SRMIST college emails are allowed. Please use your @${ALLOWED_EMAIL_DOMAIN} email address.`,
      });
    }
    // ─────────────────────────────────────────────────────────────

    // ── MX record check ──────────────────────────────────────────
    const domainValid = await verifyEmailDomain(normalizedEmail);
    if (!domainValid) {
      return res.status(400).json({
        message: `The email domain "${normalizedEmail.split('@')[1]}" cannot receive mail. Please use a real email address.`,
      });
    }
    // ─────────────────────────────────────────────────────────────

    if (!phoneRegex.test(phone)) {
      return res.status(400).json({ message: 'Phone number must be in +91XXXXXXXXXX format' });
    }

    if (password.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters long' });
    }

    const passwordStrengthRegex = /^(?=.*[A-Za-z])(?=.*\d).+$/;
    if (!passwordStrengthRegex.test(password)) {
      return res.status(400).json({ message: 'Password must contain at least one letter and one number' });
    }

    const userExists = await User.findOne({ email: normalizedEmail });
    if (userExists) {
      return res.status(400).json({ message: 'An account with this email already exists' });
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      phone,
      department,
      password,
      role: role || 'user',
    });

    if (user) {
      res.status(201).json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        token: generateToken(user._id),
      });
    } else {
      res.status(400).json({ message: 'Invalid user data' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ─── LOGIN ────────────────────────────────────────────────────────────────────
// @desc    Auth user & get token
// @route   POST /api/auth/login
// @access  Public
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: 'Invalid email format' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });

    if (user && (await user.matchPassword(password))) {
      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        token: generateToken(user._id),
      });
    } else {
      res.status(401).json({ message: 'Invalid email or password' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ─── GET PROFILE ──────────────────────────────────────────────────────────────
// @desc    Get current user's full profile
// @route   GET /api/auth/profile
// @access  Private
export const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ─── UPDATE PROFILE ───────────────────────────────────────────────────────────
// @desc    Update user profile (name, phone, department, email)
// @route   PUT /api/auth/profile
// @access  Private
export const updateUserProfile = async (req, res) => {
  try {
    const { name, phone, department, email } = req.body;

    if (!name && !phone && !department && !email) {
      return res.status(400).json({ message: 'No update fields provided' });
    }

    if (name && !nameRegex.test(name)) {
      return res.status(400).json({ message: 'Name must only contain letters and spaces' });
    }

    if (phone && !phoneRegex.test(phone)) {
      return res.status(400).json({ message: 'Phone must be in +91XXXXXXXXXX format' });
    }

    // Handle email change
    if (email) {
      const normalizedEmail = email.trim().toLowerCase();

      if (!emailRegex.test(normalizedEmail)) {
        return res.status(400).json({ message: 'Please enter a valid email address' });
      }

      // Check MX records for new email domain
      const domainValid = await verifyEmailDomain(normalizedEmail);
      if (!domainValid) {
        return res.status(400).json({
          message: `The email domain "${normalizedEmail.split('@')[1]}" cannot receive mail. Please use a real email address.`,
        });
      }

      // Check not already taken by another user
      const existing = await User.findOne({ email: normalizedEmail });
      if (existing && existing._id.toString() !== req.user._id.toString()) {
        return res.status(400).json({ message: 'This email is already in use by another account' });
      }
    }

    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (name)       user.name       = name.trim();
    if (phone)      user.phone      = phone;
    if (department) user.department = department;
    if (email)      user.email      = email.trim().toLowerCase();

    await user.save();

    // Return updated token so frontend can sync email change
    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      department: user.department,
      role: user.role,
      token: generateToken(user._id),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ─── CHANGE PASSWORD ──────────────────────────────────────────────────────────
// @desc    Change user password (requires current password)
// @route   PUT /api/auth/change-password
// @access  Private
export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current and new password are required' });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({ message: 'New password must be at least 8 characters long' });
    }

    const passwordStrengthRegex = /^(?=.*[A-Za-z])(?=.*\d).+$/;
    if (!passwordStrengthRegex.test(newPassword)) {
      return res.status(400).json({ message: 'New password must contain at least one letter and one number' });
    }

    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({ message: 'New password must differ from current password' });
    }

    user.password = newPassword;
    await user.save();

    res.json({ message: 'Password changed successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ─── FORGOT PASSWORD ────────────────────────────────────────────────────────────────
// @desc    Generate reset token and email the reset link
// @route   POST /api/auth/forgot-password
// @access  Public
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email || !emailRegex.test(email)) {
      return res.status(400).json({ message: 'A valid email is required' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });

    // Always return 200 to prevent email enumeration
    if (!user) {
      return res.json({ message: 'If an account exists with that email, a reset link has been sent.' });
    }

    // Generate raw token — send this in the URL
    const rawToken = crypto.randomBytes(32).toString('hex');

    // Hash before storing — never store raw token in DB
    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

    user.resetPasswordToken  = hashedToken;
    user.resetPasswordExpire = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
    await user.save({ validateBeforeSave: false });

    const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${rawToken}`;

    // ── Send email via nodemailer ──────────────────────────────────────────────
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    await transporter.sendMail({
      from: `"Smart Campus Lost & Found" <${process.env.EMAIL_USER}>`,
      to: user.email,
      subject: 'Password Reset Request',
      html: `
        <div style="font-family:sans-serif;max-width:480px;margin:auto;padding:32px;border:1px solid #e5e7eb;border-radius:12px">
          <h2 style="color:#1d4ed8;margin-bottom:8px">Smart Campus Lost &amp; Found</h2>
          <h3 style="color:#111827">Reset Your Password</h3>
          <p style="color:#6b7280">Hi ${user.name},</p>
          <p style="color:#6b7280">We received a request to reset your password. Click the button below to set a new one. This link expires in <strong>10 minutes</strong>.</p>
          <a href="${resetUrl}"
             style="display:inline-block;margin:24px 0;padding:12px 28px;background:#1d4ed8;color:#fff;border-radius:8px;text-decoration:none;font-weight:600">
            Reset Password
          </a>
          <p style="color:#9ca3af;font-size:13px">If you didn't request this, you can safely ignore this email. Your password won't change.</p>
          <p style="color:#9ca3af;font-size:12px;margin-top:24px">SRM Institute of Science and Technology</p>
        </div>
      `,
    });

    res.json({ message: 'If an account exists with that email, a reset link has been sent.' });
  } catch (error) {
    console.error('[ForgotPassword]', error.message);
    // Clean up token if email failed
    try {
      const user = await User.findOne({ email: req.body.email?.trim().toLowerCase() });
      if (user) {
        user.resetPasswordToken  = undefined;
        user.resetPasswordExpire = undefined;
        await user.save({ validateBeforeSave: false });
      }
    } catch {}
    res.status(500).json({ message: 'Failed to send reset email. Please try again later.' });
  }
};

// ─── RESET PASSWORD ────────────────────────────────────────────────────────────────
// @desc    Verify reset token and set new password
// @route   POST /api/auth/reset-password/:token
// @access  Public
export const resetPassword = async (req, res) => {
  try {
    const { password } = req.body;
    const rawToken = req.params.token;

    if (!rawToken) {
      return res.status(400).json({ message: 'Reset token is missing' });
    }

    if (!password || password.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters long' });
    }

    const passwordStrengthRegex = /^(?=.*[A-Za-z])(?=.*\d).+$/;
    if (!passwordStrengthRegex.test(password)) {
      return res.status(400).json({ message: 'Password must contain at least one letter and one number' });
    }

    // Hash the incoming token to compare with DB
    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

    const user = await User.findOne({
      resetPasswordToken:  hashedToken,
      resetPasswordExpire: { $gt: Date.now() }, // not expired
    });

    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired reset link. Please request a new one.' });
    }

    user.password            = password; // pre-save hook will re-hash
    user.resetPasswordToken  = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    res.json({ message: 'Password reset successfully. You can now log in.' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
