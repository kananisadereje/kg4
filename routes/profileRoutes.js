const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const db = require('../config/db');
const { isAuthenticated } = require('../middleware/auth');
const { profileUpload } = require('../utils/upload');

const PROFILE_FIELDS = `
  id, name, email, role, status, phone, profile_image, bio,
  education, age, gender, address, occupation, created_at
`;

// Shortcut: "My Profile" -> your own profile view
router.get('/', isAuthenticated, (req, res) => {
  res.redirect(`/profile/${req.session.user.id}`);
});

// View any user's profile (read-only). Their post history is public info
// already shown on Home; this just centralizes their bio/contact details.
router.get('/:id', isAuthenticated, async (req, res) => {
  try {
    const [rows] = await db.query(`SELECT ${PROFILE_FIELDS} FROM users WHERE id = ?`, [req.params.id]);
    if (rows.length === 0) {
      req.flash('error', 'Profile not found.');
      return res.redirect('/');
    }
    const isOwnProfile = req.session.user.id === parseInt(req.params.id, 10);
    res.render('profile/view', { title: 'Profile', profileUser: rows[0], isOwnProfile });
  } catch (err) {
    console.error(err);
    req.flash('error', 'Could not load profile.');
    res.redirect('/');
  }
});

// Edit form - own profile only
router.get('/:id/edit', isAuthenticated, async (req, res) => {
  try {
    if (req.session.user.id !== parseInt(req.params.id, 10)) {
      req.flash('error', 'You can only edit your own profile.');
      return res.redirect(`/profile/${req.session.user.id}`);
    }
    const [rows] = await db.query(`SELECT ${PROFILE_FIELDS} FROM users WHERE id = ?`, [req.params.id]);
    if (rows.length === 0) {
      req.flash('error', 'Profile not found.');
      return res.redirect('/');
    }
    res.render('profile/edit', { title: 'Edit Profile', profileUser: rows[0] });
  } catch (err) {
    console.error(err);
    req.flash('error', 'Could not load profile.');
    res.redirect('/');
  }
});

// Save profile changes: name, password (optional), bio, profile image,
// education, age, gender, address, occupation, phone
router.post('/:id/edit', isAuthenticated, profileUpload.single('profileImage'), async (req, res) => {
  try {
    if (req.session.user.id !== parseInt(req.params.id, 10)) {
      req.flash('error', 'You can only edit your own profile.');
      return res.redirect(`/profile/${req.session.user.id}`);
    }

    const {
      name, phone, bio, education, age, gender, address, occupation,
      newPassword, confirmNewPassword
    } = req.body;

    if (!name || name.trim() === '') {
      req.flash('error', 'Name cannot be empty.');
      return res.redirect(`/profile/${req.params.id}/edit`);
    }

    if (newPassword && newPassword.trim() !== '') {
      if (newPassword.length < 6) {
        req.flash('error', 'New password must be at least 6 characters.');
        return res.redirect(`/profile/${req.params.id}/edit`);
      }
      if (newPassword !== confirmNewPassword) {
        req.flash('error', 'New password and confirmation do not match.');
        return res.redirect(`/profile/${req.params.id}/edit`);
      }
    }

    const fields = {
      name: name.trim(),
      phone: phone || null,
      bio: bio || null,
      education: education || null,
      age: age ? parseInt(age, 10) : null,
      gender: ['male', 'female', 'other'].includes(gender) ? gender : null,
      address: address || null,
      occupation: occupation || null
    };

    if (req.file) {
      fields.profile_image = '/uploads/profiles/' + req.file.filename;
    }

    let setClause = Object.keys(fields).map((k) => `${k} = ?`).join(', ');
    let values = Object.values(fields);

    if (newPassword && newPassword.trim() !== '') {
      const hashed = await bcrypt.hash(newPassword, 10);
      setClause += ', password = ?';
      values.push(hashed);
    }

    values.push(req.params.id);

    await db.query(`UPDATE users SET ${setClause} WHERE id = ?`, values);

    // Keep session name in sync if it changed
    req.session.user.name = fields.name;

    req.flash('success', 'Profile updated.');
    res.redirect(`/profile/${req.params.id}`);
  } catch (err) {
    console.error(err);
    req.flash('error', err.message || 'Could not update profile.');
    res.redirect(`/profile/${req.params.id}/edit`);
  }
});

module.exports = router;
