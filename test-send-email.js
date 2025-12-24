// Simple test for SMTP send using configured email transport
// Usage: node test-send-email.js

require('dotenv').config();
const emailConfig = require('./config/emailConfig');

async function main() {
  console.log('Email sender driver:', emailConfig._sender || 'none');

  const to = process.env.TEST_EMAIL || process.env.EMAIL_USER;
  if (!to) {
    console.error('No TEST_EMAIL or EMAIL_USER found in environment. Set one in .env or as an env var.');
    process.exit(1);
  }

  try {
    const res = await emailConfig.sendMail({
      to,
      subject: 'Test email from EMS backend',
      text: 'This is a plaintext test email from your EMS backend SMTP configuration.',
      html: '<p>This is a <strong>test</strong> email from your EMS backend SMTP configuration.</p>'
    });

    console.log('Send result:', res);
    console.log('Test email sent successfully to', to);
    process.exit(0);
  } catch (err) {
    console.error('Failed to send test email:', err && (err.message || err));
    // If nodemailer error, print more details
    if (err && err.response) console.error('SMTP response:', err.response);
    process.exit(2);
  }
}

main();
