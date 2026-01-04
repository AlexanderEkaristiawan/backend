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

  // Lock used to prevent concurrent waitlist notifications for the same event
  waitlistLock: {
    type: Date,
    default: null,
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

// Helper: combine event.date (Date) and a time string (HH:mm or H:mm) into a Date
function combineDateAndTime(dateVal, timeStr) {
  if (!dateVal || !timeStr) return null;
  const date = new Date(dateVal);
  // Expect formats like "14:30" or "2:30 PM" (basic support)
  const t = timeStr.trim();
  // Try 24h HH:MM first
  const m24 = t.match(/^(\d{1,2}):(\d{2})$/);
  if (m24) {
    const hh = parseInt(m24[1], 10);
    const mm = parseInt(m24[2], 10);
    date.setHours(hh, mm, 0, 0);
    return date;
  }
  // Try parsing with Date for other formats (e.g., "2:30 PM") by appending to ISO date
  const isoDate = date.toISOString().split('T')[0];
  const parsed = new Date(`${isoDate} ${t}`);
  if (!isNaN(parsed.getTime())) return parsed;
  return null;
}

/**
 * Refresh statuses for events where the start time has already passed.
 * - Will set status to 'completed' when now > event.date + startTime
 * - Skips events already 'completed', 'cancelled', or 'past'
 */
EventSchema.statics.refreshStatuses = async function () {
  try {
    const now = new Date();
    const candidates = await this.find({ status: { $nin: ['completed', 'cancelled', 'past'] } });
    const ops = [];
    for (const ev of candidates) {
      const start = combineDateAndTime(ev.date, ev.startTime);
      if (start && now > start) {
        ops.push({
          updateOne: {
            filter: { _id: ev._id },
            update: { $set: { status: 'completed', updatedAt: Date.now() } }
          }
        });
      }
    }
    if (ops.length) {
      await this.bulkWrite(ops);
    }
  } catch (err) {
    console.error('Error refreshing event statuses:', err);
  }
};

module.exports = mongoose.model('Event', EventSchema);