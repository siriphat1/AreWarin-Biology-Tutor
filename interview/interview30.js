/* ============================================================================
   BioAre Interview & MMI Voice Studio (v30.119)
   - Dual-Engine Natural Voice TTS (Gemini AI TTS -> Auto Web Speech fallback)
   - Live Mic Speech-to-Text Answer Dictation (th-TH / en-US) + MMI Timer
   - Multi-Source Auto-Aggregated Question Bank (Faculty × University × Project)
   - 1-on-1 Portfolio Personalization (auto-links student's BioAre ePort folders!)
   - Co-Thinking Hint (STAR) + 4-Dim Evaluation + Regenerate + Follow-up Probe
   - Quota: 3 Free Questions / Day · Unlimited for Exam Pass & Active Courses
   ============================================================================ */
(() => {
  'use strict';

  const GUEST_KEY = 'bioare_interview_guest_v1';
  const EPORT_PREFIX = 'bioare_eport_v30_';
  const app = document.getElementById('ivApp');
  const userBar = document.getElementById('ivUserBar');

  const esc = (v) =>
    String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const apiBase = () =>
    String(window.BIOARE_EXAM_API || window.BIOARE_CONFIG?.EXAM_API_URL || 'https://bioare-exam-api.arewarin-biology.workers.dev').replace(/\/+$/, '');
  const sb = () => window.AreWarinAPI?.sb || window.sb || null;

  const ICO = {
    mic: '<svg class="iv-ico" viewBox="0 0 24 24"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>',
    vol: '<svg class="iv-ico" viewBox="0 0 24 24"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>',
    stop: '<svg class="iv-ico" viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>',
    sparkle: '<svg class="iv-ico" viewBox="0 0 24 24"><path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/></svg>',
    bulb: '<svg class="iv-ico" viewBox="0 0 24 24"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.1V17h6v-.2c0-.8.4-1.6 1-2.1A7 7 0 0 0 12 2z"/></svg>',
    refresh: '<svg class="iv-ico" viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-2.6-6.4L21 8"/><path d="M21 3v5h-5"/></svg>',
    clock: '<svg class="iv-ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/></svg>',
    folder: '<svg class="iv-ico" viewBox="0 0 24 24"><path d="M3 7a2 2 0 0 1 2-2h4.6a2 2 0 0 1 1.5.7L12.7 7H19a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z"/></svg>',
    flame: '<svg class="iv-ico" viewBox="0 0 24 24"><path d="M12 2c1.5 3 4 5 4 9a6 6 0 1 1-12 0c0-2.5 1.2-4.8 3-6.5.5 2 2 3 2.5 3C9.5 5.5 10.5 3.5 12 2z"/></svg>',
    check: '<svg class="iv-ico" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>',
    send: '<svg class="iv-ico" viewBox="0 0 24 24"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>',
    user: '<svg class="iv-ico" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>',
    crown: '<svg class="iv-ico" viewBox="0 0 24 24"><path d="m2 7 5 4 5-7 5 7 5-4-2 12H4L2 7z"/></svg>'
  };

  const FACULTIES = [
    'คณะแพทยศาสตร์',
    'คณะทันตแพทยศาสตร์',
    'คณะเภสัชศาสตร์',
    'คณะสัตวแพทยศาสตร์',
    'คณะพยาบาลศาสตร์',
    'คณะสหเวชศาสตร์ / เทคนิคการแพทย์',
    'คณะวิศวกรรมศาสตร์',
    'คณะวิทยาศาสตร์ / ชีวเคมี'
  ];

  const UNIS = [
    { name: 'มหาวิทยาลัยขอนแก่น', short: 'ม.ขอนแก่น', logo: '../website/uni-logos/kku.svg' },
    { name: 'จุฬาลงกรณ์มหาวิทยาลัย', short: 'จุฬาฯ', logo: '../website/uni-logos/cu.svg' },
    { name: 'มหาวิทยาลัยมหิดล', short: 'มหิดล', logo: '../website/uni-logos/mu.svg' },
    { name: 'มหาวิทยาลัยเชียงใหม่', short: 'มช.', logo: '../website/uni-logos/cmu.svg' },
    { name: 'มหาวิทยาลัยธรรมศาสตร์', short: 'มธ.', logo: '../website/uni-logos/tu.svg' },
    { name: 'มหาวิทยาลัยเกษตรศาสตร์', short: 'ม.เกษตรฯ', logo: '../website/uni-logos/ku.png' },
    { name: 'มหาวิทยาลัยศรีนครินทรวิโรฒ', short: 'มศว', logo: '../website/uni-logos/swu.svg' },
    { name: 'สถาบันเทคโนโลยีพระจอมเกล้าเจ้าคุณทหารลาดกระบัง', short: 'สจล.', logo: '../website/uni-logos/kmitl.svg' },
    { name: 'มหาวิทยาลัยสงขลานครินทร์', short: 'ม.อ.', logo: '../website/uni-logos/psu.svg' },
    { name: 'มหาวิทยาลัยศิลปากร', short: 'ศิลปากร', logo: '../website/uni-logos/su.svg' }
  ];

  function getMajorsClient(faculty, university) {
    const f = String(faculty || '');
    const u = String(university || '');
    const isKKU = /ขอนแก่น|kku/i.test(u);
    if (/ทันต|dent/i.test(f)) return ['สาขาวิชาทันตแพทยศาสตร์ (ท.บ.)'];
    if (/สัตว|vet/i.test(f)) return ['สาขาวิชาสัตวแพทยศาสตร์ (สพ.บ.)'];
    if (/เภสัช|pharm/i.test(f)) return ['สาขาวิชาบริบาลทางเภสัชกรรม', 'สาขาวิชาเภสัชกรรมอุตสาหการ'];
    if (/พยาบาล|nurs/i.test(f)) return ['สาขาวิชาพยาบาลศาสตร์ (พย.บ.)'];
    if (/สหเวช|เทคนิคการแพทย์|กายภาพ/i.test(f)) return ['สาขาวิชาเทคนิคการแพทย์', 'สาขาวิชากายภาพบำบัด', 'สาขาวิชารังสีเทคนิค'];
    if (/วิศว|eng/i.test(f)) return ['สาขาวิชาวิศวกรรมคอมพิวเตอร์', 'สาขาวิชาวิศวกรรมไฟฟ้า', 'สาขาวิชาวิศวกรรมเครื่องกล', 'สาขาวิชาวิศวกรรมโยธา'];
    if (/วิทยา|ชีวเคมี|sci/i.test(f)) return ['สาขาวิชาชีววิทยา', 'สาขาวิชาชีวเคมี / จุลชีววิทยา', 'สาขาวิชาวิทยาการคอมพิวเตอร์', 'สาขาวิชาเคมี'];
    if (/แพทย|med/i.test(f)) {
      const list = ['สาขาวิชาแพทยศาสตร์ (พ.บ.)', 'สาขาวิชาเวชนิทัศน์ (สื่อการแพทย์)', 'สาขาวิชารังสีเทคนิค'];
      if (!isKKU) list.push('สาขาวิชาเทคโนโลยีการศึกษาแพทยศาสตร์');
      return list;
    }
    return ['สาขาวิชาหลัก'];
  }

  function getFallbackProjectsClient(faculty, major, university) {
    const f = String(faculty || '');
    const mj = String(major || '');
    const u = String(university || '');
    const isKKU = /ขอนแก่น|kku/i.test(u);
    const isCU = /จุฬา|chula/i.test(u);
    const isDent = /ทันต|dent/i.test(f);
    const isMedFac = /แพทย|med/i.test(f) && !isDent && !/สัตว|เทคนิค|สหเวช/i.test(f);
    const isArtMed = /เวชนิทัศน์|สื่อการแพทย์|เทคโนโลยีการศึกษาแพทย/i.test(mj);
    const isRadMed = /รังสีเทคนิค|กายภาพ|เทคนิคการแพทย์/i.test(mj);
    const isPureMD = isMedFac && !isArtMed && !isRadMed;

    if (isArtMed) {
      return [
        { name: 'โครงการเด็กดีมีที่เรียน', tag: 'จิตอาสา · ผู้นำ' },
        { name: 'โครงการรับตรง Portfolio ศิลปะและการออกแบบสื่อการแพทย์', tag: 'พอร์ตศิลปะ' },
        { name: 'โครงการความสามารถพิเศษด้านศิลปะและสื่อดิจิทัล', tag: 'ความสามารถพิเศษ' }
      ];
    }
    if (isPureMD) {
      if (isCU) {
        return [
          { name: 'โครงการรับสมัครคัดเลือกนักเรียนที่มีความถนัดทางภาษาอังกฤษและวิชาการ (TBAT + CU-AAT)', tag: 'วิชาการ · ภาษา' },
          { name: 'โครงการโอลิมปิกวิชาการ (สอวน.)', tag: 'โอลิมปิก สอวน.' },
          { name: 'โครงการความสามารถพิเศษทางภาษาอังกฤษและวิจัยทางการแพทย์', tag: 'ภาษาอังกฤษ' }
        ];
      }
      return [
        { name: isKKU ? 'โครงการผู้มีความสามารถพิเศษทางวิชาการ (MDX)' : 'โครงการผู้มีความสามารถพิเศษทางวิชาการ (รอบ 1)', tag: 'วิชาการ · ภาษา' },
        { name: 'โครงการความสามารถพิเศษทางภาษาอังกฤษ (IELTS / นานาชาติ)', tag: 'ภาษาอังกฤษ' },
        { name: 'โครงการโอลิมปิกวิชาการ (สอวน.)', tag: 'โอลิมปิก สอวน.' },
        { name: isKKU ? 'โครงการแพทย์เพื่อชาวชนบท (MD02 / CPIRD)' : 'โครงการผลิตแพทย์เพิ่มเพื่อชาวชนบท (CPIRD)', tag: 'โควตาพื้นที่' }
      ];
    }
    if (isDent) {
      return [
        { name: isKKU ? 'โครงการผู้มีความสามารถพิเศษทางวิชาการ (DTX / ภาษาอังกฤษ)' : 'โครงการความสามารถพิเศษทางวิชาการและภาษาอังกฤษ', tag: 'วิชาการ · ภาษา' },
        { name: 'โครงการโอลิมปิกวิชาการ (สอวน.)', tag: 'โอลิมปิก สอวน.' },
        { name: 'โครงการทันตแพทย์เพื่อชุมชน / โควตาพื้นที่', tag: 'โควตาพื้นที่' }
      ];
    }
    return [
      { name: 'โครงการเด็กดีมีที่เรียน', tag: 'จิตอาสา · ผู้นำ' },
      { name: 'โครงการโอลิมปิกวิชาการ (สอวน.)', tag: 'โอลิมปิก สอวน.' },
      { name: 'โครงการผู้มีความสามารถพิเศษทางวิชาการ / เรียนดี', tag: 'วิชาการ' },
      { name: 'โครงการ Portfolio รอบ 1 (ทั่วไป)', tag: 'Portfolio' }
    ];
  }

  const MODES = [
    { key: 'warmup', title: '🤝 อุ่นเครื่องพี่เลี้ยง', desc: 'บรรยากาศเป็นกันเอง เหมาะเริ่มซ้อมจับทางคำถาม' },
    { key: 'real', title: '🎯 ห้องสอบจริง', desc: 'กรรมการถามเจาะลึก + จับเวลา 2 นาทีต่อข้อ' },
    { key: 'mmi', title: '🩺 จำลองห้อง MMI', desc: 'สถานการณ์จริยธรรม & สื่อสารผู้ป่วย จับเวลา 3 นาที' },
    { key: 'english', title: '🌍 English Interview', desc: 'ฟังคำถามภาษาอังกฤษ + ซ้อมตอบและเกลาสำนวน' }
  ];

  function getOrCreateGuestId() {
    try {
      let id = localStorage.getItem(GUEST_KEY);
      if (!id) {
        id = 'ivg-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
        localStorage.setItem(GUEST_KEY, id);
      }
      return id;
    } catch {
      return 'ivg-anon';
    }
  }

  function isSyntheticId(str) {
    const s = String(str || '').trim();
    if (!s) return true;
    return /^(?:member|user|line|stu|guest)[-_][0-9a-f-]{8,}$/i.test(s) || /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(s);
  }

  // ---------------- App State ----------------
  let authUser = null;
  let accessToken = '';
  let memberCache = null;
  let passStatus = null;
  let quota = { unlimited: false, daily_limit: 3, used_today: 0, remaining: 3, pass_source: 'free_trial' };
  let historyList = [];
  let histStats = { total_practiced: 0, avg_score: 0 };

  let activeTab = 'setup'; // 'setup' | 'studio' | 'history'
  let eportFolders = []; // auto-discovered from ePort workspace
  let linkedEportId = '';

  let cfg = {
    faculty: 'คณะแพทยศาสตร์',
    major: 'สาขาวิชาแพทยศาสตร์ (พ.บ.)',
    university: 'มหาวิทยาลัยขอนแก่น',
    project_name: 'โครงการผู้มีความสามารถพิเศษทางวิชาการ (MDX)',
    mode: 'mmi',
    interviewerStyle: 'friendly', // 'friendly' | 'serious'
    voiceGender: 'female', // 'female' | 'male'
    voiceRate: 1.0,
    nickname: '',
    gpax: '',
    items: []
  };

  let liveProjects = getFallbackProjectsClient(cfg.faculty, cfg.major, cfg.university);
  let loadingProjects = false;
  let projectsSourceNote = '';
  let projectsLookupSeq = 0;

  let questions = [];
  let sourcesSummary = '';
  let qIdx = 0;
  let loadingQuestions = false;
  let toastMsg = '';
  let toastTone = 'ok';

  // Per-question interaction state
  let answersMap = {}; // { [qId]: string }
  let hintsMap = {}; // { [qId]: hintObj }
  let evalsMap = {}; // { [qId]: evalObj }
  let variationsMap = {}; // { [qId]: number }
  let followupsMap = {}; // { [qId]: { followup_question, intent, hint, reply, eval } }
  let busyHint = false;
  let busyEval = false;
  let busyFollowup = false;

  // Voice TTS & Mic STT & Timer state
  let speakingKey = ''; // '' | 'q' | 'hint' | 'upgraded' | 'followup'
  let ttsLoadingKey = '';
  let lastTtsEngine = 'gemini-3.8-flash-tts';
  let currentAudio = null;
  const ttsBlobCache = new Map();
  const ttsInFlight = new Map();
  let isRecording = false;
  let activeRecTarget = 'main'; // 'main' | 'followup'
  let recognition = null;
  let timerSec = 0;
  let timerRunning = false;
  let timerHandle = null;

  function showToast(msg, tone = 'ok') {
    toastMsg = msg;
    toastTone = tone;
    render();
    setTimeout(() => { if (toastMsg === msg) { toastMsg = ''; render(); } }, 4500);
  }

  function resolveDisplayName() {
    const meta = authUser?.user_metadata || {};
    const cands = [cfg.nickname, memberCache?.nickname, meta.nickname, memberCache?.full_name, memberCache?.name, meta.full_name, meta.name, authUser?.email?.split('@')[0]];
    for (const c of cands) {
      const s = String(c || '').trim();
      if (s && !isSyntheticId(s)) return s.length > 14 ? s.slice(0, 13) + '…' : s;
    }
    return 'สมาชิก BioAre';
  }

  async function apiFetch(path, opts = {}) {
    const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
    if (accessToken) headers.Authorization = 'Bearer ' + accessToken;
    const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    const tm = ctrl ? setTimeout(() => ctrl.abort(), 16000) : null;
    try {
      const res = await fetch(apiBase() + path, { ...opts, headers, signal: ctrl ? ctrl.signal : undefined });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw Object.assign(new Error(data.error || `HTTP ${res.status}`), { status: res.status, data });
      return data;
    } finally {
      if (tm) clearTimeout(tm);
    }
  }

  // ---------------- Realistic Gemini 3.8 AI Voice TTS + Instant Prefetch ----------------
  function stopSpeaking(reRender = true) {
    if (currentAudio) {
      try { currentAudio.pause(); currentAudio.currentTime = 0; } catch {}
      currentAudio = null;
    }
    if (typeof window.speechSynthesis !== 'undefined') {
      try { window.speechSynthesis.cancel(); } catch {}
    }
    const was = Boolean(speakingKey || ttsLoadingKey);
    speakingKey = '';
    ttsLoadingKey = '';
    if (was && reRender) render();
  }

  function ttsCacheKeyOf(text, style, lang, gender) {
    return `${lang}|${style}|${gender}|${text.slice(0, 260)}`;
  }

  async function fetchGeminiTtsBlobUrl(rawText, style = 'friendly', genderOverride = '') {
    const text = String(rawText || '').trim().slice(0, 920);
    if (!text) return null;
    const lang = cfg.mode === 'english' ? 'en' : 'th';
    const gender = genderOverride || cfg.voiceGender || (style === 'serious' ? 'male' : 'female');
    const cKey = ttsCacheKeyOf(text, style, lang, gender);
    if (ttsBlobCache.has(cKey)) return ttsBlobCache.get(cKey);
    if (ttsInFlight.has(cKey)) return ttsInFlight.get(cKey);

    const reqPromise = (async () => {
      try {
        const headers = { 'Content-Type': 'application/json' };
        if (accessToken) headers.Authorization = 'Bearer ' + accessToken;
        const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
        const tm = ctrl ? setTimeout(() => ctrl.abort(), 24000) : null;
        const res = await fetch(apiBase() + '/api/interview/tts', {
          method: 'POST',
          headers,
          body: JSON.stringify({ text, lang, style, gender }),
          signal: ctrl ? ctrl.signal : undefined
        });
        if (tm) clearTimeout(tm);
        const ct = String(res.headers.get('content-type') || '');
        if (res.ok && ct.includes('audio/')) {
          const blob = await res.blob();
          if (blob.size > 1000) {
            const objUrl = URL.createObjectURL(blob);
            const eng = res.headers.get('x-tts-engine') || 'gemini-3.8-flash-tts';
            ttsBlobCache.set(cKey, { url: objUrl, engine: eng });
            return { url: objUrl, engine: eng };
          }
        }
      } catch {}
      return null;
    })().finally(() => {
      ttsInFlight.delete(cKey);
    });

    ttsInFlight.set(cKey, reqPromise);
    return reqPromise;
  }

  function prefetchQuestionAudio(q) {
    if (!q?.question) return;
    fetchGeminiTtsBlobUrl(q.question, cfg.interviewerStyle, cfg.voiceGender).catch(() => {});
  }

  function speakViaWebSpeech(text, lang, rate, key) {
    if (typeof window.speechSynthesis === 'undefined') {
      speakingKey = '';
      ttsLoadingKey = '';
      showToast('เบราว์เซอร์นี้ไม่รองรับการอ่านเสียง', 'warn');
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      const targetLang = lang === 'en' ? 'en-US' : 'th-TH';
      u.lang = targetLang;
      u.rate = Number(rate || 1.0);
      u.pitch = cfg.interviewerStyle === 'serious' ? 0.94 : 1.03;
      const voices = window.speechSynthesis.getVoices() || [];
      const match = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith(lang === 'en' ? 'en' : 'th'));
      if (match) u.voice = match;
      u.onend = () => { if (speakingKey === key) { speakingKey = ''; render(); } };
      u.onerror = () => { if (speakingKey === key) { speakingKey = ''; render(); } };
      ttsLoadingKey = '';
      speakingKey = key;
      lastTtsEngine = 'webspeech';
      render();
      window.speechSynthesis.speak(u);
    } catch {
      speakingKey = '';
      ttsLoadingKey = '';
      render();
    }
  }

  async function speakText(rawText, style = 'friendly', key = 'q') {
    const text = String(rawText || '').trim();
    if (!text) return;
    if (speakingKey === key || ttsLoadingKey === key) {
      stopSpeaking(true);
      return;
    }
    stopSpeaking(false);
    const lang = cfg.mode === 'english' ? 'en' : 'th';
    const gender = cfg.voiceGender || (style === 'serious' ? 'male' : 'female');
    const cKey = ttsCacheKeyOf(text, style, lang, gender);

    const playEntry = (entry) => {
      const audio = new Audio(entry.url);
      audio.playbackRate = Number(cfg.voiceRate || 1.0);
      currentAudio = audio;
      ttsLoadingKey = '';
      speakingKey = key;
      lastTtsEngine = entry.engine || 'gemini-3.8-flash-tts';
      render();
      audio.onended = () => { if (speakingKey === key) { speakingKey = ''; currentAudio = null; render(); } };
      audio.onerror = () => {
        currentAudio = null;
        speakViaWebSpeech(text, lang, cfg.voiceRate, key);
      };
      audio.play().catch(() => speakViaWebSpeech(text, lang, cfg.voiceRate, key));
    };

    if (ttsBlobCache.has(cKey)) {
      playEntry(ttsBlobCache.get(cKey));
      return;
    }

    ttsLoadingKey = key;
    render();
    const fetched = await fetchGeminiTtsBlobUrl(text, style, gender);
    if (ttsLoadingKey !== key) return; // user stopped or switched question while loading
    if (fetched?.url) {
      playEntry(fetched);
      return;
    }

    // Fallback to Web Speech API only if Gemini TTS truly failed
    speakViaWebSpeech(text, lang, cfg.voiceRate, key);
  }

  // ---------------- Live Mic Dictation (Speech-to-Text) ----------------
  function stopRecording(reRender = true) {
    if (recognition) {
      try { recognition.stop(); } catch {}
      recognition = null;
    }
    isRecording = false;
    if (reRender) render();
  }

  function toggleRecording(target = 'main') {
    if (isRecording) {
      stopRecording(true);
      return;
    }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      showToast('เบราว์เซอร์นี้ไม่รองรับไมค์ถอดเสียงอัตโนมัติ (แนะนำ Chrome / Safari หรือพิมพ์คำตอบด้านล่างได้เลยครับ)', 'warn');
      return;
    }
    stopSpeaking(false);
    activeRecTarget = target;
    const q = questions[qIdx];
    if (!q) return;

    const rec = new SR();
    rec.lang = cfg.mode === 'english' ? 'en-US' : 'th-TH';
    rec.continuous = true;
    rec.interimResults = true;
    let baseText = target === 'followup' ? String(followupsMap[q.id]?.reply || '') : String(answersMap[q.id] || '');
    if (baseText && !baseText.endsWith(' ')) baseText += ' ';

    rec.onresult = (ev) => {
      let finalChunk = '';
      let interimChunk = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const t = ev.results[i][0]?.transcript || '';
        if (ev.results[i].isFinal) finalChunk += t;
        else interimChunk += t;
      }
      if (finalChunk) baseText += finalChunk + ' ';
      const combined = (baseText + interimChunk).trim();
      if (target === 'followup') {
        followupsMap[q.id] = followupsMap[q.id] || {};
        followupsMap[q.id].reply = combined;
        const ta = app.querySelector('#ivFollowupReply');
        if (ta) ta.value = combined;
      } else {
        answersMap[q.id] = combined;
        const ta = app.querySelector('#ivAnswerBox');
        if (ta) ta.value = combined;
      }
    };
    rec.onerror = () => {
      isRecording = false;
      recognition = null;
      render();
    };
    rec.onend = () => {
      isRecording = false;
      recognition = null;
      render();
    };
    recognition = rec;
    isRecording = true;
    try {
      rec.start();
      if (!timerRunning && timerSec > 0) startTimer();
    } catch {
      isRecording = false;
    }
    render();
  }

  // ---------------- MMI Countdown Timer ----------------
  function stopTimer() {
    if (timerHandle) clearInterval(timerHandle);
    timerHandle = null;
    timerRunning = false;
  }
  function resetTimerForQuestion(q) {
    stopTimer();
    timerSec = Number(q?.time_limit_sec || (cfg.mode === 'mmi' ? 180 : 120));
  }
  function startTimer() {
    stopTimer();
    if (timerSec <= 0) timerSec = cfg.mode === 'mmi' ? 180 : 120;
    timerRunning = true;
    timerHandle = setInterval(() => {
      timerSec = Math.max(0, timerSec - 1);
      const el = app.querySelector('#ivTimerTxt');
      if (el) {
        el.textContent = fmtClock(timerSec);
        el.closest('.iv-timer-pill')?.classList.toggle('is-low', timerSec <= 20);
      }
      if (timerSec <= 0) {
        stopTimer();
        showToast('หมดเวลาจำลองแล้วครับ! สามารถกดส่งคำตอบให้น้อง Mito ประเมินได้เลย', 'warn');
      }
    }, 1000);
  }
  function fmtClock(sec) {
    const s = Math.max(0, Math.floor(sec));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  // ---------------- Auto-Discover Student's ePort Folders ----------------
  function discoverLocalEportFolders() {
    const found = [];
    try {
      const keys = [];
      if (authUser?.id) keys.push(EPORT_PREFIX + authUser.id);
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(EPORT_PREFIX) && !keys.includes(k)) keys.push(k);
      }
      for (const k of keys) {
        const ws = JSON.parse(localStorage.getItem(k) || 'null');
        if (!ws || !Array.isArray(ws.folders)) continue;
        const p = ws.sharedProfile || {};
        const gpaxVals = (p.gpax_terms || []).map((t) => parseFloat(t.gpax)).filter((n) => Number.isFinite(n) && n > 0 && n <= 4);
        const avgGpax = gpaxVals.length ? (gpaxVals.reduce((a, b) => a + b, 0) / gpaxVals.length).toFixed(2) : '';
        for (const f of ws.folders) {
          if (!f || !f.id || found.some((x) => x.id === f.id)) continue;
          const subs = Array.isArray(f.subfolders) && f.subfolders.length ? f.subfolders : [{ id: 'main', project_name: f.project_name || '', items: f.items || [] }];
          const activeSub = subs.find((s) => s.id === f.active_subfolder_id) || subs[0];
          const items = (activeSub?.items && activeSub.items.length ? activeSub.items : f.items) || [];
          found.push({
            id: f.id,
            name: f.name || `${f.faculty} · ${f.university}`,
            faculty: f.faculty || 'คณะแพทยศาสตร์',
            major: f.major || getMajorsClient(f.faculty || 'คณะแพทยศาสตร์', f.university || 'มหาวิทยาลัยขอนแก่น')[0],
            university: f.university || 'มหาวิทยาลัยขอนแก่น',
            project_name: activeSub?.project_name || f.project_name || '',
            nickname: p.nickname || p.full_name_th || '',
            gpax: avgGpax,
            items: items.map((it) => ({ title: it.title, role: it.role, hours: it.hours, category: it.category, organizer: it.organizer }))
          });
        }
      }
    } catch {}
    eportFolders = found;
  }

  async function fetchLiveProjectsForInterview(faculty, major, university, forceRefresh = false) {
    const seq = ++projectsLookupSeq;
    liveProjects = getFallbackProjectsClient(faculty, major, university);
    if (!liveProjects.some((p) => p.name === cfg.project_name) && !cfg.project_name) {
      cfg.project_name = liveProjects[0]?.name || '';
    }
    loadingProjects = true;
    projectsSourceNote = '';
    render();
    try {
      const res = await apiFetch('/api/eport/projects/lookup', {
        method: 'POST',
        body: JSON.stringify({ faculty, major, university, force_refresh: forceRefresh })
      });
      if (seq !== projectsLookupSeq) return;
      if (Array.isArray(res.projects) && res.projects.length) {
        liveProjects = res.projects;
        projectsSourceNote = res.source_note || '';
        if (!liveProjects.some((p) => p.name === cfg.project_name)) {
          cfg.project_name = liveProjects[0]?.name || cfg.project_name;
        }
      }
    } catch {} finally {
      if (seq === projectsLookupSeq) {
        loadingProjects = false;
        render();
      }
    }
  }

  function applyEportFolder(folderObj) {
    if (!folderObj) return;
    linkedEportId = folderObj.id;
    cfg.faculty = folderObj.faculty;
    cfg.major = folderObj.major || getMajorsClient(folderObj.faculty, folderObj.university)[0] || '';
    cfg.university = folderObj.university;
    cfg.project_name = folderObj.project_name || getFallbackProjectsClient(cfg.faculty, cfg.major, cfg.university)[0]?.name || '';
    if (folderObj.nickname) cfg.nickname = folderObj.nickname;
    if (folderObj.gpax) cfg.gpax = folderObj.gpax;
    cfg.items = Array.isArray(folderObj.items) ? folderObj.items : [];
  }

  // ---------------- Core Actions ----------------
  async function loadQuestionsAndEnter(forceRefresh = false) {
    stopSpeaking(false);
    stopRecording(false);
    loadingQuestions = true;
    render();
    try {
      const res = await apiFetch('/api/interview/questions', {
        method: 'POST',
        body: JSON.stringify({
          faculty: cfg.faculty,
          major: cfg.major,
          university: cfg.university,
          project_name: cfg.project_name,
          mode: cfg.mode,
          lang: cfg.mode === 'english' ? 'en' : 'th',
          force_refresh: forceRefresh,
          profile_context: {
            nickname: cfg.nickname,
            gpax: cfg.gpax,
            items: cfg.items
          }
        })
      });
      questions = Array.isArray(res.questions) ? res.questions : [];
      sourcesSummary = res.sources_summary || '';
      qIdx = 0;
      activeTab = 'studio';
      if (questions[0]) {
        resetTimerForQuestion(questions[0]);
        prefetchQuestionAudio(questions[0]);
      }
      showToast(forceRefresh ? 'ดึงแนวคำถามสัมภาษณ์ชุดใหม่จากหลายแหล่งเรียบร้อยแล้วครับ!' : `เตรียมห้องซ้อม ${cfg.faculty}${cfg.major ? ` · ${cfg.major}` : ''} (${questions.length} คำถาม) พร้อมแล้ว!`);
    } catch (err) {
      showToast('ดึงแนวคำถามไม่สำเร็จ: ' + err.message, 'err');
    } finally {
      loadingQuestions = false;
      render();
    }
  }

  async function requestCoThinkHint() {
    const q = questions[qIdx];
    if (!q || busyHint) return;
    busyHint = true;
    render();
    try {
      const res = await apiFetch('/api/interview/coach', {
        method: 'POST',
        body: JSON.stringify({
          action: 'hint',
          question: q.question,
          faculty: cfg.faculty,
          major: cfg.major,
          university: cfg.university,
          project_name: cfg.project_name,
          mode: cfg.mode,
          lang: cfg.mode === 'english' ? 'en' : 'th',
          profile_context: { nickname: cfg.nickname, gpax: cfg.gpax, items: cfg.items },
          active_course_ids: passStatus?.active_courses?.map((c) => c.id) || [],
          guest_id: getOrCreateGuestId()
        })
      });
      if (res.hint) hintsMap[q.id] = res.hint;
      if (res.quota) quota = res.quota;
    } catch (err) {
      showToast('ช่วยคิดคำตอบไม่สำเร็จ: ' + err.message, 'err');
    } finally {
      busyHint = false;
      render();
    }
  }

  async function submitEvaluation(isRegen = false) {
    const q = questions[qIdx];
    if (!q || busyEval) return;
    const ta = app.querySelector('#ivAnswerBox');
    if (ta) answersMap[q.id] = ta.value.trim();
    const ans = String(answersMap[q.id] || '').trim();
    if (ans.length < 10) {
      showToast('กรุณาพูดผ่านไมค์หรือพิมพ์คำตอบอย่างน้อย 1–2 ประโยคก่อนให้น้อง Mito ประเมินนะครับ', 'warn');
      return;
    }
    stopRecording(false);
    stopTimer();
    busyEval = true;
    const nextVar = isRegen ? Number(variationsMap[q.id] || 0) + 1 : 0;
    variationsMap[q.id] = nextVar;
    render();
    try {
      const res = await apiFetch('/api/interview/coach', {
        method: 'POST',
        body: JSON.stringify({
          action: 'evaluate',
          question: q.question,
          answer: ans,
          faculty: cfg.faculty,
          major: cfg.major,
          university: cfg.university,
          project_name: cfg.project_name,
          mode: cfg.mode,
          lang: cfg.mode === 'english' ? 'en' : 'th',
          variation: nextVar,
          profile_context: { nickname: cfg.nickname, gpax: cfg.gpax, items: cfg.items },
          active_course_ids: passStatus?.active_courses?.map((c) => c.id) || [],
          guest_id: getOrCreateGuestId()
        })
      });
      if (res.evaluation) evalsMap[q.id] = res.evaluation;
      if (res.quota) quota = res.quota;
      refreshHistoryQuietly();
      if (isRegen) showToast(`น้อง Mito สร้างคำตอบฉบับอัปเกรดมุมมองใหม่ (แบบที่ ${nextVar + 1}) ให้แล้วครับ!`);
    } catch (err) {
      if (err.status === 402 || err.data?.code === 'QUOTA_EXCEEDED') {
        if (err.data?.quota) quota = err.data.quota;
        showToast(err.message, 'warn');
        openPassUnlockModal();
      } else {
        showToast('ประเมินคำตอบไม่สำเร็จ: ' + err.message, 'err');
      }
    } finally {
      busyEval = false;
      render();
    }
  }

  async function triggerFollowupProbe() {
    const q = questions[qIdx];
    if (!q || busyFollowup) return;
    const ans = String(answersMap[q.id] || '').trim();
    if (!ans) return;
    busyFollowup = true;
    render();
    try {
      const res = await apiFetch('/api/interview/coach', {
        method: 'POST',
        body: JSON.stringify({
          action: 'followup',
          question: q.question,
          answer: ans,
          faculty: cfg.faculty,
          major: cfg.major,
          university: cfg.university,
          project_name: cfg.project_name,
          mode: cfg.mode,
          lang: cfg.mode === 'english' ? 'en' : 'th',
          active_course_ids: passStatus?.active_courses?.map((c) => c.id) || [],
          guest_id: getOrCreateGuestId()
        })
      });
      if (res.followup) {
        followupsMap[q.id] = { ...res.followup, reply: '' };
      }
    } catch (err) {
      showToast('สร้างคำถามจี้ต่อไม่สำเร็จ: ' + err.message, 'err');
    } finally {
      busyFollowup = false;
      render();
    }
  }

  function openPassUnlockModal() {
    if (window.BioExamPass30?.openModal) {
      window.BioExamPass30.openModal({
        tab: 'buy',
        plan: 'monthly',
        onUnlocked: async () => {
          passStatus = await window.BioExamPass30.fetchStatus(true).catch(() => passStatus);
          await refreshQuotaAndHistory();
          render();
        }
      });
    } else {
      location.href = '../exam/index.html?open_pass=1';
    }
  }

  // ---------------- Header Bar ----------------
  function renderHeader() {
    if (!userBar) return;
    const quotaChip = quota.unlimited
      ? `<span class="iv-hdr-pill is-pass">${ICO.crown} ไม่จำกัด</span>`
      : `<button type="button" class="iv-hdr-pill is-quota" id="ivUnlockHdrBtn">ฟรีวันนี้ ${quota.remaining}/${quota.daily_limit} · ปลดล็อก</button>`;
    const authPart = authUser
      ? `<span class="iv-hdr-pill" style="background:var(--iv-soft);color:var(--iv-accent);border-color:#e2d8fb">${ICO.user} ${esc(resolveDisplayName())}</span>`
      : `<a class="iv-hdr-pill is-primary" href="../register/index.html?next=${encodeURIComponent('/interview/index.html')}">เข้าสู่ระบบ</a>`;

    userBar.innerHTML = `
      <a class="iv-hdr-link" href="../eport/index.html">ePort รอบ 1</a>
      <a class="iv-hdr-link" href="../tcas/index.html">คำนวณ TCAS</a>
      <a class="iv-hdr-link" href="../exam/index.html">คลังข้อสอบ</a>
      ${quotaChip}
      ${authPart}
    `;
    userBar.querySelector('#ivUnlockHdrBtn')?.addEventListener('click', openPassUnlockModal);
  }

  // ---------------- View 1: Setup Lobby ----------------
  function renderSetupView() {
    return `
      <section class="iv-banner">
        <div class="iv-banner-copy">
          <span class="iv-eyebrow">${ICO.mic} BIOARE INTERVIEW &amp; MMI STUDIO · BETA</span>
          <h1>ซ้อมสัมภาษณ์ <span>1-on-1 พร้อมเสียงจริง</span></h1>
          <p>น้อง Mito AI ดึงแนวคำถามสัมภาษณ์จริงจากหลายแหล่งแยกตามคณะและโครงการ ผูกเข้ากับพอร์ตของน้องแบบคนต่อคน กดฟังเสียงกรรมการ พูดตอบผ่านไมค์ และช่วยคิดโครงคำตอบได้ทันที!</p>
          <div class="iv-chips">
            <span class="iv-chip">${ICO.vol} กดฟังเสียง AI ไทย/อังกฤษ</span>
            <span class="iv-chip">${ICO.mic} พูดตอบผ่านไมค์ + จับเวลา MMI</span>
            <span class="iv-chip">${ICO.bulb} ช่วยคิดคำตอบจากพอร์ตจริง</span>
          </div>
          ${
            quota.unlimited
              ? `<span class="iv-pill is-ok">${ICO.crown} สิทธิ์ Exam Pass / นักเรียนคอร์สปัจจุบัน — ซ้อมได้ไม่จำกัดทุกคณะ!</span>`
              : `<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
                  <span class="iv-pill is-accent">🎁 ทดลองฟรีวันนี้เหลือ ${quota.remaining} / ${quota.daily_limit} ข้อ</span>
                  <button type="button" class="iv-btn is-soft is-sm" id="ivBannerUnlockBtn">${ICO.crown} ปลดล็อกไม่จำกัด (Exam Pass ฿49/ด.)</button>
                </div>`
          }
        </div>
        <div class="iv-banner-vis">
          <div class="iv-bubble">น้อง Mito พร้อมเป็นกรรมการซ้อมให้แล้วครับ! 🎙️</div>
          <img class="iv-mito-hero" src="../website/assets/welcome.webp" alt="น้อง Mito Interview Coach" />
        </div>
      </section>

      ${
        eportFolders.length
          ? `<section class="iv-card">
              <div class="iv-card-head">
                <div>
                  <h2>📂 ดึงแฟ้ม ePort ของน้องมาซ้อมแบบ 1-on-1</h2>
                  <p>เลือกแฟ้มที่น้องสร้างไว้ใน BioAre ePort — น้อง Mito จะอ่านผลงานจริง เกรด และโครงการย่อยเพื่อสร้างคำถามเจาะจงตัวน้องโดยเฉพาะ!</p>
                </div>
                <a class="iv-btn is-sm" href="../eport/index.html">จัดการแฟ้ม ePort →</a>
              </div>
              <div class="iv-eport-strip">
                ${eportFolders
                  .map(
                    (f) => `
                  <button type="button" class="iv-eport-tile ${linkedEportId === f.id ? 'is-on' : ''}" data-pick-eport="${esc(f.id)}">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                      <strong>${esc(f.name)}</strong>
                      <span class="iv-pill is-accent">${f.items.length} ผลงาน</span>
                    </div>
                    <small>${esc(f.faculty)} · ${esc(f.university)}${f.project_name ? ` · ${esc(f.project_name)}` : ''}</small>
                  </button>`
                  )
                  .join('')}
              </div>
            </section>`
          : ''
      }

      <section class="iv-card">
        <div class="iv-card-head">
          <div>
            <h2>🎯 ตั้งค่าห้องสัมภาษณ์ (คณะต่อคณะ × โครงการต่อโครงการ)</h2>
            <p>เลือกคณะ มหาวิทยาลัย และโครงการ — น้อง Mito จะดึงแนวคำถามจริงจากหลายแหล่ง (Dek-D, TCASter, รีวิวรุ่นพี่) มาจัดชุดซ้อมให้อัตโนมัติ</p>
          </div>
        </div>

        <div class="iv-field">
          <label>1. เลือกคณะเป้าหมาย</label>
          <div class="iv-pick-row">
            ${FACULTIES.map((f) => `<button type="button" class="iv-pick-btn ${cfg.faculty === f ? 'is-on' : ''}" data-pick-fac="${esc(f)}">${esc(f)}</button>`).join('')}
          </div>
        </div>

        <div class="iv-field">
          <label>2. เลือกมหาวิทยาลัยเป้าหมาย</label>
          <div class="iv-pick-row">
            ${UNIS.map((u) => `<button type="button" class="iv-pick-btn ${cfg.university === u.name ? 'is-on' : ''}" data-pick-uni="${esc(u.name)}"><img class="iv-uni-logo" src="${esc(u.logo)}" alt="" /> ${esc(u.short)}</button>`).join('')}
          </div>
        </div>

        <div class="iv-grid2">
          <div class="iv-field">
            <label>คณะ (พิมพ์แก้ไขเองได้)</label>
            <input class="iv-input" id="ivFacInp" value="${esc(cfg.faculty)}" placeholder="เช่น คณะแพทยศาสตร์" />
          </div>
          <div class="iv-field">
            <label>มหาวิทยาลัย</label>
            <input class="iv-input" id="ivUniInp" value="${esc(cfg.university)}" placeholder="เช่น มหาวิทยาลัยขอนแก่น" />
          </div>
        </div>

        <div class="iv-field">
          <label>3. เลือกสาขาวิชาภายในคณะ (แต่ละสาขาเปิดรับคนละโครงการกัน!)</label>
          <div class="iv-pick-row" style="margin-bottom:4px">
            ${getMajorsClient(cfg.faculty, cfg.university).map((mj) => `<button type="button" class="iv-pick-btn ${cfg.major === mj ? 'is-on' : ''}" data-pick-major="${esc(mj)}">${esc(mj)}</button>`).join('')}
          </div>
          <input class="iv-input" id="ivMajorInp" value="${esc(cfg.major)}" placeholder="เช่น สาขาวิชาแพทยศาสตร์ (พ.บ.) หรือ สาขาวิชาเวชนิทัศน์" />
        </div>

        <div class="iv-field">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <label style="margin:0">4. โครงการรอบ 1 ที่เปิดรับจริงของสาขานี้ ${loadingProjects ? '<span style="color:var(--iv-accent)">(กำลังดึงข้อมูลจริง…)</span>' : ''}</label>
            <button type="button" class="iv-btn is-soft is-sm" id="ivRefreshProjBtn" ${loadingProjects ? 'disabled' : ''}>${ICO.refresh} ดึงโครงการล่าสุด</button>
          </div>
          <div class="iv-pick-row" style="margin-bottom:4px">
            ${(liveProjects.length ? liveProjects : getFallbackProjectsClient(cfg.faculty, cfg.major, cfg.university)).map((p) => `<button type="button" class="iv-pick-btn ${cfg.project_name === p.name ? 'is-on' : ''}" data-pick-proj="${esc(p.name)}">${esc(p.name)}</button>`).join('')}
          </div>
          <input class="iv-input" id="ivProjInp" value="${esc(cfg.project_name)}" placeholder="เลือกจากด้านบนหรือพิมพ์ชื่อโครงการเองได้" />
          ${projectsSourceNote ? `<small style="color:var(--iv-muted);font-size:11.8px">📡 ${esc(projectsSourceNote)}</small>` : ''}
        </div>

        <div class="iv-field">
          <label>5. เลือกรูปแบบห้องสัมภาษณ์ &amp; บุคลิกกรรมการ</label>
          <div class="iv-grid4">
            ${MODES.map((m) => `
              <button type="button" class="iv-mode-card ${cfg.mode === m.key ? 'is-on' : ''}" data-pick-mode="${m.key}">
                <strong>${esc(m.title)}</strong>
                <small>${esc(m.desc)}</small>
              </button>`).join('')}
          </div>
        </div>

        <div class="iv-grid2">
          <div class="iv-field">
            <label>โทนเสียง &amp; ผู้สัมภาษณ์ (เสียงจริง Gemini 3.8 AI)</label>
            <div class="iv-pick-row">
              <button type="button" class="iv-pick-btn ${cfg.interviewerStyle === 'friendly' ? 'is-on' : ''}" data-pick-style="friendly">😊 ใจดี เป็นกันเอง</button>
              <button type="button" class="iv-pick-btn ${cfg.interviewerStyle === 'serious' ? 'is-on' : ''}" data-pick-style="serious">🧐 จริงจัง ห้องสอบจริง</button>
              <button type="button" class="iv-pick-btn ${cfg.voiceGender === 'female' ? 'is-on' : ''}" data-pick-gender="female">👩‍🏫 เสียงอ.หญิง</button>
              <button type="button" class="iv-pick-btn ${cfg.voiceGender === 'male' ? 'is-on' : ''}" data-pick-gender="male">👨‍🏫 เสียงอ.ชาย</button>
            </div>
          </div>
          <div class="iv-field">
            <label>จุดเด่น / ผลงานของน้อง (เพิ่มเองได้ถ้ายังไม่มี ePort)</label>
            <input class="iv-input" id="ivQuickHighlight" value="${esc(cfg.items[0]?.title || '')}" placeholder="เช่น ค่าย 1 สอวน. ชีวะ / จิตอาสา รพ. 24 ชม." />
          </div>
        </div>

        <div style="display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap;padding-top:4px">
          <button type="button" class="iv-btn is-primary" id="ivStartSessionBtn" ${loadingQuestions ? 'disabled' : ''}>
            ${ICO.sparkle} ${loadingQuestions ? 'น้อง Mito กำลังดึงแนวคำถามจากหลายแหล่ง…' : 'เริ่มเข้าห้องซ้อมสัมภาษณ์พร้อมเสียง →'}
          </button>
        </div>
      </section>
    `;
  }

  // ---------------- View 2: Live Voice Interview Room ----------------
  function renderStudioView() {
    if (!questions.length) {
      return `
        <section class="iv-card" style="text-align:center;padding:42px 20px">
          <strong style="font-family:var(--iv-fh);font-size:18px">ยังไม่ได้เริ่มชุดคำถามซ้อมสัมภาษณ์</strong>
          <p style="color:var(--iv-muted);margin:0">เลือกคณะ มหาวิทยาลัย และโครงการเพื่อให้น้อง Mito ดึงแนวคำถามจริงและเริ่มซ้อมได้เลยครับ</p>
          <div><button type="button" class="iv-btn is-primary" id="ivBackToSetupBtn">ไปตั้งค่าห้องซ้อม →</button></div>
        </section>`;
    }

    const q = questions[qIdx] || questions[0];
    const ans = answersMap[q.id] || '';
    const hint = hintsMap[q.id] || null;
    const ev = evalsMap[q.id] || null;
    const fu = followupsMap[q.id] || null;
    const isQSpeaking = speakingKey === 'q';
    const r = 38;
    const c = 2 * Math.PI * r;
    const scorePct = ev ? Math.min(100, Math.max(0, Number(ev.overall_score || 0))) : 0;

    return `
      <div class="iv-room-head">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
          <button type="button" class="iv-btn is-sm" id="ivBackToSetupBtn">← เปลี่ยนคณะ</button>
          <span class="iv-pill is-accent">${esc(cfg.faculty)}${cfg.major ? ` · ${esc(cfg.major)}` : ''} · ${esc(cfg.university.replace(/^มหาวิทยาลัย/, 'ม.'))}</span>
          ${cfg.project_name ? `<span class="iv-pill">${esc(cfg.project_name)}</span>` : ''}
        </div>
        <button type="button" class="iv-btn is-soft is-sm" id="ivRefreshBankBtn" ${loadingQuestions ? 'disabled' : ''}>
          ${ICO.refresh} ${loadingQuestions ? 'กำลังดึงใหม่…' : 'ดึงแนวคำถามใหม่จากหลายแหล่ง'}
        </button>
      </div>

      ${sourcesSummary ? `<div style="font-size:12.4px;color:var(--iv-muted);padding:0 4px">📡 <b>แหล่งข้อมูลชุดคำถามนี้:</b> ${esc(sourcesSummary)}</div>` : ''}

      <div class="iv-q-dots">
        ${questions
          .map(
            (item, i) => `
          <button type="button" class="iv-q-dot ${i === qIdx ? 'is-active' : evalsMap[item.id] ? 'is-done' : ''}" data-q-idx="${i}">
            ข้อ ${i + 1}${evalsMap[item.id] ? ' ✓' : ''}
          </button>`
          )
          .join('')}
      </div>

      <section class="iv-interviewer-card">
        <div class="iv-panel-top">
          <div class="iv-interviewer-who">
            <div class="iv-interviewer-av"><img src="../website/assets/welcome.webp" alt="กรรมการน้อง Mito" /></div>
            <div>
              <strong style="font-family:var(--iv-fh);font-size:15px;display:block">อาจารย์กรรมการน้อง Mito (${cfg.interviewerStyle === 'serious' ? 'โหมดจริงจัง' : 'โหมดพี่เลี้ยง'})</strong>
              <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:3px">
                <span class="iv-pill is-accent">${esc(q.category || 'สัมภาษณ์')}</span>
                <span class="iv-pill is-ok">${esc(q.source_badge || 'แนวข้อสอบจริง')}</span>
              </div>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:6px">
            <span class="iv-timer-pill ${timerSec <= 20 ? 'is-low' : ''}">${ICO.clock} <span id="ivTimerTxt">${fmtClock(timerSec)}</span></span>
            <button type="button" class="iv-btn is-sm" id="ivToggleTimerBtn">${timerRunning ? 'พักเวลา' : 'จับเวลา'}</button>
          </div>
        </div>

        <div class="iv-question-text">${esc(q.question)}</div>

        <div class="iv-voice-bar">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
            <button type="button" class="iv-btn is-primary is-sm" id="ivSpeakQBtn">
              ${ttsLoadingKey === 'q' ? '⏳ กำลังสังเคราะห์เสียงกรรมการจริง…' : isQSpeaking ? `${ICO.stop} หยุดฟังเสียง` : `${ICO.vol} กดฟังเสียงคำถาม`}
            </button>
            <span class="iv-wave ${isQSpeaking ? 'is-playing' : ''}" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
            <small style="font-size:11.8px;color:var(--iv-muted)">${ttsLoadingKey === 'q' ? 'กำลังสร้างเสียงมนุษย์สมจริงจาก Gemini 3.8 AI…' : isQSpeaking ? (lastTtsEngine === 'webspeech' ? 'กำลังอ่านเสียง (โหมดสำรอง)' : 'กำลังพูดด้วยเสียงจริง Gemini 3.8 AI') : '✨ เสียงมนุษย์สมจริง Gemini 3.8 AI'}</small>
          </div>
          <div class="iv-speed-pills">
            <button type="button" class="iv-spd ${cfg.voiceGender === 'female' ? 'is-on' : ''}" data-pick-gender="female" title="เสียงอาจารย์หญิง">อ.หญิง</button>
            <button type="button" class="iv-spd ${cfg.voiceGender === 'male' ? 'is-on' : ''}" data-pick-gender="male" title="เสียงอาจารย์ชาย">อ.ชาย</button>
            <span style="font-size:11px;color:var(--iv-muted);font-weight:700;margin:0 2px 0 6px">ความเร็ว:</span>
            ${[0.85, 1.0, 1.15].map((sp) => `<button type="button" class="iv-spd ${cfg.voiceRate === sp ? 'is-on' : ''}" data-spd="${sp}">${sp}x</button>`).join('')}
          </div>
        </div>

        ${
          q.why_asked
            ? `<div style="font-size:12.6px;color:var(--iv-ink-2);background:#faf8ff;padding:10px 13px;border-radius:13px;border:1px solid var(--iv-line)">
                <b style="color:var(--iv-accent)">🎯 กรรมการกำลังวัดอะไร:</b> ${esc(q.why_asked)}
              </div>`
            : ''
        }

        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="iv-btn is-soft is-sm" id="ivCoThinkBtn" ${busyHint ? 'disabled' : ''}>
            ${ICO.bulb} ${busyHint ? 'น้อง Mito กำลังช่วยคิดโครงคำตอบให้…' : hint ? '💡 ซ่อน/อัปเดตโครงคำตอบ' : '💡 นึกไม่ออก — ให้น้อง Mito ช่วยคิดโครงคำตอบ (1-on-1)'}
          </button>
        </div>

        ${
          hint
            ? `<div class="iv-hint-box">
                <strong style="font-family:var(--iv-fh);font-size:14.5px;color:var(--iv-ink)">💡 โครงคำตอบที่น้อง Mito ช่วยคิดเฉพาะตัวน้อง</strong>
                <div class="iv-hint-steps">
                  <div class="iv-hint-step"><b>1. เปิดประเด็น (Hook)</b>${esc(hint.hook || '')}</div>
                  <div class="iv-hint-step"><b>2. ยกหลักฐานจากพอร์ตของน้อง</b>${esc(hint.evidence_from_port || '')}</div>
                  <div class="iv-hint-step"><b>3. ปิดเชื่อมเข้าคณะ/โครงการ</b>${esc(hint.faculty_bridge || '')}</div>
                </div>
                ${hint.avoid_tips ? `<div style="font-size:12.5px;color:var(--iv-warn);background:var(--iv-warn-bg);padding:9px 12px;border-radius:11px;border:1px solid var(--iv-warn-bd)"><b>⚠️ ข้อควรเลี่ยง:</b> ${esc(hint.avoid_tips)}</div>` : ''}
                ${
                  hint.sample_speech
                    ? `<div class="iv-sample-speech">
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px">
                          <strong style="font-family:var(--iv-fh);font-size:12.8px;color:var(--iv-accent)">🗣️ ตัวอย่างจังหวะการพูดตอบ (ปรับเป็นภาษาตัวเองได้เลย)</strong>
                          <button type="button" class="iv-btn is-soft is-sm" id="ivSpeakHintBtn">${ttsLoadingKey === 'hint' ? '⏳ กำลังสร้างเสียง…' : speakingKey === 'hint' ? `${ICO.stop} หยุด` : `${ICO.vol} ฟังเสียงตัวอย่าง`}</button>
                        </div>
                        ${esc(hint.sample_speech)}
                      </div>`
                    : ''
                }
              </div>`
            : ''
        }
      </section>

      <section class="iv-card">
        <div class="iv-card-head">
          <div>
            <h2>🎙️ คำตอบของน้อง (พูดผ่านไมค์ หรือพิมพ์ตอบได้เลย)</h2>
            <p>ซ้อมตอบให้เป็นธรรมชาติเหมือนคุยกับอาจารย์จริง แล้วกดส่งให้น้อง Mito ประเมิน 4 มิติ</p>
          </div>
          <button type="button" class="iv-mic-btn ${isRecording && activeRecTarget === 'main' ? 'is-rec' : ''}" id="ivMicMainBtn">
            ${isRecording && activeRecTarget === 'main' ? `${ICO.stop} กำลังฟังเสียงพูด… (กดเพื่อหยุด)` : `${ICO.mic} กดไมค์พูดตอบ (${cfg.mode === 'english' ? 'EN' : 'ไทย'})`}
          </button>
        </div>

        <textarea class="iv-textarea" id="ivAnswerBox" placeholder="${cfg.mode === 'english' ? 'Tap the mic button to speak your answer, or type your response here...' : 'กดปุ่มไมค์ด้านบนเพื่อพูดตอบจริง หรือพิมพ์คำตอบของน้องตรงนี้ได้เลยครับ...'}">${esc(ans)}</textarea>

        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
          <span style="font-size:12.5px;color:var(--iv-muted)">
            ${quota.unlimited ? '✨ สิทธิ์ไม่จำกัด (Exam Pass / คอร์สปัจจุบัน)' : `🎁 โควตาประเมินฟรีวันนี้เหลือ <b>${quota.remaining}/${quota.daily_limit}</b> ข้อ`}
          </span>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="iv-btn is-primary" id="ivSubmitEvalBtn" ${busyEval ? 'disabled' : ''}>
              ${ICO.send} ${busyEval ? 'น้อง Mito กำลังวิเคราะห์คำตอบ…' : 'ส่งคำตอบให้น้อง Mito ประเมิน & เกลาคำ →'}
            </button>
          </div>
        </div>
      </section>

      ${
        ev
          ? `<section class="iv-card">
              <div class="iv-score-hero">
                <div class="iv-ring">
                  <svg viewBox="0 0 92 92">
                    <circle class="iv-ring-bg" cx="46" cy="46" r="${r}" />
                    <circle class="iv-ring-fg" cx="46" cy="46" r="${r}" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${(c - (scorePct / 100) * c).toFixed(1)}" />
                  </svg>
                  <div class="iv-ring-val"><strong>${scorePct}</strong><small>/ 100</small></div>
                </div>
                <div>
                  <span class="iv-pill ${scorePct >= 80 ? 'is-ok' : scorePct >= 65 ? 'is-warn' : 'is-err'}">${scorePct >= 80 ? '🌟 พร้อมเข้าห้องสอบจริง!' : scorePct >= 65 ? '👍 มาถูกทางแล้ว เกลาอีกนิดคมกริบ!' : '💡 ลองเสริมหลักฐานจากพอร์ตอีกหน่อย'}</span>
                  <h2 style="margin:6px 0 4px;font-family:var(--iv-fh);font-size:19px">ผลการประเมิน 1-on-1 จากน้อง Mito AI</h2>
                  <p style="margin:0;font-size:13.2px;color:var(--iv-muted)">วิเคราะห์ตามเกณฑ์ของ <b>${esc(cfg.faculty)} · ${esc(cfg.university)}</b></p>
                </div>
              </div>

              <div class="iv-dim-grid">
                ${[
                  ['โครงสร้าง STAR', ev.scores?.star || 0],
                  ['ตรงคณะ/โครงการ', ev.scores?.faculty_fit || 0],
                  ['เชื่อมโยงพอร์ต', ev.scores?.port_link || 0],
                  ['จริยธรรม & ไหวพริบ', ev.scores?.ethics || 0]
                ]
                  .map(
                    ([lbl, sc]) => `
                  <div class="iv-dim-card">
                    <span>${lbl}</span>
                    <strong>${sc}</strong>
                    <div class="iv-bar"><i style="width:${Math.min(100, Number(sc))}%"></i></div>
                  </div>`
                  )
                  .join('')}
              </div>

              <div class="iv-grid2">
                <div class="iv-fb-box is-ok">
                  <strong>✅ จุดแข็งที่ทำได้ดีแล้ว</strong>
                  <ul>${(ev.strengths || []).map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
                </div>
                <div class="iv-fb-box is-warn">
                  <strong>🎯 จุดที่ควรอัปเกรดเพิ่มก่อนวันจริง</strong>
                  <ul>${(ev.improvements || []).map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
                </div>
              </div>

              <div class="iv-sample-speech" style="background:#faf8ff">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
                  <strong style="font-family:var(--iv-fh);font-size:14px;color:var(--iv-accent)">✨ คำตอบฉบับอัปเกรด (ฟังแล้วลองฝึกพูดตามได้เลย!)</strong>
                  <div style="display:flex;gap:6px;flex-wrap:wrap">
                    <button type="button" class="iv-btn is-primary is-sm" id="ivSpeakUpgradedBtn">
                      ${ttsLoadingKey === 'upgraded' ? '⏳ กำลังสร้างเสียง…' : speakingKey === 'upgraded' ? `${ICO.stop} หยุดเสียง` : `${ICO.vol} ฟังเสียงคำตอบนี้`}
                    </button>
                    <button type="button" class="iv-btn is-soft is-sm" id="ivRegenEvalBtn" ${busyEval ? 'disabled' : ''}>
                      ${ICO.refresh} สร้างมุมมองใหม่
                    </button>
                  </div>
                </div>
                <div style="white-space:pre-wrap">${esc(ev.upgraded_answer || '')}</div>
              </div>

              <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding-top:4px">
                <button type="button" class="iv-btn is-danger is-sm" id="ivFollowupBtn" ${busyFollowup ? 'disabled' : ''}>
                  ${ICO.flame} ${busyFollowup ? 'กรรมการกำลังคิดคำถามจี้ต่อ…' : 'ให้กรรมการถามจี้ต่อจากคำตอบนี้!'}
                </button>
                ${
                  qIdx < questions.length - 1
                    ? `<button type="button" class="iv-btn is-primary is-sm" id="ivNextQBtn">ไปคำถามข้อถัดไป (ข้อ ${qIdx + 2}/${questions.length}) →</button>`
                    : `<button type="button" class="iv-btn is-primary is-sm" id="ivRefreshBankBtn">ดึงคำถามชุดใหม่ฝึกต่อ →</button>`
                }
              </div>

              ${
                fu
                  ? `<div class="iv-followup-card">
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                        <strong style="font-family:var(--iv-fh);font-size:15px;color:var(--iv-err)">🔥 กรรมการถามจี้ต่อ (Follow-up Probe)</strong>
                        <button type="button" class="iv-btn is-primary is-sm" id="ivSpeakFollowupBtn">
                          ${ttsLoadingKey === 'followup' ? '⏳ กำลังสร้างเสียง…' : speakingKey === 'followup' ? `${ICO.stop} หยุดเสียง` : `${ICO.vol} ฟังคำถามจี้ต่อ`}
                        </button>
                      </div>
                      <div style="font-family:var(--iv-fh);font-size:16px;font-weight:700;color:var(--iv-ink);line-height:1.6">${esc(fu.followup_question)}</div>
                      ${fu.intent ? `<small style="color:var(--iv-ink-2)"><b>กรรมการวัดอะไร:</b> ${esc(fu.intent)}</small>` : ''}
                      ${fu.hint ? `<small style="color:var(--iv-accent)"><b>💡 แนวทางรับมือ:</b> ${esc(fu.hint)}</small>` : ''}
                      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
                        <button type="button" class="iv-mic-btn ${isRecording && activeRecTarget === 'followup' ? 'is-rec' : ''}" id="ivMicFuBtn" style="padding:7px 14px;font-size:12.4px">
                          ${isRecording && activeRecTarget === 'followup' ? `${ICO.stop} หยุดพูด` : `${ICO.mic} กดพูดตอบคำถามจี้ต่อ`}
                        </button>
                      </div>
                      <textarea class="iv-textarea" id="ivFollowupReply" style="min-height:86px" placeholder="ซ้อมตอบคำถามจี้ต่อตรงนี้เพื่อฝึกไหวพริบ...">${esc(fu.reply || '')}</textarea>
                    </div>`
                  : ''
              }
            </section>`
          : ''
      }
    `;
  }

  // ---------------- View 3: Practice History ----------------
  function renderHistoryView() {
    return `
      <section class="iv-card">
        <div class="iv-card-head">
          <div>
            <h2>📈 ประวัติและคะแนนพัฒนาการการซ้อมสัมภาษณ์</h2>
            <p>เก็บสถิติการฝึกซ้อมของคุณไว้ติดตามพัฒนาการก่อนเข้าห้องสัมภาษณ์จริง</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <span class="iv-pill is-accent">ซ้อมแล้ว ${histStats.total_practiced} ข้อ</span>
            ${histStats.avg_score ? `<span class="iv-pill is-ok">คะแนนเฉลี่ย ${histStats.avg_score}/100</span>` : ''}
          </div>
        </div>
        ${
          !historyList.length
            ? `<div style="text-align:center;padding:32px 12px;color:var(--iv-muted)">ยังไม่มีประวัติการซ้อม — ลองเริ่มซ้อมคำถามแรกกับน้อง Mito ได้เลยครับ!</div>`
            : `<div style="display:flex;flex-direction:column;gap:10px">
                ${historyList
                  .map(
                    (h) => `
                  <div class="iv-hist-card">
                    <div style="flex:1;min-width:220px">
                      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:5px">
                        <span class="iv-pill is-accent">${esc(h.faculty)}</span>
                        <span class="iv-pill">${esc(String(h.university || '').replace(/^มหาวิทยาลัย/, 'ม.'))}</span>
                        ${h.project_name ? `<span class="iv-pill">${esc(h.project_name)}</span>` : ''}
                      </div>
                      <strong style="display:block;font-family:var(--iv-fh);font-size:14.2px;color:var(--iv-ink)">${esc(String(h.question || '').slice(0, 120))}${String(h.question || '').length > 120 ? '…' : ''}</strong>
                      <small style="color:var(--iv-muted);font-size:12px">${h.created_at ? new Date(String(h.created_at).replace(' ', 'T') + 'Z').toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }) : ''}</small>
                    </div>
                    <span class="iv-pill ${Number(h.overall_score) >= 80 ? 'is-ok' : 'is-warn'}" style="font-size:14px;padding:7px 14px">${Number(h.overall_score || 0)} / 100</span>
                  </div>`
                  )
                  .join('')}
              </div>`
        }
      </section>
    `;
  }

  // ---------------- Main Render & Events ----------------
  function render() {
    renderHeader();
    app.innerHTML = `
      ${toastMsg ? `<div class="iv-toast is-${toastTone}">${esc(toastMsg)}</div>` : ''}
      <nav class="iv-nav-tabs" role="tablist">
        <button type="button" class="iv-nav-tab ${activeTab === 'setup' ? 'is-active' : ''}" data-tab="setup">🎯 ตั้งค่าห้องซ้อม</button>
        <button type="button" class="iv-nav-tab ${activeTab === 'studio' ? 'is-active' : ''}" data-tab="studio">🎙️ ห้องสัมภาษณ์สด ${questions.length ? `(${qIdx + 1}/${questions.length})` : ''}</button>
        <button type="button" class="iv-nav-tab ${activeTab === 'history' ? 'is-active' : ''}" data-tab="history">📈 ประวัติซ้อม (${historyList.length})</button>
      </nav>
      ${activeTab === 'setup' ? renderSetupView() : activeTab === 'studio' ? renderStudioView() : renderHistoryView()}
    `;
    bindEvents();
  }

  function syncSetupInputs() {
    const f = app.querySelector('#ivFacInp')?.value;
    const mj = app.querySelector('#ivMajorInp')?.value;
    const u = app.querySelector('#ivUniInp')?.value;
    const pr = app.querySelector('#ivProjInp')?.value;
    const hl = app.querySelector('#ivQuickHighlight')?.value;
    if (f !== undefined) cfg.faculty = f.trim() || cfg.faculty;
    if (mj !== undefined) cfg.major = mj.trim();
    if (u !== undefined) cfg.university = u.trim() || cfg.university;
    if (pr !== undefined) cfg.project_name = pr.trim();
    if (hl !== undefined && hl.trim()) {
      if (!cfg.items.length || cfg.items[0].title !== hl.trim()) {
        cfg.items = [{ title: hl.trim(), role: '', hours: 0 }, ...cfg.items.slice(1)];
      }
    }
  }

  function bindEvents() {
    app.querySelectorAll('[data-tab]').forEach((b) => {
      b.onclick = () => {
        if (activeTab === 'setup') syncSetupInputs();
        activeTab = b.dataset.tab;
        render();
      };
    });

    app.querySelector('#ivBannerUnlockBtn')?.addEventListener('click', openPassUnlockModal);
    app.querySelectorAll('[data-pick-eport]').forEach((b) => {
      b.onclick = () => {
        const found = eportFolders.find((x) => x.id === b.dataset.pickEport);
        if (found) {
          applyEportFolder(found);
          fetchLiveProjectsForInterview(cfg.faculty, cfg.major, cfg.university, false);
          showToast(`ดึงข้อมูลแฟ้ม “${found.name}” (${found.items.length} ผลงานจริง) เข้าห้องซ้อมแล้ว!`);
        }
      };
    });
    app.querySelectorAll('[data-pick-fac]').forEach((b) => {
      b.onclick = () => {
        syncSetupInputs();
        cfg.faculty = b.dataset.pickFac;
        cfg.major = getMajorsClient(cfg.faculty, cfg.university)[0] || '';
        cfg.project_name = getFallbackProjectsClient(cfg.faculty, cfg.major, cfg.university)[0]?.name || '';
        linkedEportId = '';
        fetchLiveProjectsForInterview(cfg.faculty, cfg.major, cfg.university, false);
      };
    });
    app.querySelectorAll('[data-pick-uni]').forEach((b) => {
      b.onclick = () => {
        syncSetupInputs();
        cfg.university = b.dataset.pickUni;
        const mjs = getMajorsClient(cfg.faculty, cfg.university);
        if (!mjs.includes(cfg.major)) cfg.major = mjs[0] || '';
        cfg.project_name = getFallbackProjectsClient(cfg.faculty, cfg.major, cfg.university)[0]?.name || '';
        linkedEportId = '';
        fetchLiveProjectsForInterview(cfg.faculty, cfg.major, cfg.university, false);
      };
    });
    app.querySelectorAll('[data-pick-major]').forEach((b) => {
      b.onclick = () => {
        syncSetupInputs();
        cfg.major = b.dataset.pickMajor;
        cfg.project_name = getFallbackProjectsClient(cfg.faculty, cfg.major, cfg.university)[0]?.name || '';
        fetchLiveProjectsForInterview(cfg.faculty, cfg.major, cfg.university, false);
      };
    });
    app.querySelector('#ivRefreshProjBtn')?.addEventListener('click', () => {
      syncSetupInputs();
      fetchLiveProjectsForInterview(cfg.faculty, cfg.major, cfg.university, true);
    });
    app.querySelectorAll('[data-pick-proj]').forEach((b) => {
      b.onclick = () => { syncSetupInputs(); cfg.project_name = b.dataset.pickProj; render(); };
    });
    app.querySelectorAll('[data-pick-mode]').forEach((b) => {
      b.onclick = () => { syncSetupInputs(); cfg.mode = b.dataset.pickMode; render(); };
    });
    app.querySelectorAll('[data-pick-style]').forEach((b) => {
      b.onclick = () => { syncSetupInputs(); cfg.interviewerStyle = b.dataset.pickStyle; render(); };
    });
    app.querySelectorAll('[data-pick-gender]').forEach((b) => {
      b.onclick = () => {
        if (activeTab === 'setup') syncSetupInputs();
        stopSpeaking(false);
        cfg.voiceGender = b.dataset.pickGender;
        if (activeTab === 'studio' && questions[qIdx]) prefetchQuestionAudio(questions[qIdx]);
        render();
      };
    });
    app.querySelector('#ivStartSessionBtn')?.addEventListener('click', () => {
      syncSetupInputs();
      loadQuestionsAndEnter(false);
    });

    // Live Studio Events
    app.querySelector('#ivBackToSetupBtn')?.addEventListener('click', () => {
      stopSpeaking(false);
      stopRecording(false);
      stopTimer();
      activeTab = 'setup';
      render();
    });
    app.querySelector('#ivRefreshBankBtn')?.addEventListener('click', () => loadQuestionsAndEnter(true));
    app.querySelectorAll('[data-q-idx]').forEach((b) => {
      b.onclick = () => {
        const ta = app.querySelector('#ivAnswerBox');
        if (ta && questions[qIdx]) answersMap[questions[qIdx].id] = ta.value;
        stopSpeaking(false);
        stopRecording(false);
        qIdx = Number(b.dataset.qIdx);
        resetTimerForQuestion(questions[qIdx]);
        prefetchQuestionAudio(questions[qIdx]);
        render();
      };
    });

    const curQ = questions[qIdx];
    app.querySelector('#ivSpeakQBtn')?.addEventListener('click', () => curQ && speakText(curQ.question, cfg.interviewerStyle, 'q'));
    app.querySelector('#ivSpeakHintBtn')?.addEventListener('click', () => {
      const sp = curQ && hintsMap[curQ.id]?.sample_speech;
      if (sp) speakText(sp, 'coach', 'hint');
    });
    app.querySelector('#ivSpeakUpgradedBtn')?.addEventListener('click', () => {
      const up = curQ && evalsMap[curQ.id]?.upgraded_answer;
      if (up) speakText(up, 'coach', 'upgraded');
    });
    app.querySelector('#ivSpeakFollowupBtn')?.addEventListener('click', () => {
      const fq = curQ && followupsMap[curQ.id]?.followup_question;
      if (fq) speakText(fq, cfg.interviewerStyle, 'followup');
    });
    app.querySelectorAll('[data-spd]').forEach((b) => {
      b.onclick = () => {
        cfg.voiceRate = Number(b.dataset.spd);
        if (currentAudio) currentAudio.playbackRate = cfg.voiceRate;
        render();
      };
    });
    app.querySelector('#ivToggleTimerBtn')?.addEventListener('click', () => {
      if (timerRunning) stopTimer(); else startTimer();
      render();
    });
    app.querySelector('#ivCoThinkBtn')?.addEventListener('click', () => {
      if (curQ && hintsMap[curQ.id]) { delete hintsMap[curQ.id]; render(); return; }
      requestCoThinkHint();
    });
    app.querySelector('#ivMicMainBtn')?.addEventListener('click', () => toggleRecording('main'));
    app.querySelector('#ivMicFuBtn')?.addEventListener('click', () => toggleRecording('followup'));
    app.querySelector('#ivAnswerBox')?.addEventListener('input', (e) => { if (curQ) answersMap[curQ.id] = e.target.value; });
    app.querySelector('#ivFollowupReply')?.addEventListener('input', (e) => { if (curQ && followupsMap[curQ.id]) followupsMap[curQ.id].reply = e.target.value; });
    app.querySelector('#ivSubmitEvalBtn')?.addEventListener('click', () => submitEvaluation(false));
    app.querySelector('#ivRegenEvalBtn')?.addEventListener('click', () => submitEvaluation(true));
    app.querySelector('#ivFollowupBtn')?.addEventListener('click', triggerFollowupProbe);
    app.querySelector('#ivNextQBtn')?.addEventListener('click', () => {
      stopSpeaking(false);
      stopRecording(false);
      qIdx = Math.min(questions.length - 1, qIdx + 1);
      resetTimerForQuestion(questions[qIdx]);
      prefetchQuestionAudio(questions[qIdx]);
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  async function refreshQuotaAndHistory() {
    try {
      const res = await apiFetch('/api/interview/quota', {
        method: 'POST',
        body: JSON.stringify({
          active_course_ids: passStatus?.active_courses?.map((c) => c.id) || [],
          guest_id: getOrCreateGuestId()
        })
      });
      if (res.quota) quota = res.quota;
      if (Array.isArray(res.history)) historyList = res.history;
      if (res.stats) histStats = res.stats;
    } catch {}
  }

  function refreshHistoryQuietly() {
    refreshQuotaAndHistory().then(() => renderHeader());
  }

  async function boot() {
    const withTimeout = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(() => r(null), ms))]);
    try {
      const client = sb();
      if (client?.auth?.getSession) {
        const { data } = await withTimeout(client.auth.getSession(), 3000) || {};
        if (data?.session?.user) {
          authUser = data.session.user;
          accessToken = data.session.access_token || '';
          // Quietly enrich member nickname
          client.rpc('bioare_student_sync30').then((r) => {
            const stu = r?.data?.student || r?.data;
            if (stu && (stu.nickname || stu.full_name || stu.name)) {
              memberCache = stu;
              renderHeader();
            }
          }, () => {});
        }
      }
    } catch {}

    discoverLocalEportFolders();

    // Check deep link from ePort (?folder=fld-xxx)
    const qs = new URLSearchParams(location.search);
    const reqFolderId = qs.get('folder') || '';
    if (reqFolderId) {
      const match = eportFolders.find((f) => f.id === reqFolderId);
      if (match) applyEportFolder(match);
    } else if (eportFolders.length) {
      applyEportFolder(eportFolders[0]);
    }
    if (qs.get('faculty')) cfg.faculty = qs.get('faculty');
    if (qs.get('major')) cfg.major = qs.get('major');
    if (qs.get('university')) cfg.university = qs.get('university');
    if (qs.get('project')) cfg.project_name = qs.get('project');
    if (!cfg.major) cfg.major = getMajorsClient(cfg.faculty, cfg.university)[0] || '';
    liveProjects = getFallbackProjectsClient(cfg.faculty, cfg.major, cfg.university);

    render();
    fetchLiveProjectsForInterview(cfg.faculty, cfg.major, cfg.university, false);

    // Non-blocking Exam Pass + Quota sync
    withTimeout(window.BioExamPass30?.fetchStatus?.().catch(() => null), 4000).then(async (st) => {
      if (st) passStatus = st;
      await refreshQuotaAndHistory();
      render();
    });

    // Auto-start if user clicked "ซ้อมสัมภาษณ์จากแฟ้มนี้" inside ePort!
    if (qs.get('autostart') === '1') {
      loadQuestionsAndEnter(false);
    }
  }

  boot();
})();
