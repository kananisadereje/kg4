const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { isAuthenticated } = require('../middleware/auth');
const { chatUpload } = require('../utils/upload');

router.use(isAuthenticated);

// Inbox: everyone you could chat with, most recent conversation first.
router.get('/', async (req, res) => {
  try {
    const meId = req.session.user.id;

    const [users] = await db.query(
      `SELECT id, name, role, profile_image FROM users WHERE id != ? ORDER BY name ASC`,
      [meId]
    );

    const [convoRows] = await db.query(
      `SELECT
         CASE WHEN sender_id = ? THEN receiver_id ELSE sender_id END AS other_id,
         MAX(created_at) AS last_at,
         SUM(CASE WHEN receiver_id = ? AND is_read = 0 THEN 1 ELSE 0 END) AS unread
       FROM messages
       WHERE sender_id = ? OR receiver_id = ?
       GROUP BY other_id`,
      [meId, meId, meId, meId]
    );
    const convoByUser = {};
    for (const row of convoRows) convoByUser[row.other_id] = row;

    const [lastBodies] = await db.query(
      `SELECT m1.* FROM messages m1
       INNER JOIN (
         SELECT
           CASE WHEN sender_id = ? THEN receiver_id ELSE sender_id END AS other_id,
           MAX(id) AS max_id
         FROM messages
         WHERE sender_id = ? OR receiver_id = ?
         GROUP BY other_id
       ) latest ON latest.max_id = m1.id`,
      [meId, meId, meId]
    );
    const lastBodyByUser = {};
    for (const row of lastBodies) {
      const otherId = row.sender_id === meId ? row.receiver_id : row.sender_id;
      lastBodyByUser[otherId] = row;
    }

    const contacts = users.map((u) => ({
      ...u,
      lastMessage: lastBodyByUser[u.id] || null,
      lastAt: convoByUser[u.id] ? convoByUser[u.id].last_at : null,
      unread: convoByUser[u.id] ? Number(convoByUser[u.id].unread) : 0,
    }));

    contacts.sort((a, b) => {
      if (a.lastAt && b.lastAt) return new Date(b.lastAt) - new Date(a.lastAt);
      if (a.lastAt) return -1;
      if (b.lastAt) return 1;
      return a.name.localeCompare(b.name);
    });

    const totalUnread = contacts.reduce((sum, c) => sum + c.unread, 0);

    res.render('messages/inbox', { title: 'Messages', contacts, totalUnread });
  } catch (err) {
    console.error(err);
    req.flash('error', 'Could not load messages.');
    res.redirect('/');
  }
});

// Conversation thread with one other user.
router.get('/:userId', async (req, res) => {
  try {
    const meId = req.session.user.id;
    const otherId = parseInt(req.params.userId, 10);
    if (!Number.isInteger(otherId)) {
      req.flash('error', 'Invalid user.');
      return res.redirect('/messages');
    }

    if (otherId === meId) {
      req.flash('error', "You can't message yourself.");
      return res.redirect('/messages');
    }

    const [[otherUser]] = await db.query(
      'SELECT id, name, role, profile_image FROM users WHERE id = ?',
      [otherId]
    );
    if (!otherUser) {
      req.flash('error', 'That user does not exist.');
      return res.redirect('/messages');
    }

    const [thread] = await db.query(
      `SELECT * FROM messages
       WHERE (sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?)
       ORDER BY created_at ASC`,
      [meId, otherId, otherId, meId]
    );

    const byId = {};
    for (const m of thread) byId[m.id] = m;
    for (const m of thread) {
      m.repliedMessage = m.reply_to_id ? byId[m.reply_to_id] || null : null;
    }

    await db.query(
      'UPDATE messages SET is_read = 1 WHERE sender_id = ? AND receiver_id = ? AND is_read = 0',
      [otherId, meId]
    );

    const [contacts] = await db.query(
      'SELECT id, name, role FROM users WHERE id != ? ORDER BY name ASC',
      [meId]
    );

    res.render('messages/thread', { title: `Chat with ${otherUser.name}`, otherUser, thread, meId, contacts });
  } catch (err) {
    console.error(err);
    req.flash('error', 'Could not open that conversation.');
    res.redirect('/messages');
  }
});

// Validate permission to perform an action (Copy, Share, Edit, Delete) on a message.
router.get('/action/validate/:messageId', async (req, res) => {
  try {
    const meId = req.session.user.id;
    const messageId = parseInt(req.params.messageId, 10);

    const [[msg]] = await db.query('SELECT * FROM messages WHERE id = ?', [messageId]);
    if (!msg) {
      return res.status(404).json({ success: false, error: 'Message not found.' });
    }

    const isParticipant = (msg.sender_id === meId || msg.receiver_id === meId);
    const isAdminUser = (req.session.user.role === 'admin');

    if (!isParticipant && !isAdminUser) {
      return res.status(403).json({ success: false, error: 'You do not have permission to access this message.' });
    }

    res.json({
      success: true,
      body: msg.body,
      attachment_path: msg.attachment_path,
      attachment_type: msg.attachment_type,
      is_sender: msg.sender_id === meId,
      is_admin: isAdminUser
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Internal server error.' });
  }
});

// Forward a message: text and/or attachment, cloned and sent to another contact.
router.post('/forward/:messageId', async (req, res) => {
  try {
    const meId = req.session.user.id;
    const messageId = parseInt(req.params.messageId, 10);
    const targetUserId = parseInt(req.body.targetUserId, 10);

    if (!targetUserId) {
      req.flash('error', 'Please select a recipient to forward to.');
      return res.redirect('/messages');
    }

    if (targetUserId === meId) {
      req.flash('error', "You can't forward a message to yourself.");
      return res.redirect('/messages');
    }

    const [[msg]] = await db.query('SELECT * FROM messages WHERE id = ?', [messageId]);
    if (!msg) {
      req.flash('error', 'Original message not found.');
      return res.redirect('/messages');
    }

    // Permission check: participant in original message conversation OR admin
    const isParticipant = (msg.sender_id === meId || msg.receiver_id === meId);
    const isAdminUser = (req.session.user.role === 'admin');
    if (!isParticipant && !isAdminUser) {
      req.flash('error', 'You do not have permission to forward this message.');
      return res.redirect('/messages');
    }

    const [[targetUser]] = await db.query('SELECT id FROM users WHERE id = ?', [targetUserId]);
    if (!targetUser) {
      req.flash('error', 'Recipient user does not exist.');
      return res.redirect('/messages');
    }

    await db.query(
      'INSERT INTO messages (sender_id, receiver_id, body, attachment_path, attachment_type, is_edited) VALUES (?, ?, ?, ?, ?, ?)',
      [meId, targetUserId, msg.body, msg.attachment_path, msg.attachment_type, msg.is_edited]
    );

    req.flash('success', 'Message forwarded.');
    res.redirect(`/messages/${targetUserId}`);
  } catch (err) {
    console.error(err);
    req.flash('error', 'Could not forward message.');
    res.redirect('/messages');
  }
});

// Send a message: text and/or a photo/voice attachment, optionally replying to another message.
router.post('/:userId', (req, res, next) => {
  chatUpload.single('attachment')(req, res, (err) => {
    if (err) {
      req.flash('error', err.message || 'Could not upload attachment.');
      return res.redirect(`/messages/${req.params.userId}`);
    }
    next();
  });
}, async (req, res) => {
  try {
    const meId = req.session.user.id;
    const otherId = parseInt(req.params.userId, 10);
    if (!Number.isInteger(otherId)) {
      req.flash('error', 'Invalid user.');
      return res.redirect('/messages');
    }
    const body = (req.body.body || '').trim();
    const attachmentKind = (req.body.attachment_kind || '').trim(); // 'photo' or 'voice', set by the client
    let replyToId = parseInt(req.body.reply_to_id, 10);
    if (!Number.isInteger(replyToId)) replyToId = null;

    if (otherId === meId) {
      req.flash('error', "You can't message yourself.");
      return res.redirect('/messages');
    }

    // Validate: need at least text or an attachment.
    if (!body && !req.file) {
      req.flash('error', 'Write a message or attach a photo/voice recording.');
      return res.redirect(`/messages/${otherId}`);
    }

    const [[otherUser]] = await db.query('SELECT id FROM users WHERE id = ?', [otherId]);
    if (!otherUser) {
      req.flash('error', 'That user does not exist.');
      return res.redirect('/messages');
    }

    // Validate the reply actually belongs to this conversation, so you can't
    // spoof a reply pointing at some unrelated private message.
    if (replyToId) {
      const [[repliedMsg]] = await db.query(
        `SELECT id FROM messages WHERE id = ?
         AND ((sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?))`,
        [replyToId, meId, otherId, otherId, meId]
      );
      if (!repliedMsg) replyToId = null;
    }

    let attachmentPath = null;
    let attachmentType = null;
    if (req.file) {
      attachmentPath = '/uploads/chat/' + req.file.filename;
      attachmentType = attachmentKind === 'voice' || req.file.mimetype.startsWith('audio/') ? 'voice' : 'photo';
    }

    await db.query(
      'INSERT INTO messages (sender_id, receiver_id, body, attachment_path, attachment_type, reply_to_id) VALUES (?, ?, ?, ?, ?, ?)',
      [meId, otherId, body ? body.slice(0, 2000) : null, attachmentPath, attachmentType, replyToId]
    );

    res.redirect(`/messages/${otherId}`);
  } catch (err) {
    console.error(err);
    req.flash('error', 'Could not send message.');
    res.redirect('/messages');
  }
});

// Edit a message. Validates the message exists, belongs to this
// conversation, and was sent BY the current user OR user is admin.
router.post('/:userId/:messageId/edit', (req, res, next) => {
  chatUpload.single('attachment')(req, res, (err) => {
    if (err) {
      req.flash('error', err.message || 'Could not upload attachment.');
      return res.redirect(`/messages/${req.params.userId}`);
    }
    next();
  });
}, async (req, res) => {
  try {
    const meId = req.session.user.id;
    const otherId = parseInt(req.params.userId, 10);
    if (!Number.isInteger(otherId)) {
      req.flash('error', 'Invalid user.');
      return res.redirect('/messages');
    }
    const messageId = parseInt(req.params.messageId, 10);
    if (!Number.isInteger(messageId)) {
      req.flash('error', 'Invalid message.');
      return res.redirect(`/messages/${otherId}`);
    }
    const body = (req.body.body || '').trim();
    const attachmentKind = (req.body.attachment_kind || '').trim();
    const removeAttachment = req.body.remove_attachment === 'true' || req.body.remove_attachment === '1';

    const [[msg]] = await db.query('SELECT * FROM messages WHERE id = ?', [messageId]);
    if (!msg) {
      req.flash('error', 'Message not found.');
      return res.redirect(`/messages/${otherId}`);
    }

    const isSender = (msg.sender_id === meId);
    const isAdminUser = (req.session.user.role === 'admin');
    if (!isSender && !isAdminUser) {
      req.flash('error', 'You do not have permission to edit this message.');
      return res.redirect(`/messages/${otherId}`);
    }

    const inThisConversation =
      (msg.sender_id === meId && msg.receiver_id === otherId) ||
      (msg.sender_id === otherId && msg.receiver_id === meId);
    if (!inThisConversation && !isAdminUser) {
      req.flash('error', 'Message not found in this conversation.');
      return res.redirect(`/messages/${otherId}`);
    }

    let attachmentPath = msg.attachment_path;
    let attachmentType = msg.attachment_type;

    if (req.file) {
      attachmentPath = '/uploads/chat/' + req.file.filename;
      attachmentType = attachmentKind === 'voice' || req.file.mimetype.startsWith('audio/') ? 'voice' : 'photo';
    } else if (removeAttachment) {
      attachmentPath = null;
      attachmentType = null;
    }

    // Need text or attachment
    if (!body && !attachmentPath) {
      req.flash('error', 'Write a message or attach a photo/voice recording.');
      return res.redirect(`/messages/${otherId}`);
    }

    await db.query(
      'UPDATE messages SET body = ?, attachment_path = ?, attachment_type = ?, is_edited = 1 WHERE id = ?',
      [body ? body.slice(0, 2000) : null, attachmentPath, attachmentType, messageId]
    );

    req.flash('success', 'Message updated.');
    res.redirect(`/messages/${otherId}`);
  } catch (err) {
    console.error(err);
    req.flash('error', 'Could not edit message.');
    res.redirect(`/messages/${req.params.userId}`);
  }
});

// Delete a message. Validates the message exists, belongs to this
// conversation, and was sent to or by the current user OR user is admin.
router.post('/:userId/:messageId/delete', async (req, res) => {
  try {
    const meId = req.session.user.id;
    const otherId = parseInt(req.params.userId, 10);
    if (!Number.isInteger(otherId)) {
      req.flash('error', 'Invalid user.');
      return res.redirect('/messages');
    }
    const messageId = parseInt(req.params.messageId, 10);
    if (!Number.isInteger(messageId)) {
      req.flash('error', 'Invalid message.');
      return res.redirect(`/messages/${otherId}`);
    }

    const [[msg]] = await db.query('SELECT * FROM messages WHERE id = ?', [messageId]);
    if (!msg) {
      req.flash('error', 'Message not found.');
      return res.redirect(`/messages/${otherId}`);
    }

    const isParticipant = (msg.sender_id === meId || msg.receiver_id === meId);
    const isAdminUser = (req.session.user.role === 'admin');
    if (!isParticipant && !isAdminUser) {
      req.flash('error', 'You do not have permission to delete this message.');
      return res.redirect(`/messages/${otherId}`);
    }

    const inThisConversation =
      (msg.sender_id === meId && msg.receiver_id === otherId) ||
      (msg.sender_id === otherId && msg.receiver_id === meId);
    if (!inThisConversation && !isAdminUser) {
      req.flash('error', 'Message not found in this conversation.');
      return res.redirect(`/messages/${otherId}`);
    }

    await db.query('DELETE FROM messages WHERE id = ?', [messageId]);
    req.flash('success', 'Message deleted.');
    res.redirect(`/messages/${otherId}`);
  } catch (err) {
    console.error(err);
    req.flash('error', 'Could not delete message.');
    res.redirect(`/messages/${req.params.userId}`);
  }
});

module.exports = router;
