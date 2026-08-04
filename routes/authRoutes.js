const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const db = require('../config/db');
const { redirectIfLoggedIn, setNoCacheHeaders } = require('../middleware/auth');

// GET register page
router.get('/register', redirectIfLoggedIn, (req, res) => {
  res.render('register', { title: 'Register' });
});

// POST register - always creates a "user" role account.
// Admin accounts are NOT self-registerable here for security;
// they are seeded via config/initDb.js or created by an existing admin.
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
    await db.query(
      "INSERT INTO users (name, email, password, phone, role, status) VALUES (?, ?, ?, ?, 'user', 'active')",
      [name, email, hashed, phone || null]
    );

    req.flash('success', 'Registration successful. Please log in.');
    res.redirect('/login');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Something went wrong during registration.');
    res.redirect('/register');
  }
});

// GET login page
router.get('/login', redirectIfLoggedIn, (req, res) => {
  res.render('login', { title: 'Login' });
});

// POST login - works for both admin and user; role decides redirect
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

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      req.flash('error', 'Invalid email or password.');
      return res.redirect('/login');
    }

    req.session.user = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    };

    res.redirect(user.role === 'admin' ? '/admin/dashboard' : '/user/dashboard');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Something went wrong during login.');
    res.redirect('/login');
  }
});

// GET forgot-password page
router.get('/forgot-password', redirectIfLoggedIn, (req, res) => {
  res.render('forgot-password', { title: 'Forgot Password' });
});

// POST forgot-password - generates a reset link.
// NOTE: this project has no email service configured, so instead of emailing
// the link we show it directly on the confirmation page. In production,
// replace that with an actual email send (e.g. nodemailer) and stop
// displaying the link on screen.
router.post('/forgot-password', async (req, res) => {
  try {
    const email = (req.body.email || '').trim();
    if (!email) {
      req.flash('error', 'Please enter your email address.');
      return res.redirect('/forgot-password');
    }

    const [rows] = await db.query('SELECT id FROM users WHERE email = ?', [email]);

    // Always show the same generic confirmation, whether or not the email
    // exists, so this form can't be used to check which emails are registered.
    if (rows.length === 0) {
      req.flash('success', 'If an account exists for that email, a reset link has been generated.');
      return res.redirect('/forgot-password');
    }

    const token = crypto.randomBytes(32).toString('hex');
    const expires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await db.query('UPDATE users SET reset_token = ?, reset_token_expires = ? WHERE id = ?', [
      token,
      expires,
      rows[0].id,
    ]);

    const resetLink = `${req.protocol}://${req.get('host')}/reset-password/${token}`;
    res.render('forgot-password-sent', { title: 'Reset Link Generated', resetLink });
  } catch (err) {
    console.error(err);
    req.flash('error', 'Something went wrong. Please try again.');
    res.redirect('/forgot-password');
  }
});

// GET reset-password page - validates the token before showing the form.
router.get('/reset-password/:token', redirectIfLoggedIn, async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT id FROM users WHERE reset_token = ? AND reset_token_expires > NOW()',
      [req.params.token]
    );
    if (rows.length === 0) {
      req.flash('error', 'This reset link is invalid or has expired. Please request a new one.');
      return res.redirect('/forgot-password');
    }
    res.render('reset-password', { title: 'Reset Password', token: req.params.token });
  } catch (err) {
    console.error(err);
    req.flash('error', 'Something went wrong. Please try again.');
    res.redirect('/forgot-password');
  }
});

// POST reset-password - validates token + password, then updates it.
router.post('/reset-password/:token', async (req, res) => {
  try {
    const { password, confirmPassword } = req.body;
    const token = req.params.token;

    const [rows] = await db.query(
      'SELECT id FROM users WHERE reset_token = ? AND reset_token_expires > NOW()',
      [token]
    );
    if (rows.length === 0) {
      req.flash('error', 'This reset link is invalid or has expired. Please request a new one.');
      return res.redirect('/forgot-password');
    }

    if (!password || !confirmPassword) {
      req.flash('error', 'Please fill in both password fields.');
      return res.redirect(`/reset-password/${token}`);
    }
    if (password !== confirmPassword) {
      req.flash('error', 'Passwords do not match.');
      return res.redirect(`/reset-password/${token}`);
    }
    if (password.length < 6) {
      req.flash('error', 'Password must be at least 6 characters.');
      return res.redirect(`/reset-password/${token}`);
    }

    const hashed = await bcrypt.hash(password, 10);
    await db.query(
      'UPDATE users SET password = ?, reset_token = NULL, reset_token_expires = NULL WHERE id = ?',
      [hashed, rows[0].id]
    );

    req.flash('success', 'Password reset. Please log in with your new password.');
    res.redirect('/login');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Something went wrong. Please try again.');
    res.redirect('/forgot-password');
  }
});

// Logout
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
