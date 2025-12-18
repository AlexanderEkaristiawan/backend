const express = require('express');
const router = express.Router();
const Waitlist = require('../models/Waitlist');

// GET all waitlist entries
router.get('/', async (req, res) => {
  try {
    const entries = await Waitlist.find().sort({ joinedAt: 1 });
    res.json(entries);
  } catch (err) {
    console.error('Error fetching waitlist entries:', err);
    res.status(500).json({ message: 'Failed to fetch waitlist', error: err.message });
  }
});

// POST create or update a waitlist entry (upsert by waitlistId)
router.post('/', async (req, res) => {
  try {
    const payload = req.body || {};

    if (!payload.waitlistId) {
      return res.status(400).json({ message: 'waitlistId is required' });
    }
    if (!payload.joinedAt) {
      payload.joinedAt = new Date();
    }

    const existing = await Waitlist.findOne({ waitlistId: payload.waitlistId });

    if (existing) {
      const updated = await Waitlist.findOneAndUpdate(
        { waitlistId: payload.waitlistId },
        { $set: payload },
        { new: true }
      );
      return res.json(updated);
    }

    const entry = new Waitlist(payload);
    await entry.save();
    return res.status(201).json(entry);
  } catch (err) {
    console.error('Error saving waitlist entry:', err);
    res.status(400).json({ message: 'Failed to save waitlist entry', error: err.message });
  }
});

// DELETE waitlist entry by waitlistId
router.delete('/:waitlistId', async (req, res) => {
  try {
    const result = await Waitlist.findOneAndDelete({ waitlistId: req.params.waitlistId });
    if (!result) {
      return res.status(404).json({ message: 'Waitlist entry not found' });
    }
    res.json({ message: 'Waitlist entry removed successfully' });
  } catch (err) {
    console.error('Error deleting waitlist entry:', err);
    res.status(500).json({ message: 'Failed to delete waitlist entry', error: err.message });
  }
});

module.exports = router;


