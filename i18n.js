/**
 * i18n.js — Mr. Braz Steampunk Barbershop
 * Incluye este archivo en TODAS las páginas del proyecto.
 * Uso: I18N.switch('en') / I18N.switch('es')
 */
const I18N = {
  translations: null,
  current: localStorage.getItem('lang') || 'es',

  async load() {
    const candidates = ['/translations.json', './translations.json', '../translations.json'];
    for (const path of candidates) {
      try {
        const res = await fetch(path);
        if (!res.ok) continue;
        this.translations = await res.json();
        break;
      } catch (e) { continue; }
    }
    if (!this.translations) {
      console.warn('i18n: no se pudo cargar translations.json');
      return;
    }
    this.apply(this.current);
  },

  apply(lang) {
    if (!this.translations || !this.translations[lang]) return;
    this.current = lang;
    localStorage.setItem('lang', lang);
    const t = this.translations[lang];

    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.dataset.i18n;
      if (t[key] !== undefined) el.textContent = t[key];
    });

    document.querySelectorAll('[data-i18n-html]').forEach(el => {
      const key = el.dataset.i18nHtml;
      if (t[key] !== undefined) el.innerHTML = t[key];
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
      const key = el.dataset.i18nPlaceholder;
      if (t[key] !== undefined) el.placeholder = t[key];
    });

    document.documentElement.lang = lang;
    this._syncButtons();
  },

  switch(lang) { this.apply(lang); },

  _syncButtons() {
    document.querySelectorAll('[data-lang-btn]').forEach(btn => {
      btn.style.opacity = btn.dataset.langBtn === this.current ? '1' : '0.4';
    });
  }
};

document.addEventListener('DOMContentLoaded', () => I18N.load());