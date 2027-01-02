/* ============================================================================
   BioAre Student Portal · Upcoming Exam Countdown & Mito AI Study Planner (v30.126)
   - Auto-fetches upcoming Thai exam dates via Mito AI (`bioare-exam-countdown`)
   - Live countdown cards ("อีกกี่วัน") smart-matched to student's grade level
   - 1-Click "🪄 ให้น้อง Mito ช่วยวางแผน" personalized study roadmap + checkable tasks
   ============================================================================ */
(() => {
  'use strict';

  const SUPABASE_FN_URL = 'https://ihmiqtwclnqrezsnswfz.supabase.co/functions/v1/bioare-exam-countdown';
  const CACHE_KEY = 'bioare_exam_countdown_cache_v2';
  const PLAN_CACHE_PREFIX = 'bioare_mito_study_plan_v1_';
  const TASK_DONE_PREFIX = 'bioare_mito_plan_tasks_v1_';
  const CACHE_TTL_MS = 12 * 60 * 60 * 1000;

  function fmtThaiDateShort(iso) {
    const d = new Date(`${String(iso || '').slice(0, 10)}T12:00:00+07:00`);
    if (!Number.isFinite(+d)) return String(iso || '');
    return d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Bangkok' });
  }

  async function fetchDbExamDates() {
    try {
      const sb = window.AreWarinAPI?.sb;
      if (sb && typeof sb.rpc === 'function') {
        const { data, error } = await sb.rpc('bioare_exam_dates_list30');
        if (!error && Array.isArray(data)) return data;
      }
      const cfg = window.BIOARE_CFG || window.AREWARIN_CONFIG || {};
      const url = cfg.url || 'https://ihmiqtwclnqrezsnswfz.supabase.co';
      const key = cfg.anon || cfg.anonKey || '';
      if (!key) return null;
      const res = await fetch(`${url}/rest/v1/rpc/bioare_exam_dates_list30`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: key, Authorization: `Bearer ${key}` },
        body: '{}'
      });
      if (!res.ok) return null;
      const data = await res.json().catch(() => null);
      return Array.isArray(data) ? data : null;
    } catch {
      return null;
    }
  }

  const esc = (v) =>
    String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let hostEl = null;
  let dlgEl = null;
  let exams = [];
  let sourceNote = '';
  let aiPowered = false;
  let activeFilter = 'auto'; // 'auto' | 'tcas' | 'olympiad' | 'm4' | 'all'
  let loading = false;

  // Planner modal state
  let planExam = null;
  let planHours = 2;
  let planReadiness = 'พอมีพื้นฐาน';
  let planData = null;
  let planBusy = false;
  let planToast = '';

  function bkkTodayIso() {
    return new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Bangkok' });
  }

  function daysUntil(examDateIso) {
    const today = bkkTodayIso();
    const d1 = new Date(`${today}T00:00:00+07:00`).getTime();
    const d2 = new Date(`${examDateIso}T00:00:00+07:00`).getTime();
    if (!Number.isFinite(d1) || !Number.isFinite(d2)) return null;
    return Math.round((d2 - d1) / 86400000);
  }

  function detectStudentContext() {
    const nameTxt = (document.getElementById('myName')?.textContent || '').replace(/^สวัสดี\s*/, '').trim();
    const idTxt = (document.getElementById('identity16')?.textContent || '').trim();
    const goalTxt = (document.getElementById('goalAction')?.textContent || '').trim();
    const gradeMatch = idTxt.match(/(ป\.\d|ม\.\d|ปี\s*\d|ซิ่ว)/);
    const grade = gradeMatch ? gradeMatch[1].replace(/\s+/g, ' ') : '';
    const goal = goalTxt && !/ตั้งเป้าหมาย|เลือกคณะ/.test(goalTxt) ? goalTxt.replace(/[✏️✎]/g, '').trim() : '';
    const weakTopics = Array.isArray(window.__bioareExamWeakTopics) ? window.__bioareExamWeakTopics : [];
    return { name: nameTxt, grade, goal, weakTopics };
  }

  function buildLocalFallbackExams() {
    const today = bkkTodayIso();
    const [y] = today.split('-').map(Number);
    const next = (m, d) => {
      const iso = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      return iso >= today ? iso : `${y + 1}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    };
    const fmt = (iso) => new Date(`${iso}T12:00:00+07:00`).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Bangkok' });
    const n1 = next(2, 6), al = next(3, 14), m4 = next(3, 6), n2 = next(8, 15), po = next(8, 29), tg = next(12, 12);
    return [
      { id: 'netsat-1', name: `NETSAT มข. รอบ 1/${Number(n1.slice(0, 4)) + 543}`, short_name: 'NETSAT รอบ 1', group: 'tcas', exam_date: n1, date_label: fmt(n1), grades: ['ม.5', 'ม.6', 'ซิ่ว'], icon: '⚡', exam_category: 'NETSAT', official_source: 'ม.ขอนแก่น', tip: 'เน้นโจทย์ประยุกต์คิดวิเคราะห์ อ่านกราฟและตาราง' },
      { id: 'm4-triam', name: `สอบเข้า ม.4 เตรียมอุดมฯ / MWIT`, short_name: 'เข้า ม.4', group: 'm4', exam_date: m4, date_label: fmt(m4), grades: ['ม.1', 'ม.2', 'ม.3'], icon: '🎓', exam_category: 'เข้า ม.4', official_source: 'เตรียมอุดมฯ / MWIT', tip: 'เน้นวิทย์ประยุกต์-ชีวะ ม.ต้น เชื่อมโยง ม.ปลาย' },
      { id: 'a-level', name: `A‑Level ชีววิทยา & วิชาสามัญ`, short_name: 'A-Level', group: 'tcas', exam_date: al, date_label: fmt(al), grades: ['ม.4', 'ม.5', 'ม.6', 'ซิ่ว'], icon: '📘', exam_category: 'A-Level', official_source: 'ทปอ. (myTCAS)', tip: 'สสวท. 100% เน้นวิเคราะห์การทดลอง พันธุศาสตร์ และระบบร่างกาย' },
      { id: 'netsat-2', name: `NETSAT มข. รอบ 2/${Number(n2.slice(0, 4)) + 543}`, short_name: 'NETSAT รอบ 2', group: 'tcas', exam_date: n2, date_label: fmt(n2), grades: ['ม.5', 'ม.6', 'ซิ่ว'], icon: '⚡', exam_category: 'NETSAT', official_source: 'ม.ขอนแก่น', tip: 'เก็บคะแนนยื่นโควตา มข. ตั้งแต่ ม.5–ม.6 คะแนนเก็บได้ 2 ปี' },
      { id: 'posn-1', name: `สอวน. ชีววิทยา รอบแรก`, short_name: 'สอวน.', group: 'olympiad', exam_date: po, date_label: fmt(po), grades: ['ม.3', 'ม.4', 'ม.5'], icon: '🏅', exam_category: 'สอวน.', official_source: 'มูลนิธิ สอวน.', tip: 'เน้นเจาะลึกเซลล์ พันธุศาสตร์ พืช สัตว์ และข้อสอบเก่า สอวน.' },
      { id: 'tgat-tpat', name: `TGAT & TPAT1–5 (กสพท.)`, short_name: 'TGAT / TPAT', group: 'tcas', exam_date: tg, date_label: fmt(tg), grades: ['ม.5', 'ม.6', 'ซิ่ว'], icon: '🩺', exam_category: 'A-Level', official_source: 'ทปอ. / กสพท.', tip: 'ฝึกจับเวลาพาร์ตเชาว์ปัญญา จริยธรรม และความถนัดเฉพาะทาง' }
    ].sort((a, b) => a.exam_date.localeCompare(b.exam_date));
  }

  async function fetchCountdowns(forceRefresh = false) {
    const today = bkkTodayIso();
    // Instant paint from cache while DB refreshes live in background
    if (!forceRefresh && !exams.length) {
      try {
        const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
        if (cached && Array.isArray(cached.exams) && cached.exams.length && Date.now() - Number(cached.ts || 0) < CACHE_TTL_MS) {
          const upcoming = cached.exams.filter((x) => x.exam_date && x.exam_date >= today);
          if (upcoming.length) {
            exams = upcoming;
            sourceNote = cached.source_note || '';
            aiPowered = Boolean(cached.ai_powered);
            renderSection();
          }
        }
      } catch {}
    }

    if (!exams.length) {
      exams = buildLocalFallbackExams();
      sourceNote = 'กำลังซิงก์กำหนดการล่าสุด…';
    }
    loading = true;
    renderSection();

    try {
      // 1) Authoritative Global BioAre Exam Calendar (DB-backed · synced across all classes!)
      const dbRows = await fetchDbExamDates();
      if (Array.isArray(dbRows) && dbRows.length) {
        const normalized = dbRows
          .filter((x) => x && x.exam_date && String(x.exam_date).slice(0, 10) >= today)
          .map((x) => {
            const iso = String(x.exam_date).slice(0, 10);
            return {
              id: String(x.slug || x.id || ''),
              db_id: x.id,
              name: String(x.name || ''),
              short_name: String(x.short_name || x.name || ''),
              group: ['tcas', 'olympiad', 'm4'].includes(x.group) ? x.group : 'tcas',
              exam_date: iso,
              date_label: fmtThaiDateShort(iso),
              grades: Array.isArray(x.grades) && x.grades.length ? x.grades : ['ม.4', 'ม.5', 'ม.6'],
              icon: String(x.icon || '📘'),
              exam_category: String(x.exam_category || 'A-Level'),
              official_source: String(x.official_source || 'ทปอ. (myTCAS)'),
              tip: String(x.tip || ''),
              is_verified: Boolean(x.is_verified)
            };
          })
          .sort((a, b) => a.exam_date.localeCompare(b.exam_date));
        if (normalized.length) {
          exams = normalized;
          const anyVerified = normalized.some((x) => x.is_verified);
          sourceNote = anyVerified
            ? '✓ อัปเดตกำหนดการสอบโดยทีม BioAre Academy'
            : 'ตารางสอบกลาง BioAre Academy · ทปอ. / มข. / สอวน.';
          aiPowered = false;
          try {
            localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), exams, source_note: sourceNote, ai_powered: false }));
          } catch {}
          loading = false;
          renderSection();
          return;
        }
      }

      // 2) Fallback to Mito AI Edge Function only when DB has no upcoming exams
      const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      const tm = ctrl ? setTimeout(() => ctrl.abort(), 16000) : null;
      const res = await fetch(SUPABASE_FN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'countdown' }),
        signal: ctrl ? ctrl.signal : undefined
      });
      if (tm) clearTimeout(tm);
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok && Array.isArray(data.exams) && data.exams.length) {
        const upcoming = data.exams.filter((x) => x.exam_date && x.exam_date >= today);
        if (upcoming.length) {
          exams = upcoming;
          sourceNote = data.source_note || 'อัปเดตกำหนดการสอบโดยน้อง Mito AI';
          aiPowered = Boolean(data.ai_powered);
          try {
            localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), exams, source_note: sourceNote, ai_powered: aiPowered }));
          } catch {}
        }
      }
      if (!res.ok || !data?.ok) {
        if (!sourceNote || sourceNote.includes('กำลังซิงก์')) sourceNote = 'ตารางสอบมาตรฐาน ทปอ. · มข. · สอวน.';
      }
    } catch {
      if (!sourceNote || sourceNote.includes('กำลังซิงก์')) sourceNote = 'ตารางสอบมาตรฐาน ทปอ. · มข. · สอวน.';
    } finally {
      loading = false;
      renderSection();
    }
  }

  function filteredExams() {
    const stu = detectStudentContext();
    const today = bkkTodayIso();
    const list = exams.filter((x) => x.exam_date >= today);
    if (activeFilter === 'all') return list;
    if (activeFilter === 'tcas' || activeFilter === 'olympiad' || activeFilter === 'm4') {
      return list.filter((x) => x.group === activeFilter);
    }
    // 'auto' — smart match student's grade
    if (stu.grade) {
      const matched = list.filter((x) => !Array.isArray(x.grades) || !x.grades.length || x.grades.some((g) => stu.grade.includes(g) || g.includes(stu.grade)));
      if (matched.length) return matched;
    }
    return list;
  }

  function cardThemeClass(ex, days) {
    if (days <= 40) return 'is-urgent';
    if (days <= 85) return 'is-soon';
    if (ex.group === 'olympiad') return 'is-olympiad';
    if (ex.group === 'm4') return 'is-m4';
    return '';
  }

  function renderSection() {
    if (!hostEl) return;
    const stu = detectStudentContext();
    const list = filteredExams();
    const autoLabel = stu.grade ? `แนะนำ (${stu.grade})` : 'แนะนำ';

    hostEl.innerHTML = `
      <div class="ec30-head">
        <div class="ec30-title-wrap">
          <div class="ec30-mito-av"><img src="../website/assets/welcome.webp" alt="น้อง Mito" /></div>
          <div class="ec30-head-copy">
            <div class="ec30-title-row">
              <h3>สนามสอบที่ใกล้ถึง</h3>
              <span class="ec30-ai-dot">Mito AI</span>
            </div>
            <p class="ec30-subline">${loading ? 'กำลังอัปเดตกำหนดการล่าสุด…' : 'นับถอยหลังอัตโนมัติ + วางแผนอ่านหนังสือเฉพาะคุณ'}</p>
          </div>
        </div>
        <button type="button" class="ec30-refresh ${loading ? 'is-spin' : ''}" id="ec30RefreshBtn" title="อัปเดตกำหนดการสอบล่าสุดจากน้อง Mito AI" aria-label="อัปเดตกำหนดการสอบ">↻</button>
      </div>

      <div class="ec30-tabs-wrap">
        <div class="ec30-tabs" role="tablist" aria-label="กรองสนามสอบ">
          <button type="button" class="ec30-tab ${activeFilter === 'auto' ? 'is-active' : ''}" data-ec-flt="auto">${esc(autoLabel)}</button>
          <button type="button" class="ec30-tab ${activeFilter === 'tcas' ? 'is-active' : ''}" data-ec-flt="tcas">TCAS / ม.ปลาย</button>
          <button type="button" class="ec30-tab ${activeFilter === 'olympiad' ? 'is-active' : ''}" data-ec-flt="olympiad">สอวน.</button>
          <button type="button" class="ec30-tab ${activeFilter === 'm4' ? 'is-active' : ''}" data-ec-flt="m4">เข้า ม.4</button>
          <button type="button" class="ec30-tab ${activeFilter === 'all' ? 'is-active' : ''}" data-ec-flt="all">ทั้งหมด (${exams.length})</button>
        </div>
      </div>

      <div class="ec30-rail">
        ${list
          .map((ex) => {
            const dLeft = daysUntil(ex.exam_date);
            const themeCls = cardThemeClass(ex, dLeft ?? 999);
            const dayNum = dLeft === 0 ? 'วันนี้' : dLeft === 1 ? '1' : String(dLeft ?? '—');
            const dayUnit = dLeft === 0 ? 'วันสอบ!' : 'วัน';
            return `
              <article class="ec30-card ${themeCls}">
                <div class="ec30-card-main">
                  <div class="ec30-card-info">
                    <span class="ec30-org">${esc(ex.official_source || ex.exam_category || 'สนามสอบ')}</span>
                    <h4 class="ec30-name">${esc(ex.name)}</h4>
                    <div class="ec30-date-row">🗓 ${esc(ex.date_label || ex.exam_date)}</div>
                  </div>
                  <div class="ec30-day-tile" aria-label="เหลืออีก ${esc(dayNum)} ${dayUnit}">
                    <b>${esc(dayNum)}</b>
                    <small>${dayUnit}</small>
                  </div>
                </div>
                ${ex.tip ? `<p class="ec30-tip">${esc(ex.tip)}</p>` : ''}
                <div class="ec30-actions">
                  <button type="button" class="ec30-plan-btn" data-ec-plan="${esc(ex.id)}">✨ ให้ Mito วางแผน</button>
                  <a class="ec30-prac-btn" href="../exam/index.html">ฝึกโจทย์ →</a>
                </div>
              </article>`;
          })
          .join('')}
      </div>

      <div class="ec30-foot">
        <span>${aiPowered ? '✨ อัปเดตโดย Mito AI' : esc(sourceNote && !sourceNote.includes('กำลังซิงก์') ? sourceNote : 'ตารางสอบมาตรฐาน ทปอ. · มข. · สอวน.')}</span>
        <span>ปัดดูสนามอื่น →</span>
      </div>
    `;

    hostEl.querySelector('#ec30RefreshBtn')?.addEventListener('click', () => fetchCountdowns(true));
    hostEl.querySelectorAll('[data-ec-flt]').forEach((b) => {
      b.onclick = () => {
        activeFilter = b.dataset.ecFlt;
        renderSection();
      };
    });
    hostEl.querySelectorAll('[data-ec-plan]').forEach((b) => {
      b.onclick = () => {
        const found = exams.find((x) => x.id === b.dataset.ecPlan);
        if (found) openPlannerModal(found);
      };
    });
  }

  // ---------------- Interactive Mito AI Study Planner Modal ----------------
  function ensureDialog() {
    if (dlgEl) return dlgEl;
    dlgEl = document.createElement('dialog');
    dlgEl.className = 'ec30-dlg';
    dlgEl.setAttribute('aria-label', 'แผนอ่านหนังสือโดยน้อง Mito AI');
    dlgEl.addEventListener('click', (e) => { if (e.target === dlgEl) dlgEl.close(); });
    document.body.appendChild(dlgEl);
    return dlgEl;
  }

  function loadTaskDoneMap(examId) {
    try { return JSON.parse(localStorage.getItem(TASK_DONE_PREFIX + examId) || '{}') || {}; } catch { return {}; }
  }
  function saveTaskDoneMap(examId, map) {
    try { localStorage.setItem(TASK_DONE_PREFIX + examId, JSON.stringify(map)); } catch {}
  }

  function openPlannerModal(ex) {
    planExam = ex;
    planToast = '';
    const d = ensureDialog();
    if (!d.open) d.showModal();
    // Try loading previously generated plan for this exact exam + hours + readiness
    const cKey = `${PLAN_CACHE_PREFIX}${ex.id}_${planHours}_${planReadiness}`;
    try {
      const cached = JSON.parse(localStorage.getItem(cKey) || 'null');
      if (cached && cached.plan && Date.now() - Number(cached.ts || 0) < 3 * 86400 * 1000) {
        planData = cached.plan;
        renderPlannerModal();
        return;
      }
    } catch {}
    planData = null;
    generateStudyPlan(false);
  }

  async function generateStudyPlan(forceNew = false) {
    if (!planExam) return;
    planBusy = true;
    planToast = '';
    renderPlannerModal();

    const stu = detectStudentContext();
    const dLeft = Math.max(1, daysUntil(planExam.exam_date) ?? 30);
    try {
      const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      const tm = ctrl ? setTimeout(() => ctrl.abort(), 28000) : null;
      const res = await fetch(SUPABASE_FN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'plan',
          exam_name: planExam.name,
          exam_date: planExam.exam_date,
          days_left: dLeft,
          grade: stu.grade || 'ม.ปลาย',
          goal_faculty: stu.goal || 'สายวิทย์–สุขภาพ',
          student_name: stu.name || '',
          hours_per_day: planHours,
          readiness: planReadiness,
          weak_topics: stu.weakTopics || [],
          force_new: forceNew
        }),
        signal: ctrl ? ctrl.signal : undefined
      });
      if (tm) clearTimeout(tm);
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok && data.plan) {
        planData = data.plan;
        const cKey = `${PLAN_CACHE_PREFIX}${planExam.id}_${planHours}_${planReadiness}`;
        try { localStorage.setItem(cKey, JSON.stringify({ ts: Date.now(), plan: planData })); } catch {}
      } else {
        planToast = 'สร้างแผนไม่สำเร็จ กรุณากดลองใหม่อีกครั้งครับ';
      }
    } catch {
      planToast = 'เชื่อมต่อไม่สำเร็จ กรุณากดสร้างแผนใหม่อีกครั้งครับ';
    } finally {
      planBusy = false;
      renderPlannerModal();
    }
  }

  function renderPlannerModal() {
    if (!dlgEl || !planExam) return;
    const stu = detectStudentContext();
    const dLeft = Math.max(1, daysUntil(planExam.exam_date) ?? 30);
    const doneMap = loadTaskDoneMap(planExam.id);

    let planBodyHtml = '';
    if (planBusy) {
      planBodyHtml = `<div class="ec30-loading"><img src="../website/assets/welcome.webp" alt="น้อง Mito" /><div>🪄 น้อง Mito AI กำลังวางแผนอ่านหนังสือ ${dLeft} วันเฉพาะตัว${stu.name ? ' ' + esc(stu.name) : ''}…</div><small style="color:#7c70a8;font-weight:500">วิเคราะห์จากเวลาที่เหลือ ระดับชั้น${stu.goal ? ' และเป้าหมาย ' + esc(stu.goal) : ''}</small></div>`;
    } else if (planData) {
      const r = planData.ratio || { content_pct: 40, practice_pct: 45, review_pct: 15 };
      const sumR = Math.max(1, Number(r.content_pct || 0) + Number(r.practice_pct || 0) + Number(r.review_pct || 0));
      const cPct = Math.round((Number(r.content_pct || 0) / sumR) * 100);
      const pPct = Math.round((Number(r.practice_pct || 0) / sumR) * 100);
      const rvPct = Math.max(0, 100 - cPct - pPct);

      planBodyHtml = `
        <div class="ec30-summary">
          <strong>✨ กลยุทธ์โค้งนี้จากน้อง Mito:</strong> ${esc(planData.summary)}
          <div class="ec30-ratio-bar" aria-label="สัดส่วนการอ่านหนังสือ">
            <div style="width:${cPct}%;background:#7c5ae8" title="เก็บเนื้อหา ${cPct}%"></div>
            <div style="width:${pPct}%;background:#10b981" title="ตะลุยโจทย์ ${pPct}%"></div>
            <div style="width:${rvPct}%;background:#f59e0b" title="ทบทวนจุดพลาด ${rvPct}%"></div>
          </div>
          <div class="ec30-ratio-legend">
            <span>🟣 เนื้อหา ${cPct}%</span>
            <span>🟢 ตะลุยโจทย์ ${pPct}%</span>
            <span>🟠 ทบทวนจุดพลาด ${rvPct}%</span>
          </div>
        </div>

        ${
          Array.isArray(planData.priority_topics) && planData.priority_topics.length
            ? `<div>
                <div style="font:750 12.5px/1.3 'Anuphan',sans-serif;color:#4a3e78;margin-bottom:6px">🔥 บทสำคัญที่น้องควรเก็บก่อน (กดเพื่อไปฝึกทำข้อสอบได้เลย):</div>
                <div class="ec30-topics">
                  ${planData.priority_topics.map((t) => `<a class="ec30-topic-chip" href="../exam/index.html">🎯 ${esc(t)} →</a>`).join('')}
                </div>
              </div>`
            : ''
        }

        ${(planData.phases || [])
          .map(
            (ph, pIdx) => `
          <div class="ec30-phase">
            <div class="ec30-phase-head">
              <strong>${esc(ph.phase)}</strong>
              ${ph.period ? `<span class="ec30-phase-period">${esc(ph.period)}</span>` : ''}
            </div>
            ${ph.focus ? `<div class="ec30-phase-focus">🎯 ${esc(ph.focus)}</div>` : ''}
            <div class="ec30-tasks">
              ${(ph.tasks || [])
                .map((tk, tIdx) => {
                  const key = `${pIdx}_${tIdx}`;
                  const checked = Boolean(doneMap[key]);
                  return `<label class="ec30-task ${checked ? 'is-done' : ''}">
                    <input type="checkbox" data-ec-chk="${key}" ${checked ? 'checked' : ''} />
                    <span>${esc(tk)}</span>
                  </label>`;
                })
                .join('')}
            </div>
            ${ph.exam_tip ? `<div class="ec30-phase-tip">💡 <b>ทริคน้อง Mito:</b> ${esc(ph.exam_tip)}</div>` : ''}
          </div>`
          )
          .join('')}

        ${planData.mito_cheer ? `<div class="ec30-cheer">💜 ${esc(planData.mito_cheer)}</div>` : ''}

        <div class="ec30-dlg-foot">
          <div style="display:flex;gap:7px;flex-wrap:wrap">
            <button type="button" class="ec30-pill" id="ec30RegenPlan">🔄 สร้างแผนใหม่</button>
            <button type="button" class="ec30-pill" id="ec30CopyPlan">📋 คัดลอกแผน</button>
          </div>
          <a class="ec30-plan-btn" style="flex:0 0 auto;text-decoration:none;padding:9px 16px" href="../exam/index.html">📝 เริ่มฝึกโจทย์ในคลังข้อสอบ →</a>
        </div>
      `;
    }

    dlgEl.innerHTML = `
      <div class="ec30-dlg-in">
        <div class="ec30-dlg-head">
          <div class="ec30-dlg-head-l">
            <img src="../website/assets/welcome.webp" alt="น้อง Mito" />
            <div style="min-width:0">
              <h3>🪄 แผนเตรียมสอบ · ${esc(planExam.short_name || planExam.name)}</h3>
              <small>เหลืออีก ${dLeft} วัน (${esc(planExam.date_label)})${stu.grade ? ' · ' + esc(stu.grade) : ''}${stu.goal ? ' · เป้าหมาย ' + esc(stu.goal) : ''}</small>
            </div>
          </div>
          <button type="button" class="ec30-dlg-x" id="ec30DlgClose" aria-label="ปิด">×</button>
        </div>

        <div class="ec30-dlg-body">
          <div class="ec30-ctrl-box">
            <div class="ec30-ctrl-row">
              <span>⏰ เวลาอ่านหนังสือที่สะดวกต่อวัน</span>
              <div class="ec30-pills">
                ${[1, 2, 3, 4].map((h) => `<button type="button" class="ec30-pill ${planHours === h ? 'is-on' : ''}" data-ec-hr="${h}">วันละ ${h} ชม.${h === 4 ? '+' : ''}</button>`).join('')}
              </div>
            </div>
            <div class="ec30-ctrl-row">
              <span>📊 ความพร้อมของฉันตอนนี้</span>
              <div class="ec30-pills">
                ${['เริ่มปูพื้นฐานใหม่', 'พอมีพื้นฐาน', 'โค้งสุดท้ายตะลุยโจทย์'].map((rd) => `<button type="button" class="ec30-pill ${planReadiness === rd ? 'is-on' : ''}" data-ec-rd="${esc(rd)}">${esc(rd)}</button>`).join('')}
              </div>
            </div>
          </div>

          ${planToast ? `<div class="ec30-err-box"><span>${esc(planToast)}</span><button type="button" class="ec30-pill is-on" id="ec30RetryPlan">↻ ลองสร้างแผนใหม่</button></div>` : ''}
          ${planBodyHtml}
        </div>
      </div>
    `;

    dlgEl.querySelector('#ec30DlgClose')?.addEventListener('click', () => dlgEl.close());
    dlgEl.querySelectorAll('[data-ec-hr]').forEach((b) => {
      b.onclick = () => {
        planHours = Number(b.dataset.ecHr);
        generateStudyPlan(true);
      };
    });
    dlgEl.querySelectorAll('[data-ec-rd]').forEach((b) => {
      b.onclick = () => {
        planReadiness = b.dataset.ecRd;
        generateStudyPlan(true);
      };
    });
    dlgEl.querySelector('#ec30RegenPlan')?.addEventListener('click', () => generateStudyPlan(true));
    dlgEl.querySelector('#ec30RetryPlan')?.addEventListener('click', () => generateStudyPlan(true));
    dlgEl.querySelector('#ec30CopyPlan')?.addEventListener('click', async (ev) => {
      if (!planData) return;
      const lines = [
        `🪄 แผนเตรียมสอบ ${planExam.name} (เหลืออีก ${dLeft} วัน) โดยน้อง Mito AI`,
        `กลยุทธ์: ${planData.summary}`,
        '',
        ...(planData.phases || []).map((ph) => `📌 ${ph.phase} (${ph.period})\n` + (ph.tasks || []).map((t) => `  - ${t}`).join('\n'))
      ].join('\n');
      try {
        await navigator.clipboard.writeText(lines);
        ev.currentTarget.textContent = '✓ คัดลอกแล้ว!';
        setTimeout(() => { ev.currentTarget.textContent = '📋 คัดลอกแผน'; }, 2000);
      } catch {}
    });
    dlgEl.querySelectorAll('[data-ec-chk]').forEach((chk) => {
      chk.onchange = () => {
        const map = loadTaskDoneMap(planExam.id);
        map[chk.dataset.ecChk] = chk.checked;
        saveTaskDoneMap(planExam.id, map);
        chk.closest('.ec30-task')?.classList.toggle('is-done', chk.checked);
      };
    });
  }

  function mountIfReady() {
    const hub = document.getElementById('hub');
    const upNext = document.getElementById('upNext');
    if (!hub || hub.hidden || !upNext) return;
    if (!hostEl) {
      hostEl = document.createElement('section');
      hostEl.id = 'examCountdown30';
      hostEl.className = 'ec30-sec';
      hostEl.setAttribute('aria-label', 'สนามสอบที่ใกล้ถึง');
      upNext.after(hostEl);
      fetchCountdowns(false);
    } else {
      renderSection();
    }
  }

  // Observe #hub visibility & profile updates (#identity16 / #goalAction)
  const hubEl = document.getElementById('hub');
  if (hubEl) {
    const obs = new MutationObserver(() => mountIfReady());
    obs.observe(hubEl, { attributes: true, attributeFilter: ['hidden'] });
  }
  const idEl = document.getElementById('identity16');
  if (idEl) {
    new MutationObserver(() => { if (hostEl) renderSection(); }).observe(idEl, { childList: true, subtree: true, characterData: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountIfReady);
  else mountIfReady();
})();
