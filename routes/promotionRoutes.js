const express = require('express');
const router = express.Router();
const Promotion = require('../models/Promotion');

// GET all promotions
router.get('/', async (req, res) => {
  try {
    const promotions = await Promotion.find().sort({ createdAt: -1 });
    res.json(promotions);
  } catch (err) {
    console.error('Error fetching promotions:', err);
    res.status(500).json({ message: 'Failed to fetch promotions', error: err.message });
  }
});

// GET promotions by event id (Mongo ObjectId reference)
router.get('/event/:eventId', async (req, res) => {
  try {
    const promotions = await Promotion.find({ event: req.params.eventId });
    res.json(promotions);
  } catch (err) {
    console.error('Error fetching promotions for event:', err);
    res.status(500).json({ message: 'Failed to fetch promotions for event', error: err.message });
  }
});

// POST create promotion
router.post('/', async (req, res) => {
  try {
    const payload = req.body || {};

    const promo = new Promotion(payload);
    await promo.save();

    res.status(201).json(promo);
  } catch (err) {
    console.error('Error creating promotion:', err);
    res.status(400).json({ message: 'Failed to create promotion', error: err.message });
  }
});

// PUT update promotion by id
router.put('/:id', async (req, res) => {
  try {
    const updates = req.body || {};
    updates.updatedAt = new Date();

    const promo = await Promotion.findByIdAndUpdate(req.params.id, { $set: updates }, { new: true });
    if (!promo) {
      return res.status(404).json({ message: 'Promotion not found' });
    }
    res.json(promo);
  } catch (err) {
    console.error('Error updating promotion:', err);
    res.status(400).json({ message: 'Failed to update promotion', error: err.message });
  }
});

// DELETE promotion by id
router.delete('/:id', async (req, res) => {
  try {
    const result = await Promotion.findByIdAndDelete(req.params.id);
    if (!result) {
      return res.status(404).json({ message: 'Promotion not found' });
    }
    res.json({ message: 'Promotion deleted successfully' });
  } catch (err) {
    console.error('Error deleting promotion:', err);
    res.status(500).json({ message: 'Failed to delete promotion', error: err.message });
  }
});

module.exports = router;


