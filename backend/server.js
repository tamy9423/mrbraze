import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { google } from 'googleapis';
import { fileURLToPath } from 'url';
import path from 'path';

// ──────────────────────────────────────────────────────────────
//  NOTA: El login OTP por email y la gestión de usuarios se
//  realiza completamente a través de Supabase Auth desde el
//  frontend. Este servidor solo gestiona Google Calendar.
// ──────────────────────────────────────────────────────────────

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..'); // carpeta raíz del proyecto

const app = express();

app.use(express.json());

app.use(cors({
  origin: process.env.SITE_ORIGIN || '*'
}));

// Sirve los archivos HTML, CSS y JS del frontend (carpeta raíz)
app.use(express.static(ROOT));

// Ruta raíz → redirige a login
app.get('/', (req, res) => {
  res.sendFile(path.join(ROOT, 'login.html'));
});

const REQUIRED_ENV = [
  'GOOGLE_CLIENT_ID',
  'GOOGLE_CLIENT_SECRET',
  'GOOGLE_REDIRECT_URI',
  'CALENDAR_ID'
];

function checkEnv() {

  const missing = REQUIRED_ENV.filter((key) => !process.env[key]);

  if (missing.length) {

    throw new Error(`Faltan variables en .env: ${missing.join(', ')}`);

  }

}

function getOAuthClient() {

  checkEnv();

  const oauth2Client = new google.auth.OAuth2(

    process.env.GOOGLE_CLIENT_ID,

    process.env.GOOGLE_CLIENT_SECRET,

    process.env.GOOGLE_REDIRECT_URI

  );

  if (process.env.GOOGLE_REFRESH_TOKEN) {

    oauth2Client.setCredentials({
      refresh_token: process.env.GOOGLE_REFRESH_TOKEN
    });

  }

  return oauth2Client;

}

function buildDateTime(date, time) {

  // date: YYYY-MM-DD, time: HH:mm

  return `${date}T${time}:00`;

}

function addMinutes(dateTimeLocal, minutes) {

  const date = new Date(dateTimeLocal);

  date.setMinutes(date.getMinutes() + Number(minutes));

  const pad = (n) => String(n).padStart(2, '0');

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:00`;

}

/* ── OAuth: iniciar autorización ── */

app.get('/auth/google', (req, res) => {

  const oauth2Client = getOAuthClient();

  const url = oauth2Client.generateAuthUrl({

    access_type: 'offline',

    prompt: 'consent',

    scope: ['https://www.googleapis.com/auth/calendar.events']

  });

  res.redirect(url);

});

/* ── OAuth: callback tras autorizar ── */

app.get('/oauth2callback', async (req, res) => {

  try {

    const { code } = req.query;

    if (!code) {

      return res.status(400).send('Falta el parámetro code.');

    }

    const oauth2Client = getOAuthClient();

    const { tokens } = await oauth2Client.getToken(String(code));

    res.type('html').send(`
      <h1>Autorización completada</h1>

      <p>
        Copia este refresh token en tu archivo
        <code>.env</code>:
      </p>

      <pre style="white-space:pre-wrap;border:1px solid #ddd;padding:16px;">
GOOGLE_REFRESH_TOKEN=${tokens.refresh_token || 'No llegó refresh_token. Borra permisos de la app en Google y prueba otra vez.'}
      </pre>

      <p>Después reinicia el servidor.</p>
    `);

  } catch (error) {

    console.error(error);

    res.status(500).send('Error generando el token. Mira la consola del servidor.');

  }

});

/* ── API: crear reserva en Google Calendar ── */

app.post('/api/create-booking', async (req, res) => {
  console.log('📦 Body:', JSON.stringify(req.body, null, 2));

  try {

    const {
      name,
      phone,
      email,
      service,
      price,
      duration,
      date,
      time
    } = req.body;

    console.log('✅ Campos:', { name, phone, email, service, duration, date, time });

    if (!name || !phone || !email || !service || !duration || !date || !time) {
      console.log('❌ Campo vacío detectado');
      return res.status(400).json({ ok: false, message: 'Faltan datos de la reserva.' });
    }

    if (!process.env.GOOGLE_REFRESH_TOKEN) {

      return res.status(500).json({
        ok: false,
        message: 'Falta GOOGLE_REFRESH_TOKEN en el servidor.'
      });

    }

    const oauth2Client = getOAuthClient();

    const calendar = google.calendar({
      version: 'v3',
      auth: oauth2Client
    });

    const timeZone = process.env.CALENDAR_TIMEZONE || 'Europe/Madrid';

    const startDateTime = buildDateTime(date, time);

    const endDateTime = addMinutes(startDateTime, duration);

    const paymentLabel = req.body.paymentMethod === 'card' ? '💳 Tarjeta' : '💵 Efectivo';

    const event = {
      summary: `${service} - ${name} [${paymentLabel}]`,

      location: process.env.BARBERSHOP_LOCATION || 'Mr. Braz Barbershop',

      description: [

        `Cliente: ${name}`,

        `Teléfono: ${phone}`,

        `Email: ${email}`,

        '',

        `Servicio: ${service}`,

        `Duración: ${duration} minutos`,

        `Precio: €${Number(price || 0).toFixed(2)}`,
        
        `Pago: ${paymentLabel}`

      ].join('\n'),

      start: {
        dateTime: startDateTime,
        timeZone
      },

      end: {
        dateTime: endDateTime,
        timeZone
      },

      attendees: [
        { email }
      ],

      reminders: {

        useDefault: false,

        overrides: [
          { method: 'popup', minutes: 60 },
          { method: 'email', minutes: 24 * 60 }
        ]

      }

    };

    const response = await calendar.events.insert({

      calendarId: process.env.CALENDAR_ID,

      resource: event,

      sendUpdates: 'none'

    });

    res.json({

      ok: true,

      eventId: response.data.id,

      htmlLink: response.data.htmlLink

    });

  } catch (error) {

    console.error(error);

    res.status(500).json({
      ok: false,
      message: 'No se pudo crear el evento en Google Calendar.'
    });

  }

});


const port = Number(process.env.PORT || 3000);

/* ─────────────────────────────────────
   API: busy slots
───────────────────────────────────── */

app.get('/api/busy-slots', async (req, res) => {

  try {

    const { date } = req.query;

    if (!date) {

      return res.status(400).json({
        error: 'Missing date'
      });

    }

    const oauth2Client = getOAuthClient();

    const calendar = google.calendar({
      version: 'v3',
      auth: oauth2Client
    });

    const timeZone = process.env.CALENDAR_TIMEZONE || 'Europe/Madrid';

    const response = await calendar.events.list({

      calendarId: process.env.CALENDAR_ID,

      timeMin: `${date}T00:00:00+02:00`,

      timeMax: `${date}T23:59:59+02:00`,

      timeZone,

      singleEvents: true,

      orderBy: 'startTime'

    });

    const events = response.data.items || [];

    const busy = events

      .filter(event =>

        event.status !== 'cancelled' &&
        event.start?.dateTime &&
        event.end?.dateTime

      )

      .map(event => ({

        start: event.start.dateTime,

        end: event.end.dateTime,

        title: event.summary || ''

      }));

    res.json({
      ok: true,
      date,
      busy
    });

  } catch (error) {

    console.error('[busy-slots error]', error);

    res.status(500).json({

      ok: false,

      error: 'Could not fetch busy slots',

      message: error.message,

      code: error.code,

      status: error.status,

      errors: error.errors

    });

  }

});

app.listen(port, () => {

  console.log(`Servidor listo en http://localhost:${port}`);

  console.log(`Autoriza Google aquí: http://localhost:${port}/auth/google`);

});