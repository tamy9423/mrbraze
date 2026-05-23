/* ============================================================
   booknow.js — Mr. Braz Steampunk Barbershop
   Booking system + Google Calendar + Stripe
============================================================ */

const MONTHS = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December'
];

const SLOTS = [
  '09:00','09:30','10:00','10:30','11:00','11:30',
  '12:00','12:30','13:00','14:00','14:30','15:00',
  '15:30','16:00','16:30','17:00','17:30','18:00',
  '18:30','19:00'
];

const BACKEND_URL = 'http://localhost:3000';

/* ─────────────────────────────────────
   STATE — siempre leer de sessionStorage como fallback
───────────────────────────────────── */

function getSelectedService() {
  try { return JSON.parse(sessionStorage.getItem('ss_service') || 'null'); } catch { return null; }
}
function getSelectedDate() {
  return sessionStorage.getItem('ss_date') || null;
}
function getSelectedTime() {
  return sessionStorage.getItem('ss_time') || null;
}
function setSelectedService(svc) {
  _selectedService = svc;
  sessionStorage.setItem('ss_service', JSON.stringify(svc));
}
function setSelectedDate(d) {
  _selectedDate = d;
  sessionStorage.setItem('ss_date', d || '');
}
function setSelectedTime(t) {
  _selectedTime = t;
  sessionStorage.setItem('ss_time', t || '');
}

let _selectedService = getSelectedService();
let _selectedDate    = getSelectedDate();
let _selectedTime    = getSelectedTime();

let calYear  = new Date().getFullYear();
let calMonth = new Date().getMonth();

/* ─────────────────────────────────────
   DETECTAR VUELTA DE STRIPE
───────────────────────────────────── */

const urlParams = new URLSearchParams(window.location.search);
if (urlParams.get('pago') === 'ok') {
  const booking = JSON.parse(sessionStorage.getItem('pendingBooking') || '{}');
  if (booking.service) {
    const [y, m, d] = booking.date.split('-').map(Number);
    document.getElementById('successMsg').innerHTML =
      `${booking.service} — ${MONTHS[m - 1]} ${d} a las ${booking.time} para ${booking.name}.<br>
       <span style="color:#4caf50; font-size:13px; font-weight:500;">✓ Pagado con tarjeta.</span>`;
    sessionStorage.removeItem('pendingBooking');
    openDrawer();
    goToStep(5);
  }
  window.history.replaceState({}, '', window.location.pathname);
}

if (urlParams.get('pago') === 'cancelado') {
  const booking = JSON.parse(sessionStorage.getItem('pendingBooking') || '{}');
  if (booking.service) {
    openDrawer();
    goToStep(4);
    setTimeout(() => alert('El pago fue cancelado. Elige de nuevo cómo pagar.'), 300);
  }
  window.history.replaceState({}, '', window.location.pathname);
}

/* ─────────────────────────────────────
   SLOT BLOCKING
───────────────────────────────────── */

function isSlotInThePast(dateStr, slotTime) {
  const now = new Date();
  const [y, m, d] = dateStr.split('-').map(Number);
  const [sh, sm]  = slotTime.split(':').map(Number);
  const slotStart = new Date(y, m - 1, d, sh, sm);
  return slotStart <= now;
}

/* ─────────────────────────────────────
   GOOGLE CALENDAR BLOCKING
───────────────────────────────────── */

function isSlotBlockedByCalendar(dateStr, slotTime, duration, busyIntervals) {
  if (!busyIntervals || busyIntervals.length === 0) return false;

  const toMinutes      = (time) => { const [h, m] = time.split(':').map(Number); return h * 60 + m; };
  const getTimeFromISO = (iso)  => iso.substring(11, 16);

  const slotStart = toMinutes(slotTime);
  const slotEnd   = slotStart + Number(duration);

  for (const interval of busyIntervals) {
    const busyStart = toMinutes(getTimeFromISO(interval.start));
    const busyEnd   = toMinutes(getTimeFromISO(interval.end));
    if (slotStart < busyEnd && slotEnd > busyStart) return true;
  }

  return false;
}

/* ─────────────────────────────────────
   FETCH GOOGLE CALENDAR
───────────────────────────────────── */

async function fetchBusyIntervals(dateStr) {
  try {
    const res = await fetch(`${BACKEND_URL}/api/busy-slots?date=${dateStr}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return data.busy || [];
  } catch (err) {
    console.warn('[booknow] Google Calendar error:', err.message);
    return [];
  }
}

/* ─────────────────────────────────────
   DRAWER
───────────────────────────────────── */

function openDrawer() {
  document.getElementById('overlay').classList.add('open');
  document.getElementById('drawer').classList.add('open');
  document.getElementById('fabBtn').classList.add('drawer-open');
}

function closeDrawer() {
  document.getElementById('overlay').classList.remove('open');
  document.getElementById('drawer').classList.remove('open');
  document.getElementById('fabBtn').classList.remove('drawer-open');
}

document.getElementById('fabBtn').addEventListener('click', () => {
  const drawer = document.getElementById('drawer');
  if (drawer.classList.contains('open')) { closeDrawer(); } else { openDrawer(); }
});

document.getElementById('overlay').addEventListener('click', closeDrawer);
document.getElementById('closeBtn').addEventListener('click', closeDrawer);

/* ─────────────────────────────────────
   STEP NAVIGATION
───────────────────────────────────── */

function goToStep(n) {
  for (let i = 1; i <= 5; i++) {
    document.getElementById('step' + i).classList.toggle('active', i === n);
  }
  document.getElementById('stepIndicator').style.display = n === 5 ? 'none' : 'flex';
  ['dot1', 'dot2', 'dot3', 'dot4'].forEach((id, i) => {
    const dot = document.getElementById(id);
    dot.className = 'step-dot';
    if (i + 1 <  n) dot.classList.add('done');
    if (i + 1 === n) dot.classList.add('active');
  });
}

/* ─────────────────────────────────────
   SERVICE SELECTION
   IMPORTANTE: usamos delegación de eventos para que funcione
   aunque Supabase modifique los data-price después de cargar
───────────────────────────────────── */

document.addEventListener('click', (e) => {
  const card = e.target.closest('.service-card[data-service]');
  if (!card) return;

  // Ignorar los botones de pago (payCardBtn, payCashBtn) que también tienen clase service-card
  if (card.id === 'payCardBtn' || card.id === 'payCashBtn') return;

  document.querySelectorAll('.service-card[data-service]').forEach(c => c.classList.remove('selected'));
  card.classList.add('selected');

  setSelectedService({
    name:     card.dataset.service,
    price:    parseFloat(card.dataset.price),
    duration: parseInt(card.dataset.duration)
  });

  document.getElementById('toStep2Btn').disabled = false;
});

document.getElementById('toStep2Btn').addEventListener('click', () => {
  goToStep(2);
  renderCalendar();
});

/* ─────────────────────────────────────
   CALENDAR
───────────────────────────────────── */

function renderCalendar() {
  document.getElementById('calLabel').textContent = `${MONTHS[calMonth]} ${calYear}`;

  const grid = document.getElementById('calGrid');
  grid.innerHTML = '';

  const firstDay    = new Date(calYear, calMonth, 1).getDay();
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const offset      = firstDay === 0 ? 6 : firstDay - 1;

  const todayMidnight = new Date();
  todayMidnight.setHours(0, 0, 0, 0);

  for (let i = 0; i < offset; i++) grid.appendChild(document.createElement('span'));

  for (let d = 1; d <= daysInMonth; d++) {
    const dateObj = new Date(calYear, calMonth, d);
    const dateStr = `${calYear}-${String(calMonth + 1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;

    const btn = document.createElement('button');
    btn.className   = 'cal-day';
    btn.textContent = d;

    if (dateObj.toDateString() === todayMidnight.toDateString()) btn.classList.add('today');
    if (dateObj < todayMidnight) btn.disabled = true;

    btn.addEventListener('click', () => {
      document.querySelectorAll('.cal-day').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      setSelectedDate(dateStr);
      setSelectedTime(null);
      document.getElementById('toStep3Btn').disabled = true;
      renderTimeSlots(dateStr);
    });

    grid.appendChild(btn);
  }
}

document.getElementById('prevMonth').addEventListener('click', () => {
  calMonth--;
  if (calMonth < 0) { calMonth = 11; calYear--; }
  renderCalendar();
});

document.getElementById('nextMonth').addEventListener('click', () => {
  calMonth++;
  if (calMonth > 11) { calMonth = 0; calYear++; }
  renderCalendar();
});

/* ─────────────────────────────────────
   TIME SLOTS
───────────────────────────────────── */

async function renderTimeSlots(dateStr) {
  const svc = getSelectedService();
  const [y, m, d] = dateStr.split('-').map(Number);

  document.getElementById('timeLabel').textContent =
    `Available times for ${MONTHS[m - 1]} ${d}, ${y}`;

  const timeSection = document.getElementById('timeSection');
  const grid        = document.getElementById('timeGrid');

  timeSection.style.display = 'block';
  grid.innerHTML = `
    <div style="grid-column:1/-1; text-align:center; padding:20px 0; color:#888; font-size:13px;">
      Checking availability...
    </div>
  `;

  const busyIntervals = await fetchBusyIntervals(dateStr);

  grid.innerHTML = '';

  SLOTS.forEach(slot => {
    const btn = document.createElement('button');
    btn.className   = 'time-btn';
    btn.textContent = slot;

    const isPast            = isSlotInThePast(dateStr, slot);
    const blockedByCalendar = isSlotBlockedByCalendar(
      dateStr, slot, svc ? svc.duration : 60, busyIntervals
    );

    if (isPast || blockedByCalendar) {
      btn.disabled = true;
      btn.title    = 'Not available';
    } else {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.time-btn').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        setSelectedTime(slot);
        document.getElementById('toStep3Btn').disabled = false;
      });
    }

    grid.appendChild(btn);
  });
}

/* ─────────────────────────────────────
   STEP 3 — SUMMARY
───────────────────────────────────── */

document.getElementById('toStep3Btn').addEventListener('click', () => {
  const svc  = getSelectedService();
  const date = getSelectedDate();
  const time = getSelectedTime();
  const [y, m, d] = date.split('-').map(Number);

  document.getElementById('summaryCard').innerHTML = `
    <div class="summary-row"><span class="label">Service</span><span class="val">${svc.name}</span></div>
    <div class="summary-row"><span class="label">Duration</span><span class="val">${svc.duration} min</span></div>
    <div class="summary-row"><span class="label">Date</span><span class="val">${MONTHS[m - 1]} ${d}, ${y}</span></div>
    <div class="summary-row"><span class="label">Time</span><span class="val">${time}</span></div>
    <div class="summary-row"><span class="label">Price</span><span class="price-val">€${svc.price.toFixed(2)}</span></div>
  `;

  goToStep(3);
});

/* ─────────────────────────────────────
   STEP 3 — CONFIRM
───────────────────────────────────── */

document.getElementById('clientPhone').addEventListener('keypress', (e) => {
  if (!/[\d\s\+\-]/.test(e.key)) e.preventDefault();
});

document.getElementById('confirmBtn').addEventListener('click', () => {
  const name  = document.getElementById('clientName').value.trim();
  const phone = document.getElementById('clientPhone').value.trim();
  const email = document.getElementById('clientEmail').value.trim();

  if (!name || !phone || !email) { alert('Please fill in all fields.'); return; }
  if (!/^\+?[\d\s\-]{7,15}$/.test(phone)) { alert('Please enter a valid phone number.'); return; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { alert('Please enter a valid email address.'); return; }

  window._bookingData = { name, phone, email };

  const svc  = getSelectedService();
  const date = getSelectedDate();
  const time = getSelectedTime();
  const [y, m, d] = date.split('-').map(Number);

  document.getElementById('paymentSummaryCard').innerHTML = `
    <div class="summary-row"><span class="label">Servicio</span><span class="val">${svc.name}</span></div>
    <div class="summary-row"><span class="label">Fecha</span><span class="val">${MONTHS[m - 1]} ${d}, ${y}</span></div>
    <div class="summary-row"><span class="label">Hora</span><span class="val">${time}</span></div>
    <div class="summary-row"><span class="label">Total</span><span class="price-val">€${svc.price.toFixed(2)}</span></div>
  `;

  goToStep(4);
});

/* ─────────────────────────────────────
   STEP 4 — PAGAR CON TARJETA (Stripe)
───────────────────────────────────── */

document.getElementById('payCardBtn').addEventListener('click', async () => {
  const { name, phone, email } = window._bookingData;
  const svc  = getSelectedService();
  const date = getSelectedDate();
  const time = getSelectedTime();

  const booking = {
    id:       Date.now(),
    name, phone, email,
    service:  svc.name,
    price:    svc.price,
    duration: svc.duration,
    date,
    time,
    paymentMethod: 'card',
    createdAt: new Date().toISOString()
  };

  const btn = document.getElementById('payCardBtn');
  btn.disabled = true;
  btn.querySelector('strong').textContent = 'Procesando...';

  try {
    const response = await fetch(`${BACKEND_URL}/api/create-booking`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(booking)
    });
    if (!response.ok) throw new Error('Calendar error');

    sessionStorage.setItem('pendingBooking', JSON.stringify(booking));

    const { data, error } = await supabase.functions.invoke('create-checkout', {
      body: {
        amount:      Math.round(svc.price * 100),
        currency:    'eur',
        description: svc.name,
        userId:      null,
      }
    });
    if (error) throw error;

    window.location.href = data.url;

  } catch (err) {
    console.error('Error pago tarjeta:', err);
    alert('Error al procesar el pago. Inténtalo de nuevo.');
    btn.disabled = false;
    btn.querySelector('strong').textContent = '💳 Pagar con tarjeta';
  }
});

/* ─────────────────────────────────────
   STEP 4 — PAGAR EN EFECTIVO
───────────────────────────────────── */

document.getElementById('payCashBtn').addEventListener('click', async () => {
  const { name, phone, email } = window._bookingData;
  const svc  = getSelectedService();
  const date = getSelectedDate();
  const time = getSelectedTime();

  const booking = {
    id:       Date.now(),
    name, phone, email,
    service:  svc.name,
    price:    svc.price,
    duration: svc.duration,
    date,
    time,
    paymentMethod: 'cash',
    createdAt: new Date().toISOString()
  };

  const btn = document.getElementById('payCashBtn');
  btn.disabled = true;
  btn.querySelector('strong').textContent = 'Guardando reserva...';

  try {
    const response = await fetch(`${BACKEND_URL}/api/create-booking`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(booking)
    });
    if (!response.ok) throw new Error('Calendar error');
  } catch (err) {
    console.error('Error reserva efectivo:', err);
    alert('Error al guardar la reserva. Inténtalo de nuevo.');
    btn.disabled = false;
    btn.querySelector('strong').textContent = '💵 Pagar en efectivo';
    return;
  }

  const [y, m, d] = date.split('-').map(Number);
  document.getElementById('successMsg').innerHTML =
    `${svc.name} — ${MONTHS[m - 1]} ${d} a las ${time} para ${name}.<br>
     <span style="color:#888; font-size:13px;">Pago en efectivo en el barbershop.</span>`;

  goToStep(5);
});

/* ─────────────────────────────────────
   RESET
───────────────────────────────────── */

function startNewBooking() {
  _selectedService = null;
  _selectedDate    = null;
  _selectedTime    = null;
  sessionStorage.removeItem('ss_service');
  sessionStorage.removeItem('ss_date');
  sessionStorage.removeItem('ss_time');
  window._bookingData = null;

  document.querySelectorAll('.service-card[data-service]').forEach(c => c.classList.remove('selected'));

  document.getElementById('toStep2Btn').disabled = true;
  document.getElementById('toStep3Btn').disabled = true;
  document.getElementById('clientName').value    = '';
  document.getElementById('clientPhone').value   = '';
  document.getElementById('clientEmail').value   = '';
  document.getElementById('timeSection').style.display = 'none';

  const payCard = document.getElementById('payCardBtn');
  const payCash = document.getElementById('payCashBtn');
  payCard.disabled = false;
  payCard.querySelector('strong').textContent = '💳 Pagar con tarjeta';
  payCash.disabled = false;
  payCash.querySelector('strong').textContent = '💵 Pagar en efectivo';

  calYear  = new Date().getFullYear();
  calMonth = new Date().getMonth();

  goToStep(1);
}