/* ============================================================================
   BioAre ePort Prepare v30.108 — Editorial Atelier Edition
   - Mandatory BioAre Login + Full Thai PDPA Consent & Privacy Rights Center
   - Hardcover Folio Book Shelf (1 Folder = 1 Target Faculty + University)
   - Auto Criteria Lookup by น้อง Mito AI + Interactive 5-Year Tabs (TCAS66–70)
   - Google Drive Image Links ONLY + Regenerate ("สร้างคำใหม่") on Every AI Draft
   - 4 Magazine-Grade A4 Templates & 10-Page TCAS PDF Export
   ============================================================================ */
(() => {
  'use strict';

  const esc = (v) =>
    String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const app = document.getElementById('epApp');
  const userBar = document.getElementById('epUserBar');
  const apiBase = () =>
    String(window.BIOARE_EXAM_API || window.BIOARE_CONFIG?.EXAM_API_URL || 'https://bioare-exam-api.arewarin-biology.workers.dev').replace(/\/+$/, '');
  const sb = () => window.AreWarinAPI?.sb || null;
  const LOCAL_KEY_PREFIX = 'bioare_eport_folders_v30106_';
  const PDPA_VERSION = '2026-v1';

  // Crisp Lucide-style inline SVG icons
  const svg = (d, cls = '') => `<svg class="ep-ico ${cls}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const ICO = {
    folder: svg('<path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"/>'),
    sparkle: svg('<path d="M12 3l1.9 5.3L19 10.2l-5.1 1.9L12 17.5l-1.9-5.4L5 10.2l5.1-1.9L12 3Z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z"/>'),
    cloud: svg('<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>'),
    book: svg('<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>'),
    shield: svg('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>'),
    edit: svg('<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>'),
    trash: svg('<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>'),
    plus: svg('<path d="M12 5v14"/><path d="M5 12h14"/>', 'is-lg'),
    refresh: svg('<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>'),
    copy: svg('<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>'),
    check: svg('<path d="M20 6 9 17l-5-5"/>'),
    print: svg('<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect width="12" height="8" x="6" y="14"/>'),
    back: svg('<path d="m15 18-6-6 6-6"/>'),
    user: svg('<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>'),
    download: svg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>')
  };

  const SILHOUETTE_SVG = `<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="40" r="21"/><path d="M22 108c4-24 20-36 38-36s34 12 38 36"/><path d="M44 74l16 14 16-14"/></svg>`;

  // Authentic BioAre Dreamy Pastel Watercolor Themes + 3D Science Artwork per Faculty
  const FACULTY_PRESETS = [
    { name: 'คณะทันตแพทยศาสตร์', rx: /ทันต|dent/i, code: 'DENTISTRY', pastel: 'linear-gradient(135deg, #e7f0ff 0%, #f1e9ff 100%)', ink: '#253270', deep: '#4661d6', accent: '#5a52db', art: '../website/assets/exam.webp', pal: 'science' },
    { name: 'คณะสัตวแพทยศาสตร์', rx: /สัตว|vet/i, code: 'VETERINARY', pastel: 'linear-gradient(135deg, #e4faf4 0%, #efeaff 100%)', ink: '#175249', deep: '#0f9480', accent: '#109983', art: '../website/assets/dna.webp', pal: 'pharmacy' },
    { name: 'คณะสหเวชศาสตร์ / เทคนิคการแพทย์', rx: /สหเวช|เทคนิคการแพทย์|allied/i, code: 'ALLIED HEALTH', pastel: 'linear-gradient(135deg, #f1e8ff 0%, #ffeef8 100%)', ink: '#432578', deep: '#7c4dff', accent: '#7c4dff', art: '../website/assets/dna.webp', pal: 'bioare' },
    { name: 'คณะแพทยศาสตร์', rx: /แพทย|med/i, code: 'MEDICINE', pastel: 'linear-gradient(135deg, #e4f6fc 0%, #efe8ff 100%)', ink: '#1b4965', deep: '#177e9e', accent: '#5d50d6', art: '../website/assets/dna.webp', pal: 'medical' },
    { name: 'คณะเภสัชศาสตร์', rx: /เภสัช|pharm/i, code: 'PHARMACY', pastel: 'linear-gradient(135deg, #e6fbf2 0%, #f2ebff 100%)', ink: '#145847', deep: '#0f9171', accent: '#109675', art: '../website/assets/course.webp', pal: 'pharmacy' },
    { name: 'คณะวิศวกรรมศาสตร์', rx: /วิศว|คอม|ai|eng/i, code: 'ENGINEERING', pastel: 'linear-gradient(135deg, #fff1e8 0%, #f3ecff 100%)', ink: '#78341c', deep: '#d96b38', accent: '#c95a2b', art: '../website/assets/books.webp', pal: 'engineering' },
    { name: 'คณะวิทยาศาสตร์ / ชีวเคมี', rx: /วิทย์|ชีว|เคมี|ฟิสิกส์|sci/i, code: 'SCIENCE', pastel: 'linear-gradient(135deg, #f2e8ff 0%, #e9f4ff 100%)', ink: '#3a2578', deep: '#7a52ec', accent: '#6d4ae0', art: '../website/assets/welcome.webp', pal: 'bioare' },
    { name: 'คณะพยาบาลศาสตร์', rx: /พยาบาล|nurs/i, code: 'NURSING', pastel: 'linear-gradient(135deg, #ffedf6 0%, #f1eaff 100%)', ink: '#75204d', deep: '#c94c87', accent: '#b83d78', art: '../website/assets/course.webp', pal: 'medical' }
  ];

  function resolveFacultyTheme(facultyName) {
    const s = String(facultyName || '');
    return FACULTY_PRESETS.find((p) => p.rx.test(s)) || { name: s, code: 'PORTFOLIO', pastel: 'linear-gradient(135deg, #f2e8ff 0%, #e8f3ff 100%)', ink: '#2f2356', deep: '#7a52ec', accent: '#6c4be0', art: '../website/assets/books.webp', pal: 'bioare' };
  }

  const UNI_DIRECTORY = [
    { name: 'มหาวิทยาลัยขอนแก่น', short: 'มข.', abbr: 'KKU', rx: /ขอนแก่น|kku/i, logo: '../website/uni-logos/kku.svg' },
    { name: 'จุฬาลงกรณ์มหาวิทยาลัย', short: 'จุฬาฯ', abbr: 'CU', rx: /จุฬา|chula|\bcu\b/i, logo: '../website/uni-logos/cu.svg' },
    { name: 'มหาวิทยาลัยมหิดล (ศิริราช)', short: 'มหิดล ศิริราช', abbr: 'MU', rx: /มหิดล|ศิริราช|รามา|mahidol/i, logo: '../website/uni-logos/mu.svg' },
    { name: 'มหาวิทยาลัยเชียงใหม่', short: 'มช.', abbr: 'CMU', rx: /เชียงใหม่|cmu/i, logo: '../website/uni-logos/cmu.svg' },
    { name: 'มหาวิทยาลัยธรรมศาสตร์', short: 'มธ.', abbr: 'TU', rx: /ธรรมศาสตร์|thammasat|\btu\b/i, logo: '../website/uni-logos/tu.svg' },
    { name: 'มหาวิทยาลัยเกษตรศาสตร์', short: 'มก.', abbr: 'KU', rx: /เกษตร|kasetsart|\bku\b/i, logo: '../website/uni-logos/ku.png' },
    { name: 'มหาวิทยาลัยศรีนครินทรวิโรฒ', short: 'มศว', abbr: 'SWU', rx: /ศรีนครินทร|มศว|swu/i, logo: '../website/uni-logos/swu.svg' },
    { name: 'สจล. (ลาดกระบัง)', short: 'สจล.', abbr: 'KMITL', rx: /ลาดกระบัง|สจล|kmitl/i, logo: '../website/uni-logos/kmitl.svg' },
    { name: 'มจธ. (บางมด)', short: 'มจธ.', abbr: 'KMUTT', rx: /บางมด|มจธ|ธนบุรี|kmutt/i, logo: '' },
    { name: 'มจพ. (พระนครเหนือ)', short: 'มจพ.', abbr: 'KMUTNB', rx: /พระนครเหนือ|มจพ|kmutnb/i, logo: '../website/uni-logos/kmutnb.png' },
    { name: 'มหาวิทยาลัยสงขลานครินทร์', short: 'ม.อ.', abbr: 'PSU', rx: /สงขลา|ม\.อ\.|psu/i, logo: '../website/uni-logos/psu.svg' },
    { name: 'มหาวิทยาลัยนเรศวร', short: 'มน.', abbr: 'NU', rx: /นเรศวร|มน\.|naresuan/i, logo: '../website/uni-logos/nu.png' },
    { name: 'มหาวิทยาลัยศิลปากร', short: 'ศิลปากร', abbr: 'SU', rx: /ศิลปากร|silpakorn/i, logo: '../website/uni-logos/su.svg' },
    { name: 'มหาวิทยาลัยมหาสารคาม', short: 'มมส.', abbr: 'MSU', rx: /สารคาม|มมส|msu/i, logo: '../website/uni-logos/msu.svg' }
  ];

  function resolveUniversityMeta(uniName) {
    const s = String(uniName || '').trim();
    const found = UNI_DIRECTORY.find((u) => u.rx.test(s));
    if (found) return found;
    const abbr = s.replace(/^มหาวิทยาลัย/, '').slice(0, 3) || 'UNI';
    return { name: s, short: s, abbr, logo: '' };
  }

  function renderUniLogo(uniName, sizeCls = '') {
    const u = resolveUniversityMeta(uniName);
    if (u.logo) {
      return `<span class="ep-uni-emblem ${sizeCls}" title="${esc(uniName || u.name)}"><img src="${esc(u.logo)}" alt="${esc(u.short)}" onerror="this.parentNode.innerHTML='<span class=ep-uni-mono>${esc(u.abbr)}</span>'" /></span>`;
    }
    return `<span class="ep-uni-emblem ${sizeCls}" title="${esc(uniName || u.name)}"><span class="ep-uni-mono">${esc(u.abbr)}</span></span>`;
  }

  const QUICK_UNIS = UNI_DIRECTORY.map((u) => u.name);

  const CATEGORIES = {
    olympiad: 'สอวน. / โอลิมปิกวิชาการ',
    academic: 'การแข่งขันวิชาการ',
    project: 'โครงงานวิทย์ / นวัตกรรม',
    camp: 'ค่ายวิชาชีพ / Shadowing',
    volunteer: 'จิตอาสาเพื่อสังคม',
    leadership: 'ภาวะผู้นำ / กิจกรรมโรงเรียน',
    certificate: 'เกียรติบัตรคัดสรร'
  };

  const LEVELS = {
    international: 'ระดับนานาชาติ',
    national: 'ระดับชาติ',
    regional: 'ระดับภาค',
    province: 'ระดับจังหวัด / เขต',
    school: 'ระดับโรงเรียน'
  };

  const COVER_TEMPLATES = [
    { key: 'editorial', name: 'Editorial Arch' },
    { key: 'split', name: 'Split Luxe' },
    { key: 'swiss', name: 'Minimal Swiss' },
    { key: 'aurora', name: 'BioAre Aurora' }
  ];

  const PALETTES = [
    { key: 'bioare', name: 'BioAre ม่วงลึก' },
    { key: 'medical', name: 'แพทย์ น้ำเงิน-เขียว' },
    { key: 'pharmacy', name: 'เภสัช เขียวมรกต' },
    { key: 'science', name: 'ทันตะ/วิทย์ น้ำเงิน' },
    { key: 'engineering', name: 'วิศวะ แดงอิฐ' }
  ];

  const DEFAULT_EDU = [
    { stage: 'ประถมศึกษา', school: '', grad_year: '', gpax: '' },
    { stage: 'มัธยมศึกษาตอนต้น (ม.1–ม.3)', school: '', grad_year: '', gpax: '' },
    { stage: 'มัธยมศึกษาตอนปลาย (ม.4–ม.6)', school: '', grad_year: '2569', gpax: '' }
  ];

  const BUDDHIST_YEARS = ['2570', '2569', '2568', '2567', '2566', '2565', '2564'];

  const DEFAULT_TERMS = [
    { term: 'ม.4 เทอม 1', gpax: '' },
    { term: 'ม.4 เทอม 2', gpax: '' },
    { term: 'ม.5 เทอม 1', gpax: '' },
    { term: 'ม.5 เทอม 2', gpax: '' },
    { term: 'ม.6 เทอม 1', gpax: '' }
  ];

  // ---------------- Google Drive Image Link Helper (STRICTLY Google Drive) ----------------
  function extractDriveFileId(raw) {
    const s = String(raw || '').trim();
    if (!s || !/(drive\.google\.com|docs\.google\.com|lh3\.googleusercontent\.com)/i.test(s)) return '';
    let m = s.match(/\/file\/d\/([a-zA-Z0-9_-]{15,})/);
    if (m) return m[1];
    m = s.match(/\/d\/([a-zA-Z0-9_-]{15,})/);
    if (m) return m[1];
    m = s.match(/[?&]id=([a-zA-Z0-9_-]{15,})/);
    return m ? m[1] : '';
  }
  function isValidDriveLink(raw) {
    const s = String(raw || '').trim();
    return !s || Boolean(extractDriveFileId(s));
  }
  function renderDriveImg(raw, alt = 'ภาพหลักฐานจาก Google Drive', cls = '') {
    const id = extractDriveFileId(raw);
    if (!id) return '';
    const u1 = `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w1000`;
    const u2 = `https://lh3.googleusercontent.com/d/${encodeURIComponent(id)}=w1000`;
    return `<img class="${esc(cls)}" src="${esc(u1)}" alt="${esc(alt)}" referrerpolicy="no-referrer" loading="lazy" onerror="if(!this.dataset.fb){this.dataset.fb='1';this.src='${esc(u2)}';}" />`;
  }

  function renderRingSvg(pct, large = false) {
    const r = 19;
    const c = 2 * Math.PI * r;
    const off = c - (Math.min(100, Math.max(0, pct)) / 100) * c;
    return `
      <div class="ep-ring ${large ? 'is-lg' : ''}">
        <svg viewBox="0 0 46 46" aria-hidden="true">
          <circle class="ep-ring-bg" cx="23" cy="23" r="${r}"/>
          <circle class="ep-ring-fg" cx="23" cy="23" r="${r}" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}"/>
        </svg>
        <span class="ep-ring-txt">${pct}%</span>
      </div>`;
  }

  // ---------------- App State ----------------
  let authUser = null;
  let accessToken = '';
  let isLocalDemoAuth = false;
  let view = 'shelf';
  let activeFolderId = '';
  let folderStep = 1;
  let activeYearIdx = 4; // default TCAS70 (latest)
  let guideGrade = 'm5'; // 'm4' | 'm5' | 'm6'
  let vaultSubTab = 'academics'; // 'academics' | 'activities' | 'certificates'
  let syncingMember = false;
  let toastMsg = '';
  let toastTone = 'ok';
  let showFolderModal = false;
  let showPdpaModal = false;
  let editingFolderMeta = null;
  let editingItem = null;
  let lookingUpCriteria = false;

  let mitoTone = 'warm';
  let mitoOut = '';
  let mitoLastMode = '';
  let mitoLastLang = 'th';
  let mitoVariation = 0;
  let mitoBusy = false;
  let itemAiVariation = 0;
  let itemAiBusy = false;
  let itemAiLastText = '';

  let workspace = {
    pdpa: { accepted: false, version: '', accepted_at: '' },
    sharedProfile: {
      full_name_th: '', full_name_en: '', nickname: '', school: '',
      grade_level: 'ม.5', study_plan: 'วิทย์–คณิต', grad_year_be: '2569',
      phone: '', email: '', avatar_drive_url: '',
      education: JSON.parse(JSON.stringify(DEFAULT_EDU)),
      gpax_terms: JSON.parse(JSON.stringify(DEFAULT_TERMS)),
      test_scores: []
    },
    folders: []
  };

  function showToast(msg, tone = 'ok') {
    toastMsg = msg;
    toastTone = tone;
    render();
    setTimeout(() => { if (toastMsg === msg) { toastMsg = ''; render(); } }, 4400);
  }
  function storageKey() { return LOCAL_KEY_PREFIX + (authUser?.id || 'guest'); }
  function saveLocal() { if (authUser) try { localStorage.setItem(storageKey(), JSON.stringify(workspace)); } catch {} }
  function loadLocal() {
    if (!authUser) return;
    try {
      const raw = JSON.parse(localStorage.getItem(storageKey()) || 'null');
      if (raw && typeof raw === 'object') {
        if (raw.pdpa) workspace.pdpa = { ...workspace.pdpa, ...raw.pdpa };
        if (raw.sharedProfile) workspace.sharedProfile = { ...workspace.sharedProfile, ...raw.sharedProfile };
        if (Array.isArray(raw.folders)) workspace.folders = raw.folders;
      }
    } catch {}
  }

  async function apiFetch(path, opts = {}) {
    const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
    if (accessToken) headers.Authorization = 'Bearer ' + accessToken;
    const res = await fetch(apiBase() + path, { ...opts, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  }

  async function syncCloud() {
    saveLocal();
    if (!authUser || isLocalDemoAuth) return;
    try { await apiFetch('/api/eport/profile', { method: 'POST', body: JSON.stringify({ profile: workspace }) }); } catch {}
  }

  function getActiveFolder() { return workspace.folders.find((f) => f.id === activeFolderId) || null; }

  function calcAvgGpax() {
    const vals = (workspace.sharedProfile.gpax_terms || []).map((t) => parseFloat(t.gpax)).filter((n) => Number.isFinite(n) && n > 0 && n <= 4);
    return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
  }

  function calcFolderMetrics(folder) {
    const p = workspace.sharedProfile;
    const c = folder.criteria || { min_gpax: 3.5, min_hours: 15, need_english: true, docs: [] };
    const items = folder.items || [];
    const avgGpax = calcAvgGpax();
    const totalHours = items.reduce((s, it) => s + (Number(it.hours) || 0), 0);
    const reflectedCnt = items.filter((it) => String(it.reflection || '').trim().length >= 20).length;
    const hasEng = (p.test_scores || []).some((t) => /ielts|toefl|cu-tep|tu-get|sat|kept/i.test(t.test || '') && String(t.score || '').trim());
    const hasSop = String(folder.sop_final || '').trim().length >= 80;
    const docsList = Array.isArray(c.docs) ? c.docs : [];
    const docsDone = docsList.filter((d) => folder.docs_checked?.[d]).length;

    const checks = [
      { label: 'ข้อมูลส่วนตัว & โรงเรียน', done: Boolean(p.full_name_th && p.school), step: 2 },
      { label: `GPAX ผ่านเกณฑ์ (≥ ${Number(c.min_gpax || 3.5).toFixed(2)})`, done: avgGpax >= Number(c.min_gpax || 3.5), step: 2 },
      { label: 'เก็บผลงานอย่างน้อย 3 ชิ้น', done: items.length >= 3, step: 3 },
      { label: `กิจกรรม / จิตอาสา ≥ ${Number(c.min_hours || 15)} ชม.`, done: totalHours >= Number(c.min_hours || 15), step: 3 },
      { label: 'เขียน Reflection ≥ 2 ชิ้น', done: reflectedCnt >= 2, step: 3 },
      { label: 'ร่าง SOP ประจำแฟ้ม', done: hasSop, step: 4 }
    ];
    if (c.need_english) checks.splice(2, 0, { label: 'บันทึกผลสอบภาษาอังกฤษ', done: hasEng, step: 2 });
    const doneCnt = checks.filter((x) => x.done).length;
    const pct = Math.round((doneCnt / checks.length) * 100);
    return { avgGpax, totalHours, reflectedCnt, hasEng, hasSop, docsDone, docsTotal: docsList.length, checks, doneCnt, pct };
  }

  async function lookupCriteriaForFolder(folder) {
    lookingUpCriteria = true;
    render();
    try {
      const res = await apiFetch('/api/eport/criteria/lookup', {
        method: 'POST',
        body: JSON.stringify({ faculty: folder.faculty, university: folder.university })
      });
      if (res.criteria) {
        folder.criteria = res.criteria;
        folder.updated_at = new Date().toISOString();
        activeYearIdx = Math.max(0, (res.criteria.history || []).length - 1);
        syncCloud();
        showToast(`น้อง Mito อัปเดตเกณฑ์ของ “${folder.faculty} · ${folder.university}” เรียบร้อยแล้ว`);
      }
    } catch {
      showToast('โหลดเกณฑ์ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง', 'warn');
    } finally {
      lookingUpCriteria = false;
      render();
    }
  }

  function createSampleFolder() {
    const t = resolveFacultyTheme('คณะแพทยศาสตร์');
    const f = {
      id: 'fld-' + Date.now(),
      name: 'แฟ้มแพทยศาสตร์ · ม.ขอนแก่น',
      faculty: 'คณะแพทยศาสตร์',
      university: 'มหาวิทยาลัยขอนแก่น',
      template: 'editorial',
      palette: t.pal,
      criteria: null,
      docs_checked: { 'ปพ.1 (4–5 เทอม)': true },
      sop_parts: {
        p1: 'แรงบันดาลใจจากการสังเกตการทำงานของทีมแพทย์ในโรงพยาบาลชุมชนใกล้บ้านที่ดูแลผู้ป่วยด้วยความใส่ใจ',
        p2: 'เข้าค่าย สอวน. ชีววิทยา ทำโครงงานสารสกัดสมุนไพรต้านเชื้อแบคทีเรีย และเป็นจิตอาสาโรงพยาบาลกว่า 24 ชั่วโมง',
        p3: 'คณะแพทยศาสตร์ มหาวิทยาลัยขอนแก่น โดดเด่นทั้งการเรียนการสอนเชิงคลินิกและการดูแลสุขภาพชุมชนภาคอีสาน',
        p4: 'ตั้งใจเป็นแพทย์ที่เชี่ยวชาญด้านเวชศาสตร์ครอบครัวและนำความรู้ชีววิทยามาดูแลผู้ป่วยอย่างยั่งยืน'
      },
      sop_final: '',
      items: [
        {
          id: 'it-' + (Date.now() + 1), category: 'olympiad',
          title: 'ผ่านการคัดเลือกเข้าค่าย 1 สอวน. วิชาชีววิทยา ศูนย์ มข.',
          organizer: 'มูลนิธิ สอวน. · มหาวิทยาลัยขอนแก่น', event_date: '2026-10-15',
          level: 'regional', hours: 60, role: 'นักเรียนผู้เข้าอบรมค่าย 1',
          reflection: 'การเรียนแล็บจริงทำให้เข้าใจความเชื่อมโยงระหว่างโครงสร้างระดับเซลล์กับการทำงานของระบบอวัยวะ และฝึกวินัยในการคิดเชิงวิทยาศาสตร์',
          drive_url: '', selected: true
        },
        {
          id: 'it-' + (Date.now() + 2), category: 'volunteer',
          title: 'จิตอาสาช่วยอำนวยความสะดวกผู้ป่วยนอกและผู้สูงอายุ',
          organizer: 'โรงพยาบาลศรีนครินทร์ ขอนแก่น', event_date: '2026-08-20',
          level: 'province', hours: 24, role: 'อาสาสมัครต้อนรับและช่วยนำทางผู้ป่วย',
          reflection: 'ได้เรียนรู้ว่าการรักษาที่ดีเริ่มจากการรับฟังด้วยหัวใจและสื่อสารอย่างอ่อนโยน ซึ่งเป็นหัวใจของวิชาชีพแพทย์',
          drive_url: '', selected: true
        }
      ],
      updated_at: new Date().toISOString()
    };
    if (!workspace.sharedProfile.full_name_th) {
      workspace.sharedProfile.full_name_th = 'นางสาวอารยา วิทยาการดี';
      workspace.sharedProfile.full_name_en = 'Araya Wittayakandee';
      workspace.sharedProfile.nickname = 'มิลิน';
      workspace.sharedProfile.school = 'โรงเรียนขอนแก่นวิทยายน';
      workspace.sharedProfile.gpax_terms = [
        { term: 'ม.4 เทอม 1', gpax: '3.88' }, { term: 'ม.4 เทอม 2', gpax: '3.92' },
        { term: 'ม.5 เทอม 1', gpax: '3.95' }, { term: 'ม.5 เทอม 2', gpax: '3.94' },
        { term: 'ม.6 เทอม 1', gpax: '3.96' }
      ];
      workspace.sharedProfile.test_scores = [{ test: 'IELTS Academic', score: '7.0' }];
    }
    workspace.folders.unshift(f);
    activeFolderId = f.id;
    view = 'folder';
    folderStep = 1;
    syncCloud();
    lookupCriteriaForFolder(f);
  }

  // ---------------- Header User Bar ----------------
  function renderUserBar() {
    if (!userBar) return;
    if (!authUser) {
      userBar.innerHTML = `
        <a class="ep-hdr-link" href="../exam/index.html">คลังข้อสอบ</a>
        <a class="ep-hdr-link" href="../tcas/index.html">คำนวณ TCAS</a>
        <a class="ep-hdr-btn is-dark" href="../register/index.html?next=${encodeURIComponent('/eport/index.html')}">เข้าสู่ระบบ</a>`;
      return;
    }
    const label = workspace.sharedProfile.nickname || authUser.email?.split('@')[0] || 'สมาชิก BioAre';
    userBar.innerHTML = `
      <a class="ep-hdr-link" href="../exam/index.html">คลังข้อสอบ</a>
      <a class="ep-hdr-link" href="../tcas/index.html">คำนวณ TCAS</a>
      <button type="button" class="ep-hdr-btn" id="epOpenPdpaBtn">${ICO.shield} PDPA</button>
      <span class="ep-user-pill">${ICO.user} ${esc(label)}${isLocalDemoAuth ? ' (Local)' : ''}</span>
      <button type="button" class="ep-hdr-btn" id="epLogoutBtn">ออก</button>`;
    userBar.querySelector('#epOpenPdpaBtn')?.addEventListener('click', () => { showPdpaModal = true; render(); });
    userBar.querySelector('#epLogoutBtn')?.addEventListener('click', async () => {
      if (!isLocalDemoAuth && sb()) try { await sb().auth.signOut(); } catch {}
      authUser = null; accessToken = ''; isLocalDemoAuth = false; view = 'shelf'; activeFolderId = '';
      renderUserBar(); render();
    });
  }

  // ---------------- Faculty-Specific "น้องต้องเก็บอะไรบ้าง?" Guide Engine ----------------
  function getCollectionGuide(folder) {
    const f = String(folder?.faculty || '');
    const u = String(folder?.university || '');
    const isDent = /ทันต|dent/i.test(f);
    const isPharm = /เภสัช|pharm/i.test(f);
    const isEng = /วิศว|คอม|ai|eng/i.test(f);
    const isMed = /แพทย|med/i.test(f) && !isDent && !/สัตว|เทคนิค|สหเวช/i.test(f);

    const groups = [
      {
        title: '1. ผลงานวิชาการที่กรรมการให้คะแนนสูง',
        badge: 'น้ำหนักสูงสุด',
        items: isDent
          ? [
              { label: 'สอวน. ชีววิทยา / เคมี (ค่าย 1–2)', cat: 'olympiad', hours: 40 },
              { label: 'โครงงานวิทยาศาสตร์ / สุขภาพช่องปาก', cat: 'project', hours: 20 },
              { label: 'ผลงานศิลปะประณีต / งานปั้น / หัตถการ', cat: 'academic', hours: 10 }
            ]
          : isPharm
            ? [
                { label: 'สอวน. เคมี / ชีววิทยา (ค่าย 1–2)', cat: 'olympiad', hours: 40 },
                { label: 'โครงงานสมุนไพร / สารสกัด / วิทยาศาสตร์', cat: 'project', hours: 20 },
                { label: 'แข่งขันตอบปัญหาเคมี–ชีวะ หรือ MOOC เภสัช', cat: 'academic', hours: 12 }
              ]
            : isEng
              ? [
                  { label: 'สอวน. ฟิสิกส์ / คณิต / คอมพิวเตอร์', cat: 'olympiad', hours: 40 },
                  { label: 'โครงงานสิ่งประดิษฐ์ / Prototype / โค้ดดิ้ง', cat: 'project', hours: 25 },
                  { label: 'แข่งขันหุ่นยนต์ / Hackathon / นวัตกรรม', cat: 'academic', hours: 15 }
                ]
              : [
                  { label: 'สอวน. ชีววิทยา / เคมี / ฟิสิกส์ (ค่าย 1–2)', cat: 'olympiad', hours: 40 },
                  { label: 'โครงงานวิจัยวิทยาศาสตร์ / การแพทย์ระดับภาค–ชาติ', cat: 'project', hours: 25 },
                  { label: 'แข่งขันตอบปัญหาวิทยาศาสตร์ / การแพทย์', cat: 'academic', hours: 12 }
                ]
      },
      {
        title: '2. ค่ายวิชาชีพ & จิตอาสา (ตรงสายจริง)',
        badge: 'พิสูจน์ตัวตน',
        items: isDent
          ? [
              { label: 'ค่ายอยากเป็นหมอฟัน / Open House ทันตแพทย์', cat: 'camp', hours: 12 },
              { label: 'จิตอาสาดูแลสุขภาพชุมชน / โรงพยาบาล', cat: 'volunteer', hours: 15 },
              { label: 'สังเกตการณ์คลินิกทันตกรรม (Shadowing)', cat: 'camp', hours: 8 }
            ]
          : isPharm
            ? [
                { label: 'ค่ายเภสัชศาสตร์ / Open House เภสัช', cat: 'camp', hours: 12 },
                { label: 'จิตอาสาร้านยา / โรงพยาบาล / ชุมชน', cat: 'volunteer', hours: 15 },
                { label: 'อบรมออนไลน์ MOOC ด้านเภสัชกรรมและยา', cat: 'certificate', hours: 6 }
              ]
            : isEng
              ? [
                  { label: 'ค่ายวิศวกรรมศาสตร์ / Open House มหาลัยเป้าหมาย', cat: 'camp', hours: 12 },
                  { label: 'จิตอาสาพัฒนาชุมชนด้วยเทคโนโลยี / ติวเพื่อน', cat: 'volunteer', hours: 10 },
                  { label: 'บทบาทผู้นำชมรมวิทย์–คอม / กิจกรรมโรงเรียน', cat: 'leadership', hours: 12 }
                ]
              : [
                  { label: `ค่ายวิชาชีพ${f.replace(/^คณะ/, '')} / Open House ${u.replace(/^มหาวิทยาลัย/, 'ม.')}`, cat: 'camp', hours: 12 },
                  { label: 'จิตอาสาโรงพยาบาล / ดูแลผู้ป่วยหรือผู้สูงอายุ', cat: 'volunteer', hours: 20 },
                  { label: 'สังเกตการณ์แพทย์ (Doctor Shadowing) / กาชาด', cat: 'camp', hours: 10 }
                ]
      }
    ];

    const roadmap = {
      m4: [
        { step: 'ขั้นที่ 1 · ปูเกรดวิทย์–คณิต', text: `ประคอง GPAX ม.4 ให้เกิน ${(folder?.criteria?.min_gpax || 3.5).toFixed(2)} โดยเฉพาะชีวะ เคมี คณิต และอังกฤษ` },
        { step: 'ขั้นที่ 2 · ลองสนาม & ค้นหาตัวตน', text: `สมัครสอบ สอวน. รอบแรก + ไป Open House ${u} เพื่อเก็บภาพจริงลง Google Drive` },
        { step: 'ขั้นที่ 3 · สร้างโฟลเดอร์ Drive', text: 'ตั้งโฟลเดอร์ใน Google Drive แยก ม.4 / ม.5 / ม.6 เก็บภาพตอนลงมือทำทุกกิจกรรม' }
      ],
      m5: [
        { step: 'ขั้นที่ 1 · ปีทองล่าผลงานหลัก', text: isEng ? 'เข้าค่าย สอวน. + ปั้นชิ้นงาน Prototype/โครงงานส่งประกวดระดับภาค–ชาติ' : 'เข้าค่าย สอวน. ค่าย 1–2 + ทำโครงงานวิทย์จริงที่อธิบายสมมติฐานได้' },
        { step: 'ขั้นที่ 2 · เก็บคะแนนภาษาอังกฤษ', text: isMed || isDent ? 'เตรียมสอบ IELTS / TOEFL / CU-TEP (เก็บผลสอบได้ 2 ปี ทันใช้รอบ 1 พอดี)' : 'เตรียมสอบภาษาอังกฤษเสริมความโดดเด่น หรือเก็บเกียรติบัตร MOOC ตรงสาย' },
        { step: 'ขั้นที่ 3 · เก็บจิตอาสาต่อเนื่อง', text: `สะสมชั่วโมงจิตอาสาให้เกิน ${folder?.criteria?.min_hours || 15} ชม. พร้อมจดสิ่งที่ได้เรียนรู้ไว้เขียน Reflection` }
      ],
      m6: [
        { step: 'ขั้นที่ 1 · ปิดเอกสารบังคับ', text: 'ขอ ปพ.1 ครบ 5 เทอม + ใบรับรองแพทย์/ตรวจตาบอดสี + Recommendation Letter จากครู' },
        { step: 'ขั้นที่ 2 · คัด 4–6 ชิ้นคมที่สุด', text: 'เลือกเฉพาะผลงานตรงสาย 4–6 ชิ้น ให้น้อง Mito ช่วยเกลา Reflection และร่าง SOP 4 ย่อหน้า' },
        { step: 'ขั้นที่ 3 · จัดเล่ม 10 หน้า & ซ้อม MMI', text: 'จัดหน้าปก A4 ส่งออก PDF ≤ 10 MB และกดให้น้อง Mito เก็งคำถามสัมภาษณ์ MMI ซ้อมพูดจริง' }
      ]
    };

    return { groups, roadmap };
  }

  // ---------------- View 0: Dreamy BioAre Centered Welcome Stage ----------------
  function renderLoginGate() {
    const loginHref = `../register/index.html?next=${encodeURIComponent('/eport/index.html')}`;
    const isLocal = Boolean(window.BIOARE_LOCAL_MODE || location.hostname === 'localhost' || location.hostname === '127.0.0.1');
    return `
      <section class="ep-stage">
        <div class="ep-stage-mito"><img src="../website/assets/welcome.webp" alt="น้อง Mito BioAre" /></div>
        <span class="ep-eyebrow">${ICO.shield} BioAre ePort Prepare · BETA · คุ้มครองตาม PDPA</span>
        <h1>สร้างแฟ้มพอร์ต TCAS รอบ 1 <span>แบบมีพี่เลี้ยงส่วนตัว</span></h1>
        <p class="ep-stage-sub">แยกแฟ้มตามคณะและมหาวิทยาลัยที่อยากเข้า น้อง Mito ช่วยบอกเลยว่าต้องเก็บอะไรบ้าง ดึงเกณฑ์ย้อนหลัง 5 ปี เกลา SOP และจัดเล่ม A4 10 หน้าครบจบในที่เดียว</p>

        <div class="ep-stage-ctas">
          <a class="ep-btn is-primary" href="${loginHref}">เข้าสู่ระบบ / สมัครสมาชิก BioAre →</a>
          ${isLocal ? '<button type="button" class="ep-btn" id="epLocalDemoLogin">ทดสอบเข้าใช้งาน (Localhost)</button>' : ''}
        </div>
        <small style="color:var(--ep-muted);font-size:12px">เข้าสู่ระบบแล้วระบบจะพากลับมาที่หน้าแฟ้มของคุณอัตโนมัติ · คุ้มครองความเป็นส่วนตัวตาม PDPA</small>

        <div class="ep-stage-cards">
          <div class="ep-stage-card">
            <span class="ep-stage-card-ico" style="--sc-bg:#f2edff;--sc-col:#6c4be0">${ICO.folder}</span>
            <strong>แยกแฟ้มตามคณะ + เกณฑ์ 5 ปี</strong>
            <small>ตั้งชื่อคณะและมหาลัย น้อง Mito ดึงเกณฑ์ย้อนหลัง TCAS66–70 และเอกสารบังคับมาช่วยทันที</small>
          </div>
          <div class="ep-stage-card">
            <span class="ep-stage-card-ico" style="--sc-bg:#e6f6fc;--sc-col:#0e7490">${ICO.sparkle}</span>
            <strong>ไกด์บอกว่า “ต้องเก็บอะไรบ้าง?”</strong>
            <small>แนะนำผลงาน ค่าย จิตอาสา และแผน ม.4–ม.6 เฉพาะคณะ พร้อมปุ่มสร้างคำใหม่สำหรับ SOP</small>
          </div>
          <div class="ep-stage-card">
            <span class="ep-stage-card-ico" style="--sc-bg:#eafbf3;--sc-col:#0d8a5a">${ICO.book}</span>
            <strong>จัดเล่มพอร์ต A4 10 หน้า &amp; PDPA</strong>
            <small>จัดวางประวัติการศึกษา กิจกรรม เกียรติบัตร และ SOP อย่างเป็นระเบียบ พร้อมพิมพ์ส่งรอบ 1 ได้ทันที</small>
          </div>
        </div>
      </section>`;
  }

  // ---------------- View 0.5: PDPA Consent Gate ----------------
  function renderPdpaConsentScreen() {
    return `
      <section class="ep-pdpa-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
          <span class="ep-pill is-ok">${ICO.shield} พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล (PDPA พ.ศ. 2562)</span>
          <small style="color:var(--ep-muted);font-weight:600">เวอร์ชัน ${PDPA_VERSION}</small>
        </div>
        <div>
          <h1 style="margin:0 0 6px;font-family:var(--ep-fh);font-size:24px;color:var(--ep-ink)">นโยบายความเป็นส่วนตัวและความยินยอมการใช้ข้อมูล (PDPA)</h1>
          <p style="margin:0;font-size:14px;color:var(--ep-muted);line-height:1.65">ก่อนเริ่มสร้างแฟ้มสะสมผลงานใน <b>BioAre ePort Prepare</b> กรุณาอ่านและยืนยันความยินยอมในการจัดเก็บข้อมูลส่วนบุคคลของคุณ</p>
        </div>

        <div class="ep-pdpa-list">
          <div class="ep-pdpa-item"><strong>1. ข้อมูลที่เราจัดเก็บ</strong>ชื่อ–นามสกุล, โรงเรียน, เกรดเฉลี่ย (GPAX), ผลสอบภาษา, รายการผลงาน, เนื้อหา SOP และ <b>เฉพาะลิงก์ URL Google Drive</b> (ไม่เก็บไฟล์รูปภาพต้นฉบับไว้บนเซิร์ฟเวอร์)</div>
          <div class="ep-pdpa-item"><strong>2. วัตถุประสงค์การใช้ข้อมูล</strong>เพื่อช่วยจัดทำ Portfolio ยื่น TCAS รอบ 1, ให้คำแนะนำผ่านน้อง Mito AI และส่งให้ติวเตอร์ BioAre ตรวจเมื่อคุณกดส่งเท่านั้น — <b>ไม่เผยแพร่แก่บุคคลภายนอกเด็ดขาด</b></div>
          <div class="ep-pdpa-item"><strong>3. การประมวลผลร่วมกับน้อง Mito AI</strong>ส่งเฉพาะข้อความผลงาน เกรด และคณะเป้าหมายเพื่อช่วยเกลาคำ โดย<b>ไม่ส่งเบอร์โทรศัพท์ อีเมล หรือเลขบัตรประชาชน</b></div>
          <div class="ep-pdpa-item"><strong>4. สิทธิ์ของเจ้าของข้อมูล (PDPA)</strong>สามารถเข้าถึง แก้ไข ดาวน์โหลดสำรองข้อมูล (JSON), ถอนความยินยอม หรือ <b>ลบข้อมูลแฟ้มทั้งหมดถาวร</b> ได้ด้วยตนเองทุกเมื่อผ่านปุ่ม PDPA ด้านบน</div>
        </div>

        <div style="font-size:12.5px;color:var(--ep-ink-2);background:#f8f7fc;padding:11px 14px;border-radius:12px;border:1px solid var(--ep-line)">
          <b>หมายเหตุสำหรับผู้เยาว์ (อายุต่ำกว่า 20 ปี):</b> แนะนำให้แจ้งผู้ปกครองรับทราบถึงการใช้งานระบบเพื่อเตรียมเอกสารสมัครเรียนต่อระดับอุดมศึกษา (TCAS)
        </div>

        <label class="ep-pdpa-check">
          <input type="checkbox" id="epPdpaChk" />
          <span>ข้าพเจ้าได้อ่าน เข้าใจ และยินยอมให้ BioAre Academy จัดเก็บและประมวลผลข้อมูลเพื่อการจัดทำแฟ้มสะสมผลงาน ePort Prepare ตามนโยบายคุ้มครองข้อมูลส่วนบุคคล (PDPA) ข้างต้น</span>
        </label>

        <div style="display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap">
          <a class="ep-btn" href="../index.html">ไม่ยินยอม (กลับหน้าหลัก)</a>
          <button type="button" class="ep-btn is-primary" id="epAcceptPdpaBtn" disabled>${ICO.check} ยินยอมและเปิดสตูดิโอ ePort →</button>
        </div>
      </section>`;
  }

  function renderPdpaModal() {
    if (!showPdpaModal) return '';
    const accDate = workspace.pdpa?.accepted_at
      ? new Date(workspace.pdpa.accepted_at).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' })
      : '-';
    return `
      <div class="ep-modal-bg no-print" id="epPdpaModalBg">
        <div class="ep-modal" role="dialog" aria-modal="true" aria-label="ศูนย์ความเป็นส่วนตัว PDPA">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <strong style="font-family:var(--ep-fh);font-size:18px;display:flex;align-items:center;gap:7px">${ICO.shield} ศูนย์ความเป็นส่วนตัว &amp; สิทธิ์ตาม PDPA</strong>
            <button type="button" class="ep-btn is-sm" id="epClosePdpaModal">ปิด</button>
          </div>
          <div class="ep-toast is-info" style="font-size:13px">
            คุณได้ให้ความยินยอมนโยบาย PDPA (${esc(workspace.pdpa?.version || PDPA_VERSION)}) เมื่อ <b>${esc(accDate)}</b> · รูปภาพทั้งหมดเก็บเป็นลิงก์ Google Drive ภายใต้สิทธิ์ของคุณเอง
          </div>
          <div class="ep-pdpa-list">
            <div class="ep-pdpa-item"><strong>ข้อมูลที่จัดเก็บ</strong>โปรไฟล์การศึกษา, แฟ้มคณะ (${(workspace.folders || []).length} แฟ้ม), รายการผลงาน และลิงก์ URL Google Drive</div>
            <div class="ep-pdpa-item"><strong>การคุ้มครองสิทธิ์</strong>ไม่มีการเผยแพร่หรือขายข้อมูลต่อบุคคลที่สาม และสามารถส่งออกหรือลบข้อมูลถาวรได้ทันที</div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:space-between;padding-top:10px;border-top:1px solid var(--ep-line)">
            <button type="button" class="ep-btn is-sm" id="epExportPdpaJson">${ICO.download} ดาวน์โหลดข้อมูลของฉัน (JSON)</button>
            <button type="button" class="ep-btn is-sm is-danger" id="epRevokeDeletePdpa">${ICO.trash} ถอนความยินยอม &amp; ลบข้อมูลถาวร</button>
          </div>
        </div>
      </div>`;
  }

  // ---------------- View 1: Hardcover Folio Book Shelf ----------------
  function renderShelf() {
    const folders = workspace.folders || [];
    const cardsHtml = folders
      .map((f) => {
        const m = calcFolderMetrics(f);
        const th = resolveFacultyTheme(f.faculty);
        return `
        <article class="ep-folio" style="--f-pastel:${th.pastel};--f-ink:${th.ink};--f-deep:${th.deep};--f-accent:${th.accent}">
          <div class="ep-folio-cover">
            <img class="ep-folio-art" src="${esc(th.art)}" alt="" aria-hidden="true" />
            <div class="ep-folio-cover-top">
              <div style="display:flex;align-items:center;gap:8px">
                ${renderUniLogo(f.university)}
                <span class="ep-folio-tag">${esc(th.code)}</span>
              </div>
              <span style="font-size:11px;font-weight:700;color:${th.accent}">${f.criteria ? '✓ ซิงก์เกณฑ์แล้ว' : 'รอหาเกณฑ์'}</span>
            </div>
            <div>
              <h3>${esc(f.name)}</h3>
              <small>${esc(f.faculty)} · ${esc(f.university)}</small>
            </div>
          </div>
          <div class="ep-folio-body">
            <div class="ep-folio-stats">
              <div class="ep-folio-nums">
                <span><b>${(f.items || []).length}</b> ผลงาน</span>
                <span>เอกสาร <b>${m.docsDone}/${m.docsTotal || 4}</b></span>
              </div>
              ${renderRingSvg(m.pct, false)}
            </div>
            <div class="ep-folio-foot">
              <button type="button" class="ep-btn is-primary is-sm" style="flex:1" data-open-folder="${esc(f.id)}">เปิดแฟ้มนี้ →</button>
              <button type="button" class="ep-icon-btn" data-edit-folder="${esc(f.id)}" title="แก้ชื่อคณะ/มหาลัย">${ICO.edit}</button>
              <button type="button" class="ep-icon-btn is-del" data-del-folder="${esc(f.id)}" title="ลบแฟ้ม">${ICO.trash}</button>
            </div>
          </div>
        </article>`;
      })
      .join('');

    return `
      <section class="ep-shelf-head">
        <div>
          <span class="ep-eyebrow">${ICO.folder} MY PORTFOLIO STUDIO · BETA</span>
          <h1>แฟ้มสะสมผลงานของฉัน (${folders.length})</h1>
          <p>สร้างแฟ้มแยกตามคณะและมหาวิทยาลัยที่ตั้งเป้า น้อง Mito AI จะดึงเกณฑ์ 5 ปีและช่วยเก็บข้อมูลทีละส่วน</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          ${folders.length === 0 ? '<button type="button" class="ep-btn" id="epLoadSampleFolder">ลองสร้างแฟ้มตัวอย่าง</button>' : ''}
          <button type="button" class="ep-btn is-primary" id="epNewFolderBtn">${ICO.plus} สร้างแฟ้มคณะใหม่</button>
        </div>
      </section>

      <section class="ep-folio-grid">
        ${cardsHtml}
        <button type="button" class="ep-folio-new" id="epAddFolderTile">
          <span class="ep-folio-new-plus">${ICO.plus}</span>
          <strong style="font-size:15.5px">สร้างแฟ้มคณะใหม่</strong>
          <small style="color:var(--ep-muted);font-weight:500;max-width:210px">เลือกคณะ + มหาลัย ให้น้อง Mito ดึงเกณฑ์รับสมัครช่วยทันที</small>
        </button>
      </section>
    `;
  }

  // ---------------- View 2: Inside Folder Studio Workspace ----------------
  function renderFolderView() {
    const folder = getActiveFolder();
    if (!folder) { view = 'shelf'; return renderShelf(); }
    const m = calcFolderMetrics(folder);
    const th = resolveFacultyTheme(folder.faculty);

    const steps = [
      { n: 1, title: 'เกณฑ์ & 5 ปี', done: Boolean(folder.criteria) },
      { n: 2, title: 'ข้อมูล & เกรด', done: Boolean(workspace.sharedProfile.full_name_th && m.avgGpax) },
      { n: 3, title: 'เก็บผลงาน', done: (folder.items || []).length >= 3 },
      { n: 4, title: 'เขียน SOP', done: m.hasSop },
      { n: 5, title: 'จัดเล่ม A4', done: false }
    ];

    return `
      <section class="ep-fbar no-print" style="--f-deep:${th.deep};--f-accent:${th.accent}">
        <div class="ep-fbar-top">
          <div class="ep-fbar-left">
            <button type="button" class="ep-btn is-sm" id="epBackShelf">${ICO.back} แฟ้มทั้งหมด</button>
            ${renderUniLogo(folder.university, 'is-lg')}
            <div>
              <h1>${esc(folder.name)}</h1>
              <small>${esc(folder.faculty)} · ${esc(folder.university)}</small>
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="ep-btn is-sm" id="epEditCurrentFolder">${ICO.edit} แก้คณะ / มหาลัย</button>
            <button type="button" class="ep-btn is-soft is-sm" id="epRefreshFolderCriteria" ${lookingUpCriteria ? 'disabled' : ''}>
              ${ICO.sparkle} ${lookingUpCriteria ? 'กำลังค้นหาเกณฑ์…' : 'อัปเดตเกณฑ์จาก Mito'}
            </button>
          </div>
        </div>

        <nav class="ep-steps" aria-label="ลำดับขั้นตอนจัดทำพอร์ต">
          ${steps
            .map(
              (s) => `
            <button type="button" class="ep-step-btn ${folderStep === s.n ? 'is-active' : s.done ? 'is-done' : ''}" data-fstep="${s.n}">
              <span class="ep-step-n">${s.done && folderStep !== s.n ? '✓' : s.n}</span>
              <strong>${esc(s.title)}</strong>
            </button>`
            )
            .join('')}
        </nav>
      </section>

      ${
        folderStep === 1 ? renderStep1Criteria(folder, m)
        : folderStep === 2 ? renderStep2Profile(folder, m)
        : folderStep === 3 ? renderStep3Evidence(folder, m)
        : folderStep === 4 ? renderStep4SopMito(folder, m)
        : renderStep5Book(folder, m)
      }
    `;
  }

  // Step 1: Bento 2-Column Layout + Interactive 5-Year Tabs (NO skinny wrapped table!)
  function renderStep1Criteria(folder, m) {
    const c = folder.criteria;
    if (!c) {
      return `
        <section class="ep-card" style="text-align:center;padding:42px 20px">
          <strong style="font-family:var(--ep-fh);font-size:18px">น้อง Mito พร้อมค้นหาเกณฑ์ของ ${esc(folder.faculty)} · ${esc(folder.university)}</strong>
          <p style="color:var(--ep-muted);margin:0">ดึงเกณฑ์รับสมัครย้อนหลัง 5 ปี (TCAS66–TCAS70), เอกสารบังคับ และคำแนะนำเฉพาะคณะนี้</p>
          <div><button type="button" class="ep-btn is-accent" id="epLookupNowBtn" ${lookingUpCriteria ? 'disabled' : ''}>${ICO.sparkle} ${lookingUpCriteria ? 'กำลังค้นหาเกณฑ์…' : 'ให้น้อง Mito ค้นหาเกณฑ์ให้แฟ้มนี้ทันที'}</button></div>
        </section>`;
    }

    const hist = Array.isArray(c.history) && c.history.length ? c.history : [];
    const safeIdx = Math.min(Math.max(0, activeYearIdx), Math.max(0, hist.length - 1));
    const selYr = hist[safeIdx] || {};

    return `
      <div class="ep-bento">
        <div style="display:flex;flex-direction:column;gap:18px">
          <section class="ep-card">
            <div class="ep-card-head">
              <div>
                <h2>เกณฑ์รับสมัคร · ${esc(folder.faculty)}</h2>
                <p>${esc(folder.university)} · อัปเดตโดยน้อง Mito AI</p>
              </div>
              <span class="ep-pill is-ok">${ICO.check} ซิงก์เกณฑ์แล้ว</span>
            </div>

            <div class="ep-brief">
              <img src="../website/assets/welcome.webp" alt="น้อง Mito" />
              <div>
                <strong style="font-family:var(--ep-fh);font-size:13.8px;color:var(--ep-ink)">คำแนะนำเฉพาะคณะจากน้อง Mito</strong>
                <div style="font-size:13.2px;color:var(--ep-ink-2);line-height:1.68;margin-top:3px">${esc(c.committee_tips)}</div>
              </div>
            </div>

            <div class="ep-stat-strip">
              <div class="ep-stat-cell ${m.avgGpax >= Number(c.min_gpax || 3.5) ? 'is-ok' : ''}">
                <span>เกณฑ์ GPAX ขั้นต่ำ</span>
                <strong>≥ ${Number(c.min_gpax || 3.5).toFixed(2)}</strong>
                <small>ของน้อง: ${m.avgGpax ? m.avgGpax.toFixed(2) : 'ยังไม่กรอก'}</small>
              </div>
              <div class="ep-stat-cell ${m.hasEng || !c.need_english ? 'is-ok' : ''}">
                <span>ภาษาอังกฤษ</span>
                <strong>${c.need_english ? 'จำเป็นต้องยื่น' : 'เสริมความเด่น'}</strong>
                <small>${esc(c.english_hint)}</small>
              </div>
              <div class="ep-stat-cell ${m.totalHours >= Number(c.min_hours || 15) ? 'is-ok' : ''}">
                <span>กิจกรรม / จิตอาสา</span>
                <strong>≥ ${Number(c.min_hours || 15)} ชั่วโมง</strong>
                <small>สะสมแล้ว ${m.totalHours} ชม.</small>
              </div>
              <div class="ep-stat-cell">
                <span>โครงสร้างเล่มพอร์ต</span>
                <strong>ไม่เกิน 10 หน้า A4</strong>
                <small>PDF ≤ 10 MB · มาตรฐาน TCAS รอบ 1</small>
              </div>
            </div>
          </section>

          <section class="ep-card">
            <div class="ep-card-head">
              <div>
                <h2>วิวัฒนาการเกณฑ์ย้อนหลัง 5 ปี (TCAS66 – TCAS70)</h2>
                <p>คลิกเลือกปีที่ต้องการเพื่อดูรายละเอียดเกณฑ์และจุดเน้นของปีนั้นๆ</p>
              </div>
            </div>

            <div class="ep-yr-tabs" role="tablist">
              ${hist
                .map(
                  (h, i) => `
                <button type="button" class="ep-yr-tab ${i === safeIdx ? 'is-active' : ''}" data-yr-idx="${i}">
                  <span>${esc(h.year)}</span>
                  <small>${i === hist.length - 1 ? 'ล่าสุด' : esc(h.gpax)}</small>
                </button>`
                )
                .join('')}
            </div>

            <div class="ep-yr-detail">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                <strong style="font-family:var(--ep-fh);font-size:16px;color:var(--ep-ink)">สรุปเกณฑ์ปี ${esc(selYr.year || 'TCAS70')}</strong>
                ${safeIdx === hist.length - 1 ? '<span class="ep-pill is-accent">เกณฑ์ปีล่าสุด</span>' : ''}
              </div>
              <div class="ep-yr-kv">
                <div><small>GPAX ขั้นต่ำ</small><b>${esc(selYr.gpax || '-')}</b></div>
                <div><small>ภาษาอังกฤษ</small><b>${esc(selYr.english || '-')}</b></div>
                <div><small>ข้อสอบ / ผลงานเด่น</small><b>${esc(selYr.exam || '-')}</b></div>
              </div>
              <div style="padding:11px 14px;border-radius:12px;background:#f8f6ff;font-size:13.2px;color:var(--ep-ink-2);line-height:1.6">
                <b style="color:var(--ep-accent)">จุดเน้นปี ${esc(selYr.year)}:</b> ${esc(selYr.highlight || '')}
              </div>
            </div>
          </section>

          ${(() => {
            const guide = getCollectionGuide(folder);
            const curTitles = (folder.items || []).map((x) => `${x.title} ${x.category}`).join(' ').toLowerCase();
            return `
            <section class="ep-card">
              <div class="ep-card-head">
                <div>
                  <h2>พี่เลี้ยงช่วยวางแผน: น้องต้องเก็บอะไรบ้าง? (${esc(folder.faculty)})</h2>
                  <p>รายการผลงานที่กรรมการมองหามากที่สุดสำหรับแฟ้มนี้ — กด “+ เก็บเข้าแฟ้ม” เพื่อเริ่มบันทึกได้ทันที</p>
                </div>
              </div>

              <div class="ep-guide-grid">
                ${guide.groups
                  .map(
                    (g) => `
                  <div class="ep-guide-box">
                    <div class="ep-guide-head">
                      <strong>${esc(g.title)}</strong>
                      <span class="ep-pill is-accent">${esc(g.badge)}</span>
                    </div>
                    <div class="ep-guide-items">
                      ${g.items
                        .map((gi) => {
                          const hasSimilar = curTitles.includes(gi.cat) && (folder.items || []).length > 0;
                          return `
                          <div class="ep-guide-row ${hasSimilar ? 'is-got' : ''}">
                            <span>${hasSimilar ? '✓ ' : ''}${esc(gi.label)}</span>
                            <button type="button" class="ep-btn is-soft is-sm" data-quick-collect="${esc(gi.label)}" data-quick-cat="${esc(gi.cat)}" data-quick-hrs="${gi.hours}">+ เก็บ</button>
                          </div>`;
                        })
                        .join('')}
                    </div>
                  </div>`
                  )
                  .join('')}
              </div>

              <div style="border-top:1px solid var(--ep-line);padding-top:14px;display:flex;flex-direction:column;gap:10px">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
                  <strong style="font-family:var(--ep-fh);font-size:14.5px;color:var(--ep-ink)">แผนเก็บผลงานตามระดับชั้นของน้อง</strong>
                  <div class="ep-grade-tabs" style="min-width:210px">
                    <button type="button" class="ep-grade-tab ${guideGrade === 'm4' ? 'is-active' : ''}" data-ggrade="m4">ม.4</button>
                    <button type="button" class="ep-grade-tab ${guideGrade === 'm5' ? 'is-active' : ''}" data-ggrade="m5">ม.5</button>
                    <button type="button" class="ep-grade-tab ${guideGrade === 'm6' ? 'is-active' : ''}" data-ggrade="m6">ม.6</button>
                  </div>
                </div>
                <div class="ep-road-list">
                  ${(guide.roadmap[guideGrade] || guide.roadmap.m5)
                    .map((rs) => `<div class="ep-road-step"><b>${esc(rs.step)}</b>${esc(rs.text)}</div>`)
                    .join('')}
                </div>
              </div>
            </section>`;
          })()}
        </div>

        <aside class="ep-card">
          <div style="display:flex;align-items:center;gap:16px;padding-bottom:14px;border-bottom:1px solid var(--ep-line)">
            ${renderRingSvg(m.pct, true)}
            <div>
              <strong style="display:block;font-family:var(--ep-fh);font-size:16px;color:var(--ep-ink)">ความพร้อมของแฟ้มนี้</strong>
              <small style="color:var(--ep-muted)">ทำครบแล้ว ${m.doneCnt} จาก ${m.checks.length} รายการ</small>
            </div>
          </div>

          <div class="ep-chk-list">
            ${m.checks
              .map(
                (ck) => `
              <button type="button" class="ep-chk-row ${ck.done ? 'is-done' : ''}" data-fstep="${ck.step}">
                <span style="display:flex;align-items:center;gap:9px">
                  <span class="ep-chk-dot">${ck.done ? '✓' : ''}</span>
                  <span>${esc(ck.label)}</span>
                </span>
                <span style="font-size:12px;opacity:.65">${ck.done ? 'ครบ' : 'ไปทำ →'}</span>
              </button>`
              )
              .join('')}
          </div>

          <button type="button" class="ep-btn is-primary" style="width:100%" data-fstep="2">เริ่มขั้นที่ 2: ข้อมูล &amp; เกรด →</button>
        </aside>
      </div>
    `;
  }

  function renderMitoStrip(title, text, actionHtml = '') {
    return `
      <div class="ep-mito-strip no-print">
        <img src="../website/assets/welcome.webp" alt="น้อง Mito" />
        <div>
          <strong>${esc(title)}</strong>
          <p>${esc(text)}</p>
        </div>
        ${actionHtml ? `<div>${actionHtml}</div>` : '<div></div>'}
      </div>`;
  }

  async function pullProfileFromBioAreMember() {
    syncingMember = true;
    render();
    try {
      const p = workspace.sharedProfile;
      let pulled = false;
      const meta = authUser?.user_metadata || {};
      if (meta.full_name || meta.name) { p.full_name_th = p.full_name_th || String(meta.full_name || meta.name); pulled = true; }
      if (meta.nickname) { p.nickname = p.nickname || String(meta.nickname); pulled = true; }
      if (meta.school) { p.school = p.school || String(meta.school); pulled = true; }
      if (meta.phone) { p.phone = p.phone || String(meta.phone); pulled = true; }
      if (authUser?.email && !p.email) { p.email = authUser.email; pulled = true; }

      const client = sb();
      if (client && !isLocalDemoAuth) {
        const applyStudent = (stu) => {
          if (!stu || typeof stu !== 'object') return;
          if (stu.full_name || stu.name) { p.full_name_th = String(stu.full_name || stu.name); pulled = true; }
          if (stu.nickname) { p.nickname = String(stu.nickname); pulled = true; }
          if (stu.school) { p.school = String(stu.school); pulled = true; }
          if (stu.phone) { p.phone = String(stu.phone); pulled = true; }
          if (stu.email) { p.email = String(stu.email); pulled = true; }
          if (stu.grade_level || stu.grade) { p.grade_level = String(stu.grade_level || stu.grade); pulled = true; }
        };
        try {
          const { data } = await client.rpc('bioare_student_sync30');
          applyStudent(data?.student || data);
        } catch {}
        try {
          const { data } = await client.rpc('student_v11_bootstrap');
          applyStudent(data?.student || data?.profile);
        } catch {}
      }

      if (isLocalDemoAuth && !p.full_name_th) {
        p.full_name_th = 'นางสาวอารยา วิทยาการดี';
        p.full_name_en = 'Araya Wittayakandee';
        p.nickname = 'มิลิน';
        p.school = 'โรงเรียนขอนแก่นวิทยายน';
        p.study_plan = 'ม.6 · วิทย์–คณิต';
        p.grad_year_be = '2569';
        p.email = authUser?.email || 'student@bioare.online';
        p.phone = '089-xxx-xxxx';
        pulled = true;
      }

      if (p.school) {
        p.education = Array.isArray(p.education) && p.education.length === 3 ? p.education : JSON.parse(JSON.stringify(DEFAULT_EDU));
        if (!p.education[2].school) p.education[2].school = p.school;
        if (!p.education[2].grad_year && p.grad_year_be) p.education[2].grad_year = p.grad_year_be;
      }

      syncCloud();
      showToast(pulled ? 'ดึงข้อมูลจากบัญชีสมาชิก BioAre มาเติมให้เรียบร้อยแล้วครับ!' : 'เชื่อมต่อบัญชีสมาชิกแล้ว (ไม่พบข้อมูลเพิ่มเติม สามารถกรอกด้านล่างได้เลย)', pulled ? 'ok' : 'info');
    } finally {
      syncingMember = false;
      render();
    }
  }

  // Step 2: Shared Profile + Member Sync + Education Timeline + Grades + Docs + Tests
  function renderStep2Profile(folder, m) {
    const p = workspace.sharedProfile;
    if (!Array.isArray(p.education) || p.education.length !== 3) {
      p.education = JSON.parse(JSON.stringify(DEFAULT_EDU));
      if (p.school) p.education[2].school = p.school;
    }
    const docs = folder.criteria?.docs || ['ปพ.1 (4–5 เทอม)', 'Statement of Purpose (SOP)', 'สำเนาบัตรประชาชน'];
    const gBars = (p.gpax_terms || DEFAULT_TERMS)
      .map((t) => {
        const val = parseFloat(t.gpax);
        const pct = Number.isFinite(val) && val > 0 ? Math.min(100, Math.round((val / 4) * 100)) : 0;
        return `<div class="ep-gbar-col"><span class="ep-gbar-val">${Number.isFinite(val) && val > 0 ? val.toFixed(2) : '–'}</span><div class="ep-gbar-track"><div class="ep-gbar-fill" style="height:${pct}%"></div></div><span class="ep-gbar-lbl">${esc(t.term.replace(' เทอม ', '/'))}</span></div>`;
      })
      .join('');
    const avHtml = p.avatar_drive_url && extractDriveFileId(p.avatar_drive_url)
      ? renderDriveImg(p.avatar_drive_url, p.full_name_th || 'รูปโปรไฟล์')
      : `<div style="color:var(--ep-accent);opacity:.45">${ICO.user}</div>`;

    return `
      ${renderMitoStrip(
        'น้อง Mito พี่เลี้ยงข้อมูลส่วนตัว & ประวัติการศึกษา',
        'กด “ดึงข้อมูลจากระบบสมาชิก” เพื่อเติมชื่อและโรงเรียนอัตโนมัติได้เลย จากนั้นเพิ่มประวัติโรงเรียนที่จบ + ปี พ.ศ. ให้ตรงกับ ปพ.1 นะครับ!',
        `<button type="button" class="ep-btn is-soft is-sm" id="epPullMemberBtn" ${syncingMember ? 'disabled' : ''}>${ICO.download} ${syncingMember ? 'กำลังดึงข้อมูล…' : 'ดึงข้อมูลจากระบบสมาชิก'}</button>`
      )}

      <section class="ep-card">
        <div class="ep-id-card">
          <div class="ep-id-avatar">${avHtml}</div>
          <div>
            <div style="font-family:var(--ep-fh);font-size:18px;font-weight:800;color:var(--ep-ink)">${esc(p.full_name_th || 'ยังไม่ได้กรอกชื่อ–นามสกุล')}</div>
            <div style="font-size:13px;color:var(--ep-muted)">${esc(p.full_name_en || 'Applicant Full Name')} ${p.nickname ? `· น้อง${esc(p.nickname)}` : ''}</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px">
              <span class="ep-pill is-accent">${esc(p.school || 'ยังไม่ได้ระบุโรงเรียน')}</span>
              <span class="ep-pill">จบ พ.ศ. ${esc(p.grad_year_be || '2569')}</span>
              <span class="ep-pill is-ok">GPAX ${m.avgGpax ? m.avgGpax.toFixed(2) : '–'}</span>
            </div>
          </div>
          <button type="button" class="ep-btn is-primary is-sm" id="epSaveProfileBtn">${ICO.check} บันทึกข้อมูล</button>
        </div>

        <div class="ep-grid2">
          <div class="ep-field"><label>ชื่อ–นามสกุล (ภาษาไทย)</label><input class="ep-input" id="epNameTh" value="${esc(p.full_name_th)}" placeholder="เช่น นางสาวอารยา วิทยาการดี" /></div>
          <div class="ep-field"><label>Full Name (English)</label><input class="ep-input" id="epNameEn" value="${esc(p.full_name_en)}" placeholder="e.g. Araya Wittayakandee" /></div>
          <div class="ep-field"><label>ชื่อเล่น</label><input class="ep-input" id="epNick" value="${esc(p.nickname)}" placeholder="เช่น มิลิน" /></div>
          <div class="ep-field"><label>โรงเรียนปัจจุบัน (ม.ปลาย)</label><input class="ep-input" id="epSchool" value="${esc(p.school)}" placeholder="เช่น โรงเรียนขอนแก่นวิทยายน" /></div>
          <div class="ep-field"><label>ระดับชั้น / แผนการเรียน</label><input class="ep-input" id="epPlan" value="${esc(p.study_plan)}" placeholder="เช่น ม.6 · วิทย์–คณิต" /></div>
          <div class="ep-field"><label>ปี พ.ศ. ที่คาดว่าจะจบ ม.6</label>
            <select class="ep-select" id="epGradYear">
              ${BUDDHIST_YEARS.map((yr) => `<option value="${yr}" ${(p.grad_year_be || '2569') === yr ? 'selected' : ''}>พ.ศ. ${yr}</option>`).join('')}
            </select>
          </div>
          <div class="ep-field"><label>อีเมลติดต่อ</label><input class="ep-input" id="epEmail" value="${esc(p.email)}" placeholder="student@email.com" /></div>
          <div class="ep-field"><label>เบอร์โทรศัพท์</label><input class="ep-input" id="epPhone" value="${esc(p.phone)}" placeholder="08x-xxx-xxxx" /></div>
        </div>

        <div class="ep-gdrive-box">
          <label style="font-family:var(--ep-fh);font-size:13.2px;font-weight:800;color:var(--ep-ink);display:flex;align-items:center;gap:6px">${ICO.cloud} ลิงก์รูปถ่ายหน้าปกจาก Google Drive เท่านั้น</label>
          <input type="url" class="ep-input" id="epAvatarDrive" value="${esc(p.avatar_drive_url || '')}" placeholder="https://drive.google.com/file/d/.../view?usp=sharing" />
          <small style="color:var(--ep-muted)">ตั้งค่าแชร์ไฟล์ใน Google Drive เป็น <b>“ทุกคนที่มีลิงก์ (ผู้มีสิทธิ์อ่าน)”</b> แล้ววางลิงก์ที่นี่</small>
          ${
            p.avatar_drive_url && extractDriveFileId(p.avatar_drive_url)
              ? `<div class="ep-gdrive-prev">${renderDriveImg(p.avatar_drive_url, 'รูปหน้าปก')}<div><strong style="font-size:13px;color:var(--ep-ok)">เชื่อมลิงก์ Google Drive สำเร็จ</strong><div style="font-size:12px;color:var(--ep-muted)">File ID: ${esc(extractDriveFileId(p.avatar_drive_url))}</div></div></div>`
              : ''
          }
        </div>
      </section>

      <section class="ep-card">
        <div class="ep-card-head">
          <div>
            <h2>ประวัติการศึกษา (Education Timeline · ประถม – ม.ปลาย)</h2>
            <p>กรอกชื่อโรงเรียนที่จบ ปี พ.ศ. ที่สำเร็จการศึกษา และเกรดเฉลี่ยในแต่ละช่วงชั้น เพื่อนำไปแสดงในหน้าประวัติของเล่มพอร์ต A4</p>
          </div>
        </div>
        <div class="ep-edu-grid">
          ${p.education
            .map(
              (ed, idx) => `
            <div class="ep-edu-card">
              <span class="ep-edu-badge">${esc(ed.stage)}</span>
              <div class="ep-field">
                <label>ชื่อโรงเรียน</label>
                <input class="ep-input" data-edu-school="${idx}" value="${esc(ed.school || '')}" placeholder="ชื่อโรงเรียน..." />
              </div>
              <div class="ep-grid2">
                <div class="ep-field">
                  <label>ปี พ.ศ. ที่จบ</label>
                  <input class="ep-input" data-edu-year="${idx}" value="${esc(ed.grad_year || '')}" placeholder="เช่น ${idx === 0 ? '2563' : idx === 1 ? '2566' : '2569'}" />
                </div>
                <div class="ep-field">
                  <label>GPAX</label>
                  <input class="ep-input" data-edu-gpax="${idx}" value="${esc(ed.gpax || '')}" placeholder="3.90" />
                </div>
              </div>
            </div>`
            )
            .join('')}
        </div>
      </section>

      <div class="ep-grid2">
        <section class="ep-card">
          <div class="ep-card-head">
            <div><h2>เกรดเฉลี่ย 5 เทอม (GPAX ม.ปลาย)</h2><p>เฉลี่ยสะสมปัจจุบัน: <b style="color:var(--ep-accent)">${m.avgGpax ? m.avgGpax.toFixed(2) : '–'}</b></p></div>
          </div>
          <div class="ep-gbars">${gBars}</div>
          <div class="ep-grid2">
            ${(p.gpax_terms || DEFAULT_TERMS).map((t, idx) => `<div class="ep-field"><label>${esc(t.term)}</label><input type="number" step="0.01" min="0" max="4" class="ep-input" data-term-idx="${idx}" value="${esc(t.gpax)}" placeholder="0.00" /></div>`).join('')}
          </div>
        </section>

        <section class="ep-card">
          <div class="ep-card-head">
            <div><h2>เอกสารบังคับ &amp; ผลสอบภาษา</h2><p>ติ๊กเช็กเอกสารที่เตรียมพร้อมแล้วสำหรับแฟ้มนี้</p></div>
          </div>
          <div style="display:flex;flex-direction:column;gap:7px">
            ${docs.map((d) => `<label style="display:flex;align-items:center;gap:9px;padding:9px 12px;border-radius:11px;background:#faf9fd;border:1px solid var(--ep-line);cursor:pointer;font-size:13.2px;font-weight:600"><input type="checkbox" style="accent-color:var(--ep-accent)" data-doc-chk="${esc(d)}" ${folder.docs_checked?.[d] ? 'checked' : ''} /><span>${esc(d)}</span></label>`).join('')}
          </div>
          <div style="border-top:1px solid var(--ep-line);padding-top:12px">
            <strong style="display:block;font-size:13px;margin-bottom:8px">ผลสอบภาษา / วิชาการ (IELTS, TOEFL, TBAT, CU-TEP)</strong>
            ${(p.test_scores || []).map((ts, i) => `<div style="display:flex;justify-content:space-between;align-items:center;padding:7px 11px;border-radius:10px;background:#f8f6ff;margin-bottom:6px;font-size:13px"><span><b>${esc(ts.test)}</b> · คะแนน <b>${esc(ts.score)}</b></span><button type="button" class="ep-btn is-sm is-danger" data-del-test="${i}">ลบ</button></div>`).join('')}
            <div style="display:grid;grid-template-columns:1fr 88px auto;gap:7px;margin-top:6px">
              <input class="ep-input" id="epTestName" placeholder="เช่น IELTS Academic" />
              <input class="ep-input" id="epTestScore" placeholder="7.0" />
              <button type="button" class="ep-btn is-sm is-primary" id="epAddTestBtn">เพิ่ม</button>
            </div>
          </div>
        </section>
      </div>

      <div style="display:flex;justify-content:space-between;gap:10px">
        <button type="button" class="ep-btn" data-fstep="1">← เกณฑ์ 5 ปี</button>
        <button type="button" class="ep-btn is-primary" data-fstep="3">ขั้นที่ 3: กิจกรรม &amp; เกียรติบัตร →</button>
      </div>
    `;
  }

  // Step 3: Split Studio — ผลงานวิชาการ / กิจกรรม & จิตอาสา (Activities) / คลังเกียรติบัตร (Certificates)
  function renderStep3Evidence(folder, m) {
    const allItems = folder.items || [];
    const acadItems = allItems.filter((it) => ['olympiad', 'academic', 'project'].includes(it.category));
    const actItems = allItems.filter((it) => ['camp', 'volunteer', 'leadership'].includes(it.category));
    const certItems = allItems.filter((it) => it.category === 'certificate');
    const visible = vaultSubTab === 'activities' ? actItems : vaultSubTab === 'certificates' ? certItems : acadItems;

    const addLabel = vaultSubTab === 'activities' ? 'เพิ่มกิจกรรม / จิตอาสา' : vaultSubTab === 'certificates' ? 'เพิ่มเกียรติบัตร (Certificate)' : 'เพิ่มผลงานวิชาการ / โครงงาน';
    const mitoTip = vaultSubTab === 'certificates'
      ? 'เกียรติบัตรควรใส่ปี พ.ศ. หน่วยงานผู้ออก และวางลิงก์ภาพจาก Google Drive ให้คมชัด กรรมการจะดูเกียรติบัตรที่ตรงสายคณะเป็นหลักครับ!'
      : vaultSubTab === 'activities'
        ? 'กิจกรรมค่ายและจิตอาสาควรระบุจำนวนชั่วโมง บทบาทที่ลงมือทำจริง และให้ไมโทช่วยเกลา Reflection ให้เห็นตัวตนของน้องครับ!'
        : 'คัดผลงานวิชาการ สอวน. และโครงงานที่เด่นที่สุด 3–5 ชิ้น พร้อมภาพตอนลงมือทำจริงจาก Google Drive ครับ!';

    const gridHtml = visible.length
      ? `<div class="ep-item-grid">
          ${visible
            .map((it) => {
              const catLabel = CATEGORIES[it.category] || 'ผลงาน';
              const yrTag = it.year_be ? `พ.ศ. ${it.year_be}` : (it.event_date ? it.event_date.slice(0, 4) : '');
              const imgHtml = it.drive_url && extractDriveFileId(it.drive_url)
                ? renderDriveImg(it.drive_url, it.title)
                : `<div style="text-align:center;color:var(--ep-muted);font-size:12.5px;padding:16px">${ICO.cloud}<div style="margin-top:4px">วางลิงก์ภาพจาก Google Drive</div></div>`;

              if (vaultSubTab === 'certificates') {
                return `
                <article class="ep-cert-card">
                  <div class="ep-cert-frame">${imgHtml}</div>
                  <div style="padding:4px 4px 2px;display:flex;flex-direction:column;gap:5px;flex:1">
                    <div style="display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap">
                      <span class="ep-pill is-accent">${esc(LEVELS[it.level] || 'ระดับโรงเรียน')}</span>
                      ${yrTag ? `<span class="ep-pill">${esc(yrTag)}</span>` : ''}
                    </div>
                    <strong style="font-family:var(--ep-fh);font-size:15px;color:var(--ep-ink)">${esc(it.title)}</strong>
                    <small style="color:var(--ep-muted)">${esc(it.organizer || 'ไม่ระบุหน่วยงานผู้ออก')}${it.cert_code ? ` · เลขที่ ${esc(it.cert_code)}` : ''}</small>
                    <div style="display:flex;gap:7px;margin-top:auto;padding-top:6px">
                      <button type="button" class="ep-btn is-sm" style="flex:1" data-edit-item="${esc(it.id)}">${ICO.edit} แก้ไข / แนบภาพ Drive</button>
                      <button type="button" class="ep-icon-btn is-del" data-del-item="${esc(it.id)}" title="ลบ">${ICO.trash}</button>
                    </div>
                  </div>
                </article>`;
              }

              return `
              <article class="ep-item-card">
                <div class="ep-item-thumb">${imgHtml}</div>
                <div class="ep-item-body">
                  <div style="display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap">
                    <span class="ep-pill is-accent">${esc(catLabel)}</span>
                    <span class="ep-pill">${esc(LEVELS[it.level] || 'ระดับโรงเรียน')}${yrTag ? ` · ${esc(yrTag)}` : ''}${it.hours ? ` · ${it.hours} ชม.` : ''}</span>
                  </div>
                  <h3>${esc(it.title)}</h3>
                  <small style="color:var(--ep-muted)">${esc(it.organizer || 'ไม่ระบุหน่วยงาน')}${it.role ? ` · บทบาท: ${esc(it.role)}` : ''}</small>
                  ${it.reflection ? `<p style="margin:2px 0 0;font-size:13px;color:var(--ep-ink-2);line-height:1.58">${esc(it.reflection)}</p>` : '<small style="color:var(--ep-warn)">ยังไม่ได้เขียน Reflection — กดแก้ไขให้น้อง Mito ช่วยเกลาได้</small>'}
                  <div style="display:flex;gap:7px;margin-top:auto;padding-top:8px">
                    <button type="button" class="ep-btn is-sm" style="flex:1" data-edit-item="${esc(it.id)}">${ICO.edit} แก้ไข / น้อง Mito เกลาคำ</button>
                    <button type="button" class="ep-icon-btn is-del" data-del-item="${esc(it.id)}" title="ลบ">${ICO.trash}</button>
                  </div>
                </div>
              </article>`;
            })
            .join('')}
        </div>`
      : `<div style="text-align:center;padding:38px 18px;color:var(--ep-muted);background:#faf9fd;border-radius:16px;border:1.5px dashed var(--ep-line)">
          ยังไม่มีรายการในหมวดนี้ — กดปุ่ม <b>“${esc(addLabel)}”</b> ด้านบนเพื่อเริ่มบันทึกได้เลยครับ
        </div>`;

    return `
      ${renderMitoStrip('น้อง Mito พี่เลี้ยงคลังกิจกรรม & เกียรติบัตร', mitoTip, `<button type="button" class="ep-btn is-primary is-sm" id="epAddItemBtn">${ICO.plus} ${esc(addLabel)}</button>`)}

      <section class="ep-card">
        <div class="ep-subtabs" role="tablist">
          <button type="button" class="ep-subtab ${vaultSubTab === 'academics' ? 'is-active' : ''}" data-vtab="academics">
            ผลงานวิชาการ &amp; โครงงาน <span class="ep-subtab-cnt">${acadItems.length}</span>
          </button>
          <button type="button" class="ep-subtab ${vaultSubTab === 'activities' ? 'is-active' : ''}" data-vtab="activities">
            กิจกรรม &amp; จิตอาสา <span class="ep-subtab-cnt">${actItems.length}</span>
          </button>
          <button type="button" class="ep-subtab ${vaultSubTab === 'certificates' ? 'is-active' : ''}" data-vtab="certificates">
            คลังเกียรติบัตร (Certificates) <span class="ep-subtab-cnt">${certItems.length}</span>
          </button>
        </div>

        ${gridHtml}

        <div style="display:flex;justify-content:space-between;gap:10px;padding-top:6px">
          <button type="button" class="ep-btn" data-fstep="2">← ข้อมูล &amp; การศึกษา</button>
          <button type="button" class="ep-btn is-primary" data-fstep="4">ขั้นที่ 4: เขียน SOP &amp; น้อง Mito →</button>
        </div>
      </section>
    `;
  }

  // Step 4: SOP Writer + น้อง Mito AI with Regenerate ("สร้างคำใหม่")
  function renderStep4SopMito(folder) {
    const sp = folder.sop_parts || { p1: '', p2: '', p3: '', p4: '' };
    const tones = [
      { key: 'warm', label: 'จริงใจ อบอุ่น' },
      { key: 'academic', label: 'วิชาการคมชัด' },
      { key: 'story', label: 'เล่าเรื่องน่าประทับใจ' }
    ];

    return `
      ${renderMitoStrip('น้อง Mito โค้ชเขียน SOP & ซ้อมสัมภาษณ์ MMI', 'เขียนไอเดียสั้นๆ เป็นข้อๆ ได้เลยครับ เดี๋ยวไมโทช่วยเรียบเรียงเป็น SOP ภาษาไทย/อังกฤษให้สละสลวย และกด “สร้างคำใหม่” ได้จนกว่าจะถูกใจ!')}

      <section class="ep-card">
        <div class="ep-card-head">
          <div>
            <h2>เขียน Statement of Purpose (SOP) · ${esc(folder.faculty)}</h2>
            <p>กรอกไอเดียสั้นๆ 4 หัวข้อ แล้วให้น้อง Mito ช่วยเรียบเรียง พร้อมกด <b>“สร้างคำใหม่”</b> ได้จนกว่าจะได้สำนวนที่ถูกใจ</p>
          </div>
        </div>

        <div class="ep-grid2">
          <div class="ep-field"><label>1) แรงบันดาลใจ</label><textarea class="ep-textarea" id="epSopP1" placeholder="จุดเริ่มต้นที่ทำให้สนใจคณะนี้...">${esc(sp.p1)}</textarea></div>
          <div class="ep-field"><label>2) การลงมือพิสูจน์ตัวเอง</label><textarea class="ep-textarea" id="epSopP2" placeholder="ผลงาน ค่าย โครงงาน หรือจิตอาสาที่ทำจริง...">${esc(sp.p2)}</textarea></div>
          <div class="ep-field"><label>3) ทำไมต้อง ${esc(folder.faculty)} · ${esc(folder.university)}</label><textarea class="ep-textarea" id="epSopP3" placeholder="จุดเด่นของหลักสูตรหรือสถาบันที่ประทับใจ...">${esc(sp.p3)}</textarea></div>
          <div class="ep-field"><label>4) เป้าหมายในอนาคต</label><textarea class="ep-textarea" id="epSopP4" placeholder="อยากนำความรู้ไปต่อยอดเพื่อสังคมอย่างไร...">${esc(sp.p4)}</textarea></div>
        </div>

        <div class="ep-mito-box">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
            <strong style="font-family:var(--ep-fh);font-size:15px;color:var(--ep-ink);display:flex;align-items:center;gap:7px">${ICO.sparkle} น้อง Mito AI · โค้ชเขียน SOP &amp; เก็งสัมภาษณ์</strong>
            <div class="ep-tone-row">
              <span style="font-size:12px;font-weight:700;color:var(--ep-muted)">โทนภาษา:</span>
              ${tones.map((t) => `<button type="button" class="ep-tone-pill ${mitoTone === t.key ? 'is-on' : ''}" data-tone="${t.key}">${t.label}</button>`).join('')}
            </div>
          </div>

          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="ep-btn is-accent is-sm" data-mito-cmd="sop_th" ${mitoBusy ? 'disabled' : ''}>${ICO.sparkle} ร่าง SOP ภาษาไทย</button>
            <button type="button" class="ep-btn is-sm" data-mito-cmd="sop_en" ${mitoBusy ? 'disabled' : ''}>ร่าง English SOP</button>
            <button type="button" class="ep-btn is-sm" data-mito-cmd="audit" ${mitoBusy ? 'disabled' : ''}>วิเคราะห์จุดแข็ง-จุดอ่อนแฟ้มนี้</button>
            <button type="button" class="ep-btn is-sm" data-mito-cmd="interview" ${mitoBusy ? 'disabled' : ''}>เก็งคำถามสัมภาษณ์ MMI</button>
          </div>

          ${
            mitoOut
              ? `<div class="ep-mito-out">${esc(mitoOut)}</div>
                 <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
                   <button type="button" class="ep-btn is-soft is-sm" id="epMitoRegenBtn" ${mitoBusy ? 'disabled' : ''}>${ICO.refresh} สร้างคำใหม่ (เวอร์ชันถัดไป)</button>
                   ${mitoLastMode === 'sop' ? `<button type="button" class="ep-btn is-primary is-sm" id="epMitoUseSopBtn">${ICO.check} นำไปใช้เป็น SOP ฉบับจริง</button>` : ''}
                   <button type="button" class="ep-btn is-sm" id="epMitoCopyBtn">${ICO.copy} คัดลอก</button>
                 </div>`
              : ''
          }
        </div>

        <div class="ep-field">
          <label>SOP ฉบับจริงที่จะนำไปจัดหน้าในเล่มพอร์ต A4</label>
          <textarea class="ep-textarea" id="epSopFinal" style="min-height:165px" placeholder="กดให้น้อง Mito ช่วยร่างด้านบน หรือพิมพ์ SOP ฉบับจริงที่นี่...">${esc(folder.sop_final || '')}</textarea>
        </div>

        <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap">
          <button type="button" class="ep-btn" data-fstep="3">← เก็บผลงาน</button>
          <div style="display:flex;gap:8px">
            <button type="button" class="ep-btn" id="epSaveSopBtn">บันทึก SOP</button>
            <button type="button" class="ep-btn is-primary" data-fstep="5">ขั้นที่ 5: จัดเล่ม A4 10 หน้า →</button>
          </div>
        </div>
      </section>
    `;
  }

  // Step 5: Magazine A4 Book Composer
  function renderStep5Book(folder, m) {
    const p = workspace.sharedProfile;
    const tpl = folder.template || 'editorial';
    const pal = folder.palette || resolveFacultyTheme(folder.faculty).pal;
    const selectedItems = (folder.items || []).filter((it) => it.selected !== false);
    const avatarHtml = p.avatar_drive_url && extractDriveFileId(p.avatar_drive_url)
      ? renderDriveImg(p.avatar_drive_url, p.full_name_th || 'ผู้สมัคร')
      : `<div class="ep-sil">${SILHOUETTE_SVG}</div>`;
    const dispName = p.full_name_th || 'ชื่อ–นามสกุลผู้สมัคร';
    const dispEn = p.full_name_en || 'PORTFOLIO APPLICANT';
    const dispSchool = p.school || 'โรงเรียนมัธยมศึกษา';

    let coverInner = '';
    if (tpl === 'split') {
      coverInner = `
        <div class="ep-cov">
          <div class="ep-split-side">
            <div><div style="font-size:11px;letter-spacing:.18em;opacity:.78">TCAS ROUND 1</div><div style="font-family:var(--ep-fh);font-size:22px;font-weight:800;margin-top:4px">PORTFOLIO</div></div>
            <div style="width:168px;height:210px;border-radius:18px;overflow:hidden;border:4px solid rgba(255,255,255,.35);margin:0 auto">${avatarHtml}</div>
            <div style="font-size:12px;line-height:1.7;opacity:.92"><div><b>GPAX:</b> ${m.avgGpax ? m.avgGpax.toFixed(2) : '–'}</div><div><b>ผลงานคัดสรร:</b> ${selectedItems.length} ชิ้น</div><div><b>กิจกรรม:</b> ${m.totalHours} ชม.</div></div>
          </div>
          <div class="ep-split-main">
            <div><div style="display:flex;align-items:center;gap:10px">${renderUniLogo(folder.university, 'is-a4')}<span style="display:inline-block;padding:5px 12px;border-radius:99px;background:var(--p-soft);color:var(--p-main);font-size:12px;font-weight:800">${esc(folder.university)}</span></div><h1 style="font-family:var(--ep-fh);font-size:32px;color:var(--p-deep);margin:14px 0 6px;line-height:1.2">${esc(folder.faculty)}</h1><div style="font-size:14px;color:#625884">${esc(folder.name)}</div></div>
            <div><div style="font-size:11px;letter-spacing:.15em;color:var(--p-main);font-weight:800">PREPARED BY</div><div style="font-family:var(--ep-fh);font-size:26px;font-weight:800;color:var(--p-deep);margin-top:4px">${esc(dispName)}</div><div style="font-size:14px;color:#625884">${esc(dispEn)}</div><div style="font-size:13.5px;color:#4a3f72;margin-top:6px">${esc(dispSchool)} · ${esc(p.study_plan || 'วิทย์–คณิต')}</div></div>
          </div>
        </div>`;
    } else if (tpl === 'swiss') {
      coverInner = `
        <div class="ep-cov">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid var(--p-deep);padding-bottom:14px">
            <div><div style="font-size:11px;letter-spacing:.2em;color:var(--p-main);font-weight:800">TCAS ROUND 1 · OFFICIAL PORTFOLIO</div><div style="font-family:var(--ep-fh);font-size:36px;font-weight:800;color:var(--p-deep);line-height:1.08;margin-top:4px">PORTFOLIO</div></div>
            <div style="display:flex;align-items:center;gap:10px;text-align:right;font-size:12.5px;color:#554b7a"><div><b>${esc(folder.university)}</b><br/>${esc(folder.faculty)}</div>${renderUniLogo(folder.university, 'is-a4')}</div>
          </div>
          <div style="display:grid;grid-template-columns:210px 1fr;gap:28px;align-items:center">
            <div style="width:210px;height:260px;border-radius:10px;overflow:hidden;border:2px solid var(--p-soft)">${avatarHtml}</div>
            <div><div style="font-family:var(--ep-fh);font-size:26px;font-weight:800;color:var(--p-deep)">${esc(dispName)}</div><div style="font-size:14px;color:var(--p-main);font-weight:700;margin-top:3px">${esc(dispEn)}</div><div style="font-size:13.5px;color:#5c5282;margin-top:8px">${esc(dispSchool)}</div><div style="display:flex;gap:16px;margin-top:18px;padding-top:14px;border-top:1px solid #e6e0f8;font-size:13px"><div><small style="display:block;color:#7a709e">GPAX</small><b>${m.avgGpax ? m.avgGpax.toFixed(2) : '–'}</b></div><div><small style="display:block;color:#7a709e">ผลงาน</small><b>${selectedItems.length} ชิ้น</b></div><div><small style="display:block;color:#7a709e">ชั่วโมง</small><b>${m.totalHours} ชม.</b></div></div></div>
          </div>
          <div style="display:flex;justify-content:space-between;font-size:12px;color:#6d6390;border-top:1px solid #e6e0f8;padding-top:10px"><span>${esc(folder.faculty)} · ${esc(folder.university)}</span><span>BioAre ePort Atelier</span></div>
        </div>`;
    } else if (tpl === 'aurora') {
      coverInner = `
        <div class="ep-cov">
          <div style="display:flex;justify-content:space-between;align-items:center"><span style="padding:6px 14px;border-radius:99px;background:#fff;color:var(--p-main);font-weight:800;font-size:12px">TCAS ROUND 1 PORTFOLIO</span><span style="display:inline-flex;align-items:center;gap:8px;font-size:12.5px;font-weight:700;color:var(--p-deep)">${renderUniLogo(folder.university, 'is-lg')} ${esc(folder.university)}</span></div>
          <div style="text-align:center"><div class="ep-cov-arch" style="border-radius:50%;width:216px;height:216px">${avatarHtml}</div><div style="font-family:var(--ep-fh);font-size:40px;font-weight:800;color:var(--p-deep);margin-top:18px;letter-spacing:.04em">PORTFOLIO</div><div style="font-size:18px;font-weight:800;color:var(--p-main);margin-top:4px">${esc(folder.faculty)}</div><div style="font-size:14px;color:#5c5282;margin-top:2px">${esc(folder.university)}</div></div>
          <div style="background:rgba(255,255,255,.88);border-radius:18px;padding:16px 20px;display:flex;justify-content:space-between;align-items:center"><div><strong style="font-family:var(--ep-fh);font-size:19px;color:var(--p-deep)">${esc(dispName)}</strong><div style="font-size:12.5px;color:#625884">${esc(dispSchool)} · ${esc(p.study_plan || 'วิทย์–คณิต')}</div></div><div style="text-align:right;font-size:12.5px;color:var(--p-main);font-weight:800">GPAX ${m.avgGpax ? m.avgGpax.toFixed(2) : '–'}<br/>${selectedItems.length} ผลงาน</div></div>
        </div>`;
    } else {
      coverInner = `
        <div class="ep-cov">
          <div class="ep-cov-wm">PORTFOLIO</div>
          <div style="display:flex;justify-content:space-between;align-items:flex-start;position:relative;z-index:2">
            <div><div style="font-size:11px;letter-spacing:.22em;color:var(--p-main);font-weight:800">TCAS ROUND 1 · ADMISSION EDITION</div><div style="font-family:var(--ep-fh);font-size:38px;font-weight:800;color:var(--p-deep);line-height:1.05;margin-top:4px">PORTFOLIO</div></div>
            <div style="display:flex;align-items:center;gap:10px;padding:7px 14px 7px 8px;border-radius:14px;background:rgba(255,255,255,.94);border:1px solid var(--p-soft);box-shadow:0 6px 18px rgba(32,20,74,.08)">${renderUniLogo(folder.university)}<span style="font-size:12px;font-weight:800;color:var(--p-deep)">${esc(folder.university)}</span></div>
          </div>
          <div style="text-align:center;position:relative;z-index:2">
            <div class="ep-cov-arch">${avatarHtml}</div>
            <div style="margin-top:18px;display:inline-block;padding:10px 22px;border-radius:14px;background:#fff;border:1px solid var(--p-soft);box-shadow:0 10px 24px rgba(32,20,74,.07)"><div style="font-family:var(--ep-fh);font-size:20px;font-weight:800;color:var(--p-deep)">${esc(folder.faculty)}</div><div style="font-size:13px;color:var(--p-main);font-weight:700">${esc(folder.university)}</div></div>
          </div>
          <div style="background:linear-gradient(135deg,var(--p-deep),var(--p-main));color:#fff;border-radius:16px;padding:18px 22px;display:flex;justify-content:space-between;align-items:center;position:relative;z-index:2">
            <div><div style="font-family:var(--ep-fh);font-size:21px;font-weight:800">${esc(dispName)}</div><div style="font-size:12.5px;opacity:.88">${esc(dispEn)} · ${esc(dispSchool)}</div></div>
            <div style="display:flex;gap:14px;text-align:center;font-size:12px"><div><b style="display:block;font-size:16px">${m.avgGpax ? m.avgGpax.toFixed(2) : '–'}</b>GPAX</div><div><b style="display:block;font-size:16px">${selectedItems.length}</b>ผลงาน</div><div><b style="display:block;font-size:16px">${m.totalHours}</b>ชม.</div></div>
          </div>
        </div>`;
    }

    const contentPages = [];
    const eduRows = (p.education || []).filter((e) => e.school);
    const eduHtml = eduRows.length
      ? `<div style="display:grid;grid-template-columns:repeat(${eduRows.length},1fr);gap:8px;font-size:11.8px">
          ${eduRows.map((e) => `<div style="padding:9px 11px;border-radius:10px;border:1px solid #e7e1fa;background:#faf9ff"><b style="color:var(--p-main);display:block">${esc(e.stage)}</b>${esc(e.school)}${e.grad_year ? ` · พ.ศ. ${esc(e.grad_year)}` : ''}${e.gpax ? ` · GPAX ${esc(e.gpax)}` : ''}</div>`).join('')}
        </div>`
      : '';
    if (folder.sop_final || p.full_name_th) {
      contentPages.push(`
        <section class="ep-a4 pal-${esc(pal)}">
          <div class="ep-pg-in">
            <div class="ep-pg-head"><h2>Statement of Purpose &amp; Education Profile</h2><span style="font-size:12px;color:var(--p-main);font-weight:700">${esc(folder.faculty)} · ${esc(folder.university)}</span></div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:12px 15px;border-radius:12px;background:var(--p-soft);font-size:12.8px"><div><b>ชื่อ–นามสกุล:</b> ${esc(dispName)}<br/><b>โรงเรียน:</b> ${esc(dispSchool)} ${p.grad_year_be ? `(พ.ศ. ${esc(p.grad_year_be)})` : ''}</div><div><b>GPAX สะสม:</b> ${m.avgGpax ? m.avgGpax.toFixed(2) : '–'}<br/><b>ติดต่อ:</b> ${esc(p.email || p.phone || '-')}</div></div>
            ${eduHtml}
            <div style="font-size:13.5px;line-height:1.82;white-space:pre-wrap;color:#271e4b;flex:1">${esc(folder.sop_final || 'ยังไม่ได้ร่าง Statement of Purpose — กลับไปที่ขั้นที่ 4 เพื่อให้น้อง Mito ช่วยร่างได้ทันที')}</div>
            <div class="ep-pg-foot"><span>${esc(dispName)}</span><span>หน้า 1</span></div>
          </div>
        </section>`);
    }
    for (let i = 0; i < selectedItems.length; i += 2) {
      const pair = selectedItems.slice(i, i + 2);
      const pgNo = contentPages.length + 1;
      contentPages.push(`
        <section class="ep-a4 pal-${esc(pal)}">
          <div class="ep-pg-in">
            <div class="ep-pg-head"><h2>Selected Achievements &amp; Activities</h2><span style="font-size:12px;color:var(--p-main);font-weight:700">${esc(folder.faculty)}</span></div>
            <div style="display:flex;flex-direction:column;gap:16px;flex:1">
              ${pair.map((it) => `<div style="display:grid;grid-template-columns:${it.drive_url && extractDriveFileId(it.drive_url) ? '210px 1fr' : '1fr'};gap:14px;padding:14px;border-radius:12px;border:1px solid #e7e1fa;background:#fcfbff">${it.drive_url && extractDriveFileId(it.drive_url) ? `<div style="height:168px;border-radius:9px;overflow:hidden;background:var(--p-soft)">${renderDriveImg(it.drive_url, it.title)}</div>` : ''}<div><div style="font-size:11.5px;font-weight:800;color:var(--p-main)">${esc(CATEGORIES[it.category] || 'ผลงาน')} · ${esc(LEVELS[it.level] || '')}</div><h3 style="margin:4px 0;font-family:var(--ep-fh);font-size:16px;color:var(--p-deep)">${esc(it.title)}</h3><div style="font-size:12px;color:#6c628d;margin-bottom:6px">${esc(it.organizer || '')}${it.event_date ? ` · ${esc(it.event_date)}` : ''}</div><p style="margin:0;font-size:12.8px;line-height:1.65;color:#2c2254">${esc(it.reflection || '')}</p></div></div>`).join('')}
            </div>
            <div class="ep-pg-foot"><span>${esc(dispName)}</span><span>หน้า ${pgNo}</span></div>
          </div>
        </section>`);
    }

    const totalContentPages = contentPages.length;
    return `
      ${renderMitoStrip('น้อง Mito ตรวจเล่มก่อนพิมพ์ PDF A4', `ตอนนี้เนื้อหาในแฟ้มมี ${totalContentPages}/10 หน้า (${totalContentPages <= 10 ? 'ผ่านเกณฑ์ TCAS ไม่เกิน 10 หน้าแล้ว!' : 'เกิน 10 หน้า แนะนำคัดเฉพาะชิ้นที่เด่นที่สุด'}) เลือกปกที่ชอบแล้วกดพิมพ์เป็น PDF ได้เลยครับ!`)}

      <section class="ep-card no-print">
        <div class="ep-card-head">
          <div>
            <h2>จัดเล่ม Portfolio A4 (เนื้อหา ${totalContentPages}/10 หน้า)</h2>
            <p>เลือกสไตล์หน้าปกและโทนสีคณะ ภาพทุกชิ้นดึงตรงจากลิงก์ Google Drive ของน้อง</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            <span class="ep-pill ${totalContentPages <= 10 ? 'is-ok' : 'is-err'}">เนื้อหา ${totalContentPages}/10 หน้า</span>
            <button type="button" class="ep-btn is-primary is-sm" onclick="window.print()">${ICO.print} พิมพ์ / บันทึก PDF A4</button>
          </div>
        </div>
        <div class="ep-grid2">
          <div>
            <strong style="display:block;font-size:12.8px;margin-bottom:7px;color:var(--ep-muted)">เทมเพลตหน้าปก (4 สไตล์นิตยสาร)</strong>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:7px">
              ${COVER_TEMPLATES.map((t) => `<button type="button" class="ep-btn is-sm ${tpl === t.key ? 'is-primary' : ''}" data-set-tpl="${t.key}">${esc(t.name)}</button>`).join('')}
            </div>
          </div>
          <div>
            <strong style="display:block;font-size:12.8px;margin-bottom:7px;color:var(--ep-muted)">โทนสีคณะ</strong>
            <div style="display:flex;gap:7px;flex-wrap:wrap">
              ${PALETTES.map((pl) => `<button type="button" class="ep-btn is-sm ${pal === pl.key ? 'is-primary' : ''}" data-set-pal="${pl.key}">${esc(pl.name)}</button>`).join('')}
            </div>
          </div>
        </div>
        <div><button type="button" class="ep-btn is-sm" data-fstep="4">← กลับไปแก้ SOP</button></div>
      </section>
      <div class="ep-a4-wrap">
        <section class="ep-a4 tpl-${esc(tpl)} pal-${esc(pal)}">${coverInner}</section>
        ${contentPages.join('')}
      </div>`;
  }

  // ---------------- Modals ----------------
  function renderFolderModal() {
    if (!showFolderModal) return '';
    const f = editingFolderMeta || { name: '', faculty: 'คณะแพทยศาสตร์', university: 'มหาวิทยาลัยขอนแก่น' };
    return `
      <div class="ep-modal-bg no-print" id="epModalBg">
        <div class="ep-modal" role="dialog" aria-modal="true">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <strong style="font-family:var(--ep-fh);font-size:18px">${editingFolderMeta ? 'แก้ไขข้อมูลแฟ้มคณะ' : 'สร้างแฟ้มสะสมผลงานใหม่'}</strong>
            <button type="button" class="ep-btn is-sm" id="epCloseModal">ปิด</button>
          </div>
          <p style="margin:0;font-size:13.5px;color:var(--ep-muted)">ระบุคณะและมหาวิทยาลัยที่สนใจ น้อง Mito AI จะดึงเกณฑ์รับสมัครย้อนหลัง 5 ปีและรายการเอกสารมาเตรียมให้ทันที</p>
          <div class="ep-field">
            <label>เลือกคณะยอดนิยม (หรือพิมพ์ชื่อคณะเองด้านล่าง)</label>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              ${FACULTY_PRESETS.map((qf) => `<button type="button" class="ep-tone-pill ${f.faculty === qf.name ? 'is-on' : ''}" data-pick-qfac="${esc(qf.name)}">${esc(qf.name)}</button>`).join('')}
            </div>
          </div>
          <div class="ep-field">
            <label>เลือกมหาวิทยาลัยเป้าหมาย (พร้อมตราประจำสถาบัน)</label>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              ${UNI_DIRECTORY.slice(0, 10).map((u) => `<button type="button" class="ep-tone-pill ep-uni-chip ${f.university === u.name ? 'is-on' : ''}" data-pick-quni="${esc(u.name)}">${renderUniLogo(u.name, 'is-sm')} ${esc(u.short)}</button>`).join('')}
            </div>
          </div>
          <div class="ep-grid2">
            <div class="ep-field"><label>คณะ / สาขาที่สนใจ *</label><input class="ep-input" id="epFldFaculty" value="${esc(f.faculty)}" placeholder="เช่น คณะทันตแพทยศาสตร์" /></div>
            <div class="ep-field"><label>มหาวิทยาลัยเป้าหมาย *</label><input class="ep-input" id="epFldUni" list="epUniList" value="${esc(f.university)}" placeholder="เช่น มหาวิทยาลัยขอนแก่น" /><datalist id="epUniList">${QUICK_UNIS.map((u) => `<option value="${esc(u)}"></option>`).join('')}</datalist></div>
          </div>
          <div class="ep-field"><label>ตั้งชื่อแฟ้มสะสมผลงาน *</label><input class="ep-input" id="epFldName" value="${esc(f.name)}" placeholder="เช่น แฟ้มทันตแพทยศาสตร์ · ม.ขอนแก่น" /></div>
          <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:4px">
            <button type="button" class="ep-btn" id="epCancelModal">ยกเลิก</button>
            <button type="button" class="ep-btn is-accent" id="epSubmitFolderBtn">${ICO.sparkle} ${editingFolderMeta ? 'บันทึก & อัปเดตเกณฑ์จาก Mito' : 'สร้างแฟ้ม & ค้นหาเกณฑ์ทันที'}</button>
          </div>
        </div>
      </div>`;
  }

  function renderItemModal() {
    if (!editingItem) return '';
    const it = editingItem;
    const isCert = it.category === 'certificate';
    return `
      <div class="ep-modal-bg no-print" id="epItemModalBg">
        <div class="ep-modal" role="dialog" aria-modal="true">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <strong style="font-family:var(--ep-fh);font-size:18px">${it._isNew ? (isCert ? 'เพิ่มเกียรติบัตร (Certificate)' : 'เพิ่มผลงาน / กิจกรรมใหม่') : 'แก้ไขรายละเอียด & เกลาคำ'}</strong>
            <button type="button" class="ep-btn is-sm" id="epCloseItemModal">ปิด</button>
          </div>

          ${renderMitoStrip('น้อง Mito ช่วยแนะนำการกรอก', isCert ? 'ระบุชื่อเกียรติบัตร หน่วยงานที่ออก ปี พ.ศ. และลิงก์ภาพจาก Google Drive ให้ครบนะครับ' : 'ใส่ชื่อกิจกรรม บทบาทจริง ปี พ.ศ. แล้วกดปุ่ม “น้อง Mito เกลาคำ” เพื่อให้สำนวนสวยระดับยื่นพอร์ตได้เลย!')}

          <div class="ep-field">
            <label>เลือกหมวดหมู่</label>
            <div class="ep-pill-pick">
              ${Object.entries(CATEGORIES).map(([k, v]) => `<button type="button" class="ep-pick-btn ${it.category === k ? 'is-on' : ''}" data-pick-cat="${k}">${esc(v)}</button>`).join('')}
            </div>
          </div>

          <div class="ep-field">
            <label>ระดับรางวัล / กิจกรรม</label>
            <div class="ep-pill-pick">
              ${Object.entries(LEVELS).map(([k, v]) => `<button type="button" class="ep-pick-btn ${it.level === k ? 'is-on' : ''}" data-pick-lvl="${k}">${esc(v)}</button>`).join('')}
            </div>
          </div>

          <div class="ep-field"><label>${isCert ? 'ชื่อเกียรติบัตร / รางวัล *' : 'ชื่อผลงาน / กิจกรรม *'}</label><input class="ep-input" id="epItTitle" value="${esc(it.title || '')}" placeholder="${isCert ? 'เช่น เกียรติบัตรผ่านการอบรมค่าย สอวน. ชีววิทยา' : 'เช่น ค่าย 1 สอวน. ชีววิทยา ศูนย์ มข.'}" /></div>

          <div class="ep-grid2">
            <div class="ep-field"><label>หน่วยงานผู้ออก / ผู้จัด</label><input class="ep-input" id="epItOrg" value="${esc(it.organizer || '')}" placeholder="เช่น มหาวิทยาลัยขอนแก่น" /></div>
            <div class="ep-field"><label>ปี พ.ศ. ที่ได้รับ / เข้าร่วม</label>
              <select class="ep-select" id="epItYear">
                ${BUDDHIST_YEARS.map((yr) => `<option value="${yr}" ${(it.year_be || '2569') === yr ? 'selected' : ''}>พ.ศ. ${yr}</option>`).join('')}
              </select>
            </div>
            ${
              isCert
                ? `<div class="ep-field"><label>เลขที่เกียรติบัตร (ถ้ามี)</label><input class="ep-input" id="epItCertCode" value="${esc(it.cert_code || '')}" placeholder="เช่น BIO-2569-014" /></div>`
                : `<div class="ep-field"><label>จำนวนชั่วโมงกิจกรรม</label><input type="number" min="0" class="ep-input" id="epItHours" value="${esc(it.hours || 0)}" /></div>`
            }
            <div class="ep-field"><label>บทบาทหน้าที่</label><input class="ep-input" id="epItRole" value="${esc(it.role || '')}" placeholder="เช่น ผู้เข้าอบรม / หัวหน้าทีม / อาสาสมัคร" /></div>
          </div>

          <div class="ep-gdrive-box">
            <label style="font-family:var(--ep-fh);font-size:13px;font-weight:800;color:var(--ep-ink);display:flex;align-items:center;gap:6px">${ICO.cloud} ลิงก์ภาพหลักฐาน / เกียรติบัตรจาก Google Drive เท่านั้น</label>
            <input type="url" class="ep-input" id="epItDrive" value="${esc(it.drive_url || '')}" placeholder="https://drive.google.com/file/d/.../view?usp=sharing" />
            <small style="color:var(--ep-muted)">แชร์ไฟล์ใน Google Drive เป็น <b>“ทุกคนที่มีลิงก์ (ผู้มีสิทธิ์อ่าน)”</b> แล้ววางลิงก์ที่นี่</small>
            ${it.drive_url && extractDriveFileId(it.drive_url) ? `<div class="ep-gdrive-prev">${renderDriveImg(it.drive_url, it.title)}<small style="color:var(--ep-ok);font-weight:700">ลิงก์ภาพ Google Drive ถูกต้อง</small></div>` : ''}
          </div>

          <div class="ep-field">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
              <label>Reflection (สิ่งที่ได้เรียนรู้และเชื่อมโยงสู่คณะ)</label>
              <div style="display:flex;gap:6px">
                <button type="button" class="ep-btn is-accent is-sm" id="epItMitoPolish" ${itemAiBusy ? 'disabled' : ''}>${ICO.sparkle} ${itemAiBusy ? 'กำลังเกลา…' : 'น้อง Mito เกลาคำ'}</button>
                ${itemAiLastText ? `<button type="button" class="ep-btn is-soft is-sm" id="epItMitoRegen" ${itemAiBusy ? 'disabled' : ''}>${ICO.refresh} สร้างคำใหม่</button>` : ''}
              </div>
            </div>
            <textarea class="ep-textarea" id="epItRef" placeholder="เล่าสิ่งที่ได้เรียนรู้จากการลงมือทำ หรือกดปุ่มให้น้อง Mito ช่วยเกลาคำ...">${esc(it.reflection || '')}</textarea>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px">
            <button type="button" class="ep-btn" id="epCancelItemModal">ยกเลิก</button>
            <button type="button" class="ep-btn is-primary" id="epSaveItemBtn">บันทึกข้อมูลลงแฟ้มนี้</button>
          </div>
        </div>
      </div>`;
  }

  // ---------------- Main Render & Events ----------------
  function render() {
    renderUserBar();
    if (!authUser) {
      app.innerHTML = renderLoginGate();
      app.querySelector('#epLocalDemoLogin')?.addEventListener('click', () => {
        authUser = { id: 'local-demo-user', email: 'student@bioare.online' };
        isLocalDemoAuth = true;
        loadLocal();
        render();
      });
      return;
    }

    if (!workspace.pdpa?.accepted || workspace.pdpa?.version !== PDPA_VERSION) {
      app.innerHTML = renderPdpaConsentScreen();
      const chk = app.querySelector('#epPdpaChk');
      const btn = app.querySelector('#epAcceptPdpaBtn');
      if (chk && btn) {
        chk.onchange = () => { btn.disabled = !chk.checked; };
        btn.onclick = () => {
          workspace.pdpa = { accepted: true, version: PDPA_VERSION, accepted_at: new Date().toISOString() };
          syncCloud();
          render();
          showToast('บันทึกความยินยอม PDPA เรียบร้อยแล้ว ยินดีต้อนรับสู่ BioAre ePort ครับ');
        };
      }
      return;
    }

    app.innerHTML = `
      ${toastMsg ? `<div class="ep-toast is-${toastTone} no-print">${esc(toastMsg)}</div>` : ''}
      ${view === 'shelf' ? renderShelf() : renderFolderView()}
      ${renderFolderModal()}
      ${renderItemModal()}
      ${renderPdpaModal()}
    `;
    bindEvents();
  }

  function readStep2InputsIntoState() {
    const p = workspace.sharedProfile;
    const g = (id) => app.querySelector(id)?.value;
    if (g('#epNameTh') !== undefined) p.full_name_th = g('#epNameTh').trim();
    if (g('#epNameEn') !== undefined) p.full_name_en = g('#epNameEn').trim();
    if (g('#epNick') !== undefined) p.nickname = g('#epNick').trim();
    if (g('#epSchool') !== undefined) p.school = g('#epSchool').trim();
    if (g('#epPlan') !== undefined) p.study_plan = g('#epPlan').trim();
    if (g('#epGradYear') !== undefined) p.grad_year_be = g('#epGradYear').trim();
    if (g('#epEmail') !== undefined) p.email = g('#epEmail').trim();
    if (g('#epPhone') !== undefined) p.phone = g('#epPhone').trim();
    const av = g('#epAvatarDrive');
    if (av !== undefined) {
      if (av.trim() && !isValidDriveLink(av)) {
        showToast('รูปหน้าปกต้องเป็นลิงก์จาก Google Drive เท่านั้นครับ (drive.google.com/file/d/...)', 'err');
        return false;
      }
      p.avatar_drive_url = av.trim();
    }
    if (!Array.isArray(p.education) || p.education.length !== 3) p.education = JSON.parse(JSON.stringify(DEFAULT_EDU));
    app.querySelectorAll('[data-edu-school]').forEach((el) => { p.education[Number(el.dataset.eduSchool)].school = el.value.trim(); });
    app.querySelectorAll('[data-edu-year]').forEach((el) => { p.education[Number(el.dataset.eduYear)].grad_year = el.value.trim(); });
    app.querySelectorAll('[data-edu-gpax]').forEach((el) => { p.education[Number(el.dataset.eduGpax)].gpax = el.value.trim(); });
    app.querySelectorAll('[data-term-idx]').forEach((el) => {
      const idx = Number(el.dataset.termIdx);
      if (p.gpax_terms[idx]) p.gpax_terms[idx].gpax = el.value;
    });
    return true;
  }

  function readStep4SopIntoFolder(folder) {
    if (!folder) return;
    folder.sop_parts = folder.sop_parts || { p1: '', p2: '', p3: '', p4: '' };
    const g = (id) => app.querySelector(id)?.value;
    if (g('#epSopP1') !== undefined) folder.sop_parts.p1 = g('#epSopP1');
    if (g('#epSopP2') !== undefined) folder.sop_parts.p2 = g('#epSopP2');
    if (g('#epSopP3') !== undefined) folder.sop_parts.p3 = g('#epSopP3');
    if (g('#epSopP4') !== undefined) folder.sop_parts.p4 = g('#epSopP4');
    if (g('#epSopFinal') !== undefined) folder.sop_final = g('#epSopFinal');
  }

  async function runMito(folder, mode, lang, isRegen = false) {
    readStep4SopIntoFolder(folder);
    mitoBusy = true;
    mitoLastMode = mode;
    mitoLastLang = lang;
    mitoVariation = isRegen ? mitoVariation + 1 : 0;
    render();
    const m = calcFolderMetrics(folder);
    const sp = folder.sop_parts || {};
    try {
      const res = await apiFetch('/api/eport/ai-polish', {
        method: 'POST',
        body: JSON.stringify({
          mode, lang, tone: mitoTone, variation: mitoVariation,
          faculty_name: folder.faculty, university: folder.university,
          p1: sp.p1, p2: sp.p2, p3: sp.p3, p4: sp.p4,
          avg_gpax: m.avgGpax, min_gpax: folder.criteria?.min_gpax || 3.5,
          total_hours: m.totalHours, item_count: (folder.items || []).length,
          has_english: m.hasEng, highlights: (folder.items || []).map((x) => x.title)
        })
      });
      mitoOut = res.text || '';
      if (isRegen) showToast(`สร้างคำใหม่เวอร์ชันที่ ${mitoVariation + 1} เรียบร้อยแล้ว`);
    } catch (err) {
      showToast('น้อง Mito ตอบกลับไม่สำเร็จ: ' + err.message, 'err');
    } finally {
      mitoBusy = false;
      render();
    }
  }

  function bindEvents() {
    const folder = getActiveFolder();

    // PDPA Modal
    const closePdpa = () => { showPdpaModal = false; render(); };
    app.querySelector('#epClosePdpaModal')?.addEventListener('click', closePdpa);
    app.querySelector('#epPdpaModalBg')?.addEventListener('click', (e) => { if (e.target.id === 'epPdpaModalBg') closePdpa(); });
    app.querySelector('#epExportPdpaJson')?.addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(workspace, null, 2)], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `bioare-eport-my-data-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast('ดาวน์โหลดสำเนาข้อมูล ePort เรียบร้อยแล้ว');
    });
    app.querySelector('#epRevokeDeletePdpa')?.addEventListener('click', async () => {
      if (!confirm('ยืนยันถอนความยินยอม PDPA และลบข้อมูลแฟ้มสะสมผลงานทั้งหมดของบัญชีนี้ถาวร?')) return;
      workspace = {
        pdpa: { accepted: false, version: '', accepted_at: '' },
        sharedProfile: { full_name_th: '', full_name_en: '', nickname: '', school: '', grade_level: 'ม.5', study_plan: 'วิทย์–คณิต', phone: '', email: '', avatar_drive_url: '', gpax_terms: JSON.parse(JSON.stringify(DEFAULT_TERMS)), test_scores: [] },
        folders: []
      };
      try { localStorage.removeItem(storageKey()); } catch {}
      await syncCloud();
      showPdpaModal = false; view = 'shelf'; activeFolderId = '';
      render();
    });

    // Shelf
    const openCreate = () => { editingFolderMeta = null; showFolderModal = true; render(); };
    app.querySelector('#epNewFolderBtn')?.addEventListener('click', openCreate);
    app.querySelector('#epAddFolderTile')?.addEventListener('click', openCreate);
    app.querySelector('#epLoadSampleFolder')?.addEventListener('click', createSampleFolder);
    app.querySelectorAll('[data-open-folder]').forEach((b) => {
      b.onclick = () => {
        activeFolderId = b.dataset.openFolder; view = 'folder'; folderStep = 1; mitoOut = ''; activeYearIdx = 4;
        render();
        const f = getActiveFolder();
        if (f && !f.criteria) lookupCriteriaForFolder(f);
      };
    });
    app.querySelectorAll('[data-edit-folder]').forEach((b) => {
      b.onclick = () => { const f = workspace.folders.find((x) => x.id === b.dataset.editFolder); if (f) { editingFolderMeta = f; showFolderModal = true; render(); } };
    });
    app.querySelectorAll('[data-del-folder]').forEach((b) => {
      b.onclick = () => { if (!confirm('ลบแฟ้มสะสมผลงานนี้พร้อมผลงานด้านใน?')) return; workspace.folders = workspace.folders.filter((x) => x.id !== b.dataset.delFolder); syncCloud(); render(); };
    });

    // Folder header & Step 1 tabs
    app.querySelector('#epBackShelf')?.addEventListener('click', () => {
      if (folderStep === 2) readStep2InputsIntoState();
      if (folderStep === 4) readStep4SopIntoFolder(folder);
      syncCloud(); view = 'shelf'; render();
    });
    app.querySelector('#epEditCurrentFolder')?.addEventListener('click', () => { if (folder) { editingFolderMeta = folder; showFolderModal = true; render(); } });
    app.querySelector('#epRefreshFolderCriteria')?.addEventListener('click', () => { if (folder) lookupCriteriaForFolder(folder); });
    app.querySelector('#epLookupNowBtn')?.addEventListener('click', () => { if (folder) lookupCriteriaForFolder(folder); });
    app.querySelectorAll('[data-yr-idx]').forEach((b) => {
      b.onclick = () => { activeYearIdx = Number(b.dataset.yrIdx); render(); };
    });
    app.querySelectorAll('[data-ggrade]').forEach((b) => {
      b.onclick = () => { guideGrade = b.dataset.ggrade; render(); };
    });
    app.querySelectorAll('[data-quick-collect]').forEach((b) => {
      b.onclick = () => {
        itemAiVariation = 0;
        itemAiLastText = '';
        folderStep = 3;
        editingItem = {
          _isNew: true,
          id: 'it-' + Date.now(),
          category: b.dataset.quickCat || 'academic',
          level: 'regional',
          title: b.dataset.quickCollect || '',
          organizer: '',
          event_date: '',
          hours: Number(b.dataset.quickHrs || 0),
          role: '',
          reflection: '',
          drive_url: '',
          selected: true
        };
        render();
      };
    });
    app.querySelectorAll('[data-fstep]').forEach((b) => {
      b.onclick = () => {
        if (folderStep === 2 && !readStep2InputsIntoState()) return;
        if (folderStep === 4) readStep4SopIntoFolder(folder);
        syncCloud(); folderStep = Number(b.dataset.fstep); render(); window.scrollTo({ top: 0, behavior: 'smooth' });
      };
    });

    // Step 2
    app.querySelector('#epPullMemberBtn')?.addEventListener('click', pullProfileFromBioAreMember);
    app.querySelector('#epSaveProfileBtn')?.addEventListener('click', () => {
      if (!readStep2InputsIntoState()) return;
      syncCloud(); showToast('บันทึกข้อมูลส่วนตัว ประวัติการศึกษา และเกรดเรียบร้อยแล้ว');
    });
    app.querySelectorAll('[data-doc-chk]').forEach((chk) => {
      chk.onchange = () => { if (!folder) return; folder.docs_checked = folder.docs_checked || {}; folder.docs_checked[chk.dataset.docChk] = chk.checked; syncCloud(); };
    });
    app.querySelector('#epAddTestBtn')?.addEventListener('click', () => {
      readStep2InputsIntoState();
      const tn = (app.querySelector('#epTestName')?.value || '').trim();
      const ts = (app.querySelector('#epTestScore')?.value || '').trim();
      if (!tn || !ts) { showToast('กรุณากรอกชื่อการสอบและคะแนนครับ', 'warn'); return; }
      workspace.sharedProfile.test_scores = workspace.sharedProfile.test_scores || [];
      workspace.sharedProfile.test_scores.push({ test: tn, score: ts });
      syncCloud(); render();
    });
    app.querySelectorAll('[data-del-test]').forEach((b) => {
      b.onclick = () => { workspace.sharedProfile.test_scores.splice(Number(b.dataset.delTest), 1); syncCloud(); render(); };
    });

    // Step 3
    app.querySelectorAll('[data-vtab]').forEach((b) => {
      b.onclick = () => { vaultSubTab = b.dataset.vtab; render(); };
    });
    app.querySelector('#epAddItemBtn')?.addEventListener('click', () => {
      itemAiVariation = 0; itemAiLastText = '';
      const defCat = vaultSubTab === 'activities' ? 'volunteer' : vaultSubTab === 'certificates' ? 'certificate' : 'academic';
      editingItem = { _isNew: true, id: 'it-' + Date.now(), category: defCat, level: 'regional', title: '', organizer: '', year_be: '2569', cert_code: '', hours: 0, role: '', reflection: '', drive_url: '', selected: true };
      render();
    });
    app.querySelectorAll('[data-edit-item]').forEach((b) => {
      b.onclick = () => { const found = (folder?.items || []).find((x) => x.id === b.dataset.editItem); if (found) { itemAiVariation = 0; itemAiLastText = found.reflection || ''; editingItem = { ...found }; render(); } };
    });
    app.querySelectorAll('[data-del-item]').forEach((b) => {
      b.onclick = () => { if (!folder || !confirm('ลบผลงานชิ้นนี้?')) return; folder.items = (folder.items || []).filter((x) => x.id !== b.dataset.delItem); syncCloud(); render(); };
    });

    // Step 4
    app.querySelectorAll('[data-tone]').forEach((b) => { b.onclick = () => { readStep4SopIntoFolder(folder); mitoTone = b.dataset.tone; render(); }; });
    app.querySelectorAll('[data-mito-cmd]').forEach((b) => {
      b.onclick = () => {
        const cmd = b.dataset.mitoCmd;
        if (cmd === 'sop_th') runMito(folder, 'sop', 'th', false);
        else if (cmd === 'sop_en') runMito(folder, 'sop', 'en', false);
        else runMito(folder, cmd, 'th', false);
      };
    });
    app.querySelector('#epMitoRegenBtn')?.addEventListener('click', () => { if (folder && mitoLastMode) runMito(folder, mitoLastMode, mitoLastLang, true); });
    app.querySelector('#epMitoUseSopBtn')?.addEventListener('click', () => { if (!folder) return; folder.sop_final = mitoOut; syncCloud(); showToast('นำ SOP จากน้อง Mito มาใส่ในฉบับจริงแล้ว'); });
    app.querySelector('#epMitoCopyBtn')?.addEventListener('click', async () => { try { await navigator.clipboard.writeText(mitoOut); } catch {} showToast('คัดลอกข้อความเรียบร้อยแล้ว'); });
    app.querySelector('#epSaveSopBtn')?.addEventListener('click', () => { readStep4SopIntoFolder(folder); syncCloud(); showToast('บันทึก SOP เรียบร้อยแล้ว'); });

    // Step 5
    app.querySelectorAll('[data-set-tpl]').forEach((b) => { b.onclick = () => { if (!folder) return; folder.template = b.dataset.setTpl; syncCloud(); render(); }; });
    app.querySelectorAll('[data-set-pal]').forEach((b) => { b.onclick = () => { if (!folder) return; folder.palette = b.dataset.setPal; syncCloud(); render(); }; });

    // Folder Modal
    const closeFModal = () => { showFolderModal = false; editingFolderMeta = null; render(); };
    app.querySelector('#epCloseModal')?.addEventListener('click', closeFModal);
    app.querySelector('#epCancelModal')?.addEventListener('click', closeFModal);
    app.querySelector('#epModalBg')?.addEventListener('click', (e) => { if (e.target.id === 'epModalBg') closeFModal(); });
    app.querySelectorAll('[data-pick-qfac]').forEach((b) => {
      b.onclick = () => {
        const facInp = app.querySelector('#epFldFaculty');
        const nameInp = app.querySelector('#epFldName');
        const uniInp = app.querySelector('#epFldUni');
        if (facInp) facInp.value = b.dataset.pickQfac;
        if (nameInp && !nameInp.value.trim()) nameInp.value = `แฟ้ม${b.dataset.pickQfac.replace(/^คณะ/, '')} ${uniInp?.value ? '· ' + uniInp.value.replace(/^มหาวิทยาลัย/, 'ม.') : ''}`.trim();
        app.querySelectorAll('[data-pick-qfac]').forEach((x) => x.classList.toggle('is-on', x === b));
      };
    });
    app.querySelectorAll('[data-pick-quni]').forEach((b) => {
      b.onclick = () => {
        const uniInp = app.querySelector('#epFldUni');
        const facInp = app.querySelector('#epFldFaculty');
        const nameInp = app.querySelector('#epFldName');
        if (uniInp) uniInp.value = b.dataset.pickQuni;
        if (nameInp && facInp?.value) nameInp.value = `แฟ้ม${facInp.value.replace(/^คณะ/, '')} · ${resolveUniversityMeta(b.dataset.pickQuni).short}`;
        app.querySelectorAll('[data-pick-quni]').forEach((x) => x.classList.toggle('is-on', x === b));
      };
    });
    app.querySelector('#epSubmitFolderBtn')?.addEventListener('click', () => {
      const fac = (app.querySelector('#epFldFaculty')?.value || '').trim();
      const uni = (app.querySelector('#epFldUni')?.value || '').trim();
      const nm = (app.querySelector('#epFldName')?.value || '').trim() || `แฟ้ม${fac.replace(/^คณะ/, '')} · ${uni}`;
      if (!fac || !uni) { showToast('กรุณาระบุชื่อคณะและมหาวิทยาลัยเป้าหมายครับ', 'warn'); return; }
      const th = resolveFacultyTheme(fac);
      if (editingFolderMeta) {
        editingFolderMeta.name = nm;
        editingFolderMeta.faculty = fac;
        editingFolderMeta.university = uni;
        editingFolderMeta.palette = th.pal;
        const target = editingFolderMeta;
        showFolderModal = false; editingFolderMeta = null;
        syncCloud(); lookupCriteriaForFolder(target);
      } else {
        const nf = {
          id: 'fld-' + Date.now(), name: nm, faculty: fac, university: uni,
          template: 'editorial', palette: th.pal, criteria: null, docs_checked: {},
          sop_parts: { p1: '', p2: '', p3: '', p4: '' }, sop_final: '', items: [],
          updated_at: new Date().toISOString()
        };
        workspace.folders.unshift(nf);
        activeFolderId = nf.id; view = 'folder'; folderStep = 1; showFolderModal = false;
        syncCloud(); lookupCriteriaForFolder(nf);
      }
    });

    // Item Modal
    const closeItModal = () => { editingItem = null; render(); };
    app.querySelector('#epCloseItemModal')?.addEventListener('click', closeItModal);
    app.querySelector('#epCancelItemModal')?.addEventListener('click', closeItModal);
    app.querySelector('#epItemModalBg')?.addEventListener('click', (e) => { if (e.target.id === 'epItemModalBg') closeItModal(); });

    const captureItemDraft = () => {
      if (!editingItem) return;
      editingItem.title = (app.querySelector('#epItTitle')?.value || '').trim();
      editingItem.organizer = (app.querySelector('#epItOrg')?.value || '').trim();
      editingItem.year_be = app.querySelector('#epItYear')?.value || editingItem.year_be || '2569';
      if (app.querySelector('#epItCertCode')) editingItem.cert_code = app.querySelector('#epItCertCode').value.trim();
      if (app.querySelector('#epItHours')) editingItem.hours = Number(app.querySelector('#epItHours').value || 0);
      editingItem.role = (app.querySelector('#epItRole')?.value || '').trim();
      editingItem.drive_url = (app.querySelector('#epItDrive')?.value || '').trim();
      editingItem.reflection = (app.querySelector('#epItRef')?.value || '').trim();
    };
    app.querySelectorAll('[data-pick-cat]').forEach((b) => {
      b.onclick = () => { captureItemDraft(); editingItem.category = b.dataset.pickCat; render(); };
    });
    app.querySelectorAll('[data-pick-lvl]').forEach((b) => {
      b.onclick = () => { captureItemDraft(); editingItem.level = b.dataset.pickLvl; render(); };
    });
    const runItemMito = async (isRegen) => {
      captureItemDraft();
      itemAiBusy = true;
      itemAiVariation = isRegen ? itemAiVariation + 1 : 0;
      render();
      try {
        const res = await apiFetch('/api/eport/ai-polish', {
          method: 'POST',
          body: JSON.stringify({ mode: 'reflection', tone: mitoTone, variation: itemAiVariation, faculty_name: folder?.faculty || '', university: folder?.university || '', title: editingItem.title, role: editingItem.role, reflection: editingItem.reflection })
        });
        if (res.text) { editingItem.reflection = res.text; itemAiLastText = res.text; }
      } catch (err) {
        showToast('เกลาคำไม่สำเร็จ: ' + err.message, 'err');
      } finally { itemAiBusy = false; render(); }
    };
    app.querySelector('#epItMitoPolish')?.addEventListener('click', () => runItemMito(false));
    app.querySelector('#epItMitoRegen')?.addEventListener('click', () => runItemMito(true));

    app.querySelector('#epSaveItemBtn')?.addEventListener('click', () => {
      captureItemDraft();
      if (!editingItem.title) { showToast('กรุณากรอกชื่อผลงาน / กิจกรรมครับ', 'warn'); return; }
      if (editingItem.drive_url && !isValidDriveLink(editingItem.drive_url)) {
        showToast('รูปภาพหลักฐานรองรับเฉพาะลิงก์จาก Google Drive เท่านั้นครับ (drive.google.com/file/d/...)', 'err');
        return;
      }
      const clean = { ...editingItem };
      delete clean._isNew;
      folder.items = folder.items || [];
      const idx = folder.items.findIndex((x) => x.id === clean.id);
      if (idx >= 0) folder.items[idx] = clean; else folder.items.unshift(clean);
      editingItem = null;
      syncCloud();
      showToast('บันทึกผลงานลงแฟ้มเรียบร้อยแล้ว');
    });
  }

  async function boot() {
    try {
      const client = sb();
      if (client?.auth?.getSession) {
        const { data } = await client.auth.getSession();
        if (data?.session?.user) {
          authUser = data.session.user;
          accessToken = data.session.access_token || '';
          loadLocal();
          try {
            const st = await apiFetch('/api/eport/state');
            if (st?.profile && Array.isArray(st.profile.folders)) {
              workspace = { pdpa: st.profile.pdpa || workspace.pdpa, sharedProfile: { ...workspace.sharedProfile, ...(st.profile.sharedProfile || {}) }, folders: st.profile.folders };
              saveLocal();
            }
          } catch {}
        }
      }
    } catch {}
    render();
  }

  boot();
})();
