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
  if (availableSeats <= 0) {
    return null; // No seats, no one to notify
  }

  const now = new Date();

  // Find the single highest priority person on the waitlist who is active.
  const nextAttendee = await Waitlist.findOne({
    eventId,
    active: true,
  })
    .sort({ position: 1 })
    .limit(1);

  if (!nextAttendee) {
    console.log(`Waitlist for event ${eventId} is empty or no eligible attendees to notify.`);
    return null;
  }

  // If they already have an active and unexpired offer, do nothing to prevent spamming.
  if (nextAttendee.notified && nextAttendee.tokenExpires && nextAttendee.tokenExpires > now) {
    console.log(`Attendee ${nextAttendee.attendeeEmail} at position #1 already has an active offer. Skipping new notification.`);
    return null;
  }

  // SCENARIO: Send a new offer (either never notified, or existing offer expired/skipped)
  console.log(`Notifying ${nextAttendee.attendeeEmail} at position #1 for 1 seat.`); // Always offer 1 seat
  nextAttendee.notified = true; // Mark as notified
  nextAttendee.token = generateToken(); // Generate a new token
  nextAttendee.tokenExpires = new Date(now.getTime() + 24 * 60 * 60 * 1000); // 24 hours
  nextAttendee.seatsOffered = 1; // Always offer 1 seat
  await nextAttendee.save();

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
}

module.exports = {
  notifyNextForEvent,
  generateToken,
};
