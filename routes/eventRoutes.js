const express = require('express');
const router = express.Router();
const Event = require('../models/Event');
const Promotion = require('../models/Promotion');
const { ObjectId } = require('mongoose').Types;

// Middleware to get event by ID
async function getEvent(req, res, next) {
  let event;
  try {
    // Use req.params.id or req.params.eventId based on what's available
    const eventId = req.params.id || req.params.eventId;
    event = await Event.findById(eventId)
      .populate('organizer', 'fullName email')
      .populate('promotions');

    if (event == null) {
      return res.status(404).json({ message: 'Cannot find event' });
    }
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
  res.event = event;
  next();
}

// GET /search?q=...
router.get('/search', async (req, res) => {
    try {
        const query = req.query.q || '';
        const events = await Event.find({ $text: { $search: query } })
            .populate('organizer', 'fullName email');
        res.json(events);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// GET /upcoming
router.get('/upcoming', async (req, res) => {
    try {
        const events = await Event.find({ date: { $gte: new Date() } })
            .populate('organizer', 'fullName email')
            .sort({ date: 1 });
        res.json(events);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// GET /past
router.get('/past', async (req, res) => {
    try {
        const events = await Event.find({ date: { $lt: new Date() } })
            .populate('organizer', 'fullName email')
            .sort({ date: -1 });
        res.json(events);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});


// GET all events
router.get('/', async (req, res) => {
  try {
    const events = await Event.find()
      .populate('organizer', 'fullName email')
      .sort({ date: 1 });
    res.json(events);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET a specific event by ID
router.get('/:id', getEvent, (req, res) => {
  res.json(res.event);
});

// POST create new event
router.post('/', async (req, res) => {
  try {
    const event = new Event(req.body);
    await event.save();
    
    const populatedEvent = await Event.findById(event._id)
      .populate('organizer', 'fullName email');
    
    res.status(201).json(populatedEvent);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PUT update event
router.put('/:id', getEvent, async (req, res) => {
  try {
    // Update only the fields that were passed in the request body
    Object.assign(res.event, req.body);
    res.event.updatedAt = new Date();
    
    const updatedEvent = await res.event.save();
    
    // Repopulate organizer after saving
    await updatedEvent.populate('organizer', 'fullName email');
    
    res.json(updatedEvent);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE event
router.delete('/:id', getEvent, async (req, res) => {
  try {
    await res.event.deleteOne(); // Use deleteOne instead of remove
    res.json({ message: 'Deleted Event' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET events by organizer ID
router.get('/organizer/:organizerId', async (req, res) => {
    try {
        const events = await Event.find({ organizerId: req.params.organizerId })
            .populate('organizer', 'fullName email')
            .sort({ date: -1 }); // Sort by most recent first
        if (!events) {
            return res.status(404).json({ message: 'No events found for this organizer' });
        }
        res.json(events);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});


// Promotions Routes
// GET /:eventId/promotions
router.get('/:eventId/promotions', getEvent, (req, res) => {
    res.json(res.event.promotions);
});

// POST /:eventId/promotions
router.post('/:eventId/promotions', getEvent, async (req, res) => {
    try {
        const promotion = new Promotion(req.body);
        await promotion.save();
        res.event.promotions.push(promotion);
        await res.event.save();
        res.status(201).json(promotion);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// PUT /:eventId/promotions/:promoId
router.put('/:eventId/promotions/:promoId', getEvent, async (req, res) => {
    try {
        const { promoId } = req.params;
        const promoIndex = res.event.promotions.findIndex(p => p._id.toString() === promoId);
        if (promoIndex === -1) {
            return res.status(404).json({ message: 'Promotion not found' });
        }
        
        const promotion = await Promotion.findById(promoId);
        if (!promotion) {
            return res.status(404).json({ message: 'Promotion not found' });
        }

        Object.assign(promotion, req.body);
        await promotion.save();
        
        await res.event.populate('promotions');

        res.json(res.event);

    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// DELETE /:eventId/promotions/:promoId
router.delete('/:eventId/promotions/:promoId', getEvent, async (req, res) => {
    try {
        const { promoId } = req.params;
        
        await Promotion.findByIdAndDelete(promoId);
        
        res.event.promotions = res.event.promotions.filter(p => p._id.toString() !== promoId);
        await res.event.save();

        res.json({ message: 'Deleted Promotion' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// GET /:eventId/promotions/code/:code
router.get('/:eventId/promotions/code/:code', getEvent, async (req, res) => {
    try {
        const { code } = req.params;
        const promotion = res.event.promotions.find(p => p.code === code);
        if (!promotion) {
            return res.status(404).json({ message: 'Promotion not found' });
        }
        res.json(promotion);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Seat booking routes
// POST /:id/book-seats
router.post('/:id/book-seats', getEvent, async (req, res) => {
    try {
        const { seats } = req.body;
        const event = res.event;

        for (const seatToBook of seats) {
            let seatFound = false;
            for (const section of event.sections) {
                if (section.name === seatToBook.section) {
                    for (const row of section.seatRows) {
                        const seat = row.find(s => s.number === seatToBook.number);
                        if (seat) {
                            if (seat.occupied) {
                                return res.status(409).json({ message: `Seat ${seat.number} in section ${section.name} is already booked.` });
                            }
                            seat.occupied = true;
                            seatFound = true;
                            break;
                        }
                    }
                }
                if (seatFound) break;
            }
            if (!seatFound) {
                return res.status(404).json({ message: `Seat ${seatToBook.number} not found.` });
            }
        }
        
        event.ticketsLeft -= seats.length;
        event.totalTicketsSold += seats.length;

        if (event.ticketsLeft === 0) {
            event.status = 'sold-out';
        }

        const updatedEvent = await event.save();
        res.json(updatedEvent);

    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// POST /:id/free-seats
router.post('/:id/free-seats', getEvent, async (req, res) => {
    try {
        const { seats } = req.body;
        const event = res.event;

        for (const seatToFree of seats) {
            let seatFound = false;
            for (const section of event.sections) {
                if (section.name === seatToFree.section) {
                    for (const row of section.seatRows) {
                        const seat = row.find(s => s.number === seatToFree.number);
                        if (seat) {
                            seat.occupied = false;
                            seatFound = true;
                            break;
                        }
                    }
                }
                if (seatFound) break;
            }
        }
        
        event.ticketsLeft += seats.length;
        event.totalTicketsSold -= seats.length;

        if (event.status === 'sold-out' && event.ticketsLeft > 0) {
            event.status = 'upcoming'; // Or whatever the status should be
        }

        const updatedEvent = await event.save();
        res.json(updatedEvent);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});


module.exports = router;