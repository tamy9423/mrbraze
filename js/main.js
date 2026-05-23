/* ═══════════════════════════════════════════════════
   MR. BRAZ STEAMPUNK BARBERSHOP — main.js
   Funciones generales de la web
═══════════════════════════════════════════════════ */

/* ── Menú móvil ── */
function toggleMenu() {
  const nav = document.getElementById('nav-links');
  nav.classList.toggle('open');
}

function closeMenu() {
  const nav = document.getElementById('nav-links');
  nav.classList.remove('open');
}

/* ── Navbar: cambiar opacidad al hacer scroll ── */
window.addEventListener('scroll', () => {
  const navbar = document.getElementById('navbar');
  if (window.scrollY > 50) {
    navbar.style.borderBottomColor = '#b87333';
  } else {
    navbar.style.borderBottomColor = '#b87333';
  }
});

/* ── Animación de entrada al hacer scroll ── */
const observerOptions = {
  threshold: 0.12,
  rootMargin: '0px 0px -40px 0px'
};

const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  });
}, observerOptions);

document.addEventListener('DOMContentLoaded', () => {
  const animatedEls = document.querySelectorAll(
    '.service-card, .price-card, .contact-item, .booking-info, .calendar-wrapper'
  );

  animatedEls.forEach((el, i) => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(20px)';
    el.style.transition = `opacity 0.5s ease ${i * 0.07}s, transform 0.5s ease ${i * 0.07}s`;
    observer.observe(el);
  });
});

/* Clase .visible que activa la animación */
document.addEventListener('DOMContentLoaded', () => {
  const style = document.createElement('style');
  style.textContent = `.visible { opacity: 1 !important; transform: translateY(0) !important; }`;
  document.head.appendChild(style);
});
