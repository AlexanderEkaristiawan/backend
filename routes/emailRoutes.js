const express = require('express');
const router = express.Router();
const emailConfig = require('../config/emailConfig');

// POST /api/email/send
// body: { to, subject, text, html, templateParams }
router.post('/send', async (req, res) => {
  const { to, subject, text, html, templateParams } = req.body || {};

  try {
    let finalHtml = html;
    let finalText = text;

    if (!finalHtml && templateParams) {
      // Build a simple HTML email from templateParams (matches previous client template)
      finalHtml = `
        <h2>Ticket Confirmation</h2>
        <p>Order ID: ${templateParams.order_id || ''}</p>
        <p>Event: ${templateParams.name || ''}</p>
        <p>Units: ${templateParams.units || ''}</p>
        <p>Price: ${templateParams.price || ''}</p>
        <p>Cost: ${templateParams.cost || ''}</p>
      `;
      finalText = `Ticket Confirmation\nOrder ID: ${templateParams.order_id || ''}\nEvent: ${templateParams.name || ''}`;
    }

    await emailConfig.sendMail({
      to,
      subject: subject || `Your tickets for ${templateParams?.name || ''}`,
      text: finalText,
      html: finalHtml,
    });

    res.json({ ok: true, message: 'Email queued/sent' });
  } catch (err) {
    console.error('Email send error:', err);
    res.status(500).json({ ok: false, error: err && err.message ? err.message : String(err) });
  }
});

module.exports = router;
