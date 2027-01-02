/* ============================================================================
   BioAre Official Exam Membership & Timed PromptPay Checkout (v30.95)
   - 2 Plans: Monthly ฿49 (30d) & Yearly ฿290 (365d) + Clear Privileges
   - Auth-First Flow: Guests click สมัครสมาชิก -> redirect to signup/login ->
     automatically return to /exam/index.html?open_pass=1 to pick plan!
   - 2-Step Checkout: Step 1 Pick Plan + Coupon -> Step 2 10-Min Timed QR
     with live countdown & regenerate-QR button on expiry!
   ============================================================================ */
(() => {
  'use strict';

  const RETURN_STORAGE_KEY = 'bioare_exam_pass_return';
  const esc = (v) =>
    String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const apiBase = () =>
    String(window.BIOARE_EXAM_API || window.BIOARE_CONFIG?.EXAM_API_URL || 'https://bioare-exam-api.arewarin-biology.workers.dev').replace(/\/+$/, '');
  const sb = () => window.AreWarinAPI?.sb || window.sb || null;
  const fmtBaht = (n) => {
    const v = Number(n || 0);
    return Number.isInteger(v) ? `${v.toLocaleString('th-TH')}` : v.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };
  const fmtClock = (sec) => {
    const s = Math.max(0, Math.floor(sec));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  };

  const IC = {
    card: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="3"/><line x1="2" y1="10" x2="22" y2="10"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    dl: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>',
    key: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/></svg>',
    cap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c0 2 3 3 6 3s6-1 6-3v-5"/></svg>',
    refresh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/></svg>'
  };

  /* ---------- Offline Thai PromptPay EMVCo + Pure-JS QR Canvas ---------- */
  function crc16(str) {
    let crc = 0xffff;
    for (let i = 0; i < str.length; i++) {
      crc ^= str.charCodeAt(i) << 8;
      for (let j = 0; j < 8; j++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
    return crc.toString(16).toUpperCase().padStart(4, '0');
  }
  const tlv = (id, val) => id + String(val.length).padStart(2, '0') + val;
  function buildPromptPayPayload(rawId, amount) {
    const digits = String(rawId || '1901001151577').replace(/\D/g, '');
    const target = digits.length === 10 ? tlv('01', '0066' + digits.slice(1)) : tlv('02', digits);
    const merchant = tlv('00', 'A000000677010111') + target;
    const amt = Number(amount || 0);
    const body =
      tlv('00', '01') +
      tlv('01', amt > 0 ? '12' : '11') +
      tlv('29', merchant) +
      tlv('53', '764') +
      (amt > 0 ? tlv('54', amt.toFixed(2)) : '') +
      tlv('58', 'TH') +
      '6304';
    return body + crc16(body);
  }
  const maskPP = (id) => {
    const d = String(id || '').replace(/\D/g, '');
    if (d.length === 13) return d.slice(0, 1) + '-' + d.slice(1, 5) + '-XXXXX-' + d.slice(10, 12) + '-' + d.slice(12);
    if (d.length === 10) return d.slice(0, 3) + '-XXX-' + d.slice(6);
    return d;
  };

  const QR = (() => {
    const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
    for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
    const gfMul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
    const rsGen = (deg) => {
      let p = [1];
      for (let i = 0; i < deg; i++) {
        const next = new Array(p.length + 1).fill(0);
        for (let j = 0; j < p.length; j++) { next[j] ^= p[j]; next[j + 1] ^= gfMul(p[j], EXP[i]); }
        p = next;
      }
      return p;
    };
    const rsRem = (data, deg) => {
      const gen = rsGen(deg);
      const rem = new Array(deg).fill(0);
      for (const b of data) {
        const f = b ^ rem.shift();
        rem.push(0);
        if (f) for (let i = 0; i < deg; i++) rem[i] ^= gfMul(gen[i + 1], f);
      }
      return rem;
    };
    const SPEC = [
      null,
      [26, 10, [[1, 16]], []],
      [44, 16, [[1, 28]], [6, 18]],
      [70, 26, [[1, 44]], [6, 22]],
      [100, 18, [[2, 32]], [6, 26]],
      [134, 24, [[2, 43]], [6, 30]],
      [172, 16, [[4, 27]], [6, 34]],
      [196, 18, [[4, 31]], [6, 22, 38]],
      [242, 22, [[2, 38], [2, 39]], [6, 24, 42]]
    ];
    function encode(text) {
      const bytes = Array.from(new TextEncoder().encode(text));
      let ver = 0;
      for (let v = 1; v < SPEC.length; v++) {
        const cap = SPEC[v][2].reduce((s, [n, d]) => s + n * d, 0);
        if (bytes.length + 2 <= cap) { ver = v; break; }
      }
      const [, ecPer, groups, aligns] = SPEC[ver || 8];
      const cap = groups.reduce((s, [n, d]) => s + n * d, 0);
      const bits = [];
      const push = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
      push(0b0100, 4);
      push(bytes.length, 8);
      for (const b of bytes) push(b, 8);
      push(0, Math.min(4, cap * 8 - bits.length));
      while (bits.length % 8) bits.push(0);
      const cw = [];
      for (let i = 0; i < bits.length; i += 8) {
        let v = 0;
        for (let j = 0; j < 8; j++) v = (v << 1) | bits[i + j];
        cw.push(v);
      }
      for (let p = 0; cw.length < cap; p++) cw.push(p % 2 === 0 ? 0xec : 0x11);
      const dataBlocks = [], ecBlocks = [];
      let off = 0;
      for (const [cnt, dc] of groups) {
        for (let k = 0; k < cnt; k++) {
          const blk = cw.slice(off, off + dc);
          off += dc;
          dataBlocks.push(blk);
          ecBlocks.push(rsRem(blk, ecPer));
        }
      }
      const stream = [];
      const maxD = Math.max(...dataBlocks.map((b) => b.length));
      for (let i = 0; i < maxD; i++) for (const b of dataBlocks) if (i < b.length) stream.push(b[i]);
      for (let i = 0; i < ecPer; i++) for (const b of ecBlocks) stream.push(b[i]);

      const size = ver * 4 + 17;
      const mat = Array.from({ length: size }, () => new Int8Array(size).fill(-1));
      const fn = Array.from({ length: size }, () => new Uint8Array(size));
      const setF = (r, c, v) => { if (r >= 0 && r < size && c >= 0 && c < size) { mat[r][c] = v; fn[r][c] = 1; } };
      const finder = (r0, c0) => {
        for (let dr = -1; dr <= 7; dr++) for (let dc = -1; dc <= 7; dc++) {
          const inside = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const dark = inside && (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
          setF(r0 + dr, c0 + dc, dark ? 1 : 0);
        }
      };
      finder(0, 0); finder(0, size - 7); finder(size - 7, 0);
      for (let i = 8; i < size - 8; i++) { setF(6, i, i % 2 === 0 ? 1 : 0); setF(i, 6, i % 2 === 0 ? 1 : 0); }
      for (const r of aligns) for (const c of aligns) {
        if ((r === 6 && c === 6) || (r === 6 && c === size - 7) || (r === size - 7 && c === 6)) continue;
        for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) {
          setF(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1 ? 1 : 0);
        }
      }
      setF(size - 8, 8, 1);
      for (let i = 0; i < 9; i++) { if (!fn[8][i]) setF(8, i, 0); if (!fn[i][8]) setF(i, 8, 0); }
      for (let i = 0; i < 8; i++) { setF(8, size - 1 - i, 0); setF(size - 1 - i, 8, 0); }

      let bitIdx = 0;
      const totalBits = stream.length * 8;
      for (let col = size - 1; col > 0; col -= 2) {
        if (col === 6) col--;
        const up = ((size - 1 - col) / 2) % 2 === 0;
        for (let step = 0; step < size; step++) {
          const r = up ? size - 1 - step : step;
          for (let dx = 0; dx < 2; dx++) {
            const c = col - dx;
            if (fn[r][c]) continue;
            let bit = 0;
            if (bitIdx < totalBits) bit = (stream[bitIdx >> 3] >>> (7 - (bitIdx & 7))) & 1;
            bitIdx++;
            mat[r][c] = bit ^ ((r + c) % 2 === 0 ? 1 : 0);
          }
        }
      }
      const fmt = 0x5412;
      const bAt = (k) => (fmt >>> k) & 1;
      for (let i = 0; i <= 5; i++) mat[8][i] = bAt(14 - i);
      mat[8][7] = bAt(8); mat[8][8] = bAt(7); mat[7][8] = bAt(6);
      for (let i = 9; i < 15; i++) mat[14 - i][8] = bAt(14 - i);
      for (let i = 0; i < 8; i++) mat[8][size - 1 - i] = bAt(i);
      for (let i = 0; i < 7; i++) mat[size - 7 + i][8] = bAt(14 - i);
      return mat;
    }
    return { encode };
  })();

  function drawQrToCanvas(canvas, payload) {
    if (!canvas) return;
    const mat = QR.encode(payload);
    const n = mat.length;
    const quiet = 3;
    const scale = Math.max(4, Math.floor(240 / (n + quiet * 2)));
    const sz = (n + quiet * 2) * scale;
    canvas.width = sz;
    canvas.height = sz;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, sz, sz);
    ctx.fillStyle = '#112244';
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (mat[r][c]) ctx.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
      }
    }
  }

  let cachedStatus = null;
  let cachedActiveCourses = [];
  let cachedActiveCourseDetails = [];
  let cachedSessionUser = null;

  async function detectActiveCourseIds() {
    try {
      const client = sb();
      if (!client) return [];
      const { data: sData } = await client.auth.getSession().catch(() => ({ data: null }));
      if (!sData?.session?.user) {
        cachedActiveCourses = [];
        cachedActiveCourseDetails = [];
        return [];
      }
      const safeRpc = async (fn, args) => {
        try { return args !== undefined ? await client.rpc(fn, args) : await client.rpc(fn); } catch { return { data: null }; }
      };
      const detailsMap = new Map();
      const [vidRes, bootRes] = await Promise.all([
        safeRpc('bioare_video_list27'),
        safeRpc('student_v11_bootstrap')
      ]);
      // 1) Active Video Courses
      const vRows = Array.isArray(vidRes?.data) ? vidRes.data : vidRes?.data?.courses || vidRes?.data?.items || [];
      for (const c of vRows) {
        const isOwned = Boolean(c.owned || c.enrolled || c.is_active);
        if (!isOwned || !c.id) continue;
        const exp = c.expires_at ? Date.parse(c.expires_at) : 0;
        const daysLeft = c.days_left !== undefined && c.days_left !== null ? Number(c.days_left) : exp ? Math.ceil((exp - Date.now()) / 86400000) : null;
        const isAlive = daysLeft !== null ? daysLeft > 0 : !exp || exp > Date.now();
        if (isAlive) {
          const cid = String(c.id);
          detailsMap.set(cid, { id: cid, title: String(c.title || c.name || 'วิดีโอคอร์ส BioAre').trim(), kind: 'video', daysLeft });
        }
      }
      // 2) Active Live / Enrolled Courses (resolve real titles from bootRes.data.courses & deduplicate!)
      const courseTitleById = new Map();
      for (const c of Array.isArray(bootRes?.data?.courses) ? bootRes.data.courses : []) {
        const cid = String(c?.id || '');
        const t = String(c?.title || c?.name || '').trim();
        if (cid && t) courseTitleById.set(cid, t);
      }
      const seenLiveTitles = new Set();
      const enrRows = Array.isArray(bootRes?.data?.enrollments) ? bootRes.data.enrollments : [];
      for (const e of enrRows) {
        const st = String(e.status || '').toLowerCase();
        if (['cancelled', 'rejected', 'inactive', 'expired', 'completed', 'ended'].includes(st)) continue;
        const exp = e.expires_at ? Date.parse(e.expires_at) : 0;
        if (exp && exp < Date.now()) continue;
        const rem = e.remaining_hours !== undefined && e.remaining_hours !== null ? Number(e.remaining_hours) : null;
        if (rem !== null && rem <= 0 && st !== 'active') continue;
        const cid = String(e.course_id || e.id || '');
        if (!cid) continue;
        const daysLeft = exp ? Math.ceil((exp - Date.now()) / 86400000) : null;
        const resolvedTitle = String(
          e.course_label || e.course_title || e.title || courseTitleById.get(String(e.course_id || '')) || 'คอร์สเรียนสด BioAre'
        )
          .replace(/\s*\([^()]*A[\s-]?Level[^()]*\)\s*/gi, ' ')
          .trim();
        const titleKey = resolvedTitle.toLowerCase();
        if (!detailsMap.has(cid) && !seenLiveTitles.has(titleKey)) {
          seenLiveTitles.add(titleKey);
          detailsMap.set(cid, {
            id: cid,
            title: resolvedTitle,
            kind: 'live',
            daysLeft,
            remainingHours: rem
          });
        }
      }
      cachedActiveCourseDetails = [...detailsMap.values()];
      cachedActiveCourses = cachedActiveCourseDetails.map((x) => x.id);
      return cachedActiveCourses;
    } catch {
      return cachedActiveCourses;
    }
  }

  async function getSessionInfo() {
    try {
      const client = sb();
      if (!client) return { auth: '', user: null };
      const { data } = await client.auth.getSession();
      const s = data?.session;
      cachedSessionUser = s?.user || null;
      return { auth: s?.access_token ? 'Bearer ' + s.access_token : '', user: s?.user || null };
    } catch {
      return { auth: '', user: null };
    }
  }

  async function fetchStatus(force = false) {
    if (cachedStatus && !force) return cachedStatus;
    const raceTo = (p, ms, fb) => Promise.race([p, new Promise((r) => setTimeout(() => r(fb), ms))]);
    const [{ auth, user }, activeIds] = await Promise.all([
      raceTo(getSessionInfo(), 3000, { auth: '', user: null }),
      raceTo(detectActiveCourseIds(), 3500, cachedActiveCourses)
    ]);
    try {
      const headers = { 'Content-Type': 'application/json' };
      if (auth) headers.Authorization = auth;
      const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      const tm = ctrl ? setTimeout(() => ctrl.abort(), 5000) : null;
      let res;
      try {
        res = await fetch(apiBase() + '/api/exam/pass/status', {
          method: 'POST',
          headers,
          body: JSON.stringify({ active_course_ids: activeIds }),
          signal: ctrl ? ctrl.signal : undefined
        });
      } finally {
        if (tm) clearTimeout(tm);
      }
      if (res.ok) {
        const j = await res.json();
        j.is_logged_in = Boolean(auth && user);
        j.user_name = user?.user_metadata?.nickname || user?.user_metadata?.full_name || user?.user_metadata?.name || '';
        j.active_courses = cachedActiveCourseDetails;
        cachedStatus = j;
        return cachedStatus;
      }
    } catch {}
    // Graceful client-side tier status when Worker is updating or offline
    const hasCourses = cachedActiveCourseDetails.length > 0;
    cachedStatus = {
      fallback_client: true,
      is_logged_in: Boolean(auth && user),
      user_name: user?.user_metadata?.nickname || user?.user_metadata?.full_name || user?.user_metadata?.name || '',
      require_pass_for_bank: false,
      has_full_pass: hasCourses,
      pass_source: hasCourses ? 'active_course' : 'none',
      pass_expires_at: '',
      days_left: 0,
      active_course_count: cachedActiveCourseDetails.length,
      active_courses: cachedActiveCourseDetails,
      plan: {
        price_thb: 49,
        duration_days: 30,
        price_yearly_thb: 290,
        yearly_duration_days: 365,
        qr_ttl_minutes: 10,
        promptpay_id: '1901001151577',
        account_name: 'กวดวิชาชีววิทยา อาวริน'
      },
      pending_order: null
    };
    return cachedStatus;
  }

  function compressSlip(file) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onerror = () => reject(new Error('อ่านไฟล์สลิปไม่สำเร็จ'));
      r.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('ไฟล์รูปไม่ถูกต้อง'));
        img.onload = () => {
          const maxW = 900;
          const sc = img.width > maxW ? maxW / img.width : 1;
          const cv = document.createElement('canvas');
          cv.width = Math.max(1, Math.round(img.width * sc));
          cv.height = Math.max(1, Math.round(img.height * sc));
          cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
          resolve(cv.toDataURL('image/jpeg', 0.8));
        };
        img.src = r.result;
      };
      r.readAsDataURL(file);
    });
  }

  function renderStatusBarHtml(st) {
    if (!st) return '';
    const isLoggedIn = Boolean(st.is_logged_in || cachedSessionUser);
    const courses = Array.isArray(st.active_courses) && st.active_courses.length ? st.active_courses : cachedActiveCourseDetails;
    const regBase = location.pathname.includes('/exam/') || location.pathname.includes('/register/') ? '../register/index.html' : 'register/index.html';
    const inExam = location.pathname.includes('/exam/');
    const returnHere = encodeURIComponent(location.href);
    const loginHref = `${regBase}?view=login&return=${returnHere}`;
    const mPrice = fmtBaht(st.plan?.price_thb || 49);
    const yPrice = fmtBaht(st.plan?.price_yearly_thb || 290);
    const nickRaw = String(st.user_name || cachedSessionUser?.user_metadata?.nickname || '').replace(/^น้อง\s*/, '').trim();

    // TIER 1: Active Course VIP Student (Refined BioAre Editorial Pearl Crest + Seamless Mito Mascot)
    if (st.pass_source === 'active_course' || (st.has_full_pass && courses.length > 0 && st.pass_source !== 'paid' && st.pass_source !== 'voucher')) {
      const assetBase = location.pathname.includes('/exam/') || location.pathname.includes('/register/') ? '../website/assets/' : 'website/assets/';
      const chipsHtml = courses.length
        ? `<div class="ep30-course-chips">${courses
            .slice(0, 2)
            .map((c) => {
              const meta = c.daysLeft ? `เหลือ ${c.daysLeft} วัน` : c.remainingHours ? `เหลือ ${c.remainingHours} ชม.` : '';
              return `<span class="ep30-cchip"><i class="ep30-cchip-dot" aria-hidden="true"></i><span class="ep30-cchip-name">${esc(c.title)}</span>${meta ? `<em class="ep30-cchip-meta">${esc(meta)}</em>` : ''}</span>`;
            })
            .join('')}${courses.length > 2 ? `<span class="ep30-cchip is-more">+${courses.length - 2} คอร์ส</span>` : ''}</div>`
        : '';
      return `
        <div class="ep30-bar is-tier-course ${inExam ? '' : 'is-in-portal'}">
          <div class="ep30-vip-row">
            <div class="ep30-vip-copy">
              <div class="ep30-vip-eyebrow">
                <i class="ep30-vip-live-dot" aria-hidden="true"></i>
                <span>สิทธิ์นักเรียนคอร์ส BioAre</span>
              </div>
              <strong class="ep30-vip-title">ปลดล็อกคลังข้อสอบฟรีครบทุกชุด</strong>
              <p class="ep30-vip-sub">สุ่มฝึกไม่จำกัด &amp; ถามน้อง Mito AI ฟรี${nickRaw ? ` สำหรับน้อง${esc(nickRaw)}` : ''}</p>
              ${inExam ? `<div class="ep30-vip-exam-cta"><a class="ep30-btn is-course-go" href="${regBase}#dashboard">ห้องเรียนของฉัน ↗</a></div>` : ''}
            </div>
            <div class="ep30-vip-art" aria-hidden="true">
              <img class="ep30-vip-mascot" src="${assetBase}exam.webp" alt="" loading="lazy" />
            </div>
          </div>
          ${chipsHtml}
        </div>`;
    }

    // TIER 2: Paid / Voucher Exam Pass Member (Royal Official Membership Card — Gold accent for Yearly)
    if (st.has_full_pass && (st.pass_source === 'paid' || st.pass_source === 'voucher' || st.pass_source === 'staff')) {
      const isYearly = Number(st.days_left || 0) > 60;
      const tierTag =
        st.pass_source === 'staff'
          ? 'สิทธิ์ผู้สอน / ทีมงาน BioAre'
          : st.pass_source === 'voucher'
          ? 'รหัสสิทธิ์พิเศษ BioAre'
          : isYearly
          ? 'BIOARE EXAM PASS · รายปี'
          : 'BIOARE EXAM PASS · รายเดือน';
      const expTxt = st.pass_expires_at
        ? `ใช้งานได้ถึงวันที่ ${new Date(st.pass_expires_at).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit' })}`
        : 'เข้าทำได้ครบทุกชุดและโหมดสุ่มฝึกไม่จำกัด';
      return `
        <div class="ep30-bar is-tier-pass ${isYearly ? 'is-yearly' : ''}">
          <div class="ep30-bar-l">
            <span class="ep30-bar-ic">${IC.shield}</span>
            <div class="ep30-bar-txt">
              <div class="ep30-bar-top">
                <span class="ep30-tier-pill is-pass">${esc(tierTag)}</span>
                ${st.days_left > 0 ? `<span class="ep30-days-pill">คงเหลือ ${st.days_left} วัน</span>` : ''}
              </div>
              <strong style="display:block;margin-top:3px">เปิดสิทธิ์สมาชิกคลังข้อสอบเต็มรูปแบบแล้ว</strong>
              <small>${esc(expTxt)} · ครบทุกชุด 1,000+ ข้อ · เฉลยละเอียด &amp; ถามน้อง Mito AI ไม่จำกัด</small>
            </div>
          </div>
          <div class="ep30-bar-r">
            <button type="button" class="ep30-btn is-glass" data-ep-open="voucher">${IC.key} เพิ่มวันด้วยรหัส</button>
            <button type="button" class="ep30-btn is-glass-hi" data-ep-open="buy">ต่ออายุสมาชิก</button>
          </div>
        </div>`;
    }

    // TIER 3: Pending Slip Verification
    if (st.pending_order) {
      return `
        <div class="ep30-bar is-tier-pending">
          <div class="ep30-bar-l">
            <span class="ep30-bar-ic">${IC.clock}</span>
            <div class="ep30-bar-txt">
              <div class="ep30-bar-top">
                <span class="ep30-tier-pill is-wait">กำลังตรวจสอบสลิป</span>
                <strong>ได้รับหลักฐานการโอนเงิน ฿${fmtBaht(st.pending_order.final_price)} แล้ว</strong>
              </div>
              <small>ทีมงาน BioAre กำลังตรวจสอบและเปิดสิทธิ์ให้โดยเร็ว · ระหว่างนี้สามารถทำข้อสอบทดลองหรือใช้รหัสสิทธิ์ได้ทันที</small>
            </div>
          </div>
          <div class="ep30-bar-r">
            <button type="button" class="ep30-btn" data-ep-open="voucher">${IC.key} ใช้รหัสสิทธิ์</button>
            <button type="button" class="ep30-btn" data-ep-open="buy">ดูรายละเอียด</button>
          </div>
        </div>`;
    }

    // TIER 4: Active Course with Chapter-Only Policy
    if (st.pass_source === 'course_chapters' && courses.length > 0) {
      return `
        <div class="ep30-bar is-tier-course">
          <div class="ep30-bar-l">
            <span class="ep30-bar-ic">${IC.cap}</span>
            <div class="ep30-bar-txt">
              <div class="ep30-bar-top">
                <span class="ep30-tier-pill is-course">สิทธิ์นักเรียนคอร์สปัจจุบัน</span>
                <strong>ทำข้อสอบประจำบทของคอร์สฟรี</strong>
              </div>
              <small>ต้องการปลดล็อกคลังข้อสอบรวมทุกบท 1,000+ ข้อ? สมัครสมาชิกเริ่มต้นเพียง ${mPrice} บาท/เดือน หรือรายปี ${yPrice} บาท</small>
            </div>
          </div>
          <div class="ep30-bar-r">
            <button type="button" class="ep30-btn" data-ep-open="voucher">${IC.key} ใช้รหัสสิทธิ์</button>
            <button type="button" class="ep30-btn is-primary" data-ep-open="buy">อัปเกรดคลังรวม</button>
          </div>
        </div>`;
    }

    // TIER 5: Logged-in Member (No Course / No Pass yet — Direct Upgrade Card)
    if (isLoggedIn) {
      return `
        <div class="ep30-bar is-tier-member">
          <div class="ep30-bar-l">
            <span class="ep30-bar-ic">${IC.card}</span>
            <div class="ep30-bar-txt">
              <div class="ep30-bar-top">
                <span class="ep30-tier-pill is-mem">สมาชิก BioAre${nickRaw ? ` · น้อง${esc(nickRaw)}` : ''}</span>
                <span class="ep30-bar-price-tag">รายเดือน ${mPrice} บาท · รายปี ${yPrice} บาท</span>
              </div>
              <strong style="display:block;margin-top:3px">อัปเกรดบัตรสมาชิกคลังข้อสอบ BioAre</strong>
              <small>เข้าสู่ระบบเรียบร้อยแล้ว · เลือกแพ็กเกจรายเดือน/รายปีเพื่อปลดล็อกครบทุกชุด หรือใช้รหัสสิทธิ์ได้ทันที (นักเรียนคอร์สปัจจุบันฟรีอัตโนมัติ)</small>
            </div>
          </div>
          <div class="ep30-bar-r">
            <button type="button" class="ep30-btn" data-ep-open="voucher">${IC.key} ใช้รหัสสิทธิ์</button>
            <button type="button" class="ep30-btn is-primary" data-ep-open="buy">เลือกแพ็กเกจ</button>
          </div>
        </div>`;
    }

    // TIER 6: Guest (Not Logged In — Clear Login-and-Return + Sign Up)
    return `
      <div class="ep30-bar is-tier-guest">
        <div class="ep30-bar-l">
          <span class="ep30-bar-ic">${IC.card}</span>
          <div class="ep30-bar-txt">
            <div class="ep30-bar-top">
              <strong>บัตรสมาชิกคลังข้อสอบ BioAre</strong>
              <span class="ep30-bar-price-tag">รายเดือน ${mPrice} บาท · รายปี ${yPrice} บาท</span>
            </div>
            <small>เป็นนักเรียนคอร์สหรือสมาชิกอยู่แล้ว? กด <b>เข้าสู่ระบบ</b> เพื่อเปิดสิทธิ์อัตโนมัติแล้วกลับมาหน้าข้อสอบนี้ทันที</small>
          </div>
        </div>
        <div class="ep30-bar-r">
          <a class="ep30-btn" href="${loginHref}">เข้าสู่ระบบ</a>
          <button type="button" class="ep30-btn is-primary" data-ep-open="buy">สมัครสมาชิก</button>
        </div>
      </div>`;
  }

  async function openModal(opts = {}) {
    const [st, sess] = await Promise.all([fetchStatus(true), getSessionInfo()]);
    const isLoggedIn = Boolean(sess.auth && sess.user);
    const planCfg = {
      monthlyPrice: Number(st?.plan?.price_thb || 49),
      monthlyDays: Number(st?.plan?.duration_days || 30),
      yearlyPrice: Number(st?.plan?.price_yearly_thb || 290),
      yearlyDays: Number(st?.plan?.yearly_duration_days || 365),
      qrTtlSec: Math.max(60, Number(st?.plan?.qr_ttl_minutes || 10) * 60),
      promptpay_id: st?.plan?.promptpay_id || '1901001151577',
      account_name: st?.plan?.account_name || 'กวดวิชาชีววิทยา อาวริน'
    };

    let activeTab = opts.tab === 'voucher' ? 'voucher' : 'buy';
    let selectedPlan = opts.plan === 'monthly' ? 'monthly' : 'yearly'; // Default highlight best-value yearly or user choice
    let step = 'select'; // 'select' | 'qr'
    let appliedCoupon = null;
    let slipDataUrl = '';
    let slipFileName = '';
    let orderNote = '';
    let localInstant = false;

    // Timed QR session state
    let qrExpiresAt = 0;
    let qrRef = '';
    let qrTimer = null;

    const clearQrTimer = () => { if (qrTimer) { clearInterval(qrTimer); qrTimer = null; } };

    document.getElementById('ep30ModalBackdrop')?.remove();
    const back = document.createElement('div');
    back.id = 'ep30ModalBackdrop';
    back.className = 'ep30-backdrop';
    document.body.appendChild(back);

    const close = () => {
      clearQrTimer();
      back.remove();
      if (typeof opts.onClose === 'function') opts.onClose(cachedStatus);
    };

    const logoPath = location.pathname.includes('/exam/') || location.pathname.includes('/register/')
      ? '../website/assets/mito.svg'
      : 'website/assets/mito.svg';

    const curPlanInfo = () =>
      selectedPlan === 'yearly'
        ? { key: 'yearly', label: 'รายปี (365 วัน)', basePrice: planCfg.yearlyPrice, days: planCfg.yearlyDays }
        : { key: 'monthly', label: 'รายเดือน (30 วัน)', basePrice: planCfg.monthlyPrice, days: planCfg.monthlyDays };

    const calcFinalPrice = () => {
      const p = curPlanInfo();
      if (!appliedCoupon) return { base: p.basePrice, discount: 0, final: p.basePrice };
      if (appliedCoupon.kind === 'free_days') return { base: p.basePrice, discount: p.basePrice, final: 0 };
      let disc = 0;
      if (appliedCoupon.kind === 'discount_fixed') disc = Math.min(p.basePrice, Number(appliedCoupon.discount_value || appliedCoupon.discount_amount || 0));
      else if (appliedCoupon.kind === 'discount_pct') {
        const pct = Number(appliedCoupon.discount_value || 0);
        disc = pct > 0 ? Math.min(p.basePrice, Math.round((p.basePrice * pct) / 100 * 100) / 100) : Math.min(p.basePrice, Number(appliedCoupon.discount_amount || 0));
      } else {
        disc = Math.min(p.basePrice, Number(appliedCoupon.discount_amount || 0));
      }
      return { base: p.basePrice, discount: disc, final: Math.max(0, Math.round((p.basePrice - disc) * 100) / 100) };
    };

    const startFreshQrSession = () => {
      clearQrTimer();
      qrRef = 'BA' + Math.random().toString(36).slice(2, 7).toUpperCase();
      qrExpiresAt = Date.now() + planCfg.qrTtlSec * 1000;
      step = 'qr';
      render();
      qrTimer = setInterval(() => {
        const left = Math.max(0, Math.ceil((qrExpiresAt - Date.now()) / 1000));
        const clk = back.querySelector('#epQrClock');
        const fill = back.querySelector('#epQrFill');
        const tbox = back.querySelector('#epTimerBox');
        if (clk) clk.textContent = fmtClock(left);
        if (fill) fill.style.width = `${Math.max(0, Math.min(100, (left / planCfg.qrTtlSec) * 100))}%`;
        if (tbox) {
          tbox.classList.toggle('is-warn', left > 0 && left <= 120);
          tbox.classList.toggle('is-exp', left <= 0);
        }
        if (left <= 0) {
          clearQrTimer();
          render();
        }
      }, 1000);
    };

    const redirectToSignupThenReturn = (planChoice) => {
      const targetUrl = `${location.origin}${location.pathname.includes('/exam/') ? '/exam/index.html' : '/exam/index.html'}?open_pass=1&plan=${encodeURIComponent(planChoice || selectedPlan)}`;
      try { sessionStorage.setItem(RETURN_STORAGE_KEY, targetUrl); } catch {}
      const regPath = location.pathname.includes('/exam/') || location.pathname.includes('/register/')
        ? '../register/index.html'
        : 'register/index.html';
      location.href = `${regPath}?view=signup&return=${encodeURIComponent(targetUrl)}`;
    };

    const render = () => {
      const curSt = cachedStatus || st;
      const pInfo = curPlanInfo();
      const pricing = calcFinalPrice();
      const yearlySave = Math.max(0, planCfg.monthlyPrice * 12 - planCfg.yearlyPrice);
      const yearlyPerMo = Math.round(planCfg.yearlyPrice / 12);
      const leftSec = step === 'qr' ? Math.max(0, Math.ceil((qrExpiresAt - Date.now()) / 1000)) : planCfg.qrTtlSec;
      const qrExpired = step === 'qr' && leftSec <= 0;

      const statusHtml = curSt?.has_full_pass
        ? `<div class="ep30-status is-ok"><b>สถานะปัจจุบัน:</b> บัญชีนี้มีสิทธิ์เข้าใช้งานคลังข้อสอบเต็มรูปแบบแล้ว ${curSt.pass_source === 'active_course' ? '(สิทธิ์นักเรียนคอร์ส BioAre)' : `(คงเหลือ ${curSt.days_left} วัน)`}</div>`
        : curSt?.pending_order
        ? `<div class="ep30-status is-wait"><b>รอตรวจสอบหลักฐาน:</b> ได้รับรายการแจ้งโอน ฿${fmtBaht(curSt.pending_order.final_price)} แล้ว ทีมงานจะตรวจสอบและเปิดสิทธิ์ให้โดยเร็ว</div>`
        : opts.reason
        ? `<div class="ep30-status">${esc(opts.reason)}</div>`
        : '';

      const benefitsHtml = `
        <div class="ep30-summary">
          <div class="ep30-sum-title">สิทธิพิเศษสมาชิกคลังข้อสอบ BioAre</div>
          <div class="ep30-checks">
            <div class="ep30-check">${IC.check}<span>เข้าทำข้อสอบจริงได้ครบทุกชุด <b>1,000+ ข้อ</b> (A-Level · สอวน. · NETSAT ย้อนหลัง 14 ปีซ้อน)</span></div>
            <div class="ep30-check">${IC.check}<span>โหมดสุ่มฝึกแยกบท คละปี ระบุจำนวนข้อ และเฉลยทันทีทีละข้อ</span></div>
            <div class="ep30-check">${IC.check}<span>บันทึกสถิติคะแนน กราฟวิเคราะห์จุดแข็ง–จุดอ่อนรายบท และสมุดรวมข้อผิดอัตโนมัติ</span></div>
            <div class="ep30-check">${IC.check}<span>ถามน้อง <b>Mito AI</b> อธิบายโจทย์และวิเคราะห์ตัวเลือกเพิ่มเติมได้ไม่จำกัด</span></div>
            ${selectedPlan === 'yearly' ? `<div class="ep30-check">${IC.check}<span><b>พิเศษสมาชิกรายปี:</b> รับข้อสอบอัปเดตใหม่ตลอดทั้งปี ประหยัดกว่าสมัครรายเดือนถึง ฿${fmtBaht(yearlySave)}</span></div>` : ''}
          </div>
        </div>`;

      const selectStepHtml = `
        <div class="ep30-plans" role="radiogroup" aria-label="เลือกแพ็กเกจสมาชิก">
          <button type="button" class="ep30-plan ${selectedPlan === 'monthly' ? 'is-selected' : ''}" data-ep-plan="monthly">
            <div class="ep30-plan-top">
              <span class="ep30-plan-name">สมาชิกรายเดือน</span>
            </div>
            <div class="ep30-plan-price">
              <strong>฿${fmtBaht(planCfg.monthlyPrice)}</strong>
              <span>/ ${planCfg.monthlyDays} วัน</span>
            </div>
            <div class="ep30-plan-sub">เหมาะสำหรับช่วงก่อนสอบ<br>ชำระครั้งเดียว ไม่ต่ออายุอัตโนมัติ</div>
            <span class="ep30-plan-radio">${selectedPlan === 'monthly' ? IC.check : ''}</span>
          </button>

          <button type="button" class="ep30-plan ${selectedPlan === 'yearly' ? 'is-selected' : ''}" data-ep-plan="yearly">
            <div class="ep30-plan-top">
              <span class="ep30-plan-name">สมาชิกรายปี</span>
              <span class="ep30-plan-badge">คุ้มที่สุด</span>
            </div>
            <div class="ep30-plan-price">
              <strong>฿${fmtBaht(planCfg.yearlyPrice)}</strong>
              <span>/ ${planCfg.yearlyDays} วัน</span>
            </div>
            <div class="ep30-plan-sub"><span class="ep30-plan-old">ปกติ ฿${fmtBaht(planCfg.monthlyPrice * 12)}</span> · เฉลี่ย ฿${yearlyPerMo}/เดือน<br>ประหยัดกว่า 50% ใช้งานยาวตลอดปี</div>
            <span class="ep30-plan-radio">${selectedPlan === 'yearly' ? IC.check : ''}</span>
          </button>
        </div>

        ${benefitsHtml}

        ${
          isLoggedIn
            ? `<div class="ep30-coupon-box">
                <label class="ep30-coupon-lbl" for="epCouponInp">โค้ดส่วนลด (ถ้ามี)</label>
                <div class="ep30-coupon-row">
                  <input type="text" id="epCouponInp" class="ep30-inp is-code" value="${esc(appliedCoupon?.code || '')}" placeholder="กรอกโค้ดส่วนลด เช่น SAVE10" />
                  <button type="button" id="epApplyCoupon" class="ep30-btn">ใช้โค้ด</button>
                </div>
                <div id="epCouponMsg" class="ep30-msg ${appliedCoupon ? 'is-ok' : ''}">${appliedCoupon ? `ใช้โค้ด ${esc(appliedCoupon.code)} สำเร็จ · ยอดสุทธิ ฿${fmtBaht(pricing.final)}` : ''}</div>
              </div>`
            : `<div class="ep30-status"><b>ขั้นตอนถัดไป:</b> สมัครสมาชิกหรือเข้าสู่ระบบ BioAre ก่อน จากนั้นระบบจะพากลับมาหน้านี้เพื่อสร้าง QR ชำระเงินแพ็กเกจ <b>${esc(pInfo.label)}</b> ทันทีครับ</div>`
        }
        <div id="epBuyMsg" class="ep30-msg"></div>
      `;

      const qrStepHtml = `
        <div class="ep30-step-head">
          <button type="button" id="epBackSelect" class="ep30-btn" style="padding:7px 11px;font-size:12px">← เปลี่ยนแพ็กเกจ</button>
          <span style="font-size:12.5px;font-weight:700;color:#4a3d78">แพ็กเกจ${esc(pInfo.label)} · อ้างอิง ${esc(qrRef)}</span>
        </div>

        <div class="ep30-timer-box ${qrExpired ? 'is-exp' : leftSec <= 120 ? 'is-warn' : ''}" id="epTimerBox">
          <div class="ep30-timer-row">
            <span style="display:inline-flex;align-items:center;gap:6px">${IC.clock} ${qrExpired ? 'QR ชำระเงินนี้หมดเวลาแล้ว' : 'กรุณาสแกนชำระเงินภายในเวลาที่กำหนด'}</span>
            <span class="ep30-timer-clock" id="epQrClock">${fmtClock(leftSec)}</span>
          </div>
          <div class="ep30-timer-track"><div class="ep30-timer-fill" id="epQrFill" style="width:${Math.max(0, Math.min(100, (leftSec / planCfg.qrTtlSec) * 100))}%"></div></div>
        </div>

        <div class="ep30-qr-card">
          <div class="ep30-qr-banner">
            <span>THAI QR PAYMENT</span>
            <span>PromptPay</span>
          </div>
          <div class="ep30-qr-inner ${qrExpired ? 'is-expired' : ''}">
            <div class="ep30-qr-frame">
              <canvas id="epQrCanvas"></canvas>
            </div>
            <div class="ep30-qr-meta">
              <div class="ep30-qr-meta-row">
                <small>ชื่อบัญชีผู้รับเงิน</small>
                <b>${esc(planCfg.account_name)}</b>
              </div>
              <div class="ep30-qr-meta-row">
                <small>หมายเลขพร้อมเพย์</small>
                <b>${esc(maskPP(planCfg.promptpay_id))}</b>
              </div>
              <div class="ep30-qr-meta-row">
                <small>ยอดโอนสุทธิ${pricing.discount > 0 ? ` (ลดจาก ฿${fmtBaht(pricing.base)})` : ''}</small>
                <b class="ep30-qr-amt">${fmtBaht(pricing.final)} บาท</b>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:2px">
                <button type="button" id="epDlQr" class="ep30-btn" style="padding:6px 10px;font-size:11.8px">${IC.dl} บันทึก QR</button>
                <button type="button" id="epRegenQrInline" class="ep30-btn" style="padding:6px 10px;font-size:11.8px">${IC.refresh} สร้าง QR ใหม่</button>
              </div>
            </div>
            ${
              qrExpired
                ? `<div class="ep30-qr-exp-ov">
                    <div class="ep30-qr-exp-box">
                      <strong>QR ชำระเงินนี้หมดเวลาแล้ว</strong>
                      <small>เพื่อความปลอดภัย กรุณากดสร้าง QR ใหม่ก่อนโอนเงิน</small>
                      <button type="button" id="epRegenQrBtn" class="ep30-btn is-primary">${IC.refresh} สร้าง QR ใหม่ (${Math.round(planCfg.qrTtlSec / 60)} นาที)</button>
                    </div>
                  </div>`
                : ''
            }
          </div>
        </div>

        <div class="ep30-slip-zone">
          <label class="ep30-drop">
            <input type="file" id="epSlipInp" accept="image/*" ${qrExpired ? 'disabled' : ''} />
            ${
              slipDataUrl
                ? `<img src="${slipDataUrl}" class="ep30-slip-thumb" alt="สลิปโอนเงิน" />`
                : `<span class="ep30-drop-ic">${IC.upload}</span>`
            }
            <div class="ep30-drop-txt">
              <strong>${slipDataUrl ? 'แนบสลิปเรียบร้อยแล้ว (แตะเพื่อเปลี่ยนรูป)' : 'แนบหลักฐานการโอนเงิน (สลิป)'}</strong>
              <small>${slipFileName ? esc(slipFileName) : 'รองรับภาพหน้าจอสลิปจากทุกธนาคาร (JPG, PNG)'}</small>
            </div>
          </label>
          <input type="text" id="epOrderNote" class="ep30-inp" value="${esc(orderNote)}" placeholder="ชื่อเล่น หรือหมายเหตุเพิ่มเติม (ไม่บังคับ)" style="font-weight:500" />
          ${
            window.BIOARE_LOCAL_MODE
              ? `<label style="display:flex;align-items:center;gap:7px;font-size:12px;font-weight:600;color:#354c7c;cursor:pointer">
                  <input type="checkbox" id="epLocalInstant" ${localInstant ? 'checked' : ''} style="accent-color:#4e2ec0" />
                  โหมดทดสอบ Localhost: อนุมัติเปิดสิทธิ์ทันทีหลังส่งสลิป
                </label>`
              : ''
          }
        </div>
        <div id="epBuyMsg" class="ep30-msg"></div>
      `;

      const voucherBodyHtml = `
        <div class="ep30-summary" style="background:#ffffff">
          <div class="ep30-sum-title">ใช้รหัสเข้าใช้งานคลังข้อสอบ</div>
          <div class="ep30-sum-sub" style="line-height:1.6">
            กรอกรหัสสิทธิ์ที่ได้รับจากสถาบัน BioAre เพื่อเปิดใช้งานคลังข้อสอบได้ทันทีตามจำนวนวันที่กำหนดในรหัส
          </div>
          <div class="ep30-coupon-row" style="margin-top:4px">
            <input type="text" id="epVoucherInp" class="ep30-inp is-code" placeholder="กรอกรหัส เช่น BIOARE7" />
            <button type="button" id="epRedeemBtn" class="ep30-btn is-primary">ยืนยันรหัส</button>
          </div>
          <div id="epVoucherMsg" class="ep30-msg"></div>
        </div>
        ${
          window.BIOARE_LOCAL_MODE
            ? `<div class="ep30-sandbox-tip">
                <b>รหัสสำหรับทดสอบบน Localhost:</b><br>
                • รหัสเข้าใช้งานฟรี: <code>BIOARE7</code> (7 วัน), <code>VIP30</code> (30 วัน)<br>
                • โค้ดส่วนลด: <code>SAVE10</code> (ลด 10 บาท), <code>HALF50</code> (ลด 50%)<br>
                • จัดการรหัสและอนุมัติสลิปได้ที่ <a href="../manager/index.html" target="_blank" style="color:#4338ca;font-weight:700">Manager → ข้อสอบ</a>
              </div>`
            : ''
        }
      `;

      let footerHtml = '';
      if (activeTab === 'voucher') {
        footerHtml = `<div class="ep30-foot"><div class="ep30-foot-note">${IC.shield}<span>สิทธิ์จะถูกผูกเข้ากับบัญชีสมาชิกของคุณทันทีหลังยืนยันรหัส</span></div></div>`;
      } else if (!isLoggedIn) {
        const shortPlan = selectedPlan === 'yearly' ? 'รายปี' : 'รายเดือน';
        footerHtml = `
          <div class="ep30-foot">
            <button type="button" id="epGoSignupBtn" class="ep30-btn is-primary" style="width:100%;padding:12px 16px;font-size:14px">
              สมัครสมาชิก / เข้าสู่ระบบ · ${shortPlan} ฿${fmtBaht(pInfo.basePrice)} →
            </button>
            <div class="ep30-foot-note">${IC.shield}<span>สมัครเสร็จแล้ว ระบบจะพากลับมาเลือกแพ็กเกจและสร้าง QR อัตโนมัติ</span></div>
          </div>`;
      } else if (step === 'select') {
        footerHtml = `
          <div class="ep30-foot">
            <button type="button" id="epCreateQrBtn" class="ep30-btn is-primary" style="width:100%;padding:12px 16px;font-size:14px">
              ${pricing.final === 0 ? `ยืนยันเปิดสิทธิ์ฟรี (${pInfo.label})` : `สร้าง QR พร้อมเพย์ชำระเงิน (${fmtBaht(pricing.final)} บาท)`}
            </button>
            <div class="ep30-foot-note">${IC.shield}<span>QR พร้อมเพย์จำกัดเวลา ${Math.round(planCfg.qrTtlSec / 60)} นาที · นักเรียนคอร์สปัจจุบันเข้าใช้งานได้ฟรี</span></div>
          </div>`;
      } else {
        footerHtml = `
          <div class="ep30-foot">
            <button type="button" id="epSubmitOrder" class="ep30-btn is-primary" style="width:100%;padding:12px 16px;font-size:14px" ${qrExpired ? 'disabled' : ''}>
              ${qrExpired ? 'QR หมดเวลาแล้ว — กดสร้าง QR ใหม่ด้านบน' : `ส่งหลักฐานการโอนเงิน (${fmtBaht(pricing.final)} บาท)`}
            </button>
            <div class="ep30-foot-note">${IC.shield}<span>โอนเข้าบัญชีสถาบัน BioAre โดยตรง · ทีมงานตรวจสอบและเปิดสิทธิ์ให้รวดเร็ว</span></div>
          </div>`;
      }

      back.innerHTML = `
        <div class="ep30-dialog" role="dialog" aria-modal="true" aria-label="สมัครสมาชิกคลังข้อสอบ BioAre">
          <div class="ep30-head">
            <div class="ep30-brand">
              <span class="ep30-brand-mark"><img src="${logoPath}" alt="BioAre" /></span>
              <div class="ep30-brand-txt">
                <h3>สมาชิกคลังข้อสอบ BioAre</h3>
                <div class="ep30-trust-line">${IC.shield}<span>สถาบันกวดวิชา BioAre อย่างเป็นทางการ</span></div>
              </div>
            </div>
            <button type="button" class="ep30-close" id="epCloseBtn" aria-label="ปิดหน้าต่าง">${IC.close}</button>
          </div>
          <div class="ep30-body">
            ${statusHtml}
            <div class="ep30-tabs" role="tablist">
              <button type="button" class="ep30-tab ${activeTab === 'buy' ? 'is-on' : ''}" data-ep-tab="buy">เลือกแพ็กเกจสมาชิก</button>
              <button type="button" class="ep30-tab ${activeTab === 'voucher' ? 'is-on' : ''}" data-ep-tab="voucher">ใช้รหัสเข้าใช้งาน</button>
            </div>
            ${activeTab === 'buy' ? (step === 'qr' && isLoggedIn ? qrStepHtml : selectStepHtml) : voucherBodyHtml}
          </div>
          ${footerHtml}
        </div>
      `;

      back.querySelector('#epCloseBtn').onclick = close;
      back.onclick = (ev) => { if (ev.target === back) close(); };
      back.querySelectorAll('[data-ep-tab]').forEach((b) => {
        b.onclick = () => {
          activeTab = b.dataset.epTab;
          if (activeTab !== 'buy') clearQrTimer();
          render();
        };
      });

      if (activeTab === 'buy') {
        back.querySelectorAll('[data-ep-plan]').forEach((b) => {
          b.onclick = () => { selectedPlan = b.dataset.epPlan; render(); };
        });

        back.querySelector('#epGoSignupBtn')?.addEventListener('click', () => redirectToSignupThenReturn(selectedPlan));

        back.querySelector('#epApplyCoupon')?.addEventListener('click', async () => {
          const code = String(back.querySelector('#epCouponInp')?.value || '').trim();
          const m = back.querySelector('#epCouponMsg');
          if (!code) { appliedCoupon = null; render(); return; }
          try {
            const { auth } = await getSessionInfo();
            const headers = { 'Content-Type': 'application/json' };
            if (auth) headers.Authorization = auth;
            const res = await fetch(apiBase() + '/api/exam/pass/preview-coupon', {
              method: 'POST',
              headers,
              body: JSON.stringify({ code, plan: selectedPlan })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'โค้ดไม่ถูกต้อง');
            appliedCoupon = data;
            render();
          } catch (err) {
            appliedCoupon = null;
            if (m) { m.className = 'ep30-msg is-err'; m.textContent = err.message; }
          }
        });

        back.querySelector('#epCreateQrBtn')?.addEventListener('click', async () => {
          const p = calcFinalPrice();
          if (p.final === 0) {
            // Instant free unlock via 100% coupon
            const { auth } = await getSessionInfo();
            const m = back.querySelector('#epBuyMsg');
            try {
              const res = await fetch(apiBase() + '/api/exam/pass/checkout', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: auth },
                body: JSON.stringify({ plan: selectedPlan, coupon_code: appliedCoupon?.code || '', slip_data_url: '' })
              });
              const data = await res.json();
              if (!res.ok) throw new Error(data.error || 'ดำเนินการไม่สำเร็จ');
              if (data.pass) cachedStatus = data.pass;
              if (typeof opts.onUnlocked === 'function') opts.onUnlocked(cachedStatus);
              render();
            } catch (err) {
              if (m) { m.className = 'ep30-msg is-err'; m.textContent = err.message; }
            }
            return;
          }
          startFreshQrSession();
        });

        if (step === 'qr' && isLoggedIn) {
          const cv = back.querySelector('#epQrCanvas');
          if (cv && pricing.final > 0) {
            drawQrToCanvas(cv, buildPromptPayPayload(planCfg.promptpay_id, pricing.final));
          }
          back.querySelector('#epBackSelect')?.addEventListener('click', () => { clearQrTimer(); step = 'select'; render(); });
          back.querySelector('#epRegenQrBtn')?.addEventListener('click', startFreshQrSession);
          back.querySelector('#epRegenQrInline')?.addEventListener('click', startFreshQrSession);
          back.querySelector('#epDlQr')?.addEventListener('click', () => {
            const c = back.querySelector('#epQrCanvas');
            if (!c) return;
            const a = document.createElement('a');
            a.href = c.toDataURL('image/png');
            a.download = `BioAre-PromptPay-${selectedPlan}-${pricing.final}THB.png`;
            a.click();
          });
          back.querySelector('#epSlipInp')?.addEventListener('change', async (ev) => {
            const f = ev.target.files?.[0];
            if (!f) return;
            try {
              slipFileName = f.name;
              slipDataUrl = await compressSlip(f);
              render();
            } catch (e) {
              const m = back.querySelector('#epBuyMsg');
              if (m) { m.className = 'ep30-msg is-err'; m.textContent = e.message; }
            }
          });
          back.querySelector('#epOrderNote')?.addEventListener('input', (ev) => { orderNote = ev.target.value; });
          back.querySelector('#epLocalInstant')?.addEventListener('change', (ev) => { localInstant = ev.target.checked; });
          back.querySelector('#epSubmitOrder')?.addEventListener('click', async (ev) => {
            if (qrExpired) return;
            const btn = ev.currentTarget;
            const m = back.querySelector('#epBuyMsg');
            const { auth } = await getSessionInfo();
            if (!auth) return redirectToSignupThenReturn(selectedPlan);
            if (pricing.final > 0 && !slipDataUrl && !localInstant) {
              m.className = 'ep30-msg is-err';
              m.textContent = 'กรุณาแนบภาพสลิปโอนเงินก่อนกดส่งหลักฐานครับ';
              m.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
              return;
            }
            btn.disabled = true;
            m.className = 'ep30-msg is-info';
            m.textContent = 'กำลังบันทึกหลักฐานการชำระเงิน…';
            try {
              const res = await fetch(apiBase() + '/api/exam/pass/checkout', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: auth },
                body: JSON.stringify({
                  plan: selectedPlan,
                  qr_ref: qrRef,
                  coupon_code: appliedCoupon?.code || '',
                  slip_data_url: slipDataUrl,
                  note: back.querySelector('#epOrderNote')?.value || '',
                  local_instant_approve: localInstant
                })
              });
              const data = await res.json();
              if (!res.ok) throw new Error(data.error || 'ส่งข้อมูลไม่สำเร็จ');
              clearQrTimer();
              if (data.pass) cachedStatus = data.pass;
              m.className = 'ep30-msg is-ok';
              m.textContent = data.message || 'บันทึกข้อมูลเรียบร้อยแล้ว';
              step = 'select';
              if (typeof opts.onUnlocked === 'function') opts.onUnlocked(cachedStatus);
              setTimeout(render, 700);
            } catch (err) {
              btn.disabled = false;
              m.className = 'ep30-msg is-err';
              m.textContent = err.message;
            }
          });
        }
      } else {
        back.querySelector('#epRedeemBtn')?.addEventListener('click', async (ev) => {
          const btn = ev.currentTarget;
          const m = back.querySelector('#epVoucherMsg');
          const code = String(back.querySelector('#epVoucherInp')?.value || '').trim();
          const { auth } = await getSessionInfo();
          if (!auth) {
            m.className = 'ep30-msg is-err';
            m.innerHTML = 'กรุณาเข้าสู่ระบบสมาชิกก่อนใช้รหัสสิทธิ์ <button type="button" id="epVoucherGoLogin" style="margin-left:6px;border:0;background:transparent;color:#4e2ec0;font-weight:700;text-decoration:underline;cursor:pointer">เข้าสู่ระบบ / สมัครสมาชิก →</button>';
            back.querySelector('#epVoucherGoLogin')?.addEventListener('click', () => redirectToSignupThenReturn(selectedPlan));
            return;
          }
          if (!code) { m.className = 'ep30-msg is-err'; m.textContent = 'กรุณากรอกรหัสสิทธิ์ก่อนกดยืนยันครับ'; return; }
          btn.disabled = true;
          m.className = 'ep30-msg is-info';
          m.textContent = 'กำลังตรวจสอบรหัสสิทธิ์…';
          try {
            const res = await fetch(apiBase() + '/api/exam/pass/redeem', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Authorization: auth },
              body: JSON.stringify({ code })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'รหัสไม่ถูกต้อง');
            if (data.pass) cachedStatus = data.pass;
            m.className = 'ep30-msg is-ok';
            m.textContent = data.message || 'เปิดสิทธิ์เรียบร้อยแล้ว';
            if (typeof opts.onUnlocked === 'function') opts.onUnlocked(cachedStatus);
            setTimeout(render, 700);
          } catch (err) {
            btn.disabled = false;
            m.className = 'ep30-msg is-err';
            m.textContent = err.message;
          }
        });
      }
    };
    render();
  }

  window.BioExamPass30 = {
    fetchStatus,
    getCachedStatus: () => cachedStatus,
    getActiveCourses: () => cachedActiveCourses,
    renderStatusBarHtml,
    openModal,
    buildPromptPayPayload,
    drawQrToCanvas
  };
})();
