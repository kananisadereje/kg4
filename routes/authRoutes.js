const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const passport = require('passport');
const db = require('../config/db');
const { redirectIfLoggedIn, setNoCacheHeaders } = require('../middleware/auth');
const { sendVerificationOTP, sendPasswordResetOTP } = require('../utils/mailer');
const { generateOTP, otpExpiry } = require('../utils/otp');

// ─────────────────────────────────────────────────
//  REGISTER
// ─────────────────────────────────────────────────

router.get('/register', redirectIfLoggedIn, (req, res) => {
  res.render('register', { title: 'Register' });
});

router.post('/register', async (req, res) => {
  try {
    const { name, email, password, confirmPassword, phone } = req.body;

    if (!name || !email || !password || !confirmPassword) {
      req.flash('error', 'All fields are required.');
      return res.redirect('/register');
    }
    if (password !== confirmPassword) {
      req.flash('error', 'Passwords do not match.');
      return res.redirect('/register');
    }
    if (password.length < 6) {
      req.flash('error', 'Password must be at least 6 characters.');
      return res.redirect('/register');
    }

    const [existing] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      req.flash('error', 'An account with this email already exists.');
      return res.redirect('/register');
    }

    const hashed = await bcrypt.hash(password, 10);
    const otp = generateOTP();
    const expires = otpExpiry(10);

    await db.query(
      `INSERT INTO users (name, email, password, phone, role, status, is_verified, email_otp, email_otp_expires)
       VALUES (?, ?, ?, ?, 'user', 'active', false, ?, ?)`,
      [name, email, hashed, phone || null, otp, expires]
    );

    // Send verification OTP email
    try {
      await sendVerificationOTP(email, name, otp);
    } catch (mailErr) {
      console.error('Email send failed (registration OTP):', mailErr.message);
    }

    req.session.pendingVerifyEmail = email;
    req.flash('success', 'Account created! Check your email for a 6-digit verification code.');
    res.redirect('/verify-email');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Something went wrong during registration.');
    res.redirect('/register');
  }
});

// ─────────────────────────────────────────────────
//  EMAIL VERIFICATION (OTP)
// ─────────────────────────────────────────────────

router.get('/verify-email', (req, res) => {
  const email = req.session.pendingVerifyEmail;
  if (!email) return res.redirect('/register');
  res.render('verify-email', { title: 'Verify Your Email', email });
});

router.post('/verify-email', async (req, res) => {
  try {
    const email = req.session.pendingVerifyEmail;
    if (!email) return res.redirect('/register');

    const otp = (req.body.otp || '').trim();

    const [rows] = await db.query(
      'SELECT * FROM users WHERE email = ? AND email_otp = ? AND email_otp_expires > NOW()',
      [email, otp]
    );

    if (rows.length === 0) {
      req.flash('error', 'Invalid or expired code. Please try again or request a new one.');
      return res.redirect('/verify-email');
    }

    await db.query(
      'UPDATE users SET is_verified = true, email_otp = NULL, email_otp_expires = NULL WHERE id = ?',
      [rows[0].id]
    );

    delete req.session.pendingVerifyEmail;
    req.flash('success', 'Email verified! You can now log in.');
    res.redirect('/login');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Something went wrong. Please try again.');
    res.redirect('/verify-email');
  }
});

router.post('/resend-verification', async (req, res) => {
  try {
    const email = req.session.pendingVerifyEmail;
    if (!email) return res.redirect('/register');

    const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
    if (rows.length === 0) return res.redirect('/register');

    const otp = generateOTP();
    const expires = otpExpiry(10);

    await db.query(
      'UPDATE users SET email_otp = ?, email_otp_expires = ? WHERE id = ?',
      [otp, expires, rows[0].id]
    );

    try {
      await sendVerificationOTP(email, rows[0].name, otp);
    } catch (mailErr) {
      console.error('Email resend failed:', mailErr.message);
    }

    req.flash('success', 'A new verification code has been sent to your email.');
    res.redirect('/verify-email');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Could not resend code. Please try again.');
    res.redirect('/verify-email');
  }
});

// ─────────────────────────────────────────────────
//  LOGIN
// ─────────────────────────────────────────────────

router.get('/login', redirectIfLoggedIn, (req, res) => {
  res.render('login', { title: 'Login' });
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email]);

    if (rows.length === 0) {
      req.flash('error', 'Invalid email or password.');
      return res.redirect('/login');
    }

    const user = rows[0];

    if (user.status === 'blocked') {
      req.flash('error', 'Your account has been blocked by the admin.');
      return res.redirect('/login');
    }

    // Account exists but has no password (Google-only account)
    if (!user.password) {
      req.flash('error', 'This account uses Google login. Please sign in with Google below.');
      return res.redirect('/login');
    }

    // Account exists but email not verified
    if (!user.is_verified) {
      // Resend a fresh OTP so the user can verify
      const otp = generateOTP();
      const expires = otpExpiry(10);
      await db.query(
        'UPDATE users SET email_otp = ?, email_otp_expires = ? WHERE id = ?',
        [otp, expires, user.id]
      );
      try {
        await sendVerificationOTP(email, user.name, otp);
      } catch (mailErr) {
        console.error('Email send failed (login check):', mailErr.message);
      }
      req.session.pendingVerifyEmail = email;
      req.flash('error', 'Please verify your email first. A new code has been sent to you.');
      return res.redirect('/verify-email');
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      req.flash('error', 'Invalid email or password.');
      return res.redirect('/login');
    }

    req.session.user = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    };

    res.redirect(user.role === 'admin' ? '/admin/dashboard' : '/user/dashboard');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Something went wrong during login.');
    res.redirect('/login');
  }
});

// ─────────────────────────────────────────────────
//  GOOGLE OAUTH
// ─────────────────────────────────────────────────

router.get('/auth/google', (req, res, next) => {
  if (!passport.googleOAuthEnabled) {
    req.flash('error', 'Google login is not configured yet.');
    return res.redirect('/login');
  }

  passport.authenticate('google', { scope: ['profile', 'email'], session: false })(req, res, next);
});

router.get('/auth/google/callback', (req, res, next) => {
  if (!passport.googleOAuthEnabled) {
    req.flash('error', 'Google login is not configured yet.');
    return res.redirect('/login');
  }

  passport.authenticate('google', { session: false, failureRedirect: '/login?error=google_failed' })(req, res, next);
}, (req, res) => {
  const user = req.user;
  if (!user) {
    req.flash('error', 'Google login failed. Please try again.');
    return res.redirect('/login');
  }
  req.session.user = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role || 'user',
  };
  res.redirect(user.role === 'admin' ? '/admin/dashboard' : '/user/dashboard');
});

// ─────────────────────────────────────────────────
//  FORGOT PASSWORD (OTP via email)
// ─────────────────────────────────────────────────

router.get('/forgot-password', redirectIfLoggedIn, (req, res) => {
  res.render('forgot-password', { title: 'Forgot Password' });
});

router.post('/forgot-password', async (req, res) => {
  try {
    const email = (req.body.email || '').trim();
    if (!email) {
      req.flash('error', 'Please enter your email address.');
      return res.redirect('/forgot-password');
    }

    const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email]);

    // Always show the same message to prevent email enumeration
    if (rows.length === 0) {
      req.flash('success', 'If an account exists for that email, a reset code has been sent.');
      return res.redirect('/forgot-password');
    }

    const user = rows[0];

    // Google-only accounts have no password to reset
    if (!user.password) {
      req.flash('error', 'This account uses Google login. Please sign in with Google.');
      return res.redirect('/login');
    }

    const otp = generateOTP();
    const expires = otpExpiry(10);

    await db.query(
      'UPDATE users SET email_otp = ?, email_otp_expires = ? WHERE id = ?',
      [otp, expires, user.id]
    );

    try {
      await sendPasswordResetOTP(email, user.name, otp);
    } catch (mailErr) {
      console.error('Email send failed (password reset OTP):', mailErr.message);
    }

    req.session.resetEmail = email;
    req.flash('success', 'A 6-digit reset code has been sent to your email.');
    res.redirect('/reset-password-otp');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Something went wrong. Please try again.');
    res.redirect('/forgot-password');
  }
});

// ─────────────────────────────────────────────────
//  RESET PASSWORD VIA OTP
// ─────────────────────────────────────────────────

router.get('/reset-password-otp', redirectIfLoggedIn, (req, res) => {
  const email = req.session.resetEmail;
  if (!email) return res.redirect('/forgot-password');
  res.render('reset-password-otp', { title: 'Reset Password', email });
});

router.post('/reset-password-otp', async (req, res) => {
  try {
    const email = req.session.resetEmail;
    if (!email) return res.redirect('/forgot-password');

    const { otp, password, confirmPassword } = req.body;

    if (!otp || !password || !confirmPassword) {
      req.flash('error', 'All fields are required.');
      return res.redirect('/reset-password-otp');
    }
    if (password !== confirmPassword) {
      req.flash('error', 'Passwords do not match.');
      return res.redirect('/reset-password-otp');
    }
    if (password.length < 6) {
      req.flash('error', 'Password must be at least 6 characters.');
      return res.redirect('/reset-password-otp');
    }

    const [rows] = await db.query(
      'SELECT * FROM users WHERE email = ? AND email_otp = ? AND email_otp_expires > NOW()',
      [email, otp.trim()]
    );

    if (rows.length === 0) {
      req.flash('error', 'Invalid or expired code. Please request a new one.');
      return res.redirect('/reset-password-otp');
    }

    const hashed = await bcrypt.hash(password, 10);
    await db.query(
      'UPDATE users SET password = ?, email_otp = NULL, email_otp_expires = NULL WHERE id = ?',
      [hashed, rows[0].id]
    );

    delete req.session.resetEmail;
    req.flash('success', 'Password reset successfully! Please log in with your new password.');
    res.redirect('/login');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Something went wrong. Please try again.');
    res.redirect('/reset-password-otp');
  }
});

router.post('/resend-reset-otp', async (req, res) => {
  try {
    const email = req.session.resetEmail;
    if (!email) return res.redirect('/forgot-password');

    const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
    if (rows.length === 0) return res.redirect('/forgot-password');

    const otp = generateOTP();
    const expires = otpExpiry(10);

    await db.query(
      'UPDATE users SET email_otp = ?, email_otp_expires = ? WHERE id = ?',
      [otp, expires, rows[0].id]
    );

    try {
      await sendPasswordResetOTP(email, rows[0].name, otp);
    } catch (mailErr) {
      console.error('Email resend failed (reset OTP):', mailErr.message);
    }

    req.flash('success', 'A new reset code has been sent to your email.');
    res.redirect('/reset-password-otp');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Could not resend code. Please try again.');
    res.redirect('/reset-password-otp');
  }
});

// ─────────────────────────────────────────────────
//  LOGOUT
// ─────────────────────────────────────────────────

router.get('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error(err);
    }
    res.clearCookie('connect.sid');
    setNoCacheHeaders(res);
    res.setHeader('Clear-Site-Data', '"cache", "storage"');
    res.redirect('/login');
  });
});

module.exports = router;
