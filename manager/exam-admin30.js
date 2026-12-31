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
  let backupData = null;
  let sbHealth = null;
  let editingSet = null;
  let editingQuiz = null; // { id?, course_id, course_title, chapter, title, duration_minutes, pass_percent, selected_items: [] }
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
  }

  async function loadBackupState() {
    const [cfRes, sbRes] = await Promise.all([
      examFetch('/api/exam/admin/backup/status').catch((e) => ({ error: e.message })),
      sb().rpc('bioare_db_health30').then((r) => r.data).catch(() => null)
    ]);
    backupData = cfRes;
    sbHealth = sbRes;
  }

  const EXAM_TEMPLATES = [
    { id: 'alevel_bio', icon: '🧬', name: 'A-Level ชีววิทยา', sub: '90 นาที · คนนอกลองฟรี 5 ข้อ', title: 'A-Level ชีววิทยา ปี 2568', subject: 'ชีววิทยา', exam_type: 'A-Level', exam_year: '2568', topic: 'รวมทุกบทตามแนว สสวท.', grade_level: 'ม.ปลาย', duration_minutes: 90, access_mode: 'public_preview', preview_limit: 5 },
    { id: 'netsat', icon: '⚡', name: 'NETSAT วิทย์ / ฟิสิกส์', sub: '60 นาที · เปิดฟรีทุกข้อ', title: 'NETSAT วิทยาศาสตร์ ปี 2568', subject: 'ฟิสิกส์', exam_type: 'NETSAT', exam_year: '2568', topic: 'ความฉลาดรู้ด้านวิทยาศาสตร์', grade_level: 'ม.ปลาย', duration_minutes: 60, access_mode: 'public_full', preview_limit: 5 },
    { id: 'posn', icon: '🏅', name: 'สอวน. ชีววิทยา ค่าย 1', sub: '120 นาที · เฉพาะสมาชิก', title: 'ข้อสอบคัดเลือก สอวน. ชีววิทยา ปี 2568', subject: 'ชีววิทยา', exam_type: 'สอวน.', exam_year: '2568', topic: 'โอลิมปิกวิชาการ ค่าย 1', grade_level: 'ม.ปลาย', duration_minutes: 120, access_mode: 'member_only', preview_limit: 5 },
    { id: 'm4', icon: '🎓', name: 'สอบเข้า ม.4 วิทย์–คณิต', sub: '60 นาที · คนนอกลองฟรี 5 ข้อ', title: 'ตะลุยโจทย์สอบเข้า ม.4 วิทยาศาสตร์', subject: 'วิทยาศาสตร์', exam_type: 'เข้า ม.4', exam_year: '2568', topic: 'ชีวะ–ฟิสิกส์–เคมี ม.ต้น', grade_level: 'ม.ต้น', duration_minutes: 60, access_mode: 'public_preview', preview_limit: 5 },
    { id: 'chapter', icon: '📝', name: 'สอบเก็บคะแนนท้ายบท', sub: '15 นาที · เฉพาะสมาชิก', title: 'แบบทดสอบเก็บคะแนนประจำบทที่ ', subject: 'ชีววิทยา', exam_type: 'กลางภาค / ปลายภาค', exam_year: '2568', topic: '', grade_level: 'ม.ปลาย', duration_minutes: 15, access_mode: 'member_only', preview_limit: 3 }
  ];

  function downloadCsvTemplate() {
    const csv = '\uFEFF' + [
      'q_no,topic,difficulty,q_type,question,question_img,a,b,c,d,e,a_img,b_img,c_img,d_img,e_img,answer,points,explanation,explanation_img,free_preview',
      '1,โครงสร้างเซลล์,easy,mcq,"ออร์แกเนลล์ใดมีเยื่อหุ้ม 2 ชั้นและมี DNA ของตัวเอง?",,ไรโบโซม,ไลโซโซม,ไมโทคอนเดรีย,กอลจิบอดี,SER,,,,,,C,1,"ไมโทคอนเดรียและคลอโรพลาสต์มีเยื่อหุ้ม 2 ชั้นและ DNA วงแหวน",,true',
      '2,การลำเลียงสาร,medium,mcq,"Na+/K+ Pump ใช้การลำเลียงแบบใด?",,การแพร่,ออสโมซิส,ฟาซิลิเทต,แอกทีฟทรานสปอร์ต,เอกโซไซโทซิส,,,,,,D,1,"ลำเลียงต้านความเข้มข้นโดยใช้พลังงาน ATP",,true'
    ].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'BioAre-Exam-Template.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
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
        <form class="exa30-card" id="exa30SetForm">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <div>
              <h3 style="margin:0;font-size:17px;color:#271e49">${r.id ? '✏️ แก้ไขชุดข้อสอบ' : '＋ เพิ่มชุดข้อสอบจาก Google Sheet / .gs'}</h3>
              <small style="color:#695f8d">ผู้ออกข้อสอบ: <b>${esc(r.tutor_name || staffProfile.tutor_name || 'ติวเตอร์ BioAre')}</b> · วิชาหลัก <b>${esc(r.subject || mySubj)}</b></small>
            </div>
            <button type="button" class="exa30-btn" id="exa30BackList">← กลับรายการชุดข้อสอบ</button>
          </div>

          <div style="padding:13px 14px;border-radius:16px;background:#f8f5ff;border:1px solid #e4dbf9;display:grid;gap:9px">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
              <strong style="font-size:13.5px;color:#352278">⚡ เลือกเทมเพลตตั้งค่าด่วน (ปรับตามวิชา ${esc(mySubj)} อัตโนมัติ)</strong>
              <button type="button" class="exa30-btn" id="exaDlCsvTpl" style="padding:6px 11px;font-size:12px">⬇ โหลดไฟล์เทมเพลต Google Sheet (.csv)</button>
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

          <label class="exa30-f">ชื่อชุดข้อสอบ *
            <input name="title" required maxlength="180" value="${esc(r.title || '')}" placeholder="เช่น A-Level ${esc(mySubj)} ปี 2568 (ชุดเต็ม 40 ข้อ)" />
          </label>

          <div class="exa30-grid3">
            <label class="exa30-f">วิชา
              <input name="subject" list="exaSubjList" value="${esc(r.subject || mySubj)}" placeholder="ชีววิทยา / ฟิสิกส์ / เคมี" />
              <datalist id="exaSubjList">${subjectList.map((s) => `<option value="${esc(s)}"></option>`).join('')}</datalist>
            </label>
            <label class="exa30-f">ประเภทข้อสอบ
              <input name="exam_type" list="exaTypeList" value="${esc(r.exam_type || 'A-Level')}" placeholder="A-Level / NETSAT / สอวน." />
              <datalist id="exaTypeList"><option value="A-Level"></option><option value="NETSAT"></option><option value="สอวน."></option><option value="เข้า ม.4"></option><option value="กลางภาค / ปลายภาค"></option></datalist>
            </label>
            <label class="exa30-f">ปีข้อสอบ (พ.ศ.)
              <input name="exam_year" value="${esc(r.exam_year || '2568')}" placeholder="เช่น 2568" />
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
              <select name="source_type">
                <option value="sheet_csv" ${(r.source_type || 'sheet_csv') === 'sheet_csv' ? 'selected' : ''}>📊 Google Sheet (วางลิงก์ Sheet โดยตรง)</option>
                <option value="gas_webapp" ${r.source_type === 'gas_webapp' ? 'selected' : ''}>⚡ Google Apps Script (.gs Web App URL · ซ่อนเฉลย 100%)</option>
              </select>
            </label>
            <label class="exa30-f">สถานะเผยแพร่
              <select name="status">
                <option value="published" ${(r.status || 'published') === 'published' ? 'selected' : ''}>✓ เผยแพร่ขึ้นหน้าเว็บแล้ว</option>
                <option value="draft" ${r.status === 'draft' ? 'selected' : ''}>ร่าง (ซ่อนชั่วคราว)</option>
              </select>
            </label>
          </div>

          <label class="exa30-f">ลิงก์ Google Sheet หรือ Web App URL (.gs) *
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <input name="source_url" type="url" style="flex:1;min-width:220px" value="${esc(r.source_url || '')}" placeholder="https://docs.google.com/spreadsheets/d/... หรือ https://script.google.com/macros/s/.../exec" />
              <button type="button" class="exa30-btn" id="exa30PreviewBtn">🔍 ดึงพรีวิวข้อสอบ</button>
            </div>
          </label>

          <div id="exa30PreviewBox"></div>
          <div class="exa30-toast" id="exa30FormMsg"></div>

          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="submit" class="exa30-btn is-primary" style="flex:1;padding:11px">💾 บันทึกและเผยแพร่ชุดข้อสอบ</button>
          </div>
        </form>
      </div>
    `;

    const form = hostEl.querySelector('#exa30SetForm');
    const msg = hostEl.querySelector('#exa30FormMsg');
    const prevBox = hostEl.querySelector('#exa30PreviewBox');

    hostEl.querySelector('#exa30BackList').onclick = () => { editingSet = null; render(); };
    hostEl.querySelector('#exaDlCsvTpl')?.addEventListener('click', downloadCsvTemplate);
    hostEl.querySelectorAll('[data-tpl]').forEach((btn) => {
      btn.onclick = () => {
        const t = templatesForTutor.find((x) => x.id === btn.dataset.tpl);
        if (!t) return;
        for (const k of ['title', 'subject', 'exam_type', 'exam_year', 'topic', 'grade_level', 'duration_minutes', 'access_mode', 'preview_limit']) {
          const el = form.elements[k];
          if (el) el.value = String(t[k] ?? '');
        }
        msg.className = 'exa30-toast';
        msg.textContent = `✓ ใช้เทมเพลต “${t.name}” เรียบร้อยแล้ว — วางลิงก์ Google Sheet ด้านล่างแล้วกดบันทึกได้เลยครับ`;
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
        prevBox.innerHTML = `
          <div class="exa30-card" style="background:#faf8ff">
            <div><strong>✓ ดึงสำเร็จ ${res.question_count} ข้อ</strong> · เรื่องที่พบ: ${esc((res.topics || []).join(', ') || 'ทั่วไป')}</div>
            ${(res.sample || []).slice(0, 3).map((q) => `<div style="font-size:12.5px;color:#3d3168"><b>ข้อ ${q.q_no}.</b> ${esc(q.question.slice(0, 120))} <span class="exa30-pill is-ok">เฉลย ${esc(q.answer || '-')}</span></div>`).join('')}
          </div>`;
      } catch (err) {
        prevBox.innerHTML = `<div class="exa30-toast is-err">${esc(err.message)}</div>`;
      }
    };

    form.onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      msg.className = 'exa30-toast';
      msg.textContent = 'กำลังบันทึกชุดข้อสอบไปยัง Cloudflare D1…';
      try {
        const chosenTid = isManager ? String(fd.get('tutor_id') || curTutorId || '') : staffProfile.tutor_id;
        const chosenTutor = tutorsOpts.find((t) => t.id === chosenTid);
        await examFetch('/api/exam/admin/sets', {
          method: 'POST',
          body: JSON.stringify({
            id: r.id || '',
            tutor_id: chosenTid || undefined,
            tutor_name: chosenTutor?.name || r.tutor_name || staffProfile.tutor_name || undefined,
            tutor_image: chosenTutor?.image || r.tutor_image || staffProfile.tutor_image || undefined,
            title: fd.get('title'),
            subject: fd.get('subject'),
            exam_type: fd.get('exam_type'),
            exam_year: fd.get('exam_year'),
            topic: fd.get('topic'),
            grade_level: fd.get('grade_level'),
            duration_minutes: Number(fd.get('duration_minutes') || 60),
            access_mode: fd.get('access_mode'),
            preview_limit: Number(fd.get('preview_limit') || 5),
            source_type: fd.get('source_type'),
            source_url: fd.get('source_url'),
            inline_questions_json: r.inline_questions_json || '[]',
            status: fd.get('status'),
            allow_empty: !String(fd.get('source_url') || '').trim() && !!r.id
          })
        });
        editingSet = null;
        toast = '✓ บันทึกชุดข้อสอบลง Cloudflare D1 เรียบร้อยแล้ว';
        toastErr = false;
        await loadAll();
        render();
      } catch (err) {
        msg.className = 'exa30-toast is-err';
        msg.textContent = err.message;
      }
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

  function render() {
    if (!hostEl) return;
    injectStyle();
    if (editingSet) return renderSetForm();
    if (editingQuiz) return renderChapterQuizForm();

    const setsHtml = sets.length
      ? sets
          .map(
            (s) => `
          <div class="exa30-row">
            <div style="min-width:220px;flex:1">
              <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
                <strong style="font-size:15px;color:#221842">${esc(s.title)}</strong>
                <span class="exa30-pill">${esc(s.subject)}</span>
                <span class="exa30-pill">${esc(s.exam_type)}${s.exam_year ? ' ' + esc(s.exam_year) : ''}</span>
                ${s.tutor_name ? `<span class="exa30-pill">👤 ${esc(s.tutor_name)}</span>` : ''}
                <span class="exa30-pill ${s.status === 'published' ? 'is-ok' : 'is-warn'}">${s.status === 'published' ? 'เปิดสอบ' : 'ร่าง'}</span>
              </div>
              <div style="font-size:12.5px;color:#665c8a;margin-top:4px">
                ${s.question_count} ข้อ · ⏱ ${s.duration_minutes} นาที · ${s.access_mode === 'member_only' ? 'เฉพาะสมาชิก' : s.access_mode === 'public_full' ? 'ฟรีทุกข้อ' : `คนนอกฟรี ${s.preview_limit} ข้อ`} · แหล่ง: ${s.source_type === 'gas_webapp' ? 'Apps Script (.gs)' : s.source_type === 'inline_json' ? 'ตัวอย่างในเครื่อง' : 'Google Sheet'}
              </div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <a class="exa30-btn" href="../exam/index.html?exam=${encodeURIComponent(s.id)}" target="_blank" rel="noopener">▶ ทดลองสอบ ↗</a>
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
          <button type="button" class="exa30-subtab ${subTab === 'chapter' ? 'is-active' : ''}" data-ex-sub="chapter">🎯 ข้อสอบท้ายบท &amp; คะแนน (${chapterQuizzes.length})</button>
          ${isManager ? `<button type="button" class="exa30-subtab ${subTab === 'backup' ? 'is-active' : ''}" data-ex-sub="backup">☁️ สุขภาพ DB &amp; สำรองข้อมูล</button>` : ''}
        </div>

        ${
          subTab === 'sets'
            ? `<div class="exa30-card">${setsHtml}</div>`
            : subTab === 'chapter'
            ? `<div style="display:flex;justify-content:flex-end"><button type="button" class="exa30-btn is-primary" id="exaAddCqBtn">＋ สร้างข้อสอบท้ายบทจากคลังกลาง</button></div>${chapterHtml}`
            : renderBackupPane()
        }
      </div>
    `;

    hostEl.querySelectorAll('[data-ex-sub]').forEach((b) => {
      b.onclick = async () => {
        subTab = b.dataset.exSub;
        if (subTab === 'backup') {
          hostEl.innerHTML = '<div class="exa30-card">กำลังตรวจสอบพื้นที่ Supabase & Cloudflare D1…</div>';
          await loadBackupState();
        }
        render();
      };
    });
    hostEl.querySelector('#exaAddSetBtn').onclick = () => { editingSet = {}; toast = ''; render(); };
    hostEl.querySelector('#exaAddCqBtn')?.addEventListener('click', () => {
      editingQuiz = { course_id: videoCourses[0]?.id || '', course_title: videoCourses[0]?.title || '', chapter: '', title: '', duration_minutes: 15, pass_percent: 60, selected_items: [] };
      renderChapterQuizForm();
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
