/* ==========================================================================
   BioAre Exam Studio Admin & DB Backup Vault (v30.40)
   Shared by Tutor Studio & Manager:
   1. Exam Bank Manager (Google Sheet CSV / Apps Script .gs / Live Preview)
   2. Video Course Chapter Quiz Builder (pick questions across sets/years/topics
      + Auto-grouped Scoreboard per Course -> Chapter -> Students)
   3. Supabase <-> Cloudflare D1 Health Monitor & One-Click Backup Vault (Manager)
   ========================================================================== */
(() => {
  'use strict';

  const esc = (v) =>
    String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sb = () => window.AreWarinAPI?.sb;
  const apiBase = () => {
    const custom = String(window.BIOARE_EXAM_API || '').replace(/\/+$/, '');
    return custom || location.origin;
  };

  async function examFetch(path, opts = {}) {
    const { data } = await sb().auth.getSession();
    const token = data?.session?.access_token || '';
    const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
    if (token) headers.Authorization = 'Bearer ' + token;
    const res = await fetch(apiBase() + path, { ...opts, headers });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error || `HTTP ${res.status}`);
    return body;
  }

  function injectStyle() {
    if (document.getElementById('exa30Style')) return;
    const s = document.createElement('style');
    s.id = 'exa30Style';
    s.textContent = `
      .exa30-wrap{display:grid;gap:14px;font-family:'Anuphan','IBM Plex Sans Thai',sans-serif}
      .exa30-hero{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;padding:19px 22px;border-radius:22px;background:linear-gradient(124deg,#4b33ab,#7354de 62%,#9a82f2);color:#fff;box-shadow:0 14px 28px -18px rgba(64,40,152,.45)}
      .exa30-hero small{display:block;font-size:11px;font-weight:800;letter-spacing:.1em;color:#ece5ff;text-transform:uppercase}
      .exa30-hero h2{margin:3px 0 4px;font-size:20px;font-weight:800;color:#fff}
      .exa30-hero p{margin:0;font-size:13px;color:#f1ecff;line-height:1.5}
      .exa30-hero-acts{display:flex;gap:8px;flex-wrap:wrap}
      .exa30-white-btn{padding:10px 15px;border-radius:13px;border:0;background:#fff;color:#4c2fa0;font:750 13.5px/1.2 'Anuphan',sans-serif;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;gap:6px}
      .exa30-subtabs{display:inline-flex;gap:5px;padding:5px;border-radius:16px;background:#f2edfe;border:1px solid #e3daf9;flex-wrap:wrap;max-width:100%}
      .exa30-subtab{padding:8px 14px;border-radius:11px;border:1px solid transparent;background:transparent;color:#574b80;font:700 13px/1.2 'Anuphan',sans-serif;cursor:pointer}
      .exa30-subtab.is-active{background:#fff;color:#4a2da0;border-color:#dcd1fb;box-shadow:0 5px 12px -7px rgba(74,45,160,.3)}
      .exa30-card{background:#fff;border:1px solid #e8e1fa;border-radius:20px;padding:17px 18px;display:grid;gap:12px;box-shadow:0 8px 22px -18px rgba(48,34,110,.16)}
      .exa30-grid2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
      .exa30-grid3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
      .exa30-f{display:grid;gap:5px;font-size:13px;font-weight:700;color:#3b2f66}
      .exa30-f input,.exa30-f select,.exa30-f textarea{width:100%;padding:9px 11px;border-radius:11px;border:1px solid #dcd3f4;background:#fff;color:#1f1838;font:500 13.5px/1.4 'IBM Plex Sans Thai','Anuphan',sans-serif;box-sizing:border-box}
      .exa30-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:8px 13px;border-radius:11px;border:1px solid #ded6f5;background:#fff;color:#3b2e68;font:700 12.5px/1.2 'Anuphan',sans-serif;cursor:pointer;text-decoration:none}
      .exa30-btn:hover{background:#f6f3ff}
      .exa30-btn.is-primary{border:0;background:linear-gradient(120deg,#7c5ae8,#5738c6);color:#fff}
      .exa30-btn.is-danger{color:#be123c;border-color:#fecdd3;background:#fff5f6}
      .exa30-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding:12px 14px;border-radius:15px;background:#faf8ff;border:1px solid #ece6fa}
      .exa30-pill{display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border-radius:999px;font-size:11.5px;font-weight:750;background:#ede9fe;color:#4c2fa0}
      .exa30-pill.is-ok{background:#ecfdf5;color:#047857}
      .exa30-pill.is-warn{background:#fffbeb;color:#b45309}
      .exa30-pill.is-err{background:#fff1f2;color:#be123c}
      .exa30-meter{height:10px;border-radius:999px;background:#ede8fc;overflow:hidden}
      .exa30-meter-fill{height:100%;border-radius:999px;background:linear-gradient(90deg,#10b981,#6b49dc)}
      .exa30-meter-fill.is-warn{background:linear-gradient(90deg,#f59e0b,#ef4444)}
      .exa30-qpick-list{display:grid;gap:6px;max-height:300px;overflow-y:auto;padding-right:4px}
      .exa30-qpick-row{display:flex;align-items:flex-start;gap:9px;padding:9px 11px;border-radius:12px;border:1px solid #e7e0f9;background:#fff;cursor:pointer;font-size:13px}
      .exa30-qpick-row.is-on{background:#f3efff;border-color:#8b6ae6}
      .exa30-toast{padding:9px 12px;border-radius:12px;font-size:13px;font-weight:700;background:#ecfdf5;border:1px solid #a7f3d0;color:#047857}
      .exa30-toast.is-err{background:#fff1f2;border-color:#fecdd3;color:#be123c}
      .exa30-toast:empty{display:none}
      .exa30-tbl{width:100%;border-collapse:collapse;font-size:13px}
      .exa30-tbl th,.exa30-tbl td{padding:8px 10px;border-bottom:1px solid #efeafb;text-align:left}
      .exa30-tbl th{font-size:12px;color:#665c8a;background:#faf8ff}
      /* 2-Step Wizard + Student-View Exam Simulator (v30.54) */
      .exa30-steps{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;padding:6px;border-radius:16px;background:#f4f0ff;border:1px solid #e4dbf9}
      .exa30-step{display:flex;align-items:center;gap:9px;padding:9px 13px;border-radius:12px;font-size:13px;font-weight:750;color:#6a608e}
      .exa30-step b{width:24px;height:24px;border-radius:50%;display:grid;place-items:center;background:#e4dbfc;color:#5131b8;font-size:12px;flex:none}
      .exa30-step.is-active{background:#fff;color:#352082;box-shadow:0 6px 16px -10px rgba(68,42,160,.36)}
      .exa30-step.is-active b{background:linear-gradient(120deg,#7c5ae8,#5432c4);color:#fff}
      .exa30-step.is-done b{background:#10b981;color:#fff}
      .exa30-sim-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:11px 14px;border-radius:16px;background:#f7f4ff;border:1px solid #e5dcfb}
      .exa30-sim-seg{display:inline-flex;gap:4px;padding:3px;border-radius:11px;background:#ebe4fc}
      .exa30-sim-seg button{padding:6px 11px;border:0;border-radius:8px;background:transparent;color:#534680;font:700 12px/1.2 'Anuphan',sans-serif;cursor:pointer}
      .exa30-sim-seg button.is-on{background:#fff;color:#4527a8;box-shadow:0 3px 8px -5px rgba(56,34,132,.35)}
      .exa30-sim-stage{display:flex;justify-content:center;padding:14px;border-radius:20px;background:radial-gradient(circle at 20% 0%,#ede7ff,#f7f5fd 55%,#f9f8fe);border:1px solid #e7e0fa}
      .exa30-sim-frame{width:100%;max-width:920px;display:grid;gap:14px;transition:max-width .22s ease}
      .exa30-sim-frame.is-mobile{max-width:392px;padding:14px;border-radius:30px;background:#f8f6fe;border:6px solid #261c47;box-shadow:0 24px 48px -22px rgba(24,14,60,.45)}
      .exa30-sim-hdr{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:14px 18px;border-radius:18px;background:linear-gradient(125deg,#4329a6,#6d4ce0 68%,#8f72f5);color:#fff;box-shadow:0 12px 24px -16px rgba(58,34,148,.5)}
      .exa30-sim-hdr h4{margin:0;font-size:16px;font-weight:800;color:#fff}
      .exa30-sim-hdr small{display:block;font-size:12px;color:#eae3ff;margin-top:2px}
      .exa30-sim-timer{padding:6px 12px;border-radius:999px;background:rgba(255,255,255,.18);border:1px solid rgba(255,255,255,.25);font:800 13px/1.2 'Anuphan',sans-serif;font-variant-numeric:tabular-nums;color:#fff;white-space:nowrap}
      .exa30-sim-grid{display:grid;grid-template-columns:minmax(0,1fr) 236px;gap:14px;align-items:start}
      .exa30-sim-frame.is-mobile .exa30-sim-grid{grid-template-columns:1fr}
      .exa30-sim-qcard{background:#fff;border:1px solid #e7e0fa;border-radius:20px;padding:18px 20px;display:grid;grid-template-columns:minmax(0,1fr);gap:13px;box-shadow:0 12px 26px -22px rgba(48,30,118,.3);min-width:0}
      .exa30-sim-qtext{display:grid;gap:10px;min-width:0;font-size:15.5px;font-weight:600;color:#1e1738;line-height:1.62;white-space:normal}
      .exa30-sim-qlead{font:700 15.5px/1.58 'Anuphan','IBM Plex Sans Thai',sans-serif;color:#1e1738}
      .exa30-sim-qprompt{font:700 15px/1.5 'Anuphan','IBM Plex Sans Thai',sans-serif;color:#4b2cb8;padding-top:2px}
      .exa30-sim-stmts{display:grid;gap:7px;padding:11px 13px;border-radius:14px;background:#f7f4ff;border:1px solid #ebe4fc}
      .exa30-sim-stmt{display:flex;align-items:flex-start;gap:9px;font-size:14px;font-weight:500;line-height:1.6;color:#32265c}
      .exa30-sim-stmt-k{flex:none;min-width:23px;height:23px;padding:0 5px;margin-top:1px;border-radius:7px;background:#eae2fe;color:#5131be;font:800 11.5px/1 'Anuphan',sans-serif;display:inline-grid;place-items:center}
      .exa30-sim-tbl-wrap{width:100%;max-width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch;border-radius:15px;border:1.5px solid #e1d7fa;background:#fff;box-shadow:0 8px 20px -16px rgba(62,38,146,.28)}
      .exa30-sim-tbl{width:100%;border-collapse:collapse;font-size:13.2px;line-height:1.46;color:#271b54}
      .exa30-sim-tbl thead th{background:linear-gradient(180deg,#f3efff,#ebe3fe);color:#4225a3;font:800 12.5px/1.36 'Anuphan','IBM Plex Sans Thai',sans-serif;padding:9px 10px;text-align:center;vertical-align:middle;border-bottom:1.5px solid #d7c9fb;border-right:1px solid rgba(139,106,230,.2);white-space:normal;word-break:keep-all;overflow-wrap:anywhere;min-width:78px}
      .exa30-sim-tbl thead th:last-child{border-right:0}
      .exa30-sim-tbl thead th:first-child{text-align:left}
      .exa30-sim-tbl tbody td{padding:8px 10px;text-align:center;vertical-align:middle;border-bottom:1px solid #f0eafc;border-right:1px solid #f2edfc;color:#352964;font-weight:500;word-break:keep-all;overflow-wrap:anywhere}
      .exa30-sim-tbl tbody td:last-child{border-right:0}
      .exa30-sim-tbl tbody tr:last-child td{border-bottom:0}
      .exa30-sim-tbl tbody tr:nth-child(even) td{background:#faf8ff}
      .exa30-sim-tbl tbody td.is-lbl{text-align:left;font-weight:700;color:#261856;background:rgba(246,242,255,.6)}
      .exa30-sim-qcard sub,.exa30-sim-qcard sup{font-size:.74em;line-height:0;position:relative;vertical-align:baseline;font-weight:700}
      .exa30-sim-qcard sup{top:-.42em}.exa30-sim-qcard sub{bottom:-.22em}
      .exa30-sim-qcard i{font-style:italic}
      .exa30-sim-qimg{max-width:100%;max-height:300px;object-fit:contain;border-radius:14px;border:1px solid #eae4fb;background:#faf9ff}
      .exa30-sim-choices{display:grid;gap:9px}
      .exa30-sim-opt{display:flex;align-items:flex-start;gap:11px;padding:12px 14px;border-radius:15px;border:1.5px solid #e7e1fa;background:#fff;text-align:left;cursor:pointer;font-family:inherit;transition:.15s}
      .exa30-sim-opt:hover{border-color:#b7a3f5;background:#faf8ff}
      .exa30-sim-opt.is-pick{border-color:#6842dc;background:#f3eeff}
      .exa30-sim-opt.is-key{border-color:#10b981;background:#ecfdf5}
      .exa30-sim-opt-k{width:30px;height:30px;border-radius:50%;background:#f1ecfe;color:#4f2eb8;font:800 13px/1 'Anuphan',sans-serif;display:grid;place-items:center;flex:none}
      .exa30-sim-opt.is-pick .exa30-sim-opt-k{background:#643fd9;color:#fff}
      .exa30-sim-opt.is-key .exa30-sim-opt-k{background:#059669;color:#fff}
      .exa30-sim-opt-t{flex:1;min-width:0;font-size:14.5px;color:#241c44;line-height:1.5}
      .exa30-sim-pal{background:#fff;border:1px solid #e7e0fa;border-radius:18px;padding:14px;display:grid;gap:10px}
      .exa30-sim-nums{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}
      .exa30-sim-num{height:34px;border-radius:10px;border:1px solid #e5def9;background:#faf8ff;color:#463875;font:750 12.5px 'Anuphan',sans-serif;cursor:pointer}
      .exa30-sim-num.is-cur{background:#5d38cf;border-color:#5d38cf;color:#fff;box-shadow:0 6px 14px -8px rgba(93,56,207,.75)}
      .exa30-sim-num.is-ans{background:#ecfdf5;border-color:#86efac;color:#047857}
      @media(max-width:780px){.exa30-sim-grid{grid-template-columns:1fr}.exa30-steps{grid-template-columns:1fr}}
      @media(max-width:640px){.exa30-grid2,.exa30-grid3{grid-template-columns:1fr}}
    `;
    document.head.append(s);
  }

  let hostEl = null;
  let subTab = 'sets'; // 'sets' | 'chapter' | 'backup'
  let sets = [];
  let isManager = false;
  let staffProfile = { tutor_id: '', tutor_name: '', tutor_image: '', default_subject: 'ชีววิทยา', subjects: [], tutors: [] };
  let videoCourses = [];
  let teachersList = [];
  let chapterQuizzes = [];
  let insightsData = null;
  let backupData = null;
  let sbHealth = null;
  let editingSet = null;
  let editingQuiz = null; // { id?, course_id, course_title, chapter, title, duration_minutes, pass_percent, selected_items: [] }
  let gradingData = null; // { exam, questions, attempts }
  let pickerExamId = '';
  let pickerQuestions = [];
  let toast = '';
  let toastErr = false;

  async function loadAll() {
    const [setsRes, quizRes] = await Promise.all([
      examFetch('/api/exam/admin/sets'),
      examFetch('/api/exam/admin/chapter-quizzes')
    ]);
    sets = setsRes.sets || [];
    isManager = !!setsRes.is_manager;
    if (setsRes.staff) staffProfile = { ...staffProfile, ...setsRes.staff };
    chapterQuizzes = quizRes.quizzes || [];
    if (window.BioExamPassAdmin30) {
      await Promise.all([
        window.BioExamPassAdmin30.loadAssignments(examFetch).catch(() => {}),
        isManager ? window.BioExamPassAdmin30.loadPassOverview(examFetch).catch(() => {}) : Promise.resolve()
      ]);
    }
    try {
      const { data } = await sb().rpc('bioare_manage28', { p: { op: 'list' } });
      videoCourses = data?.video || [];
      teachersList = data?.teachers || [];
      if (!staffProfile.tutors?.length && teachersList.length) {
        staffProfile.tutors = teachersList.map((t) => ({ id: t.id, name: t.name, image: t.image || '', subject: t.subject || '' }));
      }
      if (!staffProfile.tutor_name && data?.self && teachersList.length) {
        const me = teachersList.find((t) => t.id === data.self);
        if (me) {
          staffProfile.tutor_id = me.id;
          staffProfile.tutor_name = me.name;
          staffProfile.tutor_image = me.image || '';
        }
      }
    } catch { videoCourses = []; }
    if (isManager && subTab === 'backup') {
      await loadBackupState();
    }
    if (subTab === 'insights') {
      await loadInsightsState();
    }
  }

  async function loadInsightsState() {
    try {
      const [ins, qaRes] = await Promise.all([
        examFetch('/api/exam/admin/insights'),
        examFetch('/api/elearning/admin/qa').catch(() => ({ items: [] }))
      ]);
      insightsData = { ...ins, elearning_qa: qaRes?.items || [] };
    } catch (e) {
      insightsData = { error: e.message, hardest_questions: [], issue_reports: [], elearning_qa: [] };
    }
  }

  function fmtQaClock(sec) {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${String(r).padStart(2, '0')}`;
  }

  function renderInsightsPane() {
    if (!insightsData) return '<div class="exa30-card">กำลังโหลดข้อมูลวิเคราะห์ข้อสอบ…</div>';
    if (insightsData.error) return `<div class="exa30-card"><div class="exa30-toast is-err">${esc(insightsData.error)}</div></div>`;
    const hard = insightsData.hardest_questions || [];
    const reps = insightsData.issue_reports || [];
    const qaItems = insightsData.elearning_qa || [];
    const openCnt = reps.filter((r) => r.status !== 'resolved').length;
    const openQaCnt = qaItems.filter((q) => q.status !== 'answered').length;

    const hardHtml = hard.length
      ? `<table class="exa30-tbl"><thead><tr><th>ชุดข้อสอบ / ข้อที่</th><th>บทเรียน</th><th>ตอบแล้ว</th><th>ความแม่นยำ</th></tr></thead><tbody>${hard
          .map((q) => {
            const p = Math.round(Number(q.accuracy_pct || 0));
            return `<tr>
              <td><b>${esc(q.exam_title || q.exam_id)}</b><br><small style="color:#695f8d">ข้อที่ ${q.q_no} · ${esc(q.subject || '')}</small></td>
              <td>${esc(q.topic || '-')}</td>
              <td>${q.correct_count}/${q.attempt_count} คน</td>
              <td style="min-width:130px"><div style="display:flex;align-items:center;gap:8px"><div class="exa30-meter" style="flex:1"><div class="exa30-meter-fill ${p < 50 ? 'is-warn' : ''}" style="width:${Math.max(4, p)}%"></div></div><b style="color:${p < 50 ? '#be123c' : '#4a2da0'}">${p}%</b></div></td>
            </tr>`;
          })
          .join('')}</tbody></table>`
      : '<div style="text-align:center;color:#706794;padding:16px">ยังไม่มีสถิติการตอบข้อสอบเพียงพอ เมื่อนักเรียนส่งข้อสอบ ระบบจะสรุปข้อที่ผิดบ่อยสุดให้อัตโนมัติครับ</div>';

    const repHtml = reps.length
      ? reps
          .map(
            (r) => `
          <div class="exa30-row">
            <div style="min-width:0;flex:1 1 260px">
              <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
                <span class="exa30-pill ${r.status === 'resolved' ? 'is-ok' : 'is-err'}">${r.status === 'resolved' ? '✓ แก้ไขแล้ว' : '🚩 รอตรวจสอบ'}</span>
                <span class="exa30-pill">ข้อที่ ${r.orig_q_no || r.q_no}</span>
                <b style="color:#221842;font-size:13.5px">${esc(r.exam_title || 'ชุดข้อสอบ')}</b>
              </div>
              <div style="font-size:13px;color:#3d2e6d;margin-top:5px"><b>เหตุผล:</b> ${esc(r.reason)}${r.detail ? ` — ${esc(r.detail)}` : ''}</div>
              ${r.question_snippet ? `<div style="font-size:12px;color:#726896;margin-top:3px">“${esc(r.question_snippet)}…”</div>` : ''}
              <small style="color:#857ca8">แจ้งโดย ${esc(r.reporter_name || 'นักเรียน')} · ${esc((r.created_at || '').slice(0, 16))}</small>
            </div>
            <button type="button" class="exa30-btn ${r.status === 'resolved' ? '' : 'is-primary'}" data-toggle-rep="${esc(r.id)}" data-rep-next="${r.status === 'resolved' ? 'open' : 'resolved'}">${r.status === 'resolved' ? 'เปิดสถานะใหม่' : '✓ ทำเครื่องหมายแก้ไขแล้ว'}</button>
          </div>`
          )
          .join('')
      : '<div style="text-align:center;color:#706794;padding:16px">ยังไม่มีรายงานแจ้งข้อสอบผิดพลาดจากนักเรียนครับ ✨</div>';

    const qaHtml = qaItems.length
      ? qaItems
          .map(
            (q) => `
          <div class="exa30-row" style="align-items:flex-start">
            <div style="min-width:0;flex:1 1 280px;display:grid;gap:6px">
              <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
                <span class="exa30-pill ${q.status === 'answered' ? 'is-ok' : 'is-warn'}">${q.status === 'answered' ? '✓ ตอบแล้ว' : '💬 รอติวเตอร์ตอบ'}</span>
                <span class="exa30-pill">🎬 ${esc(q.course_title || 'วิดีโอคอร์ส')}</span>
                ${Number(q.timestamp_sec) >= 0 ? `<span class="exa30-pill">⏱ นาที ${fmtQaClock(q.timestamp_sec)}</span>` : ''}
              </div>
              <div style="font-size:13px;color:#5a4d82"><b>บทเรียน:</b> ${esc(q.lesson_title || '-')} · <b>ถามโดย:</b> ${esc(q.student_name || 'นักเรียน')} <small>(${esc((q.created_at || '').slice(0, 16))})</small></div>
              <div style="font-size:13.8px;color:#221842;background:#faf8ff;padding:9px 12px;border-radius:11px;border:1px solid #eae2fc">“${esc(q.question)}”</div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end">
                <textarea data-qa-ans="${esc(q.id)}" rows="2" placeholder="พิมพ์คำตอบอธิบายให้นักเรียนตรงนี้ (จะแสดงใต้คลิปทันที)..." style="flex:1;min-width:220px;padding:8px 10px;border-radius:10px;border:1px solid #d7cdf6;font:500 13px 'IBM Plex Sans Thai',sans-serif">${esc(q.answer || '')}</textarea>
                <button type="button" class="exa30-btn is-primary" data-qa-reply="${esc(q.id)}">${q.status === 'answered' ? '💾 อัปเดตคำตอบ' : '📨 ส่งคำตอบใต้คลิป'}</button>
              </div>
            </div>
          </div>`
          )
          .join('')
      : '<div style="text-align:center;color:#706794;padding:16px">ยังไม่มีคำถามจากห้องเรียนวิดีโอครับ เมื่อนักเรียนถามคำถามใต้คลิป รายการจะเข้ามาที่นี่ทันที ✨</div>';

    return `
      <div class="exa30-card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <div><strong style="font-size:16px;color:#221842">💬 คำถามจากห้องเรียน E-Learning (${openQaCnt} รอตอบ)</strong><small style="display:block;color:#6c628d">ตอบคำถามผูกเวลาคลิปตรงนี้ครั้งเดียว นักเรียนทุกคนในคอร์สจะเห็นคำตอบใต้บทเรียนนั้นทันที</small></div>
        </div>
        ${qaHtml}
      </div>
      <div class="exa30-card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <div><strong style="font-size:16px;color:#221842">🔥 ข้อสอบปราบเซียน (เรียงจากข้อที่นักเรียนตอบผิดมากสุด)</strong><small style="display:block;color:#6c628d">ใช้ดูจุดที่นักเรียนพลาดบ่อยเพื่อนำไปย้ำในคาบสอนสดได้ตรงจุด</small></div>
        </div>
        ${hardHtml}
      </div>
      <div class="exa30-card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <div><strong style="font-size:16px;color:#221842">🚩 กล่องแจ้งแก้ไขโจทย์ / เฉลยจากนักเรียน (${openCnt} รอตรวจสอบ)</strong><small style="display:block;color:#6c628d">เมื่อนักเรียนกดแจ้งปัญหาจากหน้าเฉลย รายการจะเข้ามาที่นี่ทันที</small></div>
        </div>
        ${repHtml}
      </div>
    `;
  }

  async function loadBackupState() {
    const [cfRes, sbRes] = await Promise.all([
      examFetch('/api/exam/admin/backup/status').catch((e) => ({ error: e.message })),
      Promise.resolve(sb().rpc('bioare_db_health30')).then((r) => r?.data || null).catch(() => null)
    ]);
    backupData = cfRes;
    sbHealth = sbRes;
  }

  const TH_HEADERS = [
    'ข้อที่', 'คำถาม', 'ตัวเลือก ก', 'ตัวเลือก ข', 'ตัวเลือก ค', 'ตัวเลือก ง', 'ตัวเลือก จ',
    'เฉลย', 'คะแนน', 'ประเภท (เว้นว่างได้)', 'รูปคำถาม (URL)',
    'รูปตัวเลือก ก', 'รูปตัวเลือก ข', 'รูปตัวเลือก ค', 'รูปตัวเลือก ง', 'รูปตัวเลือก จ',
    'ปี พ.ศ. (ถ้ามี)', 'หมวด/สนามสอบ (ถ้ามี)'
  ];
  const TH_SAMPLE_ROWS = [
    [1, 'ข้อใดคือเมืองหลวงของประเทศไทย', 'เชียงใหม่', 'กรุงเทพมหานคร', 'ขอนแก่น', 'ภูเก็ต', '', 'ข', 1, 'ปรนัย', '', '', '', '', '', '', '2568', 'A-Level'],
    [2, '2 + 2 เท่ากับเท่าไร (เฉลยใส่เป็นเลข 2 หรือ B ก็ได้)', '3', '4', '5', '22', '', '2', 1, '', '', '', '', '', '', '', '2567', 'สอวน.'],
    [3, 'เมืองหลวงของไทยชื่อว่าอะไร', '', '', '', '', '', 'กรุงเทพ|กรุงเทพมหานคร|กทม', 1, 'เติมคำ', '', '', '', '', '', '', '2568', 'NETSAT'],
    [4, 'น้ำมีสูตรเคมีว่าอะไร (เฉลยเดียว ไม่ต้องใส่ | )', '', '', '', '', '', 'H2O', 1, '', '', '', '', '', '', '', '', ''],
    [5, 'จงอธิบายความสำคัญของการออมเงิน', '', '', '', '', '', '', 5, 'อัตนัย', '', '', '', '', '', '', '2569', 'A-Level'],
    [6, 'ยกตัวอย่างพลังงานทดแทน 3 ชนิด พร้อมอธิบายข้อดี (ไม่ระบุประเภทก็ได้ ระบบเดาเป็นอัตนัยเพราะไม่มีตัวเลือกและไม่มีเฉลย)', '', '', '', '', '', '', 10, '', '', '', '', '', '', '', '', ''],
    [7, 'จับคู่จังหวัดกับภาค', 'ขอนแก่น=อีสาน', 'เชียงใหม่=เหนือ', 'ภูเก็ต=ใต้', '', '', '', 3, 'จับคู่', '', '', '', '', '', '', '', ''],
    [8, 'จับคู่คำศัพท์กับความหมาย', 'CPU=หน่วยประมวลผลกลาง', 'RAM=หน่วยความจำหลัก', 'SSD=หน่วยเก็บข้อมูล', 'GPU=หน่วยประมวลผลกราฟิก', '', '', 4, '', '', '', '', '', '', '', '', '']
  ];

  const PIPE_SEP_RE = /[|｜¦]/;
  const isMdTableDivider = (ln) => {
    const s = String(ln || '').trim().replace(/^[|｜¦]\s*|\s*[|｜¦]$/g, '');
    return s.length > 0 && /^[\s:\-–—]+([|｜¦][\s:\-–—]+)+$/.test(s);
  };
  const splitPipeRow = (ln) => {
    const s = String(ln || '').trim().replace(/^[|｜¦]\s*/, '').replace(/\s*[|｜¦]$/, '');
    return s.split(PIPE_SEP_RE).map((c) => c.trim());
  };
  const splitTabRow = (ln) => String(ln || '').split(/\t+/).map((c) => c.trim());
  const joinWrappedCell = (prev, next) => {
    if (!prev) return next;
    const isThaiPair = /[\u0E00-\u0E7F]$/.test(prev) && /^[\u0E00-\u0E7F]/.test(next);
    return prev + (isThaiPair ? '' : ' ') + next;
  };
  const normalizeSimTbl = (rows) => {
    const colCount = Math.max(2, ...rows.map((r) => r.length));
    const norm = rows.map((r) => {
      const out = r.slice(0, colCount);
      while (out.length < colCount) out.push('');
      return out;
    });
    return { headers: norm[0], rows: norm.slice(1) };
  };
  const fmtSimArr = (s) =>
    window.BioSciFmt30?.format ? window.BioSciFmt30.format(s) : esc(String(s || '').replace(/\s*->\s*/g, ' → '));
  const renderSimTbl = (tbl) =>
    `<div class="exa30-sim-tbl-wrap"><table class="exa30-sim-tbl"><thead><tr>${tbl.headers
      .map((h) => `<th>${fmtSimArr(h)}</th>`)
      .join('')}</tr></thead><tbody>${tbl.rows
      .map((row) => `<tr>${row.map((c, ci) => `<td${ci === 0 ? ' class="is-lbl"' : ''}>${c === '' ? '—' : fmtSimArr(c)}</td>`).join('')}</tr>`)
      .join('')}</tbody></table></div>`;

  function tryBuildSimTable(items) {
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
      return { rowLabel, cells: splitPipeRow(rest) };
    });
    const colCount = parsed[0].cells.length;
    if (colCount < 2 || !parsed.every((r) => r.cells.length === colCount)) return null;
    const matchers = [/^(.+?)\s*(?:->|→|=)\s*(.+)$/, /^([^\d?]+?)\s+([\d?].*)$/, /^([^:]+?)\s*:\s*(.+)$/];
    for (const re of matchers) {
      if (parsed.every((r) => r.cells.every((c) => re.test(c)))) {
        const firstHeaders = parsed[0].cells.map((c) => c.match(re)[1].trim());
        if (parsed.every((r) => r.cells.every((c, ci) => c.match(re)[1].trim() === firstHeaders[ci]))) {
          const hasRowLabel = parsed.some((r) => r.rowLabel);
          return {
            headers: hasRowLabel ? ['รายการ', ...firstHeaders] : firstHeaders,
            rows: parsed.map((r) => {
              const vals = r.cells.map((c) => c.match(re)[2].trim());
              return hasRowLabel ? [r.rowLabel, ...vals] : vals;
            })
          };
        }
      }
    }
    if (items.every((it) => it.key === '•') && parsed.every((r) => !r.rowLabel)) {
      const cleanRows = parsed.map((r) => r.cells).filter((cells) => !cells.every((c) => /^[\s:\-–—]+$/.test(c)));
      if (cleanRows.length >= 2) return normalizeSimTbl(cleanRows);
    }
    return null;
  }

  function parseSimQuestion(rawText) {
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
      const dm = !hasTableSep ? t.match(/\s+-\s+/g) : null;
      if (dm && dm.length >= 2) {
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
      if (!/^[-•]\s+/.test(ln) && PIPE_SEP_RE.test(ln) && !isMdTableDivider(ln) && splitPipeRow(ln).length >= 2) {
        const tRows = [];
        let j = i;
        while (j < rawLines.length) {
          const cur = rawLines[j];
          if (/^[-•]\s+/.test(cur)) break;
          if (PIPE_SEP_RE.test(cur)) {
            if (!isMdTableDivider(cur)) {
              const cells = splitPipeRow(cur);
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
          } else break;
        }
        if (tRows.length >= 2) {
          const tbl = normalizeSimTbl(tRows);
          blocks.push({ type: 'table', headers: tbl.headers, rows: tbl.rows });
          i = j - 1;
          continue;
        }
      }
      if (!PIPE_SEP_RE.test(ln) && ln.includes('\t') && splitTabRow(ln).length >= 2) {
        const tRows = [];
        let j = i;
        while (j < rawLines.length && rawLines[j].includes('\t')) {
          const cells = splitTabRow(rawLines[j]);
          if (cells.length >= 2) {
            tRows.push(cells);
            j++;
          } else break;
        }
        if (tRows.length >= 2) {
          const tbl = normalizeSimTbl(tRows);
          blocks.push({ type: 'table', headers: tbl.headers, rows: tbl.rows });
          i = j - 1;
          continue;
        }
      }
      const sm = ln.match(stmtRe);
      if (sm) {
        const rk = sm[1];
        const key = rk === '-' || rk === '•' ? '•' : rk.replace(/[().]/g, '');
        if (!blocks.length || blocks[blocks.length - 1].type !== 'list') blocks.push({ type: 'list', items: [] });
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
          return renderSimTbl(b);
        }
        if (b.type === 'list') {
          const tbl = tryBuildSimTable(b.items);
          if (tbl) {
            hasTable = true;
            return renderSimTbl(tbl);
          }
          return `<div class="exa30-sim-stmts">${b.items
            .map((it) => `<div class="exa30-sim-stmt"><span class="exa30-sim-stmt-k">${esc(it.key)}</span><span>${fmtSimArr(it.text)}</span></div>`)
            .join('')}</div>`;
        }
        if (b.type === 'prompt') return `<div class="exa30-sim-qprompt">${fmtSimArr(b.text)}</div>`;
        return `<div class="exa30-sim-qlead">${fmtSimArr(b.text)}</div>`;
      })
      .join('');
    return { sourceTag, hasTable, html: html || `<div class="exa30-sim-qlead">${fmtSimArr(text)}</div>` };
  }

  const NON_CATEGORY_NOTE_RE = /(?:ดัดแปลง|ปรับถ้อยคำ|ปรับโจทย์|ปรับปรุง|แก้ไข|เพิ่มเติม|หมายเหตุ|เฉลย|ดูรูป|จากรูป|รูปที่|ตารางที่|ข้อความ|ใช้ข้อมูล|แบบฝึกหัด|ข้อที่|ตอนที่|ส่วนที่|ชุดที่|คำชี้แจง|ฉบับ|หน้า\s*\d)/i;

  function normalizeExamCategory(raw, strict = false) {
    const s = String(raw || '').trim();
    if (!s) return '';
    const low = s.toLowerCase().replace(/\s+/g, '');
    if (/a-?level|เอเลเวล/.test(low)) return 'A-Level';
    if (/สอวน|posn|ijso|โอลิมปิก/.test(low)) return 'สอวน.';
    if (/netsat/.test(low)) return 'NETSAT';
    if (/วิชาสามัญ|9สามัญ/.test(low)) return 'วิชาสามัญ';
    if (/pat\s*2|pat2/.test(low)) return 'PAT2';
    if (/o-?net|โอเน็ต/.test(low)) return 'O-NET';
    if (/กสพท|tpat1/.test(low)) return 'กสพท';
    if (/เข้า\s*ม\.?\s*4|mwit|เตรียมอุดม|kvis|จุฬาภรณ์/.test(low)) return 'เข้า ม.4';
    if (/เข้า\s*ม\.?\s*1/.test(low)) return 'เข้า ม.1';
    if (/แยกบท|คละปี/.test(low)) return 'แยกบท / คละปี';
    if (/กลางภาค|ปลายภาค|ท้ายบท|สอบย่อย/.test(low)) return 'กลางภาค / ปลายภาค';
    if (strict) return '';
    if (NON_CATEGORY_NOTE_RE.test(s) || s.length > 28) return '';
    return s;
  }

  function extractQuestionMetaClient(qText, explicitYear = '', explicitCat = '') {
    let year = String(explicitYear || '').trim();
    let cat = normalizeExamCategory(explicitCat, false);
    const text = String(qText || '').trim();
    const lead = text.match(/^\(\s*([^()]{2,42})\s*\)/);
    if (lead) {
      const inside = lead[1].trim();
      if (!year) {
        const ym = inside.match(/\b(25\d{2}|26\d{2})\b/);
        if (ym) year = ym[1];
        else {
          const y2 = inside.match(/(?:ปี|\/|\s)(5\d|6\d|7\d)\b/);
          if (y2) year = '25' + y2[1];
        }
      }
      if (!cat) {
        const withoutYr = inside.replace(/\b(?:25\d{2}|26\d{2})\b/g, '').replace(/(?:พ\.ศ\.|ปี)/g, '').trim();
        cat = normalizeExamCategory(withoutYr, true);
      }
    }
    if (/^[567]\d$/.test(year)) year = '25' + year;
    if (!/^(25|26)\d{2}$/.test(year)) {
      const ym = year.match(/(25\d{2}|26\d{2})/);
      year = ym ? ym[1] : '';
    }
    return { q_year: year, q_category: cat, hasLeadTag: Boolean(lead) };
  }

  function summarizeDetectedYears(qs) {
    const years = [...new Set((qs || []).map((q) => q.q_year).filter((y) => /^(25|26)\d{2}$/.test(String(y))))].sort((a, b) => Number(b) - Number(a));
    if (!years.length) return { years: [], label: '' };
    if (years.length === 1) return { years, label: years[0] };
    return { years, label: `คละปี ${years[years.length - 1]}–${years[0]}` };
  }
  const QTYPE_TH = { mcq: 'ปรนัย', multi: 'ปรนัย', essay: 'อัตนัย', fill: 'เติมคำ', matching: 'จับคู่' };
  const KEY_EN = ['A', 'B', 'C', 'D', 'E'];
  const KEY_TH = ['ก', 'ข', 'ค', 'ง', 'จ'];

  let xlsxPromise = null;
  function loadSheetJs() {
    if (window.XLSX) return Promise.resolve(window.XLSX);
    if (xlsxPromise) return xlsxPromise;
    xlsxPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';
      s.onload = () => (window.XLSX ? resolve(window.XLSX) : reject(new Error('โหลดตัวอ่าน Excel ไม่สำเร็จ')));
      s.onerror = () => reject(new Error('ไม่สามารถโหลดตัวอ่านไฟล์ .xlsx ได้ (กรุณาลองบันทึกเป็น .csv หรือวางลิงก์ Google Sheet)'));
      document.head.append(s);
    });
    return xlsxPromise;
  }

  function parseCsvTextClient(text) {
    const rows = []; let row = []; let cell = ''; let inQ = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (inQ) {
        if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
        else if (ch === '"') inQ = false;
        else cell += ch;
      } else if (ch === '"') inQ = true;
      else if (ch === ',') { row.push(cell); cell = ''; }
      else if (ch === '\r') continue;
      else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += ch;
    }
    if (cell.length || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }

  function parseThaiExamMatrix(rows) {
    if (!Array.isArray(rows) || rows.length < 2) return { questions: [], warnings: ['ไม่พบแถวข้อมูลข้อสอบในไฟล์'] };
    const headers = rows[0].map((h) => String(h ?? '').replace(/^\uFEFF/, '').trim().toLowerCase());
    const findC = (pats) => { for (const p of pats) { const i = headers.findIndex((h) => p.test(h)); if (i >= 0) return i; } return -1; };
    const cNo = findC([/^ข้อที่$/, /^q_no$/, /^no\.?$/]);
    const cQ = findC([/^คำถาม/, /^โจทย์/, /^question$/]);
    const cCh = [
      findC([/^ตัวเลือก\s*ก$/, /^ก$/, /^a$/]),
      findC([/^ตัวเลือก\s*ข$/, /^ข$/, /^b$/]),
      findC([/^ตัวเลือก\s*ค$/, /^ค$/, /^c$/]),
      findC([/^ตัวเลือก\s*ง$/, /^ง$/, /^d$/]),
      findC([/^ตัวเลือก\s*จ$/, /^จ$/, /^e$/])
    ];
    const cChImg = [
      findC([/^รูปตัวเลือก\s*ก/, /^a_img$/]),
      findC([/^รูปตัวเลือก\s*ข/, /^b_img$/]),
      findC([/^รูปตัวเลือก\s*ค/, /^c_img$/]),
      findC([/^รูปตัวเลือก\s*ง/, /^d_img$/]),
      findC([/^รูปตัวเลือก\s*จ/, /^e_img$/])
    ];
    const cAns = findC([/^เฉลย/, /^คำตอบ/, /^answer$/]);
    const cPts = findC([/^คะแนน/, /^points?$/]);
    const cType = findC([/^ประเภท/, /^q_type$/, /^type$/]);
    const cQImg = findC([/^รูปคำถาม/, /^รูปโจทย์/, /^question_img$/]);
    const cTopic = findC([/^เรื่อง/, /^บท/, /^topic$/]);
    const cExp = findC([/^คำอธิบาย/, /^เฉลยละเอียด/, /^explanation$/]);
    const cFree = findC([/^ทดลองฟรี/, /^free_preview$/]);
    const cYear = findC([/^ปี/, /^พ\.?ศ\.?/, /^q_year$/, /^exam_year$/, /^year$/]);
    const cCat = findC([/^หมวด/, /^สนามสอบ/, /^q_category$/, /^category$/]);

    if (cQ < 0) return { questions: [], warnings: ['ไม่พบคอลัมน์ "คำถาม" (แถวที่ 1 ต้องเป็นหัวตารางตามเทมเพลต BioAre)'] };

    const normAnsMap = { 'ก': 'A', 'ข': 'B', 'ค': 'C', 'ง': 'D', 'จ': 'E', '1': 'A', '2': 'B', '3': 'C', '4': 'D', '5': 'E', A: 'A', B: 'B', C: 'C', D: 'D', E: 'E' };
    const questions = [];
    const warnings = [];
    const cleanCell = (v) => {
      const fn = window.BioSciFmt30?.fixSpreadsheetDateFraction;
      return fn ? fn(v).trim() : String(v ?? '').trim();
    };
    for (let r = 1; r < rows.length; r++) {
      const line = rows[r] || [];
      const qText = cleanCell(line[cQ]);
      const qImg = cQImg >= 0 ? String(line[cQImg] ?? '').trim() : '';
      if (!qText && !qImg) continue;
      const rawCh = cCh.map((ci) => (ci >= 0 ? cleanCell(line[ci]) : ''));
      const rawChImg = cChImg.map((ci) => (ci >= 0 ? String(line[ci] ?? '').trim() : ''));
      const rawAns = cAns >= 0 ? cleanCell(line[cAns]) : '';
      const rawType = cType >= 0 ? String(line[cType] ?? '').trim().toLowerCase() : '';
      const filledCh = rawCh.filter(Boolean);

      let qType = '';
      if (/^(ปรนัย|mcq)$/.test(rawType)) qType = 'mcq';
      else if (/^(เติมคำ|fill|short)$/.test(rawType)) qType = 'fill';
      else if (/^(อัตนัย|essay)$/.test(rawType)) qType = 'essay';
      else if (/^(จับคู่|matching|match)$/.test(rawType)) qType = 'matching';
      else if (filledCh.length >= 2 && filledCh.every((x) => x.includes('='))) qType = 'matching';
      else if (filledCh.length >= 1) qType = 'mcq';
      else if (rawAns) qType = 'fill';
      else qType = 'essay';

      const pts = cPts >= 0 ? (Number(line[cPts]) || 1) : 1;
      const no = (cNo >= 0 ? Number(line[cNo]) : 0) || (questions.length + 1);
      const topic = cTopic >= 0 ? cleanCell(line[cTopic]) : '';
      const exp = cExp >= 0 ? cleanCell(line[cExp]) : '';
      const free = cFree >= 0 ? /^(1|true|yes|y|ฟรี)$/i.test(String(line[cFree] ?? '').trim()) : false;
      const rawYr = cYear >= 0 ? String(line[cYear] ?? '').trim() : '';
      const rawCat = cCat >= 0 ? String(line[cCat] ?? '').trim() : '';
      const meta = extractQuestionMetaClient(qText, rawYr, rawCat);
      // If tutor filled Year/Category columns without writing (Category Year) in question text, tag it cleanly so Google Sheet preserves it automatically!
      let finalQText = qText;
      if (!meta.hasLeadTag && (meta.q_year || meta.q_category) && qText) {
        const tagInner = [meta.q_category, meta.q_year].filter(Boolean).join(' ');
        if (tagInner) finalQText = `(${tagInner}) ${qText}`;
      }

      if (qType === 'matching') {
        const pairs = [];
        let badPair = false;
        for (const s of filledCh) {
          const eq = s.indexOf('=');
          if (eq <= 0 || eq >= s.length - 1) { badPair = true; break; }
          pairs.push({ left: s.slice(0, eq).trim(), right: s.slice(eq + 1).trim() });
        }
        if (badPair || pairs.length < 2) { warnings.push(`แถวที่ ${r + 1}: ข้อจับคู่ต้องมีรูปแบบ ซ้าย=ขวา อย่างน้อย 2 คู่`); continue; }
        questions.push({ q_no: no, orig_no: no, q_type: 'matching', question: finalQText, question_img: qImg, choices: [], pairs, answer: '', points: pts, topic, q_year: meta.q_year, q_category: meta.q_category, explanation: exp, free_preview: free });
      } else if (qType === 'mcq') {
        const choices = [];
        for (let i = 0; i < 5; i++) {
          if (rawCh[i] || rawChImg[i]) choices.push({ key: KEY_EN[i], label: KEY_TH[i], text: rawCh[i], img: rawChImg[i] });
        }
        if (choices.length < 2) { warnings.push(`แถวที่ ${r + 1}: ข้อปรนัยต้องมีตัวเลือกอย่างน้อย 2 ตัวเลือก`); continue; }
        const ans = normAnsMap[rawAns.toUpperCase()] || '';
        if (!ans || !choices.some((c) => c.key === ans)) { warnings.push(`แถวที่ ${r + 1}: เฉลยปรนัย "${rawAns || '(ว่าง)'}" ไม่ตรงกับตัวเลือก (ใส่ ก-จ / A-E / 1-5)`); continue; }
        questions.push({ q_no: no, orig_no: no, q_type: 'mcq', question: finalQText, question_img: qImg, choices, pairs: [], answer: ans, points: pts, topic, q_year: meta.q_year, q_category: meta.q_category, explanation: exp, free_preview: free });
      } else if (qType === 'fill') {
        if (!rawAns) { warnings.push(`แถวที่ ${r + 1}: ข้อเติมคำต้องมีเฉลยอย่างน้อย 1 คำ`); continue; }
        questions.push({ q_no: no, orig_no: no, q_type: 'fill', question: finalQText, question_img: qImg, choices: [], pairs: [], answer: rawAns, points: pts, topic, q_year: meta.q_year, q_category: meta.q_category, explanation: exp, free_preview: free });
      } else {
        questions.push({ q_no: no, orig_no: no, q_type: 'essay', question: finalQText, question_img: qImg, choices: [], pairs: [], answer: '', points: pts, topic, q_year: meta.q_year, q_category: meta.q_category, explanation: exp, free_preview: free });
      }
    }
    const ord = { mcq: 1, multi: 1, essay: 2, fill: 3, matching: 4 };
    const sorted = questions.sort((a, b) => (ord[a.q_type] || 9) - (ord[b.q_type] || 9) || a.orig_no - b.orig_no).map((q, i) => ({ ...q, q_no: i + 1 }));
    return { questions: sorted, warnings };
  }

  async function downloadExcelTemplate() {
    try {
      const XLSX = await loadSheetJs();
      const wb = XLSX.utils.book_new();
      const wsQ = XLSX.utils.aoa_to_sheet([TH_HEADERS, ...TH_SAMPLE_ROWS]);
      wsQ['!cols'] = [{ wch: 7 }, { wch: 44 }, { wch: 22 }, { wch: 22 }, { wch: 22 }, { wch: 22 }, { wch: 16 }, { wch: 26 }, { wch: 9 }, { wch: 18 }, { wch: 22 }, { wch: 16 }, { wch: 16 }, { wch: 16 }, { wch: 16 }, { wch: 16 }, { wch: 14 }, { wch: 18 }];
      const wsHelp = XLSX.utils.aoa_to_sheet([
        ['วิธีกรอกไฟล์นำเข้าข้อสอบ (ชีต "ข้อสอบ")'],
        [],
        ['คอลัมน์', 'ความหมาย'],
        ['A ข้อที่', 'เลขลำดับ (ใส่หรือไม่ใส่ก็ได้ ระบบเรียงตามแถว)'],
        ['B คำถาม', 'โจทย์ — ห้ามว่าง (หากหน้าโจทย์มี (A-Level 2568) อยู่แล้ว ระบบจะแกะปีและหมวดให้อัตโนมัติด้วย)'],
        ['C–G ตัวเลือก ก–จ', 'ปรนัย: ข้อความตัวเลือก · จับคู่: ซ้าย=ขวา · เติมคำ/อัตนัย: เว้นว่างทั้งหมด'],
        ['H เฉลย', 'ปรนัย: ก-จ / A-E / 1-5 · เติมคำ: คำตอบที่ยอมรับ คั่นหลายคำด้วย | · อัตนัย/จับคู่: เว้นว่าง'],
        ['I คะแนน', 'ตัวเลข (ว่าง = 1 คะแนน)'],
        ['J ประเภท', 'ปรนัย / เติมคำ / อัตนัย / จับคู่ — เว้นว่างได้ ระบบเดาจากรูปแบบอัตโนมัติ'],
        ['K–P รูปภาพ', 'วางลิงก์รูป https:// หรือลิงก์แชร์ Google Drive ได้ทันที'],
        ['Q ปี พ.ศ. (ถ้ามี)', 'เช่น 2569, 2568, 2558 — ไม่บังคับกรอก รองรับข้อสอบคละหลายปีในไฟล์เดียว ระบบจัดกลุ่มปีและให้เด็กกรองตามปีได้อัตโนมัติ'],
        ['R หมวด/สนามสอบ (ถ้ามี)', 'เช่น A-Level, สอวน., NETSAT, วิชาสามัญ, เข้า ม.4 — ไม่บังคับกรอก'],
        [],
        ['หน้าสอบของนักเรียนจะจัดกลุ่มข้อเป็น ปรนัย → อัตนัย → เติมคำ → จับคู่ เสมอ และไฟล์เทมเพลตเดิมยังใช้ได้ 100%']
      ]);
      wsHelp['!cols'] = [{ wch: 20 }, { wch: 72 }];
      XLSX.utils.book_append_sheet(wb, wsQ, 'ข้อสอบ');
      XLSX.utils.book_append_sheet(wb, wsHelp, 'วิธีใช้');
      XLSX.writeFile(wb, 'BioAre-Exam-Template.xlsx');
      return;
    } catch {
      const escCsv = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const csv = '\uFEFF' + [TH_HEADERS, ...TH_SAMPLE_ROWS].map((r) => r.map(escCsv).join(',')).join('\r\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'BioAre-Exam-Template.csv';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  }

  function renderSetForm() {
    const r = editingSet || {};
    const mySubj = staffProfile.default_subject || 'ชีววิทยา';
    const tutorsOpts = staffProfile.tutors || [];
    const curTutorId = r.tutor_id || staffProfile.tutor_id || tutorsOpts[0]?.id || '';
    const subjectList = [...new Set([mySubj, ...(staffProfile.subjects || []), 'ชีววิทยา', 'ฟิสิกส์', 'เคมี', 'วิทยาศาสตร์', 'คณิตศาสตร์', 'ภาษาอังกฤษ', 'พยาธิวิทยา'].filter(Boolean))];
    const templatesForTutor = [
      { id: 'alevel', icon: '📘', name: `A-Level ${mySubj}`, sub: '90 นาที · คนนอกลองฟรี 5 ข้อ', title: `A-Level ${mySubj} ปี 2568`, subject: mySubj, exam_type: 'A-Level', exam_year: '2568', topic: 'รวมทุกบทตามแนว สสวท.', grade_level: 'ม.ปลาย', duration_minutes: 90, access_mode: 'public_preview', preview_limit: 5 },
      { id: 'netsat', icon: '⚡', name: `NETSAT ${mySubj}`, sub: '60 นาที · เปิดฟรีทุกข้อ', title: `NETSAT ${mySubj} ปี 2568`, subject: mySubj, exam_type: 'NETSAT', exam_year: '2568', topic: 'ความฉลาดรู้เฉพาะวิชา', grade_level: 'ม.ปลาย', duration_minutes: 60, access_mode: 'public_full', preview_limit: 5 },
      { id: 'posn', icon: '🏅', name: `สอวน. ${mySubj} ค่าย 1`, sub: '120 นาที · เฉพาะสมาชิก', title: `ข้อสอบคัดเลือก สอวน. ${mySubj} ปี 2568`, subject: mySubj, exam_type: 'สอวน.', exam_year: '2568', topic: 'โอลิมปิกวิชาการ ค่าย 1', grade_level: 'ม.ปลาย', duration_minutes: 120, access_mode: 'member_only', preview_limit: 5 },
      { id: 'm4', icon: '🎓', name: 'สอบเข้า ม.4 วิทย์–คณิต', sub: '60 นาที · คนนอกลองฟรี 5 ข้อ', title: `ตะลุยโจทย์สอบเข้า ม.4 ${mySubj}`, subject: mySubj, exam_type: 'เข้า ม.4', exam_year: '2568', topic: 'สรุปเข้ม ม.ต้น', grade_level: 'ม.ต้น', duration_minutes: 60, access_mode: 'public_preview', preview_limit: 5 },
      { id: 'chapter', icon: '📝', name: 'สอบเก็บคะแนนท้ายบท', sub: '15 นาที · เฉพาะสมาชิก', title: `แบบทดสอบเก็บคะแนน ${mySubj} บทที่ `, subject: mySubj, exam_type: 'กลางภาค / ปลายภาค', exam_year: '2568', topic: '', grade_level: 'ม.ปลาย', duration_minutes: 15, access_mode: 'member_only', preview_limit: 3 }
    ];
    hostEl.innerHTML = `
      <div class="exa30-wrap">
        <div class="exa30-steps" id="exaWizardSteps">
          <div class="exa30-step is-active" data-ws="1"><b>1</b><span>ตั้งค่า &amp; นำเข้าไฟล์ข้อสอบ</span></div>
          <div class="exa30-step" data-ws="2"><b>2</b><span>พรีวิวเสมือนหน้านักเรียน &amp; เผยแพร่</span></div>
        </div>

        <form class="exa30-card" id="exa30SetForm">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <div>
              <h3 style="margin:0;font-size:17px;color:#271e49">${r.id ? '✏️ แก้ไขชุดข้อสอบ' : '＋ เพิ่มชุดข้อสอบ (อัปโหลด Excel .xlsx / Google Sheet)'}</h3>
              <small style="color:#695f8d">ผู้ออกข้อสอบ: <b>${esc(r.tutor_name || staffProfile.tutor_name || 'ติวเตอร์ BioAre')}</b> · วิชาหลัก <b>${esc(r.subject || mySubj)}</b></small>
            </div>
            <button type="button" class="exa30-btn" id="exa30BackList">← กลับรายการชุดข้อสอบ</button>
          </div>

          <div style="padding:13px 14px;border-radius:16px;background:#f8f5ff;border:1px solid #e4dbf9;display:grid;gap:9px">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
              <strong style="font-size:13.5px;color:#352278">⚡ เลือกเทมเพลตตั้งค่าด่วน (ปรับตามวิชา ${esc(mySubj)} อัตโนมัติ)</strong>
              <button type="button" class="exa30-btn is-primary" id="exaDlCsvTpl" style="padding:7px 12px;font-size:12px">⬇ โหลดไฟล์เทมเพลตข้อสอบ (.xlsx)</button>
            </div>
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:7px">
              ${templatesForTutor.map((t) => `<button type="button" data-tpl="${t.id}" style="text-align:left;padding:9px 11px;border-radius:12px;border:1px solid #dfd6f8;background:#fff;cursor:pointer;font-family:inherit;display:grid;gap:2px"><strong style="font-size:12.5px;color:#261a54">${t.icon} ${esc(t.name)}</strong><small style="font-size:11px;color:#6e6492">${esc(t.sub)}</small></button>`).join('')}
            </div>
          </div>

          ${isManager && tutorsOpts.length ? `
          <label class="exa30-f">ติวเตอร์ผู้ออกข้อสอบ (เจ้าของวิชา)
            <select name="tutor_id">
              ${tutorsOpts.map((t) => `<option value="${esc(t.id)}" ${curTutorId === t.id ? 'selected' : ''}>${esc(t.name)}${t.subject ? ' · ' + esc(t.subject) : ''}</option>`).join('')}
            </select>
          </label>` : ''}

          <div class="exa30-f" style="gap:6px">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
              <span>ชื่อชุดข้อสอบ * <small style="font-weight:500;color:#6e6492">(แก้ชื่อเพิ่มได้ตลอด)</small></span>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                <label style="display:inline-flex;align-items:center;gap:5px;font-size:12px;font-weight:600;color:#5332b8;cursor:pointer">
                  <input type="checkbox" id="exaAutoNameCb" ${!r.id ? 'checked' : ''} style="accent-color:#6946dc" />
                  ตั้งชื่อตามชื่อไฟล์อัตโนมัติ
                </label>
                <button type="button" class="exa30-btn" id="exaUseFileNameBtn" style="padding:4px 10px;font-size:11.5px;display:none">📄 ใช้ชื่อไฟล์ล่าสุด</button>
              </div>
            </div>
            <input name="title" required maxlength="180" value="${esc(r.title || '')}" placeholder="พิมพ์ชื่อชุดข้อสอบเอง หรืออัปโหลดไฟล์ Excel ด้านล่างเพื่อดึงชื่อไฟล์มาใช้แล้วแก้เพิ่มได้เลย" />
          </div>

          <div class="exa30-f" style="padding:13px 14px;border-radius:16px;background:#faf8ff;border:1px solid #e4dcf9;gap:9px">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
              <div>
                <strong style="font-size:13.5px;color:#2f1d74">🖼️ ภาพปกชุดข้อสอบ (ไม่บังคับ · แสดงบนหน้าคลังข้อสอบและหน้าแรก)</strong>
                <div style="font-size:11.8px;color:#6c628d;margin-top:2px">อัปโหลดรูปจากเครื่อง (แนะนำสัดส่วน 16:9) หรือวางลิงก์รูปภาพ / Google Drive ก็ได้</div>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <label for="exaCoverFileInp" class="exa30-btn is-primary" style="padding:6px 12px;font-size:12px;cursor:pointer">📁 อัปโหลดภาพปก</label>
                <input type="file" id="exaCoverFileInp" accept="image/*" style="display:none" />
                <button type="button" class="exa30-btn" id="exaClearCoverBtn" style="padding:6px 10px;font-size:12px;${r.cover_url ? '' : 'display:none'}">🗑️ ล้างรูป</button>
              </div>
            </div>
            <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap">
              <div id="exaCoverPreview" style="width:156px;height:92px;border-radius:13px;overflow:hidden;border:1.5px solid #dfd6f8;background:linear-gradient(135deg,#f1ecff,#e6efff);display:grid;place-items:center;flex:none;position:relative">
                ${
                  r.cover_url
                    ? `<img src="${esc(r.cover_url)}" alt="ภาพปกชุดข้อสอบ" referrerpolicy="no-referrer" style="width:100%;height:100%;object-fit:cover;display:block" />`
                    : `<span style="font-size:12px;color:#7a709c;text-align:center;padding:6px">ใช้ภาพปกเริ่มต้น<br>ของ BioAre</span>`
                }
              </div>
              <div style="flex:1;min-width:210px;display:grid;gap:6px">
                <input name="cover_url" type="url" maxlength="1200" value="${esc(r.cover_url || '')}" placeholder="วางลิงก์ภาพปก https://... หรือลิงก์แชร์ Google Drive (หรือกดปุ่มอัปโหลดด้านบน)" />
                <small id="exaCoverStatus" style="font-size:11.8px;color:#6c628d">ระบบจะปรับขนาดให้คมชัดและโหลดไวอัตโนมัติ</small>
              </div>
            </div>
          </div>

          <div class="exa30-grid3">
            <label class="exa30-f">วิชา
              <input name="subject" list="exaSubjList" value="${esc(r.subject || mySubj)}" placeholder="ชีววิทยา / ฟิสิกส์ / เคมี" />
              <datalist id="exaSubjList">${subjectList.map((s) => `<option value="${esc(s)}"></option>`).join('')}</datalist>
            </label>
            <label class="exa30-f">หมวดหมู่ข้อสอบ
              <input name="exam_type" list="exaTypeList" value="${esc(r.exam_type || 'A-Level')}" placeholder="A-Level / สอวน. / NETSAT / แยกบท" />
              <datalist id="exaTypeList"><option value="A-Level"></option><option value="สอวน."></option><option value="NETSAT"></option><option value="วิชาสามัญ"></option><option value="PAT2"></option><option value="เข้า ม.4"></option><option value="แยกบท / คละปี"></option><option value="กลางภาค / ปลายภาค"></option></datalist>
            </label>
            <label class="exa30-f">ปีข้อสอบ (พ.ศ. / คละปีอัตโนมัติ)
              <input name="exam_year" value="${esc(r.exam_year || '')}" placeholder="เช่น 2568 หรือเว้นว่างให้สรุปจากไฟล์อัตโนมัติ" />
            </label>
          </div>

          <div class="exa30-grid3">
            <label class="exa30-f">เรื่อง / บทหลัก
              <input name="topic" value="${esc(r.topic || '')}" placeholder="เช่น เซลล์และพันธุศาสตร์ / รวมทุกบท" />
            </label>
            <label class="exa30-f">ระดับชั้น
              <input name="grade_level" value="${esc(r.grade_level || 'ม.ปลาย')}" placeholder="ม.ปลาย / ม.ต้น / มหาวิทยาลัย" />
            </label>
            <label class="exa30-f">เวลาสอบ (นาที)
              <input name="duration_minutes" type="number" min="1" max="300" value="${esc(r.duration_minutes || 60)}" />
            </label>
          </div>

          <div class="exa30-grid2">
            <label class="exa30-f">สิทธิ์การเข้าทำข้อสอบ
              <select name="access_mode">
                <option value="public_preview" ${(r.access_mode || 'public_preview') === 'public_preview' ? 'selected' : ''}>🎁 สมาชิกทำฟรีทุกข้อ + คนนอกลองทำฟรีบางส่วน</option>
                <option value="member_only" ${r.access_mode === 'member_only' ? 'selected' : ''}>🔒 เฉพาะสมาชิก BioAre เท่านั้น (ฟรีทุกข้อ)</option>
                <option value="public_full" ${r.access_mode === 'public_full' ? 'selected' : ''}>🌍 เปิดฟรีทุกข้อ (ทั้งสมาชิกและคนนอก)</option>
              </select>
            </label>
            <label class="exa30-f">จำนวนข้อที่เปิดให้คนนอกลองทำฟรี
              <input name="preview_limit" type="number" min="1" max="50" value="${esc(r.preview_limit || 5)}" />
            </label>
          </div>

          <div class="exa30-grid2">
            <label class="exa30-f">รูปแบบแหล่งข้อสอบ
              <select name="source_type" id="exaSrcTypeSel">
                <option value="inline_json" ${(!r.source_type || r.source_type === 'inline_json' || (r.source_type === 'gas_webapp' && /[?&]tab=/.test(String(r.source_url || '')))) ? 'selected' : ''}>📂 อัปโหลดไฟล์ Excel (.xlsx) / CSV (รองรับหลายไฟล์ + บันทึกลง Google Sheet อัตโนมัติ)</option>
                <option value="sheet_csv" ${r.source_type === 'sheet_csv' ? 'selected' : ''}>📊 Google Sheet (วางลิงก์ Sheet เอง)</option>
                <option value="gas_webapp" ${(r.source_type === 'gas_webapp' && !/[?&]tab=/.test(String(r.source_url || ''))) ? 'selected' : ''}>⚡ Google Apps Script (.gs Web App URL กำหนดเอง)</option>
              </select>
            </label>
            <label class="exa30-f">สถานะเผยแพร่
              <select name="status">
                <option value="published" ${(r.status || 'published') === 'published' ? 'selected' : ''}>✓ เผยแพร่ขึ้นหน้าเว็บแล้ว</option>
                <option value="draft" ${r.status === 'draft' ? 'selected' : ''}>ร่าง (ซ่อนชั่วคราว)</option>
              </select>
            </label>
          </div>

          <div id="exaUploadBox" style="padding:16px;border-radius:18px;border:2px dashed #b9a4f5;background:linear-gradient(135deg,#faf8ff,#f3eeff);display:grid;gap:10px;transition:.16s">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
              <div>
                <strong style="font-size:14.5px;color:#2f1d74">📊 อัปโหลดไฟล์ข้อสอบ Excel (.xlsx) — รองรับหลายไฟล์พร้อมกัน &amp; บันทึกลง Google Sheet อัตโนมัติ!</strong>
                <div style="font-size:12px;color:#665c8e;margin-top:2px">เลือกหรือลากหลายไฟล์พร้อมกันได้ · กดเพิ่มไฟล์ต่อท้ายชุดเดิมได้ · รันเลขข้อ 1–N ให้อัตโนมัติ · เก็บลง Google Sheet ไม่กินพื้นที่ Cloudflare</div>
              </div>
              <button type="button" class="exa30-btn" id="exaDlCsvTpl2" style="background:#fff;border-color:#c9baf6;color:#4a2da0">⬇ โหลดไฟล์เทมเพลต (.xlsx)</button>
            </div>
            <label for="exaFileInp" style="display:flex;align-items:center;justify-content:center;gap:10px;padding:16px 14px;border-radius:14px;background:#fff;border:1px solid #dfd6f8;cursor:pointer;font-weight:750;font-size:13.5px;color:#4c2fa0;text-align:center">
              <span>📁 คลิกเพื่อเลือกไฟล์ Excel (.xlsx / .xls / .csv) 1 หรือหลายไฟล์พร้อมกัน (หรือลากมาวางเพื่อต่อท้าย)</span>
            </label>
            <input type="file" id="exaFileInp" accept=".xlsx,.xls,.csv" multiple style="display:none" />
            <div id="exaFileQueueBox"></div>
          </div>

          <label class="exa30-f" id="exaUrlWrap">ลิงก์ Google Sheet หรือ Web App URL (.gs) (หากใช้ Google Sheet / .gs)
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <input name="source_url" type="url" style="flex:1;min-width:220px" value="${esc(r.source_url || '')}" placeholder="https://docs.google.com/spreadsheets/d/... หรือ https://script.google.com/macros/s/.../exec" />
              <button type="button" class="exa30-btn" id="exa30PreviewBtn">🔍 ดึงพรีวิวข้อสอบ</button>
            </div>
          </label>

          <div id="exa30PreviewBox"></div>
          <div class="exa30-toast" id="exa30FormMsg"></div>

          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="exa30-btn is-primary" id="exa30NextPreviewBtn" style="flex:1;padding:12px;font-size:14px">ถัดไป: พรีวิวข้อสอบเสมือนหน้านักเรียน →</button>
            <button type="submit" class="exa30-btn" style="padding:12px 16px">💾 บันทึกเลย</button>
          </div>
        </form>

        <div id="exa30Step2Wrap" hidden></div>
      </div>
    `;

    const form = hostEl.querySelector('#exa30SetForm');
    const step2Wrap = hostEl.querySelector('#exa30Step2Wrap');
    const msg = hostEl.querySelector('#exa30FormMsg');
    const prevBox = hostEl.querySelector('#exa30PreviewBox');
    const queueBox = hostEl.querySelector('#exaFileQueueBox');

    // Multi-file queue: [{ name, questions, warnings }] -> merged & renumbered 1..N automatically!
    let fileBatches = [];
    let importedQuestions = null;
    try {
      const existingQ = JSON.parse(r.inline_questions_json || '[]');
      if (Array.isArray(existingQ) && existingQ.length) {
        fileBatches.push({ name: 'ข้อสอบเดิมในชุดนี้', questions: existingQ, warnings: [] });
      }
    } catch {}

    const stripLeadingNum = (txt) => String(txt || '').replace(/^\s*\d+\s*[\.\)]\s*/, '').trim();
    let stripOldNums = false;
    let yearSortMode = 'file'; // 'file' | 'year_desc' | 'year_asc'
    let lastAutoYear = '';
    const rebuildMergedQuestions = () => {
      const combined = [];
      const allWarnings = [];
      fileBatches.forEach((b) => {
        (b.warnings || []).forEach((w) => allWarnings.push(`[${b.name}] ${w}`));
        (b.questions || []).forEach((q) => {
          const meta = extractQuestionMetaClient(q.question, q.q_year || '', q.q_category || '');
          combined.push({
            ...q,
            q_year: meta.q_year,
            q_category: meta.q_category,
            question: stripOldNums ? stripLeadingNum(q.question) : q.question,
            orig_no: combined.length + 1
          });
        });
      });
      const ord = { mcq: 1, multi: 1, essay: 2, fill: 3, matching: 4 };
      const sorted = combined
        .sort((a, b) => {
          const tDiff = (ord[a.q_type] || 9) - (ord[b.q_type] || 9);
          if (tDiff !== 0) return tDiff;
          if (yearSortMode === 'year_desc') {
            const ya = Number(a.q_year || 0), yb = Number(b.q_year || 0);
            if (ya !== yb) return yb - ya;
          } else if (yearSortMode === 'year_asc') {
            const ya = Number(a.q_year || 9999), yb = Number(b.q_year || 9999);
            if (ya !== yb) return ya - yb;
          }
          return a.orig_no - b.orig_no;
        })
        .map((q, i) => ({ ...q, q_no: i + 1, orig_no: i + 1 }));
      importedQuestions = sorted;
      // Auto-fill exam_year summary from detected per-question years (e.g. "2568" or "คละปี 2555–2568")
      const ySum = summarizeDetectedYears(sorted);
      if (ySum.label && form.elements.exam_year) {
        const curY = String(form.elements.exam_year.value || '').trim();
        if (!curY || curY === lastAutoYear) {
          form.elements.exam_year.value = ySum.label;
          lastAutoYear = ySum.label;
        }
      }
      renderFileQueue();
      if (sorted.length) renderImportPreview(sorted, allWarnings);
      else prevBox.innerHTML = allWarnings.length ? `<div class="exa30-toast is-err">${esc(allWarnings.slice(0, 6).join(' · '))}</div>` : '';
    };

    const renderFileQueue = () => {
      if (!queueBox) return;
      if (!fileBatches.length) { queueBox.innerHTML = ''; return; }
      const totalQ = fileBatches.reduce((s, b) => s + (b.questions?.length || 0), 0);
      queueBox.innerHTML = `
        <div style="display:grid;gap:7px;padding:10px 12px;border-radius:14px;background:#fff;border:1px solid #e4dcf9">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
            <strong style="font-size:12.5px;color:#352278">📚 ไฟล์ที่รวมอยู่ในชุดนี้ (${fileBatches.length} ไฟล์ · รวม ${totalQ} ข้อ · เรียงเลขข้อ 1–${totalQ} อัตโนมัติ)</strong>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              <label style="display:inline-flex;align-items:center;gap:5px;font-size:12px;color:#5a4d84;cursor:pointer">
                <input type="checkbox" id="exaStripNumCb" ${stripOldNums ? 'checked' : ''} style="accent-color:#6946dc" />
                ตัดเลขข้อเดิมหน้าโจทย์
              </label>
              <select id="exaYearSortSel" style="padding:4px 8px;border-radius:9px;border:1px solid #d9cff6;font:600 12px 'Anuphan',sans-serif;color:#3d268c;background:#fff">
                <option value="file" ${yearSortMode === 'file' ? 'selected' : ''}>เรียงตามลำดับในไฟล์</option>
                <option value="year_desc" ${yearSortMode === 'year_desc' ? 'selected' : ''}>📅 เรียงปี ใหม่ → เก่า</option>
                <option value="year_asc" ${yearSortMode === 'year_asc' ? 'selected' : ''}>📅 เรียงปี เก่า → ใหม่</option>
              </select>
              <button type="button" class="exa30-btn is-danger" id="exaClearFiles" style="padding:4px 9px;font-size:11.5px">ล้างทั้งหมด</button>
            </div>
          </div>
          ${fileBatches.map((b, bi) => `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 10px;border-radius:10px;background:#faf8ff;border:1px solid #ede7fc;font-size:12.5px">
              <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><b>${bi + 1}.</b> ${esc(b.name)} <span class="exa30-pill" style="margin-left:4px">${b.questions.length} ข้อ</span></span>
              <span style="display:inline-flex;gap:4px;flex:none">
                <button type="button" class="exa30-btn" data-fname="${bi}" title="นำชื่อไฟล์นี้ไปตั้งเป็นชื่อชุดข้อสอบ" style="padding:3px 8px;font-size:11.5px">🏷️ ใช้ชื่อนี้</button>
                <button type="button" class="exa30-btn" data-fup="${bi}" ${bi === 0 ? 'disabled style="opacity:.4;padding:3px 7px"' : 'style="padding:3px 7px"'}>↑</button>
                <button type="button" class="exa30-btn" data-fdn="${bi}" ${bi === fileBatches.length - 1 ? 'disabled style="opacity:.4;padding:3px 7px"' : 'style="padding:3px 7px"'}>↓</button>
                <button type="button" class="exa30-btn is-danger" data-fdel="${bi}" style="padding:3px 7px">✕</button>
              </span>
            </div>`).join('')}
        </div>`;
      const stripCb = queueBox.querySelector('#exaStripNumCb');
      if (stripCb) stripCb.onchange = () => { stripOldNums = stripCb.checked; rebuildMergedQuestions(); };
      const ySortSel = queueBox.querySelector('#exaYearSortSel');
      if (ySortSel) ySortSel.onchange = () => { yearSortMode = ySortSel.value; rebuildMergedQuestions(); };
      queueBox.querySelector('#exaClearFiles')?.addEventListener('click', () => { fileBatches = []; rebuildMergedQuestions(); });
      queueBox.querySelectorAll('[data-fname]').forEach((btn) => {
        btn.onclick = () => {
          const b = fileBatches[Number(btn.dataset.fname)];
          if (!b || !form.elements.title) return;
          form.elements.title.value = cleanFileNameToTitle(b.name);
          form.elements.title.focus();
          form.elements.title.select();
          lastAutoTitle = form.elements.title.value;
        };
      });
      queueBox.querySelectorAll('[data-fup]').forEach((btn) => {
        btn.onclick = () => {
          const i = Number(btn.dataset.fup);
          if (i > 0) { [fileBatches[i - 1], fileBatches[i]] = [fileBatches[i], fileBatches[i - 1]]; rebuildMergedQuestions(); }
        };
      });
      queueBox.querySelectorAll('[data-fdn]').forEach((btn) => {
        btn.onclick = () => {
          const i = Number(btn.dataset.fdn);
          if (i < fileBatches.length - 1) { [fileBatches[i + 1], fileBatches[i]] = [fileBatches[i], fileBatches[i + 1]]; rebuildMergedQuestions(); }
        };
      });
      queueBox.querySelectorAll('[data-fdel]').forEach((btn) => {
        btn.onclick = () => { fileBatches.splice(Number(btn.dataset.fdel), 1); rebuildMergedQuestions(); };
      });
    };

    // If editing an existing exam stored in Google Sheet / Apps Script, allow 1-click loading existing questions to append more Excel files!
    if (r.id && r.source_type === 'gas_webapp' && !fileBatches.length) {
      examFetch(`/api/exam/admin/bank-questions?exam_id=${encodeURIComponent(r.id)}`)
        .then((res) => {
          if (Array.isArray(res?.questions) && res.questions.length && !fileBatches.length) {
            fileBatches.push({ name: 'ข้อสอบเดิมใน Google Sheet', questions: res.questions, warnings: [] });
            rebuildMergedQuestions();
          }
        })
        .catch(() => {});
    }

    const imgUrlFix = (raw) => {
      const s = String(raw || '').trim();
      if (!s || !/^https?:\/\//i.test(s)) return '';
      const m = s.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i) || s.match(/drive\.google\.com\/(?:open|uc)\?[^#]*id=([a-zA-Z0-9_-]+)/i);
      return m && m[1] ? `https://lh3.googleusercontent.com/d/${m[1]}=w1200` : s;
    };

    const setWizardStep = (stepNo) => {
      form.hidden = stepNo !== 1;
      step2Wrap.hidden = stepNo !== 2;
      hostEl.querySelectorAll('[data-ws]').forEach((el) => {
        const n = Number(el.dataset.ws);
        el.classList.toggle('is-active', n === stepNo);
        el.classList.toggle('is-done', n < stepNo);
      });
      hostEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    let simIdx = 0;
    let simView = 'exam'; // 'exam' | 'rules'
    let simDevice = 'desktop'; // 'desktop' | 'mobile'
    let simShowKey = true;
    const simAnswers = {};

    const renderStudentSimulator = () => {
      const fd = new FormData(form);
      const qs = importedQuestions || [];
      if (!qs.length) return;
      if (simIdx >= qs.length) simIdx = 0;
      const curQ = qs[simIdx];
      const title = String(fd.get('title') || 'ชุดข้อสอบ BioAre').trim();
      const subj = String(fd.get('subject') || mySubj).trim();
      const eType = String(fd.get('exam_type') || '').trim();
      const eYear = String(fd.get('exam_year') || '').trim();
      const durMin = Math.max(1, Number(fd.get('duration_minutes') || 60));
      const accessMode = String(fd.get('access_mode') || 'public_preview');
      const prevLim = Math.max(1, Number(fd.get('preview_limit') || 5));
      const totalPts = qs.reduce((s, q) => s + (Number(q.points) || 1), 0);
      const partLabel = {
        mcq: 'ตอนที่ 1 · ปรนัย',
        multi: 'ตอนที่ 1 · ปรนัย',
        essay: 'ตอนที่ 2 · อัตนัย (ครูตรวจ)',
        fill: 'ตอนที่ 3 · เติมคำ',
        matching: 'ตอนที่ 4 · จับคู่'
      }[curQ.q_type] || 'ข้อสอบ';

      const renderQuestionBody = (q) => {
        const qImg = imgUrlFix(q.question_img);
        const given = simAnswers[q.q_no];
        let interactiveHtml = '';
        if (q.q_type === 'essay') {
          interactiveHtml = `
            <div style="display:grid;gap:6px">
              <textarea id="exaSimEssay" rows="5" placeholder="นักเรียนจะพิมพ์คำตอบอธิบายในช่องนี้…" style="width:100%;padding:12px;border-radius:14px;border:1.5px solid #dfd6f8;font:500 14.5px/1.6 'IBM Plex Sans Thai','Anuphan',sans-serif">${esc(given || '')}</textarea>
              <small style="color:#b45309;font-weight:700">✍️ ข้ออัตนัย (${q.points || 1} คะแนน) — เมื่อส่งข้อสอบจะขึ้น “รอตรวจ” ให้ครูให้คะแนนในแท็บ 📋 ตรวจผลสอบ</small>
            </div>`;
        } else if (q.q_type === 'fill') {
          interactiveHtml = `
            <div style="display:grid;gap:8px">
              <input id="exaSimFill" type="text" value="${esc(given || '')}" placeholder="พิมพ์คำตอบสั้นๆ ของนักเรียนที่นี่…" style="width:100%;padding:12px 14px;border-radius:14px;border:1.5px solid #dfd6f8;font:600 15px 'IBM Plex Sans Thai','Anuphan',sans-serif" />
              ${simShowKey ? `<div style="padding:9px 12px;border-radius:12px;background:#ecfdf5;border:1px solid #a7f3d0;color:#047857;font-size:13px;font-weight:700">✓ เฉลยที่ระบบตรวจถูกอัตโนมัติ: ${esc(String(q.answer || '').split('|').join(' / '))}</div>` : ''}
            </div>`;
        } else if (q.q_type === 'matching') {
          const pairs = q.pairs || [];
          const rights = [...pairs.map((p) => p.right)].reverse();
          const curMap = given && typeof given === 'object' ? given : {};
          interactiveHtml = `
            <div style="display:grid;gap:8px">
              ${pairs.map((p, pi) => `
                <div style="display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1.1fr);gap:8px;align-items:center;padding:10px 12px;border-radius:13px;background:#faf8ff;border:1px solid #e7e0fa">
                  <strong style="font-size:14px;color:#241c44">${pi + 1}. ${esc(p.left)}</strong>
                  <span style="color:#7c5ae8;font-weight:800">↔</span>
                  <select data-sim-match="${esc(p.left)}" style="padding:8px 10px;border-radius:10px;border:1px solid #d7cdf6;background:#fff;font-family:inherit;font-size:13.5px">
                    <option value="">— เลือกคำคู่ —</option>
                    ${rights.map((rv) => `<option value="${esc(rv)}" ${curMap[p.left] === rv ? 'selected' : ''}>${esc(rv)}</option>`).join('')}
                  </select>
                </div>`).join('')}
              ${simShowKey ? `<div style="padding:9px 12px;border-radius:12px;background:#ecfdf5;border:1px solid #a7f3d0;color:#047857;font-size:12.5px;font-weight:700">✓ เฉลยคู่ที่ถูกต้อง: ${pairs.map((p) => `${esc(p.left)} = ${esc(p.right)}`).join(' · ')}</div>` : ''}
            </div>`;
        } else {
          interactiveHtml = `
            <div class="exa30-sim-choices">
              ${(q.choices || []).map((ch, ci) => {
                const lbl = ch.label || KEY_TH[ci] || ch.key;
                const isPick = given === ch.key;
                const isKey = simShowKey && q.answer === ch.key;
                const cImg = imgUrlFix(ch.img);
                return `
                  <button type="button" class="exa30-sim-opt ${isPick ? 'is-pick' : ''} ${isKey ? 'is-key' : ''}" data-sim-opt="${esc(ch.key)}">
                    <span class="exa30-sim-opt-k">${esc(lbl)}</span>
                    <span class="exa30-sim-opt-t">
                      ${fmtSimArr(ch.text)}
                      ${isKey ? `<span class="exa30-pill is-ok" style="margin-left:6px">✓ เฉลย</span>` : ''}
                      ${cImg ? `<img src="${esc(cImg)}" referrerpolicy="no-referrer" onerror="if(!this.dataset.fb){this.dataset.fb='1';var m=this.src.match(/\\/d\\/([a-zA-Z0-9_-]+)/);if(m){this.src='https://drive.google.com/thumbnail?id='+m[1]+'&sz=w1200';return;}}this.outerHTML='<div style=\\'margin-top:6px;padding:7px 10px;border-radius:10px;background:#fffbeb;border:1px solid #fde68a;color:#92400e;font-size:12px\\'>⚠️ โหลดรูปตัวเลือกไม่ได้ — ตั้งค่าแชร์ไฟล์ใน Google Drive เป็น “ทุกคนที่มีลิงก์”</div>'" alt="รูปตัวเลือก ${esc(lbl)}" style="display:block;max-width:100%;max-height:180px;margin-top:8px;border-radius:10px;border:1px solid #e7e0fa" />` : ''}
                    </span>
                  </button>`;
              }).join('')}
            </div>`;
        }

        const parsedSim = parseSimQuestion(q.question);
        return `
          <div class="exa30-sim-qcard">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
              <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
                <span class="exa30-pill">ข้อที่ ${q.q_no} / ${qs.length}</span>
                ${parsedSim.sourceTag ? `<span class="exa30-pill" style="background:#eef2ff;color:#4338ca">${esc(parsedSim.sourceTag)}</span>` : ''}
                <span class="exa30-pill" style="background:#f4f0ff;color:#5535be">${esc(partLabel)}</span>
                ${parsedSim.hasTable ? `<span class="exa30-pill is-ok">📊 ตารางอัตโนมัติ</span>` : ''}
                ${q.topic ? `<span class="exa30-pill" style="background:#f8fafc;color:#475569">📖 ${esc(q.topic)}</span>` : ''}
              </div>
              <span class="exa30-pill is-ok">${q.points || 1} คะแนน</span>
            </div>
            <div class="exa30-sim-qtext">${parsedSim.html}</div>
            ${qImg ? `<img class="exa30-sim-qimg" src="${esc(qImg)}" referrerpolicy="no-referrer" onerror="if(!this.dataset.fb){this.dataset.fb='1';var m=this.src.match(/\\/d\\/([a-zA-Z0-9_-]+)/);if(m){this.src='https://drive.google.com/thumbnail?id='+m[1]+'&sz=w1600';return;}}this.outerHTML='<div style=\\'padding:11px 14px;border-radius:13px;background:#fffbeb;border:1px solid #fde68a;color:#92400e;font-size:12.5px;font-weight:700\\'>⚠️ โหลดภาพประกอบไม่ได้ — หากเป็นลิงก์ Google Drive กรุณาเปิดแชร์ไฟล์/โฟลเดอร์เป็น “ทุกคนที่มีลิงก์ (ผู้มีสิทธิ์อ่าน)” ก่อนนะครับ</div>'" alt="รูปประกอบข้อ ${q.q_no}" />` : ''}
            ${interactiveHtml}
            ${simShowKey && q.explanation ? `<div style="padding:11px 13px;border-radius:13px;background:#faf8ff;border:1px solid #e4dcf9;font-size:13px;color:#3d3168"><b>💡 คำอธิบายเฉลย:</b> ${fmtSimArr(q.explanation)}</div>` : ''}
            <div style="display:flex;justify-content:space-between;gap:8px;padding-top:8px;border-top:1px solid #f2eefc">
              <button type="button" class="exa30-btn" id="exaSimPrev" ${simIdx === 0 ? 'disabled style="opacity:.45"' : ''}>← ข้อก่อนหน้า</button>
              <button type="button" class="exa30-btn is-primary" id="exaSimNext" ${simIdx >= qs.length - 1 ? 'disabled style="opacity:.45"' : ''}>ข้อถัดไป →</button>
            </div>
          </div>`;
      };

      const rulesHtml = `
        <div class="exa30-sim-qcard" style="gap:14px">
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <span class="exa30-pill">${esc(subj)}</span>
            ${eType ? `<span class="exa30-pill">${esc(eType)} ${esc(eYear)}</span>` : ''}
            <span class="exa30-pill is-ok">${accessMode === 'member_only' ? '🔒 เฉพาะสมาชิก BioAre' : accessMode === 'public_full' ? '🌍 เปิดฟรีทุกข้อ' : `🎁 สมาชิกฟรีทุกข้อ · คนนอกลองฟรี ${prevLim} ข้อ`}</span>
          </div>
          <h3 style="margin:0;font-size:21px;color:#1f173c">${esc(title)}</h3>
          <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">
            <div style="padding:11px;border-radius:14px;background:#faf8ff;border:1px solid #ebe4fa;text-align:center"><b style="font-size:18px;color:#5131b8">${qs.length} ข้อ</b><small style="display:block;font-size:12px;color:#6f6592">รวม ${totalPts} คะแนน</small></div>
            <div style="padding:11px;border-radius:14px;background:#faf8ff;border:1px solid #ebe4fa;text-align:center"><b style="font-size:18px;color:#5131b8">${durMin} นาที</b><small style="display:block;font-size:12px;color:#6f6592">จับเวลาสอบจริง</small></div>
            <div style="padding:11px;border-radius:14px;background:#faf8ff;border:1px solid #ebe4fa;text-align:center"><b style="font-size:18px;color:#059669">4 ตอน</b><small style="display:block;font-size:12px;color:#6f6592">เรียงประเภทอัตโนมัติ</small></div>
          </div>
          <div style="padding:13px 15px;border-radius:15px;background:#faf8ff;border:1px solid #e7e0fa;font-size:13.5px;color:#3d3168;line-height:1.7">
            <strong>📋 กติกาและคำชี้แจงก่อนเข้าห้องสอบ</strong>
            <div>1. ระบบจะเริ่มนับเวลาถอยหลังทันทีเมื่อนักเรียนกดเริ่มสอบ และส่งคำตอบอัตโนมัติเมื่อครบเวลา</div>
            <div>2. สามารถย้อนกลับแก้ไขคำตอบ หรือปักหมุดทบทวนข้อที่ยังไม่มั่นใจได้ตลอดเวลา</div>
            <div>3. ส่งข้อสอบแล้วรับผลคะแนนและเฉลยละเอียดทันที (ข้ออัตนัยจะส่งเข้าคิวให้ครูตรวจ)</div>
          </div>
          <button type="button" class="exa30-btn is-primary" id="exaSimEnterRoom" style="padding:12px;font-size:14.5px">🚀 ลองเข้าดูหน้ากระดาษข้อสอบ →</button>
        </div>`;

      const groups = [
        { k: 'mcq', lbl: 'ตอนที่ 1 · ปรนัย', items: qs.filter((q) => q.q_type === 'mcq' || q.q_type === 'multi') },
        { k: 'essay', lbl: 'ตอนที่ 2 · อัตนัย', items: qs.filter((q) => q.q_type === 'essay') },
        { k: 'fill', lbl: 'ตอนที่ 3 · เติมคำ', items: qs.filter((q) => q.q_type === 'fill') },
        { k: 'matching', lbl: 'ตอนที่ 4 · จับคู่', items: qs.filter((q) => q.q_type === 'matching') }
      ].filter((g) => g.items.length);

      step2Wrap.innerHTML = `
        <div class="exa30-card">
          <div class="exa30-sim-bar">
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
              <strong style="font-size:14.5px;color:#2c1d6c">👁️ พรีวิวเสมือนหน้าตาที่นักเรียนเห็น</strong>
              <div class="exa30-sim-seg">
                <button type="button" data-sv="rules" class="${simView === 'rules' ? 'is-on' : ''}">📋 หน้ากติกา</button>
                <button type="button" data-sv="exam" class="${simView === 'exam' ? 'is-on' : ''}">📝 หน้าห้องสอบ (${qs.length} ข้อ)</button>
              </div>
              <div class="exa30-sim-seg">
                <button type="button" data-sd="desktop" class="${simDevice === 'desktop' ? 'is-on' : ''}">🖥️ คอมพิวเตอร์</button>
                <button type="button" data-sd="mobile" class="${simDevice === 'mobile' ? 'is-on' : ''}">📱 มือถือ</button>
              </div>
            </div>
            <label style="display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:700;color:#047857;cursor:pointer">
              <input type="checkbox" id="exaSimKeyToggle" ${simShowKey ? 'checked' : ''} style="accent-color:#059669" />
              แสดงเฉลยสำหรับครูตรวจทาน
            </label>
          </div>

          <div class="exa30-sim-stage">
            <div class="exa30-sim-frame ${simDevice === 'mobile' ? 'is-mobile' : ''}">
              <div class="exa30-sim-hdr">
                <div>
                  <h4>${esc(title)}</h4>
                  <small>${esc([subj, eType, eYear].filter(Boolean).join(' · '))} · ${qs.length} ข้อ (${totalPts} คะแนน)</small>
                </div>
                <span class="exa30-sim-timer">⏱ ${String(durMin).padStart(2, '0')}:00</span>
              </div>
              ${
                simView === 'rules'
                  ? rulesHtml
                  : `<div class="exa30-sim-grid">
                      ${renderQuestionBody(curQ)}
                      <aside class="exa30-sim-pal">
                        <strong style="font-size:13.5px;color:#2c1d6c">สารบัญข้อสอบ (${qs.length} ข้อ)</strong>
                        ${groups.map((g) => `
                          <div style="display:grid;gap:5px">
                            <small style="font-size:11.5px;font-weight:750;color:#6c6192">${esc(g.lbl)} (${g.items.length})</small>
                            <div class="exa30-sim-nums">
                              ${g.items.map((item) => {
                                const idx = qs.indexOf(item);
                                const ansd = Boolean(simAnswers[item.q_no] && (typeof simAnswers[item.q_no] !== 'object' || Object.values(simAnswers[item.q_no]).some(Boolean)));
                                return `<button type="button" class="exa30-sim-num ${idx === simIdx ? 'is-cur' : ansd ? 'is-ans' : ''}" data-sim-jump="${idx}">${item.q_no}</button>`;
                              }).join('')}
                            </div>
                          </div>`).join('')}
                      </aside>
                    </div>`
              }
            </div>
          </div>

          <div class="exa30-toast" id="exa30Step2Msg"></div>

          <div style="display:flex;gap:10px;flex-wrap:wrap">
            <button type="button" class="exa30-btn" id="exa30BackStep1" style="padding:12px 18px">← ย้อนกลับแก้ไขข้อมูล / เปลี่ยนไฟล์</button>
            <button type="button" class="exa30-btn is-primary" id="exa30ConfirmPublish" style="flex:1;padding:12px;font-size:14.5px">💾 ยืนยันถูกต้อง · บันทึกและเผยแพร่ชุดข้อสอบ (${qs.length} ข้อ)</button>
          </div>
        </div>
      `;

      step2Wrap.querySelectorAll('[data-sv]').forEach((b) => { b.onclick = () => { simView = b.dataset.sv; renderStudentSimulator(); }; });
      step2Wrap.querySelectorAll('[data-sd]').forEach((b) => { b.onclick = () => { simDevice = b.dataset.sd; renderStudentSimulator(); }; });
      const kt = step2Wrap.querySelector('#exaSimKeyToggle');
      if (kt) kt.onchange = () => { simShowKey = kt.checked; renderStudentSimulator(); };
      step2Wrap.querySelector('#exaSimEnterRoom')?.addEventListener('click', () => { simView = 'exam'; renderStudentSimulator(); });
      step2Wrap.querySelector('#exaSimPrev')?.addEventListener('click', () => { if (simIdx > 0) { simIdx--; renderStudentSimulator(); } });
      step2Wrap.querySelector('#exaSimNext')?.addEventListener('click', () => { if (simIdx < qs.length - 1) { simIdx++; renderStudentSimulator(); } });
      step2Wrap.querySelectorAll('[data-sim-jump]').forEach((b) => { b.onclick = () => { simIdx = Number(b.dataset.simJump) || 0; renderStudentSimulator(); }; });
      step2Wrap.querySelectorAll('[data-sim-opt]').forEach((b) => { b.onclick = () => { simAnswers[curQ.q_no] = b.dataset.simOpt; renderStudentSimulator(); }; });
      step2Wrap.querySelector('#exaSimEssay')?.addEventListener('input', (ev) => { simAnswers[curQ.q_no] = ev.target.value; });
      step2Wrap.querySelector('#exaSimFill')?.addEventListener('input', (ev) => { simAnswers[curQ.q_no] = ev.target.value; });
      step2Wrap.querySelectorAll('[data-sim-match]').forEach((sel) => {
        sel.onchange = () => {
          if (!simAnswers[curQ.q_no] || typeof simAnswers[curQ.q_no] !== 'object') simAnswers[curQ.q_no] = {};
          simAnswers[curQ.q_no][sel.dataset.simMatch] = sel.value;
        };
      });
      step2Wrap.querySelector('#exa30BackStep1').onclick = () => setWizardStep(1);
      step2Wrap.querySelector('#exa30ConfirmPublish').onclick = () => submitExamForm(step2Wrap.querySelector('#exa30Step2Msg'));
    };

    hostEl.querySelector('#exa30NextPreviewBtn').onclick = async () => {
      const fd = new FormData(form);
      const title = String(fd.get('title') || '').trim();
      const sType = String(fd.get('source_type') || 'inline_json');
      if (!title) {
        msg.className = 'exa30-toast is-err';
        msg.textContent = 'กรุณาระบุชื่อชุดข้อสอบก่อนกดถัดไปครับ';
        form.elements.title?.focus();
        return;
      }
      if (sType === 'inline_json') {
        if (!importedQuestions || !importedQuestions.length) {
          msg.className = 'exa30-toast is-err';
          msg.textContent = 'กรุณาอัปโหลดไฟล์ Excel (.xlsx) หรือ .csv ตามเทมเพลตก่อนกดถัดไปครับ';
          return;
        }
      } else {
        const url = String(fd.get('source_url') || '').trim();
        if (!url) {
          msg.className = 'exa30-toast is-err';
          msg.textContent = 'กรุณาวางลิงก์ Google Sheet หรือ .gs ก่อนกดถัดไปครับ';
          return;
        }
        msg.className = 'exa30-toast';
        msg.textContent = 'กำลังโหลดข้อสอบจาก Google Sheet เพื่อเปิดหน้าพรีวิว…';
        try {
          const res = await examFetch('/api/exam/admin/preview-source', {
            method: 'POST',
            body: JSON.stringify({ source_type: sType, source_url: url })
          });
          importedQuestions = res.questions || res.sample || [];
          if (!importedQuestions.length) throw new Error('ไม่พบข้อสอบในลิงก์นี้');
        } catch (err) {
          msg.className = 'exa30-toast is-err';
          msg.textContent = err.message;
          return;
        }
      }
      msg.textContent = '';
      simIdx = 0;
      simView = 'exam';
      setWizardStep(2);
      renderStudentSimulator();
    };

    const renderImportPreview = (qs, warnings = []) => {
      const cnt = {
        mcq: qs.filter((q) => q.q_type === 'mcq' || q.q_type === 'multi').length,
        essay: qs.filter((q) => q.q_type === 'essay').length,
        fill: qs.filter((q) => q.q_type === 'fill').length,
        matching: qs.filter((q) => q.q_type === 'matching').length
      };
      const totalPts = qs.reduce((s, q) => s + (Number(q.points) || 1), 0);
      const ySum = summarizeDetectedYears(qs);
      const yMap = {};
      qs.forEach((q) => { if (q.q_year) yMap[q.q_year] = (yMap[q.q_year] || 0) + 1; });
      const yearPillsHtml = ySum.years.length
        ? `<div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;font-size:12px;color:#5332b8"><b>📅 ตรวจพบปีข้อสอบอัตโนมัติ:</b>${ySum.years.map((y) => `<span class="exa30-pill is-ok">ปี ${esc(y)} (${yMap[y]} ข้อ)</span>`).join('')}</div>`
        : '';
      prevBox.innerHTML = `
        <div class="exa30-card" style="background:#faf8ff">
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
            <strong>✓ พร้อมนำเข้า ${qs.length} ข้อ (รวม ${totalPts} คะแนน)</strong>
            ${cnt.mcq ? `<span class="exa30-pill">🔘 ปรนัย ${cnt.mcq}</span>` : ''}
            ${cnt.essay ? `<span class="exa30-pill is-warn">✍️ อัตนัย ${cnt.essay}</span>` : ''}
            ${cnt.fill ? `<span class="exa30-pill">✏️ เติมคำ ${cnt.fill}</span>` : ''}
            ${cnt.matching ? `<span class="exa30-pill is-ok">🔗 จับคู่ ${cnt.matching}</span>` : ''}
          </div>
          ${yearPillsHtml}
          ${warnings.length ? `<div class="exa30-toast is-err" style="font-size:12px">⚠️ ข้าม ${warnings.length} แถวที่ไม่สมบูรณ์:<br>${warnings.slice(0, 8).map(esc).join('<br>')}</div>` : ''}
          <div style="display:grid;gap:5px;max-height:220px;overflow-y:auto">
            ${qs.slice(0, 10).map((q) => {
              const pInfo = parseSimQuestion(q.question);
              return `<div style="font-size:12.5px;color:#3d3168;padding:6px 9px;background:#fff;border-radius:10px;border:1px solid #ebe4fa"><b>ข้อ ${q.q_no}.</b> <span class="exa30-pill">${esc(QTYPE_TH[q.q_type] || q.q_type)}</span> ${pInfo.hasTable ? '<span class="exa30-pill is-ok">📊 ตาราง</span> ' : ''}${esc(q.question.slice(0, 100))} <small style="color:#6d6392">(${q.points || 1} คะแนน${q.q_type === 'mcq' ? ' · เฉลย ' + esc(KEY_TH[KEY_EN.indexOf(q.answer)] || q.answer) : q.q_type === 'fill' ? ' · เฉลย ' + esc(q.answer) : q.q_type === 'matching' ? ' · ' + (q.pairs?.length || 0) + ' คู่' : ' · รอครูตรวจ'})</small></div>`;
            }).join('')}
          </div>
        </div>`;
    };
    if (fileBatches.length) rebuildMergedQuestions();

    const syncSrcUi = () => {
      const mode = form.elements.source_type?.value || 'inline_json';
      const up = hostEl.querySelector('#exaUploadBox');
      const uw = hostEl.querySelector('#exaUrlWrap');
      if (up) up.style.display = mode === 'inline_json' ? 'grid' : 'none';
      if (uw) uw.style.display = mode === 'inline_json' ? 'none' : 'grid';
    };
    form.elements.source_type?.addEventListener('change', syncSrcUi);
    syncSrcUi();

    const cleanFileNameToTitle = (rawName) =>
      String(rawName || '')
        .replace(/\s*\(ไม่พบข้อสอบ\)\s*$/i, '')
        .replace(/\.(xlsx|xls|csv)$/i, '')
        .replace(/_/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

    let lastUploadedFileName = '';
    let lastAutoTitle = '';
    const autoNameCb = hostEl.querySelector('#exaAutoNameCb');
    const useFileBtn = hostEl.querySelector('#exaUseFileNameBtn');
    const coverPreviewEl = hostEl.querySelector('#exaCoverPreview');
    const coverStatusEl = hostEl.querySelector('#exaCoverStatus');
    const coverClearBtn = hostEl.querySelector('#exaClearCoverBtn');
    const coverUrlInp = form.elements.cover_url;

    const refreshCoverPreview = () => {
      const raw = String(coverUrlInp?.value || '').trim();
      const fixed = imgUrlFix(raw);
      if (coverClearBtn) coverClearBtn.style.display = raw ? '' : 'none';
      if (!coverPreviewEl) return;
      if (fixed) {
        coverPreviewEl.innerHTML = `<img src="${esc(fixed)}" alt="ภาพปกชุดข้อสอบ" referrerpolicy="no-referrer" style="width:100%;height:100%;object-fit:cover;display:block" onerror="this.onerror=null;const m=this.src.match(/\\/d\\/([a-zA-Z0-9_-]+)/);if(m){this.src='https://drive.google.com/thumbnail?id='+m[1]+'&sz=w1200'}" />`;
      } else {
        coverPreviewEl.innerHTML = `<span style="font-size:12px;color:#7a709c;text-align:center;padding:6px">ใช้ภาพปกเริ่มต้น<br>ของ BioAre</span>`;
      }
    };
    coverUrlInp?.addEventListener('input', refreshCoverPreview);
    coverClearBtn?.addEventListener('click', () => {
      if (coverUrlInp) coverUrlInp.value = '';
      if (coverStatusEl) coverStatusEl.textContent = 'ล้างภาพปกแล้ว (จะใช้ภาพเริ่มต้นของ BioAre)';
      refreshCoverPreview();
    });

    const compressCoverImage = (file) =>
      new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('อ่านไฟล์รูปภาพไม่สำเร็จ'));
        reader.onload = () => {
          const img = new Image();
          img.onerror = () => reject(new Error('ไฟล์รูปภาพไม่ถูกต้อง'));
          img.onload = () => {
            const maxW = 1280;
            const scale = img.width > maxW ? maxW / img.width : 1;
            const w = Math.max(1, Math.round(img.width * scale));
            const h = Math.max(1, Math.round(img.height * scale));
            const cv = document.createElement('canvas');
            cv.width = w;
            cv.height = h;
            cv.getContext('2d').drawImage(img, 0, 0, w, h);
            cv.toBlob(
              (blob) => (blob ? resolve(blob) : reject(new Error('บีบอัดภาพไม่สำเร็จ'))),
              'image/webp',
              0.86
            );
          };
          img.src = reader.result;
        };
        reader.readAsDataURL(file);
      });

    hostEl.querySelector('#exaCoverFileInp')?.addEventListener('change', async (ev) => {
      const f = ev.target.files?.[0];
      ev.target.value = '';
      if (!f) return;
      if (coverStatusEl) coverStatusEl.textContent = 'กำลังปรับขนาดและอัปโหลดภาพปก…';
      try {
        const blob = await compressCoverImage(f);
        const path = `exam-covers/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.webp`;
        const up = await sb().storage.from('course-assets').upload(path, blob, { upsert: false, contentType: 'image/webp' });
        if (up.error) throw up.error;
        const pubUrl = sb().storage.from('course-assets').getPublicUrl(path).data?.publicUrl || '';
        if (!pubUrl) throw new Error('ไม่ได้รับลิงก์ภาพสาธารณะ');
        if (coverUrlInp) coverUrlInp.value = pubUrl;
        if (coverStatusEl) coverStatusEl.textContent = `✓ อัปโหลดภาพปกเรียบร้อยแล้ว (${Math.round(blob.size / 1024)} KB)`;
        refreshCoverPreview();
      } catch (err) {
        if (coverStatusEl) coverStatusEl.textContent = 'อัปโหลดไม่สำเร็จ: ' + (err.message || 'กรุณาวางลิงก์รูปภาพแทน');
      }
    });

    useFileBtn?.addEventListener('click', () => {
      if (!lastUploadedFileName || !form.elements.title) return;
      const suggested = cleanFileNameToTitle(lastUploadedFileName);
      form.elements.title.value = suggested;
      lastAutoTitle = suggested;
      form.elements.title.focus();
      form.elements.title.select();
    });

    const handleImportedFiles = async (fileList) => {
      const files = Array.from(fileList || []).filter(Boolean);
      if (!files.length) return;
      prevBox.innerHTML = `<div class="exa30-toast">กำลังอ่าน ${files.length} ไฟล์ข้อสอบ และจัดเรียงเลขข้ออัตโนมัติ…</div>`;
      try {
        for (const f of files) {
          let matrix = [];
          if (/\.csv$/i.test(f.name)) {
            matrix = parseCsvTextClient(await f.text());
          } else {
            const XLSX = await loadSheetJs();
            const buf = await f.arrayBuffer();
            const wb = XLSX.read(buf, { type: 'array' });
            const sheetName = wb.SheetNames.find((n) => /ข้อสอบ|questions/i.test(n)) || wb.SheetNames[0];
            matrix = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { header: 1, defval: '', raw: false });
          }
          const parsed = parseThaiExamMatrix(matrix);
          if (parsed.questions.length) {
            fileBatches.push({ name: f.name, questions: parsed.questions, warnings: parsed.warnings });
            lastUploadedFileName = f.name;
            if (useFileBtn) useFileBtn.style.display = '';
            const curTitle = String(form.elements.title?.value || '').trim();
            const shouldAutoFill = autoNameCb?.checked ? (!curTitle || curTitle === lastAutoTitle) : !curTitle;
            if (form.elements.title && shouldAutoFill) {
              const suggested = cleanFileNameToTitle(f.name);
              form.elements.title.value = suggested;
              lastAutoTitle = suggested;
            }
          } else {
            fileBatches.push({ name: f.name + ' (ไม่พบข้อสอบ)', questions: [], warnings: parsed.warnings });
          }
        }
        rebuildMergedQuestions();
      } catch (err) {
        prevBox.innerHTML = `<div class="exa30-toast is-err">${esc(err.message)}</div>`;
      }
    };
    hostEl.querySelector('#exaFileInp')?.addEventListener('change', (ev) => {
      handleImportedFiles(ev.target.files);
      ev.target.value = '';
    });
    const dropBox = hostEl.querySelector('#exaUploadBox');
    if (dropBox) {
      dropBox.ondragover = (e) => { e.preventDefault(); dropBox.style.borderColor = '#6b46dc'; dropBox.style.background = '#efe9ff'; };
      dropBox.ondragleave = () => { dropBox.style.borderColor = '#b9a4f5'; dropBox.style.background = 'linear-gradient(135deg,#faf8ff,#f3eeff)'; };
      dropBox.ondrop = (e) => {
        e.preventDefault();
        dropBox.style.borderColor = '#b9a4f5';
        dropBox.style.background = 'linear-gradient(135deg,#faf8ff,#f3eeff)';
        if (e.dataTransfer?.files?.length) handleImportedFiles(e.dataTransfer.files);
      };
    }

    hostEl.querySelector('#exa30BackList').onclick = () => { editingSet = null; render(); };
    hostEl.querySelector('#exaDlCsvTpl')?.addEventListener('click', downloadExcelTemplate);
    hostEl.querySelector('#exaDlCsvTpl2')?.addEventListener('click', downloadExcelTemplate);
    hostEl.querySelectorAll('[data-tpl]').forEach((btn) => {
      btn.onclick = () => {
        const t = templatesForTutor.find((x) => x.id === btn.dataset.tpl);
        if (!t) return;
        for (const k of ['title', 'subject', 'exam_type', 'exam_year', 'topic', 'grade_level', 'duration_minutes', 'access_mode', 'preview_limit']) {
          const el = form.elements[k];
          if (el) el.value = String(t[k] ?? '');
        }
        msg.className = 'exa30-toast';
        msg.textContent = `✓ ใช้เทมเพลต “${t.name}” เรียบร้อยแล้ว — อัปโหลดไฟล์ Excel (.xlsx) หรือวางลิงก์ Google Sheet ด้านล่างได้เลยครับ`;
      };
    });
    form.elements.tutor_id?.addEventListener('change', (ev) => {
      const picked = tutorsOpts.find((t) => t.id === ev.target.value);
      if (picked?.subject && form.elements.subject) form.elements.subject.value = picked.subject;
    });
    hostEl.querySelector('#exa30PreviewBtn').onclick = async () => {
      const fd = new FormData(form);
      const url = String(fd.get('source_url') || '').trim();
      if (!url) { prevBox.innerHTML = '<div class="exa30-toast is-err">กรุณาวางลิงก์ Google Sheet หรือ .gs ก่อนครับ</div>'; return; }
      prevBox.innerHTML = '<div class="exa30-toast">กำลังดึงข้อสอบจาก Google Sheet…</div>';
      try {
        const res = await examFetch('/api/exam/admin/preview-source', {
          method: 'POST',
          body: JSON.stringify({ source_type: fd.get('source_type'), source_url: url })
        });
        renderImportPreview(res.sample || []);
      } catch (err) {
        prevBox.innerHTML = `<div class="exa30-toast is-err">${esc(err.message)}</div>`;
      }
    };

    const submitExamForm = async (targetMsgEl) => {
      const m = targetMsgEl || msg;
      const fd = new FormData(form);
      const sType = String(fd.get('source_type') || 'inline_json');
      if (sType === 'inline_json' && (!importedQuestions || !importedQuestions.length)) {
        m.className = 'exa30-toast is-err';
        m.textContent = 'กรุณาอัปโหลดไฟล์ Excel (.xlsx) หรือ .csv ตามเทมเพลตก่อนบันทึกครับ';
        return;
      }
      m.className = 'exa30-toast';
      m.textContent = sType === 'inline_json' ? 'กำลังส่งข้อสอบลง Google Sheet และบันทึกข้อมูลชุดข้อสอบ…' : 'กำลังบันทึกชุดข้อสอบ…';
      try {
        const chosenTid = isManager ? String(fd.get('tutor_id') || curTutorId || '') : staffProfile.tutor_id;
        const chosenTutor = tutorsOpts.find((t) => t.id === chosenTid);
        const saved = await examFetch('/api/exam/admin/sets', {
          method: 'POST',
          body: JSON.stringify({
            id: r.id || '',
            tutor_id: chosenTid || undefined,
            tutor_name: chosenTutor?.name || r.tutor_name || staffProfile.tutor_name || undefined,
            tutor_image: chosenTutor?.image || r.tutor_image || staffProfile.tutor_image || undefined,
            cover_url: String(fd.get('cover_url') || '').trim(),
            title: fd.get('title'),
            subject: fd.get('subject'),
            exam_type: fd.get('exam_type'),
            exam_year: fd.get('exam_year'),
            topic: fd.get('topic'),
            grade_level: fd.get('grade_level'),
            duration_minutes: Number(fd.get('duration_minutes') || 60),
            access_mode: fd.get('access_mode'),
            preview_limit: Number(fd.get('preview_limit') || 5),
            source_type: sType,
            source_url: sType === 'inline_json' ? '' : fd.get('source_url'),
            inline_questions_json: sType === 'inline_json' ? JSON.stringify(importedQuestions) : (r.inline_questions_json || '[]'),
            status: fd.get('status'),
            allow_empty: !String(fd.get('source_url') || '').trim() && !!r.id
          })
        });
        editingSet = null;
        toast = saved?.stored_in === 'google_sheet'
          ? `✓ บันทึกข้อสอบ ${saved.question_count} ข้อลง Google Sheet แท็บ “${saved.tab_name || 'ข้อสอบ'}” เรียบร้อยแล้ว (ไม่กินพื้นที่ Cloudflare!)`
          : `✓ บันทึกและเผยแพร่ชุดข้อสอบ (${saved?.question_count || 0} ข้อ) เรียบร้อยแล้ว`;
        toastErr = false;
        await loadAll();
        render();
      } catch (err) {
        m.className = 'exa30-toast is-err';
        m.textContent = err.message;
      }
    };

    form.onsubmit = async (e) => {
      e.preventDefault();
      await submitExamForm(msg);
    };
  }

  async function renderChapterQuizForm() {
    const q = editingQuiz;
    const selectedSet = new Set((q.selected_items || []).map((x) => `${x.exam_id}:${x.q_no}`));
    if (!pickerExamId && sets.length) {
      pickerExamId = sets[0].id;
      try {
        const res = await examFetch(`/api/exam/admin/bank-questions?exam_id=${encodeURIComponent(pickerExamId)}`);
        pickerQuestions = res.questions || [];
      } catch { pickerQuestions = []; }
    }

    const courseObj = videoCourses.find((v) => v.id === q.course_id);
    const chapters = [...new Set((courseObj?.clips || []).map((c) => c.chapter).filter(Boolean))];

    hostEl.innerHTML = `
      <div class="exa30-wrap">
        <div class="exa30-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <h3 style="margin:0;font-size:17px;color:#271e49">🎯 จัดข้อสอบท้ายบทวิดีโอคอร์ส (เลือกผสมข้ามชุด/ปี/เรื่องได้)</h3>
            <button type="button" class="exa30-btn" id="exa30BackCq">← กลับรายการสอบท้ายบท</button>
          </div>

          <div class="exa30-grid2">
            <label class="exa30-f">วิดีโอคอร์ส *
              <select id="exaCqCourse">
                <option value="">— เลือกวิดีโอคอร์ส —</option>
                ${videoCourses.map((v) => `<option value="${esc(v.id)}" ${q.course_id === v.id ? 'selected' : ''}>${esc(v.title)}</option>`).join('')}
              </select>
            </label>
            <label class="exa30-f">ชื่อบทที่ผูกข้อสอบ *
              <input id="exaCqChapter" list="exaCqChapList" value="${esc(q.chapter || '')}" placeholder="เช่น บทที่ 1" />
              <datalist id="exaCqChapList">${chapters.map((c) => `<option value="${esc(c)}"></option>`).join('')}</datalist>
            </label>
          </div>

          <div class="exa30-grid3">
            <label class="exa30-f">ชื่อแบบทดสอบท้ายบท
              <input id="exaCqTitle" value="${esc(q.title || '')}" placeholder="เช่น แบบทดสอบท้ายบทที่ 1" />
            </label>
            <label class="exa30-f">เวลาสอบ (นาที)
              <input id="exaCqDur" type="number" min="1" max="180" value="${esc(q.duration_minutes || 15)}" />
            </label>
            <label class="exa30-f">เกณฑ์ผ่าน (%)
              <input id="exaCqPass" type="number" min="1" max="100" value="${esc(q.pass_percent || 60)}" />
            </label>
          </div>

          <div style="border-top:1px solid #efeafb;padding-top:12px;display:grid;gap:10px">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
              <strong style="font-size:14.5px;color:#271e49">📚 เลือกข้อสอบจากคลังกลาง (เลือกแล้ว <span style="color:#5c3ac7">${selectedSet.size} ข้อ</span>)</strong>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <select id="exaBankPick" style="height:36px;padding:0 10px;border-radius:10px;border:1px solid #dcd3f4">
                  ${sets.map((s) => `<option value="${esc(s.id)}" ${pickerExamId === s.id ? 'selected' : ''}>${esc(s.title)} (${esc(s.exam_year || s.exam_type)} · ${s.question_count} ข้อ)</option>`).join('')}
                </select>
                <button type="button" class="exa30-btn" id="exaPickAll">✓ เลือกทั้งชุดนี้</button>
              </div>
            </div>

            <div class="exa30-qpick-list">
              ${
                pickerQuestions.length
                  ? pickerQuestions
                      .map((item) => {
                        const k = `${pickerExamId}:${item.q_no}`;
                        const on = selectedSet.has(k);
                        return `<label class="exa30-qpick-row ${on ? 'is-on' : ''}"><input type="checkbox" data-qpick="${esc(k)}" ${on ? 'checked' : ''} style="margin-top:3px;accent-color:#6946dc"><div><b>ข้อ ${item.q_no}</b> ${item.topic ? `<span class="exa30-pill">${esc(item.topic)}</span>` : ''}<div style="color:#3e3366;margin-top:2px">${esc(item.question)}</div></div></label>`;
                      })
                      .join('')
                  : '<div style="color:#706794;font-size:13px">ยังไม่มีข้อสอบในชุดนี้</div>'
              }
            </div>
          </div>

          <div class="exa30-toast" id="exaCqMsg"></div>
          <button type="button" class="exa30-btn is-primary" id="exaCqSave" style="padding:11px">💾 บันทึกข้อสอบท้ายบท (${selectedSet.size} ข้อ)</button>
        </div>
      </div>
    `;

    hostEl.querySelector('#exa30BackCq').onclick = () => { editingQuiz = null; render(); };
    hostEl.querySelector('#exaCqCourse').onchange = (e) => {
      q.course_id = e.target.value;
      q.course_title = videoCourses.find((v) => v.id === q.course_id)?.title || '';
      renderChapterQuizForm();
    };
    hostEl.querySelector('#exaCqChapter').oninput = (e) => { q.chapter = e.target.value; };
    hostEl.querySelector('#exaCqTitle').oninput = (e) => { q.title = e.target.value; };
    hostEl.querySelector('#exaCqDur').oninput = (e) => { q.duration_minutes = Number(e.target.value || 15); };
    hostEl.querySelector('#exaCqPass').oninput = (e) => { q.pass_percent = Number(e.target.value || 60); };
    hostEl.querySelector('#exaBankPick').onchange = async (e) => {
      pickerExamId = e.target.value;
      try {
        const res = await examFetch(`/api/exam/admin/bank-questions?exam_id=${encodeURIComponent(pickerExamId)}`);
        pickerQuestions = res.questions || [];
      } catch { pickerQuestions = []; }
      renderChapterQuizForm();
    };
    hostEl.querySelector('#exaPickAll').onclick = () => {
      pickerQuestions.forEach((item) => {
        if (!q.selected_items.some((x) => x.exam_id === pickerExamId && Number(x.q_no) === Number(item.q_no))) {
          q.selected_items.push({ exam_id: pickerExamId, q_no: item.q_no });
        }
      });
      renderChapterQuizForm();
    };
    hostEl.querySelectorAll('[data-qpick]').forEach((cb) => {
      cb.onchange = () => {
        const [eid, qno] = cb.dataset.qpick.split(':');
        if (cb.checked) {
          if (!q.selected_items.some((x) => x.exam_id === eid && Number(x.q_no) === Number(qno))) {
            q.selected_items.push({ exam_id: eid, q_no: Number(qno) });
          }
        } else {
          q.selected_items = q.selected_items.filter((x) => !(x.exam_id === eid && Number(x.q_no) === Number(qno)));
        }
        renderChapterQuizForm();
      };
    });
    hostEl.querySelector('#exaCqSave').onclick = async () => {
      const m = hostEl.querySelector('#exaCqMsg');
      m.className = 'exa30-toast';
      m.textContent = 'กำลังบันทึกข้อสอบท้ายบท…';
      try {
        await examFetch('/api/exam/admin/chapter-quizzes', {
          method: 'POST',
          body: JSON.stringify(q)
        });
        editingQuiz = null;
        toast = '✓ ผูกข้อสอบท้ายบทเข้ากับวิดีโอคอร์สเรียบร้อยแล้ว';
        toastErr = false;
        await loadAll();
        render();
      } catch (err) {
        m.className = 'exa30-toast is-err';
        m.textContent = err.message;
      }
    };
  }

  function renderBackupPane() {
    const sbPct = Number(sbHealth?.percent || 0);
    const sbMb = Number(sbHealth?.used_mb || 0);
    const d1Bytes = Number(backupData?.d1?.backup_bytes || 0);
    const d1Mb = (d1Bytes / (1024 * 1024)).toFixed(2);
    const snaps = backupData?.snapshots || [];
    const counts = sbHealth?.counts || {};

    return `
      <div class="exa30-grid2">
        <section class="exa30-card">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <strong>🟢 Supabase (ฐานข้อมูลหลัก)</strong>
            <span class="exa30-pill ${sbPct >= 85 ? 'is-err' : sbPct >= 70 ? 'is-warn' : 'is-ok'}">${sbMb} / 500 MB (${sbPct}%)</span>
          </div>
          <div class="exa30-meter"><div class="exa30-meter-fill ${sbPct >= 70 ? 'is-warn' : ''}" style="width:${Math.max(3, sbPct)}%"></div></div>
          <div style="font-size:12.5px;color:#5f5585;line-height:1.6">
            นักเรียน ${counts.students ?? '—'} · ติวเตอร์ ${counts.tutors ?? '—'} · คอร์สสด ${counts.courses ?? '—'} · วิดีโอ ${counts.videos ?? '—'} · ใบสมัคร ${counts.enrollments ?? '—'} · ย้อนหลัง ${counts.replays ?? '—'}
          </div>
        </section>

        <section class="exa30-card">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <strong>🟠 Cloudflare D1 (ข้อสอบ &amp; ตู้สำรองข้อมูล)</strong>
            <span class="exa30-pill is-ok">${d1Mb} / 5,000 MB (ฟรี 5 GB)</span>
          </div>
          <div class="exa30-meter"><div class="exa30-meter-fill" style="width:${Math.max(2, Math.min(100, (Number(d1Mb) / 5000) * 100))}%"></div></div>
          <div style="font-size:12.5px;color:#5f5585;line-height:1.6">
            ชุดข้อสอบ ${backupData?.d1?.exam_sets ?? 0} · รอบสอบทั้งหมด ${backupData?.d1?.exam_attempts ?? 0} · สอบท้ายบท ${backupData?.d1?.chapter_quizzes ?? 0} · สำรองอัตโนมัติทุกคืน 03:00 น.
          </div>
        </section>
      </div>

      <section class="exa30-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
          <div>
            <strong style="font-size:15.5px;color:#271e49">☁️ ประวัติการสำรองข้อมูล (Supabase → Cloudflare D1)</strong>
            <div style="font-size:12.5px;color:#685f8c">เก็บย้อนหลังอัตโนมัติ 30 วัน ป้องกันข้อมูลกวดวิชาสูญหาย</div>
          </div>
          <button type="button" class="exa30-btn is-primary" id="exaRunBackupBtn">☁️ สำรองข้อมูลทันที</button>
        </div>
        ${
          snaps.length
            ? `<table class="exa30-tbl"><thead><tr><th>วันที่</th><th>ช่องทาง</th><th>จำนวนข้อมูล</th><th>ขนาด</th><th>ดาวน์โหลด</th></tr></thead><tbody>${snaps
                .map(
                  (sn) => `<tr>
                    <td><b>${esc(sn.snapshot_date)}</b><br><small style="color:#776e99">${esc((sn.created_at || '').slice(11, 16))}</small></td>
                    <td><span class="exa30-pill">${sn.trigger_source === 'cron' ? '⏰ อัตโนมัติ' : '👆 กดเอง'}</span></td>
                    <td>${Number(sn.total_rows || 0).toLocaleString('th-TH')} แถว (${sn.tables_count} ตาราง)</td>
                    <td>${(Number(sn.payload_bytes || 0) / 1024).toFixed(1)} KB</td>
                    <td><button type="button" class="exa30-btn" data-dl-snap="${esc(sn.id)}">⬇ .json</button></td>
                  </tr>`
                )
                .join('')}</tbody></table>`
            : '<div style="text-align:center;color:#726996;padding:18px">ยังไม่มีประวัติ Snapshot — กด “☁️ สำรองข้อมูลทันที” เพื่อสร้างชุดสำรองแรกได้เลยครับ</div>'
        }
      </section>
    `;
  }

  function renderGradingView() {
    const g = gradingData;
    const qs = g.questions || [];
    const atts = g.attempts || [];
    hostEl.innerHTML = `
      <div class="exa30-wrap">
        <div class="exa30-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <div>
              <h3 style="margin:0;font-size:17px;color:#271e49">📋 ตรวจผลสอบ &amp; ให้คะแนนอัตนัย · ${esc(g.exam?.title || '')}</h3>
              <small style="color:#695f8d">ส่งข้อสอบแล้ว ${atts.length} รอบ · ดูคำตอบอัตนัย/เติมคำรายคนและปรับคะแนนรวมได้ทันที</small>
            </div>
            <button type="button" class="exa30-btn" id="exaBackFromGrade">← กลับรายการชุดข้อสอบ</button>
          </div>
          <div class="exa30-toast ${toastErr ? 'is-err' : ''}" id="exaGradeToast">${esc(toast)}</div>
          ${
            atts.length
              ? atts
                  .map((a) => {
                    let ansObj = {};
                    try { ansObj = JSON.parse(a.answers_json || '{}'); } catch {}
                    const openQs = qs.filter((q) => q.q_type === 'essay' || q.q_type === 'fill');
                    return `
                      <article class="exa30-card" style="background:#faf8ff">
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
                          <div>
                            <strong style="font-size:15px;color:#221842">👤 ${esc(a.student_name || 'ผู้สอบ')}</strong>
                            <small style="display:block;color:#695f8d">ส่งเมื่อ ${esc((a.submitted_at || '').slice(0, 16))} · คะแนนปัจจุบัน <b>${a.score} / ${a.max_score}</b> (${a.percent}%)</small>
                          </div>
                          <div style="display:flex;align-items:center;gap:6px">
                            <input type="number" step="0.5" min="0" max="${a.max_score}" value="${a.score}" data-score-inp="${esc(a.id)}" style="width:86px;padding:7px 9px;border-radius:10px;border:1px solid #d7cdf6;font-weight:700" />
                            <span style="font-size:12.5px;color:#695f8d">/ ${a.max_score}</span>
                            <button type="button" class="exa30-btn is-primary" data-save-grade="${esc(a.id)}">💾 บันทึกคะแนน</button>
                          </div>
                        </div>
                        ${
                          openQs.length
                            ? `<div style="display:grid;gap:6px">${openQs
                                .map((q) => {
                                  const given = ansObj[String(q.q_no)] ?? ansObj[q.q_no] ?? '';
                                  return `<div style="padding:8px 10px;border-radius:10px;background:#fff;border:1px solid #ebe4fa;font-size:13px">
                                    <div><span class="exa30-pill ${q.q_type === 'essay' ? 'is-warn' : ''}">${esc(QTYPE_TH[q.q_type] || q.q_type)}</span> <b>ข้อ ${q.q_no}.</b> ${esc(q.question)} <small>(เต็ม ${q.points} คะแนน)</small></div>
                                    <div style="margin-top:4px;color:#1f1838"><b>คำตอบนักเรียน:</b> ${esc(String(given || '(ไม่ได้ตอบ)'))}</div>
                                    ${q.answer ? `<div style="margin-top:2px;font-size:12px;color:#047857">เฉลยในระบบ: ${esc(q.answer)}</div>` : ''}
                                  </div>`;
                                })
                                .join('')}</div>`
                            : ''
                        }
                      </article>`;
                  })
                  .join('')
              : '<div style="text-align:center;color:#706794;padding:24px">ยังไม่มีนักเรียนส่งคำตอบในชุดข้อสอบนี้ครับ</div>'
          }
        </div>
      </div>
    `;
    hostEl.querySelector('#exaBackFromGrade').onclick = () => { gradingData = null; toast = ''; render(); };
    hostEl.querySelectorAll('[data-save-grade]').forEach((btn) => {
      btn.onclick = async () => {
        const aid = btn.dataset.saveGrade;
        const inp = hostEl.querySelector(`[data-score-inp="${aid}"]`);
        const val = Number(inp?.value);
        btn.disabled = true;
        try {
          const res = await examFetch('/api/exam/admin/grade', { method: 'POST', body: JSON.stringify({ attempt_id: aid, score: val }) });
          const target = gradingData.attempts.find((x) => x.id === aid);
          if (target) { target.score = res.score; target.percent = res.percent; target.passed = res.passed ? 1 : 0; }
          toast = `✓ บันทึกคะแนนใหม่ (${res.score}/${res.max_score} · ${res.percent}%) เรียบร้อยแล้ว`;
          toastErr = false;
          renderGradingView();
        } catch (err) {
          toast = err.message; toastErr = true; renderGradingView();
        }
      };
    });
  }

  function render() {
    if (!hostEl) return;
    injectStyle();
    if (editingSet) return renderSetForm();
    if (editingQuiz) return renderChapterQuizForm();
    if (gradingData) return renderGradingView();

    const setsHtml = sets.length
      ? sets
          .map(
            (s) => `
          <div class="exa30-row">
            ${s.cover_url ? `<img src="${esc(s.cover_url)}" alt="" referrerpolicy="no-referrer" style="width:68px;height:46px;border-radius:10px;object-fit:cover;border:1px solid #e4dcf8;flex:none" onerror="this.remove()" />` : ''}
            <div style="min-width:220px;flex:1">
              <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
                <strong style="font-size:15px;color:#221842">${esc(s.title)}</strong>
                <span class="exa30-pill">${esc(s.subject)}</span>
                <span class="exa30-pill">${esc(s.exam_type)}${s.exam_year ? ' ' + esc(s.exam_year) : ''}</span>
                ${s.tutor_name ? `<span class="exa30-pill">👤 ${esc(s.tutor_name)}</span>` : ''}
                <span class="exa30-pill ${s.status === 'published' ? 'is-ok' : 'is-warn'}">${s.status === 'published' ? 'เปิดสอบ' : 'ร่าง'}</span>
              </div>
              <div style="font-size:12.5px;color:#665c8a;margin-top:4px">
                ${s.question_count} ข้อ · ⏱ ${s.duration_minutes} นาที · ${s.access_mode === 'member_only' ? 'เฉพาะสมาชิก' : s.access_mode === 'public_full' ? 'ฟรีทุกข้อ' : `คนนอกฟรี ${s.preview_limit} ข้อ`} · แหล่ง: ${s.source_type === 'gas_webapp' ? 'Apps Script (.gs)' : s.source_type === 'inline_json' ? 'ไฟล์ Excel/CSV' : 'Google Sheet'}
              </div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <a class="exa30-btn" href="../exam/index.html?exam=${encodeURIComponent(s.id)}" target="_blank" rel="noopener">▶ ทดลองสอบ ↗</a>
              <button type="button" class="exa30-btn" data-ex-grade="${esc(s.id)}">📋 ตรวจผลสอบ</button>
              <button type="button" class="exa30-btn" data-ex-edit="${esc(s.id)}">แก้ไข</button>
              <button type="button" class="exa30-btn is-danger" data-ex-del="${esc(s.id)}">🗑️ ลบ</button>
            </div>
          </div>`
          )
          .join('')
      : '<div style="text-align:center;color:#706794;padding:24px">ยังไม่มีชุดข้อสอบ — กด “＋ เพิ่มชุดข้อสอบ” เพื่อวางลิงก์ Google Sheet / .gs ได้เลยครับ</div>';

    const chapterHtml = chapterQuizzes.length
      ? chapterQuizzes
          .map(
            (q) => `
          <section class="exa30-card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
              <div>
                <span class="exa30-pill">🎬 ${esc(q.course_title || 'วิดีโอคอร์ส')}</span>
                <span class="exa30-pill is-ok">${esc(q.chapter)}</span>
                <strong style="display:block;font-size:16px;color:#221842;margin-top:5px">${esc(q.title)}</strong>
                <small style="color:#695f8d">${q.question_count} ข้อ · เวลา ${q.duration_minutes} นาที · เกณฑ์ผ่าน ${q.pass_percent}% · มีนักเรียนส่งแล้ว ${(q.scoreboard || []).length} คน</small>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <button type="button" class="exa30-btn" data-cq-edit="${esc(q.id)}">แก้ไขข้อสอบ</button>
                <button type="button" class="exa30-btn is-danger" data-cq-del="${esc(q.id)}">ลบ</button>
              </div>
            </div>
            ${
              (q.scoreboard || []).length
                ? `<table class="exa30-tbl"><thead><tr><th>นักเรียน</th><th>คะแนนสูงสุด</th><th>ทำแล้ว</th><th>สถานะ</th></tr></thead><tbody>${q.scoreboard
                    .map(
                      (st) => `<tr><td><b>${esc(st.student_name || 'สมาชิก')}</b></td><td><b>${st.best_score}/${st.max_score}</b> (${st.best_percent}%)</td><td>${st.attempts} รอบ</td><td><span class="exa30-pill ${st.passed ? 'is-ok' : 'is-warn'}">${st.passed ? '✓ ผ่านเกณฑ์' : 'รอทบทวน'}</span></td></tr>`
                    )
                    .join('')}</tbody></table>`
                : '<div style="font-size:12.5px;color:#7a709c">ยังไม่มีนักเรียนส่งคำตอบในบทนี้</div>'
            }
          </section>`
          )
          .join('')
      : '<div class="exa30-card" style="text-align:center;color:#706794">ยังไม่ได้ผูกข้อสอบท้ายบทกับวิดีโอคอร์ส — กด “＋ สร้างข้อสอบท้ายบท” เพื่อหยิบข้อสอบจากคลังกลางมาใส่บทเรียนได้เลยครับ</div>';

    hostEl.innerHTML = `
      <div class="exa30-wrap">
        <div class="exa30-hero">
          <div>
            <small>BIOARE × CLOUDFLARE FREE × GOOGLE SHEETS</small>
            <h2>📝 BioAre Exam Studio ${isManager ? '&amp; DB Vault' : '· คลังข้อสอบของฉัน'}</h2>
            <p>${
              isManager
                ? 'คลังข้อสอบทุกวิชา (เจ้าของระบบจัดการได้ทุกติวเตอร์) · สอบจับเวลา + ข้อสอบท้ายบท + สำรองฐานข้อมูล Supabase อัตโนมัติ'
                : `ผู้สอน: ${esc(staffProfile.tutor_name || 'ติวเตอร์ BioAre')} · วิชาหลัก ${esc(staffProfile.default_subject || 'ทั่วไป')} (จัดการและอัปโหลดข้อสอบเฉพาะวิชาของคุณได้ทันที)`
            }</p>
          </div>
          <div class="exa30-hero-acts">
            <a class="exa30-white-btn" href="../exam/index.html" target="_blank" rel="noopener">🚀 เปิดหน้าห้องสอบ ↗</a>
            <button type="button" class="exa30-white-btn" id="exaAddSetBtn">＋ เพิ่มชุดข้อสอบ</button>
          </div>
        </div>

        <div class="exa30-toast ${toastErr ? 'is-err' : ''}" role="status">${esc(toast)}</div>

        <div class="exa30-subtabs" role="tablist">
          <button type="button" class="exa30-subtab ${subTab === 'sets' ? 'is-active' : ''}" data-ex-sub="sets">📚 คลังชุดข้อสอบ (${sets.length})</button>
          <button type="button" class="exa30-subtab ${subTab === 'assignments' ? 'is-active' : ''}" data-ex-sub="assignments">📋 มอบหมายการบ้าน (${window.BioExamPassAdmin30?.getCounts?.().assignments || 0})</button>
          <button type="button" class="exa30-subtab ${subTab === 'chapter' ? 'is-active' : ''}" data-ex-sub="chapter">🎯 ข้อสอบท้ายบท &amp; คะแนน (${chapterQuizzes.length})</button>
          ${isManager ? `<button type="button" class="exa30-subtab ${subTab === 'pass' ? 'is-active' : ''}" data-ex-sub="pass">💎 แพ็กเกจ ฿49 &amp; โค้ดสิทธิ์${(window.BioExamPassAdmin30?.getCounts?.().pendingOrders || 0) > 0 ? ` (${window.BioExamPassAdmin30.getCounts().pendingOrders})` : ''}</button>` : ''}
          <button type="button" class="exa30-subtab ${subTab === 'insights' ? 'is-active' : ''}" data-ex-sub="insights">📊 ข้อสอบยาก &amp; คำถามนักเรียน</button>
          ${isManager ? `<button type="button" class="exa30-subtab ${subTab === 'backup' ? 'is-active' : ''}" data-ex-sub="backup">☁️ สุขภาพ DB &amp; สำรองข้อมูล</button>` : ''}
        </div>

        ${
          subTab === 'sets'
            ? `<div class="exa30-card">${setsHtml}</div>`
            : subTab === 'assignments' || subTab === 'pass'
            ? `<div id="exaPassAdminMount"></div>`
            : subTab === 'chapter'
            ? `<div style="display:flex;justify-content:flex-end"><button type="button" class="exa30-btn is-primary" id="exaAddCqBtn">＋ สร้างข้อสอบท้ายบทจากคลังกลาง</button></div>${chapterHtml}`
            : subTab === 'insights'
            ? renderInsightsPane()
            : renderBackupPane()
        }
      </div>
    `;

    if (subTab === 'assignments' && window.BioExamPassAdmin30) {
      const mnt = hostEl.querySelector('#exaPassAdminMount');
      if (mnt) {
        window.BioExamPassAdmin30.renderAssignmentsTab({
          host: mnt,
          sets,
          videoCourses,
          staffProfile,
          isManager,
          teachersList,
          examFetch,
          sb: sb(),
          rerender: render
        });
      }
    } else if (subTab === 'pass' && window.BioExamPassAdmin30) {
      const mnt = hostEl.querySelector('#exaPassAdminMount');
      if (mnt) {
        window.BioExamPassAdmin30.renderPassAdminTab({
          host: mnt,
          videoCourses,
          examFetch,
          rerender: render
        });
      }
    }

    hostEl.querySelectorAll('[data-ex-sub]').forEach((b) => {
      b.onclick = async () => {
        subTab = b.dataset.exSub;
        if (subTab === 'backup') {
          hostEl.innerHTML = '<div class="exa30-card">กำลังตรวจสอบพื้นที่ Supabase & Cloudflare D1…</div>';
          await loadBackupState();
        } else if (subTab === 'insights') {
          hostEl.innerHTML = '<div class="exa30-card">กำลังโหลดข้อมูลข้อสอบปราบเซียนและรายการแจ้งแก้ไข…</div>';
          await loadInsightsState();
        } else if (subTab === 'assignments' && window.BioExamPassAdmin30) {
          hostEl.innerHTML = '<div class="exa30-card">กำลังโหลดรายการมอบหมายการบ้านและรายชื่อนักเรียน…</div>';
          await Promise.all([
            window.BioExamPassAdmin30.loadRoster(sb()),
            window.BioExamPassAdmin30.loadAssignments(examFetch)
          ]);
        } else if (subTab === 'pass' && window.BioExamPassAdmin30) {
          hostEl.innerHTML = '<div class="exa30-card">กำลังโหลดการตั้งค่า Exam Pass ฿49 และรหัสสิทธิ์…</div>';
          await window.BioExamPassAdmin30.loadPassOverview(examFetch);
        }
        render();
      };
    });
    hostEl.querySelectorAll('[data-toggle-rep]').forEach((b) => {
      b.onclick = async () => {
        b.disabled = true;
        try {
          await examFetch('/api/exam/admin/reports', {
            method: 'PATCH',
            body: JSON.stringify({ id: b.dataset.toggleRep, status: b.dataset.repNext })
          });
          await loadInsightsState();
          render();
        } catch (err) { toast = err.message; toastErr = true; render(); }
      };
    });
    hostEl.querySelectorAll('[data-qa-reply]').forEach((b) => {
      b.onclick = async () => {
        const id = b.dataset.qaReply;
        const ta = hostEl.querySelector(`[data-qa-ans="${id}"]`);
        const ans = String(ta?.value || '').trim();
        if (!ans) { ta?.focus(); return; }
        b.disabled = true;
        try {
          await examFetch('/api/elearning/admin/qa', {
            method: 'PATCH',
            body: JSON.stringify({ id, answer: ans, answered_by: staffProfile?.tutor_name || 'ทีมติวเตอร์ BioAre' })
          });
          toast = '✓ ส่งคำตอบเข้าห้องเรียน E-Learning เรียบร้อยแล้ว';
          toastErr = false;
          await loadInsightsState();
          render();
        } catch (err) { toast = err.message; toastErr = true; render(); }
      };
    });
    hostEl.querySelector('#exaAddSetBtn').onclick = () => { editingSet = {}; toast = ''; render(); };
    hostEl.querySelector('#exaAddCqBtn')?.addEventListener('click', () => {
      editingQuiz = { course_id: videoCourses[0]?.id || '', course_title: videoCourses[0]?.title || '', chapter: '', title: '', duration_minutes: 15, pass_percent: 60, selected_items: [] };
      renderChapterQuizForm();
    });
    hostEl.querySelectorAll('[data-ex-grade]').forEach((b) => {
      b.onclick = async () => {
        b.disabled = true;
        try {
          gradingData = await examFetch(`/api/exam/admin/attempts?exam_id=${encodeURIComponent(b.dataset.exGrade)}`);
          toast = '';
          renderGradingView();
        } catch (err) { toast = err.message; toastErr = true; render(); }
      };
    });
    hostEl.querySelectorAll('[data-ex-edit]').forEach((b) => {
      b.onclick = () => { editingSet = sets.find((x) => x.id === b.dataset.exEdit) || {}; toast = ''; render(); };
    });
    hostEl.querySelectorAll('[data-ex-del]').forEach((b) => {
      b.onclick = async () => {
        if (!confirm('ยืนยันลบชุดข้อสอบนี้ออกจากสารบัญ? (ไฟล์ Google Sheet ต้นฉบับจะไม่ถูกลบ)')) return;
        try {
          await examFetch(`/api/exam/admin/sets?id=${encodeURIComponent(b.dataset.exDel)}`, { method: 'DELETE' });
          toast = 'ลบชุดข้อสอบเรียบร้อยแล้ว';
          toastErr = false;
          await loadAll();
          render();
        } catch (err) { toast = err.message; toastErr = true; render(); }
      };
    });
    hostEl.querySelectorAll('[data-cq-edit]').forEach((b) => {
      b.onclick = () => {
        const found = chapterQuizzes.find((x) => x.id === b.dataset.cqEdit);
        if (!found) return;
        editingQuiz = { ...found, selected_items: [...(found.selected_items || [])] };
        renderChapterQuizForm();
      };
    });
    hostEl.querySelectorAll('[data-cq-del]').forEach((b) => {
      b.onclick = async () => {
        if (!confirm('ยืนยันลบข้อสอบท้ายบทนี้?')) return;
        await examFetch(`/api/exam/admin/chapter-quizzes?id=${encodeURIComponent(b.dataset.cqDel)}`, { method: 'DELETE' });
        toast = 'ลบข้อสอบท้ายบทเรียบร้อยแล้ว';
        await loadAll();
        render();
      };
    });
    hostEl.querySelector('#exaRunBackupBtn')?.addEventListener('click', async (e) => {
      e.target.disabled = true;
      e.target.textContent = 'กำลังสำรองข้อมูล…';
      try {
        const res = await examFetch('/api/exam/admin/backup/run', { method: 'POST', body: '{}' });
        toast = `✓ สำรองข้อมูลสำเร็จ ${res.snapshot?.total_rows || 0} แถว ลง Cloudflare D1 แล้ว`;
        toastErr = false;
        await loadBackupState();
        render();
      } catch (err) { toast = err.message; toastErr = true; render(); }
    });
    hostEl.querySelectorAll('[data-dl-snap]').forEach((b) => {
      b.onclick = async () => {
        try {
          const { data } = await sb().auth.getSession();
          const token = data?.session?.access_token || '';
          const res = await fetch(`${apiBase()}/api/exam/admin/backup/download?id=${encodeURIComponent(b.dataset.dlSnap)}`, {
            headers: token ? { Authorization: 'Bearer ' + token } : {}
          });
          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `bioare-backup-${b.dataset.dlSnap.slice(0, 8)}.json`;
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        } catch (err) { alert('ดาวน์โหลดไฟล์สำรองไม่สำเร็จ: ' + err.message); }
      };
    });
  }

  async function mount(el, opts = {}) {
    hostEl = el;
    editingSet = null;
    editingQuiz = null;
    if (opts.subTab) subTab = opts.subTab;
    if (!hostEl) return;
    injectStyle();
    hostEl.innerHTML = '<div class="exa30-card">กำลังโหลดระบบข้อสอบ BioAre Exam Studio…</div>';
    try {
      await loadAll();
      render();
    } catch (err) {
      hostEl.innerHTML = `<div class="exa30-card"><div class="exa30-toast is-err">เชื่อมต่อระบบข้อสอบไม่สำเร็จ: ${esc(err.message)}</div></div>`;
    }
  }

  window.BioExamAdmin30 = { mount };
})();
