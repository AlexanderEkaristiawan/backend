const express = require('express');
const router = express.Router();
const Waitlist = require('../models/Waitlist');
const { notifyNextForEvent, generateToken } = require('../utils/waitlistNotifier');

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

// POST /join - add attendee to event waitlist
router.post('/join', async (req, res) => {
  try {
    const { eventId, attendeeName, attendeeEmail } = req.body || {};
    if (!eventId || !attendeeName || !attendeeEmail) {
      return res.status(400).json({ message: 'eventId, attendeeName and attendeeEmail are required' });
    }

    const count = await Waitlist.countDocuments({ eventId, active: true });
    const position = count + 1;
    const waitlistId = generateToken();

    const entry = new Waitlist({
      waitlistId,
      eventId,
      attendeeName,
      attendeeEmail,
      position,
      joinedAt: new Date(),
      notified: false,
      active: true,
    });

    await entry.save();
    return res.status(201).json(entry);
  } catch (err) {
    console.error('Error joining waitlist:', err);
    res.status(400).json({ message: 'Failed to join waitlist', error: err.message });
  }
});

// POST /notify/:eventId - notify next `seats` people on the waitlist
// body: { seats: number }
router.post('/notify/:eventId', async (req, res) => {
  try {
    const eventId = req.params.eventId;
    const seats = parseInt(req.body.seats, 10) || 1;
    const notified = await notifyNextForEvent(eventId, seats);
    res.json({ notified });
  } catch (err) {
    console.error('Error notifying waitlist:', err);
    res.status(500).json({ message: 'Failed to notify waitlist', error: err.message });
  }
});

// GET /validate-token?token=xxx - check token validity
router.get('/validate-token', async (req, res) => {
  try {
    const token = req.query.token;
    if (!token) return res.status(400).json({ valid: false, message: 'token required' });
    const now = new Date();
    const entry = await Waitlist.findOne({ token, tokenExpires: { $gt: now }, active: true });
    if (!entry) return res.json({ valid: false });
    return res.json({ valid: true, eventId: entry.eventId, seatsOffered: entry.seatsOffered });
  } catch (err) {
    console.error('Error validating token:', err);
    res.status(500).json({ message: 'Failed to validate token', error: err.message });
  }
});

// POST /claim - claimant claims the waitlist offer and will proceed to booking
// body: { token }
router.post('/claim', async (req, res) => {
  try {
    const { token } = req.body || {};
    if (!token) return res.status(400).json({ message: 'token required' });
    const now = new Date();
    const entry = await Waitlist.findOne({ token, tokenExpires: { $gt: now }, active: true });
    if (!entry) return res.status(400).json({ message: 'Invalid or expired token' });

    // Mark as no longer active (they will proceed to booking)
    entry.active = false;
    entry.token = null;
    entry.tokenExpires = null;
    entry.notified = false;
    await entry.save();

    // If you want to notify next person(s) for remaining seats, call notifyNextForEvent here
    // e.g. notifyNextForEvent(entry.eventId, leftoverSeats)

    // Return event info so frontend can redirect to select-seats with token
    return res.json({ success: true, eventId: entry.eventId, seatsOffered: entry.seatsOffered });
  } catch (err) {
    console.error('Error claiming waitlist token:', err);
    res.status(500).json({ message: 'Failed to claim token', error: err.message });
  }
});

// POST /skip - user skips the invitation; they remain in queue but token withdrawn and next person is notified
// body: { token }
router.post('/skip', async (req, res) => {
  try {
    const { token } = req.body || {};
    if (!token) return res.status(400).json({ message: 'token required' });
    const now = new Date();
    const entry = await Waitlist.findOne({ token, tokenExpires: { $gt: now }, active: true });
    if (!entry) return res.status(400).json({ message: 'Invalid or expired token' });

    // Clear the token but keep the entry active and position unchanged
    entry.token = null;
    entry.tokenExpires = null;
    entry.notified = false;
    entry.seatsOffered = 0;
    await entry.save();

    // Notify next person for 1 seat (since this one skipped)
    const notified = await notifyNextForEvent(entry.eventId, 1);

    return res.json({ success: true, nextNotified: notified });
  } catch (err) {
    console.error('Error skipping waitlist token:', err);
    res.status(500).json({ message: 'Failed to skip token', error: err.message });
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


