const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const db = require('../config/db');
const { isAdmin } = require('../middleware/auth');
const { upload, MAX_FILES_PER_POST } = require('../utils/upload');
const { detectMediaType } = require('../utils/postType');
const { attachMedia } = require('../utils/attachMedia');

function redirectBack(req, res, fallback = '/admin/dashboard') {
  const referrer = req.get('Referrer');
  res.redirect(referrer || fallback);
}

// Admin's own composer - unlike user posts, these publish immediately
// (status = 'approved') and show up on the public home page right away.
// Supports any number of photo/video attachments, same as the user composer.
router.get('/posts/new', isAdmin, (req, res) => {
  res.render('admin/create-post', { title: 'New Post', maxFiles: MAX_FILES_PER_POST });
});

router.post('/posts/new', isAdmin, upload.array('media', MAX_FILES_PER_POST), async (req, res) => {
  const wantsJson = req.xhr || (req.headers.accept && req.headers.accept.includes('application/json'));
  try {
    const { content, title } = req.body;
    const files = req.files || [];

    if ((!content || content.trim() === '') && files.length === 0) {
      const msg = 'Say something or attach at least one photo/video before posting.';
      if (wantsJson) return res.status(400).json({ success: false, message: msg });
      req.flash('error', msg);
      return res.redirect('/admin/posts/new');
    }

    const [result] = await db.query(
      `INSERT INTO posts (user_id, title, content, status, reviewed_by) VALUES (?, ?, ?, 'approved', ?)`,
      [req.session.user.id, title || null, content || null, req.session.user.id]
    );
    const postId = result.insertId;

    for (const file of files) {
      const mediaType = detectMediaType(file);
      await db.query(
        'INSERT INTO post_media (post_id, file_path, media_type) VALUES (?, ?, ?)',
        [postId, '/uploads/' + file.filename, mediaType]
      );
    }

    if (wantsJson) {
      return res.json({ success: true, message: 'Post published to the home page.', redirect: '/' });
    }
    req.flash('success', 'Post published to the home page.');
    res.redirect('/');
  } catch (err) {
    console.error(err);
    const msg = err.message || 'Could not publish post.';
    if (wantsJson) return res.status(500).json({ success: false, message: msg });
    req.flash('error', msg);
    res.redirect('/admin/posts/new');
  }
});

// Admin dashboard - overview + reviewable posts queue (with all attached media)
router.get('/dashboard', isAdmin, async (req, res) => {
  try {
    const statusFilter = req.query.status || 'pending'; // pending | approved | rejected | all
    let query = `
      SELECT posts.*, users.name AS author_name, users.email AS author_email
      FROM posts JOIN users ON posts.user_id = users.id
    `;
    const params = [];
    if (statusFilter !== 'all') {
      query += ' WHERE posts.status = ?';
      params.push(statusFilter);
    }
    query += ' ORDER BY posts.created_at DESC';

    const [posts] = await db.query(query, params);
    await attachMedia(posts);

    const [[counts]] = await db.query(`
      SELECT
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending,
        SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) AS approved,
        SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) AS rejected,
        COUNT(*) AS total
      FROM posts
    `);

    const [[userCounts]] = await db.query(`
      SELECT
        SUM(CASE WHEN role = 'user' THEN 1 ELSE 0 END) AS totalUsers,
        SUM(CASE WHEN status = 'blocked' THEN 1 ELSE 0 END) AS blockedUsers
      FROM users
    `);

    res.render('admin/dashboard', {
      title: 'Admin Dashboard',
      posts,
      counts,
      userCounts,
      statusFilter
    });
  } catch (err) {
    console.error(err);
    req.flash('error', 'Could not load dashboard.');
    res.render('admin/dashboard', { title: 'Admin Dashboard', posts: [], counts: {}, userCounts: {}, statusFilter: 'pending' });
  }
});

// Approve a post
router.post('/posts/:id/approve', isAdmin, async (req, res) => {
  try {
    await db.query(
      "UPDATE posts SET status = 'approved', reviewed_by = ?, admin_note = NULL WHERE id = ?",
      [req.session.user.id, req.params.id]
    );
    req.flash('success', 'Post approved.');
    redirectBack(req, res);
  } catch (err) {
    console.error(err);
    req.flash('error', 'Could not approve post.');
    redirectBack(req, res);
  }
});

// Reject a post (optional reason)
router.post('/posts/:id/reject', isAdmin, async (req, res) => {
  try {
    const { reason } = req.body;
    await db.query(
      "UPDATE posts SET status = 'rejected', reviewed_by = ?, admin_note = ? WHERE id = ?",
      [req.session.user.id, reason || null, req.params.id]
    );
    req.flash('success', 'Post rejected and sent back to the user to edit and resubmit.');
    redirectBack(req, res);
  } catch (err) {
    console.error(err);
    req.flash('error', 'Could not reject post.');
    redirectBack(req, res);
  }
});

// Edit any post's content (admin override) + add/remove attached media
router.get('/posts/:id/edit', isAdmin, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT posts.*, users.name AS author_name FROM posts JOIN users ON posts.user_id = users.id WHERE posts.id = ?`,
      [req.params.id]
    );
    if (rows.length === 0) {
      req.flash('error', 'Post not found.');
      return res.redirect('/admin/dashboard');
    }
    const post = rows[0];
    await attachMedia([post]);
    res.render('admin/edit-post', { title: 'Edit Post', post, maxFiles: MAX_FILES_PER_POST });
  } catch (err) {
    console.error(err);
    req.flash('error', 'Could not load post.');
    res.redirect('/admin/dashboard');
  }
});

router.post('/posts/:id/edit', isAdmin, upload.array('media', MAX_FILES_PER_POST), async (req, res) => {
  try {
    const { title, content } = req.body;
    await db.query('UPDATE posts SET title = ?, content = ? WHERE id = ?', [title || null, content || null, req.params.id]);

    const removeIds = [].concat(req.body.removeMedia || []);
    if (removeIds.length > 0) {
      const placeholders = removeIds.map(() => '?').join(',');
      await db.query(
        `DELETE FROM post_media WHERE post_id = ? AND id IN (${placeholders})`,
        [req.params.id, ...removeIds]
      );
    }

    const files = req.files || [];
    for (const file of files) {
      const mediaType = detectMediaType(file);
      await db.query(
        'INSERT INTO post_media (post_id, file_path, media_type) VALUES (?, ?, ?)',
        [req.params.id, '/uploads/' + file.filename, mediaType]
      );
    }

    req.flash('success', 'Post updated.');
    res.redirect('/admin/dashboard');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Could not update post.');
    res.redirect('/admin/dashboard');
  }
});

// Delete any post (cascades to its post_media rows via FK)
router.post('/posts/:id/delete', isAdmin, async (req, res) => {
  try {
    await db.query('DELETE FROM posts WHERE id = ?', [req.params.id]);
    req.flash('success', 'Post deleted.');
    redirectBack(req, res);
  } catch (err) {
    console.error(err);
    req.flash('error', 'Could not delete post.');
    redirectBack(req, res);
  }
});

// ---- User management ----

router.get('/users', isAdmin, async (req, res) => {
  try {
    const [users] = await db.query('SELECT id, name, email, role, status, profile_image, created_at FROM users ORDER BY created_at DESC');
    res.render('admin/users', { title: 'Manage Users', users });
  } catch (err) {
    console.error(err);
    req.flash('error', 'Could not load users.');
    res.render('admin/users', { title: 'Manage Users', users: [] });
  }
});

router.get('/users/:id/edit', isAdmin, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT id, name, email, role, status FROM users WHERE id = ?', [req.params.id]);
    if (rows.length === 0) {
      req.flash('error', 'User not found.');
      return res.redirect('/admin/users');
    }
    res.render('admin/edit-user', { title: 'Edit User', targetUser: rows[0] });
  } catch (err) {
    console.error(err);
    req.flash('error', 'Could not load user.');
    res.redirect('/admin/users');
  }
});

router.post('/users/:id/edit', isAdmin, async (req, res) => {
  try {
    const { name, email, role, status, password } = req.body;

    if (password && password.trim() !== '') {
      const hashed = await bcrypt.hash(password, 10);
      await db.query(
        'UPDATE users SET name = ?, email = ?, role = ?, status = ?, password = ? WHERE id = ?',
        [name, email, role, status, hashed, req.params.id]
      );
    } else {
      await db.query(
        'UPDATE users SET name = ?, email = ?, role = ?, status = ? WHERE id = ?',
        [name, email, role, status, req.params.id]
      );
    }

    req.flash('success', 'User updated.');
    res.redirect('/admin/users');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Could not update user (email may already be in use).');
    res.redirect('/admin/users');
  }
});

router.post('/users/:id/delete', isAdmin, async (req, res) => {
  try {
    if (parseInt(req.params.id, 10) === req.session.user.id) {
      req.flash('error', 'You cannot delete your own account while logged in.');
      return res.redirect('/admin/users');
    }
    await db.query('DELETE FROM users WHERE id = ?', [req.params.id]);
    req.flash('success', 'User deleted.');
    res.redirect('/admin/users');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Could not delete user.');
    res.redirect('/admin/users');
  }
});

router.get('/users/new', isAdmin, (req, res) => {
  res.render('admin/new-user', { title: 'Add New User' });
});

router.post('/users/new', isAdmin, async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    const [existing] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      req.flash('error', 'Email already in use.');
      return res.redirect('/admin/users/new');
    }
    const hashed = await bcrypt.hash(password, 10);
    await db.query(
      "INSERT INTO users (name, email, password, role, status) VALUES (?, ?, ?, ?, 'active')",
      [name, email, hashed, role === 'admin' ? 'admin' : 'user']
    );
    req.flash('success', 'User created.');
    res.redirect('/admin/users');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Could not create user.');
    res.redirect('/admin/users/new');
  }
});

module.exports = router;
