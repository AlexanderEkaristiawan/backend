const express = require('express');
const router = express.Router();
const Event = require('../models/Event');

// GET all events
router.get('/', async (req, res) => {
  try {
    const events = await Event.find()
      .populate('organizer', 'fullName email')
      .sort({ date: 1 });
    res.json(events);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST create new event (Use Case 2)
router.post('/', async (req, res) => {
  try {
    const event = new Event(req.body);
    await event.save();
    
    const populatedEvent = await Event.findById(event._id)
      .populate('organizer', 'fullName email');
    
    res.status(201).json(populatedEvent);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;