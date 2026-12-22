/* BioAre Manager v20.5 — Unified Back-Office Pro Hub
 * - Clean Sidebar (collapses unused Legacy Intake / Student 360 / Operations Center clutter)
 * - All-in-One Student & Member Hub: Edit Info/Phone, Add Course + Study Days, Edit Study Days,
 *   Adjust Hours, Pause/Resume, Cancel/Delete Course, Transfer Hours (โอนสิทธิ์), Unlink LINE,
 *   Archive/Restore, Hard Delete Member
 * - Monthly Finance Summary + 1-Click Excel CSV Export
 * - Daily Admin Digest (+ Send to Teacher LINE) & Audit Log Viewer
 */
(() => {
  'use strict';
  const db = () => window.AreWarinAPI?.sb;
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => Number(n || 0).toLocaleString('th-TH', { maximumFractionDigits: 2 });
  const money = (n) => '฿' + Number(n || 0).toLocaleString('th-TH', { maximumFractionDigits: 2 });
  const DAYS = [[1,'จันทร์'],[2,'อังคาร'],[3,'พุธ'],[4,'พฤหัสบดี'],[5,'ศุกร์'],[6,'เสาร์'],[7,'อาทิตย์']];
  const monthNow = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit' }).format(new Date()).slice(0, 7);
  const dtThai = (iso) => {
    if (!iso) return '—';
    try { return new Date(iso).toLocaleString('th-TH', { timeZone: 'Asia/Bangkok', day: 'numeric', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit' }); }
    catch { return iso; }
  };
  const toast = (title, icon = 'success') => {
    if (window.Swal?.fire) Swal.fire({ toast: true, position: 'top-end', icon, title, showConfirmButton: false, timer: 2400 });
    else alert(title);
  };

  const S = {
    tab: 'students', // students | unlinked | finance | digest | audit
    q: '',
    filter: 'active', // active | line | nocourse | archived | all
    hub: { students: [], unlinked_members: [], courses_catalog: [] },
    finance: null,
    financeMonth: monthNow(),
    digest: null,
    audits: [],
    loading: false,
    error: ''
  };

  // Single reusable modal
  const dlg = document.createElement('dialog');
  dlg.className = 'bp-modal';
  document.body.append(dlg);
  function openModal(title, bodyHtml, onBind) {
    dlg.innerHTML = `<div class="bp-mhead"><h3>${esc(title)}</h3><button type="button" class="bp-mx" aria-label="ปิด">×</button></div><div class="bp-mbody">${bodyHtml}</div>`;
    dlg.querySelector('.bp-mx').onclick = () => dlg.close();
    if (!dlg.open) dlg.showModal();
    dlg.scrollTop = 0;
    onBind?.(dlg.querySelector('.bp-mbody'), () => dlg.close());
  }

  function buildSlotsWidget(host, initial = []) {
    const slots = (Array.isArray(initial) ? initial : []).map((x) => ({
      weekday: Number(x.weekday || x.day || 1),
      start: String(x.start || x.start_time || '18:00').slice(0, 5),
      end: String(x.end || x.end_time || '19:30').slice(0, 5)
    }));
    const wrap = document.createElement('div');
    wrap.style.cssText = 'background:#faf8ff;border:1px solid #e4dcfb;border-radius:14px;padding:12px;display:grid;gap:8px';
    wrap.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b style="font-size:13px;color:#4c1d95">📅 วันและเวลาเรียนประจำ</b><button type="button" class="bp-btn sm" data-add-slot>+ เพิ่มวันเรียน</button></div><div data-slot-list style="display:grid;gap:6px"></div>`;
    const list = wrap.querySelector('[data-slot-list]');
    function draw() {
      list.innerHTML = '';
      if (!slots.length) {
        list.innerHTML = '<div style="font-size:12px;color:#786a9e">ยังไม่ได้ระบุวันเรียน — กด "+ เพิ่มวันเรียน" ด้านบน</div>';
        return;
      }
      slots.forEach((sl, i) => {
        const row = document.createElement('div');
        row.style.cssText = 'display:grid;grid-template-columns:1.1fr 1fr 1fr auto;gap:6px;align-items:center';
        row.innerHTML = `
          <select data-d>${DAYS.map(([v, l]) => `<option value="${v}" ${sl.weekday === v ? 'selected' : ''}>วัน${l}</option>`).join('')}</select>
          <input type="time" data-s value="${esc(sl.start)}">
          <input type="time" data-e value="${esc(sl.end)}">
          <button type="button" class="bp-btn danger sm" data-rm title="ลบ">✕</button>`;
        row.querySelector('[data-d]').onchange = (e) => { sl.weekday = Number(e.target.value); };
        row.querySelector('[data-s]').onchange = (e) => { sl.start = e.target.value; };
        row.querySelector('[data-e]').onchange = (e) => { sl.end = e.target.value; };
        row.querySelector('[data-rm]').onclick = () => { slots.splice(i, 1); draw(); };
        list.append(row);
      });
    }
    wrap.querySelector('[data-add-slot]').onclick = () => {
      slots.push({ weekday: slots.length ? ((slots[slots.length - 1].weekday % 7) + 1) : 6, start: '18:00', end: '19:30' });
      draw();
    };
    draw();
    host.append(wrap);
    return () => slots.filter((x) => x.weekday >= 1 && x.weekday <= 7 && x.start && x.end);
  }

  // Inject nav item + section + tidy cluttered legacy sidebar items
  function mountShell() {
    const navScroll = document.querySelector('.manager-sidebar .manager-nav-scroll');
    const main = document.querySelector('main.manager-content');
    if (!navScroll || !main) return null;

    let sec = document.getElementById('section-students20');
    if (!sec) {
      sec = document.createElement('section');
      sec.id = 'section-students20';
      sec.className = 'section space-y-4';
      main.prepend(sec);
    }

    let navBtn = navScroll.querySelector('[data-section="students20"]');
    if (!navBtn) {
      navBtn = document.createElement('button');
      navBtn.type = 'button';
      navBtn.className = 'nav';
      navBtn.dataset.section = 'students20';
      navBtn.innerHTML = '<i class="fas fa-users-gear"></i><span>จัดการนักเรียน &amp; สมาชิก</span>';
      const anchor = navScroll.querySelector('[data-section="classtime"]') || navScroll.querySelector('[data-section="dashboard"]');
      if (anchor) anchor.insertAdjacentElement('afterend', navBtn);
      else navScroll.prepend(navBtn);
      navBtn.onclick = () => {
        document.querySelectorAll('.section').forEach((s) => s.classList.remove('active'));
        document.querySelectorAll('.manager-sidebar .nav[data-section]').forEach((n) => n.classList.remove('active'));
        sec.classList.add('active');
        navBtn.classList.add('active');
        loadTab();
      };
    }

    // Hide unused / redundant legacy nav items behind a clean collapsible toggle
    if (!navScroll.dataset.bpTidy) {
      navScroll.dataset.bpTidy = '1';
      const HIDE_SECTIONS = ['legacyintake', 'student360', 'v17control', 'homepage', 'governance'];
      const HIDE_HREFS = ['../legacy-students/index.html', '../tutor-os/index.html?section=groups'];
      const hiddenEls = [];
      HIDE_SECTIONS.forEach((k) => {
        const el = navScroll.querySelector(`[data-section="${k}"]`);
        if (el) { el.classList.add('bp-legacy-hidden'); hiddenEls.push(el); }
      });
      HIDE_HREFS.forEach((h) => {
        const el = navScroll.querySelector(`a[href="${h}"]`);
        if (el) { el.classList.add('bp-legacy-hidden'); hiddenEls.push(el); }
      });
      if (hiddenEls.length) {
        let shown = false;
        const toggle = document.createElement('button');
        toggle.type = 'button';
        toggle.className = 'bp-legacy-toggle';
        toggle.innerHTML = '<span>📦 เครื่องมือเก่า (ซ่อนไว้)</span><span>แสดง ⌄</span>';
        toggle.onclick = () => {
          shown = !shown;
          hiddenEls.forEach((el) => el.classList.toggle('bp-legacy-hidden', !shown));
          toggle.innerHTML = shown ? '<span>📦 เครื่องมือเก่า</span><span>ซ่อน ⌃</span>' : '<span>📦 เครื่องมือเก่า (ซ่อนไว้)</span><span>แสดง ⌄</span>';
        };
        navScroll.append(toggle);
      }
    }
    return sec;
  }

  async function loadTab() {
    const c = db();
    if (!c) return;
    S.loading = true;
    S.error = '';
    render();
    try {
      if (S.tab === 'students' || S.tab === 'unlinked') {
        const { data, error } = await c.rpc('bioare_mgr_students_hub20');
        if (error) throw error;
        S.hub = data || { students: [], unlinked_members: [], courses_catalog: [] };
      } else if (S.tab === 'finance') {
        const { data, error } = await c.rpc('bioare_mgr_finance_summary20', { p_month: S.financeMonth });
        if (error) throw error;
        S.finance = data;
      } else if (S.tab === 'digest') {
        const { data, error } = await c.rpc('bioare_admin_daily_digest20');
        if (error) throw error;
        S.digest = data;
      } else if (S.tab === 'audit') {
        const { data, error } = await c.rpc('bioare_mgr_audit_list20', { p_limit: 100 });
        if (error) throw error;
        S.audits = Array.isArray(data) ? data : [];
      }
    } catch (e) {
      const m = String(e?.message || e);
      S.error = /Could not find the function|PGRST202/i.test(m)
        ? 'ยังไม่ได้รัน SQL รุ่น 20.5 (กรุณารันไฟล์ BIOARE_20_5_BACKOFFICE.sql หรือ BIOARE_19.sql ใน Supabase SQL Editor)'
        : m;
    } finally {
      S.loading = false;
      render();
    }
  }

  function filteredStudents() {
    const q = S.q.trim().toLowerCase();
    return (S.hub.students || []).filter((s) => {
      if (S.filter === 'active' && s.archived) return false;
      if (S.filter === 'archived' && !s.archived) return false;
      if (S.filter === 'line' && (s.archived || !s.line_linked)) return false;
      if (S.filter === 'nocourse' && (s.archived || (s.courses || []).some((c) => c.status === 'active'))) return false;
      if (!q) return true;
      return [s.display_name, s.nickname, s.phone, s.student_code, s.member_code, s.grade, s.school, ...(s.courses || []).map((c) => c.course_name)]
        .join(' ').toLowerCase().includes(q);
    });
  }

  // Modals
  function openEditStudent(s = {}) {
    openModal(s.id ? '✏️ แก้ไขข้อมูลนักเรียน' : '➕ เพิ่มนักเรียนใหม่', `
      <form id="bpEditStForm" style="display:grid;gap:10px">
        <label>ชื่อ-นามสกุล *<input name="display_name" required value="${esc(s.display_name || '')}"></label>
        <div class="bp-2col">
          <label>ชื่อเล่น<input name="nickname" value="${esc(s.nickname || '')}"></label>
          <label>เบอร์โทรศัพท์<input name="phone" type="tel" value="${esc(s.phone || '')}" placeholder="08x-xxx-xxxx"></label>
        </div>
        <div class="bp-2col">
          <label>ระดับชั้น<input name="grade" value="${esc(s.grade || '')}" placeholder="เช่น ม.5, ม.6"></label>
          <label>โรงเรียน / สถานศึกษา<input name="school" value="${esc(s.school || '')}"></label>
        </div>
        <div class="bp-2col">
          <label>อีเมล<input name="email" type="email" value="${esc(s.email || '')}"></label>
          <label>LINE ID<input name="line_id" value="${esc(s.line_id || '')}"></label>
        </div>
        <p class="bp-err" id="bpErr"></p>
        <div class="bp-mfoot">
          <button type="button" class="bp-btn" data-cancel>ยกเลิก</button>
          <button type="submit" class="bp-btn primary">บันทึกข้อมูล</button>
        </div>
      </form>`, (body, close) => {
      body.querySelector('[data-cancel]').onclick = close;
      body.querySelector('#bpEditStForm').onsubmit = async (ev) => {
        ev.preventDefault();
        const fd = Object.fromEntries(new FormData(ev.currentTarget).entries());
        if (s.id) fd.id = s.id;
        try {
          const { error } = await db().rpc('bioare_manager_save_student19', { p_payload: fd });
          if (error) throw error;
          close();
          toast('บันทึกข้อมูลนักเรียนแล้ว');
          await loadTab();
        } catch (err) { body.querySelector('#bpErr').textContent = err?.message || 'บันทึกไม่สำเร็จ'; }
      };
    });
  }

  function openAddCourse(s) {
    const opts = (S.hub.courses_catalog || []).map((c) => `<option value="${c.id}">${esc(c.name)} (${esc(c.tutor_name)})${c.active === false ? ' [ปิดรับ]' : ''}</option>`).join('');
    openModal(`➕ เพิ่มคอร์สให้ ${s.display_name}`, `
      <form id="bpAddCourseForm" style="display:grid;gap:10px">
        <label>เลือกคอร์สเรียน *<select name="course_id" required><option value="">— เลือกคอร์ส —</option>${opts}</select></label>
        <div class="bp-2col">
          <label>ชั่วโมงทั้งหมด<input name="hours_total" type="number" step="0.5" min="0" value="30" required></label>
          <label>เรียนไปแล้ว (ชม.)<input name="hours_used" type="number" step="0.5" min="0" value="0" required></label>
        </div>
        <label style="display:flex;align-items:center;gap:8px;font-weight:600"><input name="hourly" type="checkbox" style="width:18px;height:18px"> คอร์สรายชั่วโมง</label>
        <label id="bpRateWrap" hidden>อัตราต่อชั่วโมง (บาท)<input name="rate" type="number" min="0" value="250"></label>
        <div id="bpSlotsMount"></div>
        <label>หมายเหตุ<input name="note" placeholder="เช่น ยกยอดมาจากคอร์สเดิม"></label>
        <p class="bp-err" id="bpErr"></p>
        <div class="bp-mfoot">
          <button type="button" class="bp-btn" data-cancel>ยกเลิก</button>
          <button type="submit" class="bp-btn primary">เพิ่มคอร์สทันที</button>
        </div>
      </form>`, (body, close) => {
      body.querySelector('[data-cancel]').onclick = close;
      const getSlots = buildSlotsWidget(body.querySelector('#bpSlotsMount'), []);
      const hrChk = body.querySelector('input[name="hourly"]');
      hrChk.onchange = () => { body.querySelector('#bpRateWrap').hidden = !hrChk.checked; };
      body.querySelector('#bpAddCourseForm').onsubmit = async (ev) => {
        ev.preventDefault();
        const f = ev.currentTarget;
        try {
          const { error } = await db().rpc('bioare_mgr_add_course20', {
            p_student_id: s.id,
            p_course_id: f.course_id.value,
            p_hours_total: Number(f.hours_total.value || 0),
            p_hours_used: Number(f.hours_used.value || 0),
            p_hourly: hrChk.checked,
            p_rate: hrChk.checked ? Number(f.rate.value || 0) : null,
            p_study_slots: getSlots(),
            p_note: f.note.value.trim() || null
          });
          if (error) throw error;
          db()?.functions?.invoke('bioare-notify', { body: { action: 'dispatch-now' } }).catch(() => {});
          close();
          toast('เพิ่มคอร์สและส่งแจ้งเตือนเข้า LINE แล้ว ✓');
          await loadTab();
        } catch (err) { body.querySelector('#bpErr').textContent = err?.message || 'เพิ่มคอร์สไม่สำเร็จ'; }
      };
    });
  }

  function openEditSchedule(s, c) {
    openModal(`📅 แก้ไขวันเรียน · ${c.course_name}`, `
      <div style="font-size:13px;color:#5f5382">นักเรียน: <b>${esc(s.display_name)}</b>${c.study_schedule_text ? `<br>ตารางเดิม: <b>${esc(c.study_schedule_text)}</b>` : ''}</div>
      <div id="bpSlotsMount"></div>
      <label>ข้อความวันเรียนเพิ่มเติม (กรณีไม่ฟิกซ์วันประจำ)<input id="bpCustomSched" value="${esc(c.study_schedule_text || '')}" placeholder="เช่น นัดเรียนตามสะดวก หรือปล่อยว่างให้สร้างจากวันด้านบน"></label>
      <p class="bp-err" id="bpErr"></p>
      <div class="bp-mfoot">
        <button type="button" class="bp-btn" data-cancel>ยกเลิก</button>
        <button type="button" class="bp-btn primary" id="bpSaveSched">บันทึกวันเรียน</button>
      </div>`, (body, close) => {
      body.querySelector('[data-cancel]').onclick = close;
      const getSlots = buildSlotsWidget(body.querySelector('#bpSlotsMount'), c.study_slots || []);
      body.querySelector('#bpSaveSched').onclick = async () => {
        try {
          const { error } = await db().rpc('bioare_mgr_course_action20', {
            p_enrollment_id: c.id,
            p_action: 'update_schedule',
            p_payload: { study_slots: getSlots(), study_schedule_text: body.querySelector('#bpCustomSched').value.trim() }
          });
          if (error) throw error;
          close();
          toast('อัปเดตวันเรียนแล้ว (แสดงในหน้าสมาชิกทันที)');
          await loadTab();
        } catch (err) { body.querySelector('#bpErr').textContent = err?.message || 'บันทึกไม่สำเร็จ'; }
      };
    });
  }

  function openAdjustHours(s, c) {
    openModal(`⏱ ปรับชั่วโมงเรียน · ${c.course_name}`, `
      <div style="padding:10px 12px;border-radius:12px;background:#f5f1ff;font-size:13px">นักเรียน: <b>${esc(s.display_name)}</b> · ปัจจุบันใช้ไป <b>${fmt(c.hours_used)}</b> / <b>${fmt(c.hours_total)} ชม.</b> (คงเหลือ <b>${fmt(c.remaining)} ชม.</b>)</div>
      <div class="bp-2col">
        <label>เพิ่ม/ลด ชั่วโมงรวม (± ชม.)<input id="bpDT" type="number" step="0.5" value="0" placeholder="เช่น +2 หรือ -1"></label>
        <label>เพิ่ม/ลด ชั่วโมงที่ใช้ไป (± ชม.)<input id="bpDU" type="number" step="0.5" value="0" placeholder="เช่น -1.5 คืนชั่วโมง"></label>
      </div>
      <label>เหตุผลที่ปรับ *<input id="bpReason" placeholder="เช่น ลงเวลาผิด / แถมชั่วโมงชดเชย"></label>
      <p class="bp-err" id="bpErr"></p>
      <div class="bp-mfoot">
        <button type="button" class="bp-btn" data-cancel>ยกเลิก</button>
        <button type="button" class="bp-btn primary" id="bpDoAdj">บันทึกการปรับชั่วโมง</button>
      </div>`, (body, close) => {
      body.querySelector('[data-cancel]').onclick = close;
      body.querySelector('#bpDoAdj').onclick = async () => {
        const dt = Number(body.querySelector('#bpDT').value || 0);
        const du = Number(body.querySelector('#bpDU').value || 0);
        const reason = body.querySelector('#bpReason').value.trim();
        if (!dt && !du) { body.querySelector('#bpErr').textContent = 'กรุณาระบุจำนวนชั่วโมงที่ต้องการปรับอย่างน้อย 1 ช่อง'; return; }
        try {
          const { error } = await db().rpc('bioare_mgr_course_action20', {
            p_enrollment_id: c.id,
            p_action: 'adjust_hours',
            p_payload: { delta_total: dt, delta_used: du, reason }
          });
          if (error) throw error;
          close();
          toast('ปรับชั่วโมงเรียนเรียบร้อย');
          await loadTab();
        } catch (err) { body.querySelector('#bpErr').textContent = err?.message || 'ปรับชั่วโมงไม่สำเร็จ'; }
      };
    });
  }

  function openTransferCourse(s, c) {
    const stuOpts = (S.hub.students || []).filter((x) => !x.archived).map((x) => `<option value="${x.id}" ${x.id === s.id ? 'selected' : ''}>${esc(x.display_name)}${x.id === s.id ? ' (คนเดิม)' : ''}</option>`).join('');
    const crsOpts = (S.hub.courses_catalog || []).map((x) => `<option value="${x.id}" ${x.id === c.course_id ? 'selected' : ''}>${esc(x.name)}</option>`).join('');
    openModal(`🔁 โอนสิทธิ์ / ย้ายคอร์ส · ${c.course_name}`, `
      <div style="padding:10px 12px;border-radius:12px;background:#f5f1ff;font-size:13px">ชั่วโมงคงเหลือที่โอนได้: <b>${fmt(c.remaining)} ชม.</b></div>
      <label>นักเรียนปลายทาง<select id="bpXStu">${stuOpts}</select></label>
      <label>คอร์สปลายทาง<select id="bpXCrs">${crsOpts}</select></label>
      <label>จำนวนชั่วโมงที่จะโอน<input id="bpXHrs" type="number" step="0.5" min="0.5" max="${c.remaining}" value="${c.remaining}"></label>
      <label>หมายเหตุ / เหตุผลการโอน<input id="bpXReason" placeholder="เช่น น้องขอโอนสิทธิ์เปลี่ยนคอร์ส"></label>
      <p class="bp-err" id="bpErr"></p>
      <div class="bp-mfoot">
        <button type="button" class="bp-btn" data-cancel>ยกเลิก</button>
        <button type="button" class="bp-btn primary" id="bpDoXfer">ยืนยันโอนสิทธิ์</button>
      </div>`, (body, close) => {
      body.querySelector('[data-cancel]').onclick = close;
      body.querySelector('#bpDoXfer').onclick = async () => {
        try {
          const { error } = await db().rpc('bioare_mgr_course_action20', {
            p_enrollment_id: c.id,
            p_action: 'transfer',
            p_payload: {
              target_student_id: body.querySelector('#bpXStu').value,
              target_course_id: body.querySelector('#bpXCrs').value,
              transfer_hours: Number(body.querySelector('#bpXHrs').value || 0),
              reason: body.querySelector('#bpXReason').value.trim()
            }
          });
          if (error) throw error;
          db()?.functions?.invoke('bioare-notify', { body: { action: 'dispatch-now' } }).catch(() => {});
          close();
          toast('โอนสิทธิ์คอร์สและส่งแจ้งเตือนเข้า LINE แล้ว ✓');
          await loadTab();
        } catch (err) { body.querySelector('#bpErr').textContent = err?.message || 'โอนสิทธิ์ไม่สำเร็จ'; }
      };
    });
  }

  function openDeleteCourseModal(s, c) {
    openModal(`🗑 ยกเลิก / ลบคอร์ส · ${c.course_name}`, `
      <div style="padding:11px 13px;border-radius:12px;background:#fff1f2;border:1px solid #fecdd3;color:#9f1239;font-size:13px">
        นักเรียน: <b>${esc(s.display_name)}</b><br>
        คอร์ส: <b>${esc(c.course_name)}</b> (ใช้ไป ${fmt(c.hours_used)} / ${fmt(c.hours_total)} ชม.)
      </div>
      <label>เหตุผล (บันทึกในประวัติ Audit)<input id="bpDelReason" placeholder="เช่น เพิ่มผิดคอร์ส / น้องยกเลิกเรียน"></label>
      <p class="bp-err" id="bpErr"></p>
      <div class="bp-mfoot">
        <button type="button" class="bp-btn" data-cancel>ปิด</button>
        <button type="button" class="bp-btn amber" id="bpDoCancel">ปิด/ยกเลิกคอร์ส (เก็บประวัติ)</button>
        <button type="button" class="bp-btn danger" id="bpDoHardDel">ลบคอร์สนี้ถาวร</button>
      </div>`, (body, close) => {
      body.querySelector('[data-cancel]').onclick = close;
      const run = async (act) => {
        if (act === 'delete' && !confirm(`ยืนยัน "ลบคอร์สถาวร" ${c.course_name} ของ ${s.display_name} ?`)) return;
        try {
          const { error } = await db().rpc('bioare_mgr_course_action20', {
            p_enrollment_id: c.id,
            p_action: act,
            p_payload: { reason: body.querySelector('#bpDelReason').value.trim() }
          });
          if (error) throw error;
          close();
          toast(act === 'delete' ? 'ลบคอร์สถาวรแล้ว' : 'ยกเลิกคอร์สแล้ว');
          await loadTab();
        } catch (err) { body.querySelector('#bpErr').textContent = err?.message || 'ดำเนินการไม่สำเร็จ'; }
      };
      body.querySelector('#bpDoCancel').onclick = () => run('cancel');
      body.querySelector('#bpDoHardDel').onclick = () => run('delete');
    });
  }

  function openDeleteStudentModal(s) {
    openModal(`🗑 จัดการลบบัญชี · ${s.display_name}`, `
      <div style="padding:12px 14px;border-radius:14px;background:#fffbeb;border:1px solid #fde68a;color:#78350f;font-size:13px;line-height:1.6">
        <b>1. ซ่อน/ปิดบัญชี (Archive · แนะนำ):</b> ซ่อนจากรายชื่อและพักคอร์ส แต่ใบเสร็จเก่าไม่เสียหาย กู้คืนได้ทุกเมื่อ<br>
        <b>2. ลบถาวร (Hard Delete):</b> ใช้กับบัญชีทดสอบหรือสมัครซ้ำ ลบทะเบียน + คอร์ส + ประวัติลงเวลา + ยกเลิกเชื่อม LINE ทันที
      </div>
      <label>เหตุผล<input id="bpStReason" placeholder="เช่น บัญชีทดสอบ / สมัครซ้ำ"></label>
      <label>ถ้าจะ "ลบถาวร" พิมพ์คำว่า <b>DELETE</b> เพื่อยืนยัน<input id="bpConfirmDel" placeholder="พิมพ์ DELETE"></label>
      <p class="bp-err" id="bpErr"></p>
      <div class="bp-mfoot">
        <button type="button" class="bp-btn" data-cancel>ยกเลิก</button>
        ${s.archived
          ? '<button type="button" class="bp-btn green" id="bpRestore">กู้คืนนักเรียน</button>'
          : '<button type="button" class="bp-btn amber" id="bpArchive">ซ่อน/ปิดบัญชี (Archive)</button>'}
        <button type="button" class="bp-btn danger" id="bpHardDel">ลบถาวร</button>
      </div>`, (body, close) => {
      body.querySelector('[data-cancel]').onclick = close;
      const run = async (act) => {
        if (act === 'delete_hard' && body.querySelector('#bpConfirmDel').value.trim().toUpperCase() !== 'DELETE') {
          body.querySelector('#bpErr').textContent = 'กรุณาพิมพ์คำว่า DELETE เพื่อยืนยันการลบถาวร';
          return;
        }
        try {
          const { error } = await db().rpc('bioare_mgr_student_action20', {
            p_student_id: s.id,
            p_user_id: s.user_id || null,
            p_action: act,
            p_reason: body.querySelector('#bpStReason').value.trim() || null
          });
          if (error) throw error;
          close();
          toast(act === 'delete_hard' ? 'ลบสมาชิกถาวรเรียบร้อย' : act === 'restore' ? 'กู้คืนนักเรียนแล้ว' : 'ซ่อน/ปิดบัญชีนักเรียนแล้ว');
          await loadTab();
        } catch (err) { body.querySelector('#bpErr').textContent = err?.message || 'ดำเนินการไม่สำเร็จ'; }
      };
      body.querySelector('#bpArchive')?.addEventListener('click', () => run('archive'));
      body.querySelector('#bpRestore')?.addEventListener('click', () => run('restore'));
      body.querySelector('#bpHardDel').onclick = () => run('delete_hard');
    });
  }

  function exportFinanceCsv() {
    const f = S.finance;
    if (!f?.rows?.length) return toast('ไม่มีรายการสำหรับส่งออก', 'warning');
    const head = ['วันที่', 'เลขใบเสร็จ', 'ชื่อนักเรียน', 'เบอร์โทร', 'คอร์สเรียน', 'ช่องทาง', 'สถานะ', 'ยอดเงิน'];
    const escCsv = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [head.map(escCsv).join(','), ...f.rows.map((r) => [r.date, r.receipt_no, r.student, r.phone, r.course, r.method, r.status, r.amount].map(escCsv).join(','))];
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `BioAre-Finance-${f.month || 'all'}.csv`;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 20000);
    toast('ดาวน์โหลดไฟล์ Excel (CSV) แล้ว');
  }

  async function sendDigestToLine() {
    try {
      const { data, error } = await db().functions.invoke('bioare-notify', { body: { action: 'admin-digest' } });
      if (error || data?.error) throw new Error(data?.message || error?.message || 'ส่งสรุปไม่สำเร็จ');
      toast(data?.message || 'ส่งสรุปประจำวันเข้า LINE ครูแล้ว ✓');
    } catch (e) {
      toast(e?.message || 'ส่งสรุปเข้า LINE ไม่สำเร็จ (ตรวจว่าเชื่อม LINE บัญชีครูแล้วและ deploy bioare-notify รุ่นล่าสุด)', 'error');
    }
  }

  function renderStudentsView() {
    const rows = filteredStudents();
    const totalActive = (S.hub.students || []).filter((x) => !x.archived).length;
    const totalLine = (S.hub.students || []).filter((x) => !x.archived && x.line_linked).length;
    const totalArch = (S.hub.students || []).filter((x) => x.archived).length;
    return `
      <div class="bp-toolbar">
        <input class="bp-search" id="bpSearch" value="${esc(S.q)}" placeholder="🔍 ค้นหาชื่อ, ชื่อเล่น, เบอร์โทร, รหัสนักเรียน, คอร์ส…">
        <div class="bp-chips">
          <button type="button" class="bp-chip ${S.filter === 'active' ? 'active' : ''}" data-flt="active">ใช้งานอยู่ (${totalActive})</button>
          <button type="button" class="bp-chip ${S.filter === 'line' ? 'active' : ''}" data-flt="line">เชื่อม LINE (${totalLine})</button>
          <button type="button" class="bp-chip ${S.filter === 'nocourse' ? 'active' : ''}" data-flt="nocourse">ยังไม่มีคอร์ส</button>
          <button type="button" class="bp-chip ${S.filter === 'archived' ? 'active' : ''}" data-flt="archived">ซ่อนไว้ (${totalArch})</button>
          <button type="button" class="bp-chip ${S.filter === 'all' ? 'active' : ''}" data-flt="all">ทั้งหมด</button>
        </div>
        <button type="button" class="bp-btn primary" id="bpAddStudentBtn">＋ เพิ่มนักเรียน</button>
      </div>
      <div class="bp-grid">
        ${rows.length ? rows.map((s) => `
          <article class="bp-card ${s.archived ? 'archived' : ''}">
            <div class="bp-card-top">
              <div class="bp-who">
                <div class="bp-av">${esc((s.nickname || s.display_name || 'น').slice(0, 1))}</div>
                <div>
                  <b>${esc(s.display_name)}${s.nickname ? ` (${esc(s.nickname)})` : ''}</b>
                  <small>${esc([s.student_code, s.phone, s.grade, s.school].filter(Boolean).join(' · ') || 'ยังไม่มีข้อมูลติดต่อ')}</small>
                  <div class="bp-badges">
                    ${s.line_linked ? '<span class="bp-badge line">✓ เชื่อม LINE แล้ว</span>' : '<span class="bp-badge grey">ยังไม่เชื่อม LINE</span>'}
                    ${s.member_code ? `<span class="bp-badge">${esc(s.member_code)}</span>` : ''}
                    ${s.archived ? '<span class="bp-badge red">ซ่อน/ปิดบัญชีอยู่</span>' : ''}
                  </div>
                </div>
              </div>
              <div class="bp-actions">
                <button type="button" class="bp-btn sm" data-st-edit="${s.id}">✏️ แก้ข้อมูล/เบอร์</button>
                <button type="button" class="bp-btn primary sm" data-st-addcourse="${s.id}">＋ เพิ่มคอร์ส</button>
                ${s.line_linked ? `<button type="button" class="bp-btn amber sm" data-st-unlink="${s.id}">🔌 ยกเลิก LINE</button>` : ''}
                <button type="button" class="bp-btn danger sm" data-st-del="${s.id}">🗑 ${s.archived ? 'กู้คืน/ลบ' : 'ลบสมาชิก'}</button>
              </div>
            </div>
            <div class="bp-courses">
              ${(s.courses || []).length ? (s.courses || []).map((c) => `
                <div class="bp-course ${esc(c.status)}">
                  <div class="bp-course-info">
                    <b>${esc(c.course_name)} <span class="bp-badge ${c.status === 'active' ? 'line' : c.status === 'paused' ? 'warn' : 'grey'}">${c.status === 'active' ? 'กำลังเรียน' : c.status === 'paused' ? 'พักคอร์ส' : c.status === 'transferred' ? 'โอนสิทธิ์แล้ว' : c.status === 'cancelled' ? 'ยกเลิก' : esc(c.status)}</span></b>
                    <small>ผู้สอน: ${esc(c.tutor_name)} · ใช้ไป <b>${fmt(c.hours_used)}</b> / ${c.unlimited ? 'ไม่จำกัด' : fmt(c.hours_total) + ' ชม.'}${!c.unlimited && !c.hourly ? ` · คงเหลือ <b>${fmt(c.remaining)} ชม.</b>` : c.hourly ? ' · รายชั่วโมง' : ''}</small>
                    <div class="bp-sched-pill">📅 ${esc(c.study_schedule_text || 'ยังไม่กำหนดวันเรียน')}</div>
                  </div>
                  <div class="bp-actions">
                    <button type="button" class="bp-btn sm" data-c-sched="${s.id}|${c.id}">📅 แก้วันเรียน</button>
                    <button type="button" class="bp-btn sm" data-c-adj="${s.id}|${c.id}">⏱ ปรับ ชม.</button>
                    ${c.status === 'active' && !c.unlimited && c.remaining > 0 ? `<button type="button" class="bp-btn sm" data-c-xfer="${s.id}|${c.id}">🔁 โอนสิทธิ์</button>` : ''}
                    ${c.status === 'active'
                      ? `<button type="button" class="bp-btn amber sm" data-c-pause="${c.id}">⏸ พัก</button>`
                      : c.status === 'paused'
                      ? `<button type="button" class="bp-btn green sm" data-c-resume="${c.id}">▶ เรียนต่อ</button>`
                      : ''}
                    <button type="button" class="bp-btn danger sm" data-c-del="${s.id}|${c.id}">🗑 ลบคอร์ส</button>
                  </div>
                </div>`).join('') : '<div style="font-size:12.5px;color:#8275a6">ยังไม่มีคอร์สเรียน — กด "＋ เพิ่มคอร์ส" ด้านบนได้เลย</div>'}
            </div>
          </article>`).join('') : '<div class="bp-card" style="text-align:center;color:#786a9e;padding:28px">ไม่พบนักเรียนในเงื่อนไขนี้</div>'}
      </div>`;
  }

  function renderUnlinkedView() {
    const list = S.hub.unlinked_members || [];
    return `
      <div class="bp-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px">
          <div><b style="font-size:16px">สมาชิกที่สมัคร/เชื่อม LINE แล้ว แต่ยังไม่มีทะเบียนนักเรียน (${list.length} คน)</b><div style="font-size:12.5px;color:#6c5e94">ใช้ดูรหัส BA- เพื่อเชื่อมนักเรียนเก่า ยกเลิก LINE หรือลบบัญชีทดสอบ</div></div>
        </div>
        <div class="bp-table-wrap"><table class="bp-table">
          <thead><tr><th>รหัสสมาชิก</th><th>ชื่อ / ข้อมูลที่กรอก</th><th>สถานะ LINE</th><th>สมัครเมื่อ</th><th>จัดการ</th></tr></thead>
          <tbody>${list.length ? list.map((m) => `
            <tr>
              <td><b>${esc(m.member_code)}</b></td>
              <td><b>${esc(m.name)}</b><div style="font-size:12px;color:#6c5e94">${esc([m.phone, m.grade, m.school, m.email].filter(Boolean).join(' · '))}</div></td>
              <td>${m.line_linked ? '<span class="bp-badge line">✓ เชื่อม LINE</span>' : '<span class="bp-badge grey">อีเมล</span>'}</td>
              <td style="white-space:nowrap">${dtThai(m.created_at)}</td>
              <td style="white-space:nowrap">
                ${m.line_linked ? `<button type="button" class="bp-btn amber sm" data-u-unlink="${m.user_id}">🔌 ยกเลิก LINE</button> ` : ''}
                <button type="button" class="bp-btn danger sm" data-u-del="${m.user_id}" data-u-name="${esc(m.name)}">🗑 ลบสมาชิก</button>
              </td>
            </tr>`).join('') : '<tr><td colspan="5" style="text-align:center;padding:24px;color:#786a9e">ไม่มีบัญชีสมาชิกที่รอเชื่อมทะเบียน</td></tr>'}
          </tbody>
        </table></div>
      </div>`;
  }

  function renderFinanceView() {
    const f = S.finance;
    if (!f) return '<div class="bp-card" style="text-align:center;padding:24px">กำลังโหลดสรุปรายรับ…</div>';
    return `
      <div class="bp-toolbar">
        <label style="display:inline-flex;align-items:center;gap:8px;font-size:13px;font-weight:700">เลือกเดือน:
          <input type="month" id="bpFinMonth" value="${S.financeMonth === 'all' ? '' : esc(S.financeMonth)}" style="min-height:38px;border:1px solid #dcd4f5;border-radius:10px;padding:0 10px">
        </label>
        <button type="button" class="bp-chip ${S.financeMonth === 'all' ? 'active' : ''}" id="bpFinAll">ดูทั้งหมดทุกเดือน</button>
        <button type="button" class="bp-btn green" id="bpExportCsv" style="margin-left:auto">📥 Export Excel (CSV)</button>
      </div>
      <div class="bp-kpi-grid">
        <div class="bp-kpi green"><small>รับชำระยืนยันแล้ว</small><b>${money(f.paid_total)}</b><span>${f.paid_count} รายการ</span></div>
        <div class="bp-kpi amber"><small>สลิปรอตรวจ</small><b>${money(f.pending_total)}</b><span>${f.pending_count} รายการ</span></div>
        <div class="bp-kpi rose"><small>ค้างชำระงวดที่ 2</small><b>${money(f.inst2_unpaid_total)}</b><span>${f.inst2_unpaid_count} รายการ</span></div>
        <div class="bp-kpi"><small>ค้างชำระรายชั่วโมง</small><b>${money(f.hourly_due_total)}</b><span>${f.hourly_due_count} คอร์ส</span></div>
      </div>
      <div class="bp-table-wrap"><table class="bp-table">
        <thead><tr><th>วันที่</th><th>เลขใบเสร็จ</th><th>นักเรียน</th><th>คอร์สเรียน</th><th>สถานะ</th><th>ยอดเงิน</th></tr></thead>
        <tbody>${(f.rows || []).length ? f.rows.map((r) => `
          <tr>
            <td style="white-space:nowrap">${esc(r.date)}</td>
            <td><b>${esc(r.receipt_no || '—')}</b></td>
            <td>${esc(r.student)}<div style="font-size:11.5px;color:#786a9e">${esc(r.phone)}</div></td>
            <td>${esc(r.course)}</td>
            <td><span class="bp-badge ${r.status === 'paid' ? 'line' : r.status === 'pending' ? 'warn' : 'grey'}">${esc(r.status)}</span></td>
            <td style="font-weight:800;white-space:nowrap">${money(r.amount)}</td>
          </tr>`).join('') : '<tr><td colspan="6" style="text-align:center;padding:24px;color:#786a9e">ไม่มีรายการชำระเงินในเดือนนี้</td></tr>'}
        </tbody>
      </table></div>`;
  }

  function renderDigestView() {
    const d = S.digest;
    if (!d) return '<div class="bp-card" style="text-align:center;padding:24px">กำลังโหลดสรุปประจำวัน…</div>';
    return `
      <div class="bp-toolbar">
        <div><b style="font-size:15px">🔔 สรุปประจำวันของครูพี่อาร์ (${esc(d.today)})</b><div style="font-size:12.5px;color:#6c5e94">สลิปรอตรวจ ${d.pending_slips} ใบ · คาบวันนี้ ${(d.today_classes || []).length} คาบ · ใกล้หมด ชม. ${(d.low_hour_students || []).length} คน · งวด 2 ใกล้/เกินกำหนด ${(d.due_installments || []).length} คน</div></div>
        <button type="button" class="bp-btn green" id="bpSendDigestLine" style="margin-left:auto">📲 ส่งสรุปเข้า LINE ครูตอนนี้</button>
      </div>
      <div class="bp-grid" style="grid-template-columns:repeat(auto-fit,minmax(280px,1fr))">
        <div class="bp-card"><b style="font-size:15px">📅 คาบเรียนวันนี้ (${(d.today_classes || []).length})</b><div style="margin-top:8px;display:grid;gap:6px">${(d.today_classes || []).length ? d.today_classes.map((x) => `<div style="padding:8px 10px;border-radius:10px;background:#faf8ff;font-size:13px"><b>${esc(x.student)}</b> · ${esc(x.course)}<div style="font-size:11.5px;color:#5f4d8e">${esc(x.schedule)}</div></div>`).join('') : '<div style="color:#8275a6;font-size:13px">ยังไม่มีคาบที่มีวันเรียนตรงกับวันนี้</div>'}</div></div>
        <div class="bp-card"><b style="font-size:15px">⏳ ชั่วโมงใกล้หมด ≤ 3 ชม. (${(d.low_hour_students || []).length})</b><div style="margin-top:8px;display:grid;gap:6px">${(d.low_hour_students || []).length ? d.low_hour_students.map((x) => `<div style="padding:8px 10px;border-radius:10px;background:#fff1f2;font-size:13px"><b>${esc(x.student)}</b> · ${esc(x.course)} — <b style="color:#be123c">เหลือ ${fmt(x.remaining)} ชม.</b></div>`).join('') : '<div style="color:#8275a6;font-size:13px">ยังไม่มีนักเรียนใกล้หมดชั่วโมง</div>'}</div></div>
        <div class="bp-card"><b style="font-size:15px">💳 งวดที่ 2 ใกล้ถึง/เกินกำหนด (${(d.due_installments || []).length})</b><div style="margin-top:8px;display:grid;gap:6px">${(d.due_installments || []).length ? d.due_installments.map((x) => `<div style="padding:8px 10px;border-radius:10px;background:${x.overdue ? '#fff1f2' : '#fffbeb'};font-size:13px"><b>${esc(x.student)}</b> · ${esc(x.group)} — <b>${money(x.amount)}</b> (กำหนด ${esc(x.due_date)})</div>`).join('') : '<div style="color:#8275a6;font-size:13px">ไม่มีงวดที่ 2 ใกล้กำหนดใน 3 วันนี้</div>'}</div></div>
      </div>`;
  }

  function renderAuditView() {
    const ACT_TH = {
      course_add: 'เพิ่มคอร์ส', course_schedule: 'แก้วันเรียน', course_adjust: 'ปรับชั่วโมง',
      course_pause: 'พักคอร์ส', course_resume: 'เปิดเรียนต่อ', course_cancel: 'ยกเลิกคอร์ส',
      course_delete: 'ลบคอร์สถาวร', course_transfer: 'โอนสิทธิ์คอร์ส', returning_link: 'เชื่อมนักเรียนเก่า',
      student_unlink_line: 'ยกเลิกเชื่อม LINE', student_archive: 'ซ่อน/ปิดบัญชี',
      student_restore: 'กู้คืนบัญชี', student_delete_hard: 'ลบสมาชิกถาวร',
      enrollment_revoke: 'ยกเลิกการเปิดคอร์ส', enrollment_delete_test: 'ลบใบสมัครทดสอบ',
      attendance_edit: 'แก้ชั่วโมงลงเวลา', attendance_delete: 'ลบคาบลงเวลาผิด'
    };
    return `
      <div class="bp-table-wrap"><table class="bp-table">
        <thead><tr><th>เวลา</th><th>ผู้ดำเนินการ</th><th>รายการ</th><th>เป้าหมาย</th><th>รายละเอียด</th></tr></thead>
        <tbody>${S.audits.length ? S.audits.map((a) => `
          <tr>
            <td style="white-space:nowrap">${dtThai(a.created_at)}</td>
            <td>${esc(a.actor)}</td>
            <td><span class="bp-badge">${esc(ACT_TH[a.action] || a.action)}</span></td>
            <td><b>${esc(a.target_label || '—')}</b></td>
            <td style="font-size:12px;color:#625587;max-width:280px;overflow-wrap:anywhere">${esc(JSON.stringify(a.detail || {}))}</td>
          </tr>`).join('') : '<tr><td colspan="5" style="text-align:center;padding:24px;color:#786a9e">ยังไม่มีประวัติการแก้ไข</td></tr>'}
        </tbody>
      </table></div>`;
  }

  function render() {
    const sec = document.getElementById('section-students20');
    if (!sec) return;
    sec.innerHTML = `
      <div class="bp-hero">
        <div>
          <small>BIOARE BACK-OFFICE PRO · V20.5</small>
          <h1>จัดการนักเรียน สมาชิก และคอร์สเรียน</h1>
          <p>หน้าเดียวจบ: แก้เบอร์/วันเรียน · เพิ่ม-พัก-โอนสิทธิ์-ลบคอร์ส · ยกเลิก LINE · ลบสมาชิก · สรุปรายรับ Excel · Audit Log</p>
        </div>
        <div class="bp-actions">
          <button type="button" class="bp-btn" id="bpRefresh">↻ รีเฟรช</button>
        </div>
      </div>
      <div class="bp-tabs">
        <button type="button" class="bp-tab ${S.tab === 'students' ? 'active' : ''}" data-bp-tab="students">🎓 นักเรียน &amp; คอร์ส (${(S.hub.students || []).filter((x) => !x.archived).length})</button>
        <button type="button" class="bp-tab ${S.tab === 'unlinked' ? 'active' : ''}" data-bp-tab="unlinked">👤 สมาชิกใหม่/รอเชื่อม (${(S.hub.unlinked_members || []).length})</button>
        <button type="button" class="bp-tab ${S.tab === 'finance' ? 'active' : ''}" data-bp-tab="finance">📊 สรุปรายรับ &amp; Excel</button>
        <button type="button" class="bp-tab ${S.tab === 'digest' ? 'active' : ''}" data-bp-tab="digest">🔔 สรุปประจำวันครู</button>
        <button type="button" class="bp-tab ${S.tab === 'audit' ? 'active' : ''}" data-bp-tab="audit">📜 ประวัติการแก้ (Audit)</button>
      </div>
      ${S.error ? `<div class="bp-card" style="background:#fff1f2;border-color:#fecdd3;color:#9f1239;font-weight:700">${esc(S.error)}</div>` : ''}
      ${S.loading ? '<div class="bp-card" style="text-align:center;padding:28px;color:#6c5e94">กำลังโหลดข้อมูล…</div>' :
        S.tab === 'students' ? renderStudentsView() :
        S.tab === 'unlinked' ? renderUnlinkedView() :
        S.tab === 'finance' ? renderFinanceView() :
        S.tab === 'digest' ? renderDigestView() : renderAuditView()}`;

    sec.querySelector('#bpRefresh').onclick = loadTab;
    sec.querySelectorAll('[data-bp-tab]').forEach((b) => { b.onclick = () => { S.tab = b.dataset.bpTab; loadTab(); }; });

    if (S.tab === 'students') {
      const searchEl = sec.querySelector('#bpSearch');
      if (searchEl) {
        searchEl.oninput = (e) => {
          const p = e.target.selectionStart;
          S.q = e.target.value;
          render();
          const ag = sec.querySelector('#bpSearch');
          if (ag) { ag.focus(); try { ag.setSelectionRange(p, p); } catch {} }
        };
      }
      sec.querySelectorAll('[data-flt]').forEach((b) => { b.onclick = () => { S.filter = b.dataset.flt; render(); }; });
      sec.querySelector('#bpAddStudentBtn')?.addEventListener('click', () => openEditStudent({}));
      const findS = (id) => (S.hub.students || []).find((x) => x.id === id);
      const findSC = (pair) => { const [sid, cid] = pair.split('|'); const s = findS(sid); return [s, (s?.courses || []).find((x) => x.id === cid)]; };
      sec.querySelectorAll('[data-st-edit]').forEach((b) => { b.onclick = () => openEditStudent(findS(b.dataset.stEdit)); });
      sec.querySelectorAll('[data-st-addcourse]').forEach((b) => { b.onclick = () => openAddCourse(findS(b.dataset.stAddcourse)); });
      sec.querySelectorAll('[data-st-del]').forEach((b) => { b.onclick = () => openDeleteStudentModal(findS(b.dataset.stDel)); });
      sec.querySelectorAll('[data-st-unlink]').forEach((b) => {
        b.onclick = async () => {
          const s = findS(b.dataset.stUnlink);
          if (!s || !confirm(`ยกเลิกการเชื่อม LINE ของ ${s.display_name} ? (น้องจะกดเชื่อมใหม่ได้ทันที)`)) return;
          try {
            const { error } = await db().rpc('bioare_mgr_student_action20', { p_student_id: s.id, p_user_id: s.user_id || null, p_action: 'unlink_line' });
            if (error) throw error;
            toast('ยกเลิกการเชื่อม LINE แล้ว');
            await loadTab();
          } catch (e) { toast(e?.message || 'ไม่สำเร็จ', 'error'); }
        };
      });
      sec.querySelectorAll('[data-c-sched]').forEach((b) => { b.onclick = () => { const [s, c] = findSC(b.dataset.cSched); if (s && c) openEditSchedule(s, c); }; });
      sec.querySelectorAll('[data-c-adj]').forEach((b) => { b.onclick = () => { const [s, c] = findSC(b.dataset.cAdj); if (s && c) openAdjustHours(s, c); }; });
      sec.querySelectorAll('[data-c-xfer]').forEach((b) => { b.onclick = () => { const [s, c] = findSC(b.dataset.cXfer); if (s && c) openTransferCourse(s, c); }; });
      sec.querySelectorAll('[data-c-del]').forEach((b) => { b.onclick = () => { const [s, c] = findSC(b.dataset.cDel); if (s && c) openDeleteCourseModal(s, c); }; });
      sec.querySelectorAll('[data-c-pause],[data-c-resume]').forEach((b) => {
        b.onclick = async () => {
          const act = b.dataset.cPause ? 'pause' : 'resume';
          const cid = b.dataset.cPause || b.dataset.cResume;
          try {
            const { error } = await db().rpc('bioare_mgr_course_action20', { p_enrollment_id: cid, p_action: act, p_payload: {} });
            if (error) throw error;
            if (act === 'resume') db()?.functions?.invoke('bioare-notify', { body: { action: 'dispatch-now' } }).catch(() => {});
            toast(act === 'pause' ? 'พักคอร์สแล้ว' : 'เปิดเรียนต่อและแจ้งเตือน LINE แล้ว ✓');
            await loadTab();
          } catch (e) { toast(e?.message || 'ไม่สำเร็จ', 'error'); }
        };
      });
    } else if (S.tab === 'unlinked') {
      sec.querySelectorAll('[data-u-unlink]').forEach((b) => {
        b.onclick = async () => {
          if (!confirm('ยกเลิกการเชื่อม LINE ของสมาชิกคนนี้?')) return;
          try {
            const { error } = await db().rpc('bioare_mgr_student_action20', { p_student_id: null, p_user_id: b.dataset.uUnlink, p_action: 'unlink_line' });
            if (error) throw error;
            toast('ยกเลิกเชื่อม LINE แล้ว');
            await loadTab();
          } catch (e) { toast(e?.message || 'ไม่สำเร็จ', 'error'); }
        };
      });
      sec.querySelectorAll('[data-u-del]').forEach((b) => {
        b.onclick = async () => {
          if (!confirm(`ยืนยันลบสมาชิก "${b.dataset.uName}" ถาวร? (ใช้กับบัญชีทดสอบหรือสมัครซ้ำ)`)) return;
          try {
            const { error } = await db().rpc('bioare_mgr_student_action20', { p_student_id: null, p_user_id: b.dataset.uDel, p_action: 'delete_hard', p_reason: 'ลบสมาชิกที่ยังไม่เชื่อมทะเบียน' });
            if (error) throw error;
            toast('ลบสมาชิกแล้ว');
            await loadTab();
          } catch (e) { toast(e?.message || 'ไม่สำเร็จ', 'error'); }
        };
      });
    } else if (S.tab === 'finance') {
      sec.querySelector('#bpFinMonth')?.addEventListener('change', (e) => { S.financeMonth = e.target.value || monthNow(); loadTab(); });
      sec.querySelector('#bpFinAll')?.addEventListener('click', () => { S.financeMonth = S.financeMonth === 'all' ? monthNow() : 'all'; loadTab(); });
      sec.querySelector('#bpExportCsv')?.addEventListener('click', exportFinanceCsv);
    } else if (S.tab === 'digest') {
      sec.querySelector('#bpSendDigestLine')?.addEventListener('click', sendDigestToLine);
    }
  }

  function boot() {
    window.BioAutoNotify = {
      dispatch: () => db()?.functions?.invoke('bioare-notify', { body: { action: 'dispatch-now' } }).catch(() => {})
    };
    if (!mountShell()) return;
    window.BioAdminPro = {
      open: (tab = 'students') => {
        S.tab = tab;
        document.querySelector('[data-section="students20"]')?.click();
      }
    };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 180));
  else setTimeout(boot, 180);
})();
