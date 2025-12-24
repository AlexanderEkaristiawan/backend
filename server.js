const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

// Import routes
const userRoutes = require('./routes/userRoutes');
const eventRoutes = require('./routes/eventRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const waitlistRoutes = require('./routes/waitlistRoutes');
const promotionRoutes = require('./routes/promotionRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

const path = require('path');

// ====================
// MIDDLEWARE
// ====================
app.use(cors());
app.use(express.json()); // Parse JSON bodies

// ====================
// DATABASE CONNECTION
// ====================
mongoose.connect(process.env.MONGO_URI, {
  dbName: 'ems', // Database name
  // Remove deprecated options for Mongoose 7+
})
.then(() => {
  console.log('✅ MongoDB Atlas Connected to "ems" database!');
  console.log(`📊 Connection Status: ${mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected'}`);
})
.catch(err => {
  console.log('❌ MongoDB Connection Error:', err.message);
  
  // Try fallback to local MongoDB if Atlas fails
  console.log('🔄 Attempting fallback to local MongoDB...');
  mongoose.connect('mongodb://localhost:27017/ems')
    .then(() => console.log('✅ Connected to local MongoDB'))
    .catch(err2 => console.log('❌ Local MongoDB also failed:', err2.message));
});

// ====================
// ROUTES
// ====================

// Redirect root to API documentation
app.get('/', (req, res) => {
  res.redirect('/api');
});

// API Information
app.get('/api', (req, res) => {
  res.json({
    message: '🏛️ Event Management System (EMS) API',
    version: '1.0.0',
    database: mongoose.connection.readyState === 1 ? 'Connected ✅' : 'Disconnected ❌',
    endpoints: {
      // User Routes
      users: {
        getAll: 'GET    /api/users',
        register: 'POST   /api/users/register',
        login: 'POST   /api/users/login (TODO)'
      },
      // Event Routes
      events: {
        getAll: 'GET    /api/events',
        create: 'POST   /api/events',
        getOne: 'GET    /api/events/:id',
        update: 'PUT    /api/events/:id',
        delete: 'DELETE /api/events/:id'
      },
      // Booking Routes
      bookings: {
        getAll: 'GET    /api/bookings',
        createOrUpdate: 'POST   /api/bookings',
        delete: 'DELETE /api/bookings/:id'
      },
      // Waitlist Routes
      waitlist: {
        getAll: 'GET    /api/waitlist',
        createOrUpdate: 'POST   /api/waitlist',
        delete: 'DELETE /api/waitlist/:waitlistId'
      },
      // Promotion Routes
      promotions: {
        getAll: 'GET    /api/promotions',
        create: 'POST   /api/promotions',
        update: 'PUT    /api/promotions/:id',
        delete: 'DELETE /api/promotions/:id'
      },
      // Test/Health
      test: 'GET    /api/test'
    },
    projectInfo: {
      course: 'BIT306 Web Technologies',
      dueDate: '5th January 2026',
      useCases: [
        '1. Register Event Organisers',
        '2. Event Creation & Ticket Setup',
        '3. Ticket Booking & Payment',
        '4. Event Check-In & Entry',
        '5. Manage Waitlist',
        '6. Analytics Reports'
      ]
    }
  });
});

// Test route
app.get('/api/test', (req, res) => {
  res.json({ 
    message: '🚀 EMS Backend is working!',
    timestamp: new Date().toISOString(),
    database: mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected',
    status: 'OK'
  });
});

// API Routes
app.use('/api/users', userRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/waitlist', waitlistRoutes);
app.use('/api/promotions', promotionRoutes);

// Serve uploaded poster images as static assets from /uploads
const uploadsDir = path.join(__dirname, 'public', 'uploads');
app.use('/uploads', express.static(uploadsDir));

// ====================
// ERROR HANDLING
// ====================

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    error: '❌ Endpoint not found',
    requestedUrl: req.originalUrl,
    availableEndpoints: '/api'
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('🔥 Server Error:', err.stack);
  res.status(500).json({
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
  });
});

// ====================
// START SERVER
// ====================
app.listen(PORT, () => {
  console.log(`\n=========================================`);
  console.log(`🚀 EMS Server Started Successfully!`);
  console.log(`=========================================`);
  console.log(`📍 Local: http://localhost:${PORT}`);
  console.log(`📍 API:   http://localhost:${PORT}/api`);
  console.log(`📍 Test:  http://localhost:${PORT}/api/test`);
  console.log(`=========================================`);
  console.log(`📅 ${new Date().toLocaleString()}`);
  console.log(`=========================================\n`);
  
  // Show connection status
  setTimeout(() => {
    const dbStatus = mongoose.connection.readyState;
    const statusMessages = {
      0: '❌ Disconnected',
      1: '✅ Connected',
      2: '🔄 Connecting',
      3: '⚠️  Disconnecting'
    };
    console.log(`📊 Database Status: ${statusMessages[dbStatus] || 'Unknown'}`);
  }, 1000);
});