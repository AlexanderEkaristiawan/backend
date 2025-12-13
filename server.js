const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB connection
mongoose.connect(process.env.MONGO_URI, {
  dbName: 'ems'
})
.then(() => console.log('✅ MongoDB Connected'))
.catch(err => console.log('❌ MongoDB Error:', err));

// Routes
app.get('/', (req, res) => {
  res.json({ message: 'EMS API Root' });
});

app.get('/api', (req, res) => {
  res.json({
    message: 'EMS API is running',
    endpoints: ['/api/test', '/api/users', '/api/register']
  });
});

app.get('/api/test', (req, res) => {
  res.json({ 
    message: 'Backend working!',
    database: mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected'
  });
});

// Simple user routes (no external file)
app.get('/api/users', (req, res) => {
  res.json({ message: 'Users endpoint' });
});

app.post('/api/register', (req, res) => {
  res.json({ message: 'Register endpoint', data: req.body });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});