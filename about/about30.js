/* BioAre About Subweb Interactions (v30.18) */
(() => {
  'use strict';

  const burger = document.getElementById('abBurger');
  const links = document.getElementById('abNavLinks');
  if (burger && links) {
    burger.onclick = () => {
      const open = links.classList.toggle('is-open');
      burger.setAttribute('aria-expanded', String(open));
    };
    links.querySelectorAll('a').forEach((a) => {
      a.addEventListener('click', () => {
        links.classList.remove('is-open');
        burger.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // Scroll-reveal for timeline & cards
  const reveals = [...document.querySelectorAll('.ab-reveal')];
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: '0px 0px -40px 0px', threshold: 0.06 });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-in'));
  }

  // Highlight active timeline year pill on scroll / click
  const pills = [...document.querySelectorAll('.ab-year-pill')];
  const items = [...document.querySelectorAll('.ab-tl-item[id]')];
  if (pills.length && items.length && 'IntersectionObserver' in window) {
    const setActive = (id) => {
      pills.forEach((p) => p.classList.toggle('is-active', p.getAttribute('href') === '#' + id));
    };
    pills.forEach((p) => {
      p.addEventListener('click', () => {
        const id = (p.getAttribute('href') || '').replace(/^#/, '');
        if (id) setActive(id);
      });
    });
    const yio = new IntersectionObserver((entries) => {
      const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (vis[0]?.target?.id) setActive(vis[0].target.id);
    }, { rootMargin: '-18% 0px -55% 0px', threshold: 0.05 });
    items.forEach((it) => yio.observe(it));
  }

  // Keep footer copyright year fresh
  const yr = document.getElementById('abCopyYear');
  if (yr) yr.textContent = String(new Date().getFullYear());
})();
