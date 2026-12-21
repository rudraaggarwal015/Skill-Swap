const express = require('express');
const db = require('../db/database');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// List users you have chatted with
router.get('/conversations', authenticate, (req, res) => {
  const me = req.user.id;
  const rows = db.prepare(`
    SELECT u.id, u.name, u.college, u.trust_level, u.trust_score,
           MAX(m.created_at) AS last_message_at
    FROM messages m
    JOIN users u ON u.id = CASE WHEN m.sender_id = ? THEN m.receiver_id ELSE m.sender_id END
    WHERE m.sender_id = ? OR m.receiver_id = ?
    GROUP BY u.id
    ORDER BY last_message_at DESC
  `).all(me, me, me);
  res.json({ conversations: rows });
});

// Get DM thread with a specific user
router.get('/:userId', authenticate, (req, res) => {
  const me = req.user.id;
  const other = Number(req.params.userId);
  const messages = db.prepare(`
    SELECT * FROM messages
    WHERE (sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?)
    ORDER BY created_at ASC, id ASC
  `).all(me, other, other, me);
  const peer = db.prepare('SELECT id, name, college, trust_level, trust_score FROM users WHERE id = ?').get(other);
  res.json({ peer, messages });
});

// Send a DM
router.post('/:userId', authenticate, (req, res) => {
  const { content } = req.body;
  if (!content || !content.trim()) {
    return res.status(400).json({ error: 'Message cannot be empty.' });
  }
  const info = db.prepare(
    'INSERT INTO messages (sender_id, receiver_id, content) VALUES (?, ?, ?)'
  ).run(req.user.id, Number(req.params.userId), content.trim());
  const msg = db.prepare('SELECT * FROM messages WHERE id = ?').get(info.lastInsertRowid);
  db.prepare(
    'INSERT INTO notifications (user_id, type, title, body) VALUES (?, ?, ?, ?)'
  ).run(
    Number(req.params.userId),
    'message',
    `New Message from ${req.user.name}`,
    content.trim().slice(0, 80)
  );
  res.status(201).json({ message: msg });
});

module.exports = router;