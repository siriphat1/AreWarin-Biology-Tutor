/* ==========================================================================
   BioAre 30.9 — Free Trial & 15-Min Consultation Booking Flow
   ========================================================================== */
(() => {
  'use strict';

  const esc = (v) =>
    String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const $ = (id) => document.getElementById(id);

  const DEFAULT_TUTORS = [
    { id: '', name: 'พี่อาร์', subject: 'ชีววิทยา', photo: '../website/assets/ar-profile.webp', days: ['วันจันทร์', 'วันอังคาร', 'วันพฤหัสบดี', 'วันเสาร์', 'วันอาทิตย์'], times: ['17:00 – 18:30 น.', '19:00 – 20:30 น.', '20:30 – 21:30 น.'] },
    { id: '', name: 'พี่ต่อ', subject: 'คณิตศาสตร์ · ฟิสิกส์ · ดาราศาสตร์', photo: '../website/portraits/tor.webp', days: ['วันจันทร์', 'วันอังคาร', 'วันพุธ', 'วันเสาร์'], times: ['17:00 – 18:30 น.', '19:00 – 20:30 น.'] },
    { id: '', name: 'พี่เอมมี่', subject: 'วิทยาศาสตร์ · ชีววิทยา (ปฏิบัติการ)', photo: '../website/portraits/emmy.webp', days: ['วันจันทร์', 'วันพุธ', 'วันศุกร์', 'วันเสาร์'], times: ['17:00 – 18:30 น.', '19:00 – 20:30 น.'] },
    { id: '', name: 'พี่ต้อง', subject: 'เคมี', photo: '../website/portraits/tong.webp', days: ['วันอังคาร', 'วันพฤหัสบดี', 'วันเสาร์', 'วันอาทิตย์'], times: ['17:00 – 18:30 น.', '19:00 – 20:30 น.'] }
  ];

  const DAY_NAMES = ['วันอาทิตย์', 'วันจันทร์', 'วันอังคาร', 'วันพุธ', 'วันพฤหัสบดี', 'วันศุกร์', 'วันเสาร์'];

  let tutors = [...DEFAULT_TUTORS];
  let activeTutorIdx = 0;
  let selectedDay = '';
  let selectedTime = '';

  function photoForTutor(name) {
    const n = String(name || '');
    if (/พี่อาร์|สุธาวริน/.test(n)) return '../website/assets/ar-profile.webp';
    if (/พี่ต่อ/.test(n)) return '../website/portraits/tor.webp';
    if (/พี่เอมมี่|พี่เอ็มมี่/.test(n)) return '../website/portraits/emmy.webp';
    if (/พี่ต้อง/.test(n)) return '../website/portraits/tong.webp';
    return '../website/assets/welcome.webp';
  }

  function runType(el, text) {
    if (!el) return;
    el.innerHTML = '<span class="t"></span><span class="tr30-caret" aria-hidden="true"></span>';
    const span = el.querySelector('.t');
    let i = 0;
    const timer = setInterval(() => {
      i++;
      span.textContent = text.slice(0, i);
      if (i >= text.length) {
        clearInterval(timer);
        setTimeout(() => el.querySelector('.tr30-caret')?.remove(), 350);
      }
    }, 24);
  }

  function renderScheduleChips() {
    const t = tutors[activeTutorIdx] || tutors[0];
    const days = t.days?.length ? t.days : ['วันจันทร์', 'วันพุธ', 'วันเสาร์', 'วันอาทิตย์'];
    const times = t.times?.length ? t.times : ['17:00 – 18:30 น.', '19:00 – 20:30 น.'];
    if (!days.includes(selectedDay)) selectedDay = days[0];
    if (!times.includes(selectedTime)) selectedTime = times[0];

    $('tr30DayChips').innerHTML = days
      .map((d) => `<button type="button" class="tr30-chip ${d === selectedDay ? 'active' : ''}" data-day="${esc(d)}">${esc(d)}</button>`)
      .join('');
    $('tr30TimeChips').innerHTML = times
      .map((tm) => `<button type="button" class="tr30-chip ${tm === selectedTime ? 'active' : ''}" data-time="${esc(tm)}"><i class="fa-regular fa-clock"></i> ${esc(tm)}</button>`)
      .join('');

    $('tr30DayChips').querySelectorAll('[data-day]').forEach((b) => {
      b.onclick = () => {
        selectedDay = b.dataset.day;
        renderScheduleChips();
      };
    });
    $('tr30TimeChips').querySelectorAll('[data-time]').forEach((b) => {
      b.onclick = () => {
        selectedTime = b.dataset.time;
        renderScheduleChips();
      };
    });
  }

  function renderTutors() {
    $('tr30TutorGrid').innerHTML = tutors
      .map(
        (t, idx) => `
      <button type="button" class="tr30-tutor-btn ${idx === activeTutorIdx ? 'active' : ''}" data-tidx="${idx}">
        <img src="${esc(t.photo)}" alt="${esc(t.name)}" onerror="this.onerror=null;this.src='../website/assets/welcome.webp'">
        <div>
          <strong>${esc(t.name)}</strong>
          <small>${esc(t.subject)}</small>
        </div>
      </button>`
      )
      .join('');

    $('tr30TutorGrid').querySelectorAll('[data-tidx]').forEach((b) => {
      b.onclick = () => {
        activeTutorIdx = Number(b.dataset.tidx);
        renderTutors();
        renderScheduleChips();
      };
    });
  }

  async function loadLiveTutors() {
    const db = window.AreWarinAPI?.sb;
    if (!db) return;
    try {
      const [dirRes, calRes] = await Promise.all([
        db.rpc('bioare_team_directory30').then((r) => r.data, () => null),
        db.rpc('bioare_calendar30').then((r) => r.data, () => null)
      ]);
      const list = Array.isArray(dirRes?.tutors) ? dirRes.tutors : Array.isArray(dirRes) ? dirRes : [];
      if (list.length) {
        const calRows = Array.isArray(calRes?.slots) ? calRes.slots : Array.isArray(calRes) ? calRes : [];
        tutors = list
          .filter((x) => x.active !== false && x.visible !== false)
          .map((x) => {
            const name = x.display_name || x.name || 'ติวเตอร์ BioAre';
            const mySlots = calRows.filter((s) => (s.tutor_id && s.tutor_id === x.id) || s.tutor_name === name);
            const daySet = [...new Set(mySlots.map((s) => DAY_NAMES[Number(s.weekday)] || s.day_label).filter(Boolean))];
            const timeSet = [...new Set(mySlots.map((s) => s.label || (s.start_time ? `${String(s.start_time).slice(0, 5)} – ${String(s.end_time).slice(0, 5)} น.` : '')).filter(Boolean))];
            const subj = Array.isArray(x.subjects) && x.subjects.length ? x.subjects.join(' · ') : x.subject || 'วิทยาศาสตร์';
            return {
              id: x.id || '',
              name,
              subject: subj,
              photo: photoForTutor(name),
              days: daySet.length ? daySet : ['วันจันทร์', 'วันพุธ', 'วันเสาร์', 'วันอาทิตย์'],
              times: timeSet.length ? timeSet : ['17:00 – 18:30 น.', '19:00 – 20:30 น.']
            };
          });
      }
    } catch {}
  }

  async function boot() {
    runType($('tr30TypeHead'), 'ยังไม่แน่ใจว่าจะเริ่มคอร์สไหนใช่ไหมครับ? จองปรึกษาหรือทดลองเรียนฟรีได้เลย ✨');

    // Prefill from logged-in user if available
    const db = window.AreWarinAPI?.sb;
    if (db) {
      try {
        const { data } = await db.auth.getUser();
        const m = data?.user?.user_metadata || {};
        if (m.full_name && !$('trName').value) $('trName').value = m.full_name;
        if (m.nickname && !$('trNick').value) $('trNick').value = m.nickname;
        if (m.phone && !$('trPhone').value) $('trPhone').value = m.phone;
      } catch {}
    }

    await loadLiveTutors();
    renderTutors();
    renderScheduleChips();

    $('tr30Form').addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const msg = $('tr30Msg');
      const btn = $('tr30Submit');
      msg.textContent = '';

      const name = $('trName').value.trim();
      const phone = $('trPhone').value.trim();
      const digits = phone.replace(/\D/g, '');
      if (!name) return (msg.textContent = 'กรุณากรอกชื่อนักเรียนหรือผู้ปกครองครับ');
      if (digits.length < 9) return (msg.textContent = 'กรุณากรอกเบอร์โทรศัพท์ให้ครบ 9–10 หลักครับ');

      const tutor = tutors[activeTutorIdx] || tutors[0];
      const bookingType = document.querySelector('input[name="booking_type"]:checked')?.value || 'consult';

      btn.disabled = true;
      btn.textContent = 'กำลังบันทึกคิวของคุณ…';

      try {
        const api = window.AreWarinAPI?.sb;
        if (!api) throw Error('เชื่อมต่อระบบไม่ได้');
        const { data, error } = await api.rpc('bioare_trial_create30', {
          p: {
            student_name: name,
            nickname: $('trNick').value.trim(),
            phone,
            line_id: $('trLine').value.trim(),
            grade: $('trGrade').value,
            subject: tutor.subject,
            tutor_id: tutor.id || null,
            tutor_name: tutor.name,
            booking_type: bookingType,
            preferred_day: selectedDay,
            preferred_time: selectedTime,
            goal_note: $('trGoal').value.trim()
          }
        });
        if (error || !data?.ok) throw Error(data?.message || error?.message || 'บันทึกคิวไม่สำเร็จ');

        $('tr30Form').hidden = true;
        $('tr30Done').hidden = false;
        $('tr30DoneSummary').innerHTML = [
          ['รหัสการจอง', data.booking_code || '-'],
          ['ประเภท', bookingType === 'trial' ? 'ทดลองเรียนฟรี 20 นาที' : 'ปรึกษาแผนการเรียนฟรี 15 นาที'],
          ['ผู้จอง', name],
          ['ติวเตอร์ & วิชา', `${tutor.name} (${tutor.subject})`],
          ['วันและเวลาที่เลือก', `${selectedDay} · ${selectedTime}`],
          ['เบอร์ติดต่อ', phone]
        ]
          .map(([k, v]) => `<div class="tr30-done-row"><span>${esc(k)}</span><strong>${esc(v)}</strong></div>`)
          .join('');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch (e) {
        msg.textContent = e?.message || 'จองคิวไม่สำเร็จ กรุณาลองใหม่อีกครั้งครับ';
      } finally {
        btn.disabled = false;
        btn.textContent = 'ยืนยันจองคิวฟรี →';
      }
    });
  }

  window.addEventListener('DOMContentLoaded', () => setTimeout(boot, 50));
})();
