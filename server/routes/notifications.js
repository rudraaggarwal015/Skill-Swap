const express = require('express');
const db = require('../db/database');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

/**
 * GET /api/notifications
 * List all notifications for the current user.
 */
router.get('/', authenticate, (req, res) => {
  const notifications = db
    .prepare(
      `SELECT id, type, title, body, is_read, created_at
       FROM notifications
       WHERE user_id = ?
       ORDER BY created_at DESC, id DESC
       LIMIT 50`
    )
    .all(req.user.id);
  res.json({ notifications });
});

/**
 * DELETE /api/notifications/:id
 * Delete a specific notification from history.
 */
router.delete('/:id', authenticate, (req, res) => {
  const info = db
    .prepare('DELETE FROM notifications WHERE id = ? AND user_id = ?')
    .run(Number(req.params.id), req.user.id);
  if (info.changes === 0) {
    return res.status(404).json({ error: 'Notification not found.' });
  }
  res.json({ deleted: true });
});

module.exports = router;
