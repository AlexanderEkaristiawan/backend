const Waitlist = require('../models/Waitlist');
const Event = require('../models/Event');
const waitlistMailer = require('./waitlistMailer');
const emailConfig = require('../config/emailConfig');
const crypto = require('crypto');

// Helper: generate a secure token
function generateToken() {
  return crypto.randomBytes(20).toString('hex');
}

/**
 * Notify next N people for an event
 * - Finds available candidates on the waitlist.
 * - Assigns them a temporary token for claiming a spot.
 * - Sends an email notification with a link containing the token.
 *
 * @param {string} eventId - The ID of the event to notify for.
 * @param {number} seatsCount - The number of seats available.
 * @returns {Array} - A list of users that were notified.
 */
async function notifyNextForEvent(eventId, seatsCount = 1) {
  const now = new Date();
  // Find earliest active waitlist entries that don't currently hold a valid token
  const candidates = await Waitlist.find({
    eventId,
    active: true,
    $or: [
      { token: { $exists: false } },
      { token: null },
      { tokenExpires: { $lt: now } },
    ],
  })
    .sort({ position: 1 })
    .limit(seatsCount);

  const notified = [];
  let seatsAssigned = 0;
  for (const entry of candidates) {
    if (seatsAssigned >= seatsCount) break;
    const token = generateToken();
    const tokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
    // assign 1 seat to each entry by default
    entry.token = token;
    entry.tokenExpires = tokenExpires;
    entry.notified = true;
    entry.seatsOffered = 1;
    await entry.save();

    const tokenLink = `${emailConfig.selectSeatBaseUrl}?event=${encodeURIComponent(entry.eventId)}&token=${token}`;
    try {
      // Fetch event details to include in the email template
      const eventDoc = await Event.findOne({ eventId: entry.eventId });
      const eventData = eventDoc ? eventDoc.toObject() : { eventId: entry.eventId };
      await waitlistMailer.sendNotificationEmail(entry, eventData, tokenLink);
    } catch (err) {
      console.error('Failed sending waitlist notification for', entry.attendeeEmail, err.message || err);
    }

    notified.push({ waitlistId: entry.waitlistId, attendeeEmail: entry.attendeeEmail, token });
    seatsAssigned += 1;
  }

  return notified;
}

module.exports = {
  notifyNextForEvent,
  generateToken,
};
