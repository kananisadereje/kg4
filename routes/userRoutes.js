const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { isUser } = require('../middleware/auth');
const { upload, MAX_FILES_PER_POST } = require('../utils/upload');
const { detectMediaType } = require('../utils/postType');
const { attachMedia } = require('../utils/attachMedia');

// User dashboard - shows their own posts (with all attached media) and status
router.get('/dashboard', isUser, async (req, res) => {
  try {
    const [posts] = await db.query(
      'SELECT * FROM posts WHERE user_id = ? ORDER BY created_at DESC',
      [req.session.user.id]
    );
    await attachMedia(posts);
    res.render('user/dashboard', { title: 'My Dashboard', posts });
  } catch (err) {
    console.error(err);
    req.flash('error', 'Could not load your posts.');
    res.render('user/dashboard', { title: 'My Dashboard', posts: [] });
  }
});

// Show create-post form
router.get('/posts/new', isUser, (req, res) => {
  res.render('user/create-post', { title: 'New Post', maxFiles: MAX_FILES_PER_POST });
});

// Handle post creation - accepts ANY NUMBER of photos/videos (up to the safety cap)
// plus optional text. Every file becomes its own row in post_media.
router.post('/posts/new', isUser, upload.array('media', MAX_FILES_PER_POST), async (req, res) => {
  const wantsJson = req.xhr || (req.headers.accept && req.headers.accept.includes('application/json'));
  try {
    const { content, title } = req.body;
    const files = req.files || [];

    if ((!content || content.trim() === '') && files.length === 0) {
      const msg = 'Say something or attach at least one photo/video before posting.';
      if (wantsJson) return res.status(400).json({ success: false, message: msg });
      req.flash('error', msg);
      return res.redirect('/user/posts/new');
    }

    const [result] = await db.query(
      `INSERT INTO posts (user_id, title, content, status) VALUES (?, ?, ?, 'pending')`,
      [req.session.user.id, title || null, content || null]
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
      return res.json({
        success: true,
        message: 'Post submitted. It will be visible once an admin approves it.',
        redirect: '/user/dashboard',
      });
    }
    req.flash('success', 'Post submitted. It will be visible once an admin approves it.');
    res.redirect('/user/dashboard');
  } catch (err) {
    console.error(err);
    const msg = err.message || 'Could not submit post.';
    if (wantsJson) return res.status(500).json({ success: false, message: msg });
    req.flash('error', msg);
    res.redirect('/user/posts/new');
  }
});

// Edit own post - only allowed while still pending (once reviewed, it's locked)
router.get('/posts/:id/edit', isUser, async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM posts WHERE id = ? AND user_id = ?',
      [req.params.id, req.session.user.id]
    );
    if (rows.length === 0) {
      req.flash('error', 'Post not found.');
      return res.redirect('/user/dashboard');
    }
    if (rows[0].status !== 'pending' && rows[0].status !== 'rejected') {
      req.flash('error', 'Only pending or rejected posts can be edited.');
      return res.redirect('/user/dashboard');
    }
    const post = rows[0];
    await attachMedia([post]);
    res.render('user/edit-post', { title: 'Edit Post', post, maxFiles: MAX_FILES_PER_POST });
  } catch (err) {
    console.error(err);
    req.flash('error', 'Could not load post.');
    res.redirect('/user/dashboard');
  }
});

router.post('/posts/:id/edit', isUser, upload.array('media', MAX_FILES_PER_POST), async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM posts WHERE id = ? AND user_id = ?',
      [req.params.id, req.session.user.id]
    );
    if (rows.length === 0) {
      req.flash('error', 'Post not found.');
      return res.redirect('/user/dashboard');
    }
    if (rows[0].status !== 'pending' && rows[0].status !== 'rejected') {
      req.flash('error', 'Only pending or rejected posts can be edited.');
      return res.redirect('/user/dashboard');
    }
    const wasRejected = rows[0].status === 'rejected';

    const { title, content } = req.body;
    await db.query(
      "UPDATE posts SET title = ?, content = ?, status = 'pending', admin_note = NULL, reviewed_by = NULL WHERE id = ?",
      [title || null, content || null, req.params.id]
    );

    // Remove any media the user checked "remove" on
    const removeIds = [].concat(req.body.removeMedia || []);
    if (removeIds.length > 0) {
      const placeholders = removeIds.map(() => '?').join(',');
      await db.query(
        `DELETE FROM post_media WHERE post_id = ? AND id IN (${placeholders})`,
        [req.params.id, ...removeIds]
      );
    }

    // Append any newly attached files
    const files = req.files || [];
    for (const file of files) {
      const mediaType = detectMediaType(file);
      await db.query(
        'INSERT INTO post_media (post_id, file_path, media_type) VALUES (?, ?, ?)',
        [req.params.id, '/uploads/' + file.filename, mediaType]
      );
    }

    req.flash('success', wasRejected ? 'Post updated and resubmitted for review.' : 'Post updated.');
    res.redirect('/user/dashboard');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Could not update post.');
    res.redirect('/user/dashboard');
  }
});

// Delete own post (cascades to its post_media rows via FK)
router.post('/posts/:id/delete', isUser, async (req, res) => {
  try {
    await db.query('DELETE FROM posts WHERE id = ? AND user_id = ?', [req.params.id, req.session.user.id]);
    req.flash('success', 'Post deleted.');
    res.redirect('/user/dashboard');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Could not delete post.');
    res.redirect('/user/dashboard');
  }
});

module.exports = router;
