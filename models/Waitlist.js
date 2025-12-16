const mongoose = require('mongoose');

const WaitlistSchema = new mongoose.Schema({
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
  email: { 
    type: String, 
    required: true 
  },
  phone: { 
    type: String, 
    required: true 
  },
  
  position: { 
    type: Number, 
    required: true 
  },
  ticketType: { 
    type: String, 
    required: true 
  },
  quantity: { 
    type: Number, 
    required: true,
    min: 1,
    max: 4
  },
  
  notified: { 
    type: Boolean, 
    default: false 
  },
  notifiedAt: { 
    type: Date 
  },
  expiresAt: { 
    type: Date 
  },
  
  status: { 
    type: String, 
    enum: ['active', 'converted', 'expired', 'cancelled'],
    default: 'active'
  },
  
  joinedAt: { 
    type: Date, 
    default: Date.now 
  }
});

// Set expiry (24 hours from joining)
WaitlistSchema.pre('save', function(next) {
  if (!this.expiresAt) {
    const expires = new Date();
    expires.setHours(expires.getHours() + 24);
    this.expiresAt = expires;
  }
  next();
});

module.exports = mongoose.model('Waitlist', WaitlistSchema);