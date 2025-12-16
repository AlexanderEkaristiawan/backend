const mongoose = require('mongoose');

const PromotionSchema = new mongoose.Schema({
  code: { 
    type: String, 
    required: true, 
    unique: true,
    uppercase: true,
    trim: true
  },
  discount: { 
    type: Number, 
    required: true,
    min: 1,
    max: 100
  },
  discountType: { 
    type: String, 
    enum: ['percentage', 'fixed'],
    default: 'percentage'
  },
  event: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Event', 
    required: true 
  },
  
  // Validity
  validFrom: { 
    type: Date, 
    default: Date.now 
  },
  validUntil: { 
    type: Date, 
    required: true 
  },
  
  // Usage limits
  maxUses: { 
    type: Number, 
    default: 100 
  },
  usedCount: { 
    type: Number, 
    default: 0 
  },
  isActive: { 
    type: Boolean, 
    default: true 
  },
  
  // Conditions
  minPurchase: { 
    type: Number, 
    default: 0 
  },
  applicableTicketTypes: [{ 
    type: String 
  }],
  
  createdAt: { 
    type: Date, 
    default: Date.now 
  },
  updatedAt: { 
    type: Date, 
    default: Date.now 
  }
});

// Check if promotion is valid
PromotionSchema.methods.isValid = function() {
  const now = new Date();
  return (
    this.isActive &&
    this.usedCount < this.maxUses &&
    now >= this.validFrom &&
    now <= this.validUntil
  );
};

// Update timestamp
PromotionSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('Promotion', PromotionSchema);