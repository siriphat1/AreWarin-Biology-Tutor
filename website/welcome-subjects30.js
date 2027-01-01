/* ============================================================================
   BioAre Subject Welcome Banner Actions (v30.96)
   - Leaves Slide 01 (original Biology banner) 100% untouched
   - Wires [data-wl-jump="วิชา"] on additional subject banners to enter #home
     and select that subject filter automatically
   ============================================================================ */
(() => {
  'use strict';

  function normThai(s) {
    return String(s || '').replace(/เเ/g, 'แ').trim();
  }

  function jumpToSubject(subj) {
    const target = normThai(subj);
    if (!target) return;

    const trySelect = (attempt = 0) => {
      const btns = Array.from(document.querySelectorAll('#subjects28 [data-subj30], #subjects28 button'));
      const matched = btns.find((b) => {
        const t = normThai(b.dataset?.subj30 || b.textContent);
        return t && (t === target || t.includes(target) || target.includes(t));
      });
      if (matched) {
        matched.click();
        document.getElementById('courses')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      if (attempt < 12) {
        setTimeout(() => trySelect(attempt + 1), 160);
      } else {
        document.getElementById('courses')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    };

    setTimeout(() => trySelect(0), 220);
  }

  function init() {
    document.querySelectorAll('#welcome [data-wl-jump]').forEach((a) => {
      a.addEventListener('click', () => {
        jumpToSubject(a.getAttribute('data-wl-jump'));
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
