/* ============================================================================
   BioAre ePort Prepare — TCAS Round 1 Portfolio Studio (v30.102)
   5-in-1 Studio:
   1. Readiness Dashboard (Faculty Presets, Gap Analysis, GPAX Trend, Expiry Alerts)
   2. Evidence Vault (7 TCAS Categories, STAR Reflection, Mito AI Coach, BioAre Auto-Sync)
   3. Academics & Test Scores (GPAX 5 Terms, IELTS/TBAT/POSN 2-Yr Expiry, Mandatory Docs)
   4. SOP & Essay Studio (4-Paragraph Framework + Mito AI Drafter)
   5. Smart 10-Page Portfolio Composer (Multi-Faculty Books, QR Codes, A4 PDF Export, Tutor Review)
   ============================================================================ */
(() => {
  'use strict';

  const esc = (v) =>
    String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const app = document.getElementById('epApp');
  const userBar = document.getElementById('epUserBar');
  const apiBase = () => String(window.BIOARE_EXAM_API || window.BIOARE_CONFIG?.EXAM_API_URL || 'https://bioare-exam-api.arewarin-biology.workers.dev').replace(/\/+$/, '');
  const sb = () => window.AreWarinAPI?.sb || null;
  const LOCAL_STORE_KEY = 'bioare_eport_prepare_v1';

  const FACULTIES = {
    medical: {
      key: 'medical',
      icon: '🩺',
      name: 'แพทยศาสตร์',
      sub: 'จุฬาฯ · ศิริราช · รามาฯ · มข. · มช.',
      minGpax: 3.5,
      minVolunteerHours: 20,
      needEnglish: true,
      englishHint: 'IELTS Academic 6.5–7.0+ หรือ TOEFL iBT / CU-TEP / CMU-TEGS (อายุไม่เกิน 2 ปี)',
      academicHint: 'TBAT + CU-AAT (จุฬาฯ) หรือ โควตา สอวน. / โครงงานวิจัยสายวิทยาศาสตร์สุขภาพ',
      defaultTheme: 'medical',
      docs: ['ปพ.1 (4–5 เทอม)', 'ใบรับรองแพทย์ + ตรวจตาบอดสี', 'Recommendation Letter (ครู)', 'Statement of Purpose (SOP)', 'ผลสอบภาษาอังกฤษ (IELTS/TOEFL)']
    },
    dental: {
      key: 'dental',
      icon: '🦷',
      name: 'ทันตแพทยศาสตร์',
      sub: 'จุฬาฯ · มหิดล · มข. · มช. · มธ.',
      minGpax: 3.5,
      minVolunteerHours: 15,
      needEnglish: true,
      englishHint: 'IELTS 6.0–6.5+ หรือ TOEFL / CU-TEP (อายุไม่เกิน 2 ปี)',
      academicHint: 'ผลงานหัตถการ/ศิลปะละเอียด, สอวน., โครงงานวิทยาศาสตร์สุขภาพ, ค่ายทันตะ',
      defaultTheme: 'medical',
      docs: ['ปพ.1 (4–5 เทอม)', 'ใบรับรองแพทย์ + ตรวจตาบอดสี', 'Recommendation Letter', 'Statement of Purpose (SOP)', 'ผลสอบภาษาอังกฤษ']
    },
    pharmacy: {
      key: 'pharmacy',
      icon: '💊',
      name: 'เภสัชศาสตร์',
      sub: 'จุฬาฯ · มหิดล · มข. · ม.อุบลฯ · มช.',
      minGpax: 3.25,
      minVolunteerHours: 12,
      needEnglish: true,
      englishHint: 'IELTS 5.5–6.0+ หรือคะแนนภาษาตามเกณฑ์มหาวิทยาลัย',
      academicHint: 'เกรดเคมี–ชีวะเด่น, ค่ายเภสัช/MOOC, โครงงานสมุนไพร/เคมี/ชีววิทยา, สอวน.',
      defaultTheme: 'pharmacy',
      docs: ['ปพ.1 (4–5 เทอม)', 'ใบรับรองแพทย์ + ตรวจตาบอดสี', 'Statement of Purpose (SOP)', 'เกียรติบัตรวิชาการเคมี–ชีวะ']
    },
    vet: {
      key: 'vet',
      icon: '🐾',
      name: 'สัตวแพทยศาสตร์',
      sub: 'จุฬาฯ · เกษตร · มหิดล · มข. · มช.',
      minGpax: 3.25,
      minVolunteerHours: 15,
      needEnglish: false,
      englishHint: 'หากมีผลสอบ IELTS / CU-TEP จะช่วยเพิ่มน้ำหนักพอร์ต',
      academicHint: 'กิจกรรมจิตอาสาดูแลสัตว์/คลินิก, โครงงานชีววิทยา, ค่ายสัตวแพทย์',
      defaultTheme: 'pharmacy',
      docs: ['ปพ.1 (4–5 เทอม)', 'หลักฐานจิตอาสา/ค่ายสัตวแพทย์', 'Statement of Purpose (SOP)']
    },
    science: {
      key: 'science',
      icon: '🧬',
      name: 'วิทยาศาสตร์ / ชีวเคมี',
      sub: 'ชีววิทยา · เคมี · ฟิสิกส์ · เทคโนโลยีชีวภาพ',
      minGpax: 3.0,
      minVolunteerHours: 6,
      needEnglish: false,
      englishHint: 'เกรดภาษาอังกฤษดี หรือผลสอบภาษาเสริม',
      academicHint: 'โควตา สอวน. ค่าย 1–2, โครงงานวิทยาศาสตร์/ห้องปฏิบัติการ, แข่งขันทักษะวิทย์',
      defaultTheme: 'science',
      docs: ['ปพ.1 (5 เทอม)', 'บทคัดย่อโครงงานวิทยาศาสตร์', 'เกียรติบัตร สอวน. / แข่งขันวิชาการ']
    },
    engineering: {
      key: 'engineering',
      icon: '⚙️',
      name: 'วิศวกรรมศาสตร์',
      sub: 'จุฬาฯ · มข. · มจธ. · สจล. · เกษตร',
      minGpax: 3.0,
      minVolunteerHours: 6,
      needEnglish: false,
      englishHint: 'TOEFL/IELTS (สำหรับภาคอินเตอร์)',
      academicHint: 'สอวน. ค่าย 1–2 (ฟิสิกส์/คณิต/เคมี/คอมฯ), โครงงานนวัตกรรม/Prototype, หุ่นยนต์/โค้ดดิ้ง',
      defaultTheme: 'engineering',
      docs: ['ปพ.1 (5 เทอม)', 'เอกสาร/ภาพ Prototype โครงงาน', 'เกียรติบัตร สอวน. / แข่งขันนวัตกรรม']
    },
    allied: {
      key: 'allied',
      icon: '🧪',
      name: 'สหเวชฯ / เทคนิคการแพทย์ / พยาบาล',
      sub: 'เทคนิคการแพทย์ · กายภาพ · รังสี · พยาบาล',
      minGpax: 3.0,
      minVolunteerHours: 12,
      needEnglish: false,
      englishHint: 'คะแนนภาษาอังกฤษเสริมความโดดเด่น',
      academicHint: 'ค่ายวิชาชีพสายสุขภาพ, จิตอาสาโรงพยาบาล/ชุมชน, โครงงานชีวะ–สุขภาพ',
      defaultTheme: 'bioare',
      docs: ['ปพ.1 (4–5 เทอม)', 'ใบรับรองแพทย์', 'หลักฐานจิตอาสา', 'Statement of Purpose (SOP)']
    },
    custom: {
      key: 'custom',
      icon: '✨',
      name: 'คณะอื่น ๆ (กำหนดเอง)',
      sub: 'ปรับเกณฑ์และหัวข้อได้อิสระ',
      minGpax: 3.0,
      minVolunteerHours: 10,
      needEnglish: false,
      englishHint: 'เช็กตามระเบียบการคณะเป้าหมาย',
      academicHint: 'ผลงานที่ตรงสายและแสดง Passion + Reflection ชัดเจน',
      defaultTheme: 'bioare',
      docs: ['ปพ.1 (4–5 เทอม)', 'สำเนาบัตรประชาชน', 'Statement of Purpose (SOP)']
    }
  };

  const CATEGORIES = {
    olympiad: { label: 'สอวน. / โอลิมปิกวิชาการ', icon: '🏅' },
    academic: { label: 'การแข่งขันวิชาการ', icon: '🏆' },
    project: { label: 'โครงงานวิทย์ / นวัตกรรม', icon: '🔬' },
    camp: { label: 'ค่ายวิชาชีพ / Shadowing / MOOC', icon: '🏥' },
    volunteer: { label: 'จิตอาสาเพื่อสังคม', icon: '💚' },
    leadership: { label: 'ภาวะผู้นำ / กิจกรรมโรงเรียน', icon: '🌟' },
    certificate: { label: 'เกียรติบัตรคัดสรร', icon: '📜' }
  };

  const LEVELS = {
    international: { label: 'ระดับนานาชาติ', weight: 6, cls: 'is-gold' },
    national: { label: 'ระดับชาติ', weight: 5, cls: 'is-gold' },
    regional: { label: 'ระดับภาค', weight: 4, cls: 'is-ok' },
    province: { label: 'ระดับจังหวัด / เขต', weight: 3, cls: 'is-ok' },
    district: { label: 'ระดับอำเภอ / กลุ่มโรงเรียน', weight: 2, cls: '' },
    school: { label: 'ระดับโรงเรียน', weight: 1, cls: '' }
  };

  const DEFAULT_TERMS = [
    { term: 'ม.4 เทอม 1', gpax: '', sci: '', math: '', eng: '' },
    { term: 'ม.4 เทอม 2', gpax: '', sci: '', math: '', eng: '' },
    { term: 'ม.5 เทอม 1', gpax: '', sci: '', math: '', eng: '' },
    { term: 'ม.5 เทอม 2', gpax: '', sci: '', math: '', eng: '' },
    { term: 'ม.6 เทอม 1', gpax: '', sci: '', math: '', eng: '' }
  ];

  // App State
  let authUser = null;
  let accessToken = '';
  let isStaff = false;
  let activeTab = 'dashboard'; // 'dashboard' | 'vault' | 'academics' | 'sop' | 'composer' | 'tutor'
  let toastMsg = '';
  let toastTone = 'ok';
  let vaultCatFilter = '';
  let editingItem = null; // null | object
  let activeBookId = '';
  let composerPreview = false;
  let tutorBooks = [];
  let reviewingBook = null;
  let bioareStats = { exam_attempts: 0, exam_avg_pct: 0, exam_best_pct: 0 };

  let state = {
    profile: {
      full_name_th: '',
      full_name_en: '',
      nickname: '',
      school: '',
      grade_level: 'ม.5',
      study_plan: 'วิทย์–คณิต',
      phone: '',
      email: '',
      avatar_url: '',
      faculty_key: 'medical',
      target_university: 'มหาวิทยาลัยขอนแก่น',
      target_faculty_custom: '',
      skills: ['การทดลองชีววิทยา', 'การวิเคราะห์ข้อมูล', 'การสื่อสารและทำงานเป็นทีม'],
      gpax_terms: JSON.parse(JSON.stringify(DEFAULT_TERMS)),
      test_scores: [],
      docs_checked: {},
      sop_parts: { p1: '', p2: '', p3: '', p4: '' },
      sop_final: ''
    },
    items: [],
    books: []
  };

  function showToast(msg, tone = 'ok') {
    toastMsg = msg;
    toastTone = tone;
    render();
    setTimeout(() => {
      if (toastMsg === msg) { toastMsg = ''; render(); }
    }, 4500);
  }

  function saveLocal() {
    try { localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify(state)); } catch {}
  }

  function loadLocal() {
    try {
      const raw = JSON.parse(localStorage.getItem(LOCAL_STORE_KEY) || 'null');
      if (raw && typeof raw === 'object') {
        if (raw.profile) state.profile = { ...state.profile, ...raw.profile };
        if (Array.isArray(raw.items)) state.items = raw.items;
        if (Array.isArray(raw.books)) state.books = raw.books;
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

  async function syncProfileCloud() {
    saveLocal();
    if (!authUser) return;
    try { await apiFetch('/api/eport/profile', { method: 'POST', body: JSON.stringify({ profile: state.profile }) }); } catch {}
  }

  async function saveItemCloud(item) {
    const idx = state.items.findIndex((x) => x.id === item.id);
    if (idx >= 0) state.items[idx] = item; else state.items.unshift(item);
    saveLocal();
    if (!authUser) return;
    try { await apiFetch('/api/eport/items', { method: 'POST', body: JSON.stringify(item) }); } catch {}
  }

  async function deleteItemCloud(id) {
    state.items = state.items.filter((x) => x.id !== id);
    saveLocal();
    if (!authUser) return;
    try { await apiFetch(`/api/eport/items?id=${encodeURIComponent(id)}`, { method: 'DELETE' }); } catch {}
  }

  async function saveBookCloud(book, submitForReview = false) {
    const payload = { ...book, submit_for_review: submitForReview, user_name: state.profile.full_name_th || state.profile.nickname || authUser?.email || 'นักเรียน BioAre' };
    if (submitForReview) payload.review_status = 'submitted';
    const idx = state.books.findIndex((x) => x.id === payload.id);
    if (idx >= 0) state.books[idx] = payload; else state.books.unshift(payload);
    saveLocal();
    if (!authUser) return;
    try { await apiFetch('/api/eport/books', { method: 'POST', body: JSON.stringify(payload) }); } catch {}
  }

  async function deleteBookCloud(id) {
    state.books = state.books.filter((x) => x.id !== id);
    saveLocal();
    if (!authUser) return;
    try { await apiFetch(`/api/eport/books?id=${encodeURIComponent(id)}`, { method: 'DELETE' }); } catch {}
  }

  function compressImageFile(file, maxW = 900) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onerror = () => reject(new Error('อ่านไฟล์รูปไม่สำเร็จ'));
      r.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('ไฟล์รูปไม่ถูกต้อง'));
        img.onload = () => {
          const sc = img.width > maxW ? maxW / img.width : 1;
          const cv = document.createElement('canvas');
          cv.width = Math.max(1, Math.round(img.width * sc));
          cv.height = Math.max(1, Math.round(img.height * sc));
          cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
          resolve(cv.toDataURL('image/jpeg', 0.78));
        };
        img.src = r.result;
      };
      r.readAsDataURL(file);
    });
  }

  // ================= ANALYTICS & READINESS ENGINE =================
  function calcMetrics() {
    const p = state.profile;
    const fac = FACULTIES[p.faculty_key] || FACULTIES.medical;
    const terms = Array.isArray(p.gpax_terms) ? p.gpax_terms : DEFAULT_TERMS;
    const validGpax = terms.map((t) => parseFloat(t.gpax)).filter((n) => Number.isFinite(n) && n > 0 && n <= 4);
    const avgGpax = validGpax.length ? Math.round((validGpax.reduce((a, b) => a + b, 0) / validGpax.length) * 100) / 100 : 0;

    const totalHours = state.items.reduce((s, it) => s + (Number(it.hours) || 0), 0);
    const academicCnt = state.items.filter((x) => ['olympiad', 'academic', 'project'].includes(x.category)).length;
    const campVolCnt = state.items.filter((x) => ['camp', 'volunteer', 'leadership'].includes(x.category)).length;
    const reflectedCnt = state.items.filter((x) => String(x.reflection || '').trim().length >= 25).length;

    const nowMs = Date.now();
    const engTests = (p.test_scores || []).filter((t) => /ielts|toefl|cu-tep|cmu-tegs|mu-elt|tu-get|sat/i.test(t.test || ''));
    const validEng = engTests.some((t) => {
      if (!t.expires_at) return true;
      return Date.parse(t.expires_at) > nowMs;
    });
    const expiringTests = (p.test_scores || []).filter((t) => {
      if (!t.expires_at) return false;
      const dLeft = Math.ceil((Date.parse(t.expires_at) - nowMs) / 86400000);
      return dLeft <= 120;
    });

    const checks = [
      {
        id: 'profile',
        label: 'ข้อมูลส่วนตัว & โรงเรียนครบถ้วน',
        done: Boolean(p.full_name_th && p.school),
        hint: p.full_name_th && p.school ? `${p.full_name_th} · ${p.school}` : 'กรอกชื่อ–นามสกุลและโรงเรียนให้ตรงกับ ปพ.1',
        go: 'academics'
      },
      {
        id: 'gpax',
        label: `GPAX สะสมผ่านเกณฑ์ขั้นต่ำ (${fac.minGpax.toFixed(2)})`,
        done: avgGpax >= fac.minGpax,
        hint: avgGpax ? `เฉลี่ยปัจจุบัน ${avgGpax.toFixed(2)} (${validGpax.length} เทอม)` : 'ยังไม่ได้บันทึกเกรดรายเทอม',
        go: 'academics'
      },
      {
        id: 'academic',
        label: 'ผลงานวิชาการ / สอวน. / โครงงานอย่างน้อย 2 ชิ้น',
        done: academicCnt >= 2,
        hint: `บันทึกแล้ว ${academicCnt} ชิ้น (${fac.academicHint})`,
        go: 'vault'
      },
      {
        id: 'camp_vol',
        label: `ค่ายวิชาชีพ / จิตอาสา (${fac.minVolunteerHours} ชม.ขึ้นไป)`,
        done: campVolCnt >= 1 && totalHours >= fac.minVolunteerHours,
        hint: `กิจกรรม ${campVolCnt} รายการ · สะสม ${totalHours} ชั่วโมง`,
        go: 'vault'
      },
      {
        id: 'english',
        label: fac.needEnglish ? 'ผลสอบภาษาอังกฤษยังไม่หมดอายุ (สำคัญมาก!)' : 'ผลสอบภาษา / คะแนนสอบเสริม (แนะนำ)',
        done: fac.needEnglish ? validEng : (p.test_scores || []).length > 0,
        hint: validEng ? `มีผลสอบภาษาที่ใช้งานได้ ${engTests.length} รายการ` : fac.englishHint,
        go: 'academics'
      },
      {
        id: 'reflection',
        label: 'เขียน Reflection (สิ่งที่ได้เรียนรู้) ครบอย่างน้อย 3 ผลงาน',
        done: reflectedCnt >= 3,
        hint: `เขียน Reflection แล้ว ${reflectedCnt}/${state.items.length} ผลงาน (จุดตัดสินคะแนนกรรมการ)`,
        go: 'vault'
      },
      {
        id: 'sop',
        label: 'ร่าง Statement of Purpose (SOP) ตรงคณะเป้าหมาย',
        done: String(p.sop_final || '').trim().length >= 160,
        hint: String(p.sop_final || '').trim().length >= 160 ? `เรียบร้อยแล้ว (${String(p.sop_final).trim().length} ตัวอักษร)` : 'ใช้สตูดิโอ SOP + น้อง Mito AI ช่วยร่างได้ใน 1 คลิก',
        go: 'sop'
      }
    ];

    const doneCnt = checks.filter((c) => c.done).length;
    const readinessPct = Math.round((doneCnt / checks.length) * 100);
    return { fac, avgGpax, validGpaxCount: validGpax.length, totalHours, academicCnt, campVolCnt, reflectedCnt, expiringTests, checks, readinessPct };
  }

  function loadSamplePortfolio() {
    state.profile = {
      ...state.profile,
      full_name_th: 'นายธนกฤต วงศ์วิทยาศาสตร์',
      full_name_en: 'Thanakrit Wongwitthayasat',
      nickname: 'ต้นกล้า',
      school: 'โรงเรียนแก่นนครวิทยาลัย',
      grade_level: 'ม.6',
      study_plan: 'วิทย์–คณิต (ห้องเรียนพิเศษ พสวท.)',
      phone: '089-123-4567',
      email: authUser?.email || 'tonkla.bioare@example.com',
      faculty_key: 'medical',
      target_university: 'มหาวิทยาลัยขอนแก่น',
      skills: ['ปฏิบัติการชีววิทยาและกล้องจุลทรรศน์', 'การวิเคราะห์ข้อมูลวิจัย', 'การสื่อสารภาษาอังกฤษ (IELTS 7.0)', 'ภาวะผู้นำและจิตอาสา'],
      gpax_terms: [
        { term: 'ม.4 เทอม 1', gpax: '3.82', sci: '3.90', math: '3.75', eng: '4.00' },
        { term: 'ม.4 เทอม 2', gpax: '3.88', sci: '4.00', math: '3.85', eng: '4.00' },
        { term: 'ม.5 เทอม 1', gpax: '3.91', sci: '4.00', math: '3.90', eng: '4.00' },
        { term: 'ม.5 เทอม 2', gpax: '3.95', sci: '4.00', math: '3.95', eng: '4.00' },
        { term: 'ม.6 เทอม 1', gpax: '3.96', sci: '4.00', math: '4.00', eng: '4.00' }
      ],
      test_scores: [
        { id: 'ts1', test: 'IELTS Academic', score: 'Overall 7.0 (L 7.5 / R 7.5 / W 6.5 / S 6.5)', test_date: '2026-08-15', expires_at: '2028-08-15' },
        { id: 'ts2', test: 'สอวน. ชีววิทยา', score: 'ผ่านการอบรมค่าย 2 ศูนย์ ม.ขอนแก่น', test_date: '2026-03-20', expires_at: '' },
        { id: 'ts3', test: 'TBAT (CU-ATC)', score: 'Biology 92% · Chemistry 86% · Physics 81%', test_date: '2026-10-05', expires_at: '2028-10-05' }
      ],
      docs_checked: { 'ปพ.1 (4–5 เทอม)': true, 'Statement of Purpose (SOP)': true, 'ผลสอบภาษาอังกฤษ (IELTS/TOEFL)': true },
      sop_parts: {
        p1: 'แรงบันดาลใจในการศึกษาต่อคณะแพทยศาสตร์เริ่มต้นจากการดูแลคุณตาที่ป่วยเป็นโรคเบาหวานเรื้อรัง ทำให้ตั้งคำถามถึงกลไกระดับเซลล์และการสื่อสารกับผู้ป่วยด้วยความเข้าใจ',
        p2: 'ข้าพเจ้ามุ่งมั่นพัฒนาตนเองทั้งในห้องเรียนจนได้ GPAX 3.90 ผ่านการอบรม สอวน. ชีววิทยา ค่าย 2 ทำโครงงานสารสกัดสมุนไพรต้านอนุมูลอิสระ และเก็บชั่วโมงจิตอาสาแผนกผู้ป่วยนอกกว่า 28 ชั่วโมง',
        p3: 'คณะแพทยศาสตร์ มหาวิทยาลัยขอนแก่น มีจุดเด่นด้านการเรียนรู้คู่การลงพื้นที่ดูแลชุมชนภาคอีสานและการทำวิจัยทางการแพทย์ที่สอดคล้องกับเป้าหมายของข้าพเจ้า',
        p4: 'ข้าพเจ้าตั้งใจเติบโตเป็นแพทย์ที่ไม่เพียงรักษาโรคด้วยหลักฐานทางวิทยาศาสตร์ แต่ยังดูแลคุณภาพชีวิตของผู้ป่วยและครอบครัวอย่างยั่งยืน'
      },
      sop_final: 'แรงบันดาลใจในการศึกษาต่อคณะแพทยศาสตร์ของข้าพเจ้าเริ่มต้นจากการดูแลคุณตาที่ป่วยเป็นโรคเบาหวานเรื้อรัง ทำให้ข้าพเจ้าเกิดความสงสัยในกลไกชีวเคมีระดับเซลล์ ควบคู่กับการได้เห็นพลังของการสื่อสารที่อบอุ่นระหว่างแพทย์และผู้ป่วย\n\nตลอดช่วงมัธยมศึกษาตอนปลาย ข้าพเจ้าได้พิสูจน์ความตั้งใจผ่านการรักษาวินัยการเรียนอย่างต่อเนื่อง (GPAX 3.90) ผ่านการคัดเลือกเข้าอบรมค่าย สอวน. ชีววิทยา ค่าย 2 ทำโครงงานวิทยาศาสตร์ด้านสารต้านอนุมูลอิสระจากพืชสมุนไพรท้องถิ่น และเข้าร่วมเป็นอาสาสมัครช่วยงานแผนกผู้ป่วยนอกโรงพยาบาลรวมกว่า 28 ชั่วโมง\n\nด้วยเหตุนี้ ข้าพเจ้าจึงมุ่งมั่นสมัครเข้าศึกษาต่อในคณะแพทยศาสตร์ มหาวิทยาลัยขอนแก่น ซึ่งโดดเด่นทั้งด้านความเป็นเลิศทางวิชาการและการผลิตแพทย์เพื่อชุมชนอย่างแท้จริง ข้าพเจ้าหวังเป็นอย่างยิ่งว่าจะได้นำความรู้และหัวใจแห่งการเรียนรู้ไปพัฒนาศักยภาพเพื่อสร้างประโยชน์แก่ผู้ป่วยและสังคมไทยอย่างยั่งยืน'
    };
    state.items = [
      {
        id: 'smp-1',
        category: 'olympiad',
        title: 'ผ่านการอบรมโครงการโอลิมปิกวิชาการ สอวน. สาขาชีววิทยา ค่าย 2',
        organizer: 'มูลนิธิ สอวน. ศูนย์มหาวิทยาลัยขอนแก่น',
        event_date: '2026-03-20',
        level: 'regional',
        hours: 90,
        role: 'นักเรียนผู้แทนค่าย 2 สาขาชีววิทยา',
        action_taken: 'ฝึกปฏิบัติการผ่าตัดศึกษาสรีรวิทยา กล้องจุลทรรศน์ อณูชีววิทยา และการวิเคราะห์โจทย์เชิงลึกตลอด 2 สัปดาห์',
        reflection: 'การอบรมค่าย 2 ฝึกให้ข้าพเจ้าคิดวิเคราะห์กลไกทางชีววิทยาอย่างเป็นเหตุเป็นผล ไม่ท่องจำ และเรียนรู้การทำงานร่วมกับเพื่อนที่มีเป้าหมายเดียวกัน ซึ่งเป็นรากฐานสำคัญต่อการเรียนแพทย์',
        image_data_url: '',
        evidence_link: 'https://bioare.online/exam/'
      },
      {
        id: 'smp-2',
        category: 'project',
        title: 'รางวัลเหรียญทอง โครงงานการศึกษาฤทธิ์ต้านอนุมูลอิสระของสารสกัดใบหม่อนต่อเซลล์จำลอง',
        organizer: 'งานสัปดาห์วิทยาศาสตร์แห่งชาติ ส่วนภูมิภาค มข.',
        event_date: '2026-08-18',
        level: 'national',
        hours: 60,
        role: 'หัวหน้าคณะผู้จัดทำโครงงาน',
        action_taken: 'ออกแบบการทดลองควบคุมตัวแปร ทดสอบวิธี DPPH Assay วิเคราะห์ข้อมูลสถิติ และนำเสนอผลงานต่อคณะกรรมการ',
        reflection: 'ได้เรียนรู้กระบวนการวิจัยทางวิทยาศาสตร์ตั้งแต่การตั้งสมมติฐาน การแก้ปัญหาเมื่อผลการทดลองคลาดเคลื่อน และการสื่อสารข้อมูลเชิงลึกให้เข้าใจง่าย',
        image_data_url: '',
        evidence_link: 'https://bioare.online/'
      },
      {
        id: 'smp-3',
        category: 'volunteer',
        title: 'อาสาสมัครเยาวชนดูแลผู้ป่วยนอกและจัดระเบียบห้องยา',
        organizer: 'โรงพยาบาลศรีนครินทร์ คณะแพทยศาสตร์ มข.',
        event_date: '2026-07-12',
        level: 'province',
        hours: 28,
        role: 'อาสาสมัครประสานงานผู้ป่วยสูงอายุ',
        action_taken: 'ช่วยนำทางผู้ป่วยสูงอายุ อ่านฉลากยาเบื้องต้น ประสานคิวตรวจ และสังเกตการณ์การทำงานของสหวิชาชีพทางการแพทย์',
        reflection: 'ทำให้ข้าพเจ้าเข้าใจว่างานการแพทย์ไม่ได้มีเพียงความรู้ทางวิชาการ แต่ต้องอาศัยความเห็นอกเห็นใจ ความอดทน และการรับฟังผู้ป่วยอย่างแท้จริง',
        image_data_url: '',
        evidence_link: ''
      },
      {
        id: 'smp-4',
        category: 'camp',
        title: 'ค่ายอยากเป็นหมอ KKU Med Camp ครั้งที่ 22 & Job Shadowing',
        organizer: 'สโมสรนักศึกษาคณะแพทยศาสตร์ มหาวิทยาลัยขอนแก่น',
        event_date: '2026-05-04',
        level: 'regional',
        hours: 24,
        role: 'ผู้เข้าร่วมกิจกรรมฐานหัตถการและจำลองสถานการณ์ผู้ป่วย',
        action_taken: 'ฝึกการซักประวัติเบื้องต้น การทำแผลจำลอง และร่วมเสวนากับรุ่นพี่นักศึกษาแพทย์เรื่องการบริหารเวลา',
        reflection: 'ช่วยยืนยันความชัดเจนในเส้นทางวิชาชีพแพทย์ ทำให้เห็นภาพจริงของความรับผิดชอบและชีวิตการเรียนในชั้นพรีคลินิกและคลินิก',
        image_data_url: '',
        evidence_link: ''
      }
    ];
    state.books = [
      {
        id: 'bk-sample-med',
        name: 'พอร์ตยื่นแพทย์ มข. (รอบ 1 โควตา/MDX)',
        faculty_key: 'medical',
        university: 'มหาวิทยาลัยขอนแก่น',
        faculty_name: 'คณะแพทยศาสตร์',
        theme: 'medical',
        cover_subtitle: 'TCAS Round 1 · Portfolio',
        selected_item_ids: ['smp-1', 'smp-2', 'smp-3', 'smp-4'],
        sop_text: state.profile.sop_final,
        options: { show_gpax: true, show_scores: true, show_bioare_badge: true },
        review_status: 'draft'
      }
    ];
    activeBookId = 'bk-sample-med';
    saveLocal();
    if (authUser) {
      syncProfileCloud();
      state.items.forEach((it) => saveItemCloud(it));
      state.books.forEach((bk) => saveBookCloud(bk, false));
    }
    showToast('✓ โหลดตัวอย่างพอร์ตแพทย์เรียบร้อยแล้ว! ลองกดสลับดูแท็บ “จัดเล่ม 10 หน้า & PDF” ได้เลยครับ');
  }

  function importBioAreAchievement() {
    const id = 'bioare-sync-' + Date.now();
    const att = bioareStats.exam_attempts || 0;
    const avg = bioareStats.exam_avg_pct || 0;
    const best = bioareStats.exam_best_pct || 0;
    const item = {
      id,
      category: 'certificate',
      title: `ฝึกฝนและทดสอบคลังข้อสอบวิชาการ BioAre Exam Studio${best ? ` (คะแนนสูงสุด ${best}%)` : ''}`,
      organizer: 'สถาบันกวดวิชา BioAre Academy',
      event_date: new Date().toISOString().slice(0, 10),
      level: 'school',
      hours: Math.max(10, att * 2),
      role: 'ผู้เรียนและผู้เข้าทดสอบมาตรฐาน A-Level / สอวน.',
      action_taken: `ฝึกทำข้อสอบจับเวลาและวิเคราะห์จุดอ่อนรายบทอย่างสม่ำเสมอ${att ? ` รวม ${att} รอบ คะแนนเฉลี่ย ${avg}%` : ''}`,
      reflection: 'การฝึกทำข้อสอบจับเวลาพร้อมทบทวนเฉลยอย่างเป็นระบบช่วยพัฒนาความแม่นยำในการวิเคราะห์โจทย์ชีววิทยาและบริหารเวลาภายใต้แรงกดดันได้ดีขึ้น',
      image_data_url: '',
      evidence_link: 'https://bioare.online/exam/'
    };
    saveItemCloud(item);
    showToast('⚡ ดึงสถิติการฝึกฝนจาก BioAre เข้าคลังหลักฐานเรียบร้อยแล้ว!');
  }

  // ================= 10-PAGE QUOTA CALCULATOR =================
  function estimateBookPages(book) {
    const selected = (book.selected_item_ids || []).map((id) => state.items.find((x) => x.id === id)).filter(Boolean);
    const acad = selected.filter((x) => ['olympiad', 'academic', 'project'].includes(x.category));
    const act = selected.filter((x) => ['camp', 'volunteer', 'leadership'].includes(x.category));
    const certs = selected.filter((x) => x.category === 'certificate');
    const pages = [];
    // Content pages (Cover does NOT count toward TCAS 10-page content limit!)
    pages.push({ type: 'profile', title: 'Profile & Education (ประวัติส่วนตัวและผลการเรียน)' });
    if (String(book.sop_text || state.profile.sop_final || '').trim()) {
      pages.push({ type: 'sop', title: 'Statement of Purpose (เหตุผลในการสมัคร)' });
    }
    // Group achievements 2 per page for crisp readability
    for (let i = 0; i < acad.length; i += 2) {
      pages.push({ type: 'items', group: 'Academic Achievements & Projects', subtitle: 'ผลงานทางวิชาการ สอวน. และโครงงาน', items: acad.slice(i, i + 2) });
    }
    for (let i = 0; i < act.length; i += 2) {
      pages.push({ type: 'items', group: 'Activities, Camps & Volunteering', subtitle: 'กิจกรรม ค่ายวิชาชีพ และจิตอาสา', items: act.slice(i, i + 2) });
    }
    for (let i = 0; i < certs.length; i += 2) {
      pages.push({ type: 'items', group: 'Selected Certificates', subtitle: 'เกียรติบัตรคัดสรร', items: certs.slice(i, i + 2) });
    }
    return pages;
  }

  // ================= RENDER SECTIONS =================
  function renderDashboard(m) {
    const p = state.profile;
    const facCards = Object.values(FACULTIES)
      .map(
        (f) => `
        <button type="button" class="ep-fac-btn ${p.faculty_key === f.key ? 'is-on' : ''}" data-ep-fac="${f.key}">
          <strong>${f.icon} ${esc(f.name)}</strong>
          <small>${esc(f.sub)}</small>
        </button>`
      )
      .join('');

    const expAlert = m.expiringTests.length
      ? `<div class="ep-toast is-err">⚠️ แจ้งเตือนผลสอบใกล้หมดอายุ / หมดอายุแล้ว: ${m.expiringTests.map((t) => `${esc(t.test)} (หมดอายุ ${esc(t.expires_at)})`).join(', ')}</div>`
      : '';

    const gBars = (p.gpax_terms || DEFAULT_TERMS)
      .map((t) => {
        const val = parseFloat(t.gpax);
        const pct = Number.isFinite(val) && val > 0 ? Math.min(100, Math.round((val / 4) * 100)) : 0;
        return `
          <div class="ep-gbar-col">
            <span class="ep-gbar-val">${Number.isFinite(val) && val > 0 ? val.toFixed(2) : '–'}</span>
            <div class="ep-gbar-track"><div class="ep-gbar-fill" style="height:${pct}%"></div></div>
            <span class="ep-gbar-lbl">${esc(t.term.replace(' เทอม ', '/'))}</span>
          </div>`;
      })
      .join('');

    return `
      ${expAlert}
      <div class="ep-grid4">
        <div class="ep-kpi is-accent">
          <span>ความพร้อมยื่นพอร์ต</span>
          <strong>${m.readinessPct}%</strong>
          <small>คณะเป้าหมาย: ${esc(m.fac.name)}</small>
        </div>
        <div class="ep-kpi ${m.avgGpax >= m.fac.minGpax ? 'is-ok' : ''}">
          <span>GPAX สะสมเฉลี่ย</span>
          <strong>${m.avgGpax ? m.avgGpax.toFixed(2) : '–'}</strong>
          <small>เกณฑ์แนะนำ ≥ ${m.fac.minGpax.toFixed(2)}</small>
        </div>
        <div class="ep-kpi">
          <span>ผลงานในคลัง</span>
          <strong>${state.items.length} ชิ้น</strong>
          <small>เขียน Reflection แล้ว ${m.reflectedCnt} ชิ้น</small>
        </div>
        <div class="ep-kpi ${m.totalHours >= m.fac.minVolunteerHours ? 'is-ok' : ''}">
          <span>ชั่วโมงกิจกรรม / จิตอาสา</span>
          <strong>${m.totalHours} ชม.</strong>
          <small>เกณฑ์แนะนำ ≥ ${m.fac.minVolunteerHours} ชม.</small>
        </div>
      </div>

      <section class="ep-card">
        <div class="ep-card-head">
          <div>
            <h2>🎯 เลือกคณะเป้าหมาย (ระบบคำนวณเกณฑ์ TCAS รอบ 1 ให้อัตโนมัติ)</h2>
            <small>เปลี่ยนสายคณะได้ทุกเมื่อ ระบบจะปรับ Checklist เกรด ผลสอบภาษา และเอกสารบังคับให้ตรงคณะทันที</small>
          </div>
          ${!state.items.length ? '<button type="button" class="ep-btn is-primary" id="epLoadSample">✨ โหลดตัวอย่างพอร์ตแพทย์ (ลองเล่นทันที)</button>' : '<button type="button" class="ep-btn" id="epSyncBioAre">⚡ ดึงผลงานจาก BioAre</button>'}
        </div>
        <div class="ep-fac-grid">${facCards}</div>
      </section>

      <div class="ep-grid2">
        <section class="ep-card">
          <div class="ep-card-head">
            <div>
              <h3>✅ Checklist ความพร้อมสาย${esc(m.fac.name)}</h3>
              <small>ตรวจเช็กจุดที่ครบแล้วและสิ่งที่ควรเติมก่อนถึงวันยื่นพอร์ต</small>
            </div>
            <span class="ep-pill ${m.readinessPct >= 80 ? 'is-ok' : 'is-warn'}">${m.checks.filter((c) => c.done).length}/${m.checks.length} ข้อ</span>
          </div>
          <div class="ep-check-list">
            ${m.checks
              .map(
                (c) => `
              <div class="ep-check-row ${c.done ? 'is-done' : ''}">
                <div class="ep-check-l">
                  <span class="ep-check-ic">${c.done ? '✓' : '!'}</span>
                  <div>
                    <strong>${esc(c.label)}</strong>
                    <small>${esc(c.hint)}</small>
                  </div>
                </div>
                ${!c.done ? `<button type="button" class="ep-btn is-sm" data-ep-go="${c.go}">เติมข้อมูล →</button>` : '<span class="ep-pill is-ok">ครบ</span>'}
              </div>`
              )
              .join('')}
          </div>
        </section>

        <div style="display:grid;gap:16px;align-content:start">
          <section class="ep-card">
            <div class="ep-card-head">
              <div>
                <h3>📈 พัฒนาการเกรดเฉลี่ย (GPAX 5 เทอม)</h3>
                <small>กรรมการชอบเห็นแนวโน้มเกรดที่สม่ำเสมอหรือพัฒนาสูงขึ้น</small>
              </div>
              <button type="button" class="ep-btn is-sm" data-ep-go="academics">แก้เกรด →</button>
            </div>
            <div class="ep-gpax-bars">${gBars}</div>
          </section>

          <section class="ep-card">
            <div class="ep-card-head">
              <div>
                <h3>📑 เอกสารบังคับสาย${esc(m.fac.name)}</h3>
                <small>ติ๊กเช็กเอกสารที่เตรียมพร้อมแล้ว</small>
              </div>
            </div>
            <div style="display:grid;gap:7px">
              ${m.fac.docs
                .map((d) => {
                  const chk = Boolean(p.docs_checked?.[d]);
                  return `<label class="ep-pick-row ${chk ? 'is-on' : ''}">
                    <input type="checkbox" data-ep-doc="${esc(d)}" ${chk ? 'checked' : ''} />
                    <span style="font-size:13px;font-weight:600">${esc(d)}</span>
                  </label>`;
                })
                .join('')}
            </div>
          </section>
        </div>
      </div>
    `;
  }

  function renderVault(m) {
    if (editingItem) {
      const it = editingItem;
      return `
        <section class="ep-card">
          <div class="ep-card-head">
            <div>
              <h2>${it.id && state.items.some((x) => x.id === it.id) ? '✏️ แก้ไขผลงานในคลัง' : '➕ เพิ่มผลงาน / เกียรติบัตร / กิจกรรมใหม่'}</h2>
              <small>เก็บรวมหลักฐานภาพ + ลิงก์ QR Code + เขียน Reflection แบบ STAR ให้น้อง Mito AI ช่วยเกลาได้ทันที</small>
            </div>
            <button type="button" class="ep-btn" id="epItemCancel">← กลับคลังหลักฐาน</button>
          </div>

          <form class="ep-form" id="epItemForm">
            <div class="ep-grid2">
              <label class="ep-field">หมวดหมู่ผลงาน *
                <select id="epItCat">
                  ${Object.entries(CATEGORIES).map(([k, v]) => `<option value="${k}" ${it.category === k ? 'selected' : ''}>${v.icon} ${esc(v.label)}</option>`).join('')}
                </select>
              </label>
              <label class="ep-field">ระดับผลงาน / รางวัล
                <select id="epItLvl">
                  ${Object.entries(LEVELS).map(([k, v]) => `<option value="${k}" ${it.level === k ? 'selected' : ''}>${esc(v.label)}</option>`).join('')}
                </select>
              </label>
            </div>

            <label class="ep-field">ชื่อผลงาน / รางวัล / กิจกรรม *
              <input id="epItTitle" value="${esc(it.title || '')}" placeholder="เช่น ผ่านการอบรม สอวน. ชีววิทยา ค่าย 2 หรือ อาสาสมัครโรงพยาบาล" required />
            </label>

            <div class="ep-grid3">
              <label class="ep-field">หน่วยงานผู้จัด
                <input id="epItOrg" value="${esc(it.organizer || '')}" placeholder="เช่น มูลนิธิ สอวน. / คณะแพทยศาสตร์ มข." />
              </label>
              <label class="ep-field">วันที่ได้รับ / เข้าร่วม
                <input id="epItDate" type="date" value="${esc(it.event_date || '')}" />
              </label>
              <label class="ep-field">จำนวนชั่วโมงกิจกรรม (ถ้ามี)
                <input id="epItHours" type="number" min="0" step="0.5" value="${Number(it.hours || 0)}" />
              </label>
            </div>

            <div class="ep-star-box">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
                <strong style="font-size:14px;color:#351f8c">✨ โค้ชเขียน Reflection แบบ STAR (จุดตัดสินคะแนนกรรมการ!)</strong>
                <button type="button" class="ep-btn is-ai is-sm" id="epAiPolishItem">🤖 ให้น้อง Mito AI เกลาภาษาพอร์ต</button>
              </div>
              <label class="ep-field">บทบาทหน้าที่ของฉัน (Role)
                <input id="epItRole" value="${esc(it.role || '')}" placeholder="เช่น หัวหน้าโครงงาน / อาสาสมัครประสานงานผู้ป่วย / ตัวแทนศูนย์" />
              </label>
              <label class="ep-field">สิ่งที่ลงมือทำ / ปัญหาที่แก้ไข (Action)
                <textarea id="epItAction" rows="2" placeholder="เล่าสั้นๆ ว่าเราลงมือทำอะไรบ้าง หรือแก้ปัญหาอะไรในกิจกรรมนี้">${esc(it.action_taken || '')}</textarea>
              </label>
              <label class="ep-field">สิ่งที่ได้เรียนรู้และเชื่อมโยงกับคณะเป้าหมาย (Reflection)
                <textarea id="epItRef" rows="3" placeholder="ได้ทักษะหรือมุมมองอะไรที่ทำให้เราพร้อมเรียนคณะ${esc(m.fac.name)}">${esc(it.reflection || '')}</textarea>
              </label>
            </div>

            <div class="ep-grid2">
              <label class="ep-field">รูปภาพเกียรติบัตร / ภาพกิจกรรม (บีบอัดอัตโนมัติไม่ให้ PDF ใหญ่เกิน)
                <input type="file" id="epItImgFile" accept="image/*" />
                ${it.image_data_url ? `<img src="${it.image_data_url}" style="margin-top:8px;max-height:130px;border-radius:10px;border:1px solid #dfd6f7" alt="ภาพหลักฐาน" />` : '<small style="font-weight:500;color:#736a96">รองรับ JPG/PNG (บีบอัดขนาดอัตโนมัติ)</small>'}
              </label>
              <label class="ep-field">ลิงก์ผลงานเสริม (YouTube / Google Drive / Prototype → สร้าง QR Code อัตโนมัติ)
                <input id="epItLink" type="url" value="${esc(it.evidence_link || '')}" placeholder="https://drive.google.com/... หรือ https://youtu.be/..." />
                <small style="font-weight:500;color:#736a96">เมื่อนำไปจัดเล่ม 10 หน้า ระบบจะแปลงลิงก์นี้เป็น QR Code ให้กรรมการสแกนได้ทันที</small>
              </label>
            </div>

            <div style="display:flex;gap:10px;flex-wrap:wrap">
              <button type="submit" class="ep-btn is-primary">💾 บันทึกลงคลังหลักฐาน</button>
              <button type="button" class="ep-btn" id="epItemCancel2">ยกเลิก</button>
            </div>
          </form>
        </section>`;
    }

    const filtered = state.items
      .filter((x) => !vaultCatFilter || x.category === vaultCatFilter)
      .sort((a, b) => (LEVELS[b.level]?.weight || 0) - (LEVELS[a.level]?.weight || 0));

    return `
      <section class="ep-card">
        <div class="ep-card-head">
          <div>
            <h2>🗂️ คลังเก็บหลักฐานและผลงาน (${state.items.length} ชิ้น)</h2>
            <small>เก็บครบทุกอย่างตลอด ม.4–ม.6 เรียงตามระดับรางวัลอัตโนมัติ แล้วค่อยเลือกหยิบเฉพาะชิ้นที่ตรงคณะไปจัดเล่ม 10 หน้า</small>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="ep-btn" id="epSyncBioAre2">⚡ ดึงผลงาน BioAre</button>
            <button type="button" class="ep-btn is-primary" id="epAddItemBtn">+ เพิ่มผลงานใหม่</button>
          </div>
        </div>

        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button type="button" class="ep-btn is-sm ${!vaultCatFilter ? 'is-primary' : ''}" data-ep-vcat="">ทั้งหมด (${state.items.length})</button>
          ${Object.entries(CATEGORIES)
            .map(([k, v]) => {
              const cnt = state.items.filter((x) => x.category === k).length;
              return `<button type="button" class="ep-btn is-sm ${vaultCatFilter === k ? 'is-primary' : ''}" data-ep-vcat="${k}">${v.icon} ${esc(v.label)} (${cnt})</button>`;
            })
            .join('')}
        </div>

        ${
          filtered.length
            ? `<div class="ep-vault-grid">${filtered
                .map((it) => {
                  const cat = CATEGORIES[it.category] || CATEGORIES.academic;
                  const lvl = LEVELS[it.level] || LEVELS.school;
                  return `
                  <article class="ep-vitem">
                    <div class="ep-vitem-img">
                      ${it.image_data_url ? `<img src="${it.image_data_url}" alt="${esc(it.title)}" />` : `<span class="ep-vitem-ph">${cat.icon}</span>`}
                      <span class="ep-pill ep-vitem-cat">${cat.icon} ${esc(cat.label)}</span>
                      <span class="ep-pill ${lvl.cls} ep-vitem-lvl">${esc(lvl.label)}</span>
                    </div>
                    <div class="ep-vitem-body">
                      <strong>${esc(it.title)}</strong>
                      <div class="ep-vitem-meta">${esc([it.organizer, it.event_date, it.hours ? it.hours + ' ชม.' : ''].filter(Boolean).join(' · ') || 'ยังไม่ระบุหน่วยงาน')}</div>
                      ${it.reflection ? `<div class="ep-vitem-ref">“${esc(it.reflection.slice(0, 150))}${it.reflection.length > 150 ? '…' : ''}”</div>` : '<div style="font-size:12px;color:#b45309">⚠️ ยังไม่ได้เขียน Reflection (แนะนำให้เพิ่มเพื่อคะแนนกรรมการ)</div>'}
                    </div>
                    <div class="ep-vitem-foot">
                      <span style="font-size:11.5px;color:#655b8a">${it.evidence_link ? '🔗 มีลิงก์สร้าง QR' : ''}</span>
                      <div style="display:flex;gap:6px">
                        <button type="button" class="ep-btn is-sm" data-ep-edit-it="${esc(it.id)}">✏️ แก้ไข</button>
                        <button type="button" class="ep-btn is-sm is-danger" data-ep-del-it="${esc(it.id)}">ลบ</button>
                      </div>
                    </div>
                  </article>`;
                })
                .join('')}</div>`
            : `<div style="text-align:center;padding:34px 16px;color:#6a608f">ยังไม่มีผลงานในหมวดนี้ — กดปุ่ม <b>“+ เพิ่มผลงานใหม่”</b> หรือกด <button type="button" class="ep-btn is-sm" id="epLoadSample2">✨ โหลดตัวอย่างพอร์ตแพทย์</button> ได้เลยครับ</div>`
        }
      </section>
    `;
  }

  function renderAcademics(m) {
    const p = state.profile;
    const nowMs = Date.now();
    const scores = Array.isArray(p.test_scores) ? p.test_scores : [];

    return `
      <section class="ep-card">
        <div class="ep-card-head">
          <div>
            <h2>👤 ข้อมูลส่วนตัวสำหรับหน้าปกและ Profile พอร์ต</h2>
            <small>กรอกครั้งเดียว ระบบดึงไปใส่ทุกเล่มพอร์ตที่สร้างแยกตามคณะให้อัตโนมัติ</small>
          </div>
          <button type="button" class="ep-btn is-primary" id="epSaveProfBtn">💾 บันทึกข้อมูลทั้งหมด</button>
        </div>

        <div class="ep-grid3">
          <label class="ep-field">ชื่อ–นามสกุล (ภาษาไทย) *
            <input id="epPNameTh" value="${esc(p.full_name_th || '')}" placeholder="เช่น นายธนกฤต วงศ์วิทยาศาสตร์" />
          </label>
          <label class="ep-field">ชื่อ–นามสกุล (ภาษาอังกฤษ)
            <input id="epPNameEn" value="${esc(p.full_name_en || '')}" placeholder="เช่น Thanakrit Wongwitthayasat" />
          </label>
          <label class="ep-field">ชื่อเล่น
            <input id="epPNick" value="${esc(p.nickname || '')}" placeholder="เช่น ต้นกล้า" />
          </label>
        </div>

        <div class="ep-grid3">
          <label class="ep-field">โรงเรียน *
            <input id="epPSchool" value="${esc(p.school || '')}" placeholder="เช่น โรงเรียนแก่นนครวิทยาลัย" />
          </label>
          <label class="ep-field">ระดับชั้น / แผนการเรียน
            <input id="epPPlan" value="${esc(p.study_plan || '')}" placeholder="เช่น ม.6 · วิทย์–คณิต" />
          </label>
          <label class="ep-field">มหาวิทยาลัยเป้าหมายหลัก
            <input id="epPUni" value="${esc(p.target_university || '')}" placeholder="เช่น มหาวิทยาลัยขอนแก่น / จุฬาลงกรณ์มหาวิทยาลัย" />
          </label>
        </div>

        <div class="ep-grid3">
          <label class="ep-field">เบอร์โทรศัพท์ติดต่อ
            <input id="epPPhone" value="${esc(p.phone || '')}" placeholder="08x-xxx-xxxx" />
          </label>
          <label class="ep-field">อีเมลติดต่อ
            <input id="epPEmail" value="${esc(p.email || '')}" placeholder="name@email.com" />
          </label>
          <label class="ep-field">รูปถ่ายหน้าปกพอร์ต (ชุดนักเรียน/สุภาพ)
            <input type="file" id="epPAvatarFile" accept="image/*" />
          </label>
        </div>

        <label class="ep-field">ทักษะเด่นที่ตรงคณะ (คั่นด้วยเครื่องหมายจุลภาค ,)
          <input id="epPSkills" value="${esc((p.skills || []).join(', '))}" placeholder="เช่น ปฏิบัติการชีววิทยา, วิเคราะห์ข้อมูลวิจัย, IELTS 7.0, ภาวะผู้นำ" />
        </label>
      </section>

      <section class="ep-card">
        <div class="ep-card-head">
          <div>
            <h3>📊 บันทึกเกรดเฉลี่ยรายเทอม (GPAX &amp; กลุ่มสาระวิทย์–คณิต–อังกฤษ)</h3>
            <small>เฉลี่ยสะสมปัจจุบัน: <b style="color:#4f2ec2">${m.avgGpax ? m.avgGpax.toFixed(2) : 'ยังไม่มีข้อมูล'}</b> · เกณฑ์แนะนำสาย${esc(m.fac.name)} ≥ ${m.fac.minGpax.toFixed(2)}</small>
          </div>
          <button type="button" class="ep-btn is-primary is-sm" id="epSaveGpaxBtn">💾 บันทึกเกรด</button>
        </div>
        <div class="ep-tbl-wrap">
          <table class="ep-tbl">
            <thead><tr><th>ภาคเรียน</th><th>GPAX รวม</th><th>วิทยาศาสตร์</th><th>คณิตศาสตร์</th><th>ภาษาอังกฤษ</th></tr></thead>
            <tbody>
              ${(p.gpax_terms || DEFAULT_TERMS)
                .map(
                  (t, idx) => `
                <tr>
                  <td><b>${esc(t.term)}</b></td>
                  <td><input data-gpax-i="${idx}" data-gpax-k="gpax" value="${esc(t.gpax || '')}" placeholder="3.85" /></td>
                  <td><input data-gpax-i="${idx}" data-gpax-k="sci" value="${esc(t.sci || '')}" placeholder="4.00" /></td>
                  <td><input data-gpax-i="${idx}" data-gpax-k="math" value="${esc(t.math || '')}" placeholder="3.80" /></td>
                  <td><input data-gpax-i="${idx}" data-gpax-k="eng" value="${esc(t.eng || '')}" placeholder="4.00" /></td>
                </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </section>

      <section class="ep-card">
        <div class="ep-card-head">
          <div>
            <h3>🌐 คะแนนสอบภาษาอังกฤษ &amp; คะแนนวิชาการ (IELTS / TOEFL / TBAT / สอวน.)</h3>
            <small>ระบบคำนวณวันหมดอายุ 2 ปีให้อัตโนมัติสำหรับผลสอบภาษาอังกฤษและ TBAT</small>
          </div>
        </div>

        <div class="ep-grid4" style="align-items:end">
          <label class="ep-field">ชื่อการสอบ
            <input id="epTsName" list="epTsPresets" placeholder="เช่น IELTS Academic, TBAT, สอวน." />
            <datalist id="epTsPresets">
              <option value="IELTS Academic"></option><option value="TOEFL iBT"></option><option value="CU-TEP"></option>
              <option value="CMU-TEGS"></option><option value="TBAT (CU-ATC)"></option><option value="CU-AAT"></option>
              <option value="UCAT"></option><option value="สอวน. ชีววิทยา"></option><option value="สอวน. เคมี"></option><option value="สอวน. ฟิสิกส์"></option>
            </datalist>
          </label>
          <label class="ep-field">คะแนน / ผลการสอบ
            <input id="epTsScore" placeholder="เช่น Overall 6.5 หรือ ผ่านค่าย 2" />
          </label>
          <label class="ep-field">วันที่สอบ (ระบบบวกอายุ 2 ปีให้)
            <input id="epTsDate" type="date" />
          </label>
          <button type="button" class="ep-btn is-primary" id="epAddScoreBtn">+ เพิ่มผลสอบ</button>
        </div>

        ${
          scores.length
            ? `<div class="ep-tbl-wrap"><table class="ep-tbl">
                <thead><tr><th>การสอบ</th><th>คะแนน / ผลลัพธ์</th><th>วันที่สอบ</th><th>สถานะอายุผลสอบ</th><th>จัดการ</th></tr></thead>
                <tbody>${scores
                  .map((s) => {
                    let badge = '<span class="ep-pill is-ok">ไม่มีวันหมดอายุ</span>';
                    if (s.expires_at) {
                      const dLeft = Math.ceil((Date.parse(s.expires_at) - nowMs) / 86400000);
                      badge = dLeft <= 0
                        ? `<span class="ep-pill is-err">หมดอายุแล้ว (${esc(s.expires_at)})</span>`
                        : dLeft <= 120
                        ? `<span class="ep-pill is-warn">เหลือ ${dLeft} วัน (${esc(s.expires_at)})</span>`
                        : `<span class="ep-pill is-ok">ใช้ได้ถึง ${esc(s.expires_at)}</span>`;
                    }
                    return `<tr>
                      <td><b>${esc(s.test)}</b></td>
                      <td>${esc(s.score)}</td>
                      <td>${esc(s.test_date || '–')}</td>
                      <td>${badge}</td>
                      <td><button type="button" class="ep-btn is-sm is-danger" data-ep-del-ts="${esc(s.id)}">ลบ</button></td>
                    </tr>`;
                  })
                  .join('')}</tbody>
              </table></div>`
            : '<div style="font-size:13px;color:#736a96;padding:10px 0">ยังไม่มีผลสอบในระบบ — เพิ่มผลสอบ IELTS, TBAT หรือ สอวน. เพื่ออัปเดตความพร้อมได้เลยครับ</div>'
        }
      </section>
    `;
  }

  function renderSopStudio(m) {
    const p = state.profile;
    const sp = p.sop_parts || { p1: '', p2: '', p3: '', p4: '' };
    const finalTxt = String(p.sop_final || '');
    return `
      <div class="ep-grid2">
        <section class="ep-card">
          <div class="ep-card-head">
            <div>
              <h2>✍️ โครงสร้าง SOP 4 ย่อหน้ามาตรฐาน TCAS</h2>
              <small>กรอกประเด็นสั้นๆ แล้วให้น้อง Mito AI เรียบเรียงเป็น Statement of Purpose ระดับมืออาชีพให้ทันที</small>
            </div>
          </div>
          <div class="ep-form">
            <label class="ep-field">ย่อหน้า 1: จุดเริ่มต้นและแรงบันดาลใจ (Why this field?)
              <textarea id="epSop1" rows="3" placeholder="เหตุการณ์หรือประสบการณ์อะไรที่จุดประกายให้อยากเรียนสาย${esc(m.fac.name)}">${esc(sp.p1 || '')}</textarea>
            </label>
            <label class="ep-field">ย่อหน้า 2: การลงมือพิสูจน์ความตั้งใจ (What have you done?)
              <textarea id="epSop2" rows="3" placeholder="เคยเรียน ทำโครงงาน เข้าค่าย หรือทำจิตอาสาอะไรเพื่อพิสูจน์ตัวเอง">${esc(sp.p2 || '')}</textarea>
            </label>
            <label class="ep-field">ย่อหน้า 3: ทำไมต้องคณะและมหาวิทยาลัยนี้ (Why this university?)
              <textarea id="epSop3" rows="3" placeholder="จุดเด่นของหลักสูตร ${esc(p.target_university || 'มหาวิทยาลัยเป้าหมาย')} ที่ตรงกับตัวเรา">${esc(sp.p3 || '')}</textarea>
            </label>
            <label class="ep-field">ย่อหน้า 4: เป้าหมายในอนาคตหลังเรียนจบ (Future Impact)
              <textarea id="epSop4" rows="3" placeholder="อยากนำความรู้ไปสร้างประโยชน์ต่อผู้ป่วย วงการวิทยาศาสตร์ หรือสังคมอย่างไร">${esc(sp.p4 || '')}</textarea>
            </label>
            <button type="button" class="ep-btn is-ai" id="epAiDraftSop">🤖 ให้น้อง Mito AI ร่าง SOP จากข้อมูล + ผลงานในคลัง</button>
          </div>
        </section>

        <section class="ep-card">
          <div class="ep-card-head">
            <div>
              <h3>📄 ฉบับสมบูรณ์สำหรับลงเล่มพอร์ต</h3>
              <small>ความยาวแนะนำ 220–350 คำ (อ่านจบสบายตาใน 1 หน้า A4) · ปัจจุบัน ${finalTxt.trim().length} ตัวอักษร</small>
            </div>
            <button type="button" class="ep-btn is-primary is-sm" id="epSaveSopBtn">💾 บันทึก SOP</button>
          </div>
          <label class="ep-field" style="flex:1">
            <textarea id="epSopFinal" rows="16" placeholder="กดปุ่ม “ให้น้อง Mito AI ร่าง SOP” ด้านซ้าย หรือพิมพ์เรียงความของคุณที่นี่โดยตรง…">${esc(finalTxt)}</textarea>
          </label>
          <div class="ep-toast is-info">💡 เคล็ดลับกรรมการ: หลีกเลี่ยงคำกว้างๆ อย่าง “อยากช่วยเหลือสังคม” อย่างเดียว ให้ใส่รายละเอียดประสบการณ์จริงจากคลังผลงานของคุณลงไปด้วยครับ</div>
        </section>
      </div>
    `;
  }

  function renderA4PortfolioPreview(book, profile, itemsList) {
    const p = profile || state.profile;
    const allItems = itemsList || state.items;
    const fac = FACULTIES[book.faculty_key] || FACULTIES.medical;
    const selected = (book.selected_item_ids || []).map((id) => allItems.find((x) => x.id === id)).filter(Boolean);
    const acad = selected.filter((x) => ['olympiad', 'academic', 'project'].includes(x.category));
    const act = selected.filter((x) => ['camp', 'volunteer', 'leadership'].includes(x.category));
    const certs = selected.filter((x) => x.category === 'certificate');
    const thCls = `theme-${book.theme || fac.defaultTheme || 'bioare'}`;

    const terms = Array.isArray(p.gpax_terms) ? p.gpax_terms : [];
    const validGpax = terms.map((t) => parseFloat(t.gpax)).filter((n) => Number.isFinite(n) && n > 0 && n <= 4);
    const avgGpax = validGpax.length ? (validGpax.reduce((a, b) => a + b, 0) / validGpax.length).toFixed(2) : '–';
    const sopText = String(book.sop_text || p.sop_final || '').trim();

    const contentPages = [];
    // Page 1: Profile & Academics
    contentPages.push(`
      <div class="ep-a4-hdr">
        <div><span>PROFILE &amp; EDUCATION</span><h2>ประวัติส่วนตัวและผลการเรียน</h2></div>
        <strong style="color:var(--th-1);font-size:13px">${esc(book.faculty_name || fac.name)}</strong>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">
        <div class="ep-a4-box">
          <strong style="color:var(--th-1);display:block;margin-bottom:8px">ข้อมูลผู้สมัคร</strong>
          <div style="font-size:13.5px;line-height:1.75">
            <div><b>ชื่อ–นามสกุล:</b> ${esc(p.full_name_th || 'ยังไม่ระบุ')}</div>
            ${p.full_name_en ? `<div><b>Name:</b> ${esc(p.full_name_en)}</div>` : ''}
            <div><b>โรงเรียน:</b> ${esc(p.school || '–')}</div>
            <div><b>แผนการเรียน:</b> ${esc(p.study_plan || '–')}</div>
            <div><b>ติดต่อ:</b> ${esc([p.phone, p.email].filter(Boolean).join(' · ') || '–')}</div>
          </div>
        </div>
        <div class="ep-a4-box">
          <strong style="color:var(--th-1);display:block;margin-bottom:8px">ทักษะและความถนัดเด่น</strong>
          <div style="display:flex;flex-wrap:wrap;gap:6px">
            ${(p.skills || []).map((sk) => `<span style="padding:4px 10px;border-radius:999px;background:#fff;border:1px solid var(--th-line);font-size:12px;font-weight:600;color:var(--th-1)">✦ ${esc(sk)}</span>`).join('')}
          </div>
        </div>
      </div>
      ${
        book.options?.show_gpax !== false
          ? `<div class="ep-a4-box" style="background:#fff">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
                <strong style="color:var(--th-1)">ผลการเรียนสะสม (GPAX เฉลี่ย: ${avgGpax})</strong>
              </div>
              <table class="ep-tbl" style="font-size:12.5px">
                <thead><tr><th>ภาคเรียน</th><th>GPAX</th><th>วิทย์</th><th>คณิต</th><th>อังกฤษ</th></tr></thead>
                <tbody>${terms
                  .filter((t) => t.gpax || t.sci || t.math || t.eng)
                  .map((t) => `<tr><td><b>${esc(t.term)}</b></td><td><b>${esc(t.gpax || '–')}</b></td><td>${esc(t.sci || '–')}</td><td>${esc(t.math || '–')}</td><td>${esc(t.eng || '–')}</td></tr>`)
                  .join('')}</tbody>
              </table>
            </div>`
          : ''
      }
      ${
        book.options?.show_scores !== false && (p.test_scores || []).length
          ? `<div class="ep-a4-box">
              <strong style="color:var(--th-1);display:block;margin-bottom:8px">ผลสอบวัดระดับและคะแนนวิชาการ</strong>
              <div style="display:grid;gap:6px;font-size:13px">
                ${(p.test_scores || []).map((s) => `<div>• <b>${esc(s.test)}:</b> ${esc(s.score)}${s.test_date ? ` <small style="color:#6b618e">(${esc(s.test_date)})</small>` : ''}</div>`).join('')}
              </div>
            </div>`
          : ''
      }
    `);

    // Page 2: Statement of Purpose
    if (sopText) {
      contentPages.push(`
        <div class="ep-a4-hdr">
          <div><span>STATEMENT OF PURPOSE</span><h2>เหตุผลและแรงบันดาลใจในการสมัคร</h2></div>
          <strong style="color:var(--th-1);font-size:13px">${esc(book.university || p.target_university || '')}</strong>
        </div>
        <div class="ep-a4-box" style="background:#fff;padding:24px 26px;flex:1">
          <div class="ep-a4-sop">${esc(sopText)}</div>
          <div style="margin-top:28px;text-align:right;font-weight:700;color:var(--th-1)">
            ${esc(p.full_name_th || '')}<br>
            <small style="font-weight:500;color:#6c628d">${esc(p.school || '')}</small>
          </div>
        </div>
      `);
    }

    const pushItemPages = (list, engHead, thHead) => {
      for (let i = 0; i < list.length; i += 2) {
        const chunk = list.slice(i, i + 2);
        contentPages.push(`
          <div class="ep-a4-hdr">
            <div><span>${engHead}</span><h2>${thHead}</h2></div>
            <strong style="color:var(--th-1);font-size:12.5px">${i + 1}–${i + chunk.length} / ${list.length}</strong>
          </div>
          <div style="display:grid;gap:16px">
            ${chunk
              .map((it) => {
                const lvl = LEVELS[it.level] || LEVELS.school;
                const cat = CATEGORIES[it.category] || CATEGORIES.academic;
                return `
                <div class="ep-a4-item ${it.image_data_url ? '' : 'is-noimg'}">
                  ${it.image_data_url ? `<img class="ep-a4-item-img" src="${it.image_data_url}" alt="${esc(it.title)}" />` : ''}
                  <div>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:5px">
                      <span class="ep-pill">${cat.icon} ${esc(cat.label)}</span>
                      <span class="ep-pill ${lvl.cls}">${esc(lvl.label)}</span>
                      ${it.hours ? `<span class="ep-pill is-ok">${it.hours} ชม.</span>` : ''}
                    </div>
                    <strong style="font-size:15.5px;color:var(--th-1);display:block;line-height:1.35">${esc(it.title)}</strong>
                    <div style="font-size:12px;color:#675e8a;margin:3px 0 8px">${esc([it.organizer, it.event_date, it.role ? 'บทบาท: ' + it.role : ''].filter(Boolean).join(' · '))}</div>
                    ${it.action_taken ? `<div style="font-size:13px;line-height:1.55;margin-bottom:6px"><b>สิ่งที่ลงมือทำ:</b> ${esc(it.action_taken)}</div>` : ''}
                    ${it.reflection ? `<div style="font-size:13px;line-height:1.55;padding:9px 11px;border-radius:10px;background:var(--th-soft);border-left:3px solid var(--th-1)"><b>สิ่งที่ได้เรียนรู้ (Reflection):</b> ${esc(it.reflection)}</div>` : ''}
                    ${it.evidence_link ? `<div class="ep-a4-qr-mini" data-qr-url="${esc(it.evidence_link)}"><canvas></canvas><div><b>สแกนดูหลักฐานเพิ่มเติม</b><br><span style="word-break:break-all;color:#6b618e">${esc(it.evidence_link.slice(0, 48))}</span></div></div>` : ''}
                  </div>
                </div>`;
              })
              .join('')}
          </div>
        `);
      }
    };

    pushItemPages(acad, 'ACADEMIC ACHIEVEMENTS', 'ผลงานทางวิชาการ สอวน. และโครงงาน');
    pushItemPages(act, 'ACTIVITIES & VOLUNTEERING', 'กิจกรรม ค่ายวิชาชีพ และจิตอาสา');
    pushItemPages(certs, 'SELECTED CERTIFICATES', 'เกียรติบัตรคัดสรร');

    const totalContent = contentPages.length;
    const coverHtml = `
      <section class="ep-a4 ep-a4-cover ${thCls}">
        <div class="ep-a4-cov-top">
          <div>
            <div style="font-size:12px;letter-spacing:0.14em;opacity:.85;font-weight:700">TCAS ROUND 1 · OFFICIAL SUBMISSION</div>
            <strong style="font-size:18px">${esc(book.faculty_name || fac.name)}</strong>
          </div>
          <span style="padding:5px 12px;border-radius:999px;background:rgba(255,255,255,.18);font-size:12px;font-weight:700">${esc(book.university || p.target_university || 'Thailand University')}</span>
        </div>
        <div class="ep-a4-cov-mid">
          <h1>PORTFOLIO</h1>
          ${p.avatar_url ? `<img class="ep-a4-cov-photo" src="${esc(p.avatar_url)}" alt="รูปผู้สมัคร" />` : `<div class="ep-a4-cov-photo" style="display:grid;place-items:center;font-size:54px">🎓</div>`}
          <div>
            <h2>${esc(p.full_name_th || 'ชื่อ–นามสกุลผู้สมัคร')}</h2>
            ${p.full_name_en ? `<p style="font-weight:600;color:var(--th-2)">${esc(p.full_name_en)}</p>` : ''}
            <p>${esc(p.school || 'โรงเรียน')} · ${esc(p.study_plan || 'มัธยมศึกษาตอนปลาย')}</p>
          </div>
        </div>
        <div class="ep-a4-cov-bot">
          <div>
            <small style="display:block;font-size:11.5px;color:#6c628d">ยื่นสมัครเข้าศึกษาต่อ</small>
            <strong style="font-size:16px;color:var(--th-1)">${esc(book.faculty_name || fac.name)} · ${esc(book.university || p.target_university || '')}</strong>
          </div>
          ${book.options?.show_bioare_badge !== false ? '<span style="font-size:11px;color:#736a96;font-weight:700">Prepared with BioAre ePort</span>' : ''}
        </div>
      </section>
    `;

    const pagesHtml = contentPages
      .map(
        (inner, i) => `
      <section class="ep-a4 ${thCls}">
        ${inner}
        <div class="ep-a4-pnum">
          <span>${esc(p.full_name_th || 'Portfolio')} · ${esc(book.faculty_name || fac.name)}</span>
          <span>หน้าเนื้อหา ${i + 1} / ${totalContent} (ไม่รวมปก)</span>
        </div>
      </section>`
      )
      .join('');

    return `<div class="ep-a4-stack">${coverHtml}${pagesHtml}</div>`;
  }

  function renderComposer(m) {
    if (!state.books.length) {
      const defBook = {
        id: 'bk-' + Date.now(),
        name: `พอร์ตยื่น${m.fac.name} (รอบ 1)`,
        faculty_key: m.fac.key,
        university: state.profile.target_university || '',
        faculty_name: `คณะ${m.fac.name}`,
        theme: m.fac.defaultTheme || 'bioare',
        selected_item_ids: state.items.slice(0, 6).map((x) => x.id),
        sop_text: state.profile.sop_final || '',
        options: { show_gpax: true, show_scores: true, show_bioare_badge: true },
        review_status: 'draft'
      };
      state.books.push(defBook);
      activeBookId = defBook.id;
    }
    const book = state.books.find((b) => b.id === activeBookId) || state.books[0];
    activeBookId = book.id;
    const estPages = estimateBookPages(book);
    const overLimit = estPages.length > 10;

    return `
      <section class="ep-card no-print">
        <div class="ep-card-head">
          <div>
            <h2>📖 จัดเล่มพอร์ตแยกตามคณะ (คุมโควตา 10 หน้า TCAS อัตโนมัติ)</h2>
            <small>จากคลังหลักฐานเดียว สร้างพอร์ตหลายเวอร์ชันได้ เช่น เล่มแพทย์ 1 เล่ม + เล่มเภสัช 1 เล่ม ไม่หว่านแห</small>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="ep-btn" id="epNewBookBtn">+ สร้างเล่มใหม่สำหรับอีกคณะ</button>
            <button type="button" class="ep-btn is-primary" id="epPrintPdfBtn">🖨️ ส่งออก PDF (A4 พร้อมยื่น)</button>
          </div>
        </div>

        <div style="display:flex;gap:7px;flex-wrap:wrap">
          ${state.books
            .map(
              (b) => `
            <button type="button" class="ep-btn is-sm ${b.id === book.id ? 'is-primary' : ''}" data-ep-bk="${esc(b.id)}">
              📘 ${esc(b.name)} ${b.review_status === 'reviewed' ? '· ✓ ตรวจแล้ว' : b.review_status === 'submitted' ? '· ⏳ รอตรวจ' : ''}
            </button>`
            )
            .join('')}
        </div>

        <div class="ep-quota-bar ${overLimit ? 'is-over' : ''}">
          <div>
            <strong style="font-size:15px;color:${overLimit ? '#be123c' : '#065f46'}">
              ${overLimit ? `⚠️ เกินโควตา TCAS! (${estPages.length} / 10 หน้าเนื้อหา)` : `✓ ผ่านเกณฑ์ความยาว TCAS (${estPages.length} / 10 หน้าเนื้อหา · ไม่รวมหน้าปก)`}
            </strong>
            <small style="display:block;color:#574f7d">คัดเลือกเฉพาะผลงานที่ตรงกับ ${esc(book.faculty_name || m.fac.name)} ประมาณ 4–8 ชิ้นจะได้เล่มที่คมและอ่านง่ายที่สุด</small>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="ep-btn is-ok is-sm" id="epSubmitTutorBtn">👩‍🏫 ส่งให้ติวเตอร์ BioAre ตรวจพอร์ต</button>
            <button type="button" class="ep-btn is-sm" id="epTogglePrevBtn">${composerPreview ? '⚙️ กลับไปตั้งค่าเล่ม' : '👁️ ดูพรีวิว A4 เต็มเล่ม'}</button>
          </div>
        </div>

        ${
          book.review_status === 'reviewed' && book.tutor_feedback
            ? `<div class="ep-toast" style="background:#f3efff;border-color:#d4c4fb;color:#2b196d">
                <b>👩‍🏫 ความเห็นจากติวเตอร์ (${esc(book.tutor_name || 'ติวเตอร์ BioAre')}${book.tutor_score ? ` · คะแนนความพร้อม ${book.tutor_score}/100` : ''}):</b><br>
                <span style="white-space:pre-line">${esc(book.tutor_feedback)}</span>
              </div>`
            : book.review_status === 'submitted'
            ? '<div class="ep-toast is-info">⏳ ส่งเล่มพอร์ตให้ทีมติวเตอร์ BioAre ตรวจสอบแล้ว สามารถดูผลคอมเมนต์ได้ที่นี่เมื่อตรวจเสร็จครับ</div>'
            : ''
        }

        ${
          !composerPreview
            ? `<div class="ep-grid2">
                <div class="ep-form">
                  <label class="ep-field">ชื่อเล่มพอร์ต
                    <input id="epBkName" value="${esc(book.name || '')}" />
                  </label>
                  <div class="ep-grid2">
                    <label class="ep-field">คณะที่ยื่น (แสดงบนปก)
                      <input id="epBkFac" value="${esc(book.faculty_name || '')}" placeholder="เช่น คณะแพทยศาสตร์" />
                    </label>
                    <label class="ep-field">มหาวิทยาลัยที่ยื่น (แสดงบนปก)
                      <input id="epBkUni" value="${esc(book.university || '')}" placeholder="เช่น มหาวิทยาลัยขอนแก่น" />
                    </label>
                  </div>
                  <label class="ep-field">ธีมสีเล่มพอร์ต A4
                    <select id="epBkTheme">
                      <option value="bioare" ${book.theme === 'bioare' ? 'selected' : ''}>💜 BioAre Academic Violet</option>
                      <option value="medical" ${book.theme === 'medical' ? 'selected' : ''}>🩺 Medical Navy Blue</option>
                      <option value="pharmacy" ${book.theme === 'pharmacy' ? 'selected' : ''}>💊 Pharmacy Emerald Green</option>
                      <option value="science" ${book.theme === 'science' ? 'selected' : ''}>🧬 Science Teal</option>
                      <option value="engineering" ${book.theme === 'engineering' ? 'selected' : ''}>⚙️ Engineering Slate</option>
                    </select>
                  </label>
                  <div style="display:flex;gap:12px;flex-wrap:wrap;font-size:13px;font-weight:600">
                    <label><input type="checkbox" id="epBkShowGpax" ${book.options?.show_gpax !== false ? 'checked' : ''} /> แสดงตาราง GPAX</label>
                    <label><input type="checkbox" id="epBkShowScores" ${book.options?.show_scores !== false ? 'checked' : ''} /> แสดงผลสอบภาษา/วิชาการ</label>
                    <label><input type="checkbox" id="epBkShowBadge" ${book.options?.show_bioare_badge !== false ? 'checked' : ''} /> ป้าย BioAre ePort</label>
                  </div>
                  <div style="display:flex;gap:8px;flex-wrap:wrap">
                    <button type="button" class="ep-btn is-primary" id="epSaveBookBtn">💾 บันทึกการตั้งค่าเล่ม</button>
                    ${state.books.length > 1 ? '<button type="button" class="ep-btn is-danger" id="epDelBookBtn">ลบเล่มนี้</button>' : ''}
                  </div>
                </div>

                <div style="display:grid;gap:8px;align-content:start">
                  <strong style="font-size:13.5px;color:#351f8c">ติ๊กเลือกผลงานที่จะใส่ในเล่มนี้ (${(book.selected_item_ids || []).length}/${state.items.length} ชิ้น):</strong>
                  <div style="display:grid;gap:7px;max-height:300px;overflow-y:auto;padding-right:4px">
                    ${
                      state.items.length
                        ? state.items
                            .map((it) => {
                              const on = (book.selected_item_ids || []).includes(it.id);
                              const cat = CATEGORIES[it.category] || CATEGORIES.academic;
                              const lvl = LEVELS[it.level] || LEVELS.school;
                              return `<label class="ep-pick-row ${on ? 'is-on' : ''}">
                                <input type="checkbox" data-ep-bk-it="${esc(it.id)}" ${on ? 'checked' : ''} />
                                <div style="min-width:0;flex:1">
                                  <strong style="font-size:13px;display:block">${cat.icon} ${esc(it.title)}</strong>
                                  <small style="font-size:11.5px;color:#6c628d">${esc(lvl.label)}${it.reflection ? ' · มี Reflection ✓' : ''}</small>
                                </div>
                              </label>`;
                            })
                            .join('')
                        : '<div style="font-size:13px;color:#736a96">ยังไม่มีผลงานในคลัง — ไปเพิ่มในแท็บ “คลังเก็บหลักฐาน” ก่อนครับ</div>'
                    }
                  </div>
                </div>
              </div>`
            : ''
        }
      </section>

      ${renderA4PortfolioPreview(book)}
    `;
  }

  function renderTutorReviewTab() {
    if (reviewingBook) {
      const b = reviewingBook;
      return `
        <section class="ep-card no-print">
          <div class="ep-card-head">
            <div>
              <h2>👩‍🏫 ตรวจพอร์ตของ ${esc(b.user_name || b.profile?.full_name_th || 'นักเรียน')} — ${esc(b.name)}</h2>
              <small>คณะเป้าหมาย: ${esc(b.faculty_name || '')} · ${esc(b.university || '')}</small>
            </div>
            <button type="button" class="ep-btn" id="epTutBack">← กลับรายการรอตรวจ</button>
          </div>
          <div class="ep-grid2">
            <label class="ep-field">คะแนนความพร้อมพอร์ต (0–100)
              <input id="epTutScore" type="number" min="0" max="100" value="${Number(b.tutor_score || 85)}" />
            </label>
            <label class="ep-field">ชื่อติวเตอร์ผู้ตรวจ
              <input id="epTutName" value="${esc(b.tutor_name || authUser?.user_metadata?.nickname || 'ครูพี่อาร์')}" />
            </label>
          </div>
          <label class="ep-field">คำแนะนำและจุดที่ควรปรับปรุงก่อนยื่นจริง
            <textarea id="epTutFb" rows="4" placeholder="เช่น โครงสร้าง 10 หน้าชัดเจนมาก แนะนำเพิ่ม Reflection ตรงกิจกรรมจิตอาสาอีก 1 ประโยคให้เชื่อมกับคณะแพทย์…">${esc(b.tutor_feedback || '')}</textarea>
          </label>
          <button type="button" class="ep-btn is-primary" id="epTutSaveFb" style="width:fit-content">✓ ส่งผลการตรวจพอร์ตให้นักเรียน</button>
        </section>
        ${renderA4PortfolioPreview(b, b.profile, b.items)}
      `;
    }
    return `
      <section class="ep-card">
        <div class="ep-card-head">
          <div>
            <h2>👩‍🏫 คิวตรวจพอร์ตนักเรียน BioAre (${tutorBooks.length} เล่ม)</h2>
            <small>เปิดดูเล่มพอร์ต A4 จริงของนักเรียน ให้คะแนนความพร้อม และคอมเมนต์คำแนะนำได้โดยตรง</small>
          </div>
          <button type="button" class="ep-btn is-sm" id="epTutReload">↻ รีเฟรชคิว</button>
        </div>
        ${
          tutorBooks.length
            ? `<div style="display:grid;gap:10px">${tutorBooks
                .map(
                  (b) => `
                <div class="ep-check-row ${b.review_status === 'reviewed' ? 'is-done' : ''}">
                  <div class="ep-check-l">
                    <span class="ep-check-ic">${b.review_status === 'reviewed' ? '✓' : '📋'}</span>
                    <div>
                      <strong>${esc(b.user_name || b.profile?.full_name_th || 'นักเรียน')} · ${esc(b.name)}</strong>
                      <small>${esc(b.faculty_name || '')} ${esc(b.university || '')} · ${(b.selected_item_ids || []).length} ผลงาน ${b.tutor_score ? `· คะแนน ${b.tutor_score}/100` : ''}</small>
                    </div>
                  </div>
                  <button type="button" class="ep-btn is-primary is-sm" data-ep-open-rev="${esc(b.id)}">👁️ เปิดตรวจพอร์ต →</button>
                </div>`
                )
                .join('')}</div>`
            : '<div style="text-align:center;padding:28px;color:#736a96">ยังไม่มีเล่มพอร์ตที่ส่งเข้ามาตรวจ — ลองกดปุ่ม “👩‍🏫 ส่งให้ติวเตอร์ BioAre ตรวจพอร์ต” ในแท็บจัดเล่ม 10 หน้า เพื่อทดสอบได้เลยครับ!</div>'
        }
      </section>
    `;
  }

  function hydratePreviewQrCodes() {
    if (!window.BioExamPass30?.drawQrToCanvas) return;
    app.querySelectorAll('[data-qr-url]').forEach((box) => {
      const url = box.getAttribute('data-qr-url');
      const cv = box.querySelector('canvas');
      if (url && cv) {
        try { window.BioExamPass30.drawQrToCanvas(cv, url); } catch {}
      }
    });
  }

  // ================= MAIN RENDER & EVENT BINDINGS =================
  function render() {
    const m = calcMetrics();
    const book = state.books.find((b) => b.id === activeBookId) || state.books[0];
    const bookPages = book ? estimateBookPages(book).length : 0;

    app.innerHTML = `
      <section class="ep-hero no-print">
        <div class="ep-hero-copy">
          <span class="ep-hero-kicker">✦ BIOARE ePORT PREPARE · TCAS ROUND 1</span>
          <h1>สตูดิโอเตรียมและจัดเล่ม Portfolio 10 หน้า</h1>
          <p>สะสมเกียรติบัตร–โครงงาน–ชั่วโมงจิตอาสาตลอด ม.4–ม.6 เช็กความพร้อมตามคณะเป้าหมาย ให้น้อง Mito AI ช่วยเขียน SOP &amp; Reflection และส่งออก PDF A4 พร้อมให้ติวเตอร์ BioAre ตรวจ</p>
          <div class="ep-hero-actions">
            <button type="button" class="ep-btn is-glass" data-ep-tab="vault">+ เพิ่มผลงานเข้าคลัง</button>
            <button type="button" class="ep-btn is-glass" data-ep-tab="composer">📖 จัดเล่ม 10 หน้า &amp; PDF</button>
            ${!authUser ? `<a class="ep-btn is-glass" href="../register/index.html?view=login&return=${encodeURIComponent(location.href)}">เข้าสู่ระบบเพื่อซิงก์คลาวด์ →</a>` : ''}
          </div>
        </div>
        <div class="ep-hero-ring" style="--pct:${m.readinessPct}%">
          <div class="ep-hero-ring-in">
            <strong>${m.readinessPct}%</strong>
            <small>ความพร้อม</small>
          </div>
        </div>
      </section>

      ${toastMsg ? `<div class="ep-toast no-print ${toastTone === 'err' ? 'is-err' : toastTone === 'info' ? 'is-info' : ''}">${esc(toastMsg)}</div>` : ''}

      <nav class="ep-tabs no-print" role="tablist">
        <button type="button" class="ep-nav-btn ${activeTab === 'dashboard' ? 'is-on' : ''}" data-ep-tab="dashboard">🎯 ภาพรวม &amp; ความพร้อม</button>
        <button type="button" class="ep-nav-btn ${activeTab === 'vault' ? 'is-on' : ''}" data-ep-tab="vault">🗂️ คลังเก็บหลักฐาน <span class="ep-nav-cnt">${state.items.length}</span></button>
        <button type="button" class="ep-nav-btn ${activeTab === 'academics' ? 'is-on' : ''}" data-ep-tab="academics">📊 เกรด &amp; คะแนนสอบ</button>
        <button type="button" class="ep-nav-btn ${activeTab === 'sop' ? 'is-on' : ''}" data-ep-tab="sop">✍️ เขียน SOP + AI</button>
        <button type="button" class="ep-nav-btn ${activeTab === 'composer' ? 'is-on' : ''}" data-ep-tab="composer">📖 จัดเล่ม 10 หน้า <span class="ep-nav-cnt">${bookPages}/10</span></button>
        ${isStaff || window.BIOARE_LOCAL_MODE ? `<button type="button" class="ep-nav-btn ${activeTab === 'tutor' ? 'is-on' : ''}" data-ep-tab="tutor">👩‍🏫 ตรวจพอร์ตติวเตอร์ <span class="ep-nav-cnt">${tutorBooks.length}</span></button>` : ''}
      </nav>

      ${
        activeTab === 'dashboard'
          ? renderDashboard(m)
          : activeTab === 'vault'
          ? renderVault(m)
          : activeTab === 'academics'
          ? renderAcademics(m)
          : activeTab === 'sop'
          ? renderSopStudio(m)
          : activeTab === 'tutor'
          ? renderTutorReviewTab()
          : renderComposer(m)
      }
    `;

    bindEvents(m);
    if (activeTab === 'composer' || (activeTab === 'tutor' && reviewingBook)) {
      hydratePreviewQrCodes();
    }
  }

  function bindEvents(m) {
    app.querySelectorAll('[data-ep-tab]').forEach((b) => {
      b.onclick = async () => {
        activeTab = b.dataset.epTab;
        editingItem = null;
        if (activeTab === 'tutor') await loadTutorQueue();
        render();
      };
    });
    app.querySelectorAll('[data-ep-go]').forEach((b) => {
      b.onclick = () => { activeTab = b.dataset.epGo; render(); };
    });

    // Dashboard bindings
    app.querySelector('#epLoadSample')?.addEventListener('click', loadSamplePortfolio);
    app.querySelector('#epLoadSample2')?.addEventListener('click', loadSamplePortfolio);
    app.querySelector('#epSyncBioAre')?.addEventListener('click', importBioAreAchievement);
    app.querySelector('#epSyncBioAre2')?.addEventListener('click', importBioAreAchievement);
    app.querySelectorAll('[data-ep-fac]').forEach((b) => {
      b.onclick = () => {
        state.profile.faculty_key = b.dataset.epFac;
        syncProfileCloud();
        render();
      };
    });
    app.querySelectorAll('[data-ep-doc]').forEach((cb) => {
      cb.onchange = () => {
        state.profile.docs_checked = state.profile.docs_checked || {};
        state.profile.docs_checked[cb.dataset.epDoc] = cb.checked;
        syncProfileCloud();
        render();
      };
    });

    // Vault bindings
    app.querySelectorAll('[data-ep-vcat]').forEach((b) => {
      b.onclick = () => { vaultCatFilter = b.dataset.epVcat; render(); };
    });
    app.querySelector('#epAddItemBtn')?.addEventListener('click', () => {
      editingItem = { id: 'it-' + Date.now(), category: vaultCatFilter || 'academic', level: 'school', title: '', organizer: '', event_date: '', hours: 0, role: '', action_taken: '', reflection: '', image_data_url: '', evidence_link: '' };
      render();
    });
    app.querySelectorAll('[data-ep-edit-it]').forEach((b) => {
      b.onclick = () => {
        const found = state.items.find((x) => x.id === b.dataset.epEditIt);
        if (found) { editingItem = JSON.parse(JSON.stringify(found)); render(); }
      };
    });
    app.querySelectorAll('[data-ep-del-it]').forEach((b) => {
      b.onclick = async () => {
        if (!confirm('ลบผลงานนี้ออกจากคลังหลักฐาน?')) return;
        await deleteItemCloud(b.dataset.epDelIt);
        showToast('ลบผลงานเรียบร้อยแล้ว', 'info');
      };
    });
    app.querySelector('#epItemCancel')?.addEventListener('click', () => { editingItem = null; render(); });
    app.querySelector('#epItemCancel2')?.addEventListener('click', () => { editingItem = null; render(); });
    app.querySelector('#epItImgFile')?.addEventListener('change', async (ev) => {
      const f = ev.target.files?.[0];
      if (!f || !editingItem) return;
      try {
        editingItem.image_data_url = await compressImageFile(f, 880);
        editingItem.title = app.querySelector('#epItTitle')?.value || editingItem.title;
        editingItem.organizer = app.querySelector('#epItOrg')?.value || editingItem.organizer;
        editingItem.event_date = app.querySelector('#epItDate')?.value || editingItem.event_date;
        editingItem.hours = Number(app.querySelector('#epItHours')?.value || 0);
        editingItem.role = app.querySelector('#epItRole')?.value || editingItem.role;
        editingItem.action_taken = app.querySelector('#epItAction')?.value || editingItem.action_taken;
        editingItem.reflection = app.querySelector('#epItRef')?.value || editingItem.reflection;
        editingItem.evidence_link = app.querySelector('#epItLink')?.value || editingItem.evidence_link;
        render();
      } catch (e) { showToast(e.message, 'err'); }
    });
    app.querySelector('#epAiPolishItem')?.addEventListener('click', async (ev) => {
      const btn = ev.currentTarget;
      btn.disabled = true;
      btn.textContent = '🤖 น้อง Mito AI กำลังเกลาภาษา…';
      try {
        const res = await apiFetch('/api/eport/ai-polish', {
          method: 'POST',
          body: JSON.stringify({
            mode: 'reflection',
            faculty_name: m.fac.name,
            title: app.querySelector('#epItTitle')?.value || '',
            role: app.querySelector('#epItRole')?.value || '',
            action_taken: app.querySelector('#epItAction')?.value || '',
            reflection: app.querySelector('#epItRef')?.value || ''
          })
        });
        const refEl = app.querySelector('#epItRef');
        if (refEl && res.text) refEl.value = res.text;
        btn.disabled = false;
        btn.textContent = '✓ เกลาเรียบร้อย (กดอีกครั้งเพื่อปรับใหม่)';
      } catch (err) {
        btn.disabled = false;
        btn.textContent = '🤖 ให้น้อง Mito AI เกลาภาษาพอร์ต';
        showToast(err.message, 'err');
      }
    });
    app.querySelector('#epItemForm')?.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      if (!editingItem) return;
      const rec = {
        ...editingItem,
        category: app.querySelector('#epItCat').value,
        level: app.querySelector('#epItLvl').value,
        title: app.querySelector('#epItTitle').value.trim(),
        organizer: app.querySelector('#epItOrg').value.trim(),
        event_date: app.querySelector('#epItDate').value,
        hours: Number(app.querySelector('#epItHours').value || 0),
        role: app.querySelector('#epItRole').value.trim(),
        action_taken: app.querySelector('#epItAction').value.trim(),
        reflection: app.querySelector('#epItRef').value.trim(),
        evidence_link: app.querySelector('#epItLink').value.trim()
      };
      if (!rec.title) return showToast('กรุณาระบุชื่อผลงาน', 'err');
      await saveItemCloud(rec);
      editingItem = null;
      showToast('✓ บันทึกผลงานลงคลังหลักฐานเรียบร้อยแล้ว!');
    });

    // Academics & Profile bindings
    const collectProfile = () => {
      state.profile.full_name_th = app.querySelector('#epPNameTh')?.value.trim() ?? state.profile.full_name_th;
      state.profile.full_name_en = app.querySelector('#epPNameEn')?.value.trim() ?? state.profile.full_name_en;
      state.profile.nickname = app.querySelector('#epPNick')?.value.trim() ?? state.profile.nickname;
      state.profile.school = app.querySelector('#epPSchool')?.value.trim() ?? state.profile.school;
      state.profile.study_plan = app.querySelector('#epPPlan')?.value.trim() ?? state.profile.study_plan;
      state.profile.target_university = app.querySelector('#epPUni')?.value.trim() ?? state.profile.target_university;
      state.profile.phone = app.querySelector('#epPPhone')?.value.trim() ?? state.profile.phone;
      state.profile.email = app.querySelector('#epPEmail')?.value.trim() ?? state.profile.email;
      const skRaw = app.querySelector('#epPSkills')?.value;
      if (skRaw !== undefined) state.profile.skills = skRaw.split(',').map((x) => x.trim()).filter(Boolean);
      app.querySelectorAll('[data-gpax-i]').forEach((inp) => {
        const i = Number(inp.dataset.gpaxI);
        const k = inp.dataset.gpaxK;
        if (state.profile.gpax_terms?.[i]) state.profile.gpax_terms[i][k] = inp.value.trim();
      });
    };
    app.querySelector('#epSaveProfBtn')?.addEventListener('click', async () => {
      collectProfile();
      await syncProfileCloud();
      showToast('✓ บันทึกข้อมูลส่วนตัวและเกรดเรียบร้อยแล้ว');
    });
    app.querySelector('#epSaveGpaxBtn')?.addEventListener('click', async () => {
      collectProfile();
      await syncProfileCloud();
      showToast('✓ อัปเดตเกรด GPAX และกราฟพัฒนาการแล้ว');
    });
    app.querySelector('#epPAvatarFile')?.addEventListener('change', async (ev) => {
      const f = ev.target.files?.[0];
      if (!f) return;
      try {
        collectProfile();
        state.profile.avatar_url = await compressImageFile(f, 520);
        await syncProfileCloud();
        showToast('✓ อัปโหลดรูปถ่ายหน้าปกพอร์ตเรียบร้อยแล้ว');
      } catch (e) { showToast(e.message, 'err'); }
    });
    app.querySelector('#epAddScoreBtn')?.addEventListener('click', async () => {
      collectProfile();
      const test = String(app.querySelector('#epTsName')?.value || '').trim();
      const score = String(app.querySelector('#epTsScore')?.value || '').trim();
      const test_date = String(app.querySelector('#epTsDate')?.value || '').trim();
      if (!test || !score) return showToast('กรุณากรอกชื่อการสอบและคะแนนครับ', 'err');
      let expires_at = '';
      if (test_date && /ielts|toefl|cu-tep|cmu-tegs|mu-elt|tbat|cu-aat|tu-get|ucat/i.test(test)) {
        const d = new Date(test_date);
        if (!isNaN(d.getTime())) { d.setFullYear(d.getFullYear() + 2); expires_at = d.toISOString().slice(0, 10); }
      }
      state.profile.test_scores = state.profile.test_scores || [];
      state.profile.test_scores.push({ id: 'ts-' + Date.now(), test, score, test_date, expires_at });
      await syncProfileCloud();
      showToast('✓ เพิ่มผลสอบเข้าคลังเรียบร้อยแล้ว');
    });
    app.querySelectorAll('[data-ep-del-ts]').forEach((b) => {
      b.onclick = async () => {
        state.profile.test_scores = (state.profile.test_scores || []).filter((x) => x.id !== b.dataset.epDelTs);
        await syncProfileCloud();
        render();
      };
    });

    // SOP Studio bindings
    app.querySelector('#epAiDraftSop')?.addEventListener('click', async (ev) => {
      const btn = ev.currentTarget;
      btn.disabled = true;
      btn.textContent = '🤖 น้อง Mito AI กำลังเรียบเรียง SOP 4 ย่อหน้า…';
      state.profile.sop_parts = {
        p1: app.querySelector('#epSop1')?.value || '',
        p2: app.querySelector('#epSop2')?.value || '',
        p3: app.querySelector('#epSop3')?.value || '',
        p4: app.querySelector('#epSop4')?.value || ''
      };
      try {
        const res = await apiFetch('/api/eport/ai-polish', {
          method: 'POST',
          body: JSON.stringify({
            mode: 'sop',
            faculty_name: `คณะ${m.fac.name}`,
            university: state.profile.target_university || '',
            ...state.profile.sop_parts,
            highlights: state.items.slice(0, 4).map((x) => x.title)
          })
        });
        if (res.text) {
          state.profile.sop_final = res.text;
          await syncProfileCloud();
          showToast('✨ น้อง Mito AI ร่าง SOP 4 ย่อหน้าเสร็จเรียบร้อย! ปรับแก้เพิ่มเติมได้เลยครับ');
        }
      } catch (err) {
        btn.disabled = false;
        showToast(err.message, 'err');
      }
    });
    app.querySelector('#epSaveSopBtn')?.addEventListener('click', async () => {
      state.profile.sop_parts = {
        p1: app.querySelector('#epSop1')?.value || '',
        p2: app.querySelector('#epSop2')?.value || '',
        p3: app.querySelector('#epSop3')?.value || '',
        p4: app.querySelector('#epSop4')?.value || ''
      };
      state.profile.sop_final = app.querySelector('#epSopFinal')?.value || '';
      await syncProfileCloud();
      showToast('✓ บันทึก Statement of Purpose เรียบร้อยแล้ว');
    });

    // Composer bindings
    const curBook = () => state.books.find((b) => b.id === activeBookId) || state.books[0];
    const syncBookFields = () => {
      const bk = curBook();
      if (!bk) return null;
      if (app.querySelector('#epBkName')) bk.name = app.querySelector('#epBkName').value.trim() || bk.name;
      if (app.querySelector('#epBkFac')) bk.faculty_name = app.querySelector('#epBkFac').value.trim();
      if (app.querySelector('#epBkUni')) bk.university = app.querySelector('#epBkUni').value.trim();
      if (app.querySelector('#epBkTheme')) bk.theme = app.querySelector('#epBkTheme').value;
      bk.options = {
        show_gpax: app.querySelector('#epBkShowGpax') ? app.querySelector('#epBkShowGpax').checked : bk.options?.show_gpax !== false,
        show_scores: app.querySelector('#epBkShowScores') ? app.querySelector('#epBkShowScores').checked : bk.options?.show_scores !== false,
        show_bioare_badge: app.querySelector('#epBkShowBadge') ? app.querySelector('#epBkShowBadge').checked : bk.options?.show_bioare_badge !== false
      };
      bk.sop_text = state.profile.sop_final || bk.sop_text || '';
      return bk;
    };
    app.querySelectorAll('[data-ep-bk]').forEach((b) => {
      b.onclick = () => { activeBookId = b.dataset.epBk; render(); };
    });
    app.querySelector('#epNewBookBtn')?.addEventListener('click', async () => {
      const name = prompt('ตั้งชื่อเล่มพอร์ตใหม่ (เช่น พอร์ตเภสัช ม.อุบลฯ รอบ 1):', `พอร์ตยื่น${m.fac.name} (ชุดที่ ${state.books.length + 1})`);
      if (!name) return;
      const nb = {
        id: 'bk-' + Date.now(),
        name: name.trim(),
        faculty_key: m.fac.key,
        university: state.profile.target_university || '',
        faculty_name: `คณะ${m.fac.name}`,
        theme: m.fac.defaultTheme || 'bioare',
        selected_item_ids: state.items.slice(0, 6).map((x) => x.id),
        sop_text: state.profile.sop_final || '',
        options: { show_gpax: true, show_scores: true, show_bioare_badge: true },
        review_status: 'draft'
      };
      activeBookId = nb.id;
      await saveBookCloud(nb, false);
      showToast(`✓ สร้างเล่มใหม่ “${nb.name}” เรียบร้อยแล้ว`);
    });
    app.querySelector('#epSaveBookBtn')?.addEventListener('click', async () => {
      const bk = syncBookFields();
      if (bk) { await saveBookCloud(bk, false); showToast('✓ บันทึกเล่มพอร์ตเรียบร้อยแล้ว'); }
    });
    app.querySelector('#epDelBookBtn')?.addEventListener('click', async () => {
      const bk = curBook();
      if (!bk || !confirm(`ลบเล่มพอร์ต "${bk.name}"?`)) return;
      await deleteBookCloud(bk.id);
      activeBookId = state.books[0]?.id || '';
      showToast('ลบเล่มพอร์ตแล้ว', 'info');
    });
    app.querySelectorAll('[data-ep-bk-it]').forEach((cb) => {
      cb.onchange = async () => {
        const bk = syncBookFields();
        if (!bk) return;
        const id = cb.dataset.epBkIt;
        const set = new Set(bk.selected_item_ids || []);
        if (cb.checked) set.add(id); else set.delete(id);
        bk.selected_item_ids = [...set];
        await saveBookCloud(bk, false);
        render();
      };
    });
    app.querySelector('#epTogglePrevBtn')?.addEventListener('click', () => {
      syncBookFields();
      composerPreview = !composerPreview;
      render();
    });
    app.querySelector('#epPrintPdfBtn')?.addEventListener('click', () => {
      syncBookFields();
      window.print();
    });
    app.querySelector('#epSubmitTutorBtn')?.addEventListener('click', async () => {
      const bk = syncBookFields();
      if (!bk) return;
      await saveBookCloud(bk, true);
      if (isStaff || window.BIOARE_LOCAL_MODE) await loadTutorQueue();
      showToast('✓ ส่งเล่มพอร์ตให้ทีมติวเตอร์ BioAre ตรวจเรียบร้อยแล้ว! (ติวเตอร์สามารถเปิดตรวจได้ทันทีในแท็บ 👩‍🏫 ตรวจพอร์ตติวเตอร์)');
    });

    // Tutor Review bindings
    app.querySelector('#epTutReload')?.addEventListener('click', async () => { await loadTutorQueue(); render(); });
    app.querySelectorAll('[data-ep-open-rev]').forEach((b) => {
      b.onclick = () => { reviewingBook = tutorBooks.find((x) => x.id === b.dataset.epOpenRev) || null; render(); };
    });
    app.querySelector('#epTutBack')?.addEventListener('click', () => { reviewingBook = null; render(); });
    app.querySelector('#epTutSaveFb')?.addEventListener('click', async () => {
      if (!reviewingBook) return;
      const score = Number(app.querySelector('#epTutScore')?.value || 0);
      const feedback = String(app.querySelector('#epTutFb')?.value || '').trim();
      const tutor_name = String(app.querySelector('#epTutName')?.value || 'ติวเตอร์ BioAre').trim();
      try {
        await apiFetch('/api/eport/admin/review', {
          method: 'POST',
          body: JSON.stringify({ book_id: reviewingBook.id, score, feedback, tutor_name })
        });
        // Update local state too if reviewing own demo book
        const localBk = state.books.find((x) => x.id === reviewingBook.id);
        if (localBk) { localBk.review_status = 'reviewed'; localBk.tutor_score = score; localBk.tutor_feedback = feedback; localBk.tutor_name = tutor_name; saveLocal(); }
        reviewingBook = null;
        await loadTutorQueue();
        showToast('✓ บันทึกและส่งผลการตรวจพอร์ตให้นักเรียนเรียบร้อยแล้ว!');
      } catch (err) { showToast(err.message, 'err'); }
    });
  }

  async function loadTutorQueue() {
    try {
      const res = await apiFetch('/api/eport/admin/reviews');
      tutorBooks = Array.isArray(res.books) ? res.books : [];
    } catch { tutorBooks = []; }
  }

  async function boot() {
    loadLocal();
    const qs = new URLSearchParams(location.search);
    if (qs.get('mode') === 'tutor') activeTab = 'tutor';

    try {
      const client = sb();
      if (client?.auth) {
        const { data } = await client.auth.getSession();
        authUser = data?.session?.user || null;
        accessToken = data?.session?.access_token || '';
      }
    } catch {}

    if (authUser) {
      const meta = authUser.user_metadata || {};
      const nick = meta.nickname || meta.full_name || meta.name || authUser.email || 'สมาชิก BioAre';
      const av = meta.avatar_url || '../website/assets/welcome.webp';
      if (!state.profile.full_name_th && (meta.full_name || meta.name)) state.profile.full_name_th = meta.full_name || meta.name;
      if (!state.profile.nickname && meta.nickname) state.profile.nickname = meta.nickname;
      if (!state.profile.email && authUser.email) state.profile.email = authUser.email;

      userBar.innerHTML = `
        <a class="ep-user-pill" href="../register/index.html#dashboard"><img src="${esc(av)}" alt="" onerror="this.src='../website/assets/welcome.webp'" /><span>${esc(nick)}</span></a>
        <a class="ep-hdr-btn" href="../exam/index.html">คลังข้อสอบ</a>
        <a class="ep-hdr-btn" href="../register/index.html#dashboard">ห้องเรียน ↗</a>`;

      try {
        const cloud = await apiFetch('/api/eport/state');
        if (cloud.ok) {
          isStaff = Boolean(cloud.is_staff);
          if (cloud.bioare_stats) bioareStats = cloud.bioare_stats;
          if (cloud.profile && Object.keys(cloud.profile).length) state.profile = { ...state.profile, ...cloud.profile };
          if (Array.isArray(cloud.items) && cloud.items.length) state.items = cloud.items;
          if (Array.isArray(cloud.books) && cloud.books.length) state.books = cloud.books;
          saveLocal();
        }
      } catch {}
    } else {
      userBar.innerHTML = `
        <a class="ep-hdr-btn" href="../exam/index.html">คลังข้อสอบ</a>
        <a class="ep-hdr-btn is-primary" href="../register/index.html?view=login&return=${encodeURIComponent(location.href)}">เข้าสู่ระบบ / LINE</a>`;
    }

    if (isStaff || window.BIOARE_LOCAL_MODE) await loadTutorQueue();
    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
