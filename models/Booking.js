const mongoose = require('mongoose');

/**
 * Booking schema aligned with the Angular `Booking` model.
 * This stores the same data structure used on the frontend so
 * bookings can be written and read 1:1 from MongoDB Atlas.
 */
const BookingSchema = new mongoose.Schema({
  // Same as Booking.id on the frontend
  id: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },

  userId: { type: String },
  fullName: { type: String, required: true },
  email: { type: String, required: true },

  eventId: { type: String, required: true },
  eventName: { type: String, required: true },

  // Array of SeatSelection objects
  seats: {
    type: Array,
    default: [],
  },

  subtotal: { type: Number, required: true },
  promoCode: { type: String },
  discount: { type: Number, default: 0 },
  finalPrice: { type: Number, required: true },

  qrCodeUrl: { type: String },

  status: {
    type: String,
    enum: ['pending', 'paid', 'cancelled'],
    default: 'pending',
  },
  checkedIn: {
    type: Boolean,
    default: false,
  },

  createdAt: {
    type: String,
    required: true,
  },
  updatedAt: {
    type: String,
    required: true,
  },
});

module.exports = mongoose.model('Booking', BookingSchema);