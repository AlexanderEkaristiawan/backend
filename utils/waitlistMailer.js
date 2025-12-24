const emailConfig = require('../config/emailConfig');

/**
 * Send notification email to a waitlist user via SMTP using `emailConfig.sendMail`.
 * Builds a simple HTML and plaintext email containing the token link.
 *
 * @param {Object} entry - Waitlist entry (expects attendeeName, attendeeEmail, seatsOffered)
 * @param {Object} eventData - Event details (title, date, startTime, location)
 * @param {string} tokenLink - URL the user can click to claim seats
 */
async function sendNotificationEmail(entry, eventData = {}, tokenLink) {
  if (!emailConfig || typeof emailConfig.sendMail !== 'function') {
    console.warn('SMTP mailer not configured (emailConfig.sendMail missing). Skipping email.');
    console.log('Debug:', { to: entry.attendeeEmail, tokenLink });
    return;
  }

  const eventName = eventData.title || eventData.eventId || 'Event';
  const eventDate = eventData.date ? new Date(eventData.date).toLocaleDateString() : '';
  const eventTime = eventData.startTime || '';
  const venue = eventData.location || '';
  const subject = `Seat opening: ${eventName}`;
  const html = `
    <p>Hi ${entry.attendeeName || 'there'},</p>
    <p>Good news — a seat opening is available for <strong>${eventName}</strong>.</p>
    <p>
      <strong>When:</strong> ${eventDate} ${eventTime}<br/>
      <strong>Where:</strong> ${venue}
    </p>
    <p>
      Click the button below to go directly to the seat selection page for this event. You will be redirected automatically and do not need to log in — the link includes a temporary token that expires in 24 hours.
    </p>
    <p><a href="${tokenLink}">Select your seats</a></p>
    <p>If the link doesn't work, copy and paste this URL into your browser:</p>
    <p><small>${tokenLink}</small></p>
    <p>Thanks,<br/>The Events Team</p>
  `;

  const text = `Hi ${entry.attendeeName || 'there'},\n\n` +
    `Good news — a seat opening is available for ${eventName}.\n\n` +
    `When: ${eventDate} ${eventTime}\nWhere: ${venue}\n\n` +
    `Open this link to go to seat selection (no login required): ${tokenLink}\n\n` +
    `This link expires in 24 hours.\n\nThanks,\nThe Events Team`;

  try {
    const res = await emailConfig.sendMail({
      to: entry.attendeeEmail,
      subject,
      text,
      html,
    });
    console.log(`SMTP notification sent to ${entry.attendeeEmail}.`, res);
    return res;
  } catch (err) {
    console.error(`Failed to send SMTP notification to ${entry.attendeeEmail}:`, err && err.message ? err.message : err);
    throw err;
  }
}

module.exports = {
  sendNotificationEmail,
};
