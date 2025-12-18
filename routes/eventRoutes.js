const express = require('express');
const router = express.Router();
const Event = require('../models/Event');

// GET all events (for home, browse-events, organizer dashboard, etc.)
router.get('/', async (req, res) => {
  try {
    const events = await Event.find().sort({ date: 1 });
    res.json(events);
  } catch (err) {
    console.error('Error fetching events:', err);
    res.status(500).json({ message: 'Failed to fetch events', error: err.message });
  }
});

// GET single event by eventId
router.get('/:eventId', async (req, res) => {
  try {
    const event = await Event.findOne({ eventId: req.params.eventId });
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }
    res.json(event);
  } catch (err) {
    console.error('Error fetching event:', err);
    res.status(500).json({ message: 'Failed to fetch event', error: err.message });
  }
});

// POST create new event (Use Case 2 - Organizer Create Event)
router.post('/', async (req, res) => {
  try {
    const payload = req.body || {};

    if (!payload.eventId) {
      payload.eventId = `e${Date.now()}`;
    }

    const existing = await Event.findOne({ eventId: payload.eventId });
    if (existing) {
      return res.status(400).json({ message: 'Event with this ID already exists' });
    }

    const event = new Event(payload);
    await event.save();

    res.status(201).json(event);
  } catch (err) {
    console.error('Error creating event:', err);
    res.status(400).json({ message: 'Failed to create event', error: err.message });
  }
});

// PUT update event by eventId
router.put('/:eventId', async (req, res) => {
  try {
    const updates = req.body || {};
    updates.updatedAt = new Date();

    const event = await Event.findOneAndUpdate(
      { eventId: req.params.eventId },
      { $set: updates },
      { new: true }
    );

    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    res.json(event);
  } catch (err) {
    console.error('Error updating event:', err);
    res.status(400).json({ message: 'Failed to update event', error: err.message });
  }
});

// DELETE event by eventId
router.delete('/:eventId', async (req, res) => {
  try {
    const result = await Event.findOneAndDelete({ eventId: req.params.eventId });
    if (!result) {
      return res.status(404).json({ message: 'Event not found' });
    }
    res.json({ message: 'Event deleted successfully' });
  } catch (err) {
    console.error('Error deleting event:', err);
    res.status(500).json({ message: 'Failed to delete event', error: err.message });
  }
});

module.exports = router;