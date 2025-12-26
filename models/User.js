const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema({
  // From Use Case 1 requirements
  fullName: { 
    type: String, 
    required: [true, 'Full name is required'],
    trim: true
  },
  email: { 
    type: String, 
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/\S+@\S+\.\S+/, 'Please enter a valid email']
  },
  phone: { 
    type: String, 
    required: [true, 'Phone number is required'],
    trim: true
  },
  organization: { 
    type: String, 
    default: '',
    trim: true
  },
  
  // Authentication fields
  username: { 
    type: String, 
    unique: true,
    sparse: true,
    trim: true
  },
  password: { 
    type: String, 
    required: [true, 'Password is required'],
    minlength: 6
  },
  
  // System fields
  role: { 
    type: String, 
    enum: ['admin', 'organizer', 'attendee'],
    default: 'organizer' 
  },
  isActive: { 
    type: Boolean, 
    default: true 
  },
  isFirstLogin: {
    type: Boolean,
    default: false
  },
  lastLogin: { 
    type: Date 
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

// Auto-generate username from email if not provided
UserSchema.pre('save', async function() {
  // Auto-generate username when saving
  if (!this.username && this.email) {
    this.username = this.email.split('@')[0] + Math.floor(Math.random() * 1000);
  }

  // Hash password if it's new or modified and not already a bcrypt hash
  if (this.isModified('password')) {
    if (!this.password || !this.password.startsWith('$2')) {
      const salt = await bcrypt.genSalt(10);
      this.password = await bcrypt.hash(this.password, salt);
    }
  }

  this.updatedAt = Date.now();
});

// Remove password when converting to JSON
UserSchema.methods.toJSON = function() {
  const user = this.toObject();
  delete user.password;
  return user;
};

module.exports = mongoose.model('User', UserSchema);