const express = require('express');
const db = require('../db/database');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

/**
 * GET /api/friends/search?q=...
 * Search students by @username or name.
 */
router.get('/search', authenticate, (req, res) => {
  const raw = (req.query.q || '').trim().replace(/^@/, '').toLowerCase();
  const me = req.user.id;

  const users = raw
    ? db
        .prepare(
          `SELECT id, name, username, college, trust_level, trust_score
           FROM users
           WHERE id != ? AND (LOWER(username) LIKE ? OR LOWER(name) LIKE ?)
           ORDER BY trust_level DESC, name ASC
           LIMIT 25`
        )
        .all(me, `%${raw}%`, `%${raw}%`)
    : db
        .prepare(
          `SELECT id, name, username, college, trust_level, trust_score
           FROM users
           WHERE id != ?
           ORDER BY trust_level DESC, name ASC
           LIMIT 25`
        )
        .all(me);

  const relations = db
    .prepare('SELECT * FROM friendships WHERE requester_id = ? OR addressee_id = ?')
    .all(me, me);

  const relMap = new Map();
  for (const r of relations) {
    const otherId = r.requester_id === me ? r.addressee_id : r.requester_id;
    relMap.set(otherId, {
      friendship_id: r.id,
      status: r.status,
      direction: r.requester_id === me ? 'outgoing' : 'incoming',
    });
  }

  const results = users.map((u) => ({
    ...u,
    friendship: relMap.get(u.id) || null,
  }));

  res.json({ users: results });
});

/**
 * GET /api/friends
 * List accepted friends and incoming/outgoing friend requests.
 */
router.get('/', authenticate, (req, res) => {
  const me = req.user.id;
  const rows = db
    .prepare(
      `SELECT f.*,
              u.id AS peer_id, u.name AS peer_name, u.username AS peer_username,
              u.college AS peer_college, u.trust_level AS peer_trust_level, u.trust_score AS peer_trust_score
       FROM friendships f
       JOIN users u ON u.id = CASE WHEN f.requester_id = ? THEN f.addressee_id ELSE f.requester_id END
       WHERE f.requester_id = ? OR f.addressee_id = ?
       ORDER BY f.created_at DESC`
    )
    .all(me, me, me);

  const friends = rows.filter((r) => r.status === 'accepted');
  const incoming = rows.filter((r) => r.status === 'pending' && r.addressee_id === me);
  const outgoing = rows.filter((r) => r.status === 'pending' && r.requester_id === me);

  res.json({ friends, incoming, outgoing });
});

/**
 * POST /api/friends/request
 */
router.post('/request', authenticate, (req, res) => {
  const { addressee_id } = req.body;
  const me = req.user.id;
  const targetId = Number(addressee_id);

  if (!targetId || targetId === me) {
    return res.status(400).json({ error: 'Valid user ID is required.' });
  }

  const existing = db
    .prepare(
      `SELECT * FROM friendships
       WHERE (requester_id = ? AND addressee_id = ?) OR (requester_id = ? AND addressee_id = ?)`
    )
    .get(me, targetId, targetId, me);

  if (existing) {
    if (existing.status === 'accepted') {
      return res.status(409).json({ error: 'You are already friends.' });
    }
    if (existing.status === 'pending') {
      return res.status(409).json({ error: 'A friend request is already pending.' });
    }
    db.prepare("UPDATE friendships SET requester_id = ?, addressee_id = ?, status = 'pending' WHERE id = ?").run(
      me,
      targetId,
      existing.id
    );
    return res.status(201).json({ message: 'Friend request sent!' });
  }

  db.prepare("INSERT INTO friendships (requester_id, addressee_id, status) VALUES (?, ?, 'pending')").run(
    me,
    targetId
  );
  db.prepare(
    'INSERT INTO notifications (user_id, type, title, body) VALUES (?, ?, ?, ?)'
  ).run(
    targetId,
    'friend_request',
    'New Friend Request',
    `${req.user.name} (@${req.user.username}) sent you a friend request.`
  );
  res.status(201).json({ message: 'Friend request sent!' });
});

/**
 * PATCH /api/friends/:id/respond
 */
router.patch('/:id/respond', authenticate, (req, res) => {
  const { action } = req.body;
  if (!['accept', 'decline'].includes(action)) {
    return res.status(400).json({ error: 'Action must be accept or decline.' });
  }

  const row = db.prepare('SELECT * FROM friendships WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Friend request not found.' });
  if (row.addressee_id !== req.user.id) {
    return res.status(403).json({ error: 'Only the recipient can respond to this request.' });
  }

  const newStatus = action === 'accept' ? 'accepted' : 'declined';
  db.prepare('UPDATE friendships SET status = ? WHERE id = ?').run(newStatus, row.id);
  if (newStatus === 'accepted') {
    db.prepare(
      'INSERT INTO notifications (user_id, type, title, body) VALUES (?, ?, ?, ?)'
    ).run(
      row.requester_id,
      'friend_accepted',
      'Friend Request Accepted',
      `${req.user.name} (@${req.user.username}) accepted your friend request.`
    );
  }
  res.json({ status: newStatus });
});

module.exports = router;
