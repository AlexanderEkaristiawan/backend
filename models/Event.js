const mongoose = require('mongoose');

// Define the seat schema
const SeatSchema = new mongoose.Schema({
  number: { type: String, required: true },
  type: { type: String, required: true },
  occupied: { type: Boolean, default: false },
}, { _id: false });

// Define the row schema
const RowSchema = new mongoose.Schema({
  seats: [SeatSchema],
}, { _id: false });

// Define the section schema
const SectionSchema = new mongoose.Schema({
  name: { type: String, required: true },
  seatRows: [[SeatSchema]], // Array of arrays of seats
}, { _id: false });

// Define the seat type schema for ticket setup
const SeatTypeSchema = new mongoose.Schema({
  name: { type: String, required: true },
  price: { type: Number, required: true, min: 0 },
  count: { type: Number, required: true, min: 1 },
}, { _id: false });


const EventSchema = new mongoose.Schema({
  title: { // Changed from name to title to match frontend model
    type: String, 
    required: [true, 'Event title is required'],
    trim: true,
    text: true, // Enable text search on this field
  },
  description: { 
    type: String, 
    trim: true,
    text: true,
  },
  date: { 
    type: Date, 
    required: [true, 'Event date is required']
  },
  time: { 
    type: String, 
    required: [true, 'Event time is required']
  },
  location: { 
    type: String, 
    default: 'HELP University Auditorium',
    trim: true,
    text: true,
  },
  poster: { 
    type: String, 
    default: ''
  },
  
  // Detailed seating structure
  sections: [SectionSchema],

  // For initial setup by organizer
  seatTypes: [SeatTypeSchema],
  
  // Total tickets available (calculated from seatTypes)
  totalTickets: {
    type: Number,
    default: 0,
  },

  // Tickets remaining
  ticketsLeft: {
    type: Number,
    default: 0,
  },

  // Relationships
  organizer: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  promotions: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Promotion'
  }],
  
  // Status
  status: { 
    type: String, 
    enum: ['draft', 'upcoming', 'active', 'completed', 'cancelled', 'sold-out'],
    default: 'draft'
  },
  
  // Analytics
  totalTicketsSold: { 
    type: Number, 
    default: 0 
  },
  totalRevenue: { 
    type: Number, 
    default: 0 
  },
  
  createdAt: { 
    type: Date, 
    default: Date.now 
  },
  updatedAt: { 
    type: Date, 
    default: Date.now 
  }
});

// Update timestamp and calculate total tickets before saving
EventSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  if (this.isModified('seatTypes')) {
    this.totalTickets = this.seatTypes.reduce((total, type) => total + type.count, 0);
    this.ticketsLeft = this.totalTickets;
  }
  next();
});

module.exports = mongoose.model('Event', EventSchema);