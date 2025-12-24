/**
 * SMTP configuration using the `emailjs` package.
 *
 * This file exports a connected `server` and a small `sendMail` helper that
 * returns a Promise. Fill the credentials via environment variables (recommended)
 * or replace the defaults below.
 *
 * For Gmail:
 * - use your Gmail address as EMAIL_USER
 * - use an App Password (if you have 2FA enabled) as EMAIL_PASSWORD
 * - host: smtp.gmail.com, port: 587 (TLS) or 465 (SSL)
 *
 * Example .env entries:
 * EMAIL_USER=your@gmail.com
 * EMAIL_PASSWORD=your_app_password
 * EMAIL_HOST=smtp.gmail.com
 * EMAIL_PORT=587
 * EMAIL_FROM="My App <your@gmail.com>"
 */

/**
 * Flexible email configuration.
 *
 * This module attempts to create a mail sender in this order:
 *  1. `emailjs` (server.connect API)
 *  2. `nodemailer` (if installed)
 *
 * If neither is available or properly configured, `sendMail` will throw a
 * descriptive error when called, but requiring this file will no longer crash
 * the app at startup.
 */

const env = process.env;
const DEFAULTS = {
  host: env.EMAIL_HOST || 'smtp.gmail.com',
  port: env.EMAIL_PORT ? parseInt(env.EMAIL_PORT, 10) : 587,
  user: env.EMAIL_USER || '',
  password: env.EMAIL_PASSWORD || '',
  from: env.EMAIL_FROM || env.EMAIL_USER || '',
  selectSeatBaseUrl: env.SELECT_SEAT_BASE_URL || 'http://localhost:4200/select-seats',
};

let serverInstance = null; // library-specific server/transporter
let senderName = null; // 'emailjs' or 'nodemailer'

/**
 * Attempt to initialize emailjs server (email.server.connect)
 */
try {
  const emailjs = require('emailjs');
  if (emailjs && emailjs.server && typeof emailjs.server.connect === 'function') {
    serverInstance = emailjs.server.connect({
      user: DEFAULTS.user,
      password: DEFAULTS.password,
      host: DEFAULTS.host,
      port: DEFAULTS.port,
      ssl: DEFAULTS.port === 465,
      tls: { rejectUnauthorized: false },
    });
    senderName = 'emailjs';
    // Note: emailjs sends using serverInstance.send(message, cb)
  }
} catch (e) {
  // silently ignore - will attempt nodemailer next
}

/**
 * Attempt to initialize nodemailer transporter if emailjs not available.
 */
if (!serverInstance) {
  try {
    const nodemailer = require('nodemailer');
    const transporter = nodemailer.createTransport({
      host: DEFAULTS.host,
      port: DEFAULTS.port,
      secure: DEFAULTS.port === 465, // true for 465, false for other ports
      auth: {
        user: DEFAULTS.user,
        pass: DEFAULTS.password,
      },
      tls: { rejectUnauthorized: false },
    });

    // Verify transporter (optional) - don't block startup on failures
    transporter.verify().then(() => {
      // successful verification
    }).catch(() => {
      // verification failed but we'll still allow send attempts which will fail with clear errors
    });

    serverInstance = transporter;
    senderName = 'nodemailer';
  } catch (e) {
    // nodemailer not installed or failed to initialize
  }
}

/**
 * Generic sendMail wrapper used by the app.
 * Accepts {from?, to, subject, text?, html?, attachment?}
 */
async function sendMail(opts = {}) {
  const from = opts.from || DEFAULTS.from || DEFAULTS.user || 'no-reply@example.com';
  if (!serverInstance) {
    throw new Error(
      'No mail transporter available. Install and configure either `emailjs` (with server.connect) or `nodemailer` and set EMAIL_USER/EMAIL_PASSWORD environment variables.'
    );
  }

  if (senderName === 'emailjs') {
    // emailjs expects `text` and `attachment` for HTML alternative
    const message = {
      text: opts.text,
      attachment: opts.attachment || (opts.html ? [{ data: opts.html, alternative: true }] : []),
      from,
      to: opts.to,
      subject: opts.subject,
    };
    return new Promise((resolve, reject) => {
      serverInstance.send(message, (err, result) => {
        if (err) return reject(err);
        resolve(result);
      });
    });
  }

  if (senderName === 'nodemailer') {
    // nodemailer transporter's sendMail returns a Promise
    const mailOptions = {
      from,
      to: opts.to,
      subject: opts.subject,
      text: opts.text,
      html: opts.html,
      attachments: opts.attachment || undefined,
    };
    return serverInstance.sendMail(mailOptions);
  }

  // Fallback (shouldn't be reached)
  throw new Error('No supported mail sender available');
}

module.exports = {
  server: serverInstance,
  sendMail,
  selectSeatBaseUrl: DEFAULTS.selectSeatBaseUrl,
  _sender: senderName, // exported for debugging (internal)
};

// NOTE: The project previously used EmailJS (REST API) credentials. If you still
// need those values for other parts of the app, keep them in environment
// variables or a separate config file rather than committing secrets here.
