/* ═══════════════════════════════════════════════════════════════
   MR. BRAZ STEAMPUNK BARBERSHOP — calendar.js
   Instrucciones para integrar Google Calendar
═══════════════════════════════════════════════════════════════

   TIENES DOS OPCIONES PARA INTEGRAR GOOGLE CALENDAR:

   ══════════════════════════════════════════════
   OPCIÓN 1 — EMBED SIMPLE (recomendada para empezar)
   Tiempo: ~5 minutos · Sin programación extra
   ══════════════════════════════════════════════

   1. Ve a https://calendar.google.com en tu PC
   2. Haz clic en ⚙ (ajustes) → Configuración
   3. En el panel izquierdo, haz clic en tu calendario
   4. Baja hasta "Integrar calendario"
   5. Copia el CÓDIGO IFRAME que aparece ahí
   6. Abre index.html y busca el comentario:
        <!-- ▼▼▼ SUSTITUYE ESTE BLOQUE... ▼▼▼ -->
   7. Sustituye el <div class="calendar-placeholder"> por tu iframe

   El iframe tendrá este aspecto:
   ─────────────────────────────────────────────
   <iframe
     src="https://calendar.google.com/calendar/embed?src=TU_ID%40group.calendar.google.com&ctz=Europe%2FMadrid"
     style="border: 0"
     width="100%"
     height="500"
     frameborder="0"
     scrolling="no">
   </iframe>
   ─────────────────────────────────────────────

   ✅ CONSEJO: Para que el calendario encaje con la estética
   steampunk, añade estos parámetros a la URL del src:
     &bgcolor=%231a0f0a   ← fondo oscuro
     &color=%23b87333     ← color cobre
     &showTitle=0         ← ocultar título
     &showNav=1           ← mostrar navegación
     &showDate=1
     &showPrint=0
     &showTabs=0
     &showCalendars=0
     &mode=WEEK           ← vista semanal


   ══════════════════════════════════════════════
   OPCIÓN 2 — GOOGLE CALENDAR API (reservas automáticas)
   Tiempo: ~1 hora · Requiere Google Cloud
   ══════════════════════════════════════════════

   Con esta opción los clientes pueden reservar directamente
   desde la web y el evento se crea en tu Google Calendar.

   PASO 1: Crear proyecto en Google Cloud
   ──────────────────────────────────────
   1. Ve a https://console.cloud.google.com
   2. Crea un proyecto nuevo (ej: "mrbraz-web")
   3. Activa la "Google Calendar API" en APIs y servicios
   4. Crea credenciales → Clave de API
   5. Copia la API Key

   PASO 2: Hacer el calendario público
   ─────────────────────────────────────
   1. En Google Calendar, clic en los tres puntos de tu calendario
   2. Configuración y uso compartido
   3. En "Permisos de acceso" → activa "Poner a disposición del público"

   PASO 3: Añadir tu configuración aquí abajo
   ──────────────────────────────────────────
   Rellena las variables de configuración:

═══════════════════════════════════════════════════════════════ */

/* ── CONFIGURACIÓN (rellena estos valores) ── */
const CALENDAR_CONFIG = {
  API_KEY:     'TU_API_KEY_AQUI',          // De Google Cloud Console
  CALENDAR_ID: 'TU_EMAIL@gmail.com',        // O el ID del calendario
  TIME_ZONE:   'Europe/Madrid',
  SLOT_DURATION: 60,                        // Duración de cada cita en minutos
};

/* ══════════════════════════════════════════════════════
   FUNCIÓN: Cargar huecos disponibles via Google Calendar API
   (Solo activa esto si usas la Opción 2)
══════════════════════════════════════════════════════ */

/*
async function loadAvailableSlots(date) {
  const startOfDay = new Date(date);
  startOfDay.setHours(10, 0, 0, 0);   // Apertura: 10:00

  const endOfDay = new Date(date);
  endOfDay.setHours(20, 0, 0, 0);     // Cierre: 20:00

  const url = new URL('https://www.googleapis.com/calendar/v3/freebusy');
  
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      timeMin: startOfDay.toISOString(),
      timeMax: endOfDay.toISOString(),
      timeZone: CALENDAR_CONFIG.TIME_ZONE,
      items: [{ id: CALENDAR_CONFIG.CALENDAR_ID }],
      key: CALENDAR_CONFIG.API_KEY
    })
  });

  const data = await response.json();
  const busySlots = data.calendars[CALENDAR_CONFIG.CALENDAR_ID].busy;

  // Generar todos los huecos del día
  const allSlots = [];
  let current = new Date(startOfDay);
  while (current < endOfDay) {
    allSlots.push(new Date(current));
    current.setMinutes(current.getMinutes() + CALENDAR_CONFIG.SLOT_DURATION);
  }

  // Filtrar los huecos ocupados
  const available = allSlots.filter(slot => {
    const slotEnd = new Date(slot.getTime() + CALENDAR_CONFIG.SLOT_DURATION * 60000);
    return !busySlots.some(busy => {
      const busyStart = new Date(busy.start);
      const busyEnd   = new Date(busy.end);
      return slot < busyEnd && slotEnd > busyStart;
    });
  });

  return available;
}
*/

/*
  FUNCIÓN: Crear un evento (reserva) en Google Calendar
  ──────────────────────────────────────────────────────
  Para crear eventos necesitarás OAuth2 (no solo API Key).
  La forma más sencilla sin servidor propio es usar
  el enlace directo de Google Calendar:

  const bookingUrl = (slot, service, name) => {
    const start = slot.toISOString().replace(/-|:|\.\d+/g, '');
    const end   = new Date(slot.getTime() + 3600000)
                    .toISOString().replace(/-|:|\.\d+/g, '');
    return `https://calendar.google.com/calendar/r/eventedit?` +
      `text=${encodeURIComponent('Cita Mr. Braz - ' + service)}&` +
      `dates=${start}/${end}&` +
      `details=${encodeURIComponent('Cliente: ' + name)}&` +
      `location=${encodeURIComponent('Carrer de les Basses de Sant Pere, 9, Barcelona')}`;
  };

  Al hacer clic en este enlace, se abre Google Calendar
  con los datos pre-rellenados y el cliente confirma.
  Tú recibes la notificación en tu calendario.
*/
