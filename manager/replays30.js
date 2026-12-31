/* ==========================================================================
   BioAre Class Replay Hub (v30.39)
   Shared by Tutor Studio & Manager.
   Clear 3-Mode Audience Selector (คลาสกลุ่ม / เรียนเดี่ยว / ทั้งคลาสสด)
   so tutors never get confused between Group vs Live Class.
   ========================================================================== */
(() => {
  'use strict';

  const esc = (v) =>
    String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sb = () => window.AreWarinAPI?.sb;
  const fmtThaiDate = (iso) => {
    if (!iso) return '';
    try {
      return new Date(iso + 'T12:00:00+07:00').toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit', timeZone: 'Asia/Bangkok' });
    } catch { return iso; }
  };
  const fmtDur = (sec) => {
    const n = Number(sec || 0);
    if (!n) return '';
    if (n >= 3600) return `${Math.floor(n / 3600)} ชม. ${Math.floor((n % 3600) / 60)} น.`;
    if (n >= 60) return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')} น.`;
    return `${n} วิ`;
  };

  function injectStyle() {
    if (document.getElementById('rp30Style')) return;
    const s = document.createElement('style');
    s.id = 'rp30Style';
    s.textContent = `
      .rp30-wrap{display:grid;gap:14px;font-family:'Anuphan','IBM Plex Sans Thai',sans-serif}
      .rp30-hero{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:20px 22px;border-radius:22px;background:linear-gradient(124deg,#5438b8,#7558de 62%,#9a82f2);color:#fff;box-shadow:0 14px 28px -18px rgba(64,40,152,.45)}
      .rp30-hero small{display:block;font-size:11px;font-weight:700;letter-spacing:.1em;color:#ece5ff;text-transform:uppercase}
      .rp30-hero h2{margin:3px 0 4px;font-size:21px;font-weight:800;color:#fff}
      .rp30-hero p{margin:0;font-size:13px;color:#f1ecff;line-height:1.5}
      .rp30-add-btn{flex:none;padding:11px 18px;border-radius:14px;border:0;background:#fff;color:#4c2fa0;font:750 14px/1.3 'Anuphan',sans-serif;cursor:pointer;box-shadow:0 8px 18px -10px rgba(24,14,68,.42);transition:transform .14s,background .14s}
      .rp30-add-btn:hover{background:#f7f4ff;transform:translateY(-1px)}
      .rp30-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between}
      .rp30-tabs{display:flex;flex-wrap:wrap;gap:6px}
      .rp30-tab{padding:7px 13px;border-radius:999px;border:1px solid #e4dcf8;background:#fff;color:#554c78;font:650 12.5px/1.3 'Anuphan',sans-serif;cursor:pointer;transition:.14s}
      .rp30-tab:hover{background:#f6f3ff;border-color:#cbbcf6;color:#362575}
      .rp30-tab.is-active{background:#ede9fe;border-color:#c4b5fd;color:#4c2fa0;font-weight:750}
      .rp30-search-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
      .rp30-search-row input,.rp30-search-row select{height:40px;padding:0 13px;border-radius:12px;border:1px solid #e0d8f6;background:#fff;color:#271e49;font:500 13.5px 'IBM Plex Sans Thai','Anuphan',sans-serif;outline:none}
      .rp30-search-row input:focus,.rp30-search-row select:focus{border-color:#7c5ce6;box-shadow:0 0 0 3px rgba(124,92,230,.12)}
      .rp30-search-row input{flex:1;min-width:190px}
      .rp30-group-sec{background:#fff;border:1px solid #e8e1fa;border-radius:20px;overflow:hidden;box-shadow:0 8px 22px -18px rgba(48,34,110,.16)}
      .rp30-group-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 16px;background:#faf8ff;border-bottom:1px solid #eee9fc}
      .rp30-group-head strong{font-size:15px;font-weight:800;color:#271e49;display:flex;align-items:center;gap:7px}
      .rp30-group-head span{font-size:12px;font-weight:700;padding:3px 10px;border-radius:999px;background:#ede9fe;color:#4c2fa0}
      .rp30-list{display:grid}
      .rp30-item{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px 14px;padding:14px 16px;border-top:1px solid #f2eefb}
      .rp30-item:first-child{border-top:0}
      .rp30-item-l{min-width:210px;flex:1;display:grid;gap:5px}
      .rp30-title-row{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
      .rp30-title-row strong{font-size:14.5px;font-weight:750;color:#1f1838}
      .rp30-chips{display:flex;flex-wrap:wrap;gap:5px}
      .rp30-chip{display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border-radius:999px;font-size:11.5px;font-weight:650;background:#f8fafc;color:#475569;border:1px solid #e2e8f0}
      .rp30-chip.is-grp{background:#f3efff;color:#5538b8;border-color:#dcd2fa}
      .rp30-chip.is-ind{background:#fdf2f8;color:#be185d;border-color:#fbcfe8}
      .rp30-chip.is-cls{background:#eef6ff;color:#1d4ed8;border-color:#bfdbfe}
      .rp30-chip.is-date{background:#ecfdf5;color:#047857;border-color:#a7f3d0}
      .rp30-chip.is-wait{background:#fffbeb;color:#b45309;border-color:#fde68a}
      .rp30-chip.is-off{background:#f1f5f9;color:#64748b;border-color:#cbd5e1}
      .rp30-acts{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
      .rp30-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:7px 13px;border-radius:11px;border:1px solid #dfd7f5;background:#fff;color:#3d3168;font:650 12.5px/1.3 'Anuphan',sans-serif;cursor:pointer;transition:.14s}
      .rp30-btn:hover{background:#f5f2ff;border-color:#c4b5fd}
      .rp30-btn.is-danger{color:#be123c;border-color:#fecdd3;background:#fff5f6}
      .rp30-btn.is-primary{background:linear-gradient(135deg,#6d4de6,#5336c8);color:#fff;border-color:transparent;box-shadow:0 8px 18px -10px rgba(83,54,200,.55)}
      .rp30-btn.is-primary:hover{filter:brightness(1.04)}
      .rp30-empty{padding:32px 18px;text-align:center;color:#6c638c;background:#faf8ff;border:1px dashed #d8cdf9;border-radius:20px;font-size:13.5px;line-height:1.6}

      /* Form Upgrade (v30.39) */
      .rp30-form{background:#fff;border:1px solid #e8e1fa;border-radius:22px;padding:20px;display:grid;gap:16px;box-shadow:0 12px 28px -22px rgba(48,34,110,.18)}
      .rp30-form-top{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding-bottom:12px;border-bottom:1px solid #f1ecfc}
      .rp30-form-top h3{margin:0;font-size:18px;font-weight:800;color:#271e49}
      .rp30-form-top small{display:block;font-size:12.5px;color:#6c638c;margin-top:2px}
      .rp30-sec{display:grid;gap:12px;padding:15px 16px;border-radius:18px;background:#fcfbff;border:1px solid #ece6fa}
      .rp30-sec-head{display:flex;align-items:center;gap:8px;font-size:14px;font-weight:800;color:#2f225c}
      .rp30-sec-num{width:24px;height:24px;border-radius:50%;background:linear-gradient(135deg,#6d4de6,#5336c8);color:#fff;display:grid;place-items:center;font-size:12px;font-weight:800;flex:none}
      .rp30-aud-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
      .rp30-aud-card{display:grid;gap:3px;padding:12px 13px;border-radius:15px;border:1.5px solid #e3dbf8;background:#fff;text-align:left;cursor:pointer;transition:.15s;font-family:'Anuphan','IBM Plex Sans Thai',sans-serif}
      .rp30-aud-card:hover{border-color:#c4b3f5;background:#faf8ff}
      .rp30-aud-card.is-active{border-color:#6947df;background:linear-gradient(180deg,#f5f1ff,#ede8ff);box-shadow:0 8px 18px -12px rgba(105,71,223,.5)}
      .rp30-aud-card strong{font-size:13.5px;font-weight:800;color:#271e49;display:flex;align-items:center;gap:6px}
      .rp30-aud-card span{font-size:11.8px;color:#6c638c;line-height:1.4}
      .rp30-aud-card.is-active strong{color:#4c2fa0}
      .rp30-aud-panel{display:grid;gap:10px;padding:12px 13px;border-radius:14px;background:#fff;border:1px solid #e4dcf9}
      .rp30-aud-hint{margin:0;font-size:12px;color:#64598c;line-height:1.45}
      .rp30-grid2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px}
      .rp30-f{display:grid;gap:5px;font-size:13px;font-weight:700;color:#3d3168}
      .rp30-f small.rp30-sub{font-size:11.5px;font-weight:500;color:#786f99}
      .rp30-f input,.rp30-f select,.rp30-f textarea{width:100%;padding:10px 12px;border-radius:12px;border:1px solid #dcd3f4;background:#fff;color:#1f1838;font:500 14px/1.4 'IBM Plex Sans Thai','Anuphan',sans-serif;box-sizing:border-box;outline:none;transition:border-color .14s,box-shadow .14s}
      .rp30-f input:focus,.rp30-f select:focus,.rp30-f textarea:focus{border-color:#7453e2;box-shadow:0 0 0 3px rgba(116,83,226,.12)}
      .rp30-f textarea{min-height:70px;resize:vertical}
      .rp30-file-box{position:relative;display:flex;align-items:center;gap:10px;padding:9px 12px;border-radius:12px;border:1.5px dashed #cfc2f4;background:#faf8ff;cursor:pointer;transition:.14s}
      .rp30-file-box:hover{border-color:#7c5ce6;background:#f3eeff}
      .rp30-file-box input[type=file]{position:absolute;inset:0;opacity:0;cursor:pointer;width:100%;height:100%}
      .rp30-file-pill{flex:none;padding:5px 11px;border-radius:9px;background:#ede9fe;color:#4c2fa0;font-size:12px;font-weight:750}
      .rp30-file-name{font-size:12.5px;font-weight:500;color:#5c5280;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .rp30-pub-row{display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:14px;background:#f7f4ff;border:1px solid #e4dcf9;font-size:13.5px;font-weight:700;color:#362575;cursor:pointer}
      .rp30-toast{font-size:13px;font-weight:700;color:#047857;padding:9px 13px;border-radius:12px;background:#ecfdf5;border:1px solid #a7f3d0}
      .rp30-toast.is-err{color:#be123c;background:#fff1f2;border-color:#fecdd3}
      .rp30-toast:empty{display:none}
      @media(max-width:640px){
        .rp30-hero{flex-direction:column;align-items:flex-start}
        .rp30-add-btn{width:100%}
        .rp30-aud-grid{grid-template-columns:1fr}
        .rp30-grid2{grid-template-columns:1fr}
        .rp30-form{padding:14px}
        .rp30-sec{padding:12px}
        .rp30-acts{width:100%}
        .rp30-acts .rp30-btn{flex:1;text-align:center}
      }
    `;
    document.head.append(s);
  }

  let dataState = null;
  let groupBy = 'all'; // 'all' | 'group' | 'individual' | 'course' | 'chapter' | 'topic' | 'date'
  let search = '';
  let filterGroup = '';
  let editingRow = null;
  let targetMode = 'group'; // 'group' | 'individual' | 'course'
  let toast = '';
  let toastErr = false;
  let hostEl = null;

  async function rpc(p) {
    const { data, error } = await sb().rpc('bioare_replays_manage30', { p });
    if (error) {
      throw Error(
        /PGRST202|42883|bioare_replays_manage30/i.test(error.message || error.code || '')
          ? 'ยังไม่ได้รันไฟล์ PATCH-30.37-GROUP-HOURS-AND-REPLAYS.sql ใน Supabase SQL Editor'
          : error.message
      );
    }
    return data;
  }

  async function uploadAsset(file, tutorId, ext) {
    const path = `${tutorId}/replay-${crypto.randomUUID()}.${ext}`;
    const { error } = await sb().storage.from('bioare-course27').upload(path, file, { upsert: false });
    if (error) throw Error('อัปโหลดไฟล์ไม่สำเร็จ: ' + error.message);
    return path;
  }

  function detectMode(r) {
    if (r?.studentId) return 'individual';
    if (r?.groupId) return 'group';
    if (r?.courseId) return 'course';
    return (dataState?.groups || []).length ? 'group' : 'course';
  }

  function groupKeyFor(r) {
    if (groupBy === 'group') return r.groupName ? `👥 กลุ่ม: ${r.groupName}` : '👤 ไม่ได้ผูกคลาสกลุ่ม';
    if (groupBy === 'individual') return r.studentName ? `👤 เรียนเดี่ยว: ${r.studentName}` : '👥 คลิปกลุ่ม / ทั้งคลาส';
    if (groupBy === 'course') return r.courseName ? `🎓 คอร์สสด: ${r.courseName}` : '📚 คลิปทั่วไป';
    if (groupBy === 'chapter') return r.chapter ? `📖 ${r.chapter}` : '📖 ยังไม่ระบุบท';
    if (groupBy === 'topic') return r.topic ? `🔖 เรื่อง: ${r.topic}` : '🔖 ยังไม่ระบุเรื่อง';
    if (groupBy === 'date') return r.lessonDate ? `📅 วันที่ ${fmtThaiDate(r.lessonDate)}` : '📅 ไม่ระบุวันที่สอน';
    return '📼 คลิปเรียนย้อนหลังทั้งหมด';
  }

  function renderForm() {
    const r = editingRow || {};
    const groups = dataState?.groups || [];
    const courses = dataState?.courses || [];
    const students = dataState?.students || [];
    const chapters = [...new Set((dataState?.replays || []).map((x) => x.chapter).filter(Boolean))];
    const topics = [...new Set((dataState?.replays || []).map((x) => x.topic).filter(Boolean))];
    const todayBkk = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Bangkok' });

    const audiencePanelHtml = () => {
      if (targetMode === 'group') {
        return `
          <div class="rp30-aud-panel">
            <label class="rp30-f">เลือกกลุ่มเรียนที่ให้ดูคลิปนี้ *
              <select name="groupId" required>
                <option value="">— เลือกกลุ่มเรียน (${groups.length} กลุ่ม) —</option>
                ${groups.map((g) => `<option value="${esc(g.id)}" ${r.groupId === g.id ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}
              </select>
            </label>
            <p class="rp30-aud-hint">✓ นักเรียนทุกคนในกลุ่มนี้จะเห็นคลิปย้อนหลังทันที (และระบบผูกชื่อวิชาของกลุ่มให้อัตโนมัติ)</p>
          </div>
        `;
      }
      if (targetMode === 'individual') {
        return `
          <div class="rp30-aud-panel">
            <div class="rp30-grid2">
              <label class="rp30-f">เลือกนักเรียนที่เรียนเดี่ยว *
                <select name="studentId" required>
                  <option value="">— เลือกชื่อนักเรียน (${students.length} คน) —</option>
                  ${students.map((s) => `<option value="${esc(s.id)}" ${r.studentId === s.id ? 'selected' : ''}>${esc(s.name)}${s.nickname ? ` (${esc(s.nickname)})` : ''}</option>`).join('')}
                </select>
              </label>
              <label class="rp30-f">วิชา / คอร์สสดที่เรียน (ไม่บังคับ)
                <select name="courseId">
                  <option value="">— ไม่ระบุวิชา —</option>
                  ${courses.map((c) => `<option value="${esc(c.id)}" ${r.courseId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
                </select>
              </label>
            </div>
            <p class="rp30-aud-hint">✓ เฉพาะนักเรียนคนที่เลือกเท่านั้นที่มองเห็นคลิปนี้ในหน้าสมาชิกของน้อง</p>
          </div>
        `;
      }
      return `
        <div class="rp30-aud-panel">
          <label class="rp30-f">เลือกคอร์สสดที่ต้องการแชร์ให้ทั้งคลาส *
            <select name="courseId" required>
              <option value="">— เลือกคอร์สสด (${courses.length} คอร์ส) —</option>
              ${courses.map((c) => `<option value="${esc(c.id)}" ${r.courseId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
            </select>
          </label>
          <p class="rp30-aud-hint">✓ นักเรียนทุกคนที่ลงทะเบียนคอร์สสดนี้ (ไม่ว่าจะอยู่กลุ่มไหน) จะเห็นคลิปย้อนหลังนี้ทั้งหมด</p>
        </div>
      `;
    };

    hostEl.innerHTML = `
      <div class="rp30-wrap">
        <form class="rp30-form" id="rp30Form">
          <div class="rp30-form-top">
            <div>
              <h3>${r.id ? '✏️ แก้ไขคลิปเรียนย้อนหลัง' : '📼 เพิ่มคลิปเรียนย้อนหลัง'}</h3>
              <small>เลือกผู้รับแค่ 1 แบบ แล้วแนบลิงก์หรืออัปโหลดคลิปได้เลยครับ</small>
            </div>
            <button type="button" class="rp30-btn" id="rp30Cancel">← กลับรายการย้อนหลัง</button>
          </div>

          <div class="rp30-sec">
            <div class="rp30-sec-head"><span class="rp30-sec-num">1</span>คลิปนี้ให้นักเรียนกลุ่มไหนดู?</div>
            <div class="rp30-aud-grid" role="radiogroup" aria-label="เลือกกลุ่มเป้าหมาย">
              <button type="button" class="rp30-aud-card ${targetMode === 'group' ? 'is-active' : ''}" data-rp-mode="group">
                <strong>👥 คลาสกลุ่ม</strong>
                <span>ส่งให้ทุกคนในกลุ่มที่เลือก</span>
              </button>
              <button type="button" class="rp30-aud-card ${targetMode === 'individual' ? 'is-active' : ''}" data-rp-mode="individual">
                <strong>👤 เรียนเดี่ยว (รายคน)</strong>
                <span>ส่งให้เฉพาะน้องที่เรียนตัวต่อตัว</span>
              </button>
              <button type="button" class="rp30-aud-card ${targetMode === 'course' ? 'is-active' : ''}" data-rp-mode="course">
                <strong>🎓 ทั้งคอร์สสด</strong>
                <span>ส่งให้ทุกคนที่ลงคอร์สสดนี้</span>
              </button>
            </div>
            <div id="rp30AudMount">${audiencePanelHtml()}</div>
          </div>

          <div class="rp30-sec">
            <div class="rp30-sec-head"><span class="rp30-sec-num">2</span>ชื่อคลิป บทเรียน และวันที่สอน</div>
            <label class="rp30-f">ชื่อคลิปเรียนย้อนหลัง *
              <input name="title" required maxlength="180" value="${esc(r.title || '')}" placeholder="เช่น ทบทวนระบบหายใจระดับเซลล์ (คาบวันจันทร์)">
            </label>
            <div class="rp30-grid2">
              <label class="rp30-f">บทที่ (ไม่บังคับ)
                <input name="chapter" list="rp30ChapList" maxlength="140" value="${esc(r.chapter || '')}" placeholder="เช่น บทที่ 1 · เซลล์และเมแทบอลิซึม">
                <datalist id="rp30ChapList">${chapters.map((x) => `<option value="${esc(x)}"></option>`).join('')}</datalist>
              </label>
              <label class="rp30-f">เรื่อง / หัวข้อย่อย (ไม่บังคับ)
                <input name="topic" list="rp30TopicList" maxlength="140" value="${esc(r.topic || '')}" placeholder="เช่น วัฏจักรเครบส์ / ตะลุยโจทย์">
                <datalist id="rp30TopicList">${topics.map((x) => `<option value="${esc(x)}"></option>`).join('')}</datalist>
              </label>
            </div>
            <div class="rp30-grid2">
              <label class="rp30-f">วันที่สอน
                <input name="lessonDate" type="date" value="${esc(r.lessonDate || todayBkk)}">
              </label>
              <label class="rp30-f">ความยาวคลิป (วินาที · ตรวจอัตโนมัติ)
                <input name="duration" type="number" min="0" value="${esc(r.duration ?? 0)}" placeholder="0">
              </label>
            </div>
          </div>

          <div class="rp30-sec">
            <div class="rp30-sec-head"><span class="rp30-sec-num">3</span>วิดีโอย้อนหลัง &amp; ชีทประกอบ</div>
            <label class="rp30-f">วางลิงก์วิดีโอ (YouTube / Google Drive / Cloudflare Stream)
              <small class="rp30-sub">เว้นว่างไว้ก่อนได้ หากต้องการสร้างหัวข้อรออัปโหลดคลิปทีหลัง</small>
              <input name="videoUrl" type="url" value="${esc(r.videoUrl || '')}" placeholder="https://youtu.be/... หรือ https://drive.google.com/file/d/.../view">
            </label>
            <div class="rp30-grid2">
              <div class="rp30-f">หรืออัปโหลดไฟล์วิดีโอ (.mp4 / .webm)
                <label class="rp30-file-box">
                  <span class="rp30-file-pill">🎬 เลือกไฟล์วิดีโอ</span>
                  <span class="rp30-file-name" id="rp30VidFileName">ยังไม่ได้เลือกไฟล์</span>
                  <input name="videoFile" type="file" accept=".mp4,.webm">
                </label>
              </div>
              <div class="rp30-f">หรืออัปโหลดชีทประกอบ (.pdf)
                <label class="rp30-file-box">
                  <span class="rp30-file-pill">📄 เลือกไฟล์ PDF</span>
                  <span class="rp30-file-name" id="rp30SheetFileName">ยังไม่ได้เลือกไฟล์</span>
                  <input name="sheetFile" type="file" accept=".pdf">
                </label>
              </div>
            </div>
            <label class="rp30-f">หรือวางลิงก์ชีท (Google Drive / PDF https:// · ไม่บังคับ)
              <input name="sheetUrl" type="url" value="${esc(r.sheetUrl || '')}" placeholder="https://drive.google.com/file/d/.../view">
            </label>
            <label class="rp30-f">โน้ตถึงนักเรียน (ไม่บังคับ)
              <textarea name="description" placeholder="เช่น สรุปสูตรสำคัญ + การบ้านหน้า 12–14">${esc(r.description || '')}</textarea>
            </label>
          </div>

          <label class="rp30-pub-row">
            <input type="checkbox" name="published" ${r.published !== false ? 'checked' : ''} style="width:18px;height:18px;accent-color:#6848d6">
            <span>เปิดให้นักเรียนเข้าดูย้อนหลังได้ทันทีหลังบันทึก</span>
          </label>

          <div class="rp30-toast ${toastErr ? 'is-err' : ''}" id="rp30FormMsg" role="status"></div>
          <div style="display:flex;gap:10px;flex-wrap:wrap">
            <button type="submit" class="rp30-btn is-primary" style="flex:1;padding:12px 18px;font-size:14.5px">💾 บันทึกคลิปเรียนย้อนหลัง</button>
          </div>
        </form>
      </div>
    `;

    const form = hostEl.querySelector('#rp30Form');
    const audMount = hostEl.querySelector('#rp30AudMount');

    hostEl.querySelectorAll('[data-rp-mode]').forEach((btn) => {
      btn.onclick = () => {
        targetMode = btn.dataset.rpMode;
        hostEl.querySelectorAll('[data-rp-mode]').forEach((b) => b.classList.toggle('is-active', b === btn));
        audMount.innerHTML = audiencePanelHtml();
      };
    });

    form.querySelector('input[name=videoFile]')?.addEventListener('change', (e) => {
      const f = e.target.files?.[0];
      const lbl = hostEl.querySelector('#rp30VidFileName');
      if (lbl) lbl.textContent = f ? f.name : 'ยังไม่ได้เลือกไฟล์';
    });
    form.querySelector('input[name=sheetFile]')?.addEventListener('change', (e) => {
      const f = e.target.files?.[0];
      const lbl = hostEl.querySelector('#rp30SheetFileName');
      if (lbl) lbl.textContent = f ? f.name : 'ยังไม่ได้เลือกไฟล์';
    });

    if (window.BioVideoDuration30) {
      window.BioVideoDuration30.attach(form, {
        fileName: 'videoFile',
        urlName: 'videoUrl',
        durationName: 'duration'
      });
    }
    hostEl.querySelector('#rp30Cancel').onclick = () => { editingRow = null; render(); };

    form.onsubmit = async (e) => {
      e.preventDefault();
      const msgEl = hostEl.querySelector('#rp30FormMsg');
      const btn = form.querySelector('button[type=submit]');
      const fd = new FormData(form);
      btn.disabled = true;
      msgEl.className = 'rp30-toast';
      msgEl.textContent = 'กำลังบันทึกคลิปเรียนย้อนหลัง…';
      try {
        const chosenGroupId = targetMode === 'group' ? String(fd.get('groupId') || '') : '';
        const chosenStudentId = targetMode === 'individual' ? String(fd.get('studentId') || '') : '';
        let chosenCourseId = targetMode !== 'group' ? String(fd.get('courseId') || '') : '';
        if (targetMode === 'group' && chosenGroupId) {
          const gObj = groups.find((g) => g.id === chosenGroupId);
          if (gObj?.courseId) chosenCourseId = gObj.courseId;
        }
        const tutorId = r.tutor || dataState?.self || (groups[0]?.tutor) || (courses[0]?.tutor) || '';
        const vFile = fd.get('videoFile');
        const sFile = fd.get('sheetFile');
        let videoPath = String(fd.get('videoUrl') || '').trim();
        let sheetPath = String(fd.get('sheetUrl') || '').trim();
        if (vFile instanceof File && vFile.size > 0) {
          if (!tutorId) throw Error('ไม่พบรหัสผู้สอนสำหรับอัปโหลดไฟล์');
          const ext = /\.webm$/i.test(vFile.name) ? 'webm' : 'mp4';
          videoPath = await uploadAsset(vFile, tutorId, ext);
        }
        if (sFile instanceof File && sFile.size > 0) {
          if (!tutorId) throw Error('ไม่พบรหัสผู้สอนสำหรับอัปโหลดชีท');
          sheetPath = await uploadAsset(sFile, tutorId, 'pdf');
        }
        const payload = {
          op: 'save',
          id: r.id || '',
          tutor: tutorId,
          groupId: chosenGroupId,
          courseId: chosenCourseId,
          studentId: chosenStudentId,
          chapter: String(fd.get('chapter') || '').trim(),
          topic: String(fd.get('topic') || '').trim(),
          lessonDate: String(fd.get('lessonDate') || '').trim(),
          title: String(fd.get('title') || '').trim(),
          description: String(fd.get('description') || '').trim(),
          duration: Number(fd.get('duration') || 0),
          published: form.querySelector('input[name=published]').checked
        };
        if (videoPath) payload.videoUrl = videoPath;
        if (sheetPath) payload.sheetUrl = sheetPath;
        await rpc(payload);
        editingRow = null;
        toast = '✓ บันทึกคลิปเรียนย้อนหลังเรียบร้อยแล้ว';
        toastErr = false;
        await refresh();
      } catch (err) {
        msgEl.className = 'rp30-toast is-err';
        msgEl.textContent = err?.message || 'บันทึกไม่สำเร็จ';
        btn.disabled = false;
      }
    };
  }

  function render() {
    if (!hostEl) return;
    injectStyle();
    if (editingRow) return renderForm();

    const replays = dataState?.replays || [];
    const groups = dataState?.groups || [];
    const q = search.trim().toLowerCase();
    const filtered = replays.filter((r) => {
      if (filterGroup && r.groupId !== filterGroup) return false;
      if (!q) return true;
      return [r.title, r.groupName, r.courseName, r.chapter, r.topic, r.lessonDate, r.studentName, r.tutorName]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });

    const buckets = new Map();
    filtered.forEach((r) => {
      const k = groupKeyFor(r);
      if (!buckets.has(k)) buckets.set(k, []);
      buckets.get(k).push(r);
    });

    const tabs = [
      ['all', 'ทั้งหมด'],
      ['group', '👥 ตามกลุ่ม'],
      ['individual', '👤 เรียนเดี่ยว'],
      ['course', '🎓 ตามคอร์สสด'],
      ['chapter', '📖 ตามบท'],
      ['topic', '🔖 ตามเรื่อง'],
      ['date', '📅 ตามวัน']
    ];

    const listHtml = buckets.size
      ? [...buckets.entries()]
          .map(
            ([label, items]) => `
            <section class="rp30-group-sec">
              <header class="rp30-group-head">
                <strong>${esc(label)}</strong>
                <span>${items.length} คลิป</span>
              </header>
              <div class="rp30-list">
                ${items
                  .map(
                    (r) => `
                  <article class="rp30-item">
                    <div class="rp30-item-l">
                      <div class="rp30-title-row">
                        <strong>${esc(r.title)}</strong>
                        ${!r.published ? '<span class="rp30-chip is-off">ซ่อนอยู่</span>' : ''}
                        ${!r.hasVideo ? '<span class="rp30-chip is-wait">⏳ รออัปโหลดคลิป</span>' : ''}
                      </div>
                      <div class="rp30-chips">
                        ${r.groupName ? `<span class="rp30-chip is-grp">👥 ${esc(r.groupName)}</span>` : ''}
                        ${r.studentName ? `<span class="rp30-chip is-ind">👤 เรียนเดี่ยว: ${esc(r.studentName)}</span>` : ''}
                        ${r.courseName ? `<span class="rp30-chip is-cls">🎓 ${esc(r.courseName)}</span>` : ''}
                        ${r.chapter ? `<span class="rp30-chip">📖 ${esc(r.chapter)}</span>` : ''}
                        ${r.topic ? `<span class="rp30-chip">🔖 ${esc(r.topic)}</span>` : ''}
                        ${r.lessonDate ? `<span class="rp30-chip is-date">📅 ${esc(fmtThaiDate(r.lessonDate))}</span>` : ''}
                        ${r.duration ? `<span class="rp30-chip">⏱ ${esc(fmtDur(r.duration))}</span>` : ''}
                        ${r.hasSheet ? `<span class="rp30-chip">📎 มีชีท</span>` : ''}
                      </div>
                    </div>
                    <div class="rp30-acts">
                      <button type="button" class="rp30-btn" data-rp-act="edit" data-id="${esc(r.id)}">แก้ไข</button>
                      <button type="button" class="rp30-btn" data-rp-act="toggle" data-id="${esc(r.id)}">${r.published ? 'ซ่อน' : 'เปิดให้ดู'}</button>
                      <button type="button" class="rp30-btn is-danger" data-rp-act="delete" data-id="${esc(r.id)}">🗑️ ลบ</button>
                    </div>
                  </article>`
                  )
                  .join('')}
              </div>
            </section>`
          )
          .join('')
      : `<div class="rp30-empty">${replays.length ? 'ไม่พบคลิปเรียนย้อนหลังที่ตรงกับคำค้นหา' : 'ยังไม่มีคลิปเรียนย้อนหลัง — กด “＋ เพิ่มคลิปย้อนหลัง” เพื่อเริ่มจัดหมวดหมู่ตามกลุ่ม เรียนเดี่ยว บท เรื่อง หรือวันที่สอนครับ'}</div>`;

    hostEl.innerHTML = `
      <div class="rp30-wrap">
        <div class="rp30-hero">
          <div>
            <small>BIOARE &nbsp;/&nbsp; CLASS REPLAY HUB</small>
            <h2>📼 ระบบคลิปเรียนย้อนหลัง</h2>
            <p>รวม ${replays.length} คลิป · เลือกส่งให้คลาสกลุ่ม เรียนเดี่ยว หรือทั้งคอร์สสด แยกบท/เรื่อง/วันที่ได้ชัดเจน</p>
          </div>
          <button type="button" class="rp30-add-btn" id="rp30AddBtn">＋ เพิ่มคลิปย้อนหลัง</button>
        </div>

        <div class="rp30-toast ${toastErr ? 'is-err' : ''}" role="status">${esc(toast)}</div>

        <div class="rp30-bar">
          <div class="rp30-tabs" role="tablist">
            ${tabs.map(([k, lb]) => `<button type="button" class="rp30-tab ${groupBy === k ? 'is-active' : ''}" data-rp-group="${k}">${lb}</button>`).join('')}
          </div>
        </div>

        <div class="rp30-search-row">
          <input type="search" id="rp30Search" value="${esc(search)}" placeholder="ค้นหาชื่อคลิป กลุ่ม นักเรียน คอร์ส บท เรื่อง หรือวันที่…">
          ${groups.length ? `<select id="rp30GroupFilter" aria-label="กรองตามกลุ่ม"><option value="">ทุกกลุ่ม (${groups.length})</option>${groups.map((g) => `<option value="${esc(g.id)}" ${filterGroup === g.id ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}</select>` : ''}
          <button type="button" class="rp30-btn" id="rp30Reload">↻ โหลดใหม่</button>
        </div>

        ${listHtml}
      </div>
    `;

    hostEl.querySelector('#rp30AddBtn').onclick = () => {
      editingRow = {};
      targetMode = detectMode(null);
      toast = '';
      render();
    };
    hostEl.querySelector('#rp30Reload').onclick = () => refresh();
    hostEl.querySelector('#rp30Search').oninput = (e) => { search = e.target.value; render(); };
    hostEl.querySelector('#rp30GroupFilter')?.addEventListener('change', (e) => { filterGroup = e.target.value; render(); });
    hostEl.querySelectorAll('[data-rp-group]').forEach((b) => {
      b.onclick = () => { groupBy = b.dataset.rpGroup; render(); };
    });
    hostEl.querySelectorAll('[data-rp-act]').forEach((b) => {
      b.onclick = async () => {
        const id = b.dataset.id;
        const act = b.dataset.rpAct;
        const item = (dataState?.replays || []).find((x) => x.id === id);
        if (!item) return;
        if (act === 'edit') {
          editingRow = item;
          targetMode = detectMode(item);
          toast = '';
          render();
          return;
        }
        if (act === 'toggle') {
          try {
            const res = await rpc({ op: 'toggle', id });
            toast = res?.published ? 'เปิดให้นักเรียนดูคลิปย้อนหลังแล้ว ✓' : 'ซ่อนคลิปย้อนหลังชั่วคราวแล้ว';
            toastErr = false;
            await refresh();
          } catch (err) { toast = err.message; toastErr = true; render(); }
          return;
        }
        if (act === 'delete') {
          if (!confirm(`ยืนยันลบคลิปย้อนหลัง "${item.title}"?`)) return;
          try {
            await rpc({ op: 'delete', id });
            toast = 'ลบคลิปเรียนย้อนหลังเรียบร้อยแล้ว';
            toastErr = false;
            await refresh();
          } catch (err) { toast = err.message; toastErr = true; render(); }
        }
      };
    });
  }

  async function refresh() {
    if (!hostEl) return;
    try {
      dataState = await rpc({ op: 'list' });
      render();
    } catch (err) {
      injectStyle();
      hostEl.innerHTML = `<div class="rp30-wrap"><div class="rp30-toast is-err" role="status">${esc(err?.message || 'โหลดระบบเรียนย้อนหลังไม่สำเร็จ')}</div></div>`;
    }
  }

  async function mount(el) {
    hostEl = el;
    editingRow = null;
    if (!hostEl) return;
    injectStyle();
    hostEl.innerHTML = '<div class="rp30-empty">กำลังโหลดระบบเรียนย้อนหลัง…</div>';
    await refresh();
  }

  window.BioReplays30 = { mount, refresh };
})();
