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
  const DREAM_GOAL_LOCAL_PREFIX = 'bioare_dream_goal_v1_';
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
  let memberProfileCache = null;
  let dreamGoal = null;
  let goalSyncDismissed = false;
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
  let showSubfolderModal = false;
  let showPdpaModal = false;
  let editingFolderMeta = null;
  let modalDraftFaculty = 'คณะแพทยศาสตร์';
  let modalDraftMajor = 'สาขาวิชาแพทยศาสตร์ (พ.บ.)';
  let modalDraftUni = 'มหาวิทยาลัยขอนแก่น';
  let modalDraftName = '';
  let modalPickedProjects = [];
  let modalLiveProjects = [];
  let modalProjectsSourceNote = '';
  let modalProjectsBusy = false;
  let modalProjectsKey = '';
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
    syncActiveSubfolderFromFolder(getActiveFolder());
    saveLocal();
    if (!authUser || isLocalDemoAuth) return;
    try { await apiFetch('/api/eport/profile', { method: 'POST', body: JSON.stringify({ profile: workspace }) }); } catch {}
  }

  function getActiveFolder() { return workspace.folders.find((f) => f.id === activeFolderId) || null; }

  function isSyntheticAccountId(str) {
    const s = String(str || '').trim();
    if (!s) return true;
    return /^(?:member|user|line|stu|guest)[-_][0-9a-f-]{8,}$/i.test(s) || /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
  }

  function resolveMemberDisplayName() {
    const meta = authUser?.user_metadata || {};
    const candidates = [
      workspace.sharedProfile?.nickname,
      memberProfileCache?.nickname,
      meta.nickname,
      workspace.sharedProfile?.full_name_th,
      memberProfileCache?.full_name,
      memberProfileCache?.name,
      meta.full_name,
      meta.name,
      meta.display_name,
      authUser?.email ? authUser.email.split('@')[0] : ''
    ];
    for (const raw of candidates) {
      const clean = String(raw || '').trim();
      if (clean && !isSyntheticAccountId(clean)) {
        return clean.length > 18 ? clean.slice(0, 17) + '…' : clean;
      }
    }
    return 'สมาชิก BioAre';
  }

  function getDefaultMajorsClient(faculty, university) {
    const f = String(faculty || 'คณะแพทยศาสตร์').trim();
    const u = String(university || '').trim();
    const low = `${f} ${u}`.toLowerCase();
    const isDent = /ทันต|dent/.test(low);
    const isVet = /สัตว|vet/.test(low);
    const isPharm = /เภสัช|pharm/.test(low);
    const isNurse = /พยาบาล|nurs/.test(low);
    const isAllied = /สหเวช|เทคนิคการแพทย์|กายภาพ|รังสี/.test(low);
    const isMed = /แพทย|med/.test(low) && !isDent && !isVet && !isAllied;
    const isEng = /วิศว|eng/.test(low);
    const isSci = /วิทยาศาสตร|ชีวเคมี|ชีววิทยา|sci/.test(low);

    if (isMed) {
      const isKku = /ขอนแก่น|kku/.test(low);
      const isMu = /มหิดล|ศิริราช|รามา/.test(low);
      return [
        { id: 'md', name: 'สาขาวิชาแพทยศาสตร์ (พ.บ.)', tag: 'หลักสูตรแพทยศาสตรบัณฑิต' },
        { id: 'med_illus', name: isMu ? 'สาขาวิชาเทคโนโลยีการศึกษาแพทยศาสตร์' : 'สาขาวิชาเวชนิทัศน์ (สื่อการแพทย์)', tag: isKku ? 'เปิดรับเด็กดีฯ · ศิลปะการแพทย์' : 'ศิลปะ & สื่อการแพทย์' },
        { id: 'rad_tech', name: 'สาขาวิชารังสีเทคนิค / วิทยาศาสตร์การแพทย์', tag: 'วิทย์สุขภาพในคณะแพทย์' }
      ];
    }
    if (isDent) return [{ id: 'dds', name: 'สาขาวิชาทันตแพทยศาสตร์ (ท.บ.)', tag: 'หลักสูตรทันตแพทยศาสตรบัณฑิต' }];
    if (isPharm) {
      return [
        { id: 'pharm_care', name: 'สาขาวิชาการบริบาลทางเภสัชกรรม', tag: 'คลินิก · โรงพยาบาล' },
        { id: 'pharm_sci', name: 'สาขาวิชาเภสัชกรรมอุตสาหการ / วิทยาศาสตร์เภสัชกรรม', tag: 'วิจัยและพัฒนาสูตรยา' }
      ];
    }
    if (isVet) return [{ id: 'dvm', name: 'สาขาวิชาสัตวแพทยศาสตร์ (สพ.บ.)', tag: 'หลักสูตรสัตวแพทยศาสตรบัณฑิต' }];
    if (isNurse) return [{ id: 'nurse', name: 'สาขาวิชาพยาบาลศาสตร์ (พย.บ.)', tag: 'หลักสูตรพยาบาลศาสตรบัณฑิต' }];
    if (isAllied) {
      return [
        { id: 'mt', name: 'สาขาวิชาเทคนิคการแพทย์', tag: 'ห้องปฏิบัติการคลินิก' },
        { id: 'pt', name: 'สาขาวิชากายภาพบำบัด', tag: 'ฟื้นฟูสมรรถภาพ' },
        { id: 'rt', name: 'สาขาวิชารังสีเทคนิค', tag: 'รังสีวินิจฉัย' }
      ];
    }
    if (isEng) {
      return [
        { id: 'ce', name: 'สาขาวิชาวิศวกรรมคอมพิวเตอร์ / AI', tag: 'โค้ดดิ้ง · โครงงาน AI' },
        { id: 'che', name: 'สาขาวิชาวิศวกรรมเคมี', tag: 'เคมี · สอวน.' },
        { id: 'ee', name: 'สาขาวิชาวิศวกรรมไฟฟ้า / อิเล็กทรอนิกส์', tag: 'หุ่นยนต์ · IoT' },
        { id: 'me', name: 'สาขาวิชาวิศวกรรมเครื่องกล / โยธา', tag: 'ออกแบบ · นวัตกรรม' }
      ];
    }
    if (isSci) {
      return [
        { id: 'bio', name: 'สาขาวิชาชีววิทยา / ชีวเคมี / จุลชีววิทยา', tag: 'พสวท. · สอวน. · เด็กดีฯ' },
        { id: 'chem', name: 'สาขาวิชาเคมี', tag: 'พสวท. · สอวน.' },
        { id: 'cs', name: 'สาขาวิชาวิทยาการคอมพิวเตอร์ / AI', tag: 'โอลิมปิกคอมฯ · โครงงาน' }
      ];
    }
    return [{ id: 'main', name: `สาขาวิชาหลัก (${f})`, tag: 'หลักสูตรปกติ' }];
  }

  function getDefaultProjectsClient(faculty, major, university) {
    const f = String(faculty || 'คณะแพทยศาสตร์').trim();
    const u = String(university || '').trim();
    const defMaj = getDefaultMajorsClient(f, u)[0]?.name || '';
    const mj = String(major || defMaj).trim();
    const low = `${f} ${u}`.toLowerCase();
    const mjLow = mj.toLowerCase();
    const isKku = /ขอนแก่น|kku/.test(low);
    const isCu = /จุฬา|chula/.test(low);
    const isDent = /ทันต|dent/.test(low);
    const isVet = /สัตว|vet/.test(low);
    const isPharm = /เภสัช|pharm/.test(low);
    const isAllied = /สหเวช|เทคนิคการแพทย์|กายภาพ/.test(low);
    const isMedFac = /แพทย|med/.test(low) && !isDent && !isVet && !isAllied;
    const isMedIllus = /เวชนิทัศน์|เวชิทัศน์|เทคโนโลยีการศึกษาแพทย|สื่อการแพทย์|illustration/.test(mjLow);
    const isRadTech = /รังสีเทคนิค|วิทยาศาสตร์การแพทย์/.test(mjLow);
    const isMD = isMedFac && !isMedIllus && !isRadTech;
    const isEng = /วิศว|eng/.test(low);
    const isSci = /วิทยาศาสตร|ชีวเคมี|ชีววิทยา|sci/.test(low);

    if (isMedIllus) {
      return [
        { id: 'dekdee', name: 'โครงการเด็กดีมีที่เรียน', short_name: 'เด็กดีมีที่เรียน', kind: 'dekdee', tag: 'จิตอาสา · ผู้นำ', desc: 'เปิดรับเฉพาะสาขาเวชนิทัศน์ เน้นคุณธรรม จิตอาสา ผู้นำ และผลงานศิลปะ–สื่อการแพทย์' },
        { id: 'med_art', name: 'โครงการ Portfolio ศิลปะและการออกแบบสื่อการแพทย์', short_name: 'Portfolio เวชนิทัศน์', kind: 'art_med', tag: 'วาดเส้น · ศิลปะการแพทย์', desc: 'เน้นแฟ้มผลงานวาดเส้นกายวิภาค (Anatomy Drawing), กราฟิก/3D และการสื่อสารวิทยาศาสตร์' },
        { id: 'talent_art', name: 'โครงการผู้มีความสามารถพิเศษด้านศิลปะและสื่อดิจิทัล', short_name: 'ความสามารถพิเศษศิลปะ', kind: 'art_med', tag: 'รางวัลศิลปะ · สื่อ', desc: 'สำหรับผู้มีรางวัลประกวดวาดภาพ ออกแบบสื่อ อินโฟกราฟิก หรือภาพถ่ายวิทยาศาสตร์' }
      ];
    }
    if (isRadTech) {
      return [
        { id: 'dekdee', name: 'โครงการเด็กดีมีที่เรียน', short_name: 'เด็กดีมีที่เรียน', kind: 'dekdee', tag: 'จิตอาสา · ผู้นำ', desc: 'เน้นความประพฤติดี จิตอาสาเพื่อสังคม และเกรดเฉลี่ยวิทย์–คณิตตามเกณฑ์' },
        { id: 'academic', name: 'โครงการ Portfolio เรียนดีวิทย์–สุขภาพ', short_name: 'เรียนดีวิทย์–สุขภาพ', kind: 'academic', tag: 'วิทย์–คณิต · โครงงาน', desc: 'เน้นเกรดเฉลี่ยวิทย์–คณิต ฟิสิกส์–ชีวะ และโครงงานหรือค่ายสายวิทยาศาสตร์สุขภาพ' },
        { id: 'posn', name: 'โครงการโอลิมปิกวิชาการ / โครงงานวิทยาศาสตร์', short_name: 'สอวน. · โครงงาน', kind: 'olympiad', tag: 'วิชาการระดับภาค–ชาติ', desc: 'สำหรับผู้มีผลงาน สอวน. หรือโครงงานวิทยาศาสตร์ระดับภูมิภาค–ชาติ' }
      ];
    }
    if (isMD) {
      if (isKku) {
        return [
          { id: 'mdx', name: 'โครงการผู้มีความสามารถพิเศษทางวิชาการ (MDX)', short_name: 'วิชาการ (MDX)', kind: 'academic', tag: 'วิชาการ · ทั่วประเทศ', desc: 'โครงการรับตรงทั่วประเทศของแพทย์ มข. เน้นเกรดวิทย์–คณิต คะแนนภาษาอังกฤษ และผลงานวิจัยเด่น' },
          { id: 'md_eng', name: 'โครงการผู้มีความสามารถพิเศษทางภาษาอังกฤษ / นานาชาติ', short_name: 'ภาษาอังกฤษ (IELTS)', kind: 'english_track', tag: 'IELTS ≥ 6.5–7.0', desc: 'เน้นผลสอบภาษาอังกฤษมาตรฐานสูง (IELTS / TOEFL) ร่วมกับ GPAX และโครงงานวิจัยทางการแพทย์' },
          { id: 'posn', name: 'โครงการโอลิมปิกวิชาการ (สอวน.)', short_name: 'โอลิมปิก (สอวน.)', kind: 'olympiad', tag: 'โอลิมปิก สอวน.', desc: 'เฉพาะผู้ผ่านค่าย สอวน. ชีววิทยา เคมี ฟิสิกส์ หรือคณิตศาสตร์ ตามประกาศคณะแพทยศาสตร์ มข.' },
          { id: 'cpird', name: 'โครงการแพทย์เพื่อชาวชนบท (MD02 / CPIRD)', short_name: 'แพทย์ชนบท MD02', kind: 'quota', tag: 'โควตา 20 จ.อีสาน', desc: 'โควตาภูมิลำเนาภาคอีสาน เน้นเกรดวิทย์–คณิต จิตอาสาชุมชน และความมุ่งมั่นพัฒนาพื้นที่' }
        ];
      }
      if (isCu) {
        return [
          { id: 'cu_tbat', name: 'โครงการรับตรงความสามารถพิเศษทางวิชาการ (TBAT + CU-AAT)', short_name: 'วิชาการ (TBAT)', kind: 'academic', tag: 'TBAT · CU-AAT', desc: 'ใช้คะแนน TBAT + CU-AAT + IELTS ≥ 7.0 พร้อมแฟ้มผลงานวิจัยและกิจกรรมแพทย์ตรงสาย' },
          { id: 'md_eng', name: 'โครงการผู้มีความสามารถพิเศษทางภาษาอังกฤษ / วิจัยนานาชาติ', short_name: 'ภาษาอังกฤษ & วิจัย', kind: 'english_track', tag: 'IELTS ≥ 7.0 · วิจัย', desc: 'เน้นภาษาอังกฤษระดับสูง (IELTS/TOEFL) ร่วมกับผลงานวิจัยหรือประกวดระดับนานาชาติ' },
          { id: 'posn', name: 'โครงการโอลิมปิกวิชาการ (สอวน. / สสวท.)', short_name: 'โอลิมปิก (สอวน.)', kind: 'olympiad', tag: 'ผู้แทนศูนย์ · สสวท.', desc: 'สำหรับผู้ผ่านค่าย สอวน./สสวท. ชีวะ เคมี ฟิสิกส์ คณิต พร้อมแฟ้มวิชาการเข้มข้น' }
        ];
      }
      return [
        { id: 'md_eng', name: 'โครงการผู้มีความสามารถพิเศษทางวิชาการ & ภาษาอังกฤษ', short_name: 'วิชาการ & ภาษาอังกฤษ', kind: 'english_track', tag: 'IELTS · GPAX ≥ 3.50', desc: 'เน้นคะแนน IELTS ≥ 6.5–7.0 / TOEFL + เกรดวิทย์–คณิตเด่น + โครงงานวิจัย/ค่ายแพทย์' },
        { id: 'posn', name: 'โครงการโอลิมปิกวิชาการ (สอวน. / สสวท.)', short_name: 'โอลิมปิก (สอวน.)', kind: 'olympiad', tag: 'โอลิมปิก สอวน.', desc: 'สำหรับผู้ผ่านค่าย สอวน. ค่าย 2 / ผู้แทนศูนย์ / เหรียญโอลิมปิกระดับชาติ' },
        { id: 'cpird', name: 'โครงการผลิตแพทย์เพื่อชาวชนบท (CPIRD / ODOD)', short_name: 'แพทย์ชนบท CPIRD', kind: 'quota', tag: 'โควตาพื้นที่', desc: 'โควตาภูมิลำเนาและโรงเรียนในเขตจังหวัดที่กำหนด พร้อมหลักฐานความเข้าใจบริบทสาธารณสุขชุมชน' }
      ];
    }
    if (isDent) {
      return [
        { id: 'dtx', name: isKku ? 'โครงการผู้มีความสามารถพิเศษทางวิชาการ (DTX / ภาษาอังกฤษ)' : 'โครงการผู้มีความสามารถพิเศษทางวิชาการ & ภาษาอังกฤษ', short_name: isKku ? 'วิชาการ (DTX)' : 'วิชาการ & ภาษา', kind: 'english_track', tag: 'วิชาการ · IELTS', desc: 'เน้น GPAX วิทย์–คณิต คะแนนภาษาอังกฤษ (IELTS/CU-TEP) และหลักฐานทักษะหัตถการความประณีต' },
        { id: 'posn', name: 'โครงการโอลิมปิกวิชาการ (สอวน.)', short_name: 'โอลิมปิก (สอวน.)', kind: 'olympiad', tag: 'โอลิมปิก สอวน.', desc: 'สำหรับนักเรียนค่าย สอวน. ชีววิทยา / เคมี พร้อมโครงงานหรือผลงานความละเอียดอ่อน' },
        { id: 'dent_quota', name: 'โครงการทันตแพทย์เพื่อชุมชน / เรียนดีรอบ 1', short_name: 'เรียนดี · โควตา', kind: 'quota', tag: 'เรียนดี · พื้นที่', desc: 'เน้นเกรดวิทย์–คณิตสูง ค่ายทันตแพทย์ และจิตอาสาดูแลสุขภาพช่องปากในชุมชน' }
      ];
    }
    if (isPharm) {
      return [
        { id: 'pharm_acad', name: 'โครงการเรียนดี / ความสามารถพิเศษทางเภสัชศาสตร์', short_name: 'เรียนดี · วิชาการ', kind: 'academic', tag: 'เคมี–ชีวะเด่น', desc: 'เน้นเกรดเคมี–ชีวะ ผลงานโครงงานสมุนไพร/ยา ค่ายเภสัช และคะแนนภาษาอังกฤษ' },
        { id: 'posn', name: 'โครงการโอลิมปิกวิชาการ (สอวน. เคมี / ชีวะ)', short_name: 'โอลิมปิก (สอวน.)', kind: 'olympiad', tag: 'โอลิมปิก สอวน.', desc: 'สำหรับผู้ผ่านค่าย สอวน. เคมี หรือ ชีววิทยา พร้อมโครงงานวิทยาศาสตร์ตรงสาย' },
        { id: 'dekdee', name: 'โครงการเด็กดีมีที่เรียน / โควตาจิตอาสา (เฉพาะสถาบันที่เปิด)', short_name: 'เด็กดีมีที่เรียน', kind: 'dekdee', tag: 'จิตอาสา · ผู้นำ', desc: 'เน้นจิตอาสาเพื่อสังคม ผู้นำนักเรียน หนังสือรับรองความดี และเกรดวิทย์–คณิต' }
      ];
    }
    if (isEng || isSci) {
      return [
        { id: 'posn', name: 'โครงการโอลิมปิกวิชาการ (สอวน.)', short_name: 'โอลิมปิก (สอวน.)', kind: 'olympiad', tag: 'โอลิมปิก สอวน.', desc: 'ค่าย สอวน. คณิต ฟิสิกส์ คอมพิวเตอร์ ชีวะ หรือเคมี' },
        { id: 'innov', name: isEng ? 'โครงการช้างเผือก / นวัตกรรม หุ่นยนต์ & AI' : 'โครงการ พสวท. / เรียนดีโครงงานวิทยาศาสตร์', short_name: isEng ? 'นวัตกรรม & AI' : 'พสวท. / โครงงาน', kind: 'project', tag: 'โครงงาน · นวัตกรรม', desc: 'เน้นชิ้นงาน Prototype โครงงานวิจัย หรือรางวัลแข่งขันระดับภาค–ชาติ' },
        { id: 'dekdee', name: 'โครงการเด็กดีมีที่เรียน', short_name: 'เด็กดีมีที่เรียน', kind: 'dekdee', tag: 'จิตอาสา · ผู้นำ', desc: 'เน้นจิตอาสา บทบาทผู้นำชมรม คุณธรรม และเกรดเฉลี่ยสะสมตามเกณฑ์สาขา' },
        { id: 'general', name: 'โครงการรับตรง Portfolio รอบ 1 (ทั่วไป)', short_name: 'Portfolio ทั่วไป', kind: 'general', tag: 'รอบ 1 ทั่วไป', desc: 'ยื่นแฟ้มผลงานผสมผสานระหว่างเกรด โครงงาน และกิจกรรมตรงสาขาวิชา' }
      ];
    }
    return [
      { id: 'dekdee', name: 'โครงการเด็กดีมีที่เรียน', short_name: 'เด็กดีมีที่เรียน', kind: 'dekdee', tag: 'จิตอาสา · ผู้นำ', desc: 'เน้นจิตอาสา คุณธรรม ความเป็นผู้นำ และเกรดเฉลี่ยสะสม' },
      { id: 'academic', name: 'โครงการเรียนดี / ผู้มีความสามารถพิเศษประจำสาขา', short_name: 'เรียนดี · วิชาการ', kind: 'academic', tag: 'เรียนดี · GPAX', desc: 'เน้นเกรดเฉลี่ยสะสมเด่นและผลงานหรือค่ายตรงสาขาวิชา' },
      { id: 'posn', name: 'โครงการโอลิมปิกวิชาการ / แข่งขันระดับภาค–ชาติ', short_name: 'สอวน. · แข่งขัน', kind: 'olympiad', tag: 'วิชาการระดับชาติ', desc: 'สำหรับผู้มีรางวัลแข่งขันวิชาการระดับภาค–ชาติ หรือค่าย สอวน.' }
    ];
  }

  async function fetchLiveProjectsForModal(faculty, major, university, forceRefresh = false) {
    const key = `${faculty}|${major}|${university}`.toLowerCase();
    modalProjectsKey = key;
    modalLiveProjects = getDefaultProjectsClient(faculty, major, university);
    modalProjectsSourceNote = '';
    modalProjectsBusy = true;
    render();
    try {
      const res = await apiFetch('/api/eport/projects/lookup', {
        method: 'POST',
        body: JSON.stringify({ faculty, major, university, force_refresh: forceRefresh })
      });
      if (modalProjectsKey !== key) return; // stale request
      if (Array.isArray(res.projects) && res.projects.length) {
        modalLiveProjects = res.projects;
        modalProjectsSourceNote = res.source_note || '';
        const validNames = new Set(res.projects.map((p) => p.name));
        modalPickedProjects = modalPickedProjects.filter((n) => validNames.has(n));
        if (!modalPickedProjects.length) modalPickedProjects = [res.projects[0].name];
      }
    } catch {
      // keep accurate major-specific local fallback
    } finally {
      if (modalProjectsKey === key) {
        modalProjectsBusy = false;
        render();
      }
    }
  }

  async function refreshSubfolderProjectsForFolder(folder, forceRefresh = false) {
    if (!folder) return;
    modalProjectsBusy = true;
    render();
    try {
      const mj = folder.major || getDefaultMajorsClient(folder.faculty, folder.university)[0]?.name || '';
      const res = await apiFetch('/api/eport/projects/lookup', {
        method: 'POST',
        body: JSON.stringify({ faculty: folder.faculty, major: mj, university: folder.university, force_refresh: forceRefresh })
      });
      if (Array.isArray(res.projects) && res.projects.length) {
        folder.available_projects = res.projects;
        folder.projects_source_note = res.source_note || '';
        syncCloud();
      }
    } catch {} finally {
      modalProjectsBusy = false;
      render();
    }
  }

  function makeShortProjectName(fullName) {
    const s = String(fullName || '').trim();
    if (/เด็กดี/.test(s)) return 'เด็กดีมีที่เรียน';
    if (/โอลิมปิก|สอวน/.test(s)) return 'โอลิมปิก (สอวน.)';
    if (/ภาษาอังกฤษ|ielts|นานาชาติ/i.test(s)) return 'ภาษาอังกฤษ (IELTS)';
    if (/เวชนิทัศน์|ศิลปะ/.test(s)) return 'ศิลปะเวชนิทัศน์';
    if (/mdx/i.test(s)) return 'วิชาการ (MDX)';
    if (/dtx/i.test(s)) return 'วิชาการ (DTX)';
    if (/md02|ชนบท/i.test(s)) return 'แพทย์ชนบท MD02';
    if (/tbat/i.test(s)) return 'วิชาการ (TBAT)';
    if (/ช้างเผือก|นวัตกรรม/.test(s)) return 'นวัตกรรม & AI';
    const stripped = s.replace(/^โครงการ/, '').trim();
    return stripped.length > 20 ? stripped.slice(0, 19) + '…' : stripped || 'โครงการหลัก';
  }

  function ensureFolderSubfolders(folder) {
    if (!folder) return null;
    if (!folder.major) {
      folder.major = getDefaultMajorsClient(folder.faculty, folder.university)[0]?.name || '';
    }
    if (!Array.isArray(folder.available_projects) || !folder.available_projects.length) {
      folder.available_projects = folder.criteria?.available_projects || getDefaultProjectsClient(folder.faculty, folder.major, folder.university);
    }
    if (!Array.isArray(folder.subfolders) || !folder.subfolders.length) {
      const defProj = folder.project_name || folder.criteria?.project_name || folder.available_projects[0]?.name || 'โครงการ Portfolio รอบ 1';
      const sub = {
        id: 'sub-' + Date.now() + '-' + Math.floor(Math.random() * 999),
        project_name: defProj,
        short_name: makeShortProjectName(defProj),
        criteria: folder.criteria || null,
        docs_checked: folder.docs_checked || {},
        sop_parts: folder.sop_parts || { p1: '', p2: '', p3: '', p4: '' },
        sop_final: folder.sop_final || '',
        items: Array.isArray(folder.items) ? folder.items : [],
        template: folder.template || 'editorial',
        palette: folder.palette || resolveFacultyTheme(folder.faculty).pal
      };
      folder.subfolders = [sub];
      folder.active_subfolder_id = sub.id;
      folder.project_name = sub.project_name;
    }
    let active = folder.subfolders.find((s) => s.id === folder.active_subfolder_id);
    if (!active) {
      active = folder.subfolders[0];
      folder.active_subfolder_id = active.id;
      applySubfolderToFolder(folder, active);
    }
    return active;
  }

  function syncActiveSubfolderFromFolder(folder) {
    if (!folder || !Array.isArray(folder.subfolders) || !folder.subfolders.length) return;
    const active = folder.subfolders.find((s) => s.id === folder.active_subfolder_id) || folder.subfolders[0];
    if (!active) return;
    active.criteria = folder.criteria;
    active.docs_checked = folder.docs_checked || {};
    active.sop_parts = folder.sop_parts || { p1: '', p2: '', p3: '', p4: '' };
    active.sop_final = folder.sop_final || '';
    active.items = Array.isArray(folder.items) ? folder.items : [];
    active.template = folder.template || 'editorial';
    active.palette = folder.palette || resolveFacultyTheme(folder.faculty).pal;
    if (folder.project_name) active.project_name = folder.project_name;
  }

  function applySubfolderToFolder(folder, sub) {
    if (!folder || !sub) return;
    folder.active_subfolder_id = sub.id;
    folder.project_name = sub.project_name;
    folder.criteria = sub.criteria || null;
    folder.docs_checked = sub.docs_checked || {};
    folder.sop_parts = sub.sop_parts || { p1: '', p2: '', p3: '', p4: '' };
    folder.sop_final = sub.sop_final || '';
    folder.items = Array.isArray(sub.items) ? sub.items : [];
    folder.template = sub.template || 'editorial';
    folder.palette = sub.palette || resolveFacultyTheme(folder.faculty).pal;
  }

  function switchSubfolder(folder, subId) {
    if (!folder) return;
    syncActiveSubfolderFromFolder(folder);
    const next = (folder.subfolders || []).find((s) => s.id === subId);
    if (!next) return;
    applySubfolderToFolder(folder, next);
    mitoOut = '';
    activeYearIdx = Math.max(0, ((folder.criteria?.history || []).length || 5) - 1);
    syncCloud();
    render();
    if (!folder.criteria) lookupCriteriaForFolder(folder);
  }

  function calcSubfolderPct(sub) {
    if (!sub) return 0;
    const proxy = {
      criteria: sub.criteria,
      items: sub.items || [],
      sop_final: sub.sop_final || '',
      docs_checked: sub.docs_checked || {}
    };
    return calcFolderMetrics(proxy).pct;
  }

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
    if (!folder) return;
    ensureFolderSubfolders(folder);
    lookingUpCriteria = true;
    render();
    try {
      const res = await apiFetch('/api/eport/criteria/lookup', {
        method: 'POST',
        body: JSON.stringify({ faculty: folder.faculty, major: folder.major || '', university: folder.university, project_name: folder.project_name || '' })
      });
      if (res.criteria) {
        folder.criteria = res.criteria;
        if (Array.isArray(res.projects) && res.projects.length) folder.available_projects = res.projects;
        else if (Array.isArray(res.criteria.available_projects)) folder.available_projects = res.criteria.available_projects;
        folder.updated_at = new Date().toISOString();
        syncActiveSubfolderFromFolder(folder);
        activeYearIdx = Math.max(0, (res.criteria.history || []).length - 1);
        syncCloud();
        const pTag = folder.project_name ? ` · ${makeShortProjectName(folder.project_name)}` : '';
        showToast(`น้อง Mito อัปเดตเกณฑ์ของ “${folder.faculty}${pTag}” เรียบร้อยแล้ว`);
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
      major: 'สาขาวิชาแพทยศาสตร์ (พ.บ.)',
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
    const label = resolveMemberDisplayName();
    userBar.innerHTML = `
      <a class="ep-hdr-link" href="../exam/index.html">คลังข้อสอบ</a>
      <a class="ep-hdr-link" href="../tcas/index.html">คำนวณ TCAS</a>
      <a class="ep-hdr-link" href="../interview/index.html">ซ้อมสัมภาษณ์</a>
      <button type="button" class="ep-hdr-btn" id="epOpenPdpaBtn">${ICO.shield} PDPA</button>
      <span class="ep-user-pill" title="${esc(label)}">${ICO.user} <span>${esc(label)}${isLocalDemoAuth ? ' (Local)' : ''}</span></span>
      <button type="button" class="ep-hdr-btn" id="epLogoutBtn">ออก</button>`;
    userBar.querySelector('#epOpenPdpaBtn')?.addEventListener('click', () => { showPdpaModal = true; render(); });
    userBar.querySelector('#epLogoutBtn')?.addEventListener('click', async () => {
      if (!isLocalDemoAuth && sb()) try { await sb().auth.signOut(); } catch {}
      authUser = null; accessToken = ''; isLocalDemoAuth = false; memberProfileCache = null; view = 'shelf'; activeFolderId = '';
      renderUserBar(); render();
    });
  }

  // ---------------- Faculty & Project-Specific "น้องต้องเก็บอะไรบ้าง?" Guide Engine ----------------
  function getCollectionGuide(folder) {
    const f = String(folder?.faculty || '');
    const mj = String(folder?.major || '');
    const u = String(folder?.university || '');
    const pName = String(folder?.project_name || folder?.criteria?.project_name || '');
    const pKind = String(folder?.criteria?.project_kind || '');
    const isArtMed = /เวชนิทัศน์|สื่อการแพทย์|medical illustration/i.test(`${mj} ${f} ${pName}`);
    const isEnglishTrack = /ภาษาอังกฤษ|ielts|นานาชาติ|english|inter/i.test(pName) && !/mdx/i.test(pName);
    const isDekdee = pKind === 'dekdee' || /เด็กดี|จิตอาสา|คุณธรรม/.test(pName);
    const isOlympiad = pKind === 'olympiad' || /โอลิมปิก|สอวน/.test(pName);
    const isQuota = pKind === 'quota' || /ชนบท|md02|cpird|พื้นที่/.test(pName);
    const isDent = /ทันต|dent/i.test(f);
    const isPharm = /เภสัช|pharm/i.test(f);
    const isEng = /วิศว|คอม|ai|eng/i.test(f);
    const isMed = /แพทย|med/i.test(f) && !isDent && !isArtMed && !/สัตว|เทคนิค|สหเวช/i.test(f);

    if (isArtMed && !isDekdee) {
      return {
        groups: [
          {
            title: '1. แฟ้มผลงานศิลปะ & สื่อการแพทย์ (หัวใจสาขาเวชนิทัศน์)',
            badge: 'น้ำหนักสูงสุด',
            items: [
              { label: 'ภาพวาด Drawing / สีน้ำ / Digital Painting กายวิภาคหรือชีววิทยา (5–10 ชิ้น)', cat: 'project', hours: 30 },
              { label: 'ผลงาน Infographic / สื่อวิดีโอ / 3D / ภาพถ่ายเพื่อการสื่อสารความรู้', cat: 'academic', hours: 20 },
              { label: 'เกียรติบัตรประกวดวาดภาพ ออกแบบสื่อ หรือศิลปหัตถกรรมระดับเขต–ชาติ', cat: 'certificate', hours: 15 }
            ]
          },
          {
            title: '2. กิจกรรมเสริมทักษะสื่อสารวิทยาศาสตร์ & จิตอาสา',
            badge: 'เสริมความโดดเด่น',
            items: [
              { label: `Open House / ค่ายแนะแนวเวชนิทัศน์ ${u.replace(/^มหาวิทยาลัย/, 'ม.')}`, cat: 'camp', hours: 10 },
              { label: 'ทำสื่อประชาสัมพันธ์ / โปสเตอร์ / ถ่ายภาพกิจกรรมโรงเรียนหรือชุมชน', cat: 'leadership', hours: 15 },
              { label: 'จิตอาสาช่วยงานสื่อหรือดูแลผู้ป่วย/ชุมชน', cat: 'volunteer', hours: 12 }
            ]
          }
        ],
        roadmap: {
          m4: [
            { step: 'ขั้นที่ 1 · ฝึกพื้นฐาน Drawing & กายวิภาค', text: 'ฝึกวาดหุ่นนิ่ง แสงเงา โครงสร้างพืช–สัตว์ และเก็บงานต้นฉบับความละเอียดสูงไว้ใน Google Drive' },
            { step: 'ขั้นที่ 2 · ลองเครื่องมือดิจิทัล', text: 'หัดใช้ Procreate / Illustrator / Photoshop / Blender ออกแบบสื่ออธิบายความรู้ชีววิทยาง่ายๆ' },
            { step: 'ขั้นที่ 3 · รักษาเกรดขั้นต่ำ', text: `ประคอง GPAX ให้เกิน ${(folder?.criteria?.min_gpax || 2.75).toFixed(2)} และเก็บผลงานส่งประกวดศิลปหัตถกรรม` }
          ],
          m5: [
            { step: 'ขั้นที่ 1 · ปั้นผลงานชุด Medical Art', text: 'สร้างซีรีส์ภาพวาดหรือ Infographic อธิบายอวัยวะ/โรคที่ซับซ้อนให้คนทั่วไปเข้าใจได้ใน 1 หน้า' },
            { step: 'ขั้นที่ 2 · รับงานสื่อในโรงเรียน', text: 'ช่วยออกแบบโปสเตอร์ ถ่ายภาพ หรือตัดต่อวิดีโอกิจกรรมโรงเรียนเพื่อเป็นหลักฐานประสบการณ์จริง' },
            { step: 'ขั้นที่ 3 · เข้าค่าย/Open House เวชนิทัศน์', text: 'ไปดูงานจริงที่สาขาเวชนิทัศน์ คณะแพทยศาสตร์ เพื่อเข้าใจงานผลิตสื่อการแพทย์และเก็บแรงบันดาลใจ' }
          ],
          m6: [
            { step: 'ขั้นที่ 1 · คัดงานเด็ด 8–10 ชิ้น', text: 'เลือกงานที่โชว์ความหลากหลายครบทั้ง Drawing มือ, Digital Art, การถ่ายภาพ และสื่ออธิบายวิทยาศาสตร์' },
            { step: 'ขั้นที่ 2 · เขียนคำอธิบายแนวคิดงาน', text: 'อธิบายโจทย์ กระบวนการคิด และเทคนิคที่ใช้ในแต่ละชิ้นงานให้กรรมการเห็นทักษะสื่อสารชัดเจน' },
            { step: 'ขั้นที่ 3 · ซ้อมสอบปฏิบัติ & สัมภาษณ์', text: 'ฝึกวาดภาพภายใต้เวลาจำกัด และเตรียมพอร์ตตัวจริง/ไฟล์พร้อมเล่าที่มาของงานชิ้นโปรด' }
          ]
        }
      };
    }

    if (isEnglishTrack) {
      return {
        groups: [
          {
            title: '1. ผลสอบภาษาอังกฤษ & วิชาการสากล (หัวใจโครงการภาษาอังกฤษ)',
            badge: 'น้ำหนักสูงสุด',
            items: [
              { label: 'ผลสอบ IELTS Academic ≥ 7.0 หรือ TOEFL iBT ≥ 95 / CU-TEP', cat: 'academic', hours: 0 },
              { label: 'ผลสอบวิชาการมาตรฐานสากล (BMAT / UCAT / MCAT / SAT / TBAT)', cat: 'academic', hours: 20 },
              { label: 'โครงงานวิจัยหรือบทความวิทยาศาสตร์ภาษาอังกฤษ / นำเสนองานสากล', cat: 'project', hours: 25 }
            ]
          },
          {
            title: '2. ประสบการณ์สังเกตการณ์คลินิก & ความเป็นผู้นำ',
            badge: 'เสริมความโดดเด่น',
            items: [
              { label: 'สังเกตการณ์แพทย์ (Doctor Shadowing) / จิตอาสาโรงพยาบาล', cat: 'volunteer', hours: 20 },
              { label: 'แข่งขันวิชาการภาษาอังกฤษ (MUN / Debate / Science Pitching)', cat: 'leadership', hours: 15 },
              { label: 'ค่ายโอลิมปิก สอวน. หรือค่ายแล็บวิจัยมหาวิทยาลัย', cat: 'olympiad', hours: 30 }
            ]
          }
        ],
        roadmap: {
          m4: [
            { step: 'ขั้นที่ 1 · วางแผนสอบ IELTS/TOEFL', text: 'เริ่มฝึก Reading & Writing เชิงวิชาการ และประคอง GPAX วิทย์–คณิต–อังกฤษ ให้เกิน 3.50' },
            { step: 'ขั้นที่ 2 · เก็บกิจกรรมภาษาอังกฤษ', text: 'ลงแข่งโต้วาที/นำเสนอโครงงานภาษาอังกฤษ หรือเข้าค่ายวิชาการนานาชาติ' },
            { step: 'ขั้นที่ 3 · ปูพื้นฐานชีววิทยาและเคมี', text: 'ฝึกทำโจทย์ชีวะภาษาอังกฤษและข้อสอบ สอวน. เพื่อสร้างความแข็งแกร่งทางวิชาการ' }
          ],
          m5: [
            { step: 'ขั้นที่ 1 · สอบเก็บคะแนน IELTS ให้ทะลุเกณฑ์', text: 'สอบจริงใน ม.5 เพื่อให้มีเวลาแก้ตัวและคะแนนยังมีอายุครบ 2 ปีตอนยื่น TCAS รอบ 1' },
            { step: 'ขั้นที่ 2 · ทำโครงงานวิจัยหรือ Shadowing', text: 'เก็บชั่วโมงสังเกตการณ์แพทย์/จิตอาสา รพ. พร้อมเขียน Reflection เป็นภาษาอังกฤษ' },
            { step: 'ขั้นที่ 3 · เตรียมผลสอบเสริม (UCAT/SAT/TBAT)', text: 'เช็กประกาศรับสมัครล่าสุดว่าโครงการกำหนดยื่นคะแนนวิชาการสากลตัวใดเพิ่มบ้าง' }
          ],
          m6: [
            { step: 'ขั้นที่ 1 · ตรวจอายุผลสอบภาษาอังกฤษ', text: 'ยืนยันใบคะแนน IELTS/TOEFL ตัวจริงยังไม่หมดอายุและตรงตาม Band ขั้นต่ำทุกพาร์ต' },
            { step: 'ขั้นที่ 2 · เขียน Personal Statement / SOP', text: 'สื่อสารแรงบันดาลใจทางการแพทย์และมุมมองระดับสากลอย่างชัดเจน ไม่ท่องจำ' },
            { step: 'ขั้นที่ 3 · ซ้อม English MMI & Interview', text: 'สลับไปโหมด English Interview ใน BioAre Interview Studio เพื่อซ้อมฟัง-พูดจริง!' }
          ]
        }
      };
    }

    if (isDekdee) {
      return {
        groups: [
          {
            title: '1. ผลงานความดี จิตอาสา & ผู้นำ (หัวใจโครงการเด็กดีฯ)',
            badge: 'น้ำหนักสูงสุด',
            items: [
              { label: 'จิตอาสาโรงพยาบาล / ชุมชน / ผู้สูงอายุ (รวม ≥ 30 ชม.)', cat: 'volunteer', hours: 30 },
              { label: 'บทบาทผู้นำ: ประธานชมรม / คณะกรรมการนักเรียน / สภานักเรียน', cat: 'leadership', hours: 20 },
              { label: 'รางวัลเยาวชนดีเด่น / เด็กดีศรีโรงเรียน / คุณธรรมจริยธรรม', cat: 'certificate', hours: 10 }
            ]
          },
          {
            title: '2. เอกสารรับรอง & กิจกรรมเสริมตรงสายคณะ',
            badge: 'ต้องมีในเล่ม',
            items: [
              { label: 'หนังสือรับรองความประพฤติและความดีจาก ผอ.โรงเรียน', cat: 'certificate', hours: 0 },
              { label: `ค่ายวิชาชีพ${f.replace(/^คณะ/, '')} / Open House ${u.replace(/^มหาวิทยาลัย/, 'ม.')}`, cat: 'camp', hours: 12 },
              { label: 'โครงงานหรือกิจกรรมติวเพื่อน / บำเพ็ญประโยชน์ต่อเนื่อง', cat: 'project', hours: 12 }
            ]
          }
        ],
        roadmap: {
          m4: [
            { step: 'ขั้นที่ 1 · เริ่มสะสมจิตอาสาจริง', text: 'เข้าร่วมชมรมจิตอาสา/กาชาด หรือช่วยงานชุมชนต่อเนื่อง ถ่ายภาพตอนลงมือทำทุกครั้ง' },
            { step: 'ขั้นที่ 2 · รักษา GPAX & ความประพฤติ', text: `ประคองเกรดเฉลี่ยให้ถึง ≥ ${(folder?.criteria?.min_gpax || 3.5).toFixed(2)} และไม่มีประวัติผิดระเบียบโรงเรียน` },
            { step: 'ขั้นที่ 3 · เก็บหลักฐานเป็นระบบ', text: 'จดวันที่ จำนวนชั่วโมง และชื่อผู้รับรองกิจกรรมทุกครั้งลงแฟ้มโครงการเด็กดีฯ นี้' }
          ],
          m5: [
            { step: 'ขั้นที่ 1 · รับบทบาทผู้นำจริง', text: 'ลงสมัครกรรมการนักเรียน หัวหน้าชมรม หรือผู้จัดโครงการจิตอาสาเพื่อพิสูจน์ภาวะผู้นำ' },
            { step: 'ขั้นที่ 2 · เก็บชั่วโมงให้ทะลุ 30 ชม.', text: 'เน้นงานจิตอาสาที่เชื่อมโยงกับวิชาชีพที่อยากเรียน เช่น ดูแลผู้ป่วยหรือช่วยชุมชน' },
            { step: 'ขั้นที่ 3 · คว้ารางวัลคุณธรรม', text: 'ส่งประกวดเยาวชนดีเด่น / กิจกรรมพัฒนาผู้เรียนระดับโรงเรียน เขตพื้นที่ หรือจังหวัด' }
          ],
          m6: [
            { step: 'ขั้นที่ 1 · ขอหนังสือรับรองความดี', text: 'ขอหนังสือรับรองความประพฤติจาก ผอ. และครูที่ปรึกษา + ปพ.1 ครบ 5 เทอม' },
            { step: 'ขั้นที่ 2 · เขียน Reflection จากใจจริง', text: 'เล่าใน SOP ว่าจิตอาสาเปลี่ยนมุมมองชีวิตน้องอย่างไร และเชื่อมโยงสู่คณะนี้ยังไง' },
            { step: 'ขั้นที่ 3 · จัดเล่ม A4 10 หน้าคมๆ', text: 'เรียงผลงานจิตอาสาเด่นสุดไว้หน้าแรก พร้อมภาพหลักฐานจริงและซ้อมตอบคำถามทัศนคติ' }
          ]
        }
      };
    }

    if (isOlympiad) {
      return {
        groups: [
          {
            title: '1. เกียรติบัตรโอลิมปิกวิชาการ (หัวใจโครงการ สอวน.)',
            badge: 'น้ำหนักสูงสุด',
            items: [
              { label: 'เกียรติบัตรผ่านค่าย 1–2 สอวน. (ชีววิทยา / เคมี / ฟิสิกส์ / คณิต)', cat: 'olympiad', hours: 60 },
              { label: 'เกียรติบัตรผู้แทนศูนย์ สอวน. / เหรียญโอลิมปิกระดับชาติ (TBO/TChO)', cat: 'olympiad', hours: 40 },
              { label: 'โครงงานวิจัยวิทยาศาสตร์ / การแข่งขันวิชาการระดับภาค–ชาติ', cat: 'project', hours: 25 }
            ]
          },
          {
            title: '2. กิจกรรมเสริมความเข้าใจวิชาชีพ',
            badge: 'เสริมความโดดเด่น',
            items: [
              { label: `ค่ายวิชาชีพ${f.replace(/^คณะ/, '')} / Open House ${u.replace(/^มหาวิทยาลัย/, 'ม.')}`, cat: 'camp', hours: 10 },
              { label: 'บทบาทติวเตอร์ช่วยติวเพื่อน / พี่เลี้ยงรุ่นน้อง สอวน.', cat: 'leadership', hours: 10 },
              { label: 'จิตอาสาหรือกิจกรรมแล็บ/ห้องปฏิบัติการวิทยาศาสตร์', cat: 'volunteer', hours: 8 }
            ]
          }
        ],
        roadmap: {
          m4: [
            { step: 'ขั้นที่ 1 · ลุยสนามสอบ สอวน. รอบแรก', text: 'เก็บเนื้อหา ม.ปลาย ล่วงหน้า + ตะลุยข้อสอบเก่า สอวน. ในคลังข้อสอบ BioAre ให้แม่น' },
            { step: 'ขั้นที่ 2 · เข้าค่าย 1 สอวน.', text: 'ฝึกทำแล็บจริง จดบันทึกสิ่งที่ได้เรียนรู้จากอาจารย์มหาวิทยาลัยในค่าย 1' },
            { step: 'ขั้นที่ 3 · รักษาเกรดขั้นต่ำ', text: `ประคอง GPAX ให้เกิน ${(folder?.criteria?.min_gpax || 3.25).toFixed(2)} โดยเฉพาะวิชาวิทย์–คณิต` }
          ],
          m5: [
            { step: 'ขั้นที่ 1 · ลุ้นค่าย 2 / ผู้แทนศูนย์', text: 'ปีสำคัญที่สุด! สอบให้ติดค่าย 2 หรือผู้แทนศูนย์ สอวน. เพื่อยื่นโควตาโอลิมปิกได้ทันที' },
            { step: 'ขั้นที่ 2 · ปั้นโครงงานวิจัยเสริม', text: 'ทำโครงงานวิทยาศาสตร์ที่มีการทดลองจริง เก็บกราฟและบทคัดย่อใส่พอร์ต' },
            { step: 'ขั้นที่ 3 · เก็บหลักฐานเกียรติบัตร', text: 'สแกนเกียรติบัตร สอวน. ตัวจริงคมชัดเก็บไว้ใน Google Drive พร้อมลิงก์เข้าแฟ้มนี้' }
          ],
          m6: [
            { step: 'ขั้นที่ 1 · เช็กคุณสมบัติศูนย์ สอวน.', text: 'ตรวจประกาศรับสมัครว่ารับเฉพาะค่าย 2 หรือรับค่าย 1 ด้วย พร้อมเตรียมเอกสารตัวจริง' },
            { step: 'ขั้นที่ 2 · เขียน SOP เชิงวิชาการ', text: 'เชื่อมโยงทักษะการแก้ปัญหาจากค่ายโอลิมปิกสู่เป้าหมายการเรียนและวิจัยในคณะ' },
            { step: 'ขั้นที่ 3 · เตรียมตอบคำถามเจาะลึกวิชาการ', text: 'ซ้อมอธิบายแล็บและโครงงานที่เคยทำให้น้อง Mito ช่วยเก็งคำถามสัมภาษณ์' }
          ]
        }
      };
    }

    if (isQuota) {
      return {
        groups: [
          {
            title: '1. หลักฐานโควตาพื้นที่ & จิตอาสาชุมชน',
            badge: 'สำคัญมาก',
            items: [
              { label: 'จิตอาสาโรงพยาบาลชุมชน / รพ.สต. ในจังหวัดภูมิลำเนา', cat: 'volunteer', hours: 20 },
              { label: 'ค่ายแพทย์ชนบท / สังเกตการณ์แพทย์ในท้องถิ่น', cat: 'camp', hours: 15 },
              { label: 'โครงงานแก้ปัญหาสุขภาพหรือสิ่งแวดล้อมในชุมชน', cat: 'project', hours: 15 }
            ]
          },
          {
            title: '2. ผลงานวิชาการวิทย์–คณิต & เอกสารโควตา',
            badge: 'ต้องเตรียมครบ',
            items: [
              { label: 'ผลการเรียนวิทย์–คณิตเด่น (GPAX ≥ 3.50) + ปพ.1', cat: 'academic', hours: 0 },
              { label: 'แข่งขันวิชาการชีววิทยา / เคมี / สอวน. ระดับภาค', cat: 'olympiad', hours: 20 },
              { label: 'เอกสารยืนยันภูมิลำเนาและโรงเรียนในเขตโควตา', cat: 'certificate', hours: 0 }
            ]
          }
        ],
        roadmap: {
          m4: [
            { step: 'ขั้นที่ 1 · ตรวจสิทธิ์เขตพื้นที่', text: 'ตรวจสอบเงื่อนไขทะเบียนบ้านและโรงเรียนในจังหวัดที่รับโควตาให้ชัดเจนตั้งแต่ ม.4' },
            { step: 'ขั้นที่ 2 · ปูเกรดวิทย์–คณิตให้แน่น', text: 'เน้นชีววิทยา เคมี ฟิสิกส์ คณิต อังกฤษ ให้เกรดเฉลี่ยสะสมเกิน 3.50' },
            { step: 'ขั้นที่ 3 · เริ่มจิตอาสาใกล้บ้าน', text: 'ช่วยงานสาธารณสุขชุมชน หรืออาสาโรงพยาบาลใกล้บ้านพร้อมถ่ายภาพเก็บไว้' }
          ],
          m5: [
            { step: 'ขั้นที่ 1 · เข้าค่ายแพทย์/วิชาชีพ', text: 'สมัครค่ายอยากเป็นหมอในมหาวิทยาลัยเป้าหมายเพื่อเข้าใจระบบการเรียนแพทย์ชนบท' },
            { step: 'ขั้นที่ 2 · ทำโครงงานเพื่อชุมชน', text: 'เลือกหัวข้อโครงงานที่ตอบโจทย์ปัญหาจริงในพื้นที่ เช่น โรคท้องถิ่น หรือสุขภาพผู้สูงอายุ' },
            { step: 'ขั้นที่ 3 · สะสมผลงานวิชาการ', text: 'ลงแข่ง สอวน. หรือตอบปัญหาวิทยาศาสตร์ระดับภาคเพื่อเพิ่มน้ำหนักวิชาการ' }
          ],
          m6: [
            { step: 'ขั้นที่ 1 · รวบรวมเอกสารโควตา', text: 'เตรียม ปพ.1 5 เทอม, สำเนาทะเบียนบ้านตามกำหนดเวลา และใบรับรองแพทย์' },
            { step: 'ขั้นที่ 2 · เขียน SOP ใจรักชุมชน', text: 'สื่อสารความมุ่งมั่นที่จะกลับมาพัฒนาสาธารณสุขในท้องถิ่นอย่างจริงใจและเป็นรูปธรรม' },
            { step: 'ขั้นที่ 3 · จัดเล่ม A4 & ซ้อม MMI', text: 'คัดผลงานเด่น 4–6 ชิ้น จัดเล่มไม่เกิน 10 หน้า และซ้อมสถานการณ์จริยธรรมแพทย์' }
          ]
        }
      };
    }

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

  // ---------------- View 0.5: Gorgeous BioAre PDPA Consent Gate ----------------
  function renderPdpaConsentScreen() {
    return `
      <section class="ep-pdpa-card">
        <div class="ep-pdpa-hero">
          <div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              <span class="ep-pill is-ok">${ICO.shield} พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล (PDPA พ.ศ. 2562)</span>
              <span class="ep-pill is-accent">เวอร์ชัน ${PDPA_VERSION}</span>
            </div>
            <h1>ข้อมูลพอร์ตของน้อง ปลอดภัยและเป็นส่วนตัว 100%</h1>
            <p>ก่อนเริ่มสร้างแฟ้มสะสมผลงานใน <b>BioAre ePort Prepare (BETA)</b> น้อง Mito ขอแจ้งรายละเอียดการดูแลข้อมูลส่วนบุคคลอย่างโปร่งใสครับ</p>
          </div>
          <div class="ep-pdpa-mito">
            <img src="../website/assets/welcome.webp" alt="น้อง Mito PDPA" />
          </div>
        </div>

        <div class="ep-pdpa-body">
          <div class="ep-pdpa-list">
            <div class="ep-pdpa-item">
              <span class="ep-pdpa-ico" style="--pi-bg:#f2edff;--pi-col:#6c4be0">${ICO.folder}</span>
              <div><strong>1. ข้อมูลที่เราจัดเก็บ</strong>ชื่อ–นามสกุล, โรงเรียน, เกรด GPAX, ผลสอบ, รายการผลงาน, เนื้อหา SOP และ <b>เฉพาะลิงก์ URL Google Drive</b> (ไม่เก็บไฟล์ภาพต้นฉบับไว้บนเซิร์ฟเวอร์)</div>
            </div>
            <div class="ep-pdpa-item">
              <span class="ep-pdpa-ico" style="--pi-bg:#eafbf3;--pi-col:#0d8a5a">${ICO.shield}</span>
              <div><strong>2. ใช้เพื่อเตรียมพอร์ตเท่านั้น</strong>ใช้จัดทำ Portfolio ยื่น TCAS รอบ 1 และให้ติวเตอร์ BioAre ตรวจเมื่อน้องกดส่งเท่านั้น — <b>ไม่เปิดเผยหรือขายข้อมูลแก่บุคคลภายนอกเด็ดขาด</b></div>
            </div>
            <div class="ep-pdpa-item">
              <span class="ep-pdpa-ico" style="--pi-bg:#e6f6fc;--pi-col:#0e7490">${ICO.sparkle}</span>
              <div><strong>3. การช่วยเกลาคำด้วยน้อง Mito AI</strong>ส่งเฉพาะข้อความผลงาน เกรด และคณะ/โครงการเป้าหมายเพื่อช่วยเกลาคำ โดย<b>ไม่ส่งเบอร์โทร อีเมล หรือเลขบัตรประชาชน</b></div>
            </div>
            <div class="ep-pdpa-item">
              <span class="ep-pdpa-ico" style="--pi-bg:#fff8e6;--pi-col:#b45309">${ICO.download}</span>
              <div><strong>4. สิทธิ์เต็มของเจ้าของข้อมูล</strong>เข้าถึง แก้ไข ดาวน์โหลดสำเนา (JSON), ถอนความยินยอม หรือ <b>ลบข้อมูลแฟ้มทั้งหมดถาวร</b> ได้ด้วยตนเองทุกเมื่อผ่านปุ่ม PDPA ด้านบน</div>
            </div>
          </div>

          <div class="ep-pdpa-note">
            <span style="color:var(--ep-accent);margin-top:1px">${ICO.shield}</span>
            <span><b>หมายเหตุสำหรับผู้เยาว์ (อายุต่ำกว่า 20 ปี):</b> แนะนำให้แจ้งผู้ปกครองรับทราบถึงการใช้งานระบบเพื่อเตรียมเอกสารสมัครเรียนต่อระดับอุดมศึกษา (TCAS)</span>
          </div>

          <label class="ep-pdpa-check">
            <input type="checkbox" id="epPdpaChk" />
            <span>ข้าพเจ้าได้อ่าน เข้าใจ และยินยอมให้ BioAre Academy จัดเก็บและประมวลผลข้อมูลเพื่อการจัดทำแฟ้มสะสมผลงาน ePort Prepare ตามนโยบายคุ้มครองข้อมูลส่วนบุคคล (PDPA) ข้างต้น</span>
          </label>

          <div class="ep-pdpa-actions">
            <a class="ep-btn" href="../index.html">ไม่ยินยอม (กลับหน้าหลัก)</a>
            <button type="button" class="ep-btn is-primary" id="epAcceptPdpaBtn" disabled>${ICO.check} ยินยอมและเปิดสตูดิโอ ePort →</button>
          </div>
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
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
            <strong style="font-family:var(--ep-fh);font-size:17.5px;display:flex;align-items:center;gap:7px;color:var(--ep-ink)">${ICO.shield} ศูนย์ความเป็นส่วนตัว &amp; สิทธิ์ตาม PDPA</strong>
            <button type="button" class="ep-btn is-sm" id="epClosePdpaModal">ปิด</button>
          </div>
          <div class="ep-toast" style="font-size:13px;display:flex;align-items:center;gap:8px">
            ${ICO.check} <span>ยืนยันนโยบาย PDPA (${esc(workspace.pdpa?.version || PDPA_VERSION)}) แล้วเมื่อ <b>${esc(accDate)}</b> · รูปภาพทั้งหมดอยู่ภายใต้สิทธิ์ Google Drive ของคุณเอง</span>
          </div>
          <div class="ep-pdpa-list">
            <div class="ep-pdpa-item">
              <span class="ep-pdpa-ico" style="--pi-bg:#f2edff;--pi-col:#6c4be0">${ICO.folder}</span>
              <div><strong>ข้อมูลที่จัดเก็บในบัญชีนี้</strong>โปรไฟล์การศึกษา, แฟ้มคณะ (${(workspace.folders || []).length} แฟ้ม), โครงการย่อย, รายการผลงาน และลิงก์ URL Google Drive</div>
            </div>
            <div class="ep-pdpa-item">
              <span class="ep-pdpa-ico" style="--pi-bg:#eafbf3;--pi-col:#0d8a5a">${ICO.shield}</span>
              <div><strong>การคุ้มครองสิทธิ์ PDPA</strong>ไม่มีการเผยแพร่หรือขายข้อมูลต่อบุคคลที่สาม สามารถส่งออกสำเนาหรือลบข้อมูลถาวรได้ทันที</div>
            </div>
          </div>
          <div class="ep-pdpa-actions" style="padding-top:12px;border-top:1px solid var(--ep-line)">
            <button type="button" class="ep-btn is-sm" id="epExportPdpaJson">${ICO.download} ดาวน์โหลดข้อมูลของฉัน (JSON)</button>
            <button type="button" class="ep-btn is-sm is-danger" id="epRevokeDeletePdpa">${ICO.trash} ถอนความยินยอม &amp; ลบข้อมูลถาวร</button>
          </div>
        </div>
      </div>`;
  }

  function loadDreamGoalFromProfile() {
    if (!authUser) return null;
    const meta = authUser.user_metadata?.bioare_dream_goal;
    let loc = null;
    try {
      loc = JSON.parse(localStorage.getItem(DREAM_GOAL_LOCAL_PREFIX + authUser.id) || 'null');
    } catch {}
    if (meta && (meta.faculty || meta.university)) {
      const mTs = Date.parse(meta.updated_at || '') || 0;
      const lTs = Date.parse(loc?.updated_at || '') || 0;
      dreamGoal = loc && lTs > mTs ? loc : meta;
    } else if (loc && (loc.faculty || loc.university)) {
      dreamGoal = loc;
    } else if (authUser.user_metadata?.dream_faculty || authUser.user_metadata?.dream_university) {
      dreamGoal = {
        faculty: authUser.user_metadata.dream_faculty || '',
        university: authUser.user_metadata.dream_university || '',
        major: ''
      };
    }
    return dreamGoal;
  }

  async function syncDreamGoalToProfile({ university, faculty, major }) {
    if (!authUser) return;
    const uMeta = resolveUniversityMeta(university);
    const label = [faculty, uMeta?.short || university].filter(Boolean).join(' · ');
    const clean = {
      university: String(university || '').trim(),
      university_short: uMeta?.short || '',
      faculty: String(faculty || '').trim(),
      major: String(major || '').trim(),
      label,
      updated_at: new Date().toISOString(),
      source: 'eport'
    };
    dreamGoal = clean;
    try { localStorage.setItem(DREAM_GOAL_LOCAL_PREFIX + authUser.id, JSON.stringify(clean)); } catch {}
    if (isLocalDemoAuth) return;
    const client = sb();
    if (!client) return;
    try {
      await Promise.all([
        client.auth?.updateUser?.({
          data: {
            bioare_dream_goal: clean,
            dream_faculty: clean.faculty,
            dream_university: clean.university
          }
        }).catch(() => {}),
        client.rpc?.('bioare_plan16', { p_goal: clean.label || null, p_exams: null }).then(() => {}, () => {})
      ]);
    } catch {}
  }

  function renderGoalCheckinCard(folders) {
    if (!dreamGoal || (!dreamGoal.faculty && !dreamGoal.university) || goalSyncDismissed) return '';
    const uName = dreamGoal.university || '';
    const uMeta = uName ? resolveUniversityMeta(uName) : null;
    const fName = dreamGoal.faculty || '';
    const matched = (folders || []).find((f) => {
      const fOk = !fName || String(f.faculty || '').toLowerCase().includes(fName.replace(/^คณะ/, '').toLowerCase());
      const uOk = !uName || (uMeta && resolveUniversityMeta(f.university)?.abbr === uMeta.abbr);
      return fOk && uOk;
    });
    const labelTxt = [fName, uName].filter(Boolean).join(' · ');
    return `
      <section class="ep-goal-sync">
        <div class="ep-goal-sync-l">
          ${uName ? renderUniLogo(uName, 'is-lg') : '<span class="ep-uni-emblem is-lg"><span class="ep-uni-mono">🎯</span></span>'}
          <div style="min-width:0;flex:1">
            <span class="ep-goal-sync-kicker">🔗 เชื่อมจากเป้าหมายหน้าโปรไฟล์สมาชิก</span>
            <strong>น้องยังอยากเข้า “${esc(labelTxt)}” อยู่ไหมครับ?</strong>
            <small>${matched ? 'มีแฟ้มสำหรับเป้าหมายนี้อยู่แล้ว กดเปิดลุยต่อได้เลย หรือหากเปลี่ยนคณะ/มหาลัย ระบบจะซิงก์กลับไปหน้าสมาชิกให้อัตโนมัติ' : 'ถ้ายังอยากเข้าคณะนี้ กดสร้างแฟ้มได้ทันที หรือถ้าเปลี่ยนใจ กดเปลี่ยนเป้าหมายแล้วหน้าโปรไฟล์สมาชิกจะอัปเดตตามทันทีครับ'}</small>
          </div>
        </div>
        <div class="ep-goal-sync-acts">
          ${matched
            ? `<button type="button" class="ep-btn is-primary is-sm" data-open-folder="${esc(matched.id)}">📂 เปิดแฟ้มนี้เลย →</button>`
            : `<button type="button" class="ep-btn is-primary is-sm" id="epGoalConfirmCreateBtn">${ICO.sparkle} ใช่เลย! สร้างแฟ้มคณะนี้</button>`}
          <button type="button" class="ep-btn is-sm" id="epGoalChangeBtn">🔄 เปลี่ยนคณะ / มหาลัย</button>
        </div>
      </section>`;
  }

  // ---------------- View 1: BioAre Pastel Cloud Banner + Hardcover Folio Shelf ----------------
  function renderShelf() {
    const folders = workspace.folders || [];
    const totalSubfolders = folders.reduce((s, f) => s + (Array.isArray(f.subfolders) && f.subfolders.length ? f.subfolders.length : 1), 0);
    const totalItems = folders.reduce((s, f) => {
      if (Array.isArray(f.subfolders) && f.subfolders.length) {
        return s + f.subfolders.reduce((ss, sub) => ss + (sub.items || []).length, 0);
      }
      return s + (f.items || []).length;
    }, 0);

    const cardsHtml = folders
      .map((f) => {
        ensureFolderSubfolders(f);
        const m = calcFolderMetrics(f);
        const th = resolveFacultyTheme(f.faculty);
        const subs = f.subfolders || [];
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
              <small>${esc(f.faculty)}${f.major ? ` · ${esc(f.major)}` : ''} · ${esc(f.university)}</small>
            </div>
          </div>
          <div class="ep-folio-body">
            ${
              subs.length
                ? `<div class="ep-folio-subs">
                    ${subs.map((sb) => `<span class="ep-folio-sub-pill">${esc(sb.short_name || makeShortProjectName(sb.project_name))}</span>`).join('')}
                  </div>`
                : ''
            }
            <div class="ep-folio-stats">
              <div class="ep-folio-nums">
                <span><b>${subs.length}</b> โครงการ</span>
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
      <section class="ep-shelf-banner">
        <div class="ep-shelf-banner-copy">
          <span class="ep-eyebrow">${ICO.folder} MY PORTFOLIO STUDIO · BETA</span>
          <h1>แฟ้มสะสมผลงาน<span>ของฉัน (${folders.length})</span></h1>
          <p>สตูดิโอเตรียมแฟ้มพอร์ต TCAS รอบ 1 แบบมีพี่เลี้ยงส่วนตัว — เลือกคณะและมหาลัยแล้วแยก <b>โฟลเดอร์ย่อยตามโครงการ</b> (เช่น เด็กดีมีที่เรียน / โอลิมปิก สอวน.) ให้น้อง Mito ช่วยวางแผนเกณฑ์เฉพาะโครงการได้เลย!</p>
          <div class="ep-shelf-chips">
            <span class="ep-shelf-chip">${ICO.folder} แยกแฟ้มตามคณะ &amp; โครงการ</span>
            <span class="ep-shelf-chip">${ICO.sparkle} ดึงเกณฑ์ย้อนหลัง 5 ปี</span>
            <span class="ep-shelf-chip">${ICO.book} จัดเล่ม A4 10 หน้า ครบจบ</span>
          </div>
          <div class="ep-shelf-actions">
            <button type="button" class="ep-btn is-primary" id="epNewFolderBtn">${ICO.plus} สร้างแฟ้มคณะใหม่ →</button>
            ${folders.length === 0 ? '<button type="button" class="ep-btn" id="epLoadSampleFolder">ลองสร้างแฟ้มตัวอย่าง</button>' : ''}
          </div>
        </div>
        <div class="ep-shelf-visual">
          <div class="ep-mito-bubble">น้อง Mito พร้อมช่วยเตรียมพอร์ตแล้วครับ! 💜</div>
          <div class="ep-shelf-mito-wrap">
            <img src="../website/assets/welcome.webp" alt="น้อง Mito BioAre ePort" />
          </div>
          ${
            folders.length > 0
              ? `<div class="ep-shelf-mini-stats">
                  <span class="ep-shelf-mini-stat">${folders.length} แฟ้มคณะ</span>
                  <span class="ep-shelf-mini-stat">${totalSubfolders} โครงการย่อย</span>
                  <span class="ep-shelf-mini-stat">${totalItems} ผลงาน</span>
                </div>`
              : `<div class="ep-shelf-mini-stats">
                  <span class="ep-shelf-mini-stat">TCAS รอบ 1 · Portfolio</span>
                  <span class="ep-shelf-mini-stat">PDPA ปลอดภัย</span>
                </div>`
          }
        </div>
      </section>

      ${renderGoalCheckinCard(folders)}

      <section class="ep-folio-grid">
        ${cardsHtml}
        <button type="button" class="ep-folio-new" id="epAddFolderTile">
          <span class="ep-folio-new-plus">${ICO.plus}</span>
          <strong style="font-size:15.5px">สร้างแฟ้มคณะใหม่</strong>
          <small style="color:var(--ep-muted);font-weight:500;max-width:220px">เลือกคณะ + มหาลัย + โครงการรอบ 1 ให้น้อง Mito ดึงเกณฑ์รับสมัครช่วยวางแผนทันที</small>
        </button>
      </section>
    `;
  }

  // ---------------- View 2: Inside Folder Studio Workspace ----------------
  function renderFolderView() {
    const folder = getActiveFolder();
    if (!folder) { view = 'shelf'; return renderShelf(); }
    const activeSub = ensureFolderSubfolders(folder);
    const subs = folder.subfolders || [];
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
              <small>${esc(folder.faculty)}${folder.major ? ` · ${esc(folder.major)}` : ''} · ${esc(folder.university)}${activeSub?.project_name ? ` · ${esc(activeSub.project_name)}` : ''}</small>
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <a class="ep-btn is-primary is-sm" href="../interview/index.html?folder=${encodeURIComponent(folder.id)}&amp;major=${encodeURIComponent(folder.major || '')}&amp;autostart=1">🎙️ ซ้อมสัมภาษณ์จากแฟ้มนี้</a>
            <button type="button" class="ep-btn is-sm" id="epEditCurrentFolder">${ICO.edit} แก้คณะ / สาขา</button>
            <button type="button" class="ep-btn is-soft is-sm" id="epRefreshFolderCriteria" ${lookingUpCriteria ? 'disabled' : ''}>
              ${ICO.sparkle} ${lookingUpCriteria ? 'กำลังค้นหาเกณฑ์…' : 'อัปเดตเกณฑ์จาก Mito'}
            </button>
          </div>
        </div>

        <div class="ep-subbar">
          <div class="ep-subbar-list">
            <span class="ep-subbar-lbl">${ICO.folder} โฟลเดอร์โครงการย่อย (${subs.length}):</span>
            ${subs
              .map((s) => {
                const isOn = s.id === folder.active_subfolder_id;
                const spct = isOn ? m.pct : calcSubfolderPct(s);
                return `
                <button type="button" class="ep-sub-tab ${isOn ? 'is-active' : ''}" data-switch-sub="${esc(s.id)}" title="${esc(s.project_name)}">
                  <span>${esc(s.short_name || makeShortProjectName(s.project_name))}</span>
                  <span class="ep-sub-tab-pct">${spct}%</span>
                  ${subs.length > 1 ? `<span class="ep-sub-del" data-del-sub="${esc(s.id)}" title="ลบโครงการย่อยนี้">×</span>` : ''}
                </button>`;
              })
              .join('')}
          </div>
          <button type="button" class="ep-btn is-soft is-sm" id="epAddSubfolderBtn">${ICO.plus} เพิ่มโครงการย่อยของสาขานี้</button>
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
                <h2>เกณฑ์รับสมัคร · ${esc(folder.project_name || folder.faculty)}</h2>
                <p>${esc(folder.faculty)} · ${esc(folder.university)} · วิเคราะห์โดยน้อง Mito AI</p>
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
                  <h2>พี่เลี้ยงช่วยวางแผน: น้องต้องเก็บอะไรบ้าง? (${esc(makeShortProjectName(folder.project_name || folder.faculty))})</h2>
                  <p>เกณฑ์และผลงานที่กรรมการมองหามากที่สุดสำหรับ <b>${esc(folder.project_name || folder.faculty)}</b> — กด “+ เก็บ” เพื่อเริ่มบันทึกได้ทันที</p>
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
          if (!stu || typeof stu !== 'object') return false;
          let hit = false;
          if (stu.full_name || stu.display_name || stu.name) { p.full_name_th = String(stu.full_name || stu.display_name || stu.name); pulled = true; hit = true; }
          if (stu.nickname) { p.nickname = String(stu.nickname); pulled = true; hit = true; }
          if (stu.school) { p.school = String(stu.school); pulled = true; hit = true; }
          if (stu.phone) { p.phone = String(stu.phone); pulled = true; hit = true; }
          if (stu.email) { p.email = String(stu.email); pulled = true; hit = true; }
          if (stu.grade_level || stu.grade) { p.grade_level = String(stu.grade_level || stu.grade); pulled = true; hit = true; }
          return hit;
        };
        let linkedStu = false;
        try {
          const { data } = await client.rpc('bioare_student_sync30');
          const stu = data?.student || (data?.id ? data : null);
          if (stu) { linkedStu = true; applyStudent(stu); }
        } catch {}
        if (linkedStu) {
          try {
            const { data } = await client.rpc('student_v11_bootstrap');
            applyStudent(data?.student || data?.profile);
          } catch {}
        }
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
    const isEdit = Boolean(editingFolderMeta);
    const fac = isEdit ? editingFolderMeta.faculty : modalDraftFaculty;
    const uni = isEdit ? editingFolderMeta.university : modalDraftUni;
    const majorsList = getDefaultMajorsClient(fac, uni);
    const maj = isEdit ? (editingFolderMeta.major || majorsList[0]?.name || '') : modalDraftMajor;
    const nm = isEdit ? editingFolderMeta.name : modalDraftName;
    const projSuggestions = modalLiveProjects.length ? modalLiveProjects : getDefaultProjectsClient(fac, maj, uni);
    return `
      <div class="ep-modal-bg no-print" id="epModalBg">
        <div class="ep-modal" role="dialog" aria-modal="true">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <strong style="font-family:var(--ep-fh);font-size:18px">${isEdit ? 'แก้ไขข้อมูลแฟ้มคณะ / สาขา' : 'สร้างแฟ้มสะสมผลงานใหม่'}</strong>
            <button type="button" class="ep-btn is-sm" id="epCloseModal">ปิด</button>
          </div>
          <p style="margin:0;font-size:13.2px;color:var(--ep-muted)">ระบุ <b>คณะ + มหาวิทยาลัย + สาขาวิชา</b> เพื่อให้น้อง Mito ดึงรายชื่อโครงการรอบ 1 ที่เปิดรับจริงเฉพาะสาขานั้น (ไม่ปนกันระหว่างสาขาในคณะเดียวกัน!)</p>
          <div class="ep-field">
            <label>1. เลือกคณะยอดนิยม (หรือพิมพ์ชื่อคณะเองด้านล่าง)</label>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              ${FACULTY_PRESETS.map((qf) => `<button type="button" class="ep-tone-pill ${fac === qf.name ? 'is-on' : ''}" data-pick-qfac="${esc(qf.name)}">${esc(qf.name)}</button>`).join('')}
            </div>
          </div>
          <div class="ep-field">
            <label>2. เลือกมหาวิทยาลัยเป้าหมาย (พร้อมตราประจำสถาบัน)</label>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              ${UNI_DIRECTORY.slice(0, 10).map((u) => `<button type="button" class="ep-tone-pill ep-uni-chip ${uni === u.name ? 'is-on' : ''}" data-pick-quni="${esc(u.name)}">${renderUniLogo(u.name, 'is-sm')} ${esc(u.short)}</button>`).join('')}
            </div>
          </div>
          <div class="ep-field">
            <label>3. เลือกสาขาวิชา / หลักสูตรในคณะนี้ <span style="font-weight:500;color:var(--ep-muted)">(แต่ละสาขาเปิดรับโครงการต่างกัน!)</span></label>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              ${majorsList.map((mj) => `<button type="button" class="ep-tone-pill ${maj === mj.name ? 'is-on' : ''}" data-pick-qmaj="${esc(mj.name)}">${esc(mj.name)}</button>`).join('')}
            </div>
          </div>
          <div class="ep-grid2">
            <div class="ep-field"><label>คณะ *</label><input class="ep-input" id="epFldFaculty" value="${esc(fac)}" placeholder="เช่น คณะแพทยศาสตร์" /></div>
            <div class="ep-field"><label>สาขาวิชา / หลักสูตร *</label><input class="ep-input" id="epFldMajor" value="${esc(maj)}" placeholder="เช่น สาขาวิชาแพทยศาสตร์ (พ.บ.) หรือ สาขาวิชาเวชนิทัศน์" /></div>
          </div>
          <div class="ep-grid2">
            <div class="ep-field"><label>มหาวิทยาลัยเป้าหมาย *</label><input class="ep-input" id="epFldUni" list="epUniList" value="${esc(uni)}" placeholder="เช่น มหาวิทยาลัยขอนแก่น" /><datalist id="epUniList">${QUICK_UNIS.map((u) => `<option value="${esc(u)}"></option>`).join('')}</datalist></div>
            <div class="ep-field"><label>ตั้งชื่อแฟ้มสะสมผลงาน *</label><input class="ep-input" id="epFldName" value="${esc(nm)}" placeholder="เช่น แฟ้มเวชนิทัศน์ · ม.ขอนแก่น" /></div>
          </div>
          ${
            !isEdit
              ? `<div class="ep-field">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                    <label>4. โครงการรอบ 1 ที่เปิดรับจริงสำหรับ “${esc(maj || fac)}” <span style="font-weight:500;color:var(--ep-muted)">(เลือกได้ 1 หรือหลายโครงการเพื่อแยกโฟลเดอร์ย่อย)</span></label>
                    <button type="button" class="ep-btn is-soft is-sm" id="epSyncLiveProjectsBtn" ${modalProjectsBusy ? 'disabled' : ''}>${ICO.refresh} ${modalProjectsBusy ? 'กำลังค้นหาประกาศล่าสุด…' : 'ดึงโครงการล่าสุด'}</button>
                  </div>
                  ${modalProjectsSourceNote ? `<small style="color:var(--ep-ok);font-weight:600">✓ ${esc(modalProjectsSourceNote)}</small>` : ''}
                  <div class="ep-proj-grid">
                    ${projSuggestions
                      .map((pr) => {
                        const on = modalPickedProjects.includes(pr.name);
                        return `
                        <button type="button" class="ep-proj-card ${on ? 'is-on' : ''}" data-toggle-mproj="${esc(pr.name)}">
                          <div class="ep-proj-card-top">
                            <span class="ep-pill ${on ? 'is-accent' : ''}">${esc(pr.tag)}</span>
                            <span style="font-size:12px;font-weight:800;color:${on ? 'var(--ep-accent)' : 'var(--ep-muted)'}">${on ? '✓ เลือกแล้ว' : '+ เลือก'}</span>
                          </div>
                          <strong>${esc(pr.name)}</strong>
                          <small>${esc(pr.desc)}</small>
                        </button>`;
                      })
                      .join('')}
                  </div>
                </div>`
              : ''
          }
          <label class="ep-sync-goal-chk">
            <input type="checkbox" id="epSyncGoalChk" checked />
            <span>🔗 อัปเดตเป็น “คณะ &amp; มหาลัยเป้าหมาย” บนหน้าโปรไฟล์สมาชิกด้วย (โลโก้มหาลัยจะเปลี่ยนตามอัตโนมัติ)</span>
          </label>
          <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:4px;flex-wrap:wrap">
            <button type="button" class="ep-btn" id="epCancelModal">ยกเลิก</button>
            <button type="button" class="ep-btn is-accent" id="epSubmitFolderBtn">${ICO.sparkle} ${isEdit ? 'บันทึก & อัปเดตเกณฑ์จาก Mito' : `สร้างแฟ้ม${modalPickedProjects.length > 1 ? ` (${modalPickedProjects.length} โครงการย่อย)` : ''} & ค้นหาเกณฑ์`}</button>
          </div>
        </div>
      </div>`;
  }

  function renderSubfolderModal(folder) {
    if (!showSubfolderModal || !folder) return '';
    const existingNames = new Set((folder.subfolders || []).map((s) => s.project_name));
    const mj = folder.major || getDefaultMajorsClient(folder.faculty, folder.university)[0]?.name || '';
    const list = (Array.isArray(folder.available_projects) && folder.available_projects.length)
      ? folder.available_projects
      : getDefaultProjectsClient(folder.faculty, mj, folder.university);
    return `
      <div class="ep-modal-bg no-print" id="epSubModalBg">
        <div class="ep-modal" role="dialog" aria-modal="true" aria-label="เพิ่มโฟลเดอร์โครงการย่อย">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
            <strong style="font-family:var(--ep-fh);font-size:17.5px">เพิ่มโครงการย่อย · ${esc(mj || folder.faculty)}</strong>
            <button type="button" class="ep-btn is-sm" id="epCloseSubModal">ปิด</button>
          </div>
          ${renderMitoStrip('โครงการรอบ 1 เฉพาะสาขา ' + (mj || folder.faculty), folder.projects_source_note || 'น้อง Mito คัดกรองเฉพาะโครงการที่เปิดรับสำหรับสาขานี้ (ไม่ปนกับสาขาอื่นในคณะเดียวกัน) แยกโฟลเดอร์ย่อยเพื่อให้ Mito ช่วยวางแผนเกณฑ์แยกกันได้ครับ', `<button type="button" class="ep-btn is-soft is-sm" id="epRefreshSubProjectsBtn" ${modalProjectsBusy ? 'disabled' : ''}>${ICO.refresh} ${modalProjectsBusy ? 'กำลังเช็ก…' : 'ดึงโครงการล่าสุด'}</button>`)}
          <div class="ep-proj-grid">
            ${list
              .map((pr) => {
                const hasIt = existingNames.has(pr.name);
                return `
                <button type="button" class="ep-proj-card ${hasIt ? 'is-on' : ''}" data-add-sub-proj="${esc(pr.name)}" ${hasIt ? 'disabled' : ''}>
                  <div class="ep-proj-card-top">
                    <span class="ep-pill is-accent">${esc(pr.tag)}</span>
                    <span style="font-size:12px;font-weight:800;color:${hasIt ? 'var(--ep-ok)' : 'var(--ep-accent)'}">${hasIt ? '✓ มีในแฟ้มแล้ว' : '+ สร้างโฟลเดอร์ย่อย'}</span>
                  </div>
                  <strong>${esc(pr.name)}</strong>
                  <small>${esc(pr.desc)}</small>
                </button>`;
              })
              .join('')}
          </div>
          <div class="ep-field" style="border-top:1px solid var(--ep-line);padding-top:12px">
            <label>หรือพิมพ์ชื่อโครงการเฉพาะอื่นๆ เอง</label>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <input class="ep-input" id="epCustomSubProj" style="flex:1;min-width:180px" placeholder="เช่น โครงการช้างเผือก / โครงการรับตรงโรงเรียนสาธิต" />
              <button type="button" class="ep-btn is-primary is-sm" id="epAddCustomSubBtn">${ICO.plus} สร้างโฟลเดอร์ย่อย</button>
            </div>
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

    const prevModal = app.querySelector('.ep-modal');
    const prevModalScroll = prevModal ? prevModal.scrollTop : 0;
    app.innerHTML = `
      ${toastMsg ? `<div class="ep-toast is-${toastTone} no-print">${esc(toastMsg)}</div>` : ''}
      ${view === 'shelf' ? renderShelf() : renderFolderView()}
      ${renderFolderModal()}
      ${renderSubfolderModal(getActiveFolder())}
      ${renderItemModal()}
      ${renderPdpaModal()}
    `;
    const nextModal = app.querySelector('.ep-modal');
    if (nextModal && prevModalScroll > 0) nextModal.scrollTop = prevModalScroll;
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
          faculty_name: folder.project_name ? `${folder.faculty} (${folder.project_name})` : folder.faculty, university: folder.university,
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
    const openCreate = (preset = null) => {
      editingFolderMeta = null;
      const srcFac = preset?.faculty || dreamGoal?.faculty || 'คณะแพทยศาสตร์';
      const srcUni = preset?.university || dreamGoal?.university || 'มหาวิทยาลัยขอนแก่น';
      modalDraftFaculty = srcFac;
      modalDraftUni = srcUni;
      const defMaj = getDefaultMajorsClient(modalDraftFaculty, modalDraftUni);
      modalDraftMajor = preset?.major || dreamGoal?.major || defMaj[0]?.name || '';
      modalDraftName = preset?.faculty ? `แฟ้ม${srcFac.replace(/^คณะ/, '')} · ${resolveUniversityMeta(srcUni).short}` : '';
      const defP = getDefaultProjectsClient(modalDraftFaculty, modalDraftMajor, modalDraftUni);
      modalLiveProjects = defP;
      modalPickedProjects = defP[0] ? [defP[0].name] : [];
      showFolderModal = true;
      fetchLiveProjectsForModal(modalDraftFaculty, modalDraftMajor, modalDraftUni, false);
    };
    app.querySelector('#epNewFolderBtn')?.addEventListener('click', () => openCreate());
    app.querySelector('#epAddFolderTile')?.addEventListener('click', () => openCreate());
    app.querySelector('#epGoalConfirmCreateBtn')?.addEventListener('click', () => openCreate(dreamGoal));
    app.querySelector('#epGoalChangeBtn')?.addEventListener('click', () => openCreate({ faculty: '', university: '' }));
    app.querySelector('#epLoadSampleFolder')?.addEventListener('click', createSampleFolder);
    app.querySelectorAll('[data-open-folder]').forEach((b) => {
      b.onclick = () => {
        activeFolderId = b.dataset.openFolder; view = 'folder'; folderStep = 1; mitoOut = ''; activeYearIdx = 4;
        const f = getActiveFolder();
        if (f) ensureFolderSubfolders(f);
        render();
        if (f && !f.criteria) lookupCriteriaForFolder(f);
      };
    });
    app.querySelectorAll('[data-edit-folder]').forEach((b) => {
      b.onclick = () => { const f = workspace.folders.find((x) => x.id === b.dataset.editFolder); if (f) { editingFolderMeta = f; showFolderModal = true; render(); } };
    });
    app.querySelectorAll('[data-del-folder]').forEach((b) => {
      b.onclick = () => { if (!confirm('ลบแฟ้มสะสมผลงานนี้พร้อมผลงานด้านใน?')) return; workspace.folders = workspace.folders.filter((x) => x.id !== b.dataset.delFolder); syncCloud(); render(); };
    });

    // Sub-folder Switcher & Modal
    app.querySelectorAll('[data-switch-sub]').forEach((b) => {
      b.onclick = (ev) => {
        if (ev.target.closest('[data-del-sub]')) return;
        if (folderStep === 2) readStep2InputsIntoState();
        if (folderStep === 4) readStep4SopIntoFolder(folder);
        if (folder) switchSubfolder(folder, b.dataset.switchSub);
      };
    });
    app.querySelectorAll('[data-del-sub]').forEach((b) => {
      b.onclick = (ev) => {
        ev.stopPropagation();
        if (!folder || (folder.subfolders || []).length <= 1) return;
        if (!confirm('ลบโฟลเดอร์โครงการย่อยนี้?')) return;
        const delId = b.dataset.delSub;
        folder.subfolders = folder.subfolders.filter((s) => s.id !== delId);
        if (folder.active_subfolder_id === delId && folder.subfolders[0]) {
          applySubfolderToFolder(folder, folder.subfolders[0]);
        }
        syncCloud();
        render();
      };
    });
    app.querySelector('#epAddSubfolderBtn')?.addEventListener('click', () => {
      if (folderStep === 2) readStep2InputsIntoState();
      if (folderStep === 4) readStep4SopIntoFolder(folder);
      syncActiveSubfolderFromFolder(folder);
      showSubfolderModal = true;
      refreshSubfolderProjectsForFolder(folder, false);
    });
    app.querySelector('#epRefreshSubProjectsBtn')?.addEventListener('click', () => refreshSubfolderProjectsForFolder(folder, true));
    const closeSubModal = () => { showSubfolderModal = false; render(); };
    app.querySelector('#epCloseSubModal')?.addEventListener('click', closeSubModal);
    app.querySelector('#epSubModalBg')?.addEventListener('click', (e) => { if (e.target.id === 'epSubModalBg') closeSubModal(); });
    const createSubfolderNow = (projName) => {
      const clean = String(projName || '').trim();
      if (!folder || !clean) { showToast('กรุณาระบุชื่อโครงการย่อยครับ', 'warn'); return; }
      syncActiveSubfolderFromFolder(folder);
      const sub = {
        id: 'sub-' + Date.now() + '-' + Math.floor(Math.random() * 999),
        project_name: clean,
        short_name: makeShortProjectName(clean),
        criteria: null,
        docs_checked: {},
        sop_parts: { p1: '', p2: '', p3: '', p4: '' },
        sop_final: '',
        items: [],
        template: folder.template || 'editorial',
        palette: folder.palette || resolveFacultyTheme(folder.faculty).pal
      };
      folder.subfolders = folder.subfolders || [];
      folder.subfolders.push(sub);
      applySubfolderToFolder(folder, sub);
      showSubfolderModal = false;
      folderStep = 1;
      syncCloud();
      lookupCriteriaForFolder(folder);
    };
    app.querySelectorAll('[data-add-sub-proj]').forEach((b) => {
      b.onclick = () => createSubfolderNow(b.dataset.addSubProj);
    });
    app.querySelector('#epAddCustomSubBtn')?.addEventListener('click', () => {
      createSubfolderNow(app.querySelector('#epCustomSubProj')?.value || '');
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
        const facVal = b.dataset.pickQfac;
        const uniVal = app.querySelector('#epFldUni')?.value || modalDraftUni;
        const majors = getDefaultMajorsClient(facVal, uniVal);
        const firstMaj = majors[0]?.name || '';
        if (editingFolderMeta) {
          const facInp = app.querySelector('#epFldFaculty');
          const majInp = app.querySelector('#epFldMajor');
          const nameInp = app.querySelector('#epFldName');
          if (facInp) facInp.value = facVal;
          if (majInp) majInp.value = firstMaj;
          if (nameInp && !nameInp.value.trim()) nameInp.value = `แฟ้ม${facVal.replace(/^คณะ/, '')} · ${resolveUniversityMeta(uniVal).short}`;
          editingFolderMeta.faculty = facVal;
          editingFolderMeta.major = firstMaj;
          render();
          return;
        }
        modalDraftFaculty = facVal;
        modalDraftUni = uniVal;
        modalDraftMajor = firstMaj;
        modalDraftName = `แฟ้ม${facVal.replace(/^คณะ/, '')} · ${resolveUniversityMeta(uniVal).short}`;
        const projs = getDefaultProjectsClient(modalDraftFaculty, modalDraftMajor, modalDraftUni);
        modalPickedProjects = projs[0] ? [projs[0].name] : [];
        fetchLiveProjectsForModal(modalDraftFaculty, modalDraftMajor, modalDraftUni, false);
      };
    });
    app.querySelectorAll('[data-pick-quni]').forEach((b) => {
      b.onclick = () => {
        const uniVal = b.dataset.pickQuni;
        const facVal = app.querySelector('#epFldFaculty')?.value || modalDraftFaculty;
        const majors = getDefaultMajorsClient(facVal, uniVal);
        const curMaj = app.querySelector('#epFldMajor')?.value || modalDraftMajor;
        const nextMaj = majors.some((m) => m.name === curMaj) ? curMaj : (majors[0]?.name || curMaj);
        if (editingFolderMeta) {
          const uniInp = app.querySelector('#epFldUni');
          const nameInp = app.querySelector('#epFldName');
          if (uniInp) uniInp.value = uniVal;
          if (nameInp && facVal) nameInp.value = `แฟ้ม${facVal.replace(/^คณะ/, '')} · ${resolveUniversityMeta(uniVal).short}`;
          editingFolderMeta.university = uniVal;
          render();
          return;
        }
        modalDraftFaculty = facVal;
        modalDraftUni = uniVal;
        modalDraftMajor = nextMaj;
        modalDraftName = `แฟ้ม${facVal.replace(/^คณะ/, '')} · ${resolveUniversityMeta(uniVal).short}`;
        const projs = getDefaultProjectsClient(modalDraftFaculty, modalDraftMajor, modalDraftUni);
        modalPickedProjects = projs[0] ? [projs[0].name] : [];
        fetchLiveProjectsForModal(modalDraftFaculty, modalDraftMajor, modalDraftUni, false);
      };
    });
    app.querySelectorAll('[data-pick-qmaj]').forEach((b) => {
      b.onclick = () => {
        const majVal = b.dataset.pickQmaj;
        const facVal = app.querySelector('#epFldFaculty')?.value || modalDraftFaculty;
        const uniVal = app.querySelector('#epFldUni')?.value || modalDraftUni;
        const shortMaj = majVal.replace(/^สาขาวิชา/, '').replace(/\s*\([^)]*\)/g, '').trim();
        if (editingFolderMeta) {
          editingFolderMeta.major = majVal;
          const majInp = app.querySelector('#epFldMajor');
          if (majInp) majInp.value = majVal;
          render();
          return;
        }
        modalDraftFaculty = facVal;
        modalDraftUni = uniVal;
        modalDraftMajor = majVal;
        modalDraftName = `แฟ้ม${shortMaj || facVal.replace(/^คณะ/, '')} · ${resolveUniversityMeta(uniVal).short}`;
        const projs = getDefaultProjectsClient(modalDraftFaculty, modalDraftMajor, modalDraftUni);
        modalPickedProjects = projs[0] ? [projs[0].name] : [];
        fetchLiveProjectsForModal(modalDraftFaculty, modalDraftMajor, modalDraftUni, false);
      };
    });
    app.querySelector('#epSyncLiveProjectsBtn')?.addEventListener('click', () => {
      modalDraftFaculty = (app.querySelector('#epFldFaculty')?.value || modalDraftFaculty).trim();
      modalDraftMajor = (app.querySelector('#epFldMajor')?.value || modalDraftMajor).trim();
      modalDraftUni = (app.querySelector('#epFldUni')?.value || modalDraftUni).trim();
      modalDraftName = (app.querySelector('#epFldName')?.value || modalDraftName).trim();
      fetchLiveProjectsForModal(modalDraftFaculty, modalDraftMajor, modalDraftUni, true);
    });
    app.querySelectorAll('[data-toggle-mproj]').forEach((b) => {
      b.onclick = () => {
        modalDraftFaculty = app.querySelector('#epFldFaculty')?.value || modalDraftFaculty;
        modalDraftUni = app.querySelector('#epFldUni')?.value || modalDraftUni;
        modalDraftName = app.querySelector('#epFldName')?.value || modalDraftName;
        const nm = b.dataset.toggleMproj;
        if (modalPickedProjects.includes(nm)) {
          if (modalPickedProjects.length > 1) modalPickedProjects = modalPickedProjects.filter((x) => x !== nm);
        } else {
          modalPickedProjects = [...modalPickedProjects, nm];
        }
        // Update card states & submit label in-place (zero flicker, zero scroll jump!)
        app.querySelectorAll('[data-toggle-mproj]').forEach((card) => {
          const isOn = modalPickedProjects.includes(card.dataset.toggleMproj);
          card.classList.toggle('is-on', isOn);
          const pill = card.querySelector('.ep-pill');
          if (pill) pill.classList.toggle('is-accent', isOn);
          const flag = card.querySelector('.ep-proj-card-top > span:last-child');
          if (flag) {
            flag.textContent = isOn ? '✓ เลือกแล้ว' : '+ เลือก';
            flag.style.color = isOn ? 'var(--ep-accent)' : 'var(--ep-muted)';
          }
        });
        const subBtn = app.querySelector('#epSubmitFolderBtn');
        if (subBtn && !editingFolderMeta) {
          subBtn.innerHTML = `${ICO.sparkle} สร้างแฟ้ม${modalPickedProjects.length > 1 ? ` (${modalPickedProjects.length} โครงการย่อย)` : ''} & ค้นหาเกณฑ์`;
        }
      };
    });
    app.querySelector('#epSubmitFolderBtn')?.addEventListener('click', () => {
      const fac = (app.querySelector('#epFldFaculty')?.value || '').trim();
      const maj = (app.querySelector('#epFldMajor')?.value || '').trim() || getDefaultMajorsClient(fac, app.querySelector('#epFldUni')?.value || '')[0]?.name || '';
      const uni = (app.querySelector('#epFldUni')?.value || '').trim();
      const shortMaj = maj.replace(/^สาขาวิชา/, '').replace(/\s*\([^)]*\)/g, '').trim();
      const nm = (app.querySelector('#epFldName')?.value || '').trim() || `แฟ้ม${shortMaj || fac.replace(/^คณะ/, '')} · ${resolveUniversityMeta(uni).short}`;
      if (!fac || !uni) { showToast('กรุณาระบุชื่อคณะและมหาวิทยาลัยเป้าหมายครับ', 'warn'); return; }
      const shouldSyncProfileGoal = app.querySelector('#epSyncGoalChk')?.checked !== false;
      if (shouldSyncProfileGoal) {
        syncDreamGoalToProfile({ university: uni, faculty: fac, major: maj });
      }
      const th = resolveFacultyTheme(fac);
      if (editingFolderMeta) {
        editingFolderMeta.name = nm;
        editingFolderMeta.faculty = fac;
        editingFolderMeta.major = maj;
        editingFolderMeta.university = uni;
        editingFolderMeta.palette = th.pal;
        editingFolderMeta.available_projects = getDefaultProjectsClient(fac, maj, uni);
        const target = editingFolderMeta;
        showFolderModal = false; editingFolderMeta = null;
        syncCloud(); lookupCriteriaForFolder(target);
      } else {
        const avail = modalLiveProjects.length ? modalLiveProjects : getDefaultProjectsClient(fac, maj, uni);
        const chosenNames = modalPickedProjects.length ? modalPickedProjects : [avail[0]?.name || 'โครงการ Portfolio รอบ 1'];
        const subfolders = chosenNames.map((pname, idx) => ({
          id: 'sub-' + (Date.now() + idx) + '-' + Math.floor(Math.random() * 999),
          project_name: pname,
          short_name: makeShortProjectName(pname),
          criteria: null,
          docs_checked: {},
          sop_parts: { p1: '', p2: '', p3: '', p4: '' },
          sop_final: '',
          items: [],
          template: 'editorial',
          palette: th.pal
        }));
        const firstSub = subfolders[0];
        const nf = {
          id: 'fld-' + Date.now(), name: nm, faculty: fac, major: maj, university: uni,
          project_name: firstSub.project_name,
          available_projects: avail,
          projects_source_note: modalProjectsSourceNote || '',
          subfolders,
          active_subfolder_id: firstSub.id,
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

  async function enrichMemberDisplayNameQuietly(client) {
    if (!client || isLocalDemoAuth) return;
    try {
      const r1 = await Promise.resolve(client.rpc('bioare_student_sync30')).catch((error) => ({ error }));
      const s1 = r1?.data?.student || (r1?.data?.id ? r1.data : null);
      if (s1 && (s1.nickname || s1.full_name || s1.display_name || s1.name)) {
        memberProfileCache = { ...(memberProfileCache || {}), ...s1, full_name: s1.full_name || s1.display_name || s1.name || '' };
        renderUserBar();
      }
    } catch {}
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
          loadDreamGoalFromProfile();
          enrichMemberDisplayNameQuietly(client);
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
