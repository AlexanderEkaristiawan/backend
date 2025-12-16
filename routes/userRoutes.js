const express = require('express');
const router = express.Router();
const User = require('../models/User');

// GET all users (for admin)
router.get('/', async (req, res) => {
  try {
    const users = await User.find().select('-password');
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST register new organizer (Use Case 1)
router.post('/register', async (req, res) => {
  try {
    const { fullName, email, phone, organization, password } = req.body;
    
    // Check if user exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'Email already registered' });
    }
    
    // Create user
    const user = new User({
      fullName,
      email,
      phone,
      organization: organization || '',
      password, // In production: hash this!
      role: 'organizer'
    });
    
    await user.save();
    
    // TODO: Send welcome email (as per document requirements)
    // Email should contain: welcome, username, default password, login link
    
    res.status(201).json({
      message: 'Organizer registered successfully',
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role
      }
    });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;