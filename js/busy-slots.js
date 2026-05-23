/* ============================================================
   busy-slots.js — Mr. Braz Steampunk Barbershop
============================================================ */

const express = require('express');
const router = express.Router();
const { google } = require('googleapis');

const CALENDAR_ID = process.env.GOOGLE_CALENDAR_ID || 'primary';
const TIMEZONE = 'Europe/Madrid';

function getAuthClient() {
  const keyPath = process.env.GOOGLE_SERVICE_ACCOUNT_KEY_PATH;

  if (keyPath) {
    return new google.auth.GoogleAuth({
      keyFile: keyPath,
      scopes: ['https://www.googleapis.com/auth/calendar.readonly'],
    });
  }

  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );

  oauth2Client.setCredentials({
    refresh_token: process.env.GOOGLE_REFRESH_TOKEN,
  });

  return oauth2Client;
}

router.get('/busy-slots', async (req, res) => {
  const { date } = req.query;

  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return res.status(400).json({
      error: 'Formato de fecha inválido. Usa YYYY-MM-DD.',
    });
  }

  try {
    const auth = getAuthClient();
    const calendar = google.calendar({ version: 'v3', auth });

    const response = await calendar.events.list({
      calendarId: CALENDAR_ID,
      timeMin: `${date}T00:00:00`,
      timeMax: `${date}T23:59:59`,
      timeZone: TIMEZONE,
      singleEvents: true,
      orderBy: 'startTime',
    });

    const events = response.data.items || [];

    console.log('[busy-slots] Fecha:', date);
    console.log('[busy-slots] Eventos encontrados:', events.length);

    const busyIntervals = events
      .filter(event => event.status !== 'cancelled')
      .filter(event => event.start?.dateTime && event.end?.dateTime)
      .map(event => ({
        start: event.start.dateTime,
        end: event.end.dateTime,
        title: event.summary || '',
      }));

    res.json({
      date,
      timezone: TIMEZONE,
      count: busyIntervals.length,
      busy: busyIntervals,
    });

  } catch (err) {
    console.error('[busy-slots] Error:', err);

    res.status(500).json({
      error: 'No se pudo consultar el calendario.',
      details: err.message,
    });
  }
});

module.exports = router;