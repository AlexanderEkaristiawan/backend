const mongoose = require('mongoose');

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
  // Token assigned when notifying the user that seats are available
  token: {
    type: String,
    default: null,
    index: true,
  },
  // Number of seats offered to this waitlist entry when notified
  seatsOffered: {
    type: Number,
    default: 0,
  },
  // Whether this waitlist entry is still active (not yet converted to booking or removed)
  active: {
    type: Boolean,
    default: true,
    index: true,
  },
});

module.exports = mongoose.model('Waitlist', WaitlistSchema);