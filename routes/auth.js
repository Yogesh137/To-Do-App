const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { db } = require('../db');
require('dotenv').config();

const SECRET = process.env.JWT_SECRET || 'devsecret';

// Register
router.post('/register', (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ error: 'username and password required' });

  const hashed = bcrypt.hashSync(password, 8);
  const sql = 'INSERT INTO users (username, password) VALUES (?, ?)';
  db.run(sql, [username, hashed], function(err) {
    if (err) {
      console.error(err);
      return res.status(400).json({ error: 'User may already exist' });
    }
    const token = jwt.sign({ id: this.lastID, username }, SECRET, { expiresIn: '24h' });
    return res.json({ token });
  });
});

// Login
router.post('/login', (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ error: 'username and password required' });

  const sql = 'SELECT id, password FROM users WHERE username = ?';
  db.get(sql, [username], (err, row) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'DB error' });
    }
    if (!row) return res.status(400).json({ error: 'Invalid credentials' });

    const valid = bcrypt.compareSync(password, row.password);
    if (!valid) return res.status(400).json({ error: 'Invalid credentials' });

    const token = jwt.sign({ id: row.id, username }, SECRET, { expiresIn: '24h' });
    return res.json({ token });
  });
});

module.exports = router;
