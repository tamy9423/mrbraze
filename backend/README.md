# Mr. Braz — Google Calendar Booking Backend

Este backend recibe una reserva desde `booknow.js` y crea un evento directamente en el calendario de Google usando la Google Calendar API. No hace falta que el usuario haga nada — el evento se crea automáticamente al confirmar la reserva.

---

## Estructura del proyecto

```
mrbraz-editado/
├── index.html
├── about.html
├── css/
│   └── style.css
├── js/
│   ├── booknow.js       ← ya integrado con el backend
│   ├── calendar.js
│   └── main.js
└── backend/
    ├── server.js        ← servidor Express + Google Calendar API
    ├── package.json
    ├── .env.example     ← copia esto a .env y rellena tus credenciales
    └── README.md
```

---

## 1. Crear proyecto en Google Cloud

1. Entra en [Google Cloud Console](https://console.cloud.google.com).
2. Crea un proyecto nuevo.
3. Activa la **Google Calendar API**.
4. Ve a **Credenciales → Crear credenciales → OAuth client ID**.
5. Tipo: **Web application**.
6. Añade este Redirect URI:

```
http://localhost:3000/oauth2callback
```

7. Descarga el JSON o copia el **Client ID** y **Client Secret**.

---

## 2. Configurar el backend

```bash
cd backend
npm install
cp .env.example .env
```

Edita `.env` y rellena:

```env
GOOGLE_CLIENT_ID=tu_client_id
GOOGLE_CLIENT_SECRET=tu_client_secret
CALENDAR_ID=hectav@gmail.com
```

---

## 3. Obtener el Refresh Token (solo una vez)

Arranca el servidor:

```bash
npm start
```

Abre en el navegador:

```
http://localhost:3000/auth/google
```

Acepta con la cuenta de Google del barbershop. Copia el `GOOGLE_REFRESH_TOKEN` que aparece en pantalla y pégalo en `.env`:

```env
GOOGLE_REFRESH_TOKEN=tu_refresh_token
```

Reinicia el servidor:

```bash
npm start
```

---

## 4. Probar la web

Abre `index.html` con Live Server (puerto 5500 por defecto).

Haz una reserva completa — al confirmar, el evento aparecerá en Google Calendar automáticamente con:
- Nombre, teléfono y email del cliente
- Servicio, duración y precio
- Recordatorio popup 1h antes
- Recordatorio por email 24h antes

---

## 5. Producción

Cuando subas el backend a hosting (Railway, Render, VPS…):

1. Cambia `SITE_ORIGIN` por la URL real de tu web.
2. Cambia `GOOGLE_REDIRECT_URI` por la URL real del backend:

```
https://tu-backend.com/oauth2callback
```

3. Añade esa misma URL en Google Cloud como Redirect URI autorizado.
4. En `js/booknow.js`, cambia:

```js
const BACKEND_URL = 'https://tu-backend.com';
```

---

## Notas

- Si el backend no está disponible, la reserva se guarda igualmente en `localStorage` y no bloquea al usuario.
- El campo `googleCalendarEventId` y `googleCalendarLink` se añaden al objeto de reserva si el evento se crea correctamente.
