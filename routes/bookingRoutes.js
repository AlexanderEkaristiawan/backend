const express = require('express');
const router = express.Router();
const Booking = require('../models/Booking');

// GET all bookings (for reports, organizer dashboards, etc.)
router.get('/', async (req, res) => {
  try {
    const bookings = await Booking.find().sort({ createdAt: -1 });
    res.json(bookings);
  } catch (err) {
    console.error('Error fetching bookings:', err);
    res.status(500).json({ message: 'Failed to fetch bookings', error: err.message });
  }
});

// POST create or update a booking (upsert by booking.id)
router.post('/', async (req, res) => {
  try {
    const payload = req.body || {};

    if (!payload.id) {
      return res.status(400).json({ message: 'Booking id is required' });
    }
    if (!payload.createdAt) {
      payload.createdAt = new Date().toISOString();
    }
    if (!payload.updatedAt) {
      payload.updatedAt = new Date().toISOString();
    }

    const existing = await Booking.findOne({ id: payload.id });

    if (existing) {
      const updated = await Booking.findOneAndUpdate(
        { id: payload.id },
        { $set: payload },
        { new: true }
      );
      return res.json(updated);
    }

    const booking = new Booking(payload);
    await booking.save();
    return res.status(201).json(booking);
  } catch (err) {
    console.error('Error saving booking:', err);
    res.status(400).json({ message: 'Failed to save booking', error: err.message });
  }
});

// DELETE booking by id (optional – not used yet but handy)
router.delete('/:id', async (req, res) => {
  try {
    const result = await Booking.findOneAndDelete({ id: req.params.id });
    if (!result) {
      return res.status(404).json({ message: 'Booking not found' });
    }
    res.json({ message: 'Booking deleted successfully' });
  } catch (err) {
    console.error('Error deleting booking:', err);
    res.status(500).json({ message: 'Failed to delete booking', error: err.message });
  }
});

module.exports = router;


