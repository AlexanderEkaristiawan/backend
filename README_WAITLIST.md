Waitlist & Notification - Quick Setup

Overview
- This project added token-based waitlist notification endpoints in `routes/waitlistRoutes.js` and a simple mailer util `utils/waitlistMailer.js`.

Install
- Install the server-side email package (used here):

```bash
npm install emailjs
```

Configuration
- Open `backend/config/emailConfig.js` and fill the SMTP settings:
  - `host`, `user`, `password`, `ssl`, `from` and optionally `selectSeatBaseUrl`.

API Endpoints
- `POST /api/waitlist/join`  -> body: `{ eventId, attendeeName, attendeeEmail }`
- `POST /api/waitlist/notify/:eventId` -> body: `{ seats }` (notifies next `seats` queued users)
- `GET  /api/waitlist/validate-token?token=...` -> checks token validity
- `POST /api/waitlist/claim` -> body: `{ token }` (marks entry as claimed and returns eventId)
- `POST /api/waitlist/skip` -> body: `{ token }` (user skips; token cleared and next person notified)

Notes
- The mailer uses `emailjs` and a simple plaintext template. Replace with HTML template or another provider as needed.
- Links sent to users are constructed as: `${selectSeatBaseUrl}?event=<eventId>&token=<token>`
- Token lifetime is 24 hours. Adjust in `routes/waitlistRoutes.js` if needed.

Next steps
- Integrate frontend UI changes to show "Join Waitlist" when event is full and call the `join` endpoint.
- When a booking is canceled, call `POST /api/waitlist/notify/:eventId` with the number of seats freed to notify next users.
- Use `GET /api/waitlist/validate-token` on the frontend before redirecting to `select-seats`.
