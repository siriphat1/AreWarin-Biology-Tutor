/* ==========================================================================
   BioAre Video Course Validity — Inline in "คอร์สของฉัน" (#mine) (v30.31)
   - Live courses have NO expiry (kept as normal hours).
   - Video courses show Course Cover + Circular Tutor Face + Remaining Days
     & Expiry Bar directly inside their existing #mine course card (zero
     duplicate boxes!). If a video course isn't listed in #mine yet, appends
     a matching card seamlessly inside #mine.
   ========================================================================== */
(() => {
  'use strict';

  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();
  const fmtThai = (iso) => {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit', timeZone: 'Asia/Bangkok' });
    } catch { return ''; }
  };

  const slugOf = (name = '') => {
    const s = String(name || '');
    if (/พี่ต่อ|กิตติศักดิ์/.test(s)) return 'tor';
    if (/พี่เอมมี่|พี่เอ็มมี่|กีรติยาพร/.test(s)) return 'emmy';
    if (/พี่ต้อง|ปราการ/.test(s)) return 'tong';
    if (/พี่อาร์|อาวริน|สุธาวริน/.test(s)) return 'ar';
    return '';
  };

  const resolveDriveOrUrl = (raw) => {
    const s = String(raw || '').trim();
    if (!s) return '';
    if (s.startsWith('/website/')) return '..' + s;
    if (s.startsWith('website/')) return '../' + s;
    const m = s.match(/\/file\/d\/([a-zA-Z0-9_-]{10,})/) || s.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
    if (m && /drive\.google/i.test(s)) return 'https://lh3.googleusercontent.com/d/' + m[1];
    if (/^https?:\/\//i.test(s)) return s;
    return '';
  };

  const resolveMedia = (c) => {
    const sl = slugOf(c.teacher);
    const fbCover = sl && sl !== 'ar' ? `../website/subjects/${sl}.webp` : '../website/assets/course.webp';
    const fbAvatar = sl === 'ar' ? '../website/assets/ar-profile.webp' : sl ? `../website/portraits/${sl}.webp` : '../website/assets/mito.svg';
    const coverSrc = resolveDriveOrUrl(c.cover) || fbCover;
    const avSrc = resolveDriveOrUrl(c.teacherImage) || fbAvatar;
    return { coverSrc, fbCover, avSrc, fbAvatar, isFallbackCover: coverSrc === fbCover };
  };

  function injectStyle() {
    if (document.getElementById('cv30Style')) return;
    const s = document.createElement('style');
    s.id = 'cv30Style';
    s.textContent = `
      /* Inline Video Course Validity Meter inside #mine article.my-class */
      .cv30-inline{
        margin:10px 0 10px;
        padding:11px 13px;
        border-radius:16px;
        background:linear-gradient(135deg,#f8f5ff 0%,#f0fdf9 100%);
        border:1px solid #e3daf8;
        font-family:'Anuphan','IBM Plex Sans Thai',sans-serif;
        display:grid;
        gap:6px;
      }
      .cv30-inline.is-warn{background:linear-gradient(135deg,#fffbeb 0%,#fff7ed 100%);border-color:#fde68a}
      .cv30-inline.is-exp{background:linear-gradient(135deg,#fff1f2 0%,#fff5f5 100%);border-color:#fecdd3}
      .cv30-row{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
      .cv30-lbl{font-size:12.5px;font-weight:700;color:#3d3168;display:inline-flex;align-items:center;gap:5px}
      .cv30-pill{display:inline-flex;align-items:center;gap:4px;padding:3px 10px;border-radius:999px;font-size:12px;font-weight:800;background:#ecfdf5;color:#047857;border:1px solid #a7f3d0;white-space:nowrap}
      .cv30-pill.is-warn{background:#fffbeb;color:#b45309;border-color:#fde68a}
      .cv30-pill.is-exp{background:#fff1f2;color:#be123c;border-color:#fecdd3}
      .cv30-bar{width:100%;height:7px;border-radius:999px;background:#e6dff7;overflow:hidden}
      .cv30-bar i{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg,#10b981,#6c4ce0);transition:width .35s ease}
      .cv30-inline.is-warn .cv30-bar i{background:linear-gradient(90deg,#f59e0b,#ea580c)}
      .cv30-inline.is-exp .cv30-bar i{background:#e11d48}
      .cv30-dates{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;font-size:11.5px;color:#6c638e}
      /* Upgraded Cover Image inside existing #mine video course card */
      #mine article.my-class.is-cv30-video .course-top>img.cover{
        width:72px!important;
        height:58px!important;
        border-radius:15px!important;
        object-fit:cover!important;
        border:1px solid #e2daf7;
        background:#f3efff;
        flex:none;
      }
      #mine article.my-class.is-cv30-video .course-top>img.cover.is-art{
        object-fit:contain!important;
        padding:3px;
      }
      /* Standalone matching video card appended into #mine when not in live enrollments */
      .cv30-card{
        padding:15px;
        border-radius:26px;
        background:#ffffff;
        border:1px solid #e5dffc;
        box-shadow:0 8px 24px -18px rgba(48,34,110,.22);
        font-family:'Anuphan','IBM Plex Sans Thai',sans-serif;
        display:grid;
        gap:10px;
      }
      .cv30-card-top{display:flex;align-items:center;gap:12px}
      .cv30-card-cover{width:76px;height:60px;border-radius:16px;overflow:hidden;border:1px solid #e4dcf8;background:linear-gradient(135deg,#f3efff,#e8f7f2);flex:none}
      .cv30-card-cover img{width:100%;height:100%;object-fit:cover;display:block}
      .cv30-card-cover img.is-art{object-fit:contain;padding:4px}
      .cv30-card-info{min-width:0;flex:1;display:grid;gap:4px}
      .cv30-card-state{display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:700;color:#6242c8}
      .cv30-card-state i{width:7px;height:7px;border-radius:50%;background:#7c5ce6;display:inline-block}
      .cv30-card-info h3{margin:0;font-size:15.5px;font-weight:800;color:#221b3d;line-height:1.35}
      .cv30-card-teacher{display:flex;align-items:center;gap:7px;font-size:13px;font-weight:600;color:#584e7d}
      .cv30-card-teacher img{width:28px;height:28px;border-radius:50%;object-fit:cover;object-position:50% 18%;border:2px solid #fff;box-shadow:0 3px 8px rgba(45,30,105,.22)}
      .cv30-card-cta{
        display:flex;align-items:center;justify-content:center;gap:6px;
        width:100%;min-height:44px;border-radius:999px;
        background:linear-gradient(110deg,#8262e4,#6743cd);
        color:#fff!important;font-weight:750;font-size:14.5px;text-decoration:none;
        box-shadow:0 6px 16px -6px rgba(96,65,200,.45);
      }
      .cv30-card-cta:hover{filter:brightness(.96)}
    `;
    document.head.append(s);
  }

  function buildValidityMeterHtml(c) {
    const total = Math.max(1, Number(c.validityDays || 180));
    const daysLeft = Number(c.daysLeft ?? 0);
    const expired = Boolean(c.expired) || daysLeft <= 0;
    const warn = !expired && daysLeft <= 14;
    const pct = expired ? 0 : Math.max(4, Math.min(100, Math.round((daysLeft / total) * 100)));
    const cls = expired ? 'is-exp' : warn ? 'is-warn' : '';
    const pillTxt = expired ? 'หมดอายุแล้ว' : warn ? `ใกล้หมดอายุ · เหลือ ${daysLeft} วัน` : `⏳ เหลือ ${daysLeft} วัน`;
    const startTxt = c.startedAt ? `เริ่มเรียน ${fmtThai(c.startedAt)}` : '';
    const expTxt = c.expiresAt ? `หมดอายุ ${fmtThai(c.expiresAt)}` : '';
    return `
      <div class="cv30-inline ${cls}" data-cv30-meter="1">
        <div class="cv30-row">
          <span class="cv30-lbl">🎬 อายุวิดีโอคอร์ส · ${total} วัน</span>
          <span class="cv30-pill ${cls}">${pillTxt}</span>
        </div>
        <div class="cv30-bar"><i style="width:${pct}%"></i></div>
        ${(startTxt || expTxt) ? `<div class="cv30-dates"><span>${esc(startTxt)}</span><span>${esc(expTxt)}</span></div>` : ''}
      </div>
    `;
  }

  function buildStandaloneVideoCard(c) {
    const m = resolveMedia(c);
    const url = 'videos.html' + (c.courseId ? '?vc=' + encodeURIComponent(c.courseId) : '');
    const card = document.createElement('article');
    card.className = 'cv30-card';
    card.dataset.cv30VideoId = c.courseId || c.id || '';
    card.innerHTML = `
      <div class="cv30-card-top">
        <div class="cv30-card-cover">
          <img class="${m.isFallbackCover ? 'is-art' : ''}" src="${esc(m.coverSrc)}" alt="${esc(c.title)}" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='${esc(m.fbCover)}';this.classList.add('is-art')" />
        </div>
        <div class="cv30-card-info">
          <span class="cv30-card-state"><i></i> วิดีโอคอร์สกำลังเรียน</span>
          <h3>${esc(c.title)}</h3>
          <div class="cv30-card-teacher">
            <img src="${esc(m.avSrc)}" alt="${esc(c.teacher || 'BioAre')}" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='${esc(m.fbAvatar)}'" />
            <span>${esc(c.teacher || 'BioAre')}</span>
          </div>
        </div>
      </div>
      ${buildValidityMeterHtml(c)}
      <a class="cv30-card-cta" href="${esc(url)}">เข้าเรียนวิดีโอ →</a>
    `;
    return card;
  }

  let cachedVideos = null;
  let observer = null;
  let applyTimer = null;

  function applyToMine(videos) {
    // Always remove any legacy standalone box on home tab (zero duplication!)
    document.getElementById('bioCourseValidity30')?.remove();

    const mine = document.getElementById('mine');
    if (!mine || !Array.isArray(videos) || !videos.length) return;
    injectStyle();

    // Remove previously appended standalone cards before re-syncing
    mine.querySelectorAll('.cv30-card[data-cv30-video-id]').forEach((el) => el.remove());

    const cards = [...mine.querySelectorAll('article.my-class')];
    const matchedIds = new Set();

    cards.forEach((card) => {
      const h3 = card.querySelector('.course-copy h3, h3');
      const titleNorm = norm(h3?.textContent);
      const openBtn = card.querySelector('a.open-room');
      const hrefVc = openBtn?.getAttribute('href')?.match(/[?&]vc=([^&]+)/)?.[1] || '';

      const match = videos.find((v) => {
        if (hrefVc && (v.courseId === decodeURIComponent(hrefVc) || v.id === decodeURIComponent(hrefVc))) return true;
        const vn = norm(v.title);
        return vn && titleNorm && (titleNorm === vn || titleNorm.includes(vn) || vn.includes(titleNorm));
      });
      if (!match) return;

      matchedIds.add(match.courseId || match.id);
      card.classList.add('is-cv30-video');

      // Upgrade cover image & circular tutor avatar on the card
      const m = resolveMedia(match);
      const coverImg = card.querySelector('.course-top > img.cover, .course-top > img');
      if (coverImg && m.coverSrc) {
        coverImg.src = m.coverSrc;
        coverImg.referrerPolicy = 'no-referrer';
        coverImg.classList.toggle('is-art', m.isFallbackCover);
        coverImg.onerror = () => { coverImg.onerror = null; coverImg.src = m.fbCover; coverImg.classList.add('is-art'); };
      }
      const avImg = card.querySelector('.teacher16 img');
      if (avImg && m.avSrc && match.teacherImage) {
        avImg.src = m.avSrc;
        avImg.referrerPolicy = 'no-referrer';
        avImg.onerror = () => { avImg.onerror = null; avImg.src = m.fbAvatar; };
      }

      // Hide confusing "เรียนแล้ว 0 / 180 ชม. | เหลือ 180 ชม." on video course cards
      const hourPair = card.querySelector('.hour-pair');
      if (hourPair) hourPair.style.display = 'none';
      const oldMeter = card.querySelector('.meter, progress, .bar');
      if (oldMeter && !oldMeter.closest('.cv30-inline')) oldMeter.style.display = 'none';

      // Inject / update clean inline validity bar right above .course-actions or a.open-room
      card.querySelector('[data-cv30-meter="1"]')?.remove();
      const wrap = document.createElement('div');
      wrap.innerHTML = buildValidityMeterHtml(match).trim();
      const meterNode = wrap.firstElementChild;
      const insertBefore = card.querySelector('.course-actions') || openBtn;
      if (insertBefore && insertBefore.parentNode) insertBefore.parentNode.insertBefore(meterNode, insertBefore);
      else card.append(meterNode);

      // Ensure CTA opens the video player directly
      if (openBtn) {
        openBtn.textContent = 'เข้าเรียนวิดีโอ →';
        openBtn.href = 'videos.html' + (match.courseId ? '?vc=' + encodeURIComponent(match.courseId) : '');
      }
    });

    // For any owned video course not yet represented in #mine, prepend a sleek matching card
    const unmatched = videos.filter((v) => !matchedIds.has(v.courseId || v.id));
    unmatched.reverse().forEach((v) => {
      mine.prepend(buildStandaloneVideoCard(v));
    });
  }

  function watchMine() {
    const mine = document.getElementById('mine');
    if (!mine || observer) return;
    observer = new MutationObserver(() => {
      if (!cachedVideos?.length) return;
      clearTimeout(applyTimer);
      applyTimer = setTimeout(() => {
        observer.disconnect();
        try { applyToMine(cachedVideos); } finally { observer.observe(mine, { childList: true }); }
      }, 120);
    });
    observer.observe(mine, { childList: true });
  }

  async function renderValidity() {
    document.getElementById('bioCourseValidity30')?.remove();
    const sb = window.AreWarinAPI?.sb;
    if (!sb) return;
    let sess;
    try { sess = (await sb.auth.getSession())?.data?.session; } catch { return; }
    if (!sess) return;

    const { data, error } = await sb.rpc('bioare_my_course_validity30');
    if (error || !Array.isArray(data)) return;
    const videoOnly = data.filter((c) => c.kind === 'video');
    cachedVideos = videoOnly;
    if (!videoOnly.length) return;

    watchMine();
    if (observer) observer.disconnect();
    try { applyToMine(videoOnly); } finally {
      const mine = document.getElementById('mine');
      if (observer && mine) observer.observe(mine, { childList: true });
    }
  }

  window.BioCourseValidity30 = { refresh: renderValidity };
  const boot = () => setTimeout(renderValidity, 800);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
