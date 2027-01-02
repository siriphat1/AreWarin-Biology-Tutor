/* ============================================================================
   BioAre Exam Pass ฿49/Month, Free/Discount Codes & Tutor Exam Assignments Admin
   Mounted inside manager/exam-admin30.js (works in both Manager & Tutor Studio)
   ============================================================================ */
(() => {
  'use strict';

  const esc = (v) =>
    String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let passData = null;
  let assignments = [];
  let rosterStudents = []; // [{ id, name, nickname, line_linked, courses: [], tutorIds: [], tutorNames: [] }]
  let rosterGroups = [];   // [{ id, name, course, tutorId, tutorName, members: [{ id, name, nickname }] }]
  let rosterSelfTutorId = '';
  let rosterLoaded = false;
  let asgTutorFilter = ''; // '' = all (Manager) or locked to tutor's own id/name
  let asgStudentSearch = '';

  let editingAsg = null; // null | object
  let scoreboardData = null; // null | { assignment, submissions }
  let lineModalData = null; // null | { message, link, note }
  let pickerSetId = '';
  let pickerQs = [];
  let codeKind = 'free_days'; // 'free_days' | 'discount_fixed' | 'discount_pct'
  let subMsg = '';
  let subErr = false;

  async function loadRoster(sb, force = false) {
    if ((rosterLoaded && !force) || !sb) return;
    rosterLoaded = true;
    const today = new Date().toISOString().slice(0, 10);
    const stuMap = new Map();
    const grpMap = new Map();

    const addStudent = (s) => {
      const sid = String(s.id || s.student_id || '').trim();
      const name = String(s.name || s.student_name || s.full_name || s.nickname || '').trim();
      if (!sid || !name) return;
      const cur = stuMap.get(sid) || {
        id: sid,
        name,
        nickname: String(s.nickname || '').trim(),
        line_linked: false,
        courses: [],
        tutorIds: [],
        tutorNames: []
      };
      if (s.nickname && !cur.nickname) cur.nickname = String(s.nickname).trim();
      if (s.line_linked) cur.line_linked = true;
      for (const c of s.courses || []) {
        const cn = String(c.course || c.course_name || c.title || '').trim();
        if (cn && !cur.courses.includes(cn)) cur.courses.push(cn);
        const tid = String(c.tutor_id || c.teacher_id || '').trim();
        const tnm = String(c.tutor || c.tutor_name || c.teacher_name || '').trim();
        if (tid && !cur.tutorIds.includes(tid)) cur.tutorIds.push(tid);
        if (tnm && !cur.tutorNames.includes(tnm)) cur.tutorNames.push(tnm);
      }
      if (s.tutorId && !cur.tutorIds.includes(String(s.tutorId))) cur.tutorIds.push(String(s.tutorId));
      if (s.tutorName && !cur.tutorNames.includes(String(s.tutorName))) cur.tutorNames.push(String(s.tutorName));
      stuMap.set(sid, cur);
    };

    const addGroup = (g) => {
      const gid = String(g.id || g.group_id || '').trim();
      const name = String(g.name || g.group_name || '').trim();
      if (!gid || !name) return;
      const cur = grpMap.get(gid) || {
        id: gid,
        name,
        course: String(g.course || g.course_name || '').trim(),
        tutorId: String(g.tutorId || g.tutor_id || g.tutor || '').trim(),
        tutorName: String(g.tutorName || g.tutor_name || '').trim(),
        members: []
      };
      if (!cur.course && (g.course || g.course_name)) cur.course = String(g.course || g.course_name).trim();
      if (!cur.tutorId && (g.tutorId || g.tutor_id || g.tutor)) cur.tutorId = String(g.tutorId || g.tutor_id || g.tutor).trim();
      if (!cur.tutorName && (g.tutorName || g.tutor_name)) cur.tutorName = String(g.tutorName || g.tutor_name).trim();
      for (const m of g.members || []) {
        const mid = String(m.student_id || m.id || '').trim();
        const mname = String(m.name || m.student_name || m.nickname || '').trim();
        if (mid && mname && !cur.members.some((x) => x.id === mid)) {
          cur.members.push({ id: mid, name: mname, nickname: String(m.nickname || '').trim() });
        }
        // Also ensure group members exist in student roster under this group's tutor!
        if (mid && mname) {
          addStudent({
            id: mid,
            name: mname,
            nickname: m.nickname || '',
            line_linked: !!m.line_linked,
            tutorId: cur.tutorId,
            tutorName: cur.tutorName,
            courses: cur.course ? [{ course: cur.course, tutor_id: cur.tutorId, tutor: cur.tutorName }] : []
          });
        }
      }
      grpMap.set(gid, cur);
    };

    const safeRpc = async (fn, args) => {
      try { return await sb.rpc(fn, args); } catch { return { data: null }; }
    };

    const [repRes, grpRes, lineRes] = await Promise.all([
      safeRpc('bioare_replays_manage30', { p: { op: 'list' } }),
      safeRpc('bioare_group_attendance_roster21', { p_day: today }),
      safeRpc('bioare_line_roster35', { p_day: today })
    ]);

    // 1. Real Group Classes (with members & tutor!) from bioare_group_attendance_roster21
    const gList21 = Array.isArray(grpRes?.data?.groups) ? grpRes.data.groups : Array.isArray(grpRes?.data) ? grpRes.data : [];
    gList21.forEach((g) => {
      addGroup({
        id: g.id || g.group_id,
        name: g.name || g.group_name,
        course: g.course || g.course_name || '',
        tutorId: g.tutor_id || g.tutor || '',
        tutorName: g.tutor_name || (typeof g.tutor === 'string' && !/^[0-9a-f-]{30,}$/i.test(g.tutor) ? g.tutor : ''),
        members: Array.isArray(g.members) ? g.members : []
      });
    });

    // 2. Real Live Students (with courses & tutor!) from bioare_line_roster35 or bioare_time_students19
    let stuRows = Array.isArray(lineRes?.data?.students) ? lineRes.data.students : [];
    if (!stuRows.length) {
      const fb19 = await safeRpc('bioare_time_students19', { p_day: today });
      stuRows = Array.isArray(fb19?.data?.students) ? fb19.data.students : Array.isArray(fb19?.data) ? fb19.data : [];
    }
    stuRows.forEach((s) => addStudent(s));

    // 3. Real Tutor-scoped Groups & Students from bioare_replays_manage30
    if (repRes?.data) {
      if (repRes.data.self) rosterSelfTutorId = String(repRes.data.self);
      (repRes.data.groups || []).forEach((g) =>
        addGroup({
          id: g.id,
          name: g.name,
          course: g.courseName || g.course || '',
          tutorId: g.tutor || g.tutor_id || '',
          tutorName: g.tutorName || g.tutor_name || '',
          members: g.members || []
        })
      );
      (repRes.data.students || []).forEach((s) =>
        addStudent({
          id: s.id,
          name: s.name,
          nickname: s.nickname || '',
          tutorId: s.tutor || s.tutor_id || rosterSelfTutorId || '',
          tutorName: s.tutorName || s.tutor_name || ''
        })
      );
    }

    rosterStudents = [...stuMap.values()].sort((a, b) => a.name.localeCompare(b.name, 'th'));
    rosterGroups = [...grpMap.values()].sort((a, b) => a.name.localeCompare(b.name, 'th'));
  }

  async function loadPassOverview(examFetch) {
    passData = await examFetch('/api/exam/admin/pass/overview').catch((e) => ({ error: e.message }));
    return passData;
  }

  async function loadAssignments(examFetch) {
    const res = await examFetch('/api/exam/admin/assignments').catch(() => ({ assignments: [] }));
    assignments = res.assignments || [];
    return assignments;
  }

  /* ==========================================================================
     1. TUTOR EXAM ASSIGNMENTS TAB (Individual / Group / Video Course + LINE)
     ========================================================================== */
  function renderAssignmentsTab(ctx) {
    const { host, sets, videoCourses, staffProfile, isManager, teachersList, examFetch, sb, rerender } = ctx;
    const toastHtml = subMsg ? `<div class="exa30-toast ${subErr ? 'is-err' : ''}">${esc(subMsg)}</div>` : '';

    // Scoreboard detail view
    if (scoreboardData) {
      const a = scoreboardData.assignment;
      const subs = scoreboardData.submissions || [];
      const avg = subs.length ? Math.round(subs.reduce((s, x) => s + Number(x.percent || 0), 0) / subs.length) : 0;
      const passCnt = subs.filter((x) => x.passed).length;
      host.innerHTML = `
        <div class="exa30-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
            <div>
              <strong style="font-size:17px;color:#221842">📊 ผลส่งการบ้าน: ${esc(a.title)}</strong>
              <small style="display:block;color:#6b618e">
                ${a.group_mode === 'shuffle_unique' ? '🎲 สุ่มข้อไม่ซ้ำกันแต่ละคน' : '📄 โจทย์ชุดเดียวกันทั้งกลุ่ม'} · ${a.question_count} ข้อ · เกณฑ์ผ่าน ${a.pass_percent || 60}%
              </small>
            </div>
            <button type="button" class="exa30-btn" id="asgScoreBack">← กลับหน้ารายการการบ้าน</button>
          </div>
          <div class="exa30-grid3">
            <div class="exa30-row" style="justify-content:center;text-align:center"><div><strong style="font-size:20px;color:#4f2eb8">${subs.length} ครั้ง</strong><small style="display:block;color:#6b618e">ส่งงานแล้ว</small></div></div>
            <div class="exa30-row" style="justify-content:center;text-align:center"><div><strong style="font-size:20px;color:#059669">${avg}%</strong><small style="display:block;color:#6b618e">คะแนนเฉลี่ย</small></div></div>
            <div class="exa30-row" style="justify-content:center;text-align:center"><div><strong style="font-size:20px;color:#b45309">${passCnt}/${subs.length}</strong><small style="display:block;color:#6b618e">ผ่านเกณฑ์</small></div></div>
          </div>
          ${
            subs.length
              ? `<table class="exa30-tbl">
                  <thead><tr><th>นักเรียน</th><th>คะแนน</th><th>เปอร์เซ็นต์</th><th>สถานะ</th><th>ส่งเมื่อ</th></tr></thead>
                  <tbody>${subs
                    .map(
                      (s) => `
                    <tr>
                      <td><b>${esc(s.user_name || 'นักเรียน')}</b></td>
                      <td>${s.score}/${s.max_score}</td>
                      <td><b>${s.percent}%</b></td>
                      <td><span class="exa30-pill ${s.passed ? 'is-ok' : 'is-warn'}">${s.passed ? '✓ ผ่านเกณฑ์' : 'ควรทบทวน'}</span></td>
                      <td>${esc((s.submitted_at || '').slice(0, 16).replace('T', ' '))}</td>
                    </tr>`
                    )
                    .join('')}</tbody>
                </table>`
              : '<div style="text-align:center;color:#736a96;padding:24px">ยังไม่มีนักเรียนส่งการบ้านชุดนี้ครับ — ลองกด “👁️ ลองทำข้อสอบนี้” เพื่อทดสอบระบบส่งงานได้เลย!</div>'
          }
        </div>`;
      host.querySelector('#asgScoreBack').onclick = () => { scoreboardData = null; rerender(); };
      return;
    }

    // Create / Edit Assignment Form
    if (editingAsg) {
      const a = editingAsg;
      const selKeys = new Set((a.selected_items || []).map((x) => `${x.exam_id}:${x.q_no}`));
      const pickedSetIds = new Set((a.formula?.exam_ids || []).map(String));
      const allYears = [...new Set(sets.flatMap((s) => String(s.year_summary || s.exam_year || '').match(/(?:25|26)\d{2}/g) || []))].sort().reverse();
      const pickedYears = new Set((a.formula?.years || []).map(String));
      const allTutors = (teachersList && teachersList.length ? teachersList : staffProfile?.tutors || [])
        .map((t) => ({ id: String(t.id || ''), name: String(t.name || t.nickname || '').trim() }))
        .filter((t) => t.id || t.name);
      const tutorNameById = new Map(allTutors.map((t) => [t.id, t.name]));
      const activeTutorId = isManager ? asgTutorFilter : String(staffProfile?.tutor_id || rosterSelfTutorId || '');
      const activeTutorName = activeTutorId ? (tutorNameById.get(activeTutorId) || staffProfile?.tutor_name || '') : '';
      const normName = (n) => String(n || '').replace(/^ครู/, '').trim().toLowerCase();

      const matchesTutor = (tIds, tNames) => {
        if (!activeTutorId && !activeTutorName) return true;
        const ids = (tIds || []).map(String).filter(Boolean);
        const names = (tNames || []).map(normName).filter(Boolean);
        if (!ids.length && !names.length) return !isManager; // Tutor RPC already scoped for non-managers
        if (activeTutorId && ids.includes(activeTutorId)) return true;
        if (activeTutorName && names.some((n) => n.includes(normName(activeTutorName)) || normName(activeTutorName).includes(n))) return true;
        return false;
      };

      const filteredGroups = rosterGroups.filter((g) => matchesTutor([g.tutorId], [g.tutorName]));
      const qStu = asgStudentSearch.trim().toLowerCase();
      const filteredStudents = rosterStudents
        .filter((s) => matchesTutor(s.tutorIds, s.tutorNames))
        .filter((s) => {
          if (!qStu) return true;
          return [s.name, s.nickname, ...(s.courses || []), ...(s.tutorNames || [])].join(' ').toLowerCase().includes(qStu);
        });
      const filteredCourses = (videoCourses || []).filter((c) => {
        if (!activeTutorId && !activeTutorName) return true;
        return matchesTutor([c.tutor, c.tutor_id], [c.tutorName, c.tutor_name, c.teacher]);
      });

      const curCourse = filteredCourses.find((c) => String(c.id) === String(a.course_id)) || (videoCourses || []).find((c) => String(c.id) === String(a.course_id));
      const courseChapters = curCourse
        ? [...new Set([...(curCourse.chapters || []), ...((curCourse.lessons || []).map((l) => l.chapter).filter(Boolean))])]
        : [];

      const resolveTutorLabel = (tid, tname) => tname || tutorNameById.get(String(tid || '')) || '';

      host.innerHTML = `
        <div class="exa30-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
            <div>
              <strong style="font-size:17px;color:#221842">📋 ${a.id ? 'แก้ไขใบงานข้อสอบ' : 'มอบหมายการบ้านข้อสอบใหม่'}</strong>
              <small style="display:block;color:#6c628d">เลือกเด็ก / กลุ่ม / คอร์สวิดีโอ + หยิบข้อสอบอิสระข้ามบท + เลือกชุดเดียวกันหรือสุ่มไม่ซ้ำกันได้</small>
            </div>
            <button type="button" class="exa30-btn" id="asgBackList">← ยกเลิก</button>
          </div>
          ${toastHtml}

          <div class="exa30-grid2">
            <label class="exa30-f">ชื่อการบ้าน / ใบงาน *
              <input id="asgTitle" value="${esc(a.title || '')}" placeholder="เช่น การบ้านบทเซลล์ สัปดาห์ที่ 3" />
            </label>
            <label class="exa30-f">กำหนดส่ง (Due Date · เว้นว่างได้)
              <input id="asgDue" type="date" value="${esc(a.due_at || '')}" />
            </label>
          </div>

          <label class="exa30-f">โน้ตถึงนักเรียน (แสดงหน้าก่อนเริ่มทำ และแนบในข้อความ LINE)
            <input id="asgNote" value="${esc(a.note || '')}" placeholder="เช่น ทำก่อนเรียนวันเสาร์นะครับ ข้อไหนสงสัยเดี๋ยวเฉลยในคาบ" />
          </label>

          <!-- STEP 1: Target Audience (Per-Tutor Real Classes & Groups!) -->
          <div style="padding:14px;border-radius:16px;background:#faf8ff;border:1px solid #e7e0fa;display:grid;gap:10px">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
              <strong style="font-size:13.5px;color:#352180">1) เลือกผู้รับการบ้าน (ดึงจากนักเรียนและกลุ่มในคลาสจริง)</strong>
              <button type="button" class="exa30-btn" id="asgReloadRoster" style="padding:4px 10px;font-size:11.5px">↻ โหลดรายชื่อคลาสล่าสุด</button>
            </div>

            ${
              isManager && allTutors.length
                ? `<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:8px 10px;border-radius:12px;background:#fff;border:1px solid #ece5fa">
                    <span style="font-size:12px;font-weight:750;color:#5a4d84">👩‍🏫 คลาสของติวเตอร์:</span>
                    <button type="button" class="exa30-btn ${!asgTutorFilter ? 'is-primary' : ''}" data-asg-tf="" style="padding:4px 10px;font-size:12px">ทุกติวเตอร์</button>
                    ${allTutors
                      .map((t) => `<button type="button" class="exa30-btn ${asgTutorFilter === t.id ? 'is-primary' : ''}" data-asg-tf="${esc(t.id)}" style="padding:4px 10px;font-size:12px">${esc(t.name)}</button>`)
                      .join('')}
                  </div>`
                : `<div style="font-size:12px;color:#5535be;font-weight:700">👩‍🏫 แสดงเฉพาะนักเรียนและกลุ่มเรียนในคลาสของ ${esc(staffProfile?.tutor_name || 'คุณ')}</div>`
            }

            <div style="display:flex;gap:7px;flex-wrap:wrap">
              <button type="button" class="exa30-btn ${a.target_type === 'students' ? 'is-primary' : ''}" data-asg-tt="students">👤 นักเรียนรายคน (${filteredStudents.length})</button>
              <button type="button" class="exa30-btn ${a.target_type === 'group' ? 'is-primary' : ''}" data-asg-tt="group">👥 คลาสกลุ่ม (${filteredGroups.length})</button>
              <button type="button" class="exa30-btn ${a.target_type === 'course' ? 'is-primary' : ''}" data-asg-tt="course">🎬 คอร์สวิดีโอ (${filteredCourses.length})</button>
            </div>
            ${
              a.target_type === 'course'
                ? `<div class="exa30-grid2">
                    <label class="exa30-f">เลือกคอร์สวิดีโอ (${filteredCourses.length} คอร์ส)
                      <select id="asgCourseSel">
                        <option value="">— เลือกคอร์สวิดีโอ —</option>
                        ${filteredCourses.map((c) => `<option value="${esc(c.id)}" ${String(a.course_id) === String(c.id) ? 'selected' : ''}>${esc(c.title || c.name)}</option>`).join('')}
                      </select>
                    </label>
                    <label class="exa30-f">ระบุบทเรียน (เว้นว่าง = ใช้ทั้งคอร์ส)
                      <input id="asgChapterInp" list="asgChapList" value="${esc(a.chapter || '')}" placeholder="เช่น บทที่ 1 เซลล์ (หรือเว้นว่าง)" />
                      <datalist id="asgChapList">${courseChapters.map((ch) => `<option value="${esc(ch)}"></option>`).join('')}</datalist>
                    </label>
                  </div>`
                : a.target_type === 'group'
                ? `<div style="display:grid;gap:8px">
                    ${
                      filteredGroups.length
                        ? `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px;max-height:240px;overflow-y:auto;padding-right:2px">${filteredGroups
                            .map((g) => {
                              const on = (a.target_ids || []).includes(g.id);
                              const tLbl = resolveTutorLabel(g.tutorId, g.tutorName);
                              const memPreview = (g.members || []).map((m) => m.nickname || m.name).slice(0, 5).join(', ');
                              return `<button type="button" data-asg-tpick="${esc(g.id)}" data-asg-tlbl="${esc(g.name)}" style="text-align:left;padding:10px 12px;border-radius:13px;border:1.5px solid ${on ? '#5f3ad6' : '#e4dcf9'};background:${on ? '#f1ebff' : '#fff'};cursor:pointer;display:grid;gap:4px;font-family:inherit">
                                <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
                                  <strong style="font-size:13.5px;color:#22164a">${on ? '✓ ' : ''}${esc(g.name)}</strong>
                                  <span class="exa30-pill ${on ? 'is-ok' : ''}">${g.members?.length || 0} คน</span>
                                </div>
                                ${tLbl || g.course ? `<small style="font-size:11.5px;color:#5d4d8c">${esc([tLbl, g.course].filter(Boolean).join(' · '))}</small>` : ''}
                                ${memPreview ? `<small style="font-size:11.5px;color:#786f99">สมาชิก: ${esc(memPreview)}${(g.members?.length || 0) > 5 ? ` +${g.members.length - 5}` : ''}</small>` : ''}
                              </button>`;
                            })
                            .join('')}</div>`
                        : '<div style="padding:12px;border-radius:12px;background:#fff;border:1px dashed #d8cef6;color:#6f6593;font-size:12.5px">ไม่พบคลาสกลุ่มของติวเตอร์ที่เลือก (กด <b>↻ โหลดรายชื่อคลาสล่าสุด</b> หรือตรวจสอบในแท็บลงเวลาเรียนกลุ่ม)</div>'
                    }
                    ${(a.target_labels || []).length ? `<div style="font-size:12px;color:#047857;font-weight:750">✓ เลือกกลุ่มแล้ว: ${esc(a.target_labels.join(', '))}</div>` : ''}
                  </div>`
                : `<div style="display:grid;gap:8px">
                    <div style="display:flex;gap:7px;align-items:center;flex-wrap:wrap">
                      <input type="search" id="asgStuSearch" value="${esc(asgStudentSearch)}" placeholder="🔍 ค้นหาชื่อนักเรียน ชื่อเล่น หรือชื่อคอร์ส…" style="flex:1;min-width:190px;padding:8px 11px;border-radius:11px;border:1px solid #dcd3f4;font:500 13px 'IBM Plex Sans Thai',sans-serif" />
                      <button type="button" class="exa30-btn" id="asgSelAllStu" style="padding:6px 10px;font-size:11.5px">เลือกทั้งหมด (${filteredStudents.length})</button>
                      <button type="button" class="exa30-btn is-danger" id="asgClrStu" style="padding:6px 10px;font-size:11.5px">ล้างที่เลือก</button>
                    </div>
                    ${
                      filteredStudents.length
                        ? `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:7px;max-height:240px;overflow-y:auto;padding-right:2px">${filteredStudents
                            .map((s) => {
                              const on = (a.target_ids || []).includes(s.id);
                              const lbl = s.nickname ? `${s.name} (${s.nickname})` : s.name;
                              const tLbl = (s.tutorNames || []).join(', ') || (s.tutorIds || []).map((id) => tutorNameById.get(id)).filter(Boolean).join(', ');
                              const cLbl = (s.courses || []).slice(0, 2).join(', ');
                              return `<button type="button" data-asg-tpick="${esc(s.id)}" data-asg-tlbl="${esc(lbl)}" style="text-align:left;padding:9px 11px;border-radius:12px;border:1.5px solid ${on ? '#5f3ad6' : '#e4dcf9'};background:${on ? '#f1ebff' : '#fff'};cursor:pointer;display:grid;gap:3px;font-family:inherit">
                                <div style="display:flex;align-items:center;justify-content:space-between;gap:5px">
                                  <strong style="font-size:13px;color:#22164a">${on ? '✓ ' : ''}${esc(lbl)}</strong>
                                  ${s.line_linked ? '<span class="exa30-pill is-ok" style="font-size:10px;padding:2px 6px">LINE ✓</span>' : ''}
                                </div>
                                ${cLbl ? `<small style="font-size:11.5px;color:#5a4d84">${esc(cLbl)}</small>` : ''}
                                ${tLbl ? `<small style="font-size:11px;color:#7e759e">ผู้สอน: ${esc(tLbl)}</small>` : ''}
                              </button>`;
                            })
                            .join('')}</div>`
                        : '<div style="padding:12px;border-radius:12px;background:#fff;border:1px dashed #d8cef6;color:#6f6593;font-size:12.5px">ไม่พบนักเรียนในคลาสของติวเตอร์ที่เลือก (กด <b>↻ โหลดรายชื่อคลาสล่าสุด</b>)</div>'
                    }
                    ${(a.target_labels || []).length ? `<div style="font-size:12px;color:#047857;font-weight:750">✓ เลือกนักเรียนแล้ว ${a.target_ids.length} คน: ${esc(a.target_labels.slice(0, 8).join(', '))}${a.target_labels.length > 8 ? ` +${a.target_labels.length - 8} คน` : ''}</div>` : ''}
                  </div>`
            }
          </div>

          <!-- STEP 2: Group Distribution Mode (BOTH!) -->
          <div style="padding:14px;border-radius:16px;background:#faf8ff;border:1px solid #e7e0fa;display:grid;gap:9px">
            <strong style="font-size:13.5px;color:#352180">2) รูปแบบการแจกข้อสอบในคลาส / กลุ่ม</strong>
            <div class="exa30-grid2">
              <button type="button" class="exa30-btn ${a.group_mode !== 'shuffle_unique' ? 'is-primary' : ''}" data-asg-gm="same" style="padding:12px;justify-content:flex-start;text-align:left;height:auto">
                <div>
                  <b>📄 เด็กทุกคนได้โจทย์ชุดเดียวกัน</b>
                  <small style="display:block;font-weight:500;opacity:.85;margin-top:2px">สะดวกเวลาเปิดเฉลยพร้อมกันในคาบเรียน</small>
                </div>
              </button>
              <button type="button" class="exa30-btn ${a.group_mode === 'shuffle_unique' ? 'is-primary' : ''}" data-asg-gm="shuffle_unique" style="padding:12px;justify-content:flex-start;text-align:left;height:auto">
                <div>
                  <b>🎲 สุ่มข้อไม่ซ้ำกันแต่ละคน (กันลอก)</b>
                  <small style="display:block;font-weight:500;opacity:.85;margin-top:2px">ระบบสุ่มข้อและสลับลำดับเฉพาะรายบุคคลอัตโนมัติ</small>
                </div>
              </button>
            </div>
          </div>

          <!-- STEP 3: Question Selection Mode -->
          <div style="padding:14px;border-radius:16px;background:#faf8ff;border:1px solid #e7e0fa;display:grid;gap:10px">
            <strong style="font-size:13.5px;color:#352180">3) เลือกเรื่อง &amp; ข้อสอบอย่างอิสระ</strong>
            <div style="display:flex;gap:7px;flex-wrap:wrap">
              <button type="button" class="exa30-btn ${a.selection_mode === 'formula' ? 'is-primary' : ''}" data-asg-sm="formula">🎲 เลือกเรื่อง/บท &amp; ระบุจำนวนข้อ</button>
              <button type="button" class="exa30-btn ${a.selection_mode === 'pick' ? 'is-primary' : ''}" data-asg-sm="pick">🎯 หยิบเองทีละข้อข้ามชุด (${selKeys.size} ข้อ)</button>
              <button type="button" class="exa30-btn ${a.selection_mode === 'full_set' ? 'is-primary' : ''}" data-asg-sm="full_set">📚 ใช้ทั้งชุดข้อสอบ</button>
            </div>

            ${
              a.selection_mode === 'pick'
                ? `<div style="display:grid;gap:8px">
                    <label class="exa30-f">เลือกดูข้อสอบจากชุดในคลัง (หยิบผสมข้ามหลายชุดได้!)
                      <select id="asgPickerSet">
                        ${sets.map((s) => `<option value="${esc(s.id)}" ${pickerSetId === s.id ? 'selected' : ''}>${esc(s.title)} (${s.question_count} ข้อ)</option>`).join('')}
                      </select>
                    </label>
                    <div style="display:flex;justify-content:space-between;align-items:center;font-size:12.5px">
                      <span style="color:#4b2cb8;font-weight:750">เลือกไว้แล้ว ${selKeys.size} ข้อ</span>
                      <div style="display:flex;gap:6px">
                        <button type="button" class="exa30-btn" id="asgPickAll10" style="padding:4px 9px;font-size:11.5px">+ เลือก 10 ข้อแรก</button>
                        <button type="button" class="exa30-btn is-danger" id="asgPickClear" style="padding:4px 9px;font-size:11.5px">ล้างที่เลือก</button>
                      </div>
                    </div>
                    <div class="exa30-qpick-list">
                      ${
                        pickerQs.length
                          ? pickerQs
                              .map((q) => {
                                const k = `${pickerSetId}:${q.q_no}`;
                                const on = selKeys.has(k);
                                return `<label class="exa30-qpick-row ${on ? 'is-on' : ''}">
                                  <input type="checkbox" data-asg-q="${esc(k)}" ${on ? 'checked' : ''} style="accent-color:#6946dc;margin-top:2px" />
                                  <span><b>ข้อ ${q.q_no}.</b> ${esc(String(q.question || '').slice(0, 140))}</span>
                                </label>`;
                              })
                              .join('')
                          : '<div style="padding:12px;color:#736a96;font-size:13px">กำลังโหลดข้อสอบในชุดนี้…</div>'
                      }
                    </div>
                  </div>`
                : a.selection_mode === 'full_set'
                ? `<label class="exa30-f">เลือกชุดข้อสอบที่ต้องการมอบหมายทั้งชุด
                    <select id="asgFullSetSel">
                      ${sets.map((s) => `<option value="${esc(s.id)}" ${pickedSetIds.has(String(s.id)) ? 'selected' : ''}>${esc(s.title)} (${s.question_count} ข้อ)</option>`).join('')}
                    </select>
                  </label>`
                : `<div style="display:grid;gap:10px">
                    <div style="font-size:12.5px;font-weight:700;color:#4a3d78">ติ๊กเลือกบท / ชุดข้อสอบที่ต้องการผสม (ไม่ติ๊ก = คละทุกเรื่องในคลัง):</div>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;max-height:150px;overflow-y:auto">
                      ${sets
                        .map((s) => {
                          const on = pickedSetIds.has(String(s.id));
                          return `<button type="button" class="exa30-btn ${on ? 'is-primary' : ''}" data-asg-fset="${esc(s.id)}" style="padding:6px 10px;font-size:12px">${on ? '✓ ' : ''}${esc(s.title)} (${s.question_count})</button>`;
                        })
                        .join('')}
                    </div>
                    ${
                      allYears.length
                        ? `<div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center">
                            <span style="font-size:12px;font-weight:700;color:#5b4f85">กรองปี พ.ศ. (ไม่บังคับ):</span>
                            ${allYears
                              .slice(0, 14)
                              .map((y) => {
                                const on = pickedYears.has(y);
                                return `<button type="button" class="exa30-btn ${on ? 'is-primary' : ''}" data-asg-fyr="${esc(y)}" style="padding:4px 9px;font-size:11.5px">${on ? '✓ ' : ''}${esc(y)}</button>`;
                              })
                              .join('')}
                          </div>`
                        : ''
                    }
                    <div class="exa30-grid2">
                      <label class="exa30-f">จำนวนข้อที่มอบหมาย
                        <input id="asgCountInp" type="number" min="1" max="100" value="${Number(a.formula?.count || a.question_count || 10)}" />
                      </label>
                      <div style="display:flex;gap:5px;align-items:flex-end;flex-wrap:wrap">
                        ${[5, 10, 15, 20, 30].map((n) => `<button type="button" class="exa30-btn" data-asg-qcnt="${n}" style="padding:8px 10px">${n} ข้อ</button>`).join('')}
                      </div>
                    </div>
                  </div>`
            }
          </div>

          <!-- STEP 4: Timing & Rules -->
          <div class="exa30-grid3">
            <label class="exa30-f">เวลาทำข้อสอบ (นาที · 0 = ไม่จำกัด)
              <input id="asgDur" type="number" min="0" max="240" value="${Number(a.duration_minutes ?? 20)}" />
            </label>
            <label class="exa30-f">เกณฑ์ผ่าน (%)
              <input id="asgPassPct" type="number" min="0" max="100" value="${Number(a.pass_percent ?? 60)}" />
            </label>
            <label class="exa30-f">โหมดเฉลย
              <select id="asgInstant">
                <option value="0" ${!a.instant_mode ? 'selected' : ''}>สอบจริง (ส่งแล้วค่อยดูเฉลย)</option>
                <option value="1" ${a.instant_mode ? 'selected' : ''}>ฝึกฝน (เฉลยทันทีทีละข้อ)</option>
              </select>
            </label>
          </div>

          <label style="display:inline-flex;align-items:center;gap:7px;font-size:13px;font-weight:700;color:#3d2f6b;cursor:pointer">
            <input type="checkbox" id="asgRetry" ${a.allow_retry !== false ? 'checked' : ''} style="accent-color:#6946dc" />
            อนุญาตให้นักเรียนทำซ้ำเพื่อปรับปรุงคะแนนได้
          </label>

          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="exa30-btn is-primary" id="asgSaveBtn" style="flex:1;padding:12px;font-size:14px">💾 บันทึกและสร้างใบงานข้อสอบ</button>
          </div>
        </div>
      `;

      const syncBasicFields = () => {
        a.title = host.querySelector('#asgTitle')?.value || a.title;
        a.due_at = host.querySelector('#asgDue')?.value || '';
        a.note = host.querySelector('#asgNote')?.value || '';
        a.duration_minutes = Number(host.querySelector('#asgDur')?.value ?? a.duration_minutes ?? 20);
        a.pass_percent = Number(host.querySelector('#asgPassPct')?.value ?? a.pass_percent ?? 60);
        a.instant_mode = host.querySelector('#asgInstant')?.value === '1';
        a.allow_retry = !!host.querySelector('#asgRetry')?.checked;
        if (host.querySelector('#asgCountInp')) {
          a.formula = { ...(a.formula || {}), count: Number(host.querySelector('#asgCountInp').value || 10) };
        }
        if (host.querySelector('#asgChapterInp')) a.chapter = host.querySelector('#asgChapterInp').value || '';
        if (host.querySelector('#asgCustomTargets')) {
          const txt = host.querySelector('#asgCustomTargets').value.trim();
          if (txt) a.target_labels = txt.split(',').map((x) => x.trim()).filter(Boolean);
        }
      };

      host.querySelector('#asgBackList').onclick = () => { editingAsg = null; rerender(); };
      host.querySelector('#asgReloadRoster')?.addEventListener('click', async () => {
        syncBasicFields();
        await loadRoster(sb, true);
        renderAssignmentsTab(ctx);
      });
      host.querySelectorAll('[data-asg-tf]').forEach((b) => {
        b.onclick = () => { syncBasicFields(); asgTutorFilter = b.dataset.asgTf; renderAssignmentsTab(ctx); };
      });
      const stuSearchEl = host.querySelector('#asgStuSearch');
      if (stuSearchEl) {
        stuSearchEl.oninput = (ev) => {
          syncBasicFields();
          asgStudentSearch = ev.target.value;
          renderAssignmentsTab(ctx);
          const inp = host.querySelector('#asgStuSearch');
          inp?.focus();
          inp?.setSelectionRange(inp.value.length, inp.value.length);
        };
      }
      host.querySelector('#asgSelAllStu')?.addEventListener('click', () => {
        syncBasicFields();
        a.target_ids = filteredStudents.map((s) => s.id);
        a.target_labels = filteredStudents.map((s) => (s.nickname ? `${s.name} (${s.nickname})` : s.name));
        renderAssignmentsTab(ctx);
      });
      host.querySelector('#asgClrStu')?.addEventListener('click', () => {
        syncBasicFields();
        a.target_ids = [];
        a.target_labels = [];
        renderAssignmentsTab(ctx);
      });
      host.querySelectorAll('[data-asg-tt]').forEach((b) => {
        b.onclick = () => {
          syncBasicFields();
          if (a.target_type !== b.dataset.asgTt) {
            a.target_ids = [];
            a.target_labels = [];
          }
          a.target_type = b.dataset.asgTt;
          renderAssignmentsTab(ctx);
        };
      });
      host.querySelectorAll('[data-asg-gm]').forEach((b) => {
        b.onclick = () => { syncBasicFields(); a.group_mode = b.dataset.asgGm; renderAssignmentsTab(ctx); };
      });
      host.querySelectorAll('[data-asg-sm]').forEach((b) => {
        b.onclick = async () => {
          syncBasicFields();
          a.selection_mode = b.dataset.asgSm;
          if (a.selection_mode === 'pick' && sets.length && !pickerQs.length) {
            pickerSetId = pickerSetId || sets[0].id;
            renderAssignmentsTab(ctx);
            try {
              const r = await examFetch(`/api/exam/admin/bank-questions?exam_id=${encodeURIComponent(pickerSetId)}`);
              pickerQs = r.questions || [];
            } catch { pickerQs = []; }
          }
          renderAssignmentsTab(ctx);
        };
      });
      host.querySelector('#asgCourseSel')?.addEventListener('change', (ev) => {
        syncBasicFields();
        a.course_id = ev.target.value;
        const found = (videoCourses || []).find((c) => String(c.id) === String(a.course_id));
        a.course_title = found ? found.title || found.name : '';
        a.target_ids = a.course_id ? [a.course_id] : [];
        a.target_labels = a.course_title ? [a.course_title] : [];
        renderAssignmentsTab(ctx);
      });
      host.querySelectorAll('[data-asg-tpick]').forEach((b) => {
        b.onclick = () => {
          syncBasicFields();
          const id = b.dataset.asgTpick;
          const lbl = b.dataset.asgTlbl;
          a.target_ids = a.target_ids || [];
          a.target_labels = a.target_labels || [];
          const idx = a.target_ids.indexOf(id);
          if (idx >= 0) { a.target_ids.splice(idx, 1); a.target_labels = a.target_labels.filter((x) => x !== lbl); }
          else { a.target_ids.push(id); if (!a.target_labels.includes(lbl)) a.target_labels.push(lbl); }
          renderAssignmentsTab(ctx);
        };
      });
      host.querySelectorAll('[data-asg-fset]').forEach((b) => {
        b.onclick = () => {
          syncBasicFields();
          const id = b.dataset.asgFset;
          const list = new Set((a.formula?.exam_ids || []).map(String));
          if (list.has(id)) list.delete(id); else list.add(id);
          a.formula = { ...(a.formula || {}), exam_ids: [...list] };
          renderAssignmentsTab(ctx);
        };
      });
      host.querySelectorAll('[data-asg-fyr]').forEach((b) => {
        b.onclick = () => {
          syncBasicFields();
          const y = b.dataset.asgFyr;
          const list = new Set((a.formula?.years || []).map(String));
          if (list.has(y)) list.delete(y); else list.add(y);
          a.formula = { ...(a.formula || {}), years: [...list] };
          renderAssignmentsTab(ctx);
        };
      });
      host.querySelectorAll('[data-asg-qcnt]').forEach((b) => {
        b.onclick = () => {
          const inp = host.querySelector('#asgCountInp');
          if (inp) inp.value = b.dataset.asgQcnt;
        };
      });
      host.querySelector('#asgPickerSet')?.addEventListener('change', async (ev) => {
        syncBasicFields();
        pickerSetId = ev.target.value;
        pickerQs = [];
        renderAssignmentsTab(ctx);
        try {
          const r = await examFetch(`/api/exam/admin/bank-questions?exam_id=${encodeURIComponent(pickerSetId)}`);
          pickerQs = r.questions || [];
        } catch { pickerQs = []; }
        renderAssignmentsTab(ctx);
      });
      host.querySelectorAll('[data-asg-q]').forEach((cb) => {
        cb.onchange = () => {
          const [eid, qno] = cb.dataset.asgQ.split(':');
          a.selected_items = (a.selected_items || []).filter((x) => !(String(x.exam_id) === eid && Number(x.q_no) === Number(qno)));
          if (cb.checked) a.selected_items.push({ exam_id: eid, q_no: Number(qno) });
          syncBasicFields();
          renderAssignmentsTab(ctx);
        };
      });
      host.querySelector('#asgPickAll10')?.addEventListener('click', () => {
        a.selected_items = a.selected_items || [];
        pickerQs.slice(0, 10).forEach((q) => {
          if (!a.selected_items.some((x) => x.exam_id === pickerSetId && Number(x.q_no) === Number(q.q_no))) {
            a.selected_items.push({ exam_id: pickerSetId, q_no: Number(q.q_no) });
          }
        });
        syncBasicFields();
        renderAssignmentsTab(ctx);
      });
      host.querySelector('#asgPickClear')?.addEventListener('click', () => {
        a.selected_items = [];
        syncBasicFields();
        renderAssignmentsTab(ctx);
      });

      host.querySelector('#asgSaveBtn').onclick = async () => {
        syncBasicFields();
        if (!String(a.title || '').trim()) {
          subMsg = 'กรุณาตั้งชื่อการบ้านก่อนบันทึกครับ'; subErr = true;
          return renderAssignmentsTab(ctx);
        }
        if (a.target_type === 'course' && !String(a.course_id || '').trim()) {
          subMsg = 'กรุณาเลือกคอร์สวิดีโอก่อนบันทึกครับ'; subErr = true;
          return renderAssignmentsTab(ctx);
        }
        if (a.selection_mode === 'full_set') {
          const fsId = host.querySelector('#asgFullSetSel')?.value || sets[0]?.id || '';
          const fsObj = sets.find((s) => s.id === fsId);
          a.formula = { exam_ids: fsId ? [fsId] : [], years: [], count: fsObj?.question_count || 30 };
          a.question_count = fsObj?.question_count || 30;
        } else if (a.selection_mode === 'pick') {
          if (!(a.selected_items || []).length) {
            subMsg = 'กรุณาติ๊กเลือกข้อสอบอย่างน้อย 1 ข้อครับ'; subErr = true;
            return renderAssignmentsTab(ctx);
          }
          a.question_count = a.selected_items.length;
        } else {
          a.question_count = Number(a.formula?.count || 10);
        }
        try {
          await examFetch('/api/exam/admin/assignments', {
            method: 'POST',
            body: JSON.stringify({
              ...a,
              tutor_id: staffProfile?.tutor_id || '',
              tutor_name: staffProfile?.tutor_name || 'ครูพี่อาร์'
            })
          });
          editingAsg = null;
          subMsg = '✓ บันทึกและมอบหมายการบ้านข้อสอบเรียบร้อยแล้ว! (กดส่งแจ้งเตือน LINE หรือดูในหน้าสมาชิกได้เลย)';
          subErr = false;
          await loadAssignments(examFetch);
          rerender();
        } catch (err) {
          subMsg = err.message; subErr = true;
          renderAssignmentsTab(ctx);
        }
      };
      return;
    }

    // Main Assignments List View
    const lineCardHtml = lineModalData
      ? `<div class="exa30-card" style="background:linear-gradient(135deg,#ecfdf5,#f0fdf9);border-color:#86efac">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <strong style="color:#065f46">📲 ข้อความแจ้งเตือนการบ้านสำหรับส่ง LINE</strong>
            <button type="button" class="exa30-btn" id="asgCloseLineBox" style="padding:5px 10px">ปิด</button>
          </div>
          <small style="color:#047857">${esc(lineModalData.note || '')}</small>
          <textarea id="asgLineTxt" rows="6" style="width:100%;padding:10px;border-radius:12px;border:1px solid #a7f3d0;font:500 13px/1.55 'IBM Plex Sans Thai',sans-serif;background:#fff">${esc(lineModalData.message)}</textarea>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="exa30-btn is-primary" id="asgCopyLineTxt">📋 คัดลอกข้อความส่งเข้า LINE กลุ่ม</button>
            <a class="exa30-btn" href="${esc(lineModalData.link)}" target="_blank">👁️ เปิดลิงก์ข้อสอบนี้ →</a>
          </div>
        </div>`
      : '';

    const listHtml = assignments.length
      ? assignments
          .map((a) => {
            const targetPill =
              a.target_type === 'course'
                ? `🎬 คอร์ส: ${a.course_title || 'วิดีโอคอร์ส'}${a.chapter ? ' · ' + a.chapter : ''}`
                : a.target_type === 'group'
                ? `👥 กลุ่ม: ${(a.target_labels || []).join(', ') || 'คลาสกลุ่ม'}`
                : `👤 นักเรียน: ${(a.target_labels || []).join(', ') || 'มอบหมายรายคน / ลิงก์'}`;
            const directLink = `../exam/index.html?assign=${encodeURIComponent(a.id)}`;
            return `
              <div class="exa30-row" style="align-items:flex-start">
                <div style="min-width:0;flex:1 1 300px;display:grid;gap:5px">
                  <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
                    <strong style="font-size:15px;color:#221842">${esc(a.title)}</strong>
                    <span class="exa30-pill">${a.group_mode === 'shuffle_unique' ? '🎲 สุ่มไม่ซ้ำกัน' : '📄 โจทย์ชุดเดียวกัน'}</span>
                    <span class="exa30-pill is-ok">${a.question_count} ข้อ</span>
                    ${a.due_at ? `<span class="exa30-pill is-warn">📅 ส่งภายใน ${esc(a.due_at)}</span>` : ''}
                  </div>
                  <div style="font-size:12.5px;color:#554880">${esc(targetPill)} · ⏱ ${a.duration_minutes ? a.duration_minutes + ' นาที' : 'ไม่จับเวลา'} · ส่งแล้ว <b>${a.submission_count || 0}</b> ครั้ง${a.submission_count ? ` (เฉลี่ย ${a.avg_percent}%)` : ''}</div>
                  ${a.note ? `<small style="color:#6d6391">💬 ${esc(a.note)}</small>` : ''}
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap">
                  <button type="button" class="exa30-btn is-primary" data-asg-line="${esc(a.id)}">📲 แจ้งเตือน LINE</button>
                  <button type="button" class="exa30-btn" data-asg-score="${esc(a.id)}">📊 ผลส่งงาน (${a.submission_count || 0})</button>
                  <button type="button" class="exa30-btn" data-asg-copy="${esc(a.id)}">🔗 ลิงก์</button>
                  <a class="exa30-btn" href="${directLink}" target="_blank">👁️ ลองทำ</a>
                  <button type="button" class="exa30-btn" data-asg-edit="${esc(a.id)}">✏️ แก้ไข</button>
                  <button type="button" class="exa30-btn is-danger" data-asg-del="${esc(a.id)}">ลบ</button>
                </div>
              </div>`;
          })
          .join('')
      : '<div style="text-align:center;color:#736a96;padding:24px">ยังไม่มีใบงานการบ้านข้อสอบ — กดปุ่ม <b>“+ มอบหมายการบ้านข้อสอบ”</b> ด้านบนเพื่อสร้างใบงานแรกได้เลยครับ!</div>';

    host.innerHTML = `
      ${toastHtml}
      ${lineCardHtml}
      <div class="exa30-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
          <div>
            <strong style="font-size:16px;color:#221842">📋 มอบหมายการบ้านข้อสอบ (${assignments.length} ใบงาน)</strong>
            <small style="display:block;color:#6c628d">สั่งการบ้านให้เด็กเรียนเดี่ยว คลาสกลุ่ม หรือผูกกับคอร์สวิดีโอ · เลือกโจทย์ชุดเดียวกันหรือสุ่มไม่ซ้ำกัน + แจ้งเตือน LINE</small>
          </div>
          <button type="button" class="exa30-btn is-primary" id="asgCreateBtn">+ มอบหมายการบ้านข้อสอบ</button>
        </div>
        ${listHtml}
      </div>
    `;

    host.querySelector('#asgCloseLineBox')?.addEventListener('click', () => { lineModalData = null; renderAssignmentsTab(ctx); });
    host.querySelector('#asgCopyLineTxt')?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(host.querySelector('#asgLineTxt')?.value || '');
        subMsg = '✓ คัดลอกข้อความพร้อมลิงก์ส่ง LINE เรียบร้อยแล้ว!'; subErr = false;
        renderAssignmentsTab(ctx);
      } catch {}
    });
    host.querySelector('#asgCreateBtn').onclick = async () => {
      subMsg = '';
      if (!rosterStudents.length && !rosterGroups.length) {
        await loadRoster(sb, true);
      }
      editingAsg = {
        title: '',
        note: '',
        target_type: 'group',
        target_ids: [],
        target_labels: [],
        course_id: '',
        course_title: '',
        chapter: '',
        selection_mode: 'formula',
        group_mode: 'same',
        selected_items: [],
        formula: { exam_ids: [], years: [], count: 10 },
        duration_minutes: 20,
        pass_percent: 60,
        instant_mode: false,
        allow_retry: true,
        due_at: ''
      };
      renderAssignmentsTab(ctx);
    };
    host.querySelectorAll('[data-asg-edit]').forEach((b) => {
      b.onclick = async () => {
        if (!rosterStudents.length && !rosterGroups.length) {
          await loadRoster(sb, true);
        }
        const found = assignments.find((x) => x.id === b.dataset.asgEdit);
        if (found) { editingAsg = JSON.parse(JSON.stringify(found)); renderAssignmentsTab(ctx); }
      };
    });
    host.querySelectorAll('[data-asg-del]').forEach((b) => {
      b.onclick = async () => {
        if (!confirm('ลบใบงานการบ้านข้อสอบนี้?')) return;
        await examFetch(`/api/exam/admin/assignments?id=${encodeURIComponent(b.dataset.asgDel)}`, { method: 'DELETE' });
        await loadAssignments(examFetch);
        subMsg = 'ลบใบงานเรียบร้อยแล้ว'; subErr = false;
        rerender();
      };
    });
    host.querySelectorAll('[data-asg-copy]').forEach((b) => {
      b.onclick = async () => {
        const url = `${location.origin}/exam/index.html?assign=${encodeURIComponent(b.dataset.asgCopy)}`;
        try { await navigator.clipboard.writeText(url); } catch {}
        subMsg = `✓ คัดลอกลิงก์การบ้านแล้ว: ${url}`; subErr = false;
        renderAssignmentsTab(ctx);
      };
    });
    host.querySelectorAll('[data-asg-score]').forEach((b) => {
      b.onclick = async () => {
        try {
          scoreboardData = await examFetch(`/api/exam/admin/assignments/detail?id=${encodeURIComponent(b.dataset.asgScore)}`);
          renderAssignmentsTab(ctx);
        } catch (err) {
          subMsg = err.message; subErr = true;
          renderAssignmentsTab(ctx);
        }
      };
    });
    host.querySelectorAll('[data-asg-line]').forEach((b) => {
      b.onclick = async () => {
        try {
          const res = await examFetch('/api/exam/admin/assignments/notify-line', {
            method: 'POST',
            body: JSON.stringify({ assignment_id: b.dataset.asgLine, origin: location.origin })
          });
          // Also attempt live Supabase LINE push when not on localhost
          let extraNote = res.note || '';
          if (!window.BIOARE_LOCAL_MODE && sb) {
            try {
              const { data } = await sb.functions.invoke('bioare-notify', {
                body: { action: 'push-assignment', assignmentId: b.dataset.asgLine, message: res.line_message }
              });
              if (data?.delivered) extraNote = '✓ ส่งเข้า LINE สำเร็จแล้ว!';
            } catch {}
          }
          lineModalData = { message: res.line_message, link: res.link, note: extraNote };
          renderAssignmentsTab(ctx);
        } catch (err) {
          subMsg = err.message; subErr = true;
          renderAssignmentsTab(ctx);
        }
      };
    });
  }

  /* ==========================================================================
     2. EXAM PASS ฿49/MO + ACTIVE COURSE POLICY + FREE/DISCOUNT CODES TAB
     ========================================================================== */
  function renderPassAdminTab(ctx) {
    const { host, videoCourses, examFetch, rerender } = ctx;
    const toastHtml = subMsg ? `<div class="exa30-toast ${subErr ? 'is-err' : ''}">${esc(subMsg)}</div>` : '';
    if (!passData || passData.error) {
      host.innerHTML = `${toastHtml}<div class="exa30-card"><div class="exa30-toast is-err">โหลดข้อมูล Exam Pass ไม่สำเร็จ: ${esc(passData?.error || 'ไม่สามารถเชื่อมต่อระบบแพ็กเกจสมาชิกได้ กรุณาตรวจสอบการอัปเดต Cloudflare Worker')}</div></div>`;
      return;
    }

    const cfg = passData.config || {};
    const codes = passData.codes || [];
    const orders = passData.orders || [];
    const passes = passData.passes || [];
    const pendingOrders = orders.filter((o) => o.status === 'pending');
    const coursePolicies = cfg.course_policies || {};

    host.innerHTML = `
      ${toastHtml}

      <!-- CARD 1: Pricing & Active Course Policy -->
      <div class="exa30-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
          <div>
            <strong style="font-size:16px;color:#221842">💎 ตั้งค่าแพ็กเกจ Exam Pass &amp; สิทธิ์นักเรียนคอร์สปัจจุบัน</strong>
            <small style="display:block;color:#6c628d">กำหนดราคารายเดือน ฿49 / รายปี ฿290, เวลาจำกัด QR PromptPay และสิทธิ์ฟรีสำหรับนักเรียนคอร์สที่ยังไม่หมดอายุ</small>
          </div>
          <label style="display:inline-flex;align-items:center;gap:8px;padding:7px 12px;border-radius:999px;background:${cfg.require_pass_for_bank ? '#ecfdf5' : '#fef3c7'};border:1px solid ${cfg.require_pass_for_bank ? '#86efac' : '#fde68a'};font-size:12.5px;font-weight:800;color:${cfg.require_pass_for_bank ? '#065f46' : '#92400e'};cursor:pointer">
            <input type="checkbox" id="epCfgPaywall" ${cfg.require_pass_for_bank ? 'checked' : ''} style="accent-color:#059669" />
            ${cfg.require_pass_for_bank ? '🔒 เปิดเก็บค่า Exam Pass (ทดลองฟรี 5 ข้อ)' : '🌍 ปิดเก็บเงินชั่วคราว (เปิดฟรีทุกชุด)'}
          </label>
        </div>

        <div class="exa30-grid3">
          <label class="exa30-f">ราคารายเดือน (บาท / 30 วัน)
            <input id="epCfgPrice" type="number" min="1" value="${Number(cfg.price_thb || 49)}" />
          </label>
          <label class="exa30-f">ราคารายปี (บาท / 365 วัน)
            <input id="epCfgYearlyPrice" type="number" min="1" value="${Number(cfg.price_yearly_thb || 290)}" />
          </label>
          <label class="exa30-f">เวลาจำกัด QR พร้อมเพย์ (นาที)
            <input id="epCfgQrTtl" type="number" min="1" max="60" value="${Number(cfg.qr_ttl_minutes || 10)}" />
          </label>
        </div>
        <div class="exa30-grid2">
          <label class="exa30-f">หมายเลขพร้อมเพย์ (PromptPay ID)
            <input id="epCfgPP" value="${esc(cfg.promptpay_id || '1901001151577')}" />
          </label>
          <label class="exa30-f">ชื่อบัญชีรับเงิน
            <input id="epCfgAcc" value="${esc(cfg.account_name || 'กวดวิชาชีววิทยา อาวริน')}" />
          </label>
        </div>

        <div style="padding:13px 14px;border-radius:16px;background:#faf8ff;border:1px solid #e7e0fa;display:grid;gap:10px">
          <strong style="font-size:13.5px;color:#352180">🎓 นโยบายสิทธิ์ฟรีสำหรับนักเรียนคอร์สปัจจุบัน (ที่ยังไม่หมดอายุ)</strong>
          <div class="exa30-grid3">
            ${[
              ['all', '🌟 ทำได้ฟรีทั้งหมดในคลัง', 'นักเรียนที่มีคอร์สยังไม่หมดอายุ ปลดล็อกข้อสอบทุกชุดฟรีอัตโนมัติ'],
              ['course_chapters', '📘 ฟรีเฉพาะข้อสอบประจำบท', 'ทำข้อสอบท้ายบท/การบ้านของคอร์สฟรี · ถ้าเข้าคลังรวมค่อยใช้ Exam Pass'],
              ['none', '🔒 แยกสิทธิ์ Exam Pass', 'ทุกคนต้องมี Exam Pass หรือรหัสฟรีเพื่อเข้าคลังข้อสอบ']
            ]
              .map(
                ([val, t, desc]) => `
              <label style="padding:11px 12px;border-radius:14px;border:1.5px solid ${cfg.active_course_policy === val ? '#6a46dd' : '#e4dcf9'};background:${cfg.active_course_policy === val ? '#f3efff' : '#fff'};cursor:pointer;display:grid;gap:4px">
                <span style="display:flex;align-items:center;gap:6px;font-size:13px;font-weight:800;color:#241752">
                  <input type="radio" name="epActivePol" value="${val}" ${cfg.active_course_policy === val ? 'checked' : ''} style="accent-color:#6946dc" />
                  ${t}
                </span>
                <small style="font-size:11.8px;color:#665c8c;line-height:1.45">${desc}</small>
              </label>`
              )
              .join('')}
          </div>

          ${
            (videoCourses || []).length
              ? `<details style="margin-top:2px">
                  <summary style="font-size:12.5px;font-weight:750;color:#5131be;cursor:pointer">⚙️ กำหนดสิทธิ์แยกตามรายคอร์สวิดีโอ (${videoCourses.length} คอร์ส)</summary>
                  <div style="display:grid;gap:6px;margin-top:8px">
                    ${videoCourses
                      .map((c) => {
                        const cur = coursePolicies[String(c.id)] || '';
                        return `<div class="exa30-row" style="padding:8px 11px">
                          <span style="font-size:13px;font-weight:700;color:#241752">🎬 ${esc(c.title || c.name)}</span>
                          <select data-ep-cpol="${esc(c.id)}" style="padding:6px 9px;border-radius:9px;border:1px solid #d7cdf6;font:600 12px 'Anuphan',sans-serif">
                            <option value="" ${!cur ? 'selected' : ''}>ใช้นโยบายหลักด้านบน</option>
                            <option value="all" ${cur === 'all' ? 'selected' : ''}>🌟 ฟรีทั้งคลังข้อสอบ</option>
                            <option value="course_chapters" ${cur === 'course_chapters' ? 'selected' : ''}>📘 ฟรีเฉพาะข้อสอบประจำบท</option>
                            <option value="none" ${cur === 'none' ? 'selected' : ''}>🔒 ไม่รวมสิทธิ์ฟรี</option>
                          </select>
                        </div>`;
                      })
                      .join('')}
                  </div>
                </details>`
              : ''
          }
        </div>

        <button type="button" class="exa30-btn is-primary" id="epSaveCfgBtn" style="width:fit-content;padding:10px 18px">💾 บันทึกการตั้งค่า Exam Pass</button>
      </div>

      <!-- CARD 2: Free Access Codes (Custom Days) & Discount Coupons -->
      <div class="exa30-card">
        <div>
          <strong style="font-size:16px;color:#221842">🎟️ ออกรหัสเข้าใช้งานฟรี (กำหนดวันได้) &amp; 🏷️ รหัสส่วนลด</strong>
          <small style="display:block;color:#6c628d">สร้างรหัสแจกฟรี 7/14/30 วัน หรือโค้ดลดราคาเป็นบาท / เปอร์เซ็นต์ (สุ่มทีละหลายรหัสพร้อมกันได้)</small>
        </div>

        <div style="display:flex;gap:7px;flex-wrap:wrap">
          <button type="button" class="exa30-btn ${codeKind === 'free_days' ? 'is-primary' : ''}" data-ck="free_days">🎟️ รหัสเข้าใช้งานฟรี (กำหนดวัน)</button>
          <button type="button" class="exa30-btn ${codeKind === 'discount_fixed' ? 'is-primary' : ''}" data-ck="discount_fixed">🏷️ ส่วนลด (บาท)</button>
          <button type="button" class="exa30-btn ${codeKind === 'discount_pct' ? 'is-primary' : ''}" data-ck="discount_pct">🏷️ ส่วนลด (%)</button>
        </div>

        <div style="padding:14px;border-radius:16px;background:#faf8ff;border:1px solid #e7e0fa;display:grid;gap:10px">
          <div class="exa30-grid3">
            <label class="exa30-f">รหัส (เว้นว่าง = สุ่มอัตโนมัติ)
              <input id="epCodeStr" placeholder="${codeKind === 'free_days' ? 'เช่น FREE7, VIP30' : 'เช่น BIO10, SALE50'}" style="text-transform:uppercase" />
            </label>
            ${
              codeKind === 'free_days'
                ? `<label class="exa30-f">จำนวนวันใช้งานฟรี *
                    <input id="epCodeDays" type="number" min="1" max="3650" value="7" />
                  </label>`
                : `<label class="exa30-f">${codeKind === 'discount_pct' ? 'ลดกี่เปอร์เซ็นต์ (%) *' : 'ลดกี่บาท (฿) *'}
                    <input id="epCodeVal" type="number" min="1" max="${codeKind === 'discount_pct' ? 100 : 999}" value="${codeKind === 'discount_pct' ? 20 : 10}" />
                  </label>`
            }
            <label class="exa30-f">จำนวนรหัสที่สร้าง (1–50)
              <input id="epCodeQty" type="number" min="1" max="50" value="1" />
            </label>
          </div>

          ${
            codeKind === 'free_days'
              ? `<div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center">
                  <span style="font-size:12px;font-weight:700;color:#5c4f86">เลือกวันด่วน:</span>
                  ${[3, 7, 14, 30, 60, 90, 365].map((d) => `<button type="button" class="exa30-btn" data-qdays="${d}" style="padding:4px 9px;font-size:11.5px">${d} วัน</button>`).join('')}
                </div>`
              : ''
          }

          <div class="exa30-grid3">
            <label class="exa30-f">ใช้ได้สูงสุดกี่คน (0 = ไม่จำกัด)
              <input id="epCodeMax" type="number" min="0" value="1" />
            </label>
            <label class="exa30-f">รหัสหมดอายุวันที่ (เว้นว่างได้)
              <input id="epCodeExp" type="date" />
            </label>
            <label class="exa30-f">หมายเหตุ / แคมเปญ
              <input id="epCodeNote" placeholder="เช่น แจกนักเรียนติวสด / โปรปีใหม่" />
            </label>
          </div>

          <button type="button" class="exa30-btn is-primary" id="epCreateCodeBtn" style="width:fit-content;padding:10px 18px">✨ ออกรหัสเลย</button>
        </div>

        <div style="overflow-x:auto">
          <table class="exa30-tbl">
            <thead><tr><th>รหัส</th><th>ประเภท / สิทธิ์</th><th>ใช้ไปแล้ว</th><th>หมดอายุ</th><th>สถานะ</th><th>จัดการ</th></tr></thead>
            <tbody>
              ${
                codes.length
                  ? codes
                      .map((c) => {
                        const benefit =
                          c.kind === 'free_days'
                            ? `🎟️ ฟรี ${c.days} วัน`
                            : c.kind === 'discount_pct'
                            ? `🏷️ ลด ${c.discount_value}%`
                            : `🏷️ ลด ฿${c.discount_value}`;
                        return `
                          <tr>
                            <td><strong style="font-family:monospace;font-size:14px;color:#4a26b5">${esc(c.code)}</strong>${c.note ? `<br><small style="color:#736a96">${esc(c.note)}</small>` : ''}</td>
                            <td><span class="exa30-pill ${c.kind === 'free_days' ? 'is-ok' : ''}">${benefit}</span></td>
                            <td>${c.used_count || 0} / ${c.max_uses || '∞'}</td>
                            <td>${esc(c.expires_at || 'ไม่จำกัด')}</td>
                            <td><span class="exa30-pill ${c.active ? 'is-ok' : 'is-err'}">${c.active ? 'ใช้งานได้' : 'ปิดไว้'}</span></td>
                            <td style="white-space:nowrap">
                              <button type="button" class="exa30-btn" data-copy-code="${esc(c.code)}" style="padding:4px 8px;font-size:11.5px">📋 คัดลอก</button>
                              <button type="button" class="exa30-btn" data-tog-code="${esc(c.id)}" style="padding:4px 8px;font-size:11.5px">${c.active ? 'ปิด' : 'เปิด'}</button>
                              <button type="button" class="exa30-btn is-danger" data-del-code="${esc(c.id)}" style="padding:4px 8px;font-size:11.5px">ลบ</button>
                            </td>
                          </tr>`;
                      })
                      .join('')
                  : '<tr><td colspan="6" style="text-align:center;color:#736a96;padding:16px">ยังไม่มีรหัสในระบบ</td></tr>'
              }
            </tbody>
          </table>
        </div>
      </div>

      <!-- CARD 3: Slip Orders Approval & Active Pass Holders -->
      <div class="exa30-card">
        <strong style="font-size:16px;color:#221842">🧾 รายการแจ้งโอน Exam Pass (${pendingOrders.length} รออนุมัติ · ทั้งหมด ${orders.length})</strong>
        ${
          orders.length
            ? orders
                .map(
                  (o) => `
              <div class="exa30-row" style="align-items:flex-start">
                <div style="display:flex;gap:12px;align-items:flex-start;min-width:0;flex:1 1 280px">
                  ${
                    o.slip_data_url
                      ? `<a href="${esc(o.slip_data_url)}" target="_blank" title="คลิกดูสลิปเต็ม"><img src="${esc(o.slip_data_url)}" style="width:56px;height:72px;object-fit:cover;border-radius:10px;border:1px solid #dfd7fa" /></a>`
                      : '<div style="width:56px;height:56px;border-radius:10px;background:#efeaff;display:grid;place-items:center;font-size:20px;flex:none">🧾</div>'
                  }
                  <div style="min-width:0;display:grid;gap:3px">
                    <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
                      <b>${esc(o.user_name || o.user_email || 'นักเรียน')}</b>
                      <span class="exa30-pill ${o.status === 'approved' ? 'is-ok' : o.status === 'rejected' ? 'is-err' : 'is-warn'}">${o.status === 'approved' ? '✓ อนุมัติแล้ว' : o.status === 'rejected' ? '✕ ปฏิเสธ' : '⏳ รอตรวจสลิป'}</span>
                      <span class="exa30-pill">฿${o.final_price} / ${o.duration_days || 30} วัน</span>
                      ${o.coupon_code ? `<span class="exa30-pill is-ok">🏷️ ${esc(o.coupon_code)}</span>` : ''}
                    </div>
                    <small style="color:#6f6593">${esc(o.user_email || '')} · ${esc((o.created_at || '').slice(0, 16).replace('T', ' '))}${o.note ? ' · ' + esc(o.note) : ''}</small>
                  </div>
                </div>
                ${
                  o.status === 'pending'
                    ? `<div style="display:flex;gap:6px;flex-wrap:wrap">
                        <button type="button" class="exa30-btn is-primary" data-ord-ok="${esc(o.id)}">✓ อนุมัติเปิดสิทธิ์ ${o.duration_days || 30} วัน</button>
                        <button type="button" class="exa30-btn is-danger" data-ord-no="${esc(o.id)}">✕ ปฏิเสธ</button>
                      </div>`
                    : ''
                }
              </div>`
                )
                .join('')
            : '<div style="text-align:center;color:#736a96;padding:16px">ยังไม่มีรายการแจ้งโอนเงิน — ลองกดสมัคร Exam Pass ฿49 จากหน้าคลังข้อสอบเพื่อทดสอบได้เลย!</div>'
        }
      </div>

      <div class="exa30-card">
        <strong style="font-size:16px;color:#221842">👑 ผู้ถือสิทธิ์ Exam Pass ปัจจุบัน (${passes.length} คน)</strong>
        ${
          passes.length
            ? `<table class="exa30-tbl">
                <thead><tr><th>นักเรียน</th><th>แหล่งสิทธิ์</th><th>เหลือวัน</th><th>หมดอายุ</th><th>จัดการ</th></tr></thead>
                <tbody>${passes
                  .map(
                    (p) => `
                  <tr>
                    <td><b>${esc(p.user_name || p.user_id)}</b><br><small style="color:#736a96">${esc(p.user_email || '')}</small></td>
                    <td><span class="exa30-pill">${esc(p.source || 'paid')}${p.code ? ' · ' + esc(p.code) : ''}</span></td>
                    <td><b style="color:${p.days_left > 0 ? '#059669' : '#be123c'}">${p.days_left} วัน</b></td>
                    <td>${esc((p.expires_at || '').slice(0, 10))}</td>
                    <td><button type="button" class="exa30-btn is-danger" data-rev-pass="${esc(p.user_id)}" style="padding:4px 9px;font-size:11.5px">เพิกถอน</button></td>
                  </tr>`
                  )
                  .join('')}</tbody>
              </table>`
            : '<div style="text-align:center;color:#736a96;padding:14px">ยังไม่มีผู้ถือสิทธิ์ Exam Pass ในฐานข้อมูลทดสอบนี้ครับ</div>'
        }
      </div>
    `;

    // Bindings for Pass Admin Tab
    host.querySelectorAll('[data-ck]').forEach((b) => {
      b.onclick = () => { codeKind = b.dataset.ck; renderPassAdminTab(ctx); };
    });
    host.querySelectorAll('[data-qdays]').forEach((b) => {
      b.onclick = () => {
        const inp = host.querySelector('#epCodeDays');
        if (inp) inp.value = b.dataset.qdays;
      };
    });
    host.querySelector('#epSaveCfgBtn').onclick = async () => {
      const activePol = host.querySelector('input[name="epActivePol"]:checked')?.value || 'all';
      const cpol = {};
      host.querySelectorAll('[data-ep-cpol]').forEach((sel) => {
        if (sel.value) cpol[sel.dataset.epCpol] = sel.value;
      });
      try {
        await examFetch('/api/exam/admin/pass/config', {
          method: 'POST',
          body: JSON.stringify({
            require_pass_for_bank: !!host.querySelector('#epCfgPaywall')?.checked,
            price_thb: Number(host.querySelector('#epCfgPrice')?.value || 49),
            duration_days: 30,
            price_yearly_thb: Number(host.querySelector('#epCfgYearlyPrice')?.value || 290),
            yearly_duration_days: 365,
            qr_ttl_minutes: Number(host.querySelector('#epCfgQrTtl')?.value || 10),
            promptpay_id: host.querySelector('#epCfgPP')?.value || '1901001151577',
            account_name: host.querySelector('#epCfgAcc')?.value || 'กวดวิชาชีววิทยา อาวริน',
            active_course_policy: activePol,
            course_policies: cpol
          })
        });
        await loadPassOverview(examFetch);
        subMsg = '✓ บันทึกการตั้งค่าราคาและสิทธิ์นักเรียนคอร์สปัจจุบันเรียบร้อยแล้ว!'; subErr = false;
        renderPassAdminTab(ctx);
      } catch (err) {
        subMsg = err.message; subErr = true; renderPassAdminTab(ctx);
      }
    };
    host.querySelector('#epCreateCodeBtn').onclick = async () => {
      try {
        const res = await examFetch('/api/exam/admin/pass/codes', {
          method: 'POST',
          body: JSON.stringify({
            kind: codeKind,
            code: host.querySelector('#epCodeStr')?.value || '',
            days: Number(host.querySelector('#epCodeDays')?.value || 7),
            discount_value: Number(host.querySelector('#epCodeVal')?.value || 10),
            quantity: Number(host.querySelector('#epCodeQty')?.value || 1),
            max_uses: Number(host.querySelector('#epCodeMax')?.value ?? 1),
            expires_at: host.querySelector('#epCodeExp')?.value || '',
            note: host.querySelector('#epCodeNote')?.value || ''
          })
        });
        await loadPassOverview(examFetch);
        const list = (res.created || []).map((x) => x.code).join(', ');
        subMsg = `✓ ออกรหัสเรียบร้อยแล้ว (${res.created?.length || 1} รหัส): ${list}`; subErr = false;
        renderPassAdminTab(ctx);
      } catch (err) {
        subMsg = err.message; subErr = true; renderPassAdminTab(ctx);
      }
    };
    host.querySelectorAll('[data-copy-code]').forEach((b) => {
      b.onclick = async () => {
        try { await navigator.clipboard.writeText(b.dataset.copyCode); } catch {}
        subMsg = `✓ คัดลอกรหัส "${b.dataset.copyCode}" เรียบร้อยแล้ว`; subErr = false;
        renderPassAdminTab(ctx);
      };
    });
    host.querySelectorAll('[data-tog-code]').forEach((b) => {
      b.onclick = async () => {
        await examFetch(`/api/exam/admin/pass/codes?id=${encodeURIComponent(b.dataset.togCode)}&toggle=1`, { method: 'DELETE' });
        await loadPassOverview(examFetch);
        renderPassAdminTab(ctx);
      };
    });
    host.querySelectorAll('[data-del-code]').forEach((b) => {
      b.onclick = async () => {
        if (!confirm('ลบรหัสนี้?')) return;
        await examFetch(`/api/exam/admin/pass/codes?id=${encodeURIComponent(b.dataset.delCode)}`, { method: 'DELETE' });
        await loadPassOverview(examFetch);
        renderPassAdminTab(ctx);
      };
    });
    host.querySelectorAll('[data-ord-ok]').forEach((b) => {
      b.onclick = async () => {
        await examFetch('/api/exam/admin/pass/orders/review', {
          method: 'POST',
          body: JSON.stringify({ order_id: b.dataset.ordOk, action: 'approve' })
        });
        await loadPassOverview(examFetch);
        subMsg = '✓ อนุมัติและเปิดสิทธิ์ Exam Pass เรียบร้อยแล้ว!'; subErr = false;
        renderPassAdminTab(ctx);
      };
    });
    host.querySelectorAll('[data-ord-no]').forEach((b) => {
      b.onclick = async () => {
        await examFetch('/api/exam/admin/pass/orders/review', {
          method: 'POST',
          body: JSON.stringify({ order_id: b.dataset.ordNo, action: 'reject' })
        });
        await loadPassOverview(examFetch);
        subMsg = 'ปฏิเสธรายการนี้แล้ว'; subErr = false;
        renderPassAdminTab(ctx);
      };
    });
    host.querySelectorAll('[data-rev-pass]').forEach((b) => {
      b.onclick = async () => {
        if (!confirm('เพิกถอนสิทธิ์ Exam Pass ของบัญชีนี้?')) return;
        await examFetch('/api/exam/admin/pass/grant', {
          method: 'POST',
          body: JSON.stringify({ user_id: b.dataset.revPass, revoke: true })
        });
        await loadPassOverview(examFetch);
        subMsg = 'เพิกถอนสิทธิ์เรียบร้อยแล้ว'; subErr = false;
        renderPassAdminTab(ctx);
      };
    });
  }

  window.BioExamPassAdmin30 = {
    loadPassOverview,
    loadAssignments,
    loadRoster,
    getCounts: () => ({
      assignments: assignments.length,
      pendingOrders: (passData?.orders || []).filter((o) => o.status === 'pending').length
    }),
    renderAssignmentsTab,
    renderPassAdminTab
  };
})();
