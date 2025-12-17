const express = require('express');
const router = express.Router();
const Promotion = require('../models/Promotion');
const Event = require('../models/Event');

// Middleware to get promotion by ID
async function getPromotion(req, res, next) {
    let promotion;
    try {
        promotion = await Promotion.findById(req.params.promoId);
        if (promotion == null) {
            return res.status(404).json({ message: 'Cannot find promotion' });
        }
    } catch (err) {
        return res.status(500).json({ message: err.message });
    }
    res.promotion = promotion;
    next();
}

// GET all promotions
router.get('/', async (req, res) => {
  try {
    const promotions = await Promotion.find();
    res.json(promotions);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET a specific promotion by ID
router.get('/:promoId', getPromotion, (req, res) => {
    res.json(res.promotion);
});

// GET promotions for a specific event
router.get('/event/:eventId', async (req, res) => {
    try {
        const promotions = await Promotion.find({ eventId: req.params.eventId });
        res.json(promotions);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// GET promotion by code for a specific event
router.get('/event/:eventId/code/:code', async (req, res) => {
    try {
        const promotion = await Promotion.findOne({ eventId: req.params.eventId, code: req.params.code });
        if (promotion == null) {
            return res.status(404).json({ message: 'Cannot find promotion' });
        }
        res.json(promotion);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// POST create new promotion
router.post('/', async (req, res) => {
    const promotion = new Promotion(req.body);
    try {
        const newPromotion = await promotion.save();
        // Add promotion to event
        const event = await Event.findById(req.body.eventId);
        if (event) {
            event.promotions.push(newPromotion._id);
            await event.save();
        }
        res.status(201).json(newPromotion);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// PUT update promotion
router.put('/:promoId', getPromotion, async (req, res) => {
    try {
        Object.assign(res.promotion, req.body);
        const updatedPromotion = await res.promotion.save();
        res.json(updatedPromotion);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// DELETE promotion
router.delete('/:promoId', getPromotion, async (req, res) => {
    try {
        await res.promotion.deleteOne();
        res.json({ message: 'Deleted Promotion' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// POST record promotion usage
router.post('/:promoId/record-usage', getPromotion, async (req, res) => {
    try {
        res.promotion.usedCount++;
        if (res.promotion.maxUses > 0 && res.promotion.usedCount >= res.promotion.maxUses) {
            res.promotion.isActive = false;
        }
        const updatedPromotion = await res.promotion.save();
        res.json(updatedPromotion);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// DELETE clear all promotions
router.delete('/clear', async (req, res) => {
    try {
        await Promotion.deleteMany({});
        res.json({ message: 'All promotions cleared' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});


module.exports = router;
