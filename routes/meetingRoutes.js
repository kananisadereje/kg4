const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const db = require('../config/db');
const { isAuthenticated } = require('../middleware/auth');

router.use(isAuthenticated);

// View meetings list & creation form
router.get('/', async (req, res) => {
  try {
    const meId = req.session.user.id;

    // Fetch meetings
    const [meetings] = await db.query(
      `SELECT m.*, 
              h.name AS host_name, h.profile_image AS host_image,
              p.name AS participant_name, p.profile_image AS participant_image
       FROM meetings m
       JOIN users h ON m.host_id = h.id
       JOIN users p ON m.participant_id = p.id
       WHERE m.host_id = ? OR m.participant_id = ?
       ORDER BY m.scheduled_at ASC NULLS LAST, m.created_at DESC`,
      [meId, meId]
    );

    // Fetch other users to call/invite
    const [users] = await db.query(
      `SELECT id, name, role, profile_image FROM users WHERE id != ? ORDER BY name ASC`,
      [meId]
    );

    res.render('meetings/index', { title: 'Meetings', meetings, users, meId });
  } catch (err) {
    console.error(err);
    req.flash('error', 'Could not load meetings.');
    res.redirect('/');
  }
});

// Create meeting (Instant or Scheduled)
router.post('/create', async (req, res) => {
  try {
    const meId = req.session.user.id;
    const { title, participant_id, scheduled_at } = req.body;

    if (!title || !participant_id) {
      req.flash('error', 'Please provide a title and select a participant.');
      return res.redirect('/meetings');
    }

    const participantId = parseInt(participant_id, 10);
    if (participantId === meId) {
      req.flash('error', 'You cannot host a meeting with yourself.');
      return res.redirect('/meetings');
    }

    // Check if participant exists
    const [rows] = await db.query('SELECT id FROM users WHERE id = ?', [participantId]);
    if (rows.length === 0) {
      req.flash('error', 'Selected participant does not exist.');
      return res.redirect('/meetings');
    }

    // Generate unique room name
    const roomName = 'postsys_' + crypto.randomBytes(8).toString('hex');
    const schedDate = scheduled_at ? new Date(scheduled_at) : null;

    await db.query(
      'INSERT INTO meetings (title, host_id, participant_id, room_name, status, scheduled_at) VALUES (?, ?, ?, ?, ?, ?)',
      [
        title.slice(0, 100), 
        meId, 
        participantId, 
        roomName, 
        'scheduled', 
        schedDate
      ]
    );

    req.flash('success', 'Meeting created successfully.');
    res.redirect('/meetings');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Could not create meeting.');
    res.redirect('/meetings');
  }
});

// Join meeting room
router.get('/join/:roomName', async (req, res) => {
  try {
    const meId = req.session.user.id;
    const { roomName } = req.params;

    const [meetings] = await db.query(
      `SELECT m.*, h.name AS host_name, p.name AS participant_name 
       FROM meetings m
       JOIN users h ON m.host_id = h.id
       JOIN users p ON m.participant_id = p.id
       WHERE m.room_name = ?`,
      [roomName]
    );

    if (meetings.length === 0) {
      req.flash('error', 'Meeting not found.');
      return res.redirect('/meetings');
    }

    const meeting = meetings[0];

    // Ensure the current user is authorized to join this meeting
    if (meeting.host_id !== meId && meeting.participant_id !== meId) {
      req.flash('error', 'You are not authorized to join this meeting.');
      return res.redirect('/meetings');
    }

    // Mark meeting as active if joining
    if (meeting.status === 'scheduled') {
      await db.query("UPDATE meetings SET status = 'active' WHERE id = ?", [meeting.id]);
    }

    res.render('meetings/room', { title: `Meeting: ${meeting.title}`, meeting, meId });
  } catch (err) {
    console.error(err);
    req.flash('error', 'Could not join meeting.');
    res.redirect('/meetings');
  }
});

// Cancel/Delete meeting
router.post('/cancel/:id', async (req, res) => {
  try {
    const meId = req.session.user.id;
    const meetingId = parseInt(req.params.id, 10);

    // Only host can cancel meeting
    const [rows] = await db.query('SELECT host_id FROM meetings WHERE id = ?', [meetingId]);
    if (rows.length === 0) {
      req.flash('error', 'Meeting not found.');
      return res.redirect('/meetings');
    }

    if (rows[0].host_id !== meId) {
      req.flash('error', 'Only the host can cancel this meeting.');
      return res.redirect('/meetings');
    }

    await db.query('DELETE FROM meetings WHERE id = ?', [meetingId]);
    req.flash('success', 'Meeting cancelled.');
    res.redirect('/meetings');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Could not cancel meeting.');
    res.redirect('/meetings');
  }
});

module.exports = router;
