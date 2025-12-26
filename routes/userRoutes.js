const express = require('express');
const router = express.Router();
const User = require('../models/User');
const bcrypt = require('bcryptjs');

// Helper to map Mongo user -> frontend-friendly shape
function mapUserToClient(userDoc) {
  if (!userDoc) return null;
  const user = userDoc.toObject();
  return {
    id: user._id,
    userId: String(user._id),
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    role: user.role,
    organizationName: user.organization,
    isFirstLogin: !!user.isFirstLogin,
    isActive: user.isActive,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

// GET all users (for admin tools etc.)
router.get('/', async (req, res) => {
  try {
    const users = await User.find().select('-password');
    res.json(users.map(mapUserToClient));
  } catch (err) {
    console.error('Error fetching users:', err);
    res.status(500).json({ message: 'Failed to fetch users', error: err.message });
  }
});

// POST register new user (organizer or attendee)
router.post('/register', async (req, res) => {
  try {
    const {
      fullName,
      email,
      phone,
      organizationName,
      organization,
      password,
      role = 'attendee',
    } = req.body || {};

    if (!fullName || !email || !password) {
      return res.status(400).json({ message: 'fullName, email and password are required' });
    }

    // Check if user exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({ message: 'Email already registered' });
    }

    const user = new User({
      fullName,
      email,
      phone: phone || 'N/A',
      organization: organizationName || organization || '',
      password, // NOTE: plain text for now; in real apps use bcrypt
      role,
      isFirstLogin: role === 'organizer' ? true : false,
    });

    await user.save();

    res.status(201).json({
      message: 'User registered successfully',
      user: mapUserToClient(user),
    });
  } catch (err) {
    console.error('Error registering user:', err);
    res.status(400).json({ message: 'Failed to register user', error: err.message });
  }
});



// POST login

router.post('/login', async (req, res) => {

  try {

    const { email, password } = req.body || {};

    if (!email || !password) {

      return res.status(400).json({ message: 'Email and password are required' });

    }



    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {

      return res.status(404).json({ message: 'User not found' });

    }



    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }



    user.lastLogin = new Date();

    await user.save();



    res.json({

      message: 'Login successful',

      user: mapUserToClient(user),

    });

  } catch (err) {

    console.error('Error logging in:', err);

    res.status(500).json({ message: 'Login failed', error: err.message });

  }

});



router.post('/organizer', async (req, res) => {

  try {

    const {

      fullName,

      email,

      phone,

      organizationName,

      password = 'org123', // Default password

    } = req.body || {};



    if (!fullName || !email) {

      return res.status(400).json({ message: 'fullName and email are required' });

    }



    const existingUser = await User.findOne({ email: email.toLowerCase() });

    if (existingUser) {

      return res.status(400).json({ message: 'Email already registered' });

    }



    const user = new User({

      fullName,

      email,

      phone: phone || 'N/A',

      organization: organizationName || '',

      password,

      role: 'organizer',
      isFirstLogin: true,

    });



    await user.save();



    res.status(201).json({

      message: 'Organizer created successfully',

      user: mapUserToClient(user),

    });

  } catch (err) {

    console.error('Error creating organizer:', err);

    res.status(400).json({ message: 'Failed to create organizer', error: err.message });

  }

});


// POST update password for a user (used by frontend set-password flow)
router.post('/:id/password', async (req, res) => {
  try {
    const id = req.params.id;
    const { password } = req.body || {};
    if (!password) return res.status(400).json({ message: 'Password is required' });

    const user = await User.findById(id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    // Accept whatever the client sent (in this app the client sends a SHA-256 hex),
    // then bcrypt-hash it server-side before saving so stored passwords remain bcrypt hashes.
    user.password = password;
    user.isFirstLogin = false;
    await user.save();

    res.json({ message: 'Password updated', user: mapUserToClient(user) });
  } catch (err) {
    console.error('Error updating password:', err);
    res.status(500).json({ message: 'Failed to update password', error: err.message });
  }
});



module.exports = router;
