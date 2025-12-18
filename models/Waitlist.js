const mongoose = require('mongoose');

/**
 * Waitlist schema aligned with the Angular `Waitlist` model.
 * Stores waitlist entries 1:1 with the frontend structure.
 */
const WaitlistSchema = new mongoose.Schema({
  waitlistId: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },
  eventId: {
    type: String,
    required: true,
  },
  attendeeName: {
    type: String,
    required: true,
  },
  attendeeEmail: {
    type: String,
    required: true,
  },
  position: {
    type: Number,
    required: true,
  },
  notified: {
    type: Boolean,
    default: false,
  },
  joinedAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Waitlist', WaitlistSchema);