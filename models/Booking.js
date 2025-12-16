const mongoose = require('mongoose');

const BookingSchema = new mongoose.Schema({
  // Relationships
  event: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Event', 
    required: true 
  },
  user: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  
  // Ticket details
  tickets: [{
    ticketType: { 
      type: String, 
      required: true 
    },
    quantity: { 
      type: Number, 
      required: true,
      min: 1
    },
    price: { 
      type: Number, 
      required: true,
      min: 0
    },
    section: { 
      type: String, 
      required: true 
    },
    seatNumbers: [{ 
      type: String,
      trim: true
    }]
  }],
  
  // Pricing
  subtotal: { 
    type: Number, 
    required: true,
    min: 0
  },
  discount: { 
    type: Number, 
    default: 0,
    min: 0
  },
  total: { 
    type: Number, 
    required: true,
    min: 0
  },
  promoCode: { 
    type: String,
    uppercase: true,
    trim: true
  },
  
  // Payment
  paymentStatus: { 
    type: String, 
    enum: ['pending', 'paid', 'failed', 'refunded'],
    default: 'pending'
  },
  paymentMethod: { 
    type: String, 
    enum: ['credit-card', 'e-wallet', 'bank-transfer', 'cash'],
    default: 'credit-card'
  },
  transactionId: { 
    type: String 
  },
  
  // QR Code for check-in (Use Case 4)
  qrCode: { 
    type: String 
  },
  checkInTime: { 
    type: Date 
  },
  
  // Waitlist (Use Case 5)
  isWaitlist: { 
    type: Boolean, 
    default: false 
  },
  waitlistPosition: { 
    type: Number 
  },
  
  // Status
  status: { 
    type: String, 
    enum: ['confirmed', 'cancelled', 'checked-in', 'expired', 'waitlisted'],
    default: 'confirmed'
  },
  
  // Contact info for notifications
  contactEmail: { 
    type: String,
    required: true
  },
  contactPhone: { 
    type: String,
    required: true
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

// Update timestamp
BookingSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  
  // Generate simple QR code data (in real app, use a library)
  if (!this.qrCode) {
    this.qrCode = `EMS-${this._id}-${Date.now()}`;
  }
  
  next();
});

module.exports = mongoose.model('Booking', BookingSchema);