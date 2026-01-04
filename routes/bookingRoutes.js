const express = require('express');
const router = express.Router();
const Booking = require('../models/Booking');
const Event = require('../models/Event');
const Waitlist = require('../models/Waitlist');
const { notifyNextForEvent } = require('../utils/waitlistNotifier');

// GET all bookings (for reports, organizer dashboards, etc.)
router.get('/', async (req, res) => {
  try {
    const bookings = await Booking.find().sort({ createdAt: -1 });
    res.json(bookings);
  } catch (err) {
    console.error('Error fetching bookings:', err);
    res.status(500).json({ message: 'Failed to fetch bookings', error: err.message });
  }
});

// GET booking by id
router.get('/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const booking = await Booking.findOne({ id });
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    res.json(booking);
  } catch (err) {
    console.error('Error fetching booking by id:', err);
    res.status(500).json({ message: 'Failed to fetch booking', error: err.message });
  }
});

// POST create or update a booking (upsert by booking.id)
router.post('/', async (req, res) => {
  try {
    const payload = req.body || {};

    if (!payload.id) {
      return res.status(400).json({ message: 'Booking id is required' });
    }
    if (!payload.createdAt) {
      payload.createdAt = new Date().toISOString();
    }
    if (!payload.updatedAt) {
      payload.updatedAt = new Date().toISOString();
    }

    const existing = await Booking.findOne({ id: payload.id });

    if (existing) {
      const updated = await Booking.findOneAndUpdate(
        { id: payload.id },
        { $set: payload },
        { new: true }
      );

      // If booking was just cancelled, notify waitlist and update event
      if (existing.status !== 'cancelled' && updated.status === 'cancelled') {
        const seatsFreed = existing.seats.length;
        if (seatsFreed > 0) {
          console.log(`Booking ${updated.id} cancelled, freeing ${seatsFreed} seat(s). Notifying waitlist for event ${updated.eventId}.`);
          
          const event = await Event.findOne({ eventId: updated.eventId });
          if (event) {
              event.ticketsLeft += seatsFreed;
              await event.save(); 
              // Notify the next waitlist person and offer all freed seats
              notifyNextForEvent(updated.eventId, seatsFreed)
                .catch(err => console.error('Error notifying waitlist after cancellation:', err));
          }
        }
      }
      return res.json(updated);
    }

    const booking = new Booking(payload);
    await booking.save();

    // After saving the booking, update the event's ticketsLeft
    if (booking.status !== 'cancelled') {
        const event = await Event.findOne({ eventId: booking.eventId });

        // Ensure the user is removed from the waitlist upon successful booking
        if (booking.email) {
            await Waitlist.updateMany(
                { eventId: booking.eventId, attendeeEmail: booking.email, active: true },
                { $set: { active: false, notified: false, token: null } }
            );
        }

        if (event) {
            const bookedSeatsCount = booking.seats.length;
            event.ticketsLeft = Math.max(0, event.ticketsLeft - bookedSeatsCount);
            await event.save();
            
            // REMOVED: Don't notify when seats are purchased
            // Only notify when seats become available (cancellations)
            // The previous logic was causing notifications after purchases
        }
    }

    return res.status(201).json(booking);
  } catch (err) {
    console.error('Error saving booking:', err);
    res.status(400).json({ message: 'Failed to save booking', error: err.message });
  }
});

// DELETE booking by id (optional – not used yet but handy)
router.delete('/:id', async (req, res) => {
  try {
    const result = await Booking.findOneAndDelete({ id: req.params.id });
    if (!result) {
      return res.status(404).json({ message: 'Booking not found' });
    }
    res.json({ message: 'Booking deleted successfully' });
  } catch (err) {
    console.error('Error deleting booking:', err);
    res.status(500).json({ message: 'Failed to delete booking', error: err.message });
  }
});

// POST validate / check-in a booking by id (used by QR scanner)
router.post('/:id/validate', async (req, res) => {
  try {
    const id = req.params.id;
    const booking = await Booking.findOne({ id });
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    // Only allow validation for paid bookings
    if (booking.status !== 'paid') {
      return res.status(400).json({ message: 'Booking not paid' });
    }

    // Prevent double-check: if already checked in, return error
    if (booking.checkedIn) {
      return res.status(400).json({ message: 'Booking already checked in' });
    }

    // Mark as checked in
    booking.checkedIn = true;
    booking.updatedAt = new Date().toISOString();
    await booking.save();

    return res.json(booking);
  } catch (err) {
    console.error('Error validating booking:', err);
    res.status(500).json({ message: 'Failed to validate booking', error: err.message });
  }
});

module.exports = router;