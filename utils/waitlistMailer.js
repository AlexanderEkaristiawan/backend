const https = require('https');
const config = require('../config/emailConfig');

/**
 * Send notification email to a waitlist user via the EmailJS REST API.
 * Uses server-side `accessToken` (privateKey) when available.
 * Template variables must match the HTML template provided by the user.
 */
async function sendNotificationEmail(entry, eventData = {}, tokenLink) {
  if (!config.serviceId || !config.templateId) {
    console.warn('EmailJS service not configured. Fill backend/config/emailConfig.js with your EmailJS credentials.');
    console.log('Skipping sending email. Debug info:', { to: entry.attendeeEmail, tokenLink });
    return;
  }

  const templateParams = {
    customerName: entry.attendeeName,
    customerEmail: entry.attendeeEmail,
    to_email: entry.attendeeEmail,
    eventName: eventData.title || eventData.eventId || 'Event',
    eventDate: eventData.date ? new Date(eventData.date).toLocaleDateString() : '',
    eventTime: eventData.startTime || '',
    venueName: eventData.location || '',
    seatsAvailable: entry.seatsOffered || 1,
    bookingLink: tokenLink,
  };

  const payload = {
    service_id: config.serviceId,
    template_id: config.templateId,
    template_params: templateParams,
  };

  // Include public key if present (not required when using privateKey/accessToken)
  if (config.publicKey) payload.user_id = config.publicKey;
  if (config.privateKey) payload.accessToken = config.privateKey;

  const data = JSON.stringify(payload);
  const options = {
    hostname: 'api.emailjs.com',
    path: '/api/v1.0/email/send',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(data),
    },
  };

  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let responseBody = '';
      res.on('data', (chunk) => (responseBody += chunk));
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          console.log(`EmailJS notification sent successfully to ${entry.attendeeEmail}.`);
          return resolve(responseBody);
        }
        console.error(`Failed to send EmailJS notification. Status: ${res.statusCode}. Body: ${responseBody}`);
        return reject(new Error(`EmailJS API Error: ${responseBody}`));
      });
    });

    req.on('error', (e) => {
      console.error('Error sending request to EmailJS (REST):', e);
      reject(e);
    });

    req.write(data);
    req.end();
  });
}

module.exports = {
  sendNotificationEmail,
};
