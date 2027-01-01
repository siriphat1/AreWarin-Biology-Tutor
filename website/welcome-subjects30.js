/* ============================================================================
   BioAre Multi-Subject Welcome Hero Enhancer (v30.92)
   - Auto-syncs live subjects & tutors from Supabase `bioare_team_directory30`
   - Makes every subject pill on #welcome jump directly to #courses filtered
     by that subject (or #tutors if no live course is published yet for it)
   ============================================================================ */
(() => {
  'use strict';

  const SUBJECT_META = {
    'ชีววิทยา': { icon: '🧬', tone: 'bio' },
    'เคมี': { icon: '⚗️', tone: 'chem' },
    'ฟิสิกส์': { icon: '⚡', tone: 'phys' },
    'คณิตศาสตร์': { icon: '📐', tone: 'math' },
    'วิทยาศาสตร์': { icon: '🔬', tone: 'sci' },
    'ดาราศาสตร์': { icon: '🔭', tone: 'astro' },
    'ชีวเคมีทางการแพทย์': { icon: '🩺', tone: 'med' },
    'ชีวเคมีทางการเเพทย์': { icon: '🩺', tone: 'med' },
    'ชีววิทยา (ปฏิบัติการ)': { icon: '🧫', tone: 'sci' },
    'ภาษาอังกฤษ': { icon: '🌍', tone: 'eng' }
  };

  const DEFAULT_SUBJECTS = [
    'ชีววิทยา',
    'เคมี',
    'ฟิสิกส์',
    'คณิตศาสตร์',
    'วิทยาศาสตร์',
    'ดาราศาสตร์',
    'ชีวเคมีทางการแพทย์'
  ];

  const metaOf = (s) => {
    const clean = String(s || '').trim();
    if (SUBJECT_META[clean]) return SUBJECT_META[clean];
    if (/ชีวเคมี|แพทย์/.test(clean)) return { icon: '🩺', tone: 'med' };
    if (/ชีว/.test(clean)) return { icon: '🧬', tone: 'bio' };
    if (/เคมี/.test(clean)) return { icon: '⚗️', tone: 'chem' };
    if (/ฟิสิกส์/.test(clean)) return { icon: '⚡', tone: 'phys' };
    if (/คณิต/.test(clean)) return { icon: '📐', tone: 'math' };
    if (/ดารา/.test(clean)) return { icon: '🔭', tone: 'astro' };
    if (/วิทย์/.test(clean)) return { icon: '🔬', tone: 'sci' };
    if (/อังกฤษ|eng/i.test(clean)) return { icon: '🌍', tone: 'eng' };
    return { icon: '✦', tone: 'bio' };
  };

  const esc = (v) =>
    String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function jumpToSubject(subj) {
    // Exit welcome screen if dream.js hides #home behind #welcome
    const skip = document.querySelector('#welcome .skip, #welcome a[href="#home"]');
    if (document.body && !document.body.classList.contains('home') && skip) {
      skip.click();
    }
    setTimeout(() => {
      // Try clicking the matching subject chip inside #subjects28
      const norm = subj.replace(/เเ/g, 'แ').trim();
      const btns = Array.from(document.querySelectorAll('#subjects28 button, #subjects28 [role="tab"]'));
      const matched = btns.find((b) => {
        const t = (b.textContent || '').replace(/เเ/g, 'แ').trim();
        return t === norm || t.includes(norm) || norm.includes(t);
      });
      if (matched) {
        matched.click();
        document.getElementById('courses')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        // Fallback: jump to tutors showcase so student immediately sees the tutor for that subject
        document.getElementById('tutors')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 180);
  }

  function renderPills(host, subjects) {
    if (!host) return;
    const seen = new Set();
    const list = [];
    for (const raw of subjects) {
      const s = String(raw || '').replace(/เเ/g, 'แ').trim();
      if (!s || /ปฏิบัติการ/.test(s) || seen.has(s)) continue;
      seen.add(s);
      list.push(s);
    }
    host.innerHTML = list
      .map((s) => {
        const m = metaOf(s);
        return `<button type="button" class="wl30-subj is-${m.tone}" data-wl-subj="${esc(s)}"><span>${m.icon}</span><b>${esc(s)}</b></button>`;
      })
      .join('');
    host.querySelectorAll('[data-wl-subj]').forEach((btn) => {
      btn.addEventListener('click', () => jumpToSubject(btn.dataset.wlSubj));
    });
  }

  async function syncFromSupabase(host) {
    const client = window.AreWarinAPI?.sb;
    if (!client) return;
    try {
      const { data } = await client.rpc('bioare_team_directory30');
      if (!Array.isArray(data) || !data.length) return;
      const ordered = [...DEFAULT_SUBJECTS];
      for (const row of data) {
        for (const s of row.subjects || []) {
          const clean = String(s || '').replace(/เเ/g, 'แ').trim();
          if (clean && !/ปฏิบัติการ/.test(clean) && !ordered.includes(clean)) ordered.push(clean);
        }
      }
      renderPills(host, ordered);
      const cntEl = document.getElementById('wl30TutorSummary');
      if (cntEl) {
        cntEl.textContent = `${data.length} ติวเตอร์เฉพาะทาง · ${ordered.length} รายวิชาหลัก`;
      }
    } catch {}
  }

  function init() {
    const host = document.getElementById('wl30Subjects');
    if (!host) return;
    renderPills(host, DEFAULT_SUBJECTS);
    // Sync live subjects once Supabase bridge initializes
    let tries = 0;
    const t = setInterval(() => {
      tries++;
      if (window.AreWarinAPI?.sb) {
        clearInterval(t);
        syncFromSupabase(host);
      } else if (tries > 25) {
        clearInterval(t);
      }
    }, 250);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
