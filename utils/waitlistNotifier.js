const Waitlist = require('../models/Waitlist');
const Event = require('../models/Event');
const waitlistMailer = require('./waitlistMailer');
const emailConfig = require('../config/emailConfig');
const crypto = require('crypto');

// Helper: generate a secure token
function generateToken() {
  return crypto.randomBytes(20).toString('hex');
}


async function notifyNextForEvent(eventId, availableSeats) {
  if (availableSeats === 0) {
    return null; // No seats, no one to notify
  }

  const now = new Date();

  // Try to acquire a short-lived lock on the event to prevent multiple
  // concurrent notifier invocations from sending multiple emails.
  // Lock expires after `lockTtlMs` to avoid deadlocks.
  const lockTtlMs = 5000; // 5 seconds
  const lockQuery = {
    eventId,
    $or: [
      { waitlistLock: null },
      { waitlistLock: { $lt: new Date(now.getTime() - lockTtlMs) } },
    ],
  };
  const lockUpdate = { $set: { waitlistLock: now } };

  const lockedEvent = await Event.findOneAndUpdate(lockQuery, lockUpdate, { new: true });
  if (!lockedEvent) {
    console.log(`Another waitlist notifier is running for event ${eventId}. Skipping duplicate notification.`);
    return null;
  }

  // Ensure we release the lock at the end (success or failure)
  let lockHeld = true;

  // Atomically find-and-update the single highest priority person on the waitlist
  // who is active and does not currently have an active offer. This prevents
  // concurrent invocations from selecting multiple different attendees.
  const token = generateToken();

  // Match the top active entry that either hasn't been notified yet, or
  // has been offered fewer seats than are currently available (so we can
  // re-offer a larger number when more seats free up).
  const query = {
    eventId,
    active: true,
    $or: [
      { notified: false },
      { seatsOffered: { $lt: availableSeats } },
    ],
  };

  const update = {
    $set: {
      notified: true,
      token,
      seatsOffered: availableSeats,
    },
  };

  try {
    const nextAttendee = await Waitlist.findOneAndUpdate(query, update, { sort: { position: 1 }, new: true });

    if (!nextAttendee) {
      console.log(`Waitlist for event ${eventId} is empty or no eligible attendees to notify.`);
      return null;
    }

    console.log(`Notifying ${nextAttendee.attendeeEmail} at position #${nextAttendee.position} for ${nextAttendee.seatsOffered} seat(s).`);

    const tokenLink = `${emailConfig.selectSeatBaseUrl}?event=${encodeURIComponent(nextAttendee.eventId)}&token=${nextAttendee.token}`;
    try {
      const eventDoc = await Event.findOne({ eventId: nextAttendee.eventId });
      const eventData = eventDoc ? eventDoc.toObject() : { eventId: nextAttendee.eventId };
      await waitlistMailer.sendNotificationEmail(nextAttendee, eventData, tokenLink);
      console.log(`Waitlist notification sent to ${nextAttendee.attendeeEmail}.`);
    } catch (err) {
      console.error('Failed sending waitlist notification for', nextAttendee.attendeeEmail, err.message || err);
    }

    return nextAttendee;
  } finally {
    if (lockHeld) {
      try {
        await Event.findOneAndUpdate({ eventId, waitlistLock: now }, { $set: { waitlistLock: null } });
      } catch (e) {
        console.error('Failed to clear waitlistLock for event', eventId, e && e.message ? e.message : e);
      }
    }
  }
}

module.exports = {
  notifyNextForEvent,
  generateToken,
};
