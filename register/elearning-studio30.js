/* BioAre E-Learning Studio v30.75
 * 1) Timestamped Notes & Course Summary Export
 * 2) Timestamped Lesson Q&A (linked with Manager Reply Inbox)
 * 3) Side-by-Side Split-Screen PDF Sheet Viewer
 * 4) Ask Mito AI in Classroom + Keyboard Shortcuts (Space, Left/Right, F, M, N)
 * 5) Auto Course Completion Certificate PNG Generator
 * 6) Cross-device Heartbeat (Continue Watching + Daily Learning Streak)
 */
(() => {
  'use strict';

  const esc = (v) =>
    String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const clock = (sec) => {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    return h ? `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}` : `${m}:${String(r).padStart(2, '0')}`;
  };

  const apiBase = () =>
    String(window.BIOARE_EXAM_API || window.BIOARE_CONFIG?.EXAM_API_URL || 'https://bioare-exam-api.arewarin-biology.workers.dev').replace(/\/+$/, '');

  const sb = () => window.AreWarinAPI?.sb;

  async function authHeaders() {
    try {
      const { data } = await sb().auth.getSession();
      const tk = data?.session?.access_token || '';
      return tk ? { Authorization: 'Bearer ' + tk, 'Content-Type': 'application/json' } : { 'Content-Type': 'application/json' };
    } catch {
      return { 'Content-Type': 'application/json' };
    }
  }

  async function apiReq(path, opts = {}) {
    const headers = await authHeaders();
    const res = await fetch(apiBase() + path, { ...opts, headers: { ...headers, ...(opts.headers || {}) } });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  }

  // Convert Google Drive file link -> /preview for crisp inline iframe viewing
  function toEmbedPdfUrl(url) {
    const s = String(url || '').trim();
    if (!s) return '';
    const m =
      s.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i) ||
      s.match(/drive\.google\.com\/open\?[^#]*id=([a-zA-Z0-9_-]+)/i) ||
      s.match(/drive\.google\.com\/uc\?[^#]*id=([a-zA-Z0-9_-]+)/i);
    if (m && m[1]) return `https://drive.google.com/file/d/${m[1]}/preview`;
    return s;
  }

  let hudEl = null;
  let hudTimer = null;
  function showHud(text) {
    if (!hudEl) {
      hudEl = document.createElement('div');
      hudEl.className = 'el30-hud';
      document.body.append(hudEl);
    }
    hudEl.textContent = text;
    hudEl.classList.add('is-show');
    clearTimeout(hudTimer);
    hudTimer = setTimeout(() => hudEl?.classList.remove('is-show'), 900);
  }

  const state = {
    course: null,
    lesson: null,
    lessonIndex: -1,
    activeTab: 'notes', // notes | qa | keys
    notes: [],
    qa: [],
    splitOpen: false,
    splitUrl: '',
    splitRawUrl: '',
    splitTitle: '',
    studentName: '',
    lastHeartbeatAt: 0
  };

  async function resolveStudentName() {
    if (state.studentName) return state.studentName;
    try {
      const { data } = await sb().auth.getUser();
      const u = data?.user;
      if (u) {
        const meta = u.user_metadata || {};
        state.studentName = meta.full_name || meta.name || meta.nickname || (u.email || '').split('@')[0] || 'นักเรียน BioAre';
      }
    } catch {}
    return state.studentName || 'นักเรียน BioAre';
  }

  // LocalStorage fallback cache for notes (in case offline or instant paint)
  const lsNotesKey = (cid, lid) => `bioare_el_notes_v1:${cid}:${lid}`;
  function readLocalNotes(cid, lid) {
    try { return JSON.parse(localStorage.getItem(lsNotesKey(cid, lid)) || '[]'); } catch { return []; }
  }
  function writeLocalNotes(cid, lid, list) {
    try { localStorage.setItem(lsNotesKey(cid, lid), JSON.stringify(list || [])); } catch {}
  }

  // Heartbeat -> Cloudflare D1 + localStorage (powers Member Portal "Continue Watching" & Streak!)
  async function sendHeartbeat(force = false) {
    const hook = window.BioClassroomHook;
    const c = state.course;
    const l = state.lesson;
    if (!c || !l || !c.owned || c.isReplay) return;
    const now = Date.now();
    if (!force && now - state.lastHeartbeatAt < 12000) return;
    state.lastHeartbeatAt = now;

    const pos = Math.max(0, Math.floor(hook?.getTime?.() || l.seconds || 0));
    const dur = Math.max(0, Math.floor(hook?.getDuration?.() || l.duration || 0));
    const doneCnt = (c.lessons || []).filter((x) => x.done).length;
    const pct = Math.round((100 * doneCnt) / Math.max(1, (c.lessons || []).length));

    const payload = {
      course_id: String(c.id),
      course_title: String(c.title || ''),
      lesson_id: String(l.id || state.lessonIndex),
      lesson_title: String(l.title || ''),
      chapter: String(l.chapter || ''),
      position_sec: pos,
      duration_sec: dur,
      progress_pct: pct
    };

    try {
      localStorage.setItem('bioare_last_watch_v1', JSON.stringify({ ...payload, updated_at: new Date().toISOString() }));
    } catch {}

    try {
      await apiReq('/api/elearning/heartbeat', { method: 'POST', body: JSON.stringify(payload) });
    } catch {}
  }

  // Find best sheet for current lesson (lesson.sheet first, else chapter_sheets match)
  function findActiveSheet() {
    const c = state.course;
    const l = state.lesson;
    if (!c || !l) return null;
    if (l.sheet) return { path: l.sheet, title: `ชีทประกอบ: ${l.title}` };
    const cs = (c.chapter_sheets || []).find((x) => String(x.chapter || '').trim() === String(l.chapter || '').trim());
    if (cs && cs.path) return { path: cs.path, title: cs.title || `ชีทประจำบท: ${l.chapter}` };
    const firstCs = (c.chapter_sheets || []).find((x) => x.path);
    if (firstCs) return { path: firstCs.path, title: firstCs.title || 'ชีทประกอบคอร์ส' };
    return null;
  }

  // Inline Mito AI in Classroom (thinks & replies right below the video toolbar!)
  const lessonMitoCache = new Map();

  function formatMitoReply(raw) {
    return esc(String(raw || '').trim())
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/^\s*[-•]\s+/gm, '• ');
  }

  async function callMitoClassroom(question, history, topic) {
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
        page: 'ห้องเรียนวิดีโอ',
        topic: String(topic || '').slice(0, 48)
      }),
      signal: AbortSignal.timeout(30000)
    });
    if (res.status === 429) throw new Error('ขณะนี้น้อง Mito มีผู้ใช้งานจำนวนมาก กรุณารอสักครู่แล้วลองใหม่นะครับ');
    if (!res.ok) throw new Error('เชื่อมต่อน้อง Mito AI ไม่สำเร็จ กรุณาลองอีกครั้งครับ');
    const data = await res.json().catch(() => ({}));
    if (!data.reply) throw new Error('น้อง Mito ไม่สามารถตอบคำถามนี้ได้ในขณะนี้');
    return data.reply;
  }

  function renderLessonMitoBox(key, topic) {
    const slot = document.getElementById('el30MitoSlot');
    if (!slot) return;
    const st = lessonMitoCache.get(key);
    if (!st || !st.open) {
      slot.innerHTML = '';
      return;
    }
    const vis = (st.msgs || []).filter((m) => !m.hidden);
    const hasReply = vis.some((m) => m.role === 'model');
    const msgsHtml = vis
      .map((m) => `<div class="el30-mito-msg ${m.role === 'user' ? 'is-user' : 'is-ai'}">${m.role === 'user' ? esc(m.text) : formatMitoReply(m.text)}</div>`)
      .join('');
    const thinkHtml = st.loading
      ? `<div class="el30-mito-think-card">
          <div class="el30-mito-think"><span class="el30-mito-dots"><span></span><span></span><span></span></span><span>น้อง Mito กำลังสรุปบทเรียนและคิดคำอธิบายให้…</span></div>
          <div class="el30-mito-skel"><span style="width:94%"></span><span style="width:76%"></span><span style="width:58%"></span></div>
        </div>`
      : '';
    const errHtml = st.error
      ? `<div class="el30-mito-msg is-err">${esc(st.error)} <button type="button" class="el30-btn" data-el-mito-retry style="margin-left:6px;padding:4px 9px;font-size:11.5px">ลองใหม่ ↻</button></div>`
      : '';
    const chipsHtml =
      hasReply && !st.loading
        ? `<div class="el30-mito-chips">
            <button type="button" data-el-mito-chip="สรุปหัวใจสำคัญของบทเรียนนี้เป็น 3 ข้อย่อยสั้นๆ">✨ สรุปสั้น 3 ข้อ</button>
            <button type="button" data-el-mito-chip="จุดที่ออกสอบ A-Level บ่อยที่สุดในบทเรียนนี้คือเรื่องอะไร">🎯 จุดออกสอบ A-Level</button>
            <button type="button" data-el-mito-chip="ออกโจทย์ชีวะลองคิด 1 ข้อจากบทเรียนนี้พร้อมตัวเลือก ก-ง">📝 ขอโจทย์ลองคิด 1 ข้อ</button>
          </div>`
        : '';

    slot.innerHTML = `
      <div class="el30-mito-box">
        <div class="el30-mito-head">
          <div class="el30-mito-head-l">
            <span class="el30-mito-av"><img src="../website/assets/welcome.webp" alt="น้อง Mito" /></span>
            <div>
              <div class="el30-mito-title-row"><strong>น้อง Mito AI</strong><span class="el30-mito-badge">✦ ผู้ช่วยบทเรียนนี้</span></div>
              <small>สรุปเนื้อหาและตอบข้อสงสัยตรงใต้คลิปทันที</small>
            </div>
          </div>
          <button type="button" class="el30-mito-close" data-el-mito-close aria-label="ซ่อน">✕</button>
        </div>
        <div class="el30-mito-body">${msgsHtml}${thinkHtml}${errHtml}${chipsHtml}</div>
        <form class="el30-mito-form" data-el-mito-form>
          <input type="text" maxlength="400" placeholder="สงสัยตรงไหนในบทนี้ พิมพ์ถามน้อง Mito ต่อได้เลย…" ${st.loading ? 'disabled' : ''} />
          <button type="submit" ${st.loading ? 'disabled' : ''} aria-label="ส่งคำถาม">↑</button>
        </form>
      </div>
    `;
    slot.querySelector('[data-el-mito-close]')?.addEventListener('click', () => {
      st.open = false;
      renderLessonMitoBox(key, topic);
    });
    slot.querySelectorAll('[data-el-mito-chip]').forEach((cb) => {
      cb.onclick = () => {
        if (st.loading) return;
        runLessonMitoTurn(key, cb.dataset.elMitoChip, topic, false);
      };
    });
    slot.querySelector('[data-el-mito-retry]')?.addEventListener('click', () => {
      const lastU = [...(st.msgs || [])].reverse().find((m) => m.role === 'user');
      if (lastU) runLessonMitoTurn(key, lastU.text, topic, true);
    });
    slot.querySelector('[data-el-mito-form]')?.addEventListener('submit', (e) => {
      e.preventDefault();
      if (st.loading) return;
      const inp = e.target.querySelector('input');
      const txt = String(inp?.value || '').trim();
      if (!txt) return;
      if (/(?:\d[ -]?){9,}|\S+@\S+\.\S+|(?:password|รหัสผ่าน)\s*[:=]/i.test(txt)) {
        st.error = 'ช่วยลบข้อมูลส่วนตัวก่อนส่งข้อความนะครับ';
        renderLessonMitoBox(key, topic);
        return;
      }
      inp.value = '';
      runLessonMitoTurn(key, txt, topic, false);
    });
  }

  async function runLessonMitoTurn(key, promptText, topic, isRetry) {
    const st = lessonMitoCache.get(key);
    if (!st || st.loading) return;
    const history = (st.msgs || []).map((m) => ({ role: m.role, text: m.text }));
    if (!isRetry) st.msgs.push({ role: 'user', text: promptText, hidden: st.msgs.length === 0 });
    st.loading = true;
    st.error = '';
    renderLessonMitoBox(key, topic);
    try {
      const reply = await callMitoClassroom(promptText, isRetry ? history.slice(0, -1) : history, topic);
      st.msgs.push({ role: 'model', text: reply });
    } catch (err) {
      st.error = err.message || 'ยังเชื่อมต่อน้อง Mito ไม่ได้ กรุณาลองอีกครั้ง';
    } finally {
      st.loading = false;
      renderLessonMitoBox(key, topic);
    }
  }

  function askMitoAboutLesson() {
    const c = state.course;
    const l = state.lesson;
    if (!c || !l) return;
    const key = `${c.id}:${l.id || state.lessonIndex}`;
    const topic = c.title || l.chapter || 'ชีววิทยา';
    let st = lessonMitoCache.get(key);
    if (st && st.msgs.some((m) => m.role === 'model')) {
      st.open = !st.open;
      renderLessonMitoBox(key, topic);
      if (st.open) document.getElementById('el30MitoSlot')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return;
    }
    const prompt = `กำลังเรียนคอร์ส "${c.title || 'BioAre'}" บท "${l.chapter || ''}" เรื่อง "${l.title || ''}" ช่วยสรุปใจความสำคัญและจุดที่ออกสอบบ่อยของเรื่องนี้ให้กระชับเข้าใจง่ายหน่อยครับ`;
    st = { open: true, loading: false, error: '', msgs: [] };
    lessonMitoCache.set(key, st);
    document.getElementById('el30MitoSlot')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    runLessonMitoTurn(key, prompt, topic, false);
  }

  // Split-Screen PDF Sheet Viewer
  async function toggleSplitSheet(customPath, customTitle) {
    const ws = document.querySelector('.vc-workspace30');
    const stageCol = document.querySelector('.vc-stage-col30');
    if (!ws || !stageCol) return;

    if (state.splitOpen && !customPath) {
      state.splitOpen = false;
      ws.classList.remove('is-split-pdf30');
      ws.querySelector('#el30SplitWrap')?.remove();
      syncToolbarState();
      return;
    }

    const found = customPath ? { path: customPath, title: customTitle || 'ชีทเรียน BioAre' } : findActiveSheet();
    if (!found) {
      showHud('ยังไม่มีไฟล์ชีทในบทนี้ครับ');
      return;
    }

    showHud('📄 กำลังเปิดชีทคู่กับคลิป…');
    let rawUrl = found.path;
    try {
      if (window.BioClassroomHook?.resolveFile) {
        rawUrl = await window.BioClassroomHook.resolveFile(found.path);
      }
    } catch {
      alert('ยังโหลดไฟล์ชีทไม่สำเร็จ กรุณาลองใหม่อีกครั้งครับ');
      return;
    }

    state.splitOpen = true;
    state.splitRawUrl = rawUrl;
    state.splitUrl = toEmbedPdfUrl(rawUrl);
    state.splitTitle = found.title;

    ws.classList.add('is-split-pdf30');
    ws.querySelector('#el30SplitWrap')?.remove();

    const wrap = document.createElement('div');
    wrap.id = 'el30SplitWrap';
    wrap.className = 'el30-split-wrap';
    wrap.innerHTML = `
      <div class="el30-split-head">
        <strong>📄 ${esc(state.splitTitle)}</strong>
        <div class="el30-split-actions">
          <a href="${esc(state.splitRawUrl)}" target="_blank" rel="noopener noreferrer">เปิดแท็บใหม่ ↗</a>
          <button type="button" id="el30CloseSplit">✕ ปิดชีท</button>
        </div>
      </div>
      <iframe class="el30-split-frame" src="${esc(state.splitUrl)}" title="${esc(state.splitTitle)}" allow="autoplay"></iframe>
    `;
    // On desktop split grid, place right after .vc-stage-col30 so it sits side-by-side in column 2!
    stageCol.after(wrap);
    wrap.querySelector('#el30CloseSplit').onclick = () => toggleSplitSheet();
    syncToolbarState();
    if (window.innerWidth < 1040) wrap.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function syncToolbarState() {
    const btn = document.getElementById('el30SplitBtn');
    if (!btn) return;
    btn.classList.toggle('is-active', state.splitOpen);
    btn.textContent = state.splitOpen ? '📄 ปิดชีทคู่กับคลิป' : '📄 เปิดชีทคู่กับคลิป';
  }

  // Generate High-Resolution Course Completion Certificate PNG (1600 x 1130)
  async function generateCertificateDataUrl(course, isPreview = false) {
    const studentName = await resolveStudentName();
    const totalSec = (course.lessons || []).reduce((s, l) => s + Math.max(0, Number(l.duration) || 0), 0);
    const hrs = totalSec >= 3600 ? `${(totalSec / 3600).toFixed(1)} ชั่วโมง` : `${Math.max(1, Math.round(totalSec / 60))} นาที`;
    const todayTh = new Date().toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Bangkok' });
    const rawKey = `${course.id || 'BIO'}-${studentName}-${new Date().getFullYear()}`;
    let hash = 0;
    for (let i = 0; i < rawKey.length; i++) hash = ((hash << 5) - hash + rawKey.charCodeAt(i)) | 0;
    const verifyCode = `BIO-CERT-${Math.abs(hash).toString(36).toUpperCase().slice(0, 6).padStart(6, '0')}`;

    const cv = document.createElement('canvas');
    cv.width = 1600;
    cv.height = 1130;
    const ctx = cv.getContext('2d');

    // Soft Lavender-Cream Diploma Canvas
    const bg = ctx.createLinearGradient(0, 0, 1600, 1130);
    bg.addColorStop(0, '#fcfbff');
    bg.addColorStop(0.5, '#f6f2ff');
    bg.addColorStop(1, '#fffdf5');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1600, 1130);

    // Aurora Corner Glows
    const g1 = ctx.createRadialGradient(180, 160, 20, 180, 160, 480);
    g1.addColorStop(0, 'rgba(139, 92, 246, 0.18)');
    g1.addColorStop(1, 'rgba(139, 92, 246, 0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, 800, 700);

    const g2 = ctx.createRadialGradient(1420, 960, 20, 1420, 960, 520);
    g2.addColorStop(0, 'rgba(245, 158, 11, 0.16)');
    g2.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = g2;
    ctx.fillRect(800, 450, 800, 680);

    // Double Luxury Border (Purple + Gold)
    ctx.strokeStyle = '#6c49db';
    ctx.lineWidth = 8;
    ctx.strokeRect(42, 42, 1516, 1046);

    ctx.strokeStyle = '#d9a441';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(62, 62, 1476, 1006);

    // Top Crest Pill
    ctx.fillStyle = '#5a38c9';
    ctx.beginPath();
    ctx.roundRect(610, 108, 380, 54, 27);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 22px Anuphan, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✦  BIOARE ACADEMY  ✦', 800, 143);

    // Title
    ctx.fillStyle = '#2d1a6e';
    ctx.font = '800 58px Anuphan, sans-serif';
    ctx.fillText('เกียรติบัตรฉบับนี้ให้ไว้เพื่อแสดงว่า', 800, 250);

    ctx.fillStyle = '#8b6f2e';
    ctx.font = '700 21px Anuphan, sans-serif';
    ctx.fillText('CERTIFICATE OF COMPLETION', 800, 294);

    // Student Name
    ctx.fillStyle = '#4c26b8';
    ctx.font = '800 72px Anuphan, sans-serif';
    ctx.fillText(studentName, 800, 412);

    // Gold underline under student name
    const lineGrad = ctx.createLinearGradient(420, 442, 1180, 442);
    lineGrad.addColorStop(0, 'rgba(217,164,65,0)');
    lineGrad.addColorStop(0.5, '#d9a441');
    lineGrad.addColorStop(1, 'rgba(217,164,65,0)');
    ctx.strokeStyle = lineGrad;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(420, 442);
    ctx.lineTo(1180, 442);
    ctx.stroke();

    // Subtitle
    ctx.fillStyle = '#4b406e';
    ctx.font = '600 30px "IBM Plex Sans Thai", sans-serif';
    ctx.fillText('ได้ผ่านการเรียนรู้และสำเร็จหลักสูตรออนไลน์ครบถ้วนตามเกณฑ์ของสถาบัน', 800, 514);

    // Course Name Box
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.strokeStyle = '#d7caf9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(190, 558, 1220, 146, 26);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#25155b';
    ctx.font = '800 42px Anuphan, sans-serif';
    const cTitle = String(course.title || 'BioAre Video Course');
    ctx.fillText(cTitle.length > 44 ? cTitle.slice(0, 43) + '…' : cTitle, 800, 628);

    ctx.fillStyle = '#6b5e91';
    ctx.font = '600 24px "IBM Plex Sans Thai", sans-serif';
    ctx.fillText(`ผู้สอน: ${course.teacher || 'ทีมติวเตอร์ BioAre'}   ·   จำนวน ${(course.lessons || []).length} บทเรียน (${hrs})`, 800, 676);

    // Date & Signatures
    ctx.fillStyle = '#5a4e80';
    ctx.font = '600 24px "IBM Plex Sans Thai", sans-serif';
    ctx.fillText(`ให้ไว้ ณ วันที่ ${todayTh}`, 800, 776);

    // Left Signature (Tutor)
    ctx.strokeStyle = '#8b7cb8';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(260, 915); ctx.lineTo(620, 915); ctx.stroke();
    ctx.fillStyle = '#2f1c73';
    ctx.font = '800 28px Anuphan, sans-serif';
    ctx.fillText(course.teacher || 'พี่อาร์ BioAre', 440, 895);
    ctx.fillStyle = '#6f6494';
    ctx.font = '600 21px "IBM Plex Sans Thai", sans-serif';
    ctx.fillText('ผู้สอนประจำหลักสูตร', 440, 954);

    // Center Gold Seal
    ctx.fillStyle = '#fef3c7';
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(800, 905, 62, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#92400e';
    ctx.font = '800 20px Anuphan, sans-serif';
    ctx.fillText('VERIFIED', 800, 900);
    ctx.font = '800 18px Anuphan, sans-serif';
    ctx.fillText('100%', 800, 928);

    // Right Signature (Academy)
    ctx.strokeStyle = '#8b7cb8';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(980, 915); ctx.lineTo(1340, 915); ctx.stroke();
    ctx.fillStyle = '#2f1c73';
    ctx.font = '800 28px Anuphan, sans-serif';
    ctx.fillText('BioAre Academy', 1160, 895);
    ctx.fillStyle = '#6f6494';
    ctx.font = '600 21px "IBM Plex Sans Thai", sans-serif';
    ctx.fillText('สถาบันกวดวิชา BioAre · Corin Biosphere', 1160, 954);

    // Verify Serial Footer
    ctx.fillStyle = '#8b80ad';
    ctx.font = '600 18px monospace';
    ctx.fillText(`Verify ID: ${verifyCode}  ·  https://bioare.online`, 800, 1036);

    if (isPreview) {
      ctx.save();
      ctx.translate(800, 565);
      ctx.rotate(-0.28);
      ctx.fillStyle = 'rgba(108, 73, 219, 0.14)';
      ctx.font = '800 96px Anuphan, sans-serif';
      ctx.fillText('SAMPLE PREVIEW', 0, 0);
      ctx.restore();
    }

    return { dataUrl: cv.toDataURL('image/png'), verifyCode };
  }

  async function openCertificateModal(course, isUnlocked) {
    const { dataUrl, verifyCode } = await generateCertificateDataUrl(course, !isUnlocked);
    const back = document.createElement('div');
    back.className = 'el30-modal-back';
    back.innerHTML = `
      <div class="el30-modal">
        <div class="el30-modal-head">
          <h3>🎓 ${isUnlocked ? 'เกียรติบัตรเรียนจบคอร์ส BioAre' : 'ตัวอย่างเกียรติบัตร (ปลดล็อกเมื่อเรียนครบ 100%)'}</h3>
          <button type="button" class="el30-btn" id="el30CloseCert">✕ ปิด</button>
        </div>
        <img class="el30-cert-preview" src="${dataUrl}" alt="BioAre Certificate" />
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
          <small style="color:#6c6291;font-size:12.5px">รหัสตรวจสอบ: <b>${esc(verifyCode)}</b></small>
          ${
            isUnlocked
              ? `<a class="el30-btn is-primary" href="${dataUrl}" download="BioAre-Certificate-${esc(verifyCode)}.png">⬇ ดาวน์โหลดเกียรติบัตร (PNG)</a>`
              : `<span style="font:700 12.5px Anuphan,sans-serif;color:#92400e">✨ เรียนอีกนิดให้ครบ 100% เพื่อดาวน์โหลดไฟล์จริงแบบไม่มีลายน้ำครับ</span>`
          }
        </div>
      </div>
    `;
    back.onclick = (e) => { if (e.target === back) back.remove(); };
    back.querySelector('#el30CloseCert').onclick = () => back.remove();
    document.body.append(back);
  }

  // Render / refresh Certificate Box inside Course Progress header (.vc-pl-head30)
  function renderCertificateBox(course) {
    if (!course || !course.owned || course.isReplay) return;
    const head = document.querySelector('#summary27 .vc-pl-head30');
    if (!head) return;
    const total = (course.lessons || []).length;
    const done = (course.lessons || []).filter((l) => l.done).length;
    const pct = Math.round((100 * done) / Math.max(1, total));
    const unlocked = total > 0 && done >= total;
    const remain = Math.max(0, total - done);

    let box = document.getElementById('el30CertBox');
    if (!box) {
      box = document.createElement('div');
      box.id = 'el30CertBox';
      head.append(box);
    }
    box.className = `el30-cert-box ${unlocked ? 'is-ready' : ''}`;
    box.innerHTML = `
      <div class="el30-cert-row">
        <div>
          <strong>${unlocked ? '🏆 ปลดล็อกเกียรติบัตร BioAre แล้ว!' : '🎓 เกียรติบัตรเรียนจบคอร์ส'}</strong>
          <small>${unlocked ? 'ดาวน์โหลดไฟล์ภาพ PNG เก็บลงพอร์ต TCAS หรือแชร์ได้เลย' : `เรียนครบ ${pct}% · เหลืออีก ${remain} บทเพื่อปลดล็อก`}</small>
        </div>
        <button type="button" class="el30-cert-btn" id="el30CertBtn">${unlocked ? '🎓 รับเกียรติบัตร PNG' : '👁️ ดูตัวอย่าง'}</button>
      </div>
    `;
    box.querySelector('#el30CertBtn').onclick = () => openCertificateModal(course, unlocked);
  }

  // Export All Course Notes Summary Modal
  async function openCourseNotesModal() {
    const c = state.course;
    if (!c) return;
    let allNotes = [];
    try {
      const res = await apiReq(`/api/elearning/notes?course_id=${encodeURIComponent(c.id)}`);
      allNotes = res.notes || [];
    } catch {
      allNotes = state.notes || [];
    }
    const textDump = allNotes.length
      ? allNotes.map((n) => `[${n.lesson_title || 'บทเรียน'} · ${clock(n.timestamp_sec)}] ${n.content}`).join('\n')
      : 'ยังไม่มีโน้ตในคอร์สนี้';

    const back = document.createElement('div');
    back.className = 'el30-modal-back';
    back.innerHTML = `
      <div class="el30-modal">
        <div class="el30-modal-head">
          <h3>🖨️ สรุปโน้ตทั้งหมดในคอร์ส (${allNotes.length} รายการ)</h3>
          <button type="button" class="el30-btn" id="el30CloseSum">✕ ปิด</button>
        </div>
        <div class="el30-list">
          ${
            allNotes.length
              ? allNotes
                  .map(
                    (n) => `
                  <div class="el30-item">
                    <div class="el30-item-head">
                      <strong style="font-size:13px;color:#3d2294">${esc(n.lesson_title || 'บทเรียน')}</strong>
                      <span class="el30-ts-pill">⏱ ${clock(n.timestamp_sec)}</span>
                    </div>
                    <p class="el30-item-text">${esc(n.content)}</p>
                  </div>`
                  )
                  .join('')
              : `<div class="el30-empty">ยังไม่มีโน้ตที่บันทึกไว้ในคอร์สนี้ครับ ลองกดปักโน้ตระหว่างดูคลิปดูนะ!</div>`
          }
        </div>
        <div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap">
          <button type="button" class="el30-btn" id="el30CopyAll">📋 คัดลอกสรุปทั้งหมด</button>
          <button type="button" class="el30-btn is-primary" id="el30PrintAll">🖨️ พิมพ์ / บันทึก PDF</button>
        </div>
      </div>
    `;
    back.onclick = (e) => { if (e.target === back) back.remove(); };
    back.querySelector('#el30CloseSum').onclick = () => back.remove();
    back.querySelector('#el30CopyAll').onclick = async (e) => {
      try {
        await navigator.clipboard.writeText(textDump);
        e.target.textContent = '✓ คัดลอกแล้ว!';
      } catch {
        alert('คัดลอกไม่สำเร็จ');
      }
    };
    back.querySelector('#el30PrintAll').onclick = () => {
      const w = window.open('', '_blank', 'width=820,height=720');
      if (!w) return;
      w.document.write(`<!doctype html><html lang="th"><head><meta charset="utf-8"><title>สรุปโน้ต · ${esc(c.title)}</title><style>body{font-family:"IBM Plex Sans Thai",sans-serif;padding:28px;color:#221a3d}h1{font-size:20px;margin:0 0 6px}p.sub{color:#666;margin:0 0 18px}.n{padding:10px 14px;border:1px solid #ddd;border-radius:10px;margin-bottom:10px}.n b{color:#4c26b8}</style></head><body><h1>📝 สรุปโน้ตคอร์ส: ${esc(c.title)}</h1><p class="sub">พิมพ์จาก BioAre E-Learning Studio · ${new Date().toLocaleDateString('th-TH')}</p>${allNotes.map((n) => `<div class="n"><b>${esc(n.lesson_title || 'บทเรียน')} · นาที ${clock(n.timestamp_sec)}</b><div>${esc(n.content)}</div></div>`).join('')}</body></html>`);
      w.document.close();
      w.focus();
      w.print();
    };
    document.body.append(back);
  }

  // Render Classroom Action Bar + Study Studio Panel right under the video player
  function mountClassroomStudio() {
    const slot = document.getElementById('watch27');
    if (!slot || !state.course || !state.lesson) return;

    slot.querySelector('#el30Bar')?.remove();
    slot.querySelector('#el30MitoSlot')?.remove();
    slot.querySelector('#el30Studio')?.remove();

    const sheetObj = findActiveSheet();
    const bar = document.createElement('div');
    bar.id = 'el30Bar';
    bar.className = 'el30-bar';
    bar.innerHTML = `
      <div class="el30-bar-grid">
        <button type="button" class="el30-btn is-primary" id="el30QuickNoteBtn">📌 ปักโน้ตณเวลานี้</button>
        ${sheetObj ? `<button type="button" class="el30-btn ${state.splitOpen ? 'is-active' : ''}" id="el30SplitBtn">${state.splitOpen ? '📄 ปิดชีทคู่คลิป' : '📄 เปิดชีทคู่คลิป'}</button>` : ''}
        <button type="button" class="el30-btn is-mito" id="el30MitoBtn">🤖 ถามน้อง Mito AI</button>
      </div>
    `;
    slot.append(bar);

    const mitoSlot = document.createElement('div');
    mitoSlot.id = 'el30MitoSlot';
    slot.append(mitoSlot);
    const mKey = `${state.course.id}:${state.lesson.id || state.lessonIndex}`;
    if (lessonMitoCache.has(mKey)) renderLessonMitoBox(mKey, state.course.title || '');

    bar.querySelector('#el30QuickNoteBtn').onclick = () => {
      state.activeTab = 'notes';
      renderStudioBody();
      const ta = document.getElementById('el30NoteInput');
      if (ta) {
        ta.focus();
        ta.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      refreshPinnedClock();
    };
    bar.querySelector('#el30SplitBtn')?.addEventListener('click', () => toggleSplitSheet());
    bar.querySelector('#el30MitoBtn').onclick = () => askMitoAboutLesson();

    const studio = document.createElement('section');
    studio.id = 'el30Studio';
    studio.className = 'el30-studio';
    slot.append(studio);

    renderStudioBody();
  }

  let pinnedSec = 0;
  let pinClockTimer = null;
  function refreshPinnedClock() {
    const rawT = window.BioClassroomHook?.getTime?.();
    pinnedSec = Math.max(0, Math.floor(Number.isFinite(rawT) ? rawT : (state.lesson?.done ? 0 : state.lesson?.seconds || 0)));
    const el = document.getElementById('el30PinTime');
    if (el) el.textContent = `⏱ ปักที่ ${clock(pinnedSec)}`;
    const qEl = document.getElementById('el30QaTime');
    if (qEl) qEl.textContent = `แนบเวลาคลิป ${clock(pinnedSec)}`;
  }
  function startPinClockSync() {
    clearInterval(pinClockTimer);
    pinClockTimer = setInterval(() => {
      if (!document.getElementById('el30Studio')) { clearInterval(pinClockTimer); return; }
      const ae = document.activeElement;
      if (ae && (ae.id === 'el30NoteInput' || ae.id === 'el30QaInput')) return; // freeze timestamp while user is actively typing
      refreshPinnedClock();
    }, 1000);
  }

  function renderStudioBody() {
    const studio = document.getElementById('el30Studio');
    if (!studio) return;

    const rawT = window.BioClassroomHook?.getTime?.();
    pinnedSec = Math.max(0, Math.floor(Number.isFinite(rawT) ? rawT : (state.lesson?.done ? 0 : state.lesson?.seconds || 0)));

    const tabsHtml = `
      <div class="el30-tabs" role="tablist">
        <button type="button" class="el30-tab ${state.activeTab === 'notes' ? 'is-active' : ''}" data-el-tab="notes">📌 โน้ตของฉัน <b>${state.notes.length}</b></button>
        <button type="button" class="el30-tab ${state.activeTab === 'qa' ? 'is-active' : ''}" data-el-tab="qa">💬 ถาม-ตอบติวเตอร์ <b>${state.qa.length}</b></button>
        <button type="button" class="el30-tab ${state.activeTab === 'keys' ? 'is-active' : ''}" data-el-tab="keys">⌨️ คีย์ลัด</button>
      </div>
    `;

    let bodyHtml = '';
    if (state.activeTab === 'notes') {
      const listHtml = state.notes.length
        ? state.notes
            .map(
              (n) => `
              <div class="el30-item">
                <div class="el30-item-head">
                  <button type="button" class="el30-jump" data-seek="${Number(n.timestamp_sec || 0)}" title="คลิกเพื่อวาร์ปไปนาทีนี้">⏱ ${clock(n.timestamp_sec)}</button>
                  <button type="button" class="el30-del" data-del-note="${esc(n.id)}">ลบ</button>
                </div>
                <p class="el30-item-text">${esc(n.content)}</p>
              </div>`
            )
            .join('')
        : `<div class="el30-empty">ยังไม่มีโน้ตในบทเรียนนี้ครับ กดพิมพ์จุดสำคัญด้านบนแล้วกดบันทึก เวลาทวนก่อนสอบคลิกที่เวลาเพื่อวาร์ปกลับจุดนั้นได้ทันที!</div>`;

      bodyHtml = `
        <div class="el30-composer">
          <div class="el30-composer-top">
            <strong style="font:800 13.5px Anuphan,sans-serif;color:#351f82">📌 จดโน้ตปักเวลาในคลิปนี้</strong>
            <button type="button" class="el30-ts-pill" id="el30PinTime" title="คลิกเพื่อดึงเวลาปัจจุบันจากคลิป">⏱ ปักที่ ${clock(pinnedSec)}</button>
          </div>
          <textarea class="el30-textarea" id="el30NoteInput" placeholder="เช่น จุดนี้พี่อาร์เน้นว่าออก A-Level ทุกปี · สูตรคำนวณ ATP สุทธิ..."></textarea>
          <div class="el30-composer-foot">
            <button type="button" class="el30-btn" id="el30SumNotesBtn">🖨️ สรุปโน้ตทั้งคอร์ส</button>
            <button type="button" class="el30-btn is-primary" id="el30SaveNote">💾 บันทึกโน้ต</button>
          </div>
        </div>
        <div class="el30-list">${listHtml}</div>
      `;
    } else if (state.activeTab === 'qa') {
      const qaListHtml = state.qa.length
        ? state.qa
            .map(
              (q) => `
              <div class="el30-item">
                <div class="el30-item-head">
                  <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap">
                    <strong style="font-size:13px;color:#301d75">👤 ${esc(q.student_name || 'นักเรียน BioAre')}</strong>
                    ${Number(q.timestamp_sec) >= 0 ? `<button type="button" class="el30-jump" data-seek="${Number(q.timestamp_sec)}">⏱ ${clock(q.timestamp_sec)}</button>` : ''}
                  </div>
                  ${q.status === 'answered' ? '' : `<span class="el30-qa-wait">⏳ รอติวเตอร์ตอบ</span>`}
                </div>
                <p class="el30-item-text">${esc(q.question)}</p>
                ${
                  q.answer
                    ? `<div class="el30-qa-ans"><small>👨‍🏫 ${esc(q.answered_by || 'ทีมติวเตอร์ BioAre')} ตอบแล้ว</small><p>${esc(q.answer)}</p></div>`
                    : ''
                }
              </div>`
            )
            .join('')
        : `<div class="el30-empty">ยังไม่มีคำถามในบทเรียนนี้ครับ หากสงสัยตรงนาทีไหน พิมพ์ถามด้านบนได้เลย ติวเตอร์จะเข้ามาตอบให้ใต้คลิปครับ!</div>`;

      bodyHtml = `
        <div class="el30-composer">
          <div class="el30-composer-top">
            <strong style="font:800 13.5px Anuphan,sans-serif;color:#351f82">💬 ถามติวเตอร์เรื่องคลิปนี้</strong>
            <label class="el30-check"><input type="checkbox" id="el30QaAttachTs" checked /> <span id="el30QaTime">แนบเวลาคลิป ${clock(pinnedSec)}</span></label>
          </div>
          <textarea class="el30-textarea" id="el30QaInput" placeholder="พิมพ์ข้อสงสัย เช่น ทำไมขั้นตอนตรงนี้ถึงใช้ NADH 2 โมเลกุลครับ?"></textarea>
          <div class="el30-composer-foot">
            <small style="color:#776c9c;font-size:12px">เมื่อติวเตอร์ตอบแล้ว คำตอบจะแสดงใต้คลิปนี้ให้ดูย้อนหลังได้ตลอด</small>
            <button type="button" class="el30-btn is-primary" id="el30SendQa">📨 ส่งคำถามถึงติวเตอร์</button>
          </div>
        </div>
        <div class="el30-list">${qaListHtml}</div>
      `;
    } else {
      bodyHtml = `
        <div class="el30-kbd-grid">
          <div class="el30-kbd-row"><span>เล่น / หยุดชั่วคราว</span><span><kbd>Space</kbd> / <kbd>K</kbd></span></div>
          <div class="el30-kbd-row"><span>ย้อนกลับ 10 วินาที</span><span><kbd>←</kbd> / <kbd>J</kbd></span></div>
          <div class="el30-kbd-row"><span>ข้ามไปหน้า 10 วินาที</span><span><kbd>→</kbd> / <kbd>L</kbd></span></div>
          <div class="el30-kbd-row"><span>เต็มจอ / ออกเต็มจอ</span><kbd>F</kbd></div>
          <div class="el30-kbd-row"><span>ปิด / เปิดเสียง</span><kbd>M</kbd></div>
          <div class="el30-kbd-row"><span>ปักโน้ตณเวลานี้ทันที</span><kbd>N</kbd></div>
        </div>
      `;
    }

    studio.innerHTML = `${tabsHtml}<div class="el30-body">${bodyHtml}</div>`;

    studio.querySelectorAll('[data-el-tab]').forEach((b) => {
      b.onclick = () => {
        state.activeTab = b.dataset.elTab;
        renderStudioBody();
      };
    });

    studio.querySelector('#el30PinTime')?.addEventListener('click', () => {
      refreshPinnedClock();
      showHud(`⏱ อัปเดตเวลาเป็น ${clock(pinnedSec)}`);
    });
    studio.querySelector('#el30SumNotesBtn')?.addEventListener('click', () => openCourseNotesModal());

    studio.querySelector('#el30SaveNote')?.addEventListener('click', async (e) => {
      const ta = studio.querySelector('#el30NoteInput');
      const content = String(ta?.value || '').trim();
      if (!content) { ta?.focus(); return; }
      e.target.disabled = true;
      e.target.textContent = 'กำลังบันทึก…';
      const cid = String(state.course.id);
      const lid = String(state.lesson.id || state.lessonIndex);
      try {
        const res = await apiReq('/api/elearning/notes', {
          method: 'POST',
          body: JSON.stringify({
            course_id: cid,
            lesson_id: lid,
            lesson_title: state.lesson.title || '',
            timestamp_sec: pinnedSec,
            content
          })
        });
        state.notes.push(res.note);
        state.notes.sort((a, b) => Number(a.timestamp_sec) - Number(b.timestamp_sec));
        writeLocalNotes(cid, lid, state.notes);
        showHud('📌 บันทึกโน้ตเรียบร้อยแล้ว!');
        renderStudioBody();
      } catch {
        // Offline local fallback
        const localNote = { id: 'local-' + Date.now(), timestamp_sec: pinnedSec, content, lesson_title: state.lesson.title || '' };
        state.notes.push(localNote);
        state.notes.sort((a, b) => Number(a.timestamp_sec) - Number(b.timestamp_sec));
        writeLocalNotes(cid, lid, state.notes);
        showHud('📌 บันทึกโน้ตไว้ในเครื่องแล้ว');
        renderStudioBody();
      }
    });

    studio.querySelector('#el30SendQa')?.addEventListener('click', async (e) => {
      const ta = studio.querySelector('#el30QaInput');
      const question = String(ta?.value || '').trim();
      if (!question) { ta?.focus(); return; }
      const attach = studio.querySelector('#el30QaAttachTs')?.checked;
      e.target.disabled = true;
      e.target.textContent = 'กำลังส่ง…';
      try {
        const res = await apiReq('/api/elearning/qa', {
          method: 'POST',
          body: JSON.stringify({
            course_id: String(state.course.id),
            course_title: state.course.title || '',
            lesson_id: String(state.lesson.id || state.lessonIndex),
            lesson_title: state.lesson.title || '',
            timestamp_sec: attach ? pinnedSec : -1,
            question
          })
        });
        state.qa.unshift(res.item);
        showHud('📨 ส่งคำถามถึงติวเตอร์แล้ว!');
        renderStudioBody();
      } catch (err) {
        alert('ส่งคำถามไม่สำเร็จ: ' + err.message);
        e.target.disabled = false;
        e.target.textContent = '📨 ส่งคำถามถึงติวเตอร์';
      }
    });

    studio.querySelectorAll('[data-seek]').forEach((b) => {
      b.onclick = () => {
        const sec = Number(b.dataset.seek || 0);
        if (window.BioClassroomHook?.seekTo) {
          window.BioClassroomHook.seekTo(sec);
          showHud(`⏩ วาร์ปไปนาที ${clock(sec)}`);
          document.getElementById('vcStage27')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      };
    });

    studio.querySelectorAll('[data-del-note]').forEach((b) => {
      b.onclick = async () => {
        const id = b.dataset.delNote;
        state.notes = state.notes.filter((x) => x.id !== id);
        writeLocalNotes(String(state.course.id), String(state.lesson.id || state.lessonIndex), state.notes);
        renderStudioBody();
        if (!String(id).startsWith('local-')) {
          try { await apiReq(`/api/elearning/notes?id=${encodeURIComponent(id)}`, { method: 'DELETE' }); } catch {}
        }
      };
    });
  }

  async function loadLessonStudioData(course, lesson, idx) {
    const cid = String(course.id);
    const lid = String(lesson.id || idx);
    state.notes = readLocalNotes(cid, lid);
    state.qa = [];
    renderStudioBody();

    try {
      const [nRes, qRes] = await Promise.all([
        apiReq(`/api/elearning/notes?course_id=${encodeURIComponent(cid)}&lesson_id=${encodeURIComponent(lid)}`).catch(() => null),
        apiReq(`/api/elearning/qa?course_id=${encodeURIComponent(cid)}&lesson_id=${encodeURIComponent(lid)}`).catch(() => null)
      ]);
      if (state.lesson !== lesson) return; // user switched lesson
      if (nRes?.ok && Array.isArray(nRes.notes)) {
        state.notes = nRes.notes;
        writeLocalNotes(cid, lid, state.notes);
      }
      if (qRes?.ok && Array.isArray(qRes.items)) {
        state.qa = qRes.items;
      }
      renderStudioBody();
    } catch {}
  }

  // Global Keyboard Shortcuts for Classroom (ignores inputs/textareas)
  document.addEventListener('keydown', (e) => {
    const hook = window.BioClassroomHook;
    if (!hook || !state.lesson) return;
    const tag = (e.target?.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;

    const k = e.key.toLowerCase();
    if (e.code === 'Space' || k === 'k') {
      e.preventDefault();
      const playing = hook.togglePlay?.();
      showHud(playing === false ? '⏸ หยุดชั่วคราว' : '▶ กำลังเล่น');
    } else if (e.key === 'ArrowLeft' || k === 'j') {
      e.preventDefault();
      hook.skip?.(-10);
      showHud('⏪ -10 วินาที');
    } else if (e.key === 'ArrowRight' || k === 'l') {
      e.preventDefault();
      hook.skip?.(10);
      showHud('⏩ +10 วินาที');
    } else if (k === 'f') {
      e.preventDefault();
      hook.toggleFs?.();
    } else if (k === 'm') {
      e.preventDefault();
      const muted = hook.toggleMute?.();
      showHud(muted ? '🔇 ปิดเสียง' : '🔊 เปิดเสียง');
    } else if (k === 'n') {
      e.preventDefault();
      state.activeTab = 'notes';
      renderStudioBody();
      refreshPinnedClock();
      const ta = document.getElementById('el30NoteInput');
      ta?.focus();
      ta?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  });

  // Public Lifecycle API called by video27.js
  window.BioELearning30 = {
    onCourseOpen(course) {
      state.course = course;
      state.splitOpen = false;
      renderCertificateBox(course);
    },
    onLessonPlay(course, lesson, idx) {
      state.course = course;
      state.lesson = lesson;
      state.lessonIndex = idx;
      mountClassroomStudio();
      startPinClockSync();
      loadLessonStudioData(course, lesson, idx);
      renderCertificateBox(course);
      sendHeartbeat(true);
    },
    onProgressSave(course) {
      state.course = course;
      renderCertificateBox(course);
      sendHeartbeat(false);
    },
    openSplitSheet(path, title) {
      toggleSplitSheet(path, title);
    }
  };
})();
