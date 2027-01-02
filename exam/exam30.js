/* ==========================================================================
   BioAre Exam Studio Client (v30.47) · True BioAre Ecosystem Visual Language
   - Real Student Profile Avatar + Greeting + Gamified Stats
   - BioAre 16:9 Illustrated Cover Exam Cards (.tile30 / .cover30 / .tutor30)
   - Official BioAre Student Admit Card & Rules Lobby
   - Distraction-Free Exam Room + Mobile Dock
   - Collectible Score Certificate with Student Avatar
   ========================================================================== */
(() => {
  'use strict';

  const esc = (v) =>
    String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const app = document.getElementById('ex30App');
  const userBar = document.getElementById('ex30UserBar');
  const zoomDlg = document.getElementById('ex30ZoomDlg');
  const zoomImg = document.getElementById('ex30ZoomImg');
  document.getElementById('ex30ZoomClose').onclick = () => zoomDlg.close();
  zoomDlg.onclick = (e) => { if (e.target === zoomDlg) zoomDlg.close(); };

  const GUEST_KEY = 'bioare_exam_guest_id30';
  const apiBase = () => String(window.BIOARE_EXAM_API || '').replace(/\/+$/, '') || location.origin;

  function resolveImg(raw, fallback) {
    const s = String(raw || '').trim();
    if (!s) return fallback;
    if (/^https?:\/\//i.test(s)) {
      const m = s.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i) || s.match(/drive\.google\.com\/open\?[^#]*id=([a-zA-Z0-9_-]+)/i);
      if (m && m[1]) return `https://drive.google.com/thumbnail?id=${encodeURIComponent(m[1])}&sz=w400`;
      return s;
    }
    if (s.startsWith('/website/')) return '..' + s;
    return s;
  }

  function toneOf(exam) {
    const t = String(exam.tutor_name || '') + ' ' + String(exam.subject || '');
    if (/พี่ต่อ|ฟิสิกส์|คณิต/.test(t)) return 'tor';
    if (/พี่เ[อเ]ม|พยาธิ/.test(t)) return 'emmy';
    if (/พี่ต้อง|เคมี/.test(t)) return 'tong';
    return 'ar';
  }

  function coverOf(exam) {
    if (exam.cover_url) return resolveImg(exam.cover_url, '../website/assets/course.webp');
    const tone = toneOf(exam);
    if (tone === 'tor') return '../website/subjects/tor.webp';
    if (tone === 'emmy') return '../website/subjects/emmy.webp';
    if (tone === 'tong') return '../website/subjects/tong.webp';
    if (/สอวน/.test(exam.exam_type || '')) return '../website/assets/books.webp';
    return '../website/assets/course.webp';
  }

  function tutorAvatarOf(exam) {
    if (exam.tutor_image) return resolveImg(exam.tutor_image, '../website/assets/mito.svg');
    const tone = toneOf(exam);
    if (tone === 'tor') return '../website/portraits/tor.webp';
    if (tone === 'emmy') return '../website/portraits/emmy.webp';
    if (tone === 'tong') return '../website/portraits/tong.webp';
    if (/พี่อาร์/.test(exam.tutor_name || '')) return '../website/assets/ar-profile.webp';
    return '../website/assets/mito.svg';
  }

  function getGuestId() {
    try {
      let id = localStorage.getItem(GUEST_KEY);
      if (!id) {
        id = 'gst-' + (crypto?.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36));
        localStorage.setItem(GUEST_KEY, id);
      }
      return id;
    } catch { return ''; }
  }

  let authUser = null;
  let studentProfile = { name: '', nick: '', avatar: '../website/assets/welcome.webp', code: '' };
  let accessToken = '';
  let catalog = [];
  let catalogYears = [];
  let catalogCategories = [];
  let historyData = null;
  let tab = 'catalog';
  let filters = { q: '', subject: '', type: '', year: '', sort: 'default' };
  let customCfg = {
    modePick: 'random_all', // 'random_all' | 'by_sets'
    subject: '',
    category: '',
    years: new Set(),
    selectedIds: new Set(),
    count: 10,
    durMode: 'auto', // 'auto' | 'custom'
    durationMinutes: 15,
    instantMode: false // false = timed exam, true = instant feedback per question
  };

  const CAT_ICONS = {
    'A-Level': '📘',
    'สอวน.': '🏅',
    'NETSAT': '⚡',
    'วิชาสามัญ': '📗',
    'PAT2': '🧪',
    'เข้า ม.4': '🎓',
    'เข้า ม.1': '🎒',
    'แยกบท / คละปี': '📚',
    'กลางภาค / ปลายภาค': '🏫'
  };
  const catIconOf = (c) => CAT_ICONS[c] || '📝';
  let activeSession = null;
  let timerHandle = null;
  let mobPaletteOpen = false;
  let passStatus = null;
  let solFilter = 'all';

  async function getFreshAccessToken(forceRefresh = false) {
    try {
      const sb = window.AreWarinAPI?.sb;
      if (!sb?.auth) return accessToken;
      if (forceRefresh && typeof sb.auth.refreshSession === 'function') {
        const { data } = await sb.auth.refreshSession();
        if (data?.session?.access_token) {
          accessToken = data.session.access_token;
          authUser = data.session.user || authUser;
          return accessToken;
        }
      }
      const { data } = await sb.auth.getSession();
      if (data?.session?.access_token) {
        accessToken = data.session.access_token;
        authUser = data.session.user || authUser;
      }
    } catch {}
    return accessToken;
  }

  async function apiFetch(path, opts = {}, _retried = false) {
    const tok = await getFreshAccessToken(false);
    const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
    if (tok) headers.Authorization = 'Bearer ' + tok;
    const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    const tm = ctrl ? setTimeout(() => ctrl.abort(), Number(opts.timeoutMs || 18000)) : null;
    let res;
    try {
      res = await fetch(apiBase() + path, { ...opts, headers, signal: ctrl ? ctrl.signal : undefined });
    } catch (e) {
      if (e && e.name === 'AbortError') throw new Error('การเชื่อมต่อช้าเกินไป กรุณากดรีเฟรชใหม่อีกครั้ง');
      throw e;
    } finally {
      if (tm) clearTimeout(tm);
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (!_retried && (res.status === 401 || data.code === 'SESSION_EXPIRED') && window.AreWarinAPI?.sb?.auth) {
        const refreshed = await getFreshAccessToken(true);
        if (refreshed) return apiFetch(path, opts, true);
      }
      throw Object.assign(new Error(data.error || `HTTP ${res.status}`), { data, status: res.status });
    }
    return data;
  }

  function fmtClock(sec) {
    const n = Math.max(0, Math.floor(sec));
    const h = Math.floor(n / 3600);
    const m = Math.floor((n % 3600) / 60);
    const s = n % 60;
    return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  async function loadAuth() {
    try {
      const sb = window.AreWarinAPI?.sb;
      if (!sb?.auth) return;
      if (typeof sb.auth.onAuthStateChange === 'function') {
        sb.auth.onAuthStateChange((_ev, session) => {
          if (session?.access_token) {
            accessToken = session.access_token;
            authUser = session.user || authUser;
          }
        });
      }
      const { data } = await sb.auth.getSession();
      authUser = data?.session?.user || null;
      accessToken = data?.session?.access_token || '';
      if (authUser) {
        const meta = authUser.user_metadata || {};
        let storedAv = '';
        try { if (authUser.id) storedAv = localStorage.getItem('bioare_avatar30_' + authUser.id) || ''; } catch {}
        const av = meta.avatar_url || meta.picture || meta.photo_url || storedAv || '';
        const nick = meta.nickname || meta.card_name || '';
        const full = meta.fullname || meta.full_name || meta.name || '';
        const code = meta.student_code || '';

        studentProfile = {
          name: full || nick || authUser.email || 'สมาชิก BioAre',
          nick: nick || full || 'สมาชิก BioAre',
          avatar: resolveImg(av, '../website/assets/welcome.webp'),
          code
        };

        userBar.innerHTML =
          `<a class="ex30-user-chip" href="../register/index.html#dashboard" title="โปรไฟล์ของฉัน">` +
            `<img src="${esc(studentProfile.avatar)}" alt="${esc(studentProfile.nick)}" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='../website/assets/welcome.webp'" />` +
            `<span>${esc(studentProfile.nick)}</span>` +
          `</a>` +
          `<a class="ex30-hdr-pill" href="../register/index.html#dashboard">ห้องเรียน ↗</a>`;

        const gid = localStorage.getItem(GUEST_KEY);
        if (gid) {
          apiFetch('/api/exam/claim-guest', { method: 'POST', body: JSON.stringify({ guest_id: gid }) })
            .then(() => localStorage.removeItem(GUEST_KEY))
            .catch(() => {});
        }
        // Preload history silently so hero shows real stats!
        apiFetch('/api/exam/history')
          .then((h) => {
            historyData = h;
            if (tab === 'catalog' && !activeSession && catalog.length) renderCatalog();
          })
          .catch(() => {});
      } else {
        userBar.innerHTML =
          `<a class="ex30-hdr-pill is-primary" href="../register/index.html?view=login&return=${encodeURIComponent(location.href)}">เข้าสู่ระบบ / LINE</a>`;
      }
    } catch {}
  }

  function formatPlusMilestone(n) {
    const v = Math.max(0, Math.floor(Number(n) || 0));
    if (v >= 1000) return `${(Math.floor(v / 100) * 100).toLocaleString('th-TH')}+`;
    if (v >= 100) return `${(Math.floor(v / 50) * 50).toLocaleString('th-TH')}+`;
    if (v >= 20) return `${(Math.floor(v / 10) * 10).toLocaleString('th-TH')}+`;
    return `${v.toLocaleString('th-TH')}`;
  }

  function extractYearsFromText(str) {
    const ms = String(str || '').match(/(?:25|26)\d{2}/g);
    if (!ms) return [];
    const nums = ms.map(Number).filter((n) => n >= 2500 && n <= 2699);
    if (nums.length === 2 && /[–\-~ถึง]/.test(String(str || '')) && nums[1] > nums[0] && nums[1] - nums[0] <= 25) {
      const span = [];
      for (let y = nums[0]; y <= nums[1]; y++) span.push(String(y));
      return span;
    }
    return nums.map(String);
  }

  const CATALOG_LOCAL_KEY = 'bioare_exam_catalog_cache_v2';
  const JUNK_CAT_RE = /(?:ดัดแปลง|ปรับถ้อยคำ|ปรับโจทย์|ปรับปรุง|แก้ไข|เพิ่มเติม|หมายเหตุ|เฉลย|ดูรูป|จากรูป|รูปที่|ตารางที่|ข้อความ|ใช้ข้อมูล|แบบฝึกหัด|ข้อที่|ตอนที่|ส่วนที่|ชุดที่|คำชี้แจง)/i;
  const isCleanCat = (c) => {
    const s = String(c || '').trim();
    return Boolean(s) && s.length <= 28 && !JUNK_CAT_RE.test(s);
  };

  function hydrateCatalogData(res) {
    catalog = (res.exams || []).sort((a, b) =>
      String(a.title || '').localeCompare(String(b.title || ''), 'th', { numeric: true })
    );
    const ySet = new Set(Array.isArray(res.available_years) ? res.available_years.map(String) : []);
    const cSet = new Set((Array.isArray(res.available_categories) ? res.available_categories.map(String) : []).filter(isCleanCat));
    catalog.forEach((x) => {
      if (Array.isArray(x.years) && x.years.length) {
        x.years.forEach((y) => y && ySet.add(String(y)));
      } else {
        const parsed = extractYearsFromText(x.year_summary || x.exam_year || '');
        if (parsed.length) {
          x._parsedYears = parsed;
          parsed.forEach((y) => ySet.add(y));
        }
      }
      if (Array.isArray(x.categories)) {
        x.categories = x.categories.filter(isCleanCat);
        x.categories.forEach((c) => c && cSet.add(String(c)));
      }
      if (x.exam_type && isCleanCat(x.exam_type)) cSet.add(String(x.exam_type));
    });
    catalogYears = [...ySet].filter((y) => /^(25|26)\d{2}$/.test(y)).sort((a, b) => Number(b) - Number(a));
    catalogCategories = [...cSet].filter(isCleanCat);
  }

  function tryLoadLocalCatalogCache() {
    try {
      const cached = JSON.parse(localStorage.getItem(CATALOG_LOCAL_KEY) || 'null');
      if (cached && Array.isArray(cached.exams) && cached.exams.length && Date.now() - Number(cached.ts || 0) < 15 * 60 * 1000) {
        hydrateCatalogData(cached);
        return true;
      }
    } catch {}
    return false;
  }

  async function loadCatalog() {
    const res = await apiFetch('/api/exam/catalog', { timeoutMs: 22000 });
    hydrateCatalogData(res);
    try {
      localStorage.setItem(CATALOG_LOCAL_KEY, JSON.stringify({ ts: Date.now(), exams: res.exams || [], available_years: res.available_years || [], available_categories: res.available_categories || [] }));
    } catch {}

    // Fallback smart NEW & Popular computation if backend didn't attach flags
    const hasApiFlags = catalog.some((x) => typeof x.is_new === 'boolean' || typeof x.is_popular === 'boolean');
    if (!hasApiFlags && catalog.length) {
      const nowMs = Date.now();
      const NEW_WIN = 14 * 86400 * 1000;
      const parseTs = (s) => {
        if (!s) return 0;
        const norm = String(s).includes('T') ? String(s) : String(s).replace(' ', 'T') + 'Z';
        const t = Date.parse(norm);
        return Number.isFinite(t) ? t : 0;
      };
      const recent = catalog
        .map((x) => ({ x, ts: parseTs(x.created_at || x.updated_at) }))
        .filter((o) => o.ts > 0 && nowMs - o.ts <= NEW_WIN)
        .sort((a, b) => b.ts - a.ts);
      const newLimit = recent.length > 4 ? 3 : recent.length;
      const newIds = new Set(recent.slice(0, newLimit).map((o) => o.x.id));
      const popIds = new Set(
        catalog
          .filter((x) => Number(x.popularity_score || x.attempt_count || 0) >= 5)
          .sort((a, b) => Number(b.popularity_score || b.attempt_count || 0) - Number(a.popularity_score || a.attempt_count || 0))
          .slice(0, 4)
          .map((x) => x.id)
      );
      catalog.forEach((x) => {
        x.is_new = newIds.has(x.id);
        x.is_popular = popIds.has(x.id);
      });
    }
  }

  // ================= 1. CATALOG VIEW (BioAre Signature Cards!) =================
  function renderCatalog() {
    clearInterval(timerHandle);
    mobPaletteOpen = false;
    const subjects = [...new Set(catalog.map((x) => x.subject).filter(Boolean))];
    const types = catalogCategories.length ? catalogCategories : [...new Set(catalog.map((x) => x.exam_type).filter(Boolean))];
    const years = catalogYears;

    const matchesCategory = (x, cat) => !cat || x.exam_type === cat || (Array.isArray(x.categories) && x.categories.includes(cat));
    const matchesYear = (x, yr) => {
      if (!yr) return true;
      if (x.exam_year === yr) return true;
      if (Array.isArray(x.years) && x.years.includes(yr)) return true;
      if (Array.isArray(x._parsedYears) && x._parsedYears.includes(yr)) return true;
      return String(x.exam_year || '').includes(yr);
    };

    const filtered = catalog.filter((x) => {
      if (filters.subject && x.subject !== filters.subject) return false;
      if (!matchesCategory(x, filters.type)) return false;
      if (!matchesYear(x, filters.year)) return false;
      if (filters.sort === 'new_only' && !x.is_new) return false;
      if (filters.sort === 'popular_only' && !x.is_popular) return false;
      if (filters.q) {
        const hay = [x.title, x.subject, x.exam_type, x.exam_year, x.year_summary, ...(x.years || []), ...(x.categories || []), x.topic, x.tutor_name].join(' ').toLowerCase();
        if (!hay.includes(filters.q.trim().toLowerCase())) return false;
      }
      return true;
    });

    const parseTs = (s) => {
      if (!s) return 0;
      const norm = String(s).includes('T') ? String(s) : String(s).replace(' ', 'T') + 'Z';
      const t = Date.parse(norm);
      return Number.isFinite(t) ? t : 0;
    };
    if (filters.sort === 'popular' || filters.sort === 'popular_only') {
      filtered.sort((a, b) => Number(b.popularity_score || b.total_hits || 0) - Number(a.popularity_score || a.total_hits || 0) || String(a.title || '').localeCompare(String(b.title || ''), 'th', { numeric: true }));
    } else if (filters.sort === 'newest' || filters.sort === 'new_only') {
      filtered.sort((a, b) => parseTs(b.created_at || b.updated_at) - parseTs(a.created_at || a.updated_at));
    }

    const catStripHtml = types.length
      ? `<div class="ex30-cat-strip" role="tablist" aria-label="หมวดหมู่ข้อสอบ">
          <button type="button" class="ex30-cat-pill ${!filters.type ? 'is-active' : ''}" data-ex-cat="">
            <span>✨ ทั้งหมด</span><b>${catalog.length}</b>
          </button>
          ${types
            .map((t) => {
              const cnt = catalog.filter((x) => matchesCategory(x, t)).length;
              return `<button type="button" class="ex30-cat-pill ${filters.type === t ? 'is-active' : ''}" data-ex-cat="${esc(t)}">
                <span>${catIconOf(t)} ${esc(t)}</span><b>${cnt}</b>
              </button>`;
            })
            .join('')}
        </div>`
      : '';

    const cardsHtml = filtered.length
      ? filtered
          .map((e) => {
            const tone = toneOf(e);
            const cov = coverOf(e);
            const tutAv = tutorAvatarOf(e);
            const isArt = !e.cover_url || /\/website\/(?:assets|subjects)\//.test(cov);
            const rightPill =
              e.access_mode === 'member_only'
                ? '<span class="ex30-badge-right is-mem">🔒 เฉพาะสมาชิก</span>'
                : e.access_mode === 'public_full'
                ? '<span class="ex30-badge-right">🎁 ฟรีทุกข้อ</span>'
                : authUser
                ? '<span class="ex30-badge-right is-mem">🪙 +15 เหรียญ</span>'
                : `<span class="ex30-badge-right">🎁 ฟรี ${e.preview_limit || 5} ข้อ</span>`;

            const yearLabel = e.year_summary || e.exam_year || '';
            const multiYearsRow =
              Array.isArray(e.years) && e.years.length > 1
                ? `<div class="ex30-card-years">${e.years.slice(0, 5).map((y) => `<span>ปี ${esc(y)}</span>`).join('')}${e.years.length > 5 ? `<span>+${e.years.length - 5} ปี</span>` : ''}</div>`
                : '';

            const flags = [];
            if (e.is_new) {
              flags.push('<span class="ex30-flag is-new"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z"/></svg>NEW</span>');
            }
            if (e.is_popular) {
              flags.push('<span class="ex30-flag is-pop"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c.6 3.5-1.5 5.6-3 7.2-1.8 1.9-2.8 3.6-2.8 6A5.8 5.8 0 0 0 12 21a5.8 5.8 0 0 0 5.8-5.8c0-3.3-1.8-5.8-3.6-7.7-.2 1.5-1 2.4-2 2.8.8-2.3.7-5.1-.2-8.3z"/></svg>ยอดนิยม</span>');
            }
            const flagsHtml = flags.length ? `<div class="ex30-cover-flags">${flags.join('')}</div>` : '';
            const totalHits = Number(e.total_hits || (Number(e.attempt_count || 0) + Number(e.view_count || 0)));

            return `
              <article class="tile30">
                <div class="cover30 ${tone}">
                  <img class="coverImg30 ${isArt ? 'is-fallback' : ''}" src="${esc(cov)}" alt="${esc(e.title)}" referrerpolicy="no-referrer" onerror="this.onerror=null;const m=this.src.match(/\\/d\\/([a-zA-Z0-9_-]+)/);if(m&&!this.dataset.fb){this.dataset.fb='1';this.src='https://drive.google.com/thumbnail?id='+m[1]+'&sz=w1200';return}this.src='../website/assets/course.webp';this.classList.add('is-fallback')" />
                  <span class="badge30 is-video">${catIconOf(e.exam_type)} ${esc(e.exam_type)}${yearLabel ? ' · ' + esc(yearLabel) : ''}</span>
                  ${rightPill}
                  ${flagsHtml}
                </div>
                <div class="cardBody30">
                  <div class="tutor30">
                    <span class="avatar30"><img src="${esc(tutAv)}" alt="${esc(e.tutor_name)}" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='../website/assets/mito.svg'" /></span>
                    <div class="tmeta30">
                      <b>${esc(e.tutor_name || 'BioAre')}</b>
                      <small>${esc(e.subject)} · ${esc(e.grade_level || 'ม.ปลาย')}</small>
                    </div>
                  </div>
                  <div class="title30">${esc(e.title)}</div>
                  ${e.topic ? `<p class="desc30">${esc(e.topic)}</p>` : ''}
                  ${multiYearsRow}
                </div>
                <div class="ex30-card-foot">
                  <div class="ex30-card-statrow">
                    <span>📝 ${Number(e.question_count || 0)} ข้อ</span>
                    <span>⏱ ${Number(e.duration_minutes || 60)} นาที</span>
                    ${totalHits > 0 ? `<span class="ex30-hits-stat">👥 ${totalHits.toLocaleString('th-TH')} ครั้ง</span>` : ''}
                  </div>
                  <button type="button" class="ex30-go-btn" data-open-brief="${esc(e.id)}">เข้าดูรายละเอียด &amp; เริ่มสอบ →</button>
                </div>
              </article>
            `;
          })
          .join('')
      : `<div class="ex30-loading" style="grid-column:1/-1">ไม่พบชุดข้อสอบที่ตรงกับเงื่อนไขที่เลือก</div>`;

    const attList = historyData?.attempts || [];
    const avgPct = attList.length ? Math.round(attList.reduce((s, a) => s + Number(a.percent || 0), 0) / attList.length) : null;

    const historySection = () => {
      if (!authUser) {
        return `<div class="ex30-loading">เข้าสู่ระบบสมาชิก BioAre เพื่อดูประวัติการสอบและจุดอ่อนรายบทครับ<br><br><a class="ex30-hdr-pill is-primary" href="../register/index.html?view=login&return=${encodeURIComponent(location.href)}">เข้าสู่ระบบ / LINE →</a></div>`;
      }
      const topics = historyData?.topic_stats || [];
      const topicHtml = topics.length
        ? `<div class="ex30-topic-bars"><h3 style="margin:0;font-size:15.5px">📊 จุดแข็ง–จุดอ่อนรายบทของน้อง${esc(studentProfile.nick)}</h3>${topics
            .map((t) => {
              const cls = t.accuracy_pct < 60 ? 'is-low' : t.accuracy_pct >= 80 ? 'is-hi' : '';
              return `<div class="ex30-tbar-row"><div class="ex30-tbar-head"><span>${esc(t.topic)} (${esc(t.subject)})</span><span>${t.total_correct}/${t.total_attempted} ข้อ (${t.accuracy_pct}%)</span></div><div class="ex30-tbar-track"><div class="ex30-tbar-fill ${cls}" style="width:${t.accuracy_pct}%"></div></div></div>`;
            })
            .join('')}</div>`
        : '';
      const totalAtt = attList.length;
      const avgPct = totalAtt ? Math.round(attList.reduce((s, a) => s + Number(a.percent || 0), 0) / totalAtt) : 0;
      const bestPct = totalAtt ? Math.round(Math.max(...attList.map((a) => Number(a.percent || 0)))) : 0;
      const totalQDone = topics.reduce((s, t) => s + Number(t.total_attempted || 0), 0) || attList.reduce((s, a) => s + Number(a.max_score || 0), 0);

      // 7-slot trend chart (matching Aurora Score Studio — zero empty void!)
      const recent7 = attList.slice(0, 7).reverse();
      const trendSlots = [];
      for (let i = 0; i < 7; i++) {
        const a = recent7[i];
        if (a) {
          const p = Math.max(0, Math.min(100, Math.round(Number(a.percent || 0))));
          const cls = p >= 80 ? 'is-hi' : p < 55 ? 'is-low' : '';
          trendSlots.push(`<div class="ex30-tcol" title="${esc(a.title)} · ${p}%"><div class="ex30-tslot"><div class="ex30-tbar ${cls}" style="height:${Math.max(12, p)}%"></div></div><span class="ex30-tlbl">${p}%</span></div>`);
        } else {
          trendSlots.push(`<div class="ex30-tcol is-ghost"><div class="ex30-tslot"></div><span class="ex30-tlbl">–</span></div>`);
        }
      }

      const summaryHtml = totalAtt
        ? `<div class="ex30-stat-strip">
            <div class="ex30-skpi"><span>สอบไปแล้ว</span><strong>${totalAtt} ครั้ง</strong></div>
            <div class="ex30-skpi is-accent"><span>คะแนนเฉลี่ย</span><strong>${avgPct}%</strong></div>
            <div class="ex30-skpi is-ok"><span>คะแนนสูงสุด</span><strong>${bestPct}%</strong></div>
            <div class="ex30-skpi"><span>ฝึกสะสม</span><strong>${totalQDone} ข้อ</strong></div>
          </div>`
        : '';

      const analyticsGrid = totalAtt
        ? `<div class="ex30-stat-grid2">
            <div class="ex30-topic-bars">
              <h3 style="margin:0;font-size:15px;color:#221842">📈 แนวโน้มคะแนน (7 รอบล่าสุด)</h3>
              <div class="ex30-tchart">${trendSlots.join('')}</div>
            </div>
            ${topicHtml || '<div class="ex30-topic-bars"><h3 style="margin:0;font-size:15px;color:#221842">🎯 จุดแข็ง–จุดอ่อนรายบท</h3><div style="font-size:13px;color:#74699c">ทำข้อสอบเพิ่มเพื่อวิเคราะห์รายบทครับ</div></div>'}
          </div>`
        : '';

      const wrongCnt = Number(historyData?.wrong_count || 0);
      const wrongBannerHtml =
        wrongCnt > 0
          ? `<div class="ex30-wrong-banner">
              <div>
                <strong>🔥 สมุดรวมข้อผิด · ค้างอยู่ ${wrongCnt} ข้อ</strong>
                <small>ระบบคัดเฉพาะข้อที่น้องเคยตอบพลาดมารวมให้ซ้อมซ้ำจนกว่าจะทำถูกทั้งหมด</small>
              </div>
              <button type="button" class="ex30-btn is-primary" data-wrong-drill="${Math.min(20, wrongCnt)}">🔥 ซ้อมแก้ข้อผิดทันที</button>
            </div>`
          : '';

      const attHtml = attList.length
        ? `<div class="ex30-hist-wrap">
            <h3 style="margin:0;font-size:15px;color:#221842">🕒 ประวัติการสอบล่าสุด (${totalAtt} รายการ)</h3>
            ${attList
              .map((a) => {
                const p = Math.round(Number(a.percent || 0));
                const mc = p >= 80 ? '#10b981' : p >= 55 ? '#6b49dc' : '#f43f5e';
                return `
              <article class="ex30-hist-card">
                <div class="ex30-hist-l">
                  <span class="ex30-hist-ring" style="--mp:${p}%;--mc:${mc}">${p}%</span>
                  <div class="ex30-hist-info">
                    <strong>${esc(a.title)}</strong>
                    <small>${esc(a.subject)}${a.chapter_name && a.chapter_name !== a.title ? ' · ' + esc(a.chapter_name) : ''} · ${esc((a.submitted_at || '').slice(0, 16).replace('T', ' '))}</small>
                  </div>
                </div>
                <div class="ex30-hist-acts">
                  <span class="ex30-hist-score ${p >= 80 ? 'is-ok' : p < 55 ? 'is-no' : ''}">${a.score} / ${a.max_score} คะแนน</span>
                  <button type="button" class="ex30-hist-revbtn" data-rev-attempt="${esc(a.id)}">📖 ดูเฉลย</button>
                </div>
              </article>`;
              })
              .join('')}
          </div>`
        : '<div class="ex30-loading">ยังไม่มีประวัติการสอบ — ลองเลือกชุดข้อสอบในแท็บ “คลังข้อสอบ” แล้วเริ่มเก็บสถิติได้เลยครับ!</div>';
      return `<div class="ex30-res-wrap">${wrongBannerHtml}${summaryHtml}${analyticsGrid}${attHtml}</div>`;
    };

    const totalBankQ = catalog.reduce((sum, x) => sum + Number(x.question_count || 0), 0);
    const plusBankLabel = formatPlusMilestone(totalBankQ);
    const minBankY = catalogYears.length ? catalogYears[catalogYears.length - 1] : '';
    const maxBankY = catalogYears.length ? catalogYears[0] : '';
    const yearSpanCnt = minBankY && maxBankY ? Number(maxBankY) - Number(minBankY) + 1 : 0;
    const yearSpanPill =
      minBankY && maxBankY && minBankY !== maxBankY
        ? `ตั้งแต่ปี ${minBankY} – ${maxBankY}${yearSpanCnt > 1 ? ` (${yearSpanCnt} ปีซ้อน)` : ''}`
        : maxBankY
        ? `อัปเดตปี ${maxBankY}`
        : '';

    const greetingName = authUser ? `สวัสดี น้อง${studentProfile.nick.replace(/^น้อง\s*/, '')} ✨` : 'ยินดีต้อนรับสู่สนามสอบ BioAre';
    const heroTierBadge = passStatus?.pass_source === 'active_course'
      ? '<span class="ex30-hero-tier is-course">🎓 นักเรียนคอร์ส BioAre · ฟรีทุกชุด</span>'
      : passStatus?.has_full_pass && (passStatus.pass_source === 'paid' || passStatus.pass_source === 'voucher')
      ? `<span class="ex30-hero-tier is-pass">👑 สมาชิก Exam Pass${passStatus.days_left ? ` · เหลือ ${passStatus.days_left} วัน` : ''}</span>`
      : authUser
      ? '<span class="ex30-hero-tier">✨ สมาชิก BioAre</span>'
      : '';
    app.innerHTML = `
      <section class="ex30-hero">
        <div class="ex30-hero-in">
          <div class="ex30-hero-who-row">
            <div class="ex30-hero-who">
              <img src="${esc(studentProfile.avatar)}" alt="" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='../website/assets/welcome.webp'" />
              <span>${esc(greetingName)}</span>
            </div>
            ${heroTierBadge}
          </div>
          <h1>คลังข้อสอบจับเวลา BioAre</h1>
          <p>ฝึกทำข้อสอบจริง A-Level · NETSAT · สอวน. พร้อมจับเวลา เฉลยละเอียด และวิเคราะห์บทที่ควรทบทวน</p>
          <div class="ex30-hero-kpis">
            <div class="ex30-hkpi is-hi">
              <strong>มากกว่า ${esc(plusBankLabel)} ข้อ</strong>
              <small>${totalBankQ.toLocaleString('th-TH')} ข้อจริง · ${catalog.length} ชุดพร้อมสอบ</small>
            </div>
            ${
              yearSpanPill
                ? `<div class="ex30-hkpi">
                    <strong>📅 ${esc(yearSpanPill)}</strong>
                    <small>รวมข้อสอบหลายปี อัปเดตอัตโนมัติ</small>
                  </div>`
                : ''
            }
          </div>
          <div class="ex30-hero-stats">
            ${authUser ? `<span>🎯 สอบแล้ว ${attList.length} รอบ${avgPct !== null ? ` · เฉลี่ย ${avgPct}%` : ''}</span>` : '<span>🎁 ทดลองทำฟรีทันที</span>'}
            <span>🪙 +15 เหรียญ/ชุด</span>
          </div>
        </div>
        <img class="ex30-hero-art" src="../website/assets/books.webp" alt="คลังข้อสอบ BioAre" />
      </section>

      ${window.BioExamPass30?.renderStatusBarHtml ? window.BioExamPass30.renderStatusBarHtml(passStatus) : ''}

      <div class="ex30-subswitch is-3" role="tablist">
        <button type="button" class="${tab === 'catalog' ? 'is-active' : ''}" data-ex-tab="catalog"><span>📝 คลังข้อสอบ</span><b>${catalog.length}</b></button>
        <button type="button" class="${tab === 'custom' ? 'is-active' : ''}" data-ex-tab="custom"><span>🎲 สุ่มฝึกทำเอง</span><em class="ex30-new-tag">NEW</em></button>
        <button type="button" class="${tab === 'history' ? 'is-active' : ''}" data-ex-tab="history"><span>📊 สถิติของฉัน</span><b>${attList.length}</b></button>
      </div>

      ${
        tab === 'history'
          ? historySection()
          : tab === 'custom'
          ? renderCustomBuilderHtml(subjects)
          : `
        ${catStripHtml}
        <section class="ex30-filters">
          <div class="ex30-filter-top">
            <input type="search" class="ex30-filter-search" id="ex30Q" value="${esc(filters.q)}" placeholder="🔍 ค้นหาชื่อชุดข้อสอบ เรื่อง ปี พ.ศ. หรือติวเตอร์..." />
            <div class="ex30-filter-selects is-3">
              <select id="ex30Type"><option value="">ทุกหมวดหมู่ข้อสอบ</option>${types.map((t) => `<option value="${esc(t)}" ${filters.type === t ? 'selected' : ''}>${catIconOf(t)} ${esc(t)}</option>`).join('')}</select>
              <select id="ex30Year"><option value="">ทุกปี พ.ศ.</option>${years.map((y) => `<option value="${esc(y)}" ${filters.year === y ? 'selected' : ''}>ปี ${esc(y)}</option>`).join('')}</select>
              <select id="ex30Sort">
                <option value="default" ${filters.sort === 'default' ? 'selected' : ''}>เรียงตามบทเรียน</option>
                <option value="popular" ${filters.sort === 'popular' ? 'selected' : ''}>ยอดนิยมมากสุด</option>
                <option value="newest" ${filters.sort === 'newest' ? 'selected' : ''}>มาใหม่ล่าสุด</option>
                <option value="popular_only" ${filters.sort === 'popular_only' ? 'selected' : ''}>เฉพาะยอดนิยม</option>
                <option value="new_only" ${filters.sort === 'new_only' ? 'selected' : ''}>เฉพาะข้อสอบใหม่ (NEW)</option>
              </select>
            </div>
          </div>
          <div class="ex30-chips">
            <button type="button" class="ex30-chip-btn ${!filters.subject ? 'is-active' : ''}" data-ex-subj="">ทุกวิชา</button>
            ${subjects.map((s) => `<button type="button" class="ex30-chip-btn ${filters.subject === s ? 'is-active' : ''}" data-ex-subj="${esc(s)}">${esc(s)}</button>`).join('')}
          </div>
        </section>
        <section class="tiles30">${cardsHtml}</section>
      `
      }
    `;

    app.querySelectorAll('[data-ex-tab]').forEach((b) => {
      b.onclick = async () => {
        tab = b.dataset.exTab;
        if (tab === 'history' && authUser && !historyData) {
          app.innerHTML = '<div class="ex30-loading">กำลังโหลดสถิติการสอบ…</div>';
          try { historyData = await apiFetch('/api/exam/history'); } catch {}
        }
        renderCatalog();
      };
    });
    const qInp = document.getElementById('ex30Q');
    if (qInp) qInp.oninput = (e) => { filters.q = e.target.value; renderCatalog(); const el = document.getElementById('ex30Q'); el?.focus(); el?.setSelectionRange(el.value.length, el.value.length); };
    document.getElementById('ex30Type')?.addEventListener('change', (e) => { filters.type = e.target.value; renderCatalog(); });
    document.getElementById('ex30Year')?.addEventListener('change', (e) => { filters.year = e.target.value; renderCatalog(); });
    document.getElementById('ex30Sort')?.addEventListener('change', (e) => { filters.sort = e.target.value; renderCatalog(); });
    app.querySelectorAll('[data-ex-cat]').forEach((b) => { b.onclick = () => { filters.type = b.dataset.exCat; renderCatalog(); }; });
    app.querySelectorAll('[data-ex-subj]').forEach((b) => { b.onclick = () => { filters.subject = b.dataset.exSubj; renderCatalog(); }; });
    app.querySelectorAll('[data-open-brief]').forEach((b) => {
      b.onclick = () => {
        const exam = catalog.find((x) => x.id === b.dataset.openBrief);
        if (exam) renderBriefing(exam);
      };
    });
    app.querySelectorAll('[data-rev-attempt]').forEach((b) => {
      b.onclick = () => openReviewAttempt(b.dataset.revAttempt);
    });
    app.querySelectorAll('[data-wrong-drill]').forEach((b) => {
      b.onclick = () => startWrongBankDrill(Number(b.dataset.wrongDrill || 20));
    });
    app.querySelectorAll('[data-ep-open]').forEach((b) => {
      b.onclick = () => {
        window.BioExamPass30?.openModal({
          tab: b.dataset.epOpen,
          onUnlocked: (st) => { passStatus = st; renderCatalog(); },
          onClose: (st) => { if (st) { passStatus = st; renderCatalog(); } }
        });
      };
    });
    if (tab === 'custom') bindCustomBuilderEvents();
  }

  // ================= 1.5 SMART PRACTICE BUILDER (RANDOM MIXED / CUSTOM SETS / CUSTOM COUNT) =================
  function renderCustomBuilderHtml(subjects) {
    const availSets = catalog.filter((x) => !customCfg.subject || x.subject === customCfg.subject);
    const chosenSets = customCfg.modePick === 'by_sets'
      ? availSets.filter((x) => customCfg.selectedIds.has(x.id))
      : availSets;
    const maxAvail = chosenSets.reduce((s, x) => s + Number(x.question_count || 0), 0);
    const guestCap = authUser ? maxAvail : Math.min(5, maxAvail);
    const effectiveCount = Math.max(1, Math.min(Number(customCfg.count || 10), Math.max(1, guestCap)));
    const estMin = customCfg.durMode === 'auto' ? Math.max(5, Math.ceil(effectiveCount * 1.5)) : Math.max(1, Number(customCfg.durationMinutes || 15));

    const wrongBankCnt = Number(historyData?.wrong_count || 0);
    const wrongDrillBanner =
      authUser && wrongBankCnt > 0
        ? `<div class="ex30-wrong-banner">
            <div>
              <strong>🔥 สมุดรวมข้อที่เคยทำผิด · มี ${wrongBankCnt} ข้อรอซ้อมแก้</strong>
              <small>กดครั้งเดียวดึงเฉพาะข้อที่เคยพลาดมาซ้อมซ้ำจนกว่าจะทำถูกทั้งหมด</small>
            </div>
            <button type="button" class="ex30-btn is-primary" data-wrong-drill="${Math.min(20, wrongBankCnt)}">🔥 ซ้อมแก้ข้อผิด (${Math.min(20, wrongBankCnt)} ข้อ)</button>
          </div>`
        : '';

    return `
      <section class="ex30-custom-wrap">
        ${wrongDrillBanner}
        <div class="ex30-custom-card">
          <div class="ex30-custom-head">
            <div>
              <span class="ex30-custom-kicker">✦ SMART PRACTICE GENERATOR</span>
              <h2>จัดชุดฝึกทำข้อสอบเอง · สุ่มคละเรื่องได้ตามใจ</h2>
              <p>อยากสุ่มคละทุกบทเหมือนสอบสนามจริง หรือเจาะจงเฉพาะเรื่องแล้วเลือกจำนวนข้อที่อยากฝึก จัดชุดแล้วเริ่มจับเวลาได้ทันที</p>
            </div>
          </div>

          <div class="ex30-cm-modes">
            <button type="button" class="ex30-cm-mode ${customCfg.modePick === 'random_all' ? 'is-on' : ''}" data-cm-mode="random_all">
              <span class="ex30-cm-ic">🎲</span>
              <div>
                <strong>สุ่มคละทุกเรื่อง</strong>
                <small>สุ่มหยิบโจทย์คละข้ามบท/ข้ามชุด (${availSets.reduce((s, x) => s + Number(x.question_count || 0), 0)} ข้อในคลัง)</small>
              </div>
            </button>
            <button type="button" class="ex30-cm-mode ${customCfg.modePick === 'by_sets' ? 'is-on' : ''}" data-cm-mode="by_sets">
              <span class="ex30-cm-ic">🎯</span>
              <div>
                <strong>เลือกเรื่อง / ชุดข้อสอบเอง</strong>
                <small>ติ๊กเลือก 1 เรื่อง หรือหลายเรื่องรวมกัน แล้วระบุจำนวนข้อที่อยากทำ</small>
              </div>
            </button>
          </div>

          ${subjects.length > 1 ? `
          <div class="ex30-cm-sec">
            <label class="ex30-cm-lbl">เลือกวิชา</label>
            <div class="ex30-chips">
              <button type="button" class="ex30-chip-btn ${!customCfg.subject ? 'is-active' : ''}" data-cm-subj="">ทุกวิชา</button>
              ${subjects.map((s) => `<button type="button" class="ex30-chip-btn ${customCfg.subject === s ? 'is-active' : ''}" data-cm-subj="${esc(s)}">${esc(s)}</button>`).join('')}
            </div>
          </div>` : ''}

          ${catalogCategories.length > 1 ? `
          <div class="ex30-cm-sec">
            <label class="ex30-cm-lbl">หมวดหมู่ / สนามสอบ</label>
            <div class="ex30-chips">
              <button type="button" class="ex30-chip-btn ${!customCfg.category ? 'is-active' : ''}" data-cm-cat="">✨ ทุกหมวด</button>
              ${catalogCategories.map((c) => `<button type="button" class="ex30-chip-btn ${customCfg.category === c ? 'is-active' : ''}" data-cm-cat="${esc(c)}">${catIconOf(c)} ${esc(c)}</button>`).join('')}
            </div>
          </div>` : ''}

          ${catalogYears.length > 0 ? `
          <div class="ex30-cm-sec">
            <label class="ex30-cm-lbl">เลือกปี พ.ศ. เฉพาะที่อยากฝึก <small style="font-weight:500;color:#786e9c">(เลือกได้หลายปี · เว้นว่าง = คละทุกปี)</small></label>
            <div class="ex30-chips">
              <button type="button" class="ex30-chip-btn ${customCfg.years.size === 0 ? 'is-active' : ''}" data-cm-yr="">ทุกปี (${catalogYears.length} ปี)</button>
              ${catalogYears.map((y) => `<button type="button" class="ex30-chip-btn ${customCfg.years.has(y) ? 'is-active' : ''}" data-cm-yr="${esc(y)}">ปี ${esc(y)}</button>`).join('')}
            </div>
          </div>` : ''}

          ${customCfg.modePick === 'by_sets' ? `
          <div class="ex30-cm-sec">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
              <label class="ex30-cm-lbl">เลือกเรื่อง / ชุดข้อสอบที่ต้องการฝึก (เลือกแล้ว ${chosenSets.length} ชุด · ${maxAvail} ข้อ)</label>
              <div style="display:flex;gap:6px">
                <button type="button" class="ex30-chip-btn" id="ex30CmSelAll">เลือกทั้งหมด</button>
                <button type="button" class="ex30-chip-btn" id="ex30CmClear">ล้างที่เลือก</button>
              </div>
            </div>
            <div class="ex30-cm-setlist">
              ${availSets.map((ex) => {
                const picked = customCfg.selectedIds.has(ex.id);
                return `
                  <label class="ex30-cm-setrow ${picked ? 'is-on' : ''}">
                    <input type="checkbox" data-cm-set="${esc(ex.id)}" ${picked ? 'checked' : ''} />
                    <div style="min-width:0;flex:1">
                      <strong>${esc(ex.title)}</strong>
                      <small>${esc(ex.subject)}${ex.exam_type ? ' · ' + esc(ex.exam_type) : ''}${ex.topic ? ' · ' + esc(ex.topic) : ''}</small>
                    </div>
                    <span class="ex30-cm-qcnt">${Number(ex.question_count || 0)} ข้อ</span>
                  </label>`;
              }).join('')}
            </div>
          </div>` : ''}

          <div class="ex30-cm-grid2">
            <div class="ex30-cm-sec">
              <label class="ex30-cm-lbl">จำนวนข้อที่อยากทำ ${maxAvail ? `(มีทั้งหมด ${maxAvail} ข้อ)` : ''}</label>
              <div class="ex30-cm-pills">
                ${[5, 10, 15, 20, 30].map((n) => `<button type="button" class="ex30-cm-pill ${Number(customCfg.count) === n ? 'is-on' : ''}" data-cm-cnt="${n}">${n} ข้อ</button>`).join('')}
                ${maxAvail > 0 ? `<button type="button" class="ex30-cm-pill ${Number(customCfg.count) >= maxAvail ? 'is-on' : ''}" data-cm-cnt="${maxAvail}">ทั้งหมด (${maxAvail})</button>` : ''}
              </div>
              <div class="ex30-cm-custom-inp">
                <span>หรือพิมพ์จำนวนข้อเอง:</span>
                <input type="number" id="ex30CmCountInp" min="1" max="${Math.max(1, maxAvail || 200)}" value="${esc(customCfg.count)}" />
                <span>ข้อ</span>
              </div>
            </div>

            <div class="ex30-cm-sec">
              <label class="ex30-cm-lbl">เวลาในการทำข้อสอบ</label>
              <div class="ex30-cm-pills">
                <button type="button" class="ex30-cm-pill ${customCfg.durMode === 'auto' ? 'is-on' : ''}" data-cm-dur="auto">อัตโนมัติ (~${Math.max(5, Math.ceil(effectiveCount * 1.5))} นาที)</button>
                ${[10, 20, 30, 60].map((m) => `<button type="button" class="ex30-cm-pill ${customCfg.durMode === 'custom' && Number(customCfg.durationMinutes) === m ? 'is-on' : ''}" data-cm-dur="${m}">${m} นาที</button>`).join('')}
              </div>
              <div class="ex30-cm-custom-inp">
                <span>หรือระบุเวลาเอง:</span>
                <input type="number" id="ex30CmDurInp" min="1" max="300" value="${esc(estMin)}" />
                <span>นาที</span>
              </div>
            </div>
          </div>

          <div class="ex30-cm-sec">
            <label class="ex30-cm-lbl">รูปแบบการตรวจคำตอบ</label>
            <div class="ex30-cm-modes">
              <button type="button" class="ex30-cm-mode ${!customCfg.instantMode ? 'is-on' : ''}" data-cm-inst="0">
                <span class="ex30-cm-ic">⏱</span>
                <div>
                  <strong>โหมดสนามจริง (จับเวลา)</strong>
                  <small>ทำจนครบชุดแล้วค่อยส่งตรวจคะแนนและดูเฉลยละเอียดทั้งหมด</small>
                </div>
              </button>
              <button type="button" class="ex30-cm-mode ${customCfg.instantMode ? 'is-on' : ''}" data-cm-inst="1">
                <span class="ex30-cm-ic">💡</span>
                <div>
                  <strong>โหมดซ้อมสบาย (เฉลยทันทีทีละข้อ)</strong>
                  <small>กดตรวจคำตอบข้อไหนรู้ผล + อ่านคำอธิบายทันที ไม่ต้องรอจบชุด</small>
                </div>
              </button>
            </div>
          </div>

          ${!authUser ? `<div class="ex30-cm-guest-note">🎁 บุคคลภายนอกทดลองสุ่มทำฟรีได้สูงสุด <b>5 ข้อ/รอบ</b> · <a href="../register/index.html?view=login&return=${encodeURIComponent(location.href)}">เข้าสู่ระบบ LINE</a> เพื่อสุ่มทำได้ไม่จำกัดจำนวนข้อฟรี!</div>` : ''}

          <div class="ex30-cm-foot">
            <div class="ex30-cm-summary">
              <strong>พร้อมสุ่ม ${maxAvail ? effectiveCount : 0} ข้อ · ${customCfg.instantMode ? '💡 โหมดเฉลยทันที' : `⏱ จับเวลา ${estMin} นาที`}</strong>
              <small>${customCfg.modePick === 'random_all' ? 'คละโจทย์จากทุกชุดที่เปิดอยู่' : chosenSets.length ? 'จาก ' + chosenSets.length + ' เรื่องที่เลือก · วิเคราะห์จุดอ่อนแยกตามเรื่องให้หลังสอบ' : 'กรุณาติ๊กเลือกอย่างน้อย 1 เรื่องด้านบน'}</small>
            </div>
            <button type="button" class="ex30-btn is-primary ex30-cm-go" id="ex30CmStartBtn" ${!maxAvail ? 'disabled' : ''}>🚀 สุ่มข้อสอบ &amp; เริ่มทำเลย</button>
          </div>
        </div>
      </section>
    `;
  }

  function bindCustomBuilderEvents() {
    app.querySelectorAll('[data-cm-mode]').forEach((b) => {
      b.onclick = () => { customCfg.modePick = b.dataset.cmMode; renderCatalog(); };
    });
    app.querySelectorAll('[data-cm-subj]').forEach((b) => {
      b.onclick = () => { customCfg.subject = b.dataset.cmSubj; renderCatalog(); };
    });
    app.querySelectorAll('[data-cm-cat]').forEach((b) => {
      b.onclick = () => { customCfg.category = b.dataset.cmCat; renderCatalog(); };
    });
    app.querySelectorAll('[data-cm-yr]').forEach((b) => {
      b.onclick = () => {
        const y = b.dataset.cmYr;
        if (!y) customCfg.years.clear();
        else if (customCfg.years.has(y)) customCfg.years.delete(y);
        else customCfg.years.add(y);
        renderCatalog();
      };
    });
    app.querySelectorAll('[data-cm-set]').forEach((cb) => {
      cb.onchange = () => {
        if (cb.checked) customCfg.selectedIds.add(cb.dataset.cmSet);
        else customCfg.selectedIds.delete(cb.dataset.cmSet);
        renderCatalog();
      };
    });
    document.getElementById('ex30CmSelAll')?.addEventListener('click', () => {
      catalog.filter((x) => !customCfg.subject || x.subject === customCfg.subject).forEach((x) => customCfg.selectedIds.add(x.id));
      renderCatalog();
    });
    document.getElementById('ex30CmClear')?.addEventListener('click', () => {
      customCfg.selectedIds.clear();
      renderCatalog();
    });
    app.querySelectorAll('[data-cm-cnt]').forEach((b) => {
      b.onclick = () => { customCfg.count = Number(b.dataset.cmCnt) || 10; renderCatalog(); };
    });
    document.getElementById('ex30CmCountInp')?.addEventListener('change', (e) => {
      customCfg.count = Math.max(1, Math.min(200, Math.floor(Number(e.target.value) || 10)));
      renderCatalog();
    });
    app.querySelectorAll('[data-cm-dur]').forEach((b) => {
      b.onclick = () => {
        if (b.dataset.cmDur === 'auto') customCfg.durMode = 'auto';
        else { customCfg.durMode = 'custom'; customCfg.durationMinutes = Number(b.dataset.cmDur) || 15; }
        renderCatalog();
      };
    });
    document.getElementById('ex30CmDurInp')?.addEventListener('change', (e) => {
      customCfg.durMode = 'custom';
      customCfg.durationMinutes = Math.max(1, Math.min(300, Math.floor(Number(e.target.value) || 15)));
      renderCatalog();
    });
    app.querySelectorAll('[data-cm-inst]').forEach((b) => {
      b.onclick = () => { customCfg.instantMode = b.dataset.cmInst === '1'; renderCatalog(); };
    });
    document.getElementById('ex30CmStartBtn')?.addEventListener('click', () => {
      startCustomExam({
        mode_pick: customCfg.modePick,
        subject: customCfg.subject,
        category: customCfg.category,
        years: [...customCfg.years],
        exam_ids: [...customCfg.selectedIds],
        count: customCfg.count,
        duration_minutes: customCfg.durMode === 'auto' ? 0 : customCfg.durationMinutes,
        instant_mode: customCfg.instantMode
      });
    });
  }

  async function startWrongBankDrill(count = 20) {
    app.innerHTML = '<div class="ex30-loading">🔥 กำลังดึงข้อสอบที่น้องเคยทำผิดมาจัดชุดซ้อมเฉพาะตัว…</div>';
    try {
      const data = await apiFetch('/api/exam/wrong-bank/start', {
        method: 'POST',
        body: JSON.stringify({ count })
      });
      beginSession({ ...data, instant_mode: customCfg.instantMode });
    } catch (err) {
      if (err.data?.requires_login) {
        location.href = '../register/index.html?view=login&return=' + encodeURIComponent(location.href);
        return;
      }
      app.innerHTML = `<div class="ex30-loading" style="color:#4a2da0">${esc(err.message)}<br><br><button type="button" class="ex30-btn" id="ex30BackCat">← กลับคลังข้อสอบ</button></div>`;
      document.getElementById('ex30BackCat').onclick = renderCatalog;
    }
  }

  async function openReviewAttempt(attemptId) {
    app.innerHTML = '<div class="ex30-loading">📖 กำลังโหลดเฉลยละเอียดย้อนหลัง…</div>';
    try {
      const res = await apiFetch(`/api/exam/attempt?id=${encodeURIComponent(attemptId)}`);
      const fakeSession = {
        attempt_id: res.attempt_id,
        exam: res.exam || { id: '', title: 'ชุดข้อสอบ BioAre', subject: 'ชีววิทยา' },
        mode: res.mode || 'full',
        total_in_set: (res.questions || []).length || res.max_score || 0,
        questions: res.questions || [],
        durSec: res.duration_sec || 0,
        isHistoryReview: true
      };
      solFilter = 'all';
      renderResult(fakeSession, res);
      window.scrollTo(0, 0);
    } catch (err) {
      app.innerHTML = `<div class="ex30-loading" style="color:#be123c">${esc(err.message)}<br><br><button type="button" class="ex30-btn" id="ex30BackCat">← กลับสถิติของฉัน</button></div>`;
      document.getElementById('ex30BackCat').onclick = () => { tab = 'history'; renderCatalog(); };
    }
  }

  async function startCustomExam(payload) {
    app.innerHTML = '<div class="ex30-loading">🎲 กำลังสุ่มจัดชุดข้อสอบเฉพาะสำหรับน้อง…</div>';
    try {
      const data = await apiFetch('/api/exam/custom/start', {
        method: 'POST',
        body: JSON.stringify({ ...payload, guest_id: authUser ? '' : getGuestId() })
      });
      if (data.guest_id) try { localStorage.setItem(GUEST_KEY, data.guest_id); } catch {}
      beginSession({ ...data, instant_mode: Boolean(payload.instant_mode) });
    } catch (err) {
      if (err.data?.requires_login) {
        location.href = '../register/index.html?view=login&return=' + encodeURIComponent(location.href);
        return;
      }
      app.innerHTML = `<div class="ex30-loading" style="color:#be123c">${esc(err.message)}<br><br><button type="button" class="ex30-btn" id="ex30BackCat">← กลับไปตั้งค่าใหม่</button></div>`;
      document.getElementById('ex30BackCat').onclick = renderCatalog;
    }
  }

  // ================= 2. BIOARE STUDENT ADMIT CARD & RULES LOBBY =================
  function renderBriefing(exam) {
    clearInterval(timerHandle);
    // Fire-and-forget view hit counter for real "ยอดนิยม" ranking
    if (exam?.id) {
      exam.view_count = Number(exam.view_count || 0) + 1;
      exam.total_hits = Number(exam.total_hits || 0) + 1;
      exam.popularity_score = Number(exam.popularity_score || 0) + 1;
      fetch(apiBase() + '/api/exam/hit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ exam_id: exam.id })
      }).catch(() => {});
    }
    const tone = toneOf(exam);
    const cov = coverOf(exam);
    const tutAv = tutorAvatarOf(exam);
    const needPassUnlock = Boolean(passStatus?.require_pass_for_bank && !passStatus?.has_full_pass);
    const isGuestPreview = (!authUser && exam.access_mode === 'public_preview') || (needPassUnlock && exam.access_mode !== 'public_full');
    const isMemberLocked = !authUser && exam.access_mode === 'member_only';
    const qCountShow = isGuestPreview ? `${exam.preview_limit || 5} / ${exam.question_count} ข้อ` : `${exam.question_count} ข้อ`;

    const hasPhotoCov = Boolean(exam.cover_url && !/\/website\/(?:assets|subjects)\//.test(cov));
    app.innerHTML = `
      <div class="ex30-admit-wrap">
        <article class="ex30-admit">
          <div class="ex30-admit-cover ${tone}">
            <img class="ex30-ac-img ${hasPhotoCov ? 'is-photo' : ''}" src="${esc(cov)}" alt="${esc(exam.title)}" referrerpolicy="no-referrer" onerror="this.onerror=null;const m=this.src.match(/\\/d\\/([a-zA-Z0-9_-]+)/);if(m&&!this.dataset.fb){this.dataset.fb='1';this.src='https://drive.google.com/thumbnail?id='+m[1]+'&sz=w1200';return}this.src='../website/assets/course.webp';this.classList.remove('is-photo')" />
            <div class="ex30-admit-cover-top">
              <span class="badge30 is-video" style="position:static">📝 ${esc(exam.exam_type)}${exam.exam_year ? ' ' + esc(exam.exam_year) : ''} · ${esc(exam.subject)}</span>
              <button type="button" class="d30-close" id="ex30BriefClose" aria-label="กลับคลังข้อสอบ">×</button>
            </div>
          </div>

          <div class="ex30-admit-body">
            <div>
              <h2 class="d30-title">${esc(exam.title)}</h2>
              ${exam.topic ? `<p style="margin:4px 0 0;font-size:13.5px;color:#685f8c">📖 ${esc(exam.topic)}</p>` : ''}
            </div>

            <div class="ex30-examinee-strip">
              <div class="ex30-examinee-l">
                <img src="${esc(studentProfile.avatar)}" alt="" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='../website/assets/welcome.webp'" />
                <div>
                  <small>ผู้เข้าสอบ (บัตรเข้าห้องสอบ)</small>
                  <b>${esc(authUser ? studentProfile.name : 'โหมดทดลองสอบ (บุคคลภายนอก)')}</b>
                </div>
              </div>
              <div class="tutor30">
                <span class="avatar30" style="width:36px;height:36px"><img src="${esc(tutAv)}" alt="" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='../website/assets/mito.svg'" /></span>
                <div class="tmeta30"><b>${esc(exam.tutor_name || 'BioAre')}</b><small>ผู้ออกข้อสอบ</small></div>
              </div>
            </div>

            <div class="ex30-brief-stats">
              <div class="ex30-bstat"><span>จำนวนข้อสอบ</span><strong>${esc(qCountShow)}</strong></div>
              <div class="ex30-bstat"><span>เวลาที่ใช้สอบ</span><strong>${Number(exam.duration_minutes || 60)} นาที</strong></div>
              <div class="ex30-bstat"><span>โบนัสสมาชิก</span><strong>${authUser ? '🪙 +15 เหรียญ' : isGuestPreview ? '🎁 ฟรีบางส่วน' : '🔒 สมาชิก'}</strong></div>
            </div>

            <section class="ex30-rules-box">
              <h3>📋 กติกาและคำชี้แจงก่อนเข้าห้องสอบ</h3>
              <ul class="ex30-rule-list">
                <li><span class="ex30-rule-num">1</span><span>ระบบจะเริ่ม <b>นับเวลาถอยหลังทันที</b> เมื่อกดปุ่มเริ่มสอบ และจะส่งคำตอบอัตโนมัติเมื่อครบเวลา</span></li>
                <li><span class="ex30-rule-num">2</span><span>สามารถย้อนกลับแก้ไขคำตอบ หรือกด <b>🚩 ปักหมุดทบทวน</b> ข้อที่ยังไม่มั่นใจได้ตลอดเวลา</span></li>
                <li><span class="ex30-rule-num">3</span><span>แตะที่รูปภาพในข้อสอบเพื่อ <b>ขยายเต็มจอ</b> ดูกราฟและรายละเอียดได้ชัดเจน</span></li>
                <li><span class="ex30-rule-num">4</span><span>ส่งข้อสอบแล้วรับ <b>ใบประกาศคะแนน · กราฟวิเคราะห์จุดอ่อนรายบท · เฉลยละเอียดทุกข้อ</b> ทันที</span></li>
                ${isGuestPreview ? `<li><span class="ex30-rule-num">5</span><span>บุคคลภายนอกทดลองทำได้ฟรี <b>${exam.preview_limit || 5} ข้อแรก</b> และล็อกอิน LINE เพื่อทำต่อให้ครบทุกข้อได้โดยคำตอบไม่หาย</span></li>` : ''}
              </ul>
            </section>

            <div class="ex30-mito-cheer">
              <img src="../website/assets/welcome.webp" alt="น้อง Mito" />
              <span>“หายใจเข้าลึกๆ อ่านโจทย์ให้ครบทุกคำนะ น้องไมโทเป็นกำลังใจให้เต็มที่เลยครับ!”</span>
            </div>

            ${
              !isMemberLocked && authUser && Number(exam.question_count || 0) > 5
                ? `<div class="ex30-brief-pick">
                    <small>🎯 เลือกรูปแบบจำนวนข้อสำหรับเรื่องนี้</small>
                    <div class="ex30-cm-pills">
                      <button type="button" class="ex30-cm-pill is-on" data-bp-cnt="all">ทำครบทั้งชุด (${exam.question_count} ข้อ)</button>
                      ${[5, 10, 15, 20].filter((n) => n < Number(exam.question_count)).map((n) => `<button type="button" class="ex30-cm-pill" data-bp-cnt="${n}">🎲 สุ่มฝึก ${n} ข้อ</button>`).join('')}
                      <span class="ex30-bp-custom"><input type="number" id="ex30BpCustomCnt" min="1" max="${exam.question_count}" placeholder="ระบุข้อ" /> ข้อ</span>
                    </div>
                  </div>`
                : ''
            }

            ${
              isMemberLocked
                ? `<div class="ex30-guest-cta">
                    <div><strong>🔒 ชุดข้อสอบนี้เฉพาะสมาชิก BioAre</strong><div style="font-size:13px;opacity:.92;margin-top:2px">เข้าสู่ระบบด้วย LINE เพื่อทำฟรีครบทุกข้อ</div></div>
                    <a href="../register/index.html?view=login&return=${encodeURIComponent(location.href)}">เข้าสู่ระบบเลย →</a>
                  </div>`
                : `
                  ${
                    needPassUnlock
                      ? `<div class="ep30-bar" style="margin-top:2px">
                          <div class="ep30-bar-l">
                            <div class="ep30-bar-txt">
                              <div class="ep30-bar-top">
                                <strong>ทดลองทำฟรี ${exam.preview_limit || 5} ข้อแรก</strong>
                                <span class="ep30-bar-price-tag">สมาชิกรายเดือน ${passStatus?.plan?.price_thb || 49} บาท / ${passStatus?.plan?.duration_days || 30} วัน</span>
                              </div>
                              <small>ทำครบทั้ง ${exam.question_count} ข้อและทุกชุดในคลัง · นักเรียนคอร์สปัจจุบันเข้าใช้งานฟรีอัตโนมัติ</small>
                            </div>
                          </div>
                          <div class="ep30-bar-r">
                            <button type="button" class="ep30-btn" id="ex30BriefVoucher">ใช้รหัสสิทธิ์</button>
                            <button type="button" class="ep30-btn is-primary" id="ex30BriefUnlock">สมัครสมาชิกรายเดือน</button>
                          </div>
                        </div>`
                      : ''
                  }
                  <label class="ex30-ready-check">
                    <input type="checkbox" id="ex30AgreeRules" checked />
                    <span>ฉันอ่านกติกาครบถ้วน และพร้อมเริ่มจับเวลาทำข้อสอบแล้ว</span>
                  </label>
                  <div class="ex30-brief-acts">
                    <button type="button" class="ex30-btn" id="ex30BriefBack">← เปลี่ยนชุดข้อสอบ</button>
                    <button type="button" class="ex30-btn is-primary" id="ex30BriefStart">${needPassUnlock ? `🎁 ทดลองทำฟรี ${exam.preview_limit || 5} ข้อแรก` : '🚀 เริ่มจับเวลาทำข้อสอบเลย'}</button>
                  </div>`
            }
          </div>
        </article>
      </div>
    `;

    let briefPickCount = 'all';
    app.querySelectorAll('[data-bp-cnt]').forEach((b) => {
      b.onclick = () => {
        briefPickCount = b.dataset.bpCnt;
        app.querySelectorAll('[data-bp-cnt]').forEach((x) => x.classList.toggle('is-on', x === b));
        const ci = document.getElementById('ex30BpCustomCnt');
        if (ci) ci.value = '';
        const sb = document.getElementById('ex30BriefStart');
        if (sb) sb.textContent = briefPickCount === 'all' ? '🚀 เริ่มจับเวลาทำข้อสอบเลย' : `🎲 สุ่ม ${briefPickCount} ข้อ & เริ่มทำเลย`;
      };
    });
    document.getElementById('ex30BpCustomCnt')?.addEventListener('input', (e) => {
      const n = Math.floor(Number(e.target.value) || 0);
      if (n >= 1 && n < Number(exam.question_count || 0)) {
        briefPickCount = String(n);
        app.querySelectorAll('[data-bp-cnt]').forEach((x) => x.classList.remove('is-on'));
        const sb = document.getElementById('ex30BriefStart');
        if (sb) sb.textContent = `🎲 สุ่ม ${n} ข้อ & เริ่มทำเลย`;
      } else {
        briefPickCount = 'all';
      }
    });

    document.getElementById('ex30BriefClose').onclick = renderCatalog;
    document.getElementById('ex30BriefBack')?.addEventListener('click', renderCatalog);
    document.getElementById('ex30BriefUnlock')?.addEventListener('click', () => {
      window.BioExamPass30?.openModal({
        tab: 'buy',
        reason: `ปลดล็อกชุด "${exam.title}" ครบทั้ง ${exam.question_count} ข้อ และทุกชุดในคลัง`,
        onUnlocked: (st) => { passStatus = st; renderBriefing(exam); }
      });
    });
    document.getElementById('ex30BriefVoucher')?.addEventListener('click', () => {
      window.BioExamPass30?.openModal({
        tab: 'voucher',
        onUnlocked: (st) => { passStatus = st; renderBriefing(exam); }
      });
    });
    const agreeCb = document.getElementById('ex30AgreeRules');
    const startBtn = document.getElementById('ex30BriefStart');
    if (agreeCb && startBtn) {
      agreeCb.onchange = () => { startBtn.disabled = !agreeCb.checked; };
      startBtn.onclick = () => {
        if (needPassUnlock && briefPickCount !== 'all' && Number(briefPickCount) > Number(exam.preview_limit || 5)) {
          window.BioExamPass30?.openModal({
            tab: 'buy',
            reason: `ต้องการทำเกิน ${exam.preview_limit || 5} ข้อ — ปลดล็อกด้วย Exam Pass ฿${passStatus?.plan?.price_thb || 49} หรือกรอกรหัสฟรี`,
            onUnlocked: (st) => { passStatus = st; renderBriefing(exam); }
          });
          return;
        }
        if (briefPickCount !== 'all' && Number(briefPickCount) > 0) {
          startCustomExam({ mode_pick: 'by_sets', exam_ids: [exam.id], count: Number(briefPickCount), duration_minutes: 0 });
        } else {
          startExam(exam.id, needPassUnlock ? Number(exam.preview_limit || 5) : 0);
        }
      };
    }
    window.scrollTo(0, 0);
  }

  async function startExam(examId, previewCap = 0) {
    app.innerHTML = '<div class="ex30-loading">กำลังเปิดกระดาษข้อสอบและเริ่มจับเวลา…</div>';
    try {
      const data = await apiFetch('/api/exam/start', {
        method: 'POST',
        body: JSON.stringify({ exam_id: examId, guest_id: authUser ? '' : getGuestId() })
      });
      if (data.guest_id) try { localStorage.setItem(GUEST_KEY, data.guest_id); } catch {}
      if (previewCap > 0 && Array.isArray(data.questions) && data.questions.length > previewCap) {
        data.questions = data.questions.slice(0, previewCap);
        data.is_pass_preview = true;
      }
      beginSession(data);
    } catch (err) {
      if (err.data?.requires_login) {
        location.href = '../register/index.html?view=login&return=' + encodeURIComponent(location.href);
        return;
      }
      app.innerHTML = `<div class="ex30-loading" style="color:#be123c">${esc(err.message)}<br><br><button type="button" class="ex30-btn" id="ex30BackCat">← กลับคลังข้อสอบ</button></div>`;
      document.getElementById('ex30BackCat').onclick = renderCatalog;
    }
  }

  function renderAssignmentBriefing(assignId, info) {
    const a = info.assignment || {};
    const subs = info.my_submissions || { count: 0, best_percent: null };
    const durMin = Number(a.duration_minutes || 60);
    const qCnt = Number(a.question_count || 10);
    const passPct = Number(a.pass_percent || 60);
    const isShuffle = a.group_mode === 'shuffle_unique';
    const isInstant = Boolean(a.instant_mode);
    const targetStr = Array.isArray(a.target_labels) && a.target_labels.length ? a.target_labels.join(', ') : '';
    const dueLabel = (() => {
      if (!a.due_at) return 'ไม่จำกัดวันส่ง';
      const dt = new Date(String(a.due_at).includes('T') ? a.due_at : a.due_at + 'T23:59:59+07:00');
      return Number.isFinite(+dt) ? dt.toLocaleDateString('th-TH', { dateStyle: 'medium' }) : a.due_at;
    })();

    app.innerHTML = `
      <section class="ex30-card" style="max-width:680px;margin:18px auto;padding:26px 22px;border-radius:26px;background:linear-gradient(180deg,#ffffff 0%,#faf8ff 100%);border:1.5px solid #e6defc;box-shadow:0 18px 46px rgba(91,65,199,.10)">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:12px">
          <span style="display:inline-flex;align-items:center;gap:6px;padding:5px 12px;border-radius:999px;background:#efeaff;color:#5b3ec0;font-size:12px;font-weight:800">
            📋 ใบงาน / การบ้านข้อสอบ · มอบหมายโดย ${esc(a.tutor_name || 'ติวเตอร์ BioAre')}
          </span>
          ${targetStr ? `<span style="display:inline-flex;align-items:center;gap:5px;padding:5px 11px;border-radius:999px;background:#ecfdf5;color:#047857;border:1px solid #a7f3d0;font-size:12px;font-weight:700">👥 ${esc(targetStr)}</span>` : ''}
        </div>

        <h1 style="margin:0 0 14px;font-size:clamp(20px,3vw,26px);line-height:1.32;color:#211a42;font-weight:800">${esc(a.title || 'ใบงานข้อสอบ')}</h1>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin-bottom:16px">
          <div style="padding:12px 13px;border-radius:16px;background:#fff;border:1px solid #e9e3fa">
            <div style="font-size:11.5px;color:#766c9e;font-weight:600">จำนวนข้อสอบ</div>
            <div style="font-size:18px;font-weight:800;color:#2b2352;margin-top:2px">${qCnt} ข้อ</div>
          </div>
          <div style="padding:12px 13px;border-radius:16px;background:#fff;border:1px solid #e9e3fa">
            <div style="font-size:11.5px;color:#766c9e;font-weight:600">เวลาในการทำ</div>
            <div style="font-size:18px;font-weight:800;color:#5b3ec0;margin-top:2px">${durMin} นาที</div>
          </div>
          <div style="padding:12px 13px;border-radius:16px;background:#fff;border:1px solid #e9e3fa">
            <div style="font-size:11.5px;color:#766c9e;font-weight:600">เกณฑ์ผ่าน</div>
            <div style="font-size:18px;font-weight:800;color:#059669;margin-top:2px">≥ ${passPct}%</div>
          </div>
          <div style="padding:12px 13px;border-radius:16px;background:#fff;border:1px solid #e9e3fa">
            <div style="font-size:11.5px;color:#766c9e;font-weight:600">กำหนดส่ง</div>
            <div style="font-size:15px;font-weight:800;color:#b45309;margin-top:4px">${esc(dueLabel)}</div>
          </div>
        </div>

        ${
          a.note
            ? `<div style="padding:13px 15px;border-radius:16px;background:#fffbeb;border:1px solid #fde68a;color:#78350f;font-size:13.5px;line-height:1.65;margin-bottom:14px">
                <strong style="display:block;margin-bottom:3px;color:#92400e">💬 ข้อความเพิ่มเติมจากติวเตอร์:</strong>
                ${esc(a.note)}
              </div>`
            : ''
        }

        ${
          subs.count > 0
            ? `<div style="padding:10px 14px;border-radius:14px;background:#ecfdf5;border:1px solid #a7f3d0;color:#065f46;font-size:13px;font-weight:700;margin-bottom:14px">
                ✓ คุณเคยส่งใบงานนี้แล้ว ${subs.count} ครั้ง${subs.best_percent !== null ? ` · คะแนนสูงสุด ${Number(subs.best_percent).toFixed(0)}%` : ''} (สามารถทำซ้ำเพื่อทบทวนได้)
              </div>`
            : ''
        }

        <div style="padding:16px 18px;border-radius:18px;background:#fff;border:1.5px solid #e6defc;margin-bottom:18px">
          <div style="font-weight:800;font-size:14.5px;color:#2b2352;margin-bottom:10px">📌 คำชี้แจงก่อนเริ่มทำข้อสอบ (อ่านให้ครบก่อนกดเริ่ม)</div>
          <ol style="margin:0;padding-left:20px;color:#4a416e;font-size:13.5px;line-height:1.78;display:grid;gap:6px">
            <li><b>การเริ่มจับเวลา:</b> นาฬิกาจะเริ่มนับถอยหลัง <b>${durMin} นาที</b> ทันทีเมื่อกดปุ่ม <b>“เริ่มทำข้อสอบตอนนี้”</b> และเมื่อหมดเวลาระบบจะส่งคำตอบให้โดยอัตโนมัติ</li>
            <li><b>รูปแบบชุดโจทย์:</b> ${isShuffle ? 'ระบบจะสุ่มลำดับและชุดข้อสอบเฉพาะของนักเรียนแต่ละคน' : 'นักเรียนทุกคนในกลุ่มจะได้โจทย์ชุดเดียวกัน เพื่อใช้ทบทวนและเฉลยร่วมกันในคาบเรียน'}</li>
            <li><b>การตรวจและเฉลย:</b> ${isInstant ? 'แสดงผลถูก–ผิดและคำอธิบายเฉลยทีละข้อทันทีหลังเลือกคำตอบ' : 'ระบบจะตรวจคะแนนทันทีหลังกดส่งข้อสอบ พร้อมแสดงเฉลยละเอียดและสรุปจุดที่ควรทบทวน'}</li>
            <li><b>การส่งงานเข้าระบบติวเตอร์:</b> เมื่อกดส่งข้อสอบเรียบร้อยแล้ว ผลคะแนนจะถูกส่งไปยังบัญชีติวเตอร์โดยอัตโนมัติ กรุณาตรวจสอบคำตอบให้ครบทั้ง ${qCnt} ข้อก่อนกดยืนยันส่งครับ</li>
          </ol>
        </div>

        <div style="display:flex;gap:10px;justify-content:space-between;align-items:center;flex-wrap:wrap">
          <button type="button" class="ex30-btn" id="ex30BriefBack">← กลับคลังข้อสอบ</button>
          <button type="button" class="ex30-btn is-primary" id="ex30BriefStart" style="padding:12px 24px;font-size:15px">
            🚀 รับทราบคำชี้แจง · เริ่มทำข้อสอบตอนนี้ →
          </button>
        </div>
      </section>
    `;

    document.getElementById('ex30BriefBack')?.addEventListener('click', () => {
      history.replaceState({}, '', location.pathname);
      loadCatalog().then(renderCatalog);
    });
    document.getElementById('ex30BriefStart')?.addEventListener('click', async (ev) => {
      const btn = ev.currentTarget;
      btn.disabled = true;
      btn.textContent = 'กำลังเตรียมชุดข้อสอบและเริ่มจับเวลา…';
      try {
        const data = await apiFetch('/api/exam/assignments/start', {
          method: 'POST',
          body: JSON.stringify({ assignment_id: assignId, guest_id: authUser ? '' : getGuestId() })
        });
        beginSession(data);
      } catch (err) {
        btn.disabled = false;
        btn.textContent = '🚀 รับทราบคำชี้แจง · เริ่มทำข้อสอบตอนนี้ →';
        alert('เริ่มทำข้อสอบไม่สำเร็จ: ' + (err?.message || 'กรุณาลองใหม่'));
      }
    });
  }

  async function startAssignment(assignId) {
    app.innerHTML = '<div class="ex30-loading">กำลังตรวจสอบสิทธิ์และโหลดคำชี้แจงใบงานจากติวเตอร์…</div>';
    try {
      const info = await apiFetch('/api/exam/assignments/start', {
        method: 'POST',
        body: JSON.stringify({ assignment_id: assignId, preview_only: true, guest_id: authUser ? '' : getGuestId() })
      });
      if (info && info.preview && info.assignment) {
        renderAssignmentBriefing(assignId, info);
        return;
      }
      beginSession(info);
    } catch (err) {
      const d = err.data || {};
      const loginHref = '../register/index.html?view=login&return=' + encodeURIComponent(location.href);
      const targetStr = Array.isArray(d.target_labels) && d.target_labels.length ? d.target_labels.join(', ') : '';
      if (d.requires_login || err.status === 401) {
        app.innerHTML = `
          <section class="ex30-card" style="max-width:560px;margin:24px auto;text-align:center;padding:30px 24px;border-radius:24px">
            <div style="font-size:38px;margin-bottom:8px">🔒</div>
            <h2 style="margin:0 0 8px;color:#292348">การบ้านข้อสอบนี้จำกัดสิทธิ์เฉพาะนักเรียนในกลุ่ม</h2>
            ${d.assignment_title ? `<div style="font-weight:800;color:#5b3ec0;margin-bottom:6px">📝 ${esc(d.assignment_title)}</div>` : ''}
            ${targetStr ? `<div style="display:inline-block;padding:5px 12px;border-radius:999px;background:#f2edff;color:#5b3ec0;font-size:12.5px;font-weight:700;margin-bottom:12px">กลุ่มเป้าหมาย: ${esc(targetStr)}</div>` : ''}
            <p style="margin:0 0 18px;color:#685f94;font-size:14px;line-height:1.65">กรุณาเข้าสู่ระบบสมาชิก BioAre เพื่อยืนยันตัวตนว่าเป็นสมาชิกในกลุ่มที่ได้รับมอบหมาย จากนั้นระบบจะพาเข้าทำข้อสอบให้อัตโนมัติครับ</p>
            <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
              <a class="ex30-btn is-primary" href="${loginHref}">เข้าสู่ระบบเพื่อยืนยันสิทธิ์ทำข้อสอบ →</a>
              <button type="button" class="ex30-btn" id="ex30BackCat">← กลับคลังข้อสอบ</button>
            </div>
          </section>`;
        document.getElementById('ex30BackCat')?.addEventListener('click', () => { loadCatalog().then(renderCatalog); });
        return;
      }
      if (err.status === 403 || d.code === 'ASSIGNMENT_FORBIDDEN') {
        app.innerHTML = `
          <section class="ex30-card" style="max-width:560px;margin:24px auto;text-align:center;padding:30px 24px;border-radius:24px;border:1.5px solid #fbc6d8;background:#fffafd">
            <div style="font-size:38px;margin-bottom:8px">🚫</div>
            <h2 style="margin:0 0 8px;color:#9f1239">ไม่มีสิทธิ์เข้าทำใบงานนี้</h2>
            ${d.assignment_title ? `<div style="font-weight:800;color:#292348;margin-bottom:6px">📝 ${esc(d.assignment_title)}</div>` : ''}
            ${targetStr ? `<div style="display:inline-block;padding:5px 12px;border-radius:999px;background:#fff0f5;color:#be123c;font-size:12.5px;font-weight:700;margin-bottom:12px">จำกัดสิทธิ์เฉพาะ: ${esc(targetStr)}</div>` : ''}
            <p style="margin:0 0 18px;color:#6b5568;font-size:14px;line-height:1.65">${esc(err.message)}</p>
            <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
              <button type="button" class="ex30-btn is-primary" id="ex30SwitchAccBtn">สลับบัญชีเข้าสู่ระบบใหม่</button>
              <button type="button" class="ex30-btn" id="ex30BackCat">← กลับคลังข้อสอบ</button>
            </div>
          </section>`;
        document.getElementById('ex30SwitchAccBtn')?.addEventListener('click', async () => {
          try { await window.AreWarinAPI?.sb?.auth?.signOut(); } catch {}
          location.href = loginHref;
        });
        document.getElementById('ex30BackCat')?.addEventListener('click', () => { loadCatalog().then(renderCatalog); });
        return;
      }
      app.innerHTML = `<div class="ex30-loading" style="color:#be123c">${esc(err.message)}<br><br><button type="button" class="ex30-btn" id="ex30BackCat">← กลับคลังข้อสอบ</button></div>`;
      document.getElementById('ex30BackCat').onclick = () => { loadCatalog().then(renderCatalog); };
    }
  }

  async function startChapterQuiz(quizId) {
    app.innerHTML = '<div class="ex30-loading">กำลังเปิดแบบทดสอบท้ายบท…</div>';
    try {
      const data = await apiFetch('/api/exam/chapter-quiz/start', {
        method: 'POST',
        body: JSON.stringify({ quiz_id: quizId })
      });
      beginSession(data);
    } catch (err) {
      if (err.data?.requires_login) {
        location.href = '../register/index.html?view=login&return=' + encodeURIComponent(location.href);
        return;
      }
      app.innerHTML = `<div class="ex30-loading" style="color:#be123c">${esc(err.message)}<br><br><a class="ex30-btn" href="../register/videos.html">← กลับหน้าวิดีโอคอร์ส</a></div>`;
    }
  }

  function beginSession(data) {
    mobPaletteOpen = false;
    activeSession = {
      attempt_id: data.attempt_id,
      submit_token: data.submit_token || '',
      exam: data.exam,
      mode: data.mode,
      instantMode: Boolean(data.instant_mode),
      instantResults: {},
      total_in_set: data.total_in_set || data.questions.length,
      questions: data.questions || [],
      answers: {},
      flagged: new Set(),
      curIdx: 0,
      startedAtMs: Date.now(),
      expiresAtMs: Date.parse(data.expires_at) || Date.now() + (data.duration_minutes || 60) * 60000
    };
    renderExamRoom();
    window.scrollTo(0, 0);
    clearInterval(timerHandle);
    timerHandle = setInterval(() => {
      if (!activeSession) return clearInterval(timerHandle);
      const left = Math.max(0, Math.ceil((activeSession.expiresAtMs - Date.now()) / 1000));
      const clockStr = fmtClock(left);
      const tEl = document.getElementById('ex30TimerVal');
      const rEl = document.getElementById('ex30RevTimer');
      const box = document.getElementById('ex30TimerBox');
      if (tEl) tEl.textContent = clockStr;
      if (rEl) rEl.textContent = clockStr;
      if (box) {
        box.classList.toggle('is-warn', left <= 300 && left > 60);
        box.classList.toggle('is-danger', left <= 60);
      }
      if (left <= 0) {
        clearInterval(timerHandle);
        closeSubmitReviewModal();
        submitExam(true);
      }
    }, 1000);
  }

  const QTYPE_META = {
    mcq: { label: 'ปรนัย', part: 'ตอนที่ 1 · ปรนัย', icon: '🔘' },
    multi: { label: 'ปรนัย (เลือกหลายข้อ)', part: 'ตอนที่ 1 · ปรนัย', icon: '☑️' },
    essay: { label: 'อัตนัย', part: 'ตอนที่ 2 · อัตนัย (ครูตรวจให้คะแนน)', icon: '✍️' },
    fill: { label: 'เติมคำ', part: 'ตอนที่ 3 · เติมคำ', icon: '✏️' },
    short: { label: 'เติมคำ', part: 'ตอนที่ 3 · เติมคำ', icon: '✏️' },
    matching: { label: 'จับคู่', part: 'ตอนที่ 4 · จับคู่', icon: '🔗' }
  };
  const KEY_TO_TH = { A: 'ก', B: 'ข', C: 'ค', D: 'ง', E: 'จ' };

  const PIPE_SEP_RE = /[|｜¦]/;
  const isMdTableDivider = (ln) => {
    const s = String(ln || '').trim().replace(/^[|｜¦]\s*|\s*[|｜¦]$/g, '');
    return s.length > 0 && /^[\s:\-–—]+([|｜¦][\s:\-–—]+)+$/.test(s);
  };
  const splitPipeTableRow = (ln) => {
    const s = String(ln || '').trim().replace(/^[|｜¦]\s*/, '').replace(/\s*[|｜¦]$/, '');
    return s.split(PIPE_SEP_RE).map((c) => c.trim());
  };
  const splitTabTableRow = (ln) => String(ln || '').split(/\t+/).map((c) => c.trim());
  const joinWrappedCell = (prev, next) => {
    if (!prev) return next;
    const isThaiPair = /[\u0E00-\u0E7F]$/.test(prev) && /^[\u0E00-\u0E7F]/.test(next);
    return prev + (isThaiPair ? '' : ' ') + next;
  };
  const normalizeTableRows = (rows) => {
    const colCount = Math.max(2, ...rows.map((r) => r.length));
    const norm = rows.map((r) => {
      const out = r.slice(0, colCount);
      while (out.length < colCount) out.push('');
      return out;
    });
    return { headers: norm[0], rows: norm.slice(1) };
  };

  function tryBuildExamTable(items) {
    if (!items || items.length < 2) return null;
    if (!items.every((it) => PIPE_SEP_RE.test(it.text))) return null;

    const parsed = items.map((it) => {
      let rowLabel = '';
      let rest = it.text;
      const colonIdx = rest.indexOf(':');
      const firstPipe = rest.search(PIPE_SEP_RE);
      if (colonIdx > 0 && firstPipe > colonIdx) {
        rowLabel = rest.slice(0, colonIdx).trim();
        rest = rest.slice(colonIdx + 1).trim();
      }
      const cells = splitPipeTableRow(rest);
      return { rowLabel, cells };
    });

    const colCount = parsed[0].cells.length;
    if (colCount < 2 || !parsed.every((r) => r.cells.length === colCount)) return null;

    const matchers = [
      /^(.+?)\s*(?:->|→|=)\s*(.+)$/,
      /^([^\d?]+?)\s+([\d?].*)$/,
      /^([^:]+?)\s*:\s*(.+)$/
    ];
    for (const re of matchers) {
      if (parsed.every((r) => r.cells.every((c) => re.test(c)))) {
        const firstHeaders = parsed[0].cells.map((c) => c.match(re)[1].trim());
        const sameHeaders = parsed.every((r) => r.cells.every((c, ci) => c.match(re)[1].trim() === firstHeaders[ci]));
        if (sameHeaders) {
          const hasRowLabel = parsed.some((r) => r.rowLabel);
          const headers = hasRowLabel ? ['รายการ', ...firstHeaders] : firstHeaders;
          const rows = parsed.map((r) => {
            const vals = r.cells.map((c) => c.match(re)[2].trim());
            return hasRowLabel ? [r.rowLabel, ...vals] : vals;
          });
          return { headers, rows };
        }
      }
    }

    if (items.every((it) => it.key === '•') && parsed.every((r) => !r.rowLabel)) {
      const cleanRows = parsed.map((r) => r.cells).filter((cells) => !cells.every((c) => /^[\s:\-–—]+$/.test(c)));
      if (cleanRows.length >= 2) return normalizeTableRows(cleanRows);
    }
    return null;
  }

  function formatInlineArrows(s) {
    if (window.BioSciFmt30?.format) return window.BioSciFmt30.format(s);
    return esc(String(s || '').replace(/\s*->\s*/g, ' → '));
  }

  function renderHtmlTable(tbl) {
    return `<div class="ex30-qtable-wrap"><table class="ex30-qtable"><thead><tr>${tbl.headers
      .map((h) => `<th>${formatInlineArrows(h)}</th>`)
      .join('')}</tr></thead><tbody>${tbl.rows
      .map(
        (row) =>
          `<tr>${row
            .map((cell, ci) => `<td${ci === 0 ? ' class="is-label"' : ''}>${cell === '' ? '—' : formatInlineArrows(cell)}</td>`)
            .join('')}</tr>`
      )
      .join('')}</tbody></table></div>`;
  }

  function parseStructuredQuestion(rawText) {
    let text = String(rawText || '').trim();
    let sourceTag = '';
    const m = text.match(/^\(\s*([^()]{3,36})\s*\)\s*/);
    if (m) {
      sourceTag = m[1].trim();
      text = text.slice(m[0].length).trim();
    }

    const rawLines = [];
    for (const rawLn of text.split(/\r?\n/)) {
      const t = rawLn.replace(/^[ \u00A0]+|[ \u00A0]+$/g, '');
      if (!t.trim()) continue;
      const hasTableSep = PIPE_SEP_RE.test(t) || t.includes('\t');
      const dashMatches = !hasTableSep ? t.match(/\s+-\s+/g) : null;
      if (dashMatches && dashMatches.length >= 2) {
        const parts = t.split(/\s+-\s+/).map((x) => x.trim()).filter(Boolean);
        rawLines.push(parts[0]);
        for (let k = 1; k < parts.length; k++) rawLines.push('- ' + parts[k]);
      } else {
        rawLines.push(t);
      }
    }

    const blocks = [];
    const stmtRe = /^([ก-ฮ]\.|[1-9]\.|\([1-9]\)|\([ก-ฮ]\)|[A-Ea-e]\.|-|•)\s*(.+)$/;
    const contBlockRe = /^(?:ตาราง|พิจารณา|จาก|หมายเหตุ|กำหนด|ข้อใด|[ก-ฮ]\.|[1-9]\.|\([1-9]\)|-|•)/;

    for (let i = 0; i < rawLines.length; i++) {
      const ln = rawLines[i];

      // 1. Auto-detect direct pipe-delimited table (e.g. "หัว1 | หัว2 | หัว3\nค่า1 | ค่า2 | ค่า3")
      if (!/^[-•]\s+/.test(ln) && PIPE_SEP_RE.test(ln) && !isMdTableDivider(ln) && splitPipeTableRow(ln).length >= 2) {
        const tRows = [];
        let j = i;
        while (j < rawLines.length) {
          const cur = rawLines[j];
          if (/^[-•]\s+/.test(cur)) break;
          if (PIPE_SEP_RE.test(cur)) {
            if (!isMdTableDivider(cur)) {
              const cells = splitPipeTableRow(cur);
              if (cells.length >= 2) tRows.push(cells);
              else break;
            }
            j++;
          } else if (
            tRows.length >= 1 &&
            j + 1 < rawLines.length &&
            PIPE_SEP_RE.test(rawLines[j + 1]) &&
            cur.length <= 68 &&
            !contBlockRe.test(cur)
          ) {
            const lastRow = tRows[tRows.length - 1];
            lastRow[lastRow.length - 1] = joinWrappedCell(lastRow[lastRow.length - 1], cur.trim());
            j++;
          } else {
            break;
          }
        }
        if (tRows.length >= 2) {
          const tbl = normalizeTableRows(tRows);
          blocks.push({ type: 'table', headers: tbl.headers, rows: tbl.rows });
          i = j - 1;
          continue;
        }
      }

      // 2. Auto-detect tab-separated table pasted from Excel/Word
      if (!PIPE_SEP_RE.test(ln) && ln.includes('\t') && splitTabTableRow(ln).length >= 2) {
        const tRows = [];
        let j = i;
        while (j < rawLines.length && rawLines[j].includes('\t')) {
          const cells = splitTabTableRow(rawLines[j]);
          if (cells.length >= 2) {
            tRows.push(cells);
            j++;
          } else break;
        }
        if (tRows.length >= 2) {
          const tbl = normalizeTableRows(tRows);
          blocks.push({ type: 'table', headers: tbl.headers, rows: tbl.rows });
          i = j - 1;
          continue;
        }
      }

      const sm = ln.match(stmtRe);
      if (sm) {
        const rawKey = sm[1];
        const key = rawKey === '-' || rawKey === '•' ? '•' : rawKey.replace(/[().]/g, '');
        if (!blocks.length || blocks[blocks.length - 1].type !== 'list') {
          blocks.push({ type: 'list', items: [] });
        }
        blocks[blocks.length - 1].items.push({ key, text: sm[2].trim() });
      } else {
        const isClosingPrompt =
          i === rawLines.length - 1 &&
          blocks.length > 0 &&
          ln.length <= 140 &&
          /ข้อใด|ถูกต้อง|กล่าวถูก|กล่าวผิด|เป็นจริง|ตรงกับ|มีค่า|เท่าใด|อย่างไร|\?$/.test(ln);
        blocks.push({ type: isClosingPrompt ? 'prompt' : 'lead', text: ln });
      }
    }

    let hasTable = false;
    const html = blocks
      .map((b) => {
        if (b.type === 'table') {
          hasTable = true;
          return renderHtmlTable(b);
        }
        if (b.type === 'list') {
          const tbl = tryBuildExamTable(b.items);
          if (tbl) {
            hasTable = true;
            return renderHtmlTable(tbl);
          }
          return `<div class="ex30-stmts">${b.items
            .map((it) => {
              if (PIPE_SEP_RE.test(it.text)) {
                const colonIdx = it.text.indexOf(':');
                const firstPipe = it.text.search(PIPE_SEP_RE);
                const rowLbl = colonIdx > 0 && firstPipe > colonIdx ? it.text.slice(0, colonIdx).trim() : '';
                const rest = rowLbl ? it.text.slice(colonIdx + 1).trim() : it.text;
                const segs = rest.split(PIPE_SEP_RE).map((x) => x.trim()).filter(Boolean);
                return `<div class="ex30-stmt is-rowdata">${
                  rowLbl ? `<span class="ex30-stmt-lbl">${formatInlineArrows(rowLbl)}</span>` : `<span class="ex30-stmt-k">${esc(it.key)}</span>`
                }<div class="ex30-stmt-chips">${segs.map((sg) => `<span class="ex30-stmt-chip">${formatInlineArrows(sg)}</span>`).join('')}</div></div>`;
              }
              return `<div class="ex30-stmt"><span class="ex30-stmt-k">${esc(it.key)}</span><span class="ex30-stmt-t">${formatInlineArrows(it.text)}</span></div>`;
            })
            .join('')}</div>`;
        }
        if (b.type === 'prompt') return `<div class="ex30-qprompt">${formatInlineArrows(b.text)}</div>`;
        return `<div class="ex30-qlead">${formatInlineArrows(b.text)}</div>`;
      })
      .join('');

    return { sourceTag, hasTable, html: html || `<div class="ex30-qlead">${formatInlineArrows(text)}</div>` };
  }

  const isCompactChoices = (choices) =>
    Array.isArray(choices) && choices.length >= 2 && !choices.some((c) => String(c.text || '').length > 44 || c.img);
  const isAnsweredVal = (q, val) => {
    if (q?.q_type === 'matching') {
      if (!val || typeof val !== 'object') return false;
      const lefts = q.left_items || [];
      return lefts.length > 0 && lefts.every((l) => String(val[l] || '').trim() !== '');
    }
    return String(val || '').trim() !== '';
  };

  // ================= 3. DISTRACTION-FREE EXAM ROOM (4 QUESTION TYPES!) =================
  function renderExamRoom() {
    const s = activeSession;
    if (!s) return;
    const q = s.questions[s.curIdx];
    const answeredCount = s.questions.filter((item) => isAnsweredVal(item, s.answers[item.q_no])).length;
    const pctDone = Math.round((answeredCount / Math.max(1, s.questions.length)) * 100);
    const leftSec = Math.max(0, Math.ceil((s.expiresAtMs - Date.now()) / 1000));
    const curVal = s.answers[q.q_no];
    const curAns = typeof curVal === 'string' ? curVal : '';
    const isFlagged = s.flagged.has(q.q_no);
    const isLast = s.curIdx >= s.questions.length - 1;
    const qm = QTYPE_META[q.q_type] || QTYPE_META.mcq;

    const parsedQ = parseStructuredQuestion(q.question);
    let answerUiHtml = '';
    if (q.q_type === 'essay') {
      answerUiHtml = `
        <div class="ex30-essay-wrap">
          <textarea class="ex30-essay-inp" id="ex30EssayAns" rows="6" placeholder="พิมพ์คำอธิบายคำตอบของน้องที่นี่... (ครูจะตรวจและให้คะแนนอัตนัยหลังส่งข้อสอบ)">${esc(curAns)}</textarea>
          <small class="ex30-essay-hint">✍️ ข้ออัตนัย · เต็ม ${q.points || 1} คะแนน · พิมพ์แล้ว ${curAns.length} ตัวอักษร</small>
        </div>`;
    } else if (q.q_type === 'fill' || q.q_type === 'short') {
      answerUiHtml = `
        <div class="ex30-fill-wrap">
          <input type="text" class="ex30-short-inp" id="ex30ShortAns" value="${esc(curAns)}" placeholder="พิมพ์คำตอบสั้นๆ ของน้องที่นี่..." autocomplete="off" />
          <small class="ex30-essay-hint">✏️ ข้อเติมคำ · ตรวจอัตโนมัติ (พิมพ์คำตอบให้ชัดเจน ไม่ต้องเว้นวรรคเกิน)</small>
        </div>`;
    } else if (q.q_type === 'matching') {
      const matchObj = curVal && typeof curVal === 'object' ? curVal : {};
      const lefts = q.left_items || [];
      const rights = q.right_items || [];
      answerUiHtml = `
        <div class="ex30-match-wrap">
          <small class="ex30-essay-hint">🔗 เลือกคำตอบฝั่งขวาให้ตรงกับหัวข้อฝั่งซ้ายให้ครบทุกคู่ (${lefts.length} คู่ · เต็ม ${q.points || lefts.length} คะแนน)</small>
          ${lefts
            .map((lf, li) => {
              const picked = String(matchObj[lf] || '');
              return `
                <div class="ex30-match-row">
                  <div class="ex30-match-left"><span class="ex30-match-no">${li + 1}</span><span>${formatInlineArrows(lf)}</span></div>
                  <span class="ex30-match-eq">↔</span>
                  <select class="ex30-match-sel ${picked ? 'is-picked' : ''}" data-match-left="${esc(lf)}">
                    <option value="">— เลือกคำคู่ —</option>
                    ${rights.map((rt) => `<option value="${esc(rt)}" ${picked === rt ? 'selected' : ''}>${esc(rt)}</option>`).join('')}
                  </select>
                </div>`;
            })
            .join('')}
        </div>`;
    } else {
      const twoCol = isCompactChoices(q.choices);
      const inst = s.instantMode ? s.instantResults?.[q.q_no] : null;
      const ansSet = inst ? new Set(String(inst.answer || '').split(',').map((x) => x.trim())) : null;
      answerUiHtml = `<div class="ex30-choices ${twoCol ? 'is-2col' : ''}">${(q.choices || [])
        .map((ch) => {
          const picked = q.q_type === 'multi' ? curAns.split(',').includes(ch.key) : curAns === ch.key;
          const thKey = ch.label || KEY_TO_TH[ch.key] || ch.key;
          const instCls = inst ? (ansSet.has(ch.key) ? 'is-inst-ok' : picked ? 'is-inst-no' : '') : '';
          return `
            <button type="button" class="ex30-choice ${picked ? 'is-picked' : ''} ${instCls}" data-pick="${esc(ch.key)}" ${inst ? 'disabled' : ''}>
              <span class="ex30-ch-key">${esc(thKey)}</span>
              <span style="flex:1;min-width:0">
                ${ch.text ? `<span>${formatInlineArrows(ch.text)}</span>` : ''}
                ${ch.img ? `<img class="ex30-ch-img" src="${esc(ch.img)}" referrerpolicy="no-referrer" onerror="if(!this.dataset.fb){this.dataset.fb='1';var m=this.src.match(/\\/d\\/([a-zA-Z0-9_-]+)/);if(m){this.src='https://drive.google.com/thumbnail?id='+m[1]+'&sz=w1200';return;}}this.style.display='none'" alt="ภาพตัวเลือก ${esc(thKey)}" />` : ''}
              </span>
              <span class="ex30-ch-check">${inst ? (ansSet.has(ch.key) ? '✓' : picked ? '✕' : '') : '✓'}</span>
            </button>`;
        })
        .join('')}</div>`;
    }

    const curInst = s.instantMode ? s.instantResults?.[q.q_no] : null;
    const instantBoxHtml = s.instantMode
      ? curInst
        ? `<div class="ex30-inst-box ${curInst.correct ? 'is-ok' : 'is-no'}">
            <div class="ex30-inst-head">${curInst.correct ? '✅ ถูกต้อง! เก่งมาก' : `❌ ยังไม่ถูก · เฉลยที่ถูกต้องคือ: ${esc(String(curInst.answer || '').split(',').map((k) => KEY_TO_TH[k.trim()] || k.trim()).join(', '))}`}</div>
            ${curInst.explanation ? `<div class="ex30-inst-exp">💡 ${formatInlineArrows(curInst.explanation)}</div>` : ''}
            ${curInst.explanation_img ? `<img class="ex30-qimg" style="max-height:220px;margin-top:6px" src="${esc(curInst.explanation_img)}" referrerpolicy="no-referrer" alt="ภาพเฉลย" />` : ''}
            <div style="margin-top:6px;display:flex;gap:8px;flex-wrap:wrap">
              <button type="button" class="ex30-sol-tool is-mito" id="ex30InstMitoBtn">${authUser ? '🤖 ถามน้อง Mito อธิบายข้อนี้' : '🔒 🤖 ถามน้อง Mito อธิบายข้อนี้ (เฉพาะสมาชิก)'}</button>
            </div>
            <div id="ex30InstMitoSlot"></div>
          </div>`
        : `<div class="ex30-inst-act"><button type="button" class="ex30-btn is-inst" id="ex30InstCheckBtn" ${!isAnsweredVal(q, curVal) ? 'disabled' : ''}>💡 ตรวจเฉลยข้อนี้ทันที</button></div>`
      : '';

    // Group palette buttons by question type section (ปรนัย -> อัตนัย -> เติมคำ -> จับคู่)
    const sections = [];
    s.questions.forEach((item, idx) => {
      const part = (QTYPE_META[item.q_type] || QTYPE_META.mcq).part;
      let sec = sections.find((x) => x.part === part);
      if (!sec) { sec = { part, items: [] }; sections.push(sec); }
      sec.items.push({ item, idx });
    });

    app.innerHTML = `
      <div class="ex30-room-wrap">
        <div class="ex30-room-bar">
          <div class="ex30-prog-strip"><div class="ex30-prog-strip-fill" style="width:${pctDone}%"></div></div>
          <div class="ex30-room-bar-in">
            <div class="ex30-room-title">
              <strong>${esc(s.exam.title)}</strong>
              <small>ตอบแล้ว ${answeredCount}/${s.questions.length} ข้อ (${pctDone}%)</small>
            </div>
            <div class="ex30-timer ${leftSec <= 60 ? 'is-danger' : leftSec <= 300 ? 'is-warn' : ''}" id="ex30TimerBox">⏱ <span id="ex30TimerVal">${fmtClock(leftSec)}</span></div>
            <button type="button" class="ex30-btn is-primary" id="ex30SubmitBtn" style="padding:8px 14px;font-size:13px">ส่งข้อสอบ</button>
          </div>
        </div>

        <div class="ex30-room-grid">
          <section class="ex30-qcard">
            <div class="ex30-part-banner">${qm.icon} ${esc(qm.part)}</div>
            <div class="ex30-qhead">
              <div class="ex30-qhead-l">
                <span class="ex30-qnum">ข้อ ${s.curIdx + 1}/${s.questions.length}</span>
                ${parsedQ.sourceTag ? `<span class="ex30-srctag">${esc(parsedQ.sourceTag)}</span>` : ''}
                <span class="ex30-qmeta">${esc(q.topic || qm.label)} · ${q.points || 1} คะแนน</span>
              </div>
              <button type="button" class="ex30-flag-btn ${isFlagged ? 'is-flagged' : ''}" id="ex30FlagBtn">${isFlagged ? '🚩 ปักหมุด' : '🏳️ ปักหมุด'}</button>
            </div>

            <div class="ex30-qbox">
              <div class="ex30-qtext">${parsedQ.html}</div>
              ${q.question_img ? `<img class="ex30-qimg" id="ex30QImg" src="${esc(q.question_img)}" referrerpolicy="no-referrer" onerror="if(!this.dataset.fb){this.dataset.fb='1';var m=this.src.match(/\\/d\\/([a-zA-Z0-9_-]+)/);if(m){this.src='https://drive.google.com/thumbnail?id='+m[1]+'&sz=w1600';return;}}this.outerHTML='<div style=\\'padding:12px 14px;border-radius:14px;background:#fffbeb;border:1px solid #fde68a;color:#92400e;font-size:13px;font-weight:600\\'>⚠️ โหลดภาพประกอบไม่สำเร็จ (กรุณาตรวจสอบว่าไฟล์รูปใน Google Drive เปิดแชร์เป็น “ทุกคนที่มีลิงก์” แล้ว)</div>'" alt="ภาพประกอบข้อ ${s.curIdx + 1}" title="แตะเพื่อขยายภาพ" />` : ''}
            </div>
            ${answerUiHtml}
            ${instantBoxHtml}

            <div class="ex30-nav-row">
              <button type="button" class="ex30-btn" id="ex30Prev" ${s.curIdx === 0 ? 'disabled' : ''}>← ข้อก่อนหน้า</button>
              ${
                !isLast
                  ? '<button type="button" class="ex30-btn is-primary" id="ex30Next">ข้อถัดไป →</button>'
                  : '<button type="button" class="ex30-btn is-primary" id="ex30FinishBtn">ส่งคำตอบและตรวจคะแนน ✓</button>'
              }
            </div>
          </section>

          <aside class="ex30-palette ${mobPaletteOpen ? 'is-open-mob' : ''}" id="ex30PalDrawer">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <strong style="font-size:14px;color:#271e49">สารบัญข้อสอบ (${answeredCount}/${s.questions.length})</strong>
              ${mobPaletteOpen ? '<button type="button" class="ex30-btn" id="ex30ClosePal" style="padding:4px 10px;font-size:12px">ปิด</button>' : ''}
            </div>
            ${sections
              .map(
                (sec) => `
              <div class="ex30-pal-sec">
                <small class="ex30-pal-sec-lbl">${esc(sec.part)}</small>
                <div class="ex30-pal-grid">
                  ${sec.items
                    .map(({ item, idx }) => {
                      const done = isAnsweredVal(item, s.answers[item.q_no]);
                      const fl = s.flagged.has(item.q_no);
                      return `<button type="button" class="ex30-pal-btn ${idx === s.curIdx ? 'is-cur' : ''} ${fl ? 'is-flag' : done ? 'is-done' : ''}" data-go-q="${idx}">${idx + 1}</button>`;
                    })
                    .join('')}
                </div>
              </div>`
              )
              .join('')}
            <div style="font-size:11.5px;color:#6c628e;display:flex;gap:10px;flex-wrap:wrap">
              <span>🟣 ตอบแล้ว (${answeredCount})</span>
              <span>🟡 ปักหมุด (${s.flagged.size})</span>
            </div>
          </aside>
        </div>

        <div class="ex30-mobile-dock">
          <button type="button" class="ex30-btn" id="ex30MobPrev" ${s.curIdx === 0 ? 'disabled' : ''}>← ก่อนหน้า</button>
          <button type="button" class="ex30-btn" id="ex30MobPal">📋 ${s.curIdx + 1}/${s.questions.length}</button>
          ${
            !isLast
              ? '<button type="button" class="ex30-btn is-primary" id="ex30MobNext">ถัดไป →</button>'
              : '<button type="button" class="ex30-btn is-primary" id="ex30MobFinish">ส่งข้อสอบ ✓</button>'
          }
        </div>
      </div>
    `;

    document.getElementById('ex30QImg')?.addEventListener('click', (e) => { zoomImg.src = e.target.src; zoomDlg.showModal(); });
    document.getElementById('ex30FlagBtn').onclick = () => {
      if (s.flagged.has(q.q_no)) s.flagged.delete(q.q_no); else s.flagged.add(q.q_no);
      renderExamRoom();
    };
    app.querySelectorAll('[data-pick]').forEach((b) => {
      b.onclick = () => {
        const key = b.dataset.pick;
        if (q.q_type === 'multi') {
          const arr = String(s.answers[q.q_no] || '').split(',').filter(Boolean);
          const pos = arr.indexOf(key);
          if (pos >= 0) arr.splice(pos, 1); else arr.push(key);
          s.answers[q.q_no] = arr.sort().join(',');
        } else {
          s.answers[q.q_no] = key;
        }
        renderExamRoom();
      };
    });
    document.getElementById('ex30ShortAns')?.addEventListener('input', (e) => { s.answers[q.q_no] = e.target.value; });
    document.getElementById('ex30EssayAns')?.addEventListener('input', (e) => {
      s.answers[q.q_no] = e.target.value;
      const hint = app.querySelector('.ex30-essay-hint');
      if (hint) hint.textContent = `✍️ ข้ออัตนัย · เต็ม ${q.points || 1} คะแนน · พิมพ์แล้ว ${e.target.value.length} ตัวอักษร`;
    });
    app.querySelectorAll('[data-match-left]').forEach((sel) => {
      sel.onchange = () => {
        const cur = s.answers[q.q_no] && typeof s.answers[q.q_no] === 'object' ? { ...s.answers[q.q_no] } : {};
        cur[sel.dataset.matchLeft] = sel.value;
        s.answers[q.q_no] = cur;
        renderExamRoom();
      };
    });
    document.getElementById('ex30InstCheckBtn')?.addEventListener('click', async () => {
      const btn = document.getElementById('ex30InstCheckBtn');
      if (btn) { btn.disabled = true; btn.textContent = 'กำลังตรวจเฉลย…'; }
      try {
        const res = await apiFetch('/api/exam/practice/check', {
          method: 'POST',
          body: JSON.stringify({ attempt_id: s.attempt_id, submit_token: s.submit_token || '', q_no: q.q_no, answer: s.answers[q.q_no] })
        });
        s.instantResults[q.q_no] = res;
        renderExamRoom();
      } catch (err) {
        if (btn) { btn.disabled = false; btn.textContent = '💡 ตรวจเฉลยข้อนี้ทันที'; }
        alert('ตรวจเฉลยไม่สำเร็จ: ' + err.message);
      }
    });
    const instMitoSlot = document.getElementById('ex30InstMitoSlot');
    const instMitoKey = `inst:${s.attempt_id}:${q.q_no}`;
    if (instMitoSlot && mitoThreadCache.has(instMitoKey)) {
      renderInlineMitoPanel(instMitoSlot, instMitoKey, q.topic || s.exam?.title || 'ชีววิทยา');
    }
    document.getElementById('ex30InstMitoBtn')?.addEventListener('click', () => {
      if (!instMitoSlot || !curInst) return;
      const prompt = buildQuestionMitoPrompt(q, { ...curInst, given: s.answers[q.q_no], q_type: q.q_type });
      askInlineMito(instMitoSlot, instMitoKey, prompt, q.topic || s.exam?.title || 'ชีววิทยา');
    });
    const goPrev = () => { mobPaletteOpen = false; s.curIdx = Math.max(0, s.curIdx - 1); renderExamRoom(); window.scrollTo(0, 0); };
    const goNext = () => { mobPaletteOpen = false; s.curIdx = Math.min(s.questions.length - 1, s.curIdx + 1); renderExamRoom(); window.scrollTo(0, 0); };
    document.getElementById('ex30Prev')?.addEventListener('click', goPrev);
    document.getElementById('ex30MobPrev')?.addEventListener('click', goPrev);
    document.getElementById('ex30Next')?.addEventListener('click', goNext);
    document.getElementById('ex30MobNext')?.addEventListener('click', goNext);
    document.getElementById('ex30MobPal')?.addEventListener('click', () => { mobPaletteOpen = !mobPaletteOpen; renderExamRoom(); });
    document.getElementById('ex30ClosePal')?.addEventListener('click', () => { mobPaletteOpen = false; renderExamRoom(); });
    document.getElementById('ex30SubmitBtn').onclick = () => openSubmitReviewModal();
    document.getElementById('ex30FinishBtn')?.addEventListener('click', () => openSubmitReviewModal());
    document.getElementById('ex30MobFinish')?.addEventListener('click', () => openSubmitReviewModal());
    app.querySelectorAll('[data-go-q]').forEach((b) => {
      b.onclick = () => { mobPaletteOpen = false; s.curIdx = Number(b.dataset.goQ); renderExamRoom(); window.scrollTo(0, 0); };
    });
  }

  function closeSubmitReviewModal() {
    document.getElementById('ex30RevBackdrop')?.remove();
  }

  function formatAnswerChip(q, val) {
    if (!isAnsweredVal(q, val)) {
      if (q.q_type === 'matching' && val && typeof val === 'object') {
        const lefts = q.left_items || [];
        const filled = lefts.filter((l) => String(val[l] || '').trim() !== '').length;
        if (filled > 0) return { answered: false, partial: true, label: `${filled}/${lefts.length}` };
      }
      return { answered: false, partial: false, label: '–' };
    }
    if (q.q_type === 'essay') return { answered: true, label: 'เขียนแล้ว' };
    if (q.q_type === 'fill' || q.q_type === 'short') {
      const txt = String(val || '').trim();
      return { answered: true, label: txt.length > 8 ? txt.slice(0, 8) + '…' : txt };
    }
    if (q.q_type === 'matching') {
      const lefts = q.left_items || [];
      return { answered: true, label: `${lefts.length}/${lefts.length}` };
    }
    const keys = String(val || '').split(',').filter(Boolean);
    const shortKeys = keys.map((k) => {
      const ch = (q.choices || []).find((c) => c.key === k);
      return ch?.label || KEY_TO_TH[k] || k;
    });
    return { answered: true, label: shortKeys.join(',') };
  }

  function openSubmitReviewModal(prevErrorMsg = '') {
    const s = activeSession;
    if (!s) return;
    closeSubmitReviewModal();

    let revFilter = 'all';
    const backdrop = document.createElement('div');
    backdrop.id = 'ex30RevBackdrop';
    backdrop.className = 'ex30-rev-backdrop';
    document.body.appendChild(backdrop);

    const drawModal = (errMsg = '') => {
      const total = s.questions.length;
      const answeredCnt = s.questions.filter((q) => isAnsweredVal(q, s.answers[q.q_no])).length;
      const unansweredCnt = total - answeredCnt;
      const flaggedCnt = s.flagged.size;
      const leftSec = Math.max(0, Math.ceil((s.expiresAtMs - Date.now()) / 1000));

      const rows = s.questions
        .map((q, idx) => ({
          q,
          idx,
          done: isAnsweredVal(q, s.answers[q.q_no]),
          flagged: s.flagged.has(q.q_no),
          chip: formatAnswerChip(q, s.answers[q.q_no])
        }))
        .filter((r) => {
          if (revFilter === 'unanswered') return !r.done;
          if (revFilter === 'flagged') return r.flagged;
          if (revFilter === 'answered') return r.done;
          return true;
        });

      const alertHtml =
        unansweredCnt > 0 || flaggedCnt > 0
          ? `<div class="ex30-rev-alert is-warn">
              ${unansweredCnt > 0 ? `⚠️ ยังไม่ได้ตอบ <b>${unansweredCnt} ข้อ</b>` : '✓ ตอบครบทุกข้อแล้ว'}
              ${flaggedCnt > 0 ? ` · 🚩 ปักหมุด <b>${flaggedCnt} ข้อ</b>` : ''}
              <span> — แตะที่ข้อเพื่อกลับไปแก้ไขได้ทันที</span>
            </div>`
          : `<div class="ex30-rev-alert is-ok">✨ ตอบครบทั้ง <b>${total} ข้อ</b>แล้ว ตรวจสอบคำตอบแล้วกดส่งได้เลยครับ</div>`;

      backdrop.innerHTML = `
        <div class="ex30-rev-modal" role="dialog" aria-modal="true" aria-label="สรุปคำตอบก่อนส่งข้อสอบ">
          <div class="ex30-rev-head">
            <div>
              <h2>📋 สรุปคำตอบก่อนส่ง</h2>
              <p>${esc(s.exam.title)} · เหลือเวลา <b id="ex30RevTimer">${fmtClock(leftSec)}</b></p>
            </div>
            <button type="button" class="ex30-rev-x" id="ex30RevClose" aria-label="ปิดหน้าต่าง">×</button>
          </div>

          <div class="ex30-rev-kpis">
            <div class="ex30-rev-kpi is-done"><span>ตอบแล้ว</span><strong>${answeredCnt}</strong></div>
            <div class="ex30-rev-kpi ${unansweredCnt > 0 ? 'is-miss' : ''}"><span>ยังไม่ตอบ</span><strong>${unansweredCnt}</strong></div>
            <div class="ex30-rev-kpi ${flaggedCnt > 0 ? 'is-flag' : ''}"><span>ปักหมุด</span><strong>${flaggedCnt}</strong></div>
          </div>

          ${alertHtml}

          <div class="ex30-rev-tabs">
            <button type="button" class="ex30-rev-tab ${revFilter === 'all' ? 'is-on' : ''}" data-rf="all">ทั้งหมด (${total})</button>
            <button type="button" class="ex30-rev-tab ${revFilter === 'unanswered' ? 'is-on' : ''}" data-rf="unanswered">ยังไม่ตอบ (${unansweredCnt})</button>
            <button type="button" class="ex30-rev-tab ${revFilter === 'flagged' ? 'is-on' : ''}" data-rf="flagged">🚩 ปักหมุด (${flaggedCnt})</button>
            <button type="button" class="ex30-rev-tab ${revFilter === 'answered' ? 'is-on' : ''}" data-rf="answered">ตอบแล้ว (${answeredCnt})</button>
          </div>

          <div class="ex30-rev-grid">
            ${
              rows.length
                ? rows
                    .map(
                      ({ idx, done, flagged, chip }) => `
                        <button type="button" class="ex30-rev-chip ${done ? 'is-done' : chip.partial ? 'is-partial' : 'is-miss'} ${flagged ? 'is-flag' : ''}" data-rev-jump="${idx}" title="แตะเพื่อไปข้อที่ ${idx + 1}">
                          <span class="ex30-rev-cno">${idx + 1}</span>
                          <strong class="ex30-rev-cans">${esc(chip.label)}</strong>
                          ${flagged ? '<span class="ex30-rev-cflag" aria-label="ปักหมุด">🚩</span>' : ''}
                        </button>`
                    )
                    .join('')
                : `<div class="ex30-rev-empty">ไม่มีข้อสอบในตัวกรองนี้ครับ</div>`
            }
          </div>

          ${
            errMsg
              ? `<div class="ex30-rev-err" id="ex30RevErr">
                  <span>⚠️ ส่งข้อสอบไม่สำเร็จ: ${esc(errMsg)}</span>
                  <small>คำตอบทั้งหมดยังอยู่ครบ กด "ยืนยันส่งข้อสอบ" เพื่อลองอีกครั้งได้เลยครับ</small>
                </div>`
              : ''
          }

          <div class="ex30-rev-foot">
            <button type="button" class="ex30-btn" id="ex30RevBack">← กลับไปแก้ไข</button>
            <button type="button" class="ex30-btn is-primary" id="ex30RevConfirm">✓ ยืนยันส่งข้อสอบ</button>
          </div>
        </div>
      `;

      document.getElementById('ex30RevClose').onclick = closeSubmitReviewModal;
      document.getElementById('ex30RevBack').onclick = closeSubmitReviewModal;
      backdrop.onclick = (e) => { if (e.target === backdrop) closeSubmitReviewModal(); };
      backdrop.querySelectorAll('[data-rf]').forEach((b) => {
        b.onclick = () => { revFilter = b.dataset.rf; drawModal(errMsg); };
      });
      backdrop.querySelectorAll('[data-rev-jump]').forEach((b) => {
        b.onclick = () => {
          closeSubmitReviewModal();
          mobPaletteOpen = false;
          s.curIdx = Number(b.dataset.revJump);
          renderExamRoom();
          window.scrollTo(0, 0);
        };
      });
      document.getElementById('ex30RevConfirm').onclick = async () => {
        const btn = document.getElementById('ex30RevConfirm');
        const backBtn = document.getElementById('ex30RevBack');
        if (btn) { btn.disabled = true; btn.textContent = 'กำลังตรวจคะแนนและออกใบผลสอบ…'; }
        if (backBtn) backBtn.disabled = true;
        await submitExam(false);
      };
    };

    drawModal(prevErrorMsg);
  }

  async function submitExam(autoByTimeout) {
    const s = activeSession;
    if (!s) return;
    const durSec = Math.max(1, Math.round((Date.now() - s.startedAtMs) / 1000));
    if (autoByTimeout) {
      clearInterval(timerHandle);
      app.innerHTML = '<div class="ex30-loading">หมดเวลาสอบแล้ว กำลังตรวจคะแนนและออกใบประกาศผลสอบ…</div>';
    }
    try {
      const submitUrl = s.mode === 'assignment' ? '/api/exam/assignments/submit' : '/api/exam/submit';
      const res = await apiFetch(submitUrl, {
        method: 'POST',
        body: JSON.stringify({
          attempt_id: s.attempt_id,
          submit_token: s.submit_token || '',
          answers: s.answers,
          duration_sec: durSec
        })
      });
      clearInterval(timerHandle);
      closeSubmitReviewModal();
      const finished = { ...s, durSec };
      activeSession = null;
      historyData = null;
      solFilter = 'all';
      renderResult(finished, res);
      window.scrollTo(0, 0);
    } catch (err) {
      if (autoByTimeout) {
        // Keep activeSession intact so student can retry without losing answers!
        renderExamRoom();
        openSubmitReviewModal(err.message);
      } else {
        openSubmitReviewModal(err.message);
      }
    }
  }

  // ================= 4. BIOARE COLLECTIBLE SCORE CERTIFICATE =================
  function renderResult(s, r) {
    const returnUrl = new URLSearchParams(location.search).get('return') || '';
    const rightCnt = (r.detail || []).filter((d) => d.correct).length;
    const wrongCnt = (r.detail || []).length - rightCnt;
    const tier =
      r.percent >= 80
        ? { cls: 'is-hi', badge: '🏆 ยอดเยี่ยม · แม่นยำมาก!', msg: 'พื้นฐานแน่นมากครับ พร้อมลุยสนามสอบจริงแล้ว!' }
        : r.percent >= (r.pass_percent || 60)
        ? { cls: '', badge: '✨ ผ่านเกณฑ์การสอบ', msg: 'ทำได้ดีมากครับ ทบทวนจุดอ่อนด้านล่างเพิ่มอีกนิดจะยิ่งปัง!' }
        : { cls: '', badge: '💪 เริ่มต้นได้ดี · มาเก็บจุดอ่อนกัน', msg: 'อ่านเฉลยละเอียดและเก็บจุดอ่อนด้านล่าง แล้วกลับมาแก้มือได้ตลอดเลยครับ' };

    const guestBanner =
      !authUser && r.mode === 'preview'
        ? `<div class="ex30-guest-cta">
            <div><strong style="font-size:15.5px">🎁 ทดลองทำครบ ${s.questions.length} ข้อแล้ว!</strong><div style="font-size:13px;opacity:.92;margin-top:3px">เข้าสู่ระบบด้วย LINE ฟรี 10 วินาที เพื่อทำต่อให้ครบทั้ง ${s.total_in_set} ข้อ + บันทึกสถิติจุดอ่อนอัตโนมัติ</div></div>
            <a href="../register/index.html?view=login&return=${encodeURIComponent(location.href)}">เข้าสู่ระบบด้วย LINE ฟรี →</a>
          </div>`
        : '';

    const topicHtml = (r.topic_breakdown || []).length
      ? `<section class="ex30-topic-bars">
          <h3 style="margin:0;font-size:16px;color:#221842">📊 วิเคราะห์จุดแข็ง–จุดอ่อนรายบท</h3>
          ${r.topic_breakdown
            .map((t) => {
              const cls = t.accuracy < 60 ? 'is-low' : t.accuracy >= 80 ? 'is-hi' : '';
              const tag = t.accuracy < 60 ? '🔥 ควรทบทวน' : t.accuracy >= 80 ? '✅ แม่นยำ' : '⚡ ปานกลาง';
              return `<div class="ex30-tbar-row"><div class="ex30-tbar-head"><span>${esc(t.topic)}</span><span>${tag} · ${t.correct}/${t.total} (${t.accuracy}%)</span></div><div class="ex30-tbar-track"><div class="ex30-tbar-fill ${cls}" style="width:${t.accuracy}%"></div></div></div>`;
            })
            .join('')}
        </section>`
      : '';

    const shownSol = (r.detail || [])
      .map((d, idx) => ({ d, q: s.questions[idx] || {}, idx }))
      .filter(({ d }) => (solFilter === 'wrong' ? d.correct === false : solFilter === 'right' ? d.correct === true : true));

    const solHtml = shownSol.length
      ? shownSol
          .map(({ d, q, idx }) => {
            const isPend = !!d.pending_review;
            const stateCls = isPend ? 'is-wait' : d.correct ? 'is-ok' : 'is-no';
            const stateIcon = isPend ? '⏳' : d.correct ? '✓' : '✕';
            const stateLabel = isPend ? 'รอครูตรวจ' : d.correct ? 'ถูกต้อง' : d.given ? 'ยังไม่ถูก' : 'ไม่ได้ตอบ';
            const scoreLabel = isPend ? `เต็ม ${d.points || 1} คะแนน` : `${d.earned || 0}/${d.points || 1} คะแนน`;
            const parsedSol = parseStructuredQuestion(q.question || d.question || '');
            const typeLbl = QTYPE_META[d.q_type]?.label || 'ปรนัย';
            const topicLbl = d.topic && d.topic !== typeLbl ? `${typeLbl} · ${d.topic}` : typeLbl;
            const qImgHtml = q.question_img
              ? `<div class="ex30-sol-img-wrap"><img class="ex30-qimg ex30-sol-img" src="${esc(q.question_img)}" referrerpolicy="no-referrer" onerror="if(!this.dataset.fb){this.dataset.fb='1';var m=this.src.match(/\\/d\\/([a-zA-Z0-9_-]+)/);if(m){this.src='https://drive.google.com/thumbnail?id='+m[1]+'&sz=w1600';return;}}this.style.display='none'" alt="ภาพประกอบข้อ ${idx + 1}" /></div>`
              : '';

            let compareHtml = '';
            if (isPend) {
              compareHtml = `
                <div class="ex30-sol-compare-grid is-single">
                  <div class="ex30-sol-cbox is-wait">
                    <span class="ex30-sol-clbl">✍️ คำตอบอัตนัยของคุณ</span>
                    <div class="ex30-sol-cval">${esc(d.given || '(ไม่ได้เขียนคำตอบ)')}</div>
                    <small>⏳ ครูจะอ่านและตรวจให้คะแนนเพิ่มเติม (เต็ม ${d.points || 1} คะแนน)</small>
                  </div>
                </div>`;
            } else if (d.q_type === 'matching' && Array.isArray(d.given)) {
              compareHtml = `<div class="ex30-sol-match-list">${d.given
                .map(
                  (p) => `
                    <div class="ex30-sol-mrow ${p.correct ? 'is-ok' : 'is-no'}">
                      <span class="ex30-sol-mleft">${esc(p.left)}</span>
                      <span class="ex30-sol-marr">↔</span>
                      <span class="ex30-sol-mgiven">${esc(p.given || 'ไม่ได้เลือก')} ${p.correct ? '✓' : '✕'}</span>
                      ${!p.correct ? `<span class="ex30-sol-mfix">เฉลย: ${esc(p.answer)}</span>` : ''}
                    </div>`
                )
                .join('')}</div>`;
            } else if ((d.q_type === 'mcq' || d.q_type === 'multi') && Array.isArray(q.choices) && q.choices.length) {
              const givenKeys = new Set(String(d.given || '').split(',').map((k) => k.trim()).filter(Boolean));
              const ansKeys = new Set(String(d.answer || '').split(',').map((k) => k.trim()).filter(Boolean));
              const skippedTag = !givenKeys.size ? '<div class="ex30-sol-skip-tag">⚪ ข้อนี้คุณยังไม่ได้เลือกคำตอบ</div>' : '';
              const twoColSol = isCompactChoices(q.choices);
              compareHtml = `${skippedTag}<div class="ex30-sol-choices ${twoColSol ? 'is-2col' : ''}">${q.choices
                .map((ch) => {
                  const isAns = ansKeys.has(ch.key);
                  const isPicked = givenKeys.has(ch.key);
                  const thKey = ch.label || KEY_TO_TH[ch.key] || ch.key;
                  const chCls = isAns ? 'is-right' : isPicked ? 'is-wrong' : '';
                  const tagHtml =
                    isAns && isPicked
                      ? '<span class="ex30-sol-ch-tag is-right">✓ ตอบถูก</span>'
                      : isAns
                      ? '<span class="ex30-sol-ch-tag is-right">✓ เฉลยที่ถูกต้อง</span>'
                      : isPicked
                      ? '<span class="ex30-sol-ch-tag is-wrong">✕ ที่คุณเลือก</span>'
                      : '';
                  return `
                    <div class="ex30-sol-ch ${chCls}">
                      <span class="ex30-sol-ch-key">${esc(thKey)}</span>
                      <div class="ex30-sol-ch-body">
                        ${ch.text ? `<span>${formatInlineArrows(ch.text)}</span>` : ''}
                        ${ch.img ? `<img class="ex30-ch-img ex30-sol-img" src="${esc(ch.img)}" referrerpolicy="no-referrer" onerror="if(!this.dataset.fb){this.dataset.fb='1';var m=this.src.match(/\\/d\\/([a-zA-Z0-9_-]+)/);if(m){this.src='https://drive.google.com/thumbnail?id='+m[1]+'&sz=w1200';return;}}this.style.display='none'" alt="ภาพตัวเลือก ${esc(thKey)}" />` : ''}
                      </div>
                      ${tagHtml}
                    </div>`;
                })
                .join('')}</div>`;
            } else {
              compareHtml = `
                <div class="ex30-sol-compare-grid">
                  <div class="ex30-sol-cbox ${d.correct ? 'is-ok' : 'is-no'}">
                    <span class="ex30-sol-clbl">คำตอบของคุณ</span>
                    <div class="ex30-sol-cval">${esc(fmtAns(d.given, d.q_type))}</div>
                  </div>
                  <div class="ex30-sol-cbox is-ok">
                    <span class="ex30-sol-clbl">เฉลยที่ถูกต้อง</span>
                    <div class="ex30-sol-cval">${esc(fmtAns(d.answer, d.q_type))}</div>
                  </div>
                </div>`;
            }

            const expHtml =
              d.explanation || d.explanation_img
                ? `<div class="ex30-exp-box">
                    <div class="ex30-exp-title">💡 คำอธิบายเฉลย</div>
                    ${d.explanation ? `<div class="ex30-exp-txt">${formatInlineArrows(d.explanation)}</div>` : ''}
                    ${d.explanation_img ? `<img class="ex30-qimg ex30-sol-img" style="margin-top:8px;max-height:240px" src="${esc(d.explanation_img)}" referrerpolicy="no-referrer" alt="ภาพเฉลย" />` : ''}
                  </div>`
                : '';

            return `
              <article class="ex30-sol-item ${stateCls}">
                <div class="ex30-sol-top">
                  <div class="ex30-sol-id">
                    <span class="ex30-sol-badge ${stateCls}">${stateIcon}</span>
                    <strong class="ex30-sol-num">ข้อที่ ${idx + 1}</strong>
                    ${parsedSol.sourceTag ? `<span class="ex30-srctag">${esc(parsedSol.sourceTag)}</span>` : ''}
                    <span class="ex30-sol-state ${stateCls}">${stateLabel}</span>
                    <span class="ex30-sol-pts">${scoreLabel}</span>
                  </div>
                  <span class="ex30-sol-topic">${esc(topicLbl)}</span>
                </div>
                <div class="ex30-sol-body">
                  <div class="ex30-qbox is-sol">
                    <div class="ex30-sol-q">${parsedSol.html}</div>
                    ${qImgHtml}
                  </div>
                  ${compareHtml}
                  ${expHtml}
                  <div class="ex30-sol-tools">
                    <button type="button" class="ex30-sol-tool is-mito" data-ask-mito="${idx}">${authUser ? '🤖 ถามน้อง Mito อธิบายเพิ่ม' : '🔒 🤖 ถามน้อง Mito อธิบายเพิ่ม (สมาชิก)'}</button>
                    <button type="button" class="ex30-sol-tool" data-rep-q="${idx}">🚩 แจ้งโจทย์/เฉลยผิด</button>
                  </div>
                  <div class="ex30-mito-slot" data-mito-slot="${idx}"></div>
                </div>
              </article>`;
          })
          .join('')
      : `<div class="ex30-loading">${esc(r.legacy_notice || 'ไม่มีข้อสอบในตัวกรองนี้')}</div>`;

    const pendingBanner = r.pending_review_count
      ? `<div class="ex30-exp-box" style="background:#fffbeb;border-color:#fde68a;color:#92400e"><strong>⏳ มีข้อสอบอัตนัยรอครูตรวจ ${r.pending_review_count} ข้อ (เต็ม ${r.pending_review_points} คะแนน)</strong> — คะแนนด้านบนคือคะแนนส่วนที่ตรวจอัตโนมัติ เมื่อครูตรวจอัตนัยเสร็จคะแนนรวมจะอัปเดตให้อัตโนมัติครับ</div>`
      : '';

    app.innerHTML = `
      <div class="ex30-res-wrap">
        <article class="ex30-res-card">
          <div class="ex30-res-banner ${tier.cls}">
            <div class="ex30-score-ring" style="--pct:${r.percent}%"><b>${r.percent}%</b><small>${r.score}/${r.max_score} คะแนน</small></div>
            <div class="ex30-res-copy">
              <div class="ex30-hero-who" style="padding:4px 11px 4px 4px">
                <img src="${esc(studentProfile.avatar)}" alt="" style="width:28px;height:28px" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='../website/assets/welcome.webp'" />
                <span>${esc(authUser ? studentProfile.name : 'ผู้ทดลองสอบ BioAre')}</span>
              </div>
              <span class="ex30-res-tier">${tier.badge}${r.coin_reward ? ` · 🪙 +${r.coin_reward} Coin` : ''}</span>
              <h2>${esc(s.exam.title)}</h2>
              <p>${tier.msg}</p>
            </div>
          </div>

          <div class="ex30-res-body">
            <div class="ex30-res-kpis">
              <div class="ex30-rkpi is-ok"><span>ตอบถูก</span><strong>${rightCnt} ข้อ</strong></div>
              <div class="ex30-rkpi is-no"><span>ตอบผิด / เว้น</span><strong>${wrongCnt} ข้อ</strong></div>
              <div class="ex30-rkpi"><span>เวลาที่ใช้</span><strong>${fmtClock(s.durSec || 0)}</strong></div>
            </div>
            <div class="ex30-res-acts is-3">
              ${returnUrl ? `<a class="ex30-btn is-primary" href="${esc(returnUrl)}">← กลับไปเรียนวิดีโอต่อ</a>` : `<button type="button" class="ex30-btn is-primary" id="ex30BackHome">${s.isHistoryReview ? '← กลับสถิติของฉัน' : '← กลับคลังข้อสอบ'}</button>`}
              <button type="button" class="ex30-btn" id="ex30ShareCardBtn">📸 บันทึกการ์ดผลสอบ</button>
              <button type="button" class="ex30-btn" id="ex30RetryBtn">${s.mode === 'custom' ? '🎲 สุ่มฝึกใหม่' : '🔄 ทำชุดนี้อีกครั้ง'}</button>
            </div>
          </div>
        </article>

        ${pendingBanner}
        ${guestBanner}
        ${topicHtml}

        <div class="ex30-sol-head">
          <h3 style="margin:0;font-size:17px;color:#221842">📖 เฉลยละเอียดรายข้อ</h3>
          <div class="ex30-sol-filters">
            <button type="button" class="ex30-chip-btn ${solFilter === 'all' ? 'is-active' : ''}" data-sf="all">ทั้งหมด (${(r.detail || []).length})</button>
            <button type="button" class="ex30-chip-btn ${solFilter === 'wrong' ? 'is-active' : ''}" data-sf="wrong">✕ ข้อที่ผิด (${wrongCnt})</button>
            <button type="button" class="ex30-chip-btn ${solFilter === 'right' ? 'is-active' : ''}" data-sf="right">✓ ข้อที่ถูก (${rightCnt})</button>
          </div>
        </div>
        <div class="ex30-sol-list">${solHtml}</div>
      </div>
    `;

    document.getElementById('ex30BackHome')?.addEventListener('click', () => {
      if (s.isHistoryReview) tab = 'history';
      renderCatalog();
    });
    document.getElementById('ex30ShareCardBtn')?.addEventListener('click', () => downloadScoreCard(s, r));
    document.getElementById('ex30RetryBtn').onclick = () => {
      if (s.mode === 'chapter_quiz') startChapterQuiz(s.exam.id);
      else if (s.mode === 'custom') { tab = 'custom'; renderCatalog(); }
      else startExam(s.exam.id);
    };
    app.querySelectorAll('[data-sf]').forEach((b) => {
      b.onclick = () => { solFilter = b.dataset.sf; renderResult(s, r); };
    });
    app.querySelectorAll('[data-mito-slot]').forEach((slot) => {
      const i = Number(slot.dataset.mitoSlot);
      const cacheKey = `sol:${r.attempt_id || s.attempt_id || s.exam?.id}:${i}`;
      if (mitoThreadCache.has(cacheKey)) {
        const qItem = s.questions[i] || {};
        renderInlineMitoPanel(slot, cacheKey, qItem.topic || s.exam?.title || 'ชีววิทยา');
      }
    });
    app.querySelectorAll('[data-ask-mito]').forEach((b) => {
      b.onclick = () => {
        const i = Number(b.dataset.askMito);
        const slot = app.querySelector(`[data-mito-slot="${i}"]`);
        if (!slot) return;
        const qItem = s.questions[i] || {};
        const dItem = (r.detail || [])[i] || {};
        const cacheKey = `sol:${r.attempt_id || s.attempt_id || s.exam?.id}:${i}`;
        const promptText = buildQuestionMitoPrompt(qItem, dItem);
        askInlineMito(slot, cacheKey, promptText, qItem.topic || s.exam?.title || 'ชีววิทยา');
      };
    });
    app.querySelectorAll('[data-rep-q]').forEach((b) => {
      b.onclick = () => {
        const i = Number(b.dataset.repQ);
        const qItem = s.questions[i] || {};
        const dItem = (r.detail || [])[i] || {};
        openIssueReportModal(s, i + 1, qItem, dItem);
      };
    });
    app.querySelectorAll('.ex30-sol-img').forEach((img) => {
      img.style.cursor = 'zoom-in';
      img.addEventListener('click', () => { zoomImg.src = img.src; zoomDlg.showModal(); });
    });
  }

  function openIssueReportModal(s, displayNo, qItem, dItem) {
    document.getElementById('ex30RepBackdrop')?.remove();
    const bd = document.createElement('div');
    bd.id = 'ex30RepBackdrop';
    bd.className = 'ex30-rev-backdrop';
    bd.innerHTML = `
      <div class="ex30-rev-modal" style="max-width:480px" role="dialog" aria-modal="true">
        <div class="ex30-rev-head">
          <div>
            <h2>🚩 แจ้งแก้ไขโจทย์ / เฉลย (ข้อที่ ${displayNo})</h2>
            <p>${esc(s.exam.title)}</p>
          </div>
          <button type="button" class="ex30-rev-x" id="ex30RepClose">×</button>
        </div>
        <div style="padding:16px 20px;display:grid;gap:12px">
          <label style="display:grid;gap:6px;font:700 13px 'Anuphan',sans-serif;color:#2e2063">
            หัวข้อปัญหาที่พบ
            <select id="ex30RepReason" style="padding:10px 12px;border-radius:12px;border:1.5px solid #dfd6fa;font-family:inherit;font-size:14px">
              <option value="เฉลยคลาดเคลื่อน">เฉลยคลาดเคลื่อน / ไม่ตรงกับเนื้อหา</option>
              <option value="โจทย์หรือตัวเลือกพิมพ์ผิด">โจทย์หรือตัวเลือกพิมพ์ผิด</option>
              <option value="ภาพประกอบไม่แสดง">ภาพประกอบไม่แสดง / ไม่ชัด</option>
              <option value="อื่นๆ">อื่นๆ</option>
            </select>
          </label>
          <label style="display:grid;gap:6px;font:700 13px 'Anuphan',sans-serif;color:#2e2063">
            รายละเอียดเพิ่มเติม (ไม่บังคับ)
            <textarea id="ex30RepDetail" rows="3" placeholder="เช่น คำตอบน่าจะเป็นข้อ ค เพราะ..." style="padding:10px 12px;border-radius:12px;border:1.5px solid #dfd6fa;font-family:inherit;font-size:14px;resize:vertical"></textarea>
          </label>
          <div id="ex30RepMsg" style="font-size:13px;font-weight:700;color:#059669"></div>
        </div>
        <div class="ex30-rev-foot">
          <button type="button" class="ex30-btn" id="ex30RepCancel">ยกเลิก</button>
          <button type="button" class="ex30-btn is-primary" id="ex30RepSend">ส่งแจ้งทีมติวเตอร์</button>
        </div>
      </div>`;
    document.body.appendChild(bd);
    const close = () => bd.remove();
    document.getElementById('ex30RepClose').onclick = close;
    document.getElementById('ex30RepCancel').onclick = close;
    bd.onclick = (e) => { if (e.target === bd) close(); };
    document.getElementById('ex30RepSend').onclick = async () => {
      const btn = document.getElementById('ex30RepSend');
      const msg = document.getElementById('ex30RepMsg');
      btn.disabled = true;
      btn.textContent = 'กำลังส่งแจ้ง…';
      try {
        await apiFetch('/api/exam/report-issue', {
          method: 'POST',
          body: JSON.stringify({
            exam_id: qItem.source_exam_id || s.exam.id || '',
            exam_title: s.exam.title || '',
            q_no: displayNo,
            orig_q_no: qItem.source_q_no || qItem.q_no || displayNo,
            question_snippet: String(qItem.question || dItem.question || '').slice(0, 150),
            reason: document.getElementById('ex30RepReason').value,
            detail: document.getElementById('ex30RepDetail').value
          })
        });
        msg.textContent = '✅ ส่งแจ้งทีมติวเตอร์เรียบร้อยแล้ว ขอบคุณมากครับ!';
        setTimeout(close, 1100);
      } catch (err) {
        btn.disabled = false;
        btn.textContent = 'ส่งแจ้งทีมติวเตอร์';
        msg.style.color = '#be123c';
        msg.textContent = '⚠️ ส่งไม่สำเร็จ: ' + err.message;
      }
    };
  }

  function downloadScoreCard(s, r) {
    const W = 1080, H = 1350;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');

    // Background Aurora Gradient
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#3e1fa8');
    bg.addColorStop(0.5, '#6640df');
    bg.addColorStop(1, '#9b78f8');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Decorative glow orbs
    const orb1 = ctx.createRadialGradient(900, 180, 10, 900, 180, 340);
    orb1.addColorStop(0, 'rgba(255,255,255,0.22)');
    orb1.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = orb1; ctx.fillRect(0, 0, W, H);

    // Inner Pearl White Certificate Card
    const rr = (x, y, w, h, rad) => {
      ctx.beginPath(); ctx.moveTo(x + rad, y); ctx.arcTo(x + w, y, x + w, y + h, rad);
      ctx.arcTo(x + w, y + h, x, y + h, rad); ctx.arcTo(x, y + h, x, y, rad);
      ctx.arcTo(x, y, x + w, y, rad); ctx.closePath();
    };
    ctx.fillStyle = 'rgba(255,255,255,0.97)';
    rr(72, 130, W - 144, H - 240, 48); ctx.fill();

    // Header brand
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 34px Anuphan, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✦  BIOARE ACADEMY · EXAM SCORE CARD  ✦', W / 2, 86);

    // Student name & title
    const studentName = authUser ? studentProfile.name : 'ผู้ทดลองสอบ BioAre';
    ctx.fillStyle = '#6c49dc';
    ctx.font = '700 28px Anuphan, sans-serif';
    ctx.fillText(studentName, W / 2, 224);

    ctx.fillStyle = '#1f1548';
    ctx.font = '800 38px Anuphan, sans-serif';
    const ttl = String(s.exam.title || 'BioAre Exam');
    ctx.fillText(ttl.length > 34 ? ttl.slice(0, 34) + '…' : ttl, W / 2, 286);

    // Score Ring
    const cx = W / 2, cy = 540, rad = 162;
    ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.lineWidth = 28; ctx.strokeStyle = '#efeafd'; ctx.stroke();

    const pct = Math.max(0, Math.min(100, Number(r.percent || 0)));
    ctx.beginPath();
    ctx.arc(cx, cy, rad, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * pct) / 100);
    ctx.lineWidth = 28; ctx.lineCap = 'round';
    ctx.strokeStyle = pct >= 80 ? '#10b981' : pct >= 60 ? '#6944df' : '#f59e0b';
    ctx.stroke();

    ctx.fillStyle = '#231652';
    ctx.font = '800 84px Anuphan, sans-serif';
    ctx.fillText(`${pct}%`, cx, cy + 16);
    ctx.fillStyle = '#6a5f94';
    ctx.font = '700 28px Anuphan, sans-serif';
    ctx.fillText(`${r.score} / ${r.max_score} คะแนน`, cx, cy + 68);

    // Rank Pill
    const rankLabel = pct >= 85 ? '👑 BIO LEGEND · แม่นยำระดับท็อป' : pct >= 70 ? '🔥 BIO ACE · พร้อมลงสนามสอบ' : pct >= 50 ? '⚡ BIO CHALLENGER · พัฒนาได้ดี' : '🌱 BIO EXPLORER · ลุยเก็บจุดอ่อนต่อ!';
    ctx.fillStyle = '#f2edff';
    rr(240, 745, W - 480, 66, 33); ctx.fill();
    ctx.fillStyle = '#4e2eb8';
    ctx.font = '800 27px Anuphan, sans-serif';
    ctx.fillText(rankLabel, cx, 788);

    // Top 3 Topic Breakdown Bars
    const topics = (r.topic_breakdown || []).slice(0, 3);
    let ty = 876;
    ctx.textAlign = 'left';
    for (const t of topics) {
      ctx.fillStyle = '#2c1e60';
      ctx.font = '700 24px Anuphan, sans-serif';
      const tn = String(t.topic || '').slice(0, 32);
      ctx.fillText(tn, 140, ty);
      ctx.textAlign = 'right';
      ctx.fillStyle = t.accuracy >= 80 ? '#059669' : t.accuracy < 60 ? '#e11d48' : '#5837c7';
      ctx.fillText(`${t.correct}/${t.total} (${t.accuracy}%)`, W - 140, ty);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#ede8fc'; rr(140, ty + 16, W - 280, 18, 9); ctx.fill();
      ctx.fillStyle = t.accuracy >= 80 ? '#10b981' : t.accuracy < 60 ? '#f43f5e' : '#6c48e0';
      rr(140, ty + 16, Math.max(18, ((W - 280) * t.accuracy) / 100), 18, 9); ctx.fill();
      ty += 82;
    }

    // Footer watermark
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = '700 26px Anuphan, sans-serif';
    ctx.fillText('ฝึกทำข้อสอบชีววิทยาฟรีที่ bioare.online/exam', cx, H - 52);

    const a = document.createElement('a');
    a.download = `BioAre-Score-${pct}pct.png`;
    a.href = cv.toDataURL('image/png');
    a.click();
  }

  // ================= INLINE MITO AI EXPLANATION ENGINE (v30.79) =================
  const mitoThreadCache = new Map(); // cacheKey -> { open, loading, error, msgs: [{role:'user'|'model', text, hidden?}] }

  function fmtAns(val, qt) {
    if (qt === 'mcq' || qt === 'multi') {
      return String(val || '').split(',').map((k) => KEY_TO_TH[k.trim()] || k.trim()).filter(Boolean).join(', ') || 'ไม่ได้ตอบ';
    }
    if (val && typeof val === 'object') {
      return Object.entries(val).map(([k, v]) => `${k} → ${v}`).join(', ') || 'ไม่ได้ตอบ';
    }
    return String(val || '').trim() || 'ไม่ได้ตอบ';
  }

  function formatMitoReply(raw) {
    return esc(String(raw || '').trim())
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/^\s*[-•]\s+/gm, '• ');
  }

  function buildQuestionMitoPrompt(qItem, dItem) {
    const qText = String(qItem?.question || dItem?.question || '').replace(/\s+/g, ' ').trim();
    const ansRaw = String(dItem?.answer || '').trim();
    let ansDesc = fmtAns(dItem?.answer, dItem?.q_type || qItem?.q_type);
    if (Array.isArray(qItem?.choices) && ansRaw) {
      const keys = ansRaw.split(',').map((k) => k.trim().toUpperCase());
      const matched = qItem.choices
        .filter((c) => keys.includes(String(c.key || '').toUpperCase()))
        .map((c) => `${KEY_TO_TH[c.key] || c.key}. ${String(c.text || '').trim()}`);
      if (matched.length) ansDesc = matched.join(' / ');
    }
    let givenDesc = '';
    const givenRaw = String(dItem?.given || '').trim();
    if (!dItem?.correct && givenRaw && Array.isArray(qItem?.choices)) {
      const gKeys = givenRaw.split(',').map((k) => k.trim().toUpperCase());
      const gMatch = qItem.choices
        .filter((c) => gKeys.includes(String(c.key || '').toUpperCase()))
        .map((c) => `${KEY_TO_TH[c.key] || c.key}. ${String(c.text || '').trim()}`);
      if (gMatch.length) givenDesc = ` (นักเรียนตอบ: ${gMatch.join(' / ')})`;
    }
    const base = `ช่วยอธิบายโจทย์ข้อนี้ให้เข้าใจง่าย กระชับ และบอกเหตุผลว่าทำไมเฉลยถึงถูก:\nโจทย์: ${qText.slice(0, 380)}\nเฉลย: ${ansDesc.slice(0, 140)}${givenDesc.slice(0, 100)}`;
    return base.slice(0, 680);
  }

  async function callMitoInline(question, history, topic) {
    const cfg = window.AREWARIN_CONFIG || window.BIOARE_CONFIG || {};
    const sbUrl = cfg.SUPABASE_URL || 'https://ihmiqtwclnqrezsnswfz.supabase.co';
    const sbKey = cfg.SUPABASE_ANON_KEY || 'sb_publishable_wODtFcX141odUfA1FxZckQ_OXXkOZLR';
    const endpoint = new URL('/functions/v1/bioare-mito', sbUrl);
    const res = await fetch(endpoint, {
      method: 'POST',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      headers: { 'Content-Type': 'application/json', apikey: sbKey },
      body: JSON.stringify({
        question: String(question || '').slice(0, 690),
        history: (history || []).slice(-6),
        page: 'ห้องสอบ',
        topic: String(topic || '').slice(0, 48)
      }),
      signal: AbortSignal.timeout(30000)
    });
    if (res.status === 429) throw new Error('ขณะนี้น้อง Mito มีผู้ใช้งานจำนวนมาก กรุณารอสักครู่แล้วกดลองใหม่นะครับ');
    if (!res.ok) throw new Error('เชื่อมต่อน้อง Mito AI ไม่สำเร็จ กรุณาลองอีกครั้งครับ');
    const data = await res.json().catch(() => ({}));
    if (!data.reply) throw new Error('น้อง Mito ไม่สามารถตอบคำถามนี้ได้ในขณะนี้');
    return data.reply;
  }

  function renderInlineMitoPanel(slotEl, cacheKey, topic) {
    if (!slotEl) return;
    const st = mitoThreadCache.get(cacheKey);
    if (!st || !st.open) {
      slotEl.innerHTML = '';
      return;
    }
    const visibleMsgs = (st.msgs || []).filter((m) => !m.hidden);
    const hasReply = visibleMsgs.some((m) => m.role === 'model');
    const msgsHtml = visibleMsgs
      .map((m) => `<div class="ex30-mito-msg ${m.role === 'user' ? 'is-user' : 'is-ai'}">${m.role === 'user' ? esc(m.text) : formatMitoReply(m.text)}</div>`)
      .join('');
    const thinkHtml = st.loading
      ? `<div class="ex30-mito-think-card">
          <div class="ex30-mito-think"><span class="ex30-mito-dots"><span></span><span></span><span></span></span><span>น้อง Mito กำลังวิเคราะห์โจทย์และเรียบเรียงคำอธิบายให้…</span></div>
          <div class="ex30-mito-skel"><span style="width:94%"></span><span style="width:78%"></span><span style="width:62%"></span></div>
        </div>`
      : '';
    const errHtml = st.error
      ? `<div class="ex30-mito-msg is-err">${esc(st.error)} <button type="button" class="ex30-sol-tool" data-mito-retry style="margin-left:6px">ลองใหม่ ↻</button></div>`
      : '';
    const chipsHtml =
      hasReply && !st.loading
        ? `<div class="ex30-mito-chips">
            <button type="button" data-mito-chip="สรุปประเด็นสำคัญข้อนี้เป็น 3 ข้อย่อยสั้นๆ จำง่าย">✨ สรุปสั้น 3 ข้อ</button>
            <button type="button" data-mito-chip="ขอเทคนิคช่วยจำเรื่องนี้แบบเข้าใจง่ายๆ ไม่ลืมในห้องสอบ">🧠 เทคนิคจำง่ายๆ</button>
            <button type="button" data-mito-chip="ข้อนี้มีจุดหลอกที่คนมักตอบผิดตรงไหนบ้าง">⚠️ จุดหลอกข้อสอบ</button>
          </div>`
        : '';

    slotEl.innerHTML = `
      <div class="ex30-mito-box">
        <div class="ex30-mito-head">
          <div class="ex30-mito-head-l">
            <span class="ex30-mito-av"><img src="../website/assets/welcome.webp" alt="น้อง Mito" /></span>
            <div>
              <div class="ex30-mito-title-row"><strong>น้อง Mito AI</strong><span class="ex30-mito-badge">✦ อธิบายเฉพาะข้อ</span></div>
              <small>คิดและตอบตรงใต้ข้อสอบ ถามต่อได้ทันที</small>
            </div>
          </div>
          <button type="button" class="ex30-mito-close" data-mito-close aria-label="ซ่อนคำอธิบาย">✕</button>
        </div>
        <div class="ex30-mito-body">
          ${msgsHtml}
          ${thinkHtml}
          ${errHtml}
          ${chipsHtml}
        </div>
        <form class="ex30-mito-form" data-mito-form>
          <input type="text" maxlength="400" placeholder="สงสัยตรงไหน พิมพ์ถามน้อง Mito ต่อได้เลย…" ${st.loading ? 'disabled' : ''} />
          <button type="submit" ${st.loading ? 'disabled' : ''} aria-label="ส่งคำถาม">↑</button>
        </form>
      </div>
    `;

    slotEl.querySelector('[data-mito-close]')?.addEventListener('click', () => {
      st.open = false;
      renderInlineMitoPanel(slotEl, cacheKey, topic);
    });
    slotEl.querySelectorAll('[data-mito-chip]').forEach((cb) => {
      cb.onclick = () => {
        if (st.loading) return;
        runMitoTurn(slotEl, cacheKey, cb.dataset.mitoChip, topic, false);
      };
    });
    slotEl.querySelector('[data-mito-retry]')?.addEventListener('click', () => {
      const lastUser = [...(st.msgs || [])].reverse().find((m) => m.role === 'user');
      if (lastUser) runMitoTurn(slotEl, cacheKey, lastUser.text, topic, true);
    });
    slotEl.querySelector('[data-mito-form]')?.addEventListener('submit', (e) => {
      e.preventDefault();
      if (st.loading) return;
      const inp = e.target.querySelector('input');
      const txt = String(inp?.value || '').trim();
      if (!txt) return;
      if (/(?:\d[ -]?){9,}|\S+@\S+\.\S+|(?:password|รหัสผ่าน)\s*[:=]/i.test(txt)) {
        st.error = 'ช่วยลบข้อมูลส่วนตัวก่อนส่งข้อความนะครับ';
        renderInlineMitoPanel(slotEl, cacheKey, topic);
        return;
      }
      inp.value = '';
      runMitoTurn(slotEl, cacheKey, txt, topic, false);
    });
  }

  function renderMitoMemberGate(slotEl, cacheKey) {
    const loginHref = `../register/index.html?view=login&return=${encodeURIComponent(location.href)}`;
    const signupHref = `../register/index.html?view=signup&return=${encodeURIComponent(location.href)}`;
    slotEl.innerHTML = `
      <div class="ex30-mito-box is-locked">
        <div class="ex30-mito-head">
          <div class="ex30-mito-head-l">
            <span class="ex30-mito-av"><img src="../website/assets/welcome.webp" alt="น้อง Mito" /></span>
            <div>
              <div class="ex30-mito-title-row"><strong>น้อง Mito AI</strong><span class="ex30-mito-badge is-lock">🔒 เฉพาะสมาชิก</span></div>
              <small>สมัครสมาชิก BioAre ฟรี เพื่อให้น้อง Mito อธิบายโจทย์ละเอียดทีละข้อ</small>
            </div>
          </div>
          <button type="button" class="ex30-mito-close" data-mito-close aria-label="ปิด">✕</button>
        </div>
        <div class="ex30-mito-body">
          <div class="ex30-mito-gate">
            <strong>✨ ปลดล็อกน้อง Mito AI ผู้ช่วยติวชีวะส่วนตัวฟรี!</strong>
            <p>เพียงสมัครสมาชิกหรือเข้าสู่ระบบด้วย LINE (ใช้เวลา 10 วินาที · ฟรีไม่มีค่าใช้จ่าย) น้อง Mito จะช่วยอธิบายโจทย์ข้อนี้แบบเข้าใจง่าย บอกเทคนิคจำ จุดหลอกข้อสอบ และพิมพ์ถามต่อได้ทันทีครับ</p>
            <div class="ex30-mito-gate-acts">
              <a class="ex30-btn is-primary" href="${esc(signupHref)}">✨ สมัครสมาชิกฟรี →</a>
              <a class="ex30-btn" href="${esc(loginHref)}">เข้าสู่ระบบ / LINE</a>
            </div>
          </div>
        </div>
      </div>
    `;
    slotEl.querySelector('[data-mito-close]')?.addEventListener('click', () => {
      mitoThreadCache.delete(cacheKey);
      slotEl.innerHTML = '';
    });
  }

  async function runMitoTurn(slotEl, cacheKey, promptText, topic, isRetry) {
    if (!authUser) {
      renderMitoMemberGate(slotEl, cacheKey);
      return;
    }
    const st = mitoThreadCache.get(cacheKey);
    if (!st || st.loading) return;
    const history = (st.msgs || []).map((m) => ({ role: m.role, text: m.text }));
    if (!isRetry) {
      st.msgs.push({ role: 'user', text: promptText, hidden: st.msgs.length === 0 });
    }
    st.loading = true;
    st.error = '';
    renderInlineMitoPanel(slotEl, cacheKey, topic);
    try {
      const reply = await callMitoInline(promptText, isRetry ? history.slice(0, -1) : history, topic);
      st.msgs.push({ role: 'model', text: reply });
    } catch (err) {
      st.error = err.message || 'ยังเชื่อมต่อน้อง Mito ไม่ได้ กรุณาลองใหม่อีกครั้ง';
    } finally {
      st.loading = false;
      renderInlineMitoPanel(slotEl, cacheKey, topic);
    }
  }

  function askInlineMito(slotEl, cacheKey, initPrompt, topic) {
    if (!authUser) {
      if (slotEl.querySelector('.ex30-mito-box.is-locked')) {
        slotEl.innerHTML = '';
        return;
      }
      renderMitoMemberGate(slotEl, cacheKey);
      slotEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return;
    }
    let st = mitoThreadCache.get(cacheKey);
    if (st && st.msgs.some((m) => m.role === 'model')) {
      st.open = !st.open;
      renderInlineMitoPanel(slotEl, cacheKey, topic);
      if (st.open) slotEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return;
    }
    st = { open: true, loading: false, error: '', msgs: [] };
    mitoThreadCache.set(cacheKey, st);
    slotEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    runMitoTurn(slotEl, cacheKey, initPrompt, topic, false);
  }

  async function boot() {
    const withTimeout = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(() => r(null), ms))]);
    const qs = new URLSearchParams(location.search);
    const quizId = qs.get('quiz');
    const assignId = qs.get('assign');
    const examId = qs.get('exam');
    const reviewId = qs.get('review');
    const initTab = qs.get('tab');
    const initMode = qs.get('mode');
    const openPass = qs.get('open_pass') === '1';
    const openPlan = qs.get('plan') || '';
    const initCount = Number(qs.get('count') || 0);
    if (initTab === 'custom' || initTab === 'history') tab = initTab;
    if (qs.get('instant') === '1') customCfg.instantMode = true;
    if (initCount >= 1 && initCount <= 200) {
      customCfg.count = Math.floor(initCount);
      customCfg.durationMinutes = Math.max(5, Math.round(customCfg.count * 1.5));
    }

    // Start auth & passStatus in parallel so nothing blocks catalog rendering!
    const authPromise = withTimeout(loadAuth(), 3500);
    const passPromise = authPromise.then(() =>
      withTimeout(window.BioExamPass30?.fetchStatus?.().catch(() => null), 4500)
    );
    passPromise.then((st) => {
      if (st) {
        passStatus = st;
        if (!activeSession && catalog.length && tab === 'catalog') renderCatalog();
      }
    });

    await authPromise;
    if (assignId) return startAssignment(assignId);
    if (quizId) return startChapterQuiz(quizId);
    if (reviewId) return openReviewAttempt(reviewId);

    // Instant render from recent local cache while fresh catalog loads in background
    const hadCache = !examId && initMode !== 'wrong' && tryLoadLocalCatalogCache();
    if (hadCache) renderCatalog();

    try {
      await loadCatalog();
      if (initMode === 'wrong') return startWrongBankDrill(initCount || 20);
      if (examId) {
        const found = catalog.find((x) => x.id === examId);
        if (found) return renderBriefing(found);
        return startExam(examId);
      }
      renderCatalog();
      if (openPass && window.BioExamPass30?.openModal) {
        try { history.replaceState(null, '', location.pathname); } catch {}
        await passPromise;
        window.BioExamPass30.openModal({
          tab: 'buy',
          plan: openPlan || 'yearly',
          onUnlocked: (st) => { passStatus = st; renderCatalog(); },
          onClose: (st) => { if (st) { passStatus = st; renderCatalog(); } }
        });
      }
    } catch (err) {
      if (!hadCache) {
        app.innerHTML = `<div class="ex30-loading" style="color:#be123c;display:grid;gap:12px;justify-items:center"><span>ยังเชื่อมต่อระบบข้อสอบไม่สำเร็จ (${esc(err.message)})</span><button type="button" class="ex30-btn is-primary" onclick="location.reload()">ลองโหลดใหม่อีกครั้ง</button></div>`;
      }
    }
  }

  boot();
})();
