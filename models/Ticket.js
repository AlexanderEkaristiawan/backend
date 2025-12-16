const mongoose = require('mongoose');

const TicketSchema = new mongoose.Schema({
  event: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Event', 
    required: true 
  },
  name: { 
    type: String, 
    required: true,
    enum: ['General Admission', 'VIP', 'Senior Citizen', 'Child', 'Student', 'Early Bird'],
    trim: true
  },
  price: { 
    type: Number, 
    required: true,
    min: 0
  },
  quantity: { 
    type: Number, 
    required: true,
    min: 0
  },
  available: { 
    type: Number, 
    required: true,
    min: 0
  },
  section: { 
    type: String, 
    enum: ['balcony', 'lowerFoyer', 'vip', 'any'],
    required: true 
  },
  color: { 
    type: String, 
    default: '#3B82F6' // Blue
  },
  
  // Restrictions
  maxPerPerson: { 
    type: Number, 
    default: 4 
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

// Auto-set available = quantity when creating new ticket
TicketSchema.pre('save', function(next) {
  if (this.isNew && !this.available) {
    this.available = this.quantity;
  }
  this.updatedAt = Date.now();
  next();
});

// Ensure available never exceeds quantity
TicketSchema.pre('save', function(next) {
  if (this.available > this.quantity) {
    this.available = this.quantity;
  }
  next();
});

module.exports = mongoose.model('Ticket', TicketSchema);