 const express = require('express');
const router = express.Router();

// GET all users
router.get('/', (req, res) => {
  res.json({ message: 'Users endpoint working' });
});

// POST register new user
router.post('/register', (req, res) => {
  res.json({ message: 'Register endpoint working' });
});

module.exports = router;
