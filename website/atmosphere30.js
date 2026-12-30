/* BioAre Atmosphere Gallery Loader (v30.17)
   Supports Google Drive full share URLs, Drive File IDs, and direct HTTPS image URLs
   managed from Manager -> เว็บไซต์ BioAre -> ภาพบรรยากาศการสอน (bioare_site.content.activityPhotos). */
(() => {
  'use strict';

  function extractDriveId(raw) {
    const s = String(raw || '').trim();
    if (!s) return '';
    const m1 = s.match(/\/file\/d\/([a-zA-Z0-9_-]{10,})/);
    if (m1) return m1[1];
    const m2 = s.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
    if (m2 && /drive\.google|docs\.google|googleusercontent/i.test(s)) return m2[1];
    const m3 = s.match(/lh3\.googleusercontent\.com\/d\/([a-zA-Z0-9_-]{10,})/);
    if (m3) return m3[1];
    if (/^[a-zA-Z0-9_-]{18,}$/.test(s) && !s.includes('.')) return s;
    return '';
  }

  function resolvePhotoUrl(raw) {
    const s = String(raw || '').trim();
    if (!s) return { src: '', fallback: '' };
    const id = extractDriveId(s);
    if (id) {
      return {
        src: 'https://lh3.googleusercontent.com/d/' + id,
        fallback: 'https://drive.google.com/thumbnail?id=' + id + '&sz=w1600'
      };
    }
    if (/^https:\/\//i.test(s) || /^website\//i.test(s) || /^\.?\/website\//i.test(s)) {
      return { src: s, fallback: '' };
    }
    return { src: '', fallback: '' };
  }

  function normalizeList(list) {
    if (!Array.isArray(list)) return [];
    const out = [];
    for (const item of list) {
      if (typeof item === 'string') {
        const u = resolvePhotoUrl(item);
        if (u.src) out.push({ src: u.src, fallback: u.fallback, caption: '' });
      } else if (item && typeof item === 'object' && item.active !== false) {
        const u = resolvePhotoUrl(item.url || item.image || item.id || '');
        if (u.src) out.push({ src: u.src, fallback: u.fallback, caption: String(item.caption || item.alt || '').trim() });
      }
    }
    return out;
  }

  function mountGallery(items, includeDefaultCover) {
    const gallery = document.getElementById('gallery');
    const expandBtn = document.getElementById('expandPhoto');
    const photo = expandBtn ? expandBtn.querySelector('img') : null;
    const pager = document.getElementById('photoPager');
    if (!gallery || !expandBtn || !photo || !pager) return;

    const list = [];
    if (includeDefaultCover !== false) {
      list.push({
        src: 'website/assets/teacher-ar.jpg',
        fallback: '',
        caption: 'ครูพี่อาร์กับนักเรียน BioAre'
      });
    }
    for (const it of items) {
      if (!list.some((x) => x.src === it.src)) list.push(it);
    }
    if (!list.length) return;

    const twoDigits = (n) => String(n).padStart(2, '0');
    let idx = 0;

    // Ensure caption overlay exists cleanly inside photo-book without breaking existing layout
    let capEl = document.getElementById('bioAtmosCap30');
    if (!capEl) {
      capEl = document.createElement('div');
      capEl.id = 'bioAtmosCap30';
      capEl.style.cssText = 'margin:22px 0 4px;font-size:13.5px;font-weight:500;color:#5d5478;text-align:center;line-height:1.45;min-height:1.2em';
      pager.after(capEl);
    }

    function applySrc(imgEl, entry) {
      imgEl.referrerPolicy = 'no-referrer';
      imgEl.onerror = () => {
        if (entry.fallback && imgEl.dataset.fbUsed !== '1') {
          imgEl.dataset.fbUsed = '1';
          imgEl.src = entry.fallback;
        }
      };
      imgEl.dataset.fbUsed = '';
      imgEl.src = entry.src;
    }

    function choose(i) {
      idx = (i + list.length) % list.length;
      const cur = list[idx];
      applySrc(photo, cur);
      photo.alt = cur.caption || ('บรรยากาศการสอน ภาพที่ ' + (idx + 1));
      const span = pager.querySelector('span');
      if (span) span.textContent = twoDigits(idx + 1) + ' / ' + twoDigits(list.length);
      gallery.hidden = pager.hidden = list.length < 2;
      capEl.textContent = cur.caption || '';
      capEl.hidden = !cur.caption;
      gallery.querySelectorAll('button').forEach((b, j) => b.setAttribute('aria-pressed', String(j === idx)));
    }

    gallery.replaceChildren();
    list.forEach((entry, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', entry.caption || ('เลือกภาพที่ ' + (i + 1)));
      const thumb = new Image();
      thumb.alt = '';
      thumb.loading = 'lazy';
      applySrc(thumb, entry);
      b.append(thumb);
      b.onclick = () => choose(i);
      gallery.append(b);
    });

    const prevBtn = pager.querySelector('button:first-child');
    const nextBtn = pager.querySelector('button:last-child');
    if (prevBtn) prevBtn.onclick = () => choose(idx - 1);
    if (nextBtn) nextBtn.onclick = () => choose(idx + 1);
    expandBtn.onclick = () => {
      const dlg = document.querySelector('dialog');
      if (!dlg) return;
      const cur = list[idx];
      const title = cur.caption || 'บรรยากาศการสอน';
      if (typeof window.modal === 'function') {
        window.modal('BioAre', title, '<img class="activity-photo" referrerpolicy="no-referrer" alt="กิจกรรมการสอน">');
        const big = dlg.querySelector('.activity-photo');
        if (big) applySrc(big, cur);
      } else {
        const big = document.createElement('img');
        big.className = 'activity-photo';
        big.alt = title;
        applySrc(big, cur);
        window.open(cur.src, '_blank', 'noopener');
      }
    };

    choose(0);
  }

  function applyFromContent(content) {
    if (!content || !Array.isArray(content.activityPhotos)) return;
    const normalized = normalizeList(content.activityPhotos);
    if (!normalized.length && content.keepDefaultCover === false) return;
    mountGallery(normalized, content.keepDefaultCover !== false);
  }

  // Listen for live studio preview drafts from Manager
  window.addEventListener('message', (e) => {
    if (e.origin === location.origin && e.data?.type === 'bioare-draft' && e.data.content) {
      applyFromContent(e.data.content);
    }
  });

  async function boot() {
    if (new URLSearchParams(location.search).get('studioPreview') === '1') return;
    const cfg = window.AREWARIN_CONFIG;
    if (!cfg?.SUPABASE_URL) return;
    try {
      const res = await fetch(cfg.SUPABASE_URL + '/rest/v1/bioare_site?select=content&id=eq.1', {
        cache: 'no-store',
        headers: { apikey: cfg.SUPABASE_ANON_KEY },
        signal: AbortSignal.timeout(6000)
      });
      if (!res.ok) return;
      const rows = await res.json();
      if (rows?.[0]?.content) applyFromContent(rows[0].content);
    } catch (_) {}
  }

  window.BioAtmosphere30 = { extractDriveId, resolvePhotoUrl, applyFromContent };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 120), { once: true });
  } else {
    setTimeout(boot, 120);
  }
})();
