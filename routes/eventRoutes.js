const express = require('express');
const router = express.Router();
const Event = require('../models/Event');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure upload directory exists
const uploadDir = path.join(__dirname, '..', 'public', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '';
    const name = `${Date.now()}-${Math.random().toString(36).slice(2,8)}${ext}`;
    cb(null, name);
  }
});
const upload = multer({ storage });

// Helper middleware: only apply multer when request is multipart/form-data
function conditionalUpload(req, res, next) {
  const ct = req.headers['content-type'] || '';
  if (ct.includes('multipart/form-data')) {
    return upload.single('poster')(req, res, next);
  }
  return next();
}

// GET all events (for home, browse-events, organizer dashboard, etc.)
router.get('/', async (req, res) => {
  try {
    // Refresh statuses before returning events so clients see up-to-date status
    if (typeof Event.refreshStatuses === 'function') {
      await Event.refreshStatuses();
    }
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
    // Ensure status is refreshed for this event as well
    if (typeof Event.refreshStatuses === 'function') {
      await Event.refreshStatuses();
    }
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
// Supports either JSON body or multipart/form-data with a `poster` file field.
router.post('/', conditionalUpload, async (req, res) => {
  try {
    // If multipart, frontend will send `event` as a JSON string field
    let payload = {};
    if (req.body && req.body.event) {
      try {
        payload = JSON.parse(req.body.event);
      } catch (e) {
        payload = req.body;
      }
    } else {
      payload = req.body || {};
    }

    // Attach poster URL if a file was uploaded
    if (req.file && req.file.filename) {
      payload.posterURL = `/uploads/${req.file.filename}`;
    }

    // If no poster provided, default to the shared card poster asset
    if (!payload.posterURL) {
      payload.posterURL = '/assets/card-poster.png';
    }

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
    delete updates.ticketsLeft;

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