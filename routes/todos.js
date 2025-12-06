const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { db } = require('../db');

router.use(auth);

// Create todo
router.post('/', (req, res) => {
  const { title, description } = req.body || {};
  const userId = req.user.id;
  if (!title) return res.status(400).json({ error: 'title required' });

  const sql = 'INSERT INTO todos (user_id, title, description) VALUES (?, ?, ?)';
  db.run(sql, [userId, title, description || null], function(err) {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'DB error' });
    }
    db.get('SELECT * FROM todos WHERE id = ?', [this.lastID], (err2, row) => {
      if (err2) return res.status(500).json({ error: 'DB error' });
      return res.status(201).json(row);
    });
  });
});

// List todos (with optional completed filter)
router.get('/', (req, res) => {
  const userId = req.user.id;
  const { completed } = req.query;
  let sql = 'SELECT * FROM todos WHERE user_id = ?';
  const params = [userId];
  if (completed !== undefined) {
    sql += ' AND completed = ?';
    params.push(completed === '1' || completed === 'true' ? 1 : 0);
  }
  sql += ' ORDER BY created_at DESC';
  db.all(sql, params, (err, rows) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'DB error' });
    }
    return res.json(rows);
  });
});

// Update todo (toggle complete or edit)
router.put('/:id', (req, res) => {
  const userId = req.user.id;
  const id = req.params.id;
  const { title, description, completed } = req.body || {};

  const updates = [];
  const params = [];

  if (title !== undefined) { updates.push('title = ?'); params.push(title); }
  if (description !== undefined) { updates.push('description = ?'); params.push(description); }
  if (completed !== undefined) { updates.push('completed = ?'); params.push(completed ? 1 : 0); }

  if (updates.length === 0) return res.status(400).json({ error: 'No fields to update' });

  params.push(userId, id);
  const sql = `UPDATE todos SET ${updates.join(', ')} WHERE user_id = ? AND id = ?`;
  db.run(sql, params, function(err) {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'DB error' });
    }
    db.get('SELECT * FROM todos WHERE id = ? AND user_id = ?', [id, userId], (err2, row) => {
      if (err2) return res.status(500).json({ error: 'DB error' });
      if (!row) return res.status(404).json({ error: 'Not found' });
      return res.json(row);
    });
  });
});

// Delete
router.delete('/:id', (req, res) => {
  const userId = req.user.id;
  const id = req.params.id;
  db.run('DELETE FROM todos WHERE id = ? AND user_id = ?', [id, userId], function(err) {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'DB error' });
    }
    if (this.changes === 0) return res.status(404).json({ error: 'Not found' });
    return res.json({ message: 'deleted' });
  });
});

module.exports = router;
