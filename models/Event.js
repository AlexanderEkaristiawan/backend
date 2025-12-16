const mongoose = require('mongoose');

const EventSchema = new mongoose.Schema({
  name: { 
    type: String, 
    required: [true, 'Event name is required'],
    trim: true
  },
  description: { 
    type: String, 
    trim: true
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
    trim: true
  },
  poster: { 
    type: String, 
    default: ''
  },
  
  // Seating sections from Fig. 1 in your document
  seatingSections: {
    balcony: { 
      type: Number, 
      default: 50,
      min: 0
    },
    lowerFoyer: { 
      type: Number, 
      default: 100,
      min: 0
    },
    vip: { 
      type: Number, 
      default: 20,
      min: 0
    }
  },
  
  // Relationships
  organizer: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  
  // Status
  status: { 
    type: String, 
    enum: ['draft', 'published', 'cancelled', 'completed', 'sold-out'],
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

// Update timestamp on save
EventSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('Event', EventSchema);