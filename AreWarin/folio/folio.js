/* Folio & A4 CV Print Studio V16 */
(() => {
  'use strict';
  const header = document.getElementById('folioHeader');
  const progress = document.getElementById('progress');
  const toggle = document.getElementById('languageToggle');
  const yearEl = document.getElementById('year');
  const params = new URLSearchParams(location.search);

  function getStored() { try { return localStorage.getItem('portfolio_lang'); } catch { return null; } }
  function saveStored(v) { try { localStorage.setItem('portfolio_lang', v); } catch {} }

  let lang = (params.get('lang') || getStored()) === 'en' ? 'en' : 'th';

  function applyLanguage() {
    document.documentElement.lang = lang;
    document.title = lang === 'th' ? 'Folio & CV — สุธาวริน ศิริภัทราณิชา' : 'Folio & CV — Suthawarin Siriphattharanicha';
    document.querySelectorAll('[data-th][data-en]').forEach(n => {
      n.textContent = n.dataset[lang];
    });
    if (toggle) {
      toggle.textContent = lang === 'th' ? 'EN' : 'TH';
      toggle.setAttribute('aria-label', lang === 'th' ? 'Switch to English' : 'เปลี่ยนภาษาเป็นไทย');
    }
    saveStored(lang);
    document.dispatchEvent(new CustomEvent('portfolio:language', { detail: { lang } }));
  }

  toggle?.addEventListener('click', () => {
    lang = lang === 'th' ? 'en' : 'th';
    applyLanguage();
  });
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
  applyLanguage();

  // Reading progress bar
  function updateScroll() {
    const y = window.scrollY || 0;
    header?.classList.toggle('scrolled', y > 40);
    const h = document.documentElement.scrollHeight - window.innerHeight;
    if (progress) progress.style.transform = `scaleX(${h > 0 ? Math.max(0, Math.min(1, y / h)) : 0})`;
  }
  addEventListener('scroll', () => requestAnimationFrame(updateScroll), { passive: true });
  addEventListener('resize', updateScroll, { passive: true });
  updateScroll();

  // CV Studio Controls: Web Profile vs A4 Paper Preview + Full Academic CV vs Concise Resume
  const btnWeb = document.getElementById('cvViewWeb');
  const btnA4 = document.getElementById('cvViewA4');
  const btnFull = document.getElementById('cvModeFull');
  const btnConcise = document.getElementById('cvModeConcise');
  const btnPrint = document.getElementById('printCv');

  function setA4Preview(enabled) {
    document.body.classList.toggle('cv-a4-preview', enabled);
    btnWeb?.classList.toggle('is-active', !enabled);
    btnWeb?.setAttribute('aria-pressed', String(!enabled));
    btnA4?.classList.toggle('is-active', enabled);
    btnA4?.setAttribute('aria-pressed', String(enabled));
  }

  function setConciseMode(concise) {
    document.body.classList.toggle('cv-mode-concise', concise);
    btnFull?.classList.toggle('is-active', !concise);
    btnFull?.setAttribute('aria-pressed', String(!concise));
    btnConcise?.classList.toggle('is-active', concise);
    btnConcise?.setAttribute('aria-pressed', String(concise));
  }

  btnWeb?.addEventListener('click', () => setA4Preview(false));
  btnA4?.addEventListener('click', () => setA4Preview(true));
  btnFull?.addEventListener('click', () => setConciseMode(false));
  btnConcise?.addEventListener('click', () => setConciseMode(true));
  btnPrint?.addEventListener('click', () => window.print());

  // Institution Logo Slots (reveal automatically when verified logo uploaded via Manager)
  document.querySelectorAll('.edu-logo').forEach(slot => {
    const img = slot.querySelector('.edu-logo-image');
    if (!img) return;
    const refresh = () => slot.classList.toggle(
      'has-logo',
      Boolean(img.naturalWidth) && !String(img.currentSrc || img.src).includes('education-logo-placeholder.svg')
    );
    img.addEventListener('load', refresh);
    img.addEventListener('error', () => slot.classList.remove('has-logo'));
    refresh();
  });

  // Support deep links: ?preview=a4, ?mode=concise, ?print=1
  if (params.get('preview') === 'a4') setA4Preview(true);
  if (params.get('mode') === 'concise') setConciseMode(true);
  if (params.get('print') === '1') {
    setA4Preview(true);
    window.addEventListener('load', () => setTimeout(() => window.print(), 350));
  }
})();
