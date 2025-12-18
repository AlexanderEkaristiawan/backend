const mongoose = require('mongoose');

/**
 * Event schema aligned with the Angular `Event` model.
 * This allows us to persist the same object the frontend uses
 * (eventId, organizerId, seatTypes, sections, promotions, etc.)
 * directly into MongoDB Atlas.
 */
const EventSchema = new mongoose.Schema({
  eventId: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },
  organizerId: {
    type: String,
    required: true,
  },
  title: {
    type: String,
    required: [true, 'Event title is required'],
    trim: true,
  },
  description: {
    type: String,
    trim: true,
  },
  date: {
    type: Date,
    required: [true, 'Event date is required'],
  },
  startTime: {
    type: String,
    required: [true, 'Start time is required'],
  },
  endTime: {
    type: String,
    required: [true, 'End time is required'],
  },
  location: {
    type: String,
    default: 'HELP University Auditorium',
    trim: true,
  },
  ticketsLeft: {
    type: Number,
    required: true,
    min: 0,
  },
  status: {
    type: String,
    enum: ['upcoming', 'ongoing', 'completed', 'cancelled', 'past'],
    default: 'upcoming',
  },

  // These are stored as plain JSON objects/arrays.
  seatingLayout: {
    type: mongoose.Schema.Types.Mixed,
  },
  sections: {
    type: Array,
    default: [],
  },
  seatTypes: {
    type: Array,
    default: [],
  },
  promotions: {
    type: Array,
    default: [],
  },

  posterURL: {
    type: String,
  },

  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

// Keep updatedAt fresh on each save/update
EventSchema.pre('save', function () {
  this.updatedAt = Date.now();
});

module.exports = mongoose.model('Event', EventSchema);