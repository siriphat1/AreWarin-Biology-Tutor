/* ==========================================================================
   BioAre Unified Tutor Studio 29 — Controller
   Single portal for Tutors (strictly scoped to own students/courses)
   and Owner (full permissions over all tutors, students, and courses).
   ========================================================================== */
(() => {
  'use strict';

  const $ = (s) => document.querySelector(s);
  const esc = (v) =>
    String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const client = () => window.AreWarinAPI?.sb;

  const authWrap = $('#s29AuthWrap');
  const authForm = $('#s29AuthForm');
  const authMsg = $('#s29AuthMsg');
  const appWrap = $('#s29AppWrap');
  const rolePill = $('#s29RolePill');
  const mgrLink = $('#s29MgrLink');
  const navEl = $('#s29Nav');
  const timePane = $('#s29TimePane');
  const managePane = $('#s29ManagePane');
  const todayBanner = $('#s29TodayBanner');

  let state = null;
  let holidaysList = [];
  let examDatesList = [];
  let todayViewDay = 'today'; // 'today' | 'tomorrow'
  let todayScope = 'all'; // 'all' | 'mine' (manager toggle)
  let todayCollapsed = false;
  const route30=new URLSearchParams(location.search).get('tab');
  let time30=['group','meet','history','manual'].includes(route30)?route30:'';
  let videoSub = route30 === 'replays' ? 'replays' : route30 === 'bundles' ? 'bundles' : route30 === 'exams' ? 'exams' : 'courses'; // 'courses' | 'bundles' | 'replays' | 'exams'
  let activeTab=['teachers','events','live','video'].includes(route30)?route30:['replays','bundles','exams'].includes(route30)?'video':'classtime'; // 'classtime' | 'video' | 'events' | 'live' | 'teachers'
  let scheduleSub = 'calendar'; // 'calendar' | 'groups' | 'events' | 'availability'
  let availTutor = '';
  let searchTerm = '';
  let tutorFilter = '';
  let busy = false;
  let editing = null;
  let toastText = '';

  const TABS = [
    { id: 'classtime', label: 'ลงเวลาสอน & Google Meet' },
    { id: 'video', label: 'วิดีโอคอร์ส' },
    { id: 'events', label: 'ตารางเรียน' },
    { id: 'live', label: 'คอร์สสด' },
    { id: 'teachers', label: 'โปรไฟล์ของฉัน', ownerLabel: 'ทีมติวเตอร์' }
  ];

  const findTeacher = (id) => (state?.teachers || []).find((t) => t.id === id);
  const teacherName = (id) => esc(findTeacher(id)?.name || 'ไม่ระบุครู');

  const portraitFor = (name) => {
    if (name === 'พี่อาร์') return '../website/assets/ar-profile.webp';
    const slug = { พี่ต่อ: 'tor', พี่ต้อง: 'tong', พี่เอ็มมี่: 'emmy', พี่เอมมี่: 'emmy' }[name];
    return slug ? `../website/portraits/${slug}.webp` : '';
  };

  async function rpc(p) {
    const { data, error } = await client().rpc('bioare_manage28', { p });
    if (error) {
      throw Error(
        /PGRST202|42883/.test(error.code || '')
          ? 'ยังไม่ได้ติดตั้ง teaching28.sql และ ecosystem29.sql ในฐานข้อมูล'
          : error.code === '23505'
          ? 'ชื่อหรือบัญชีนี้ถูกใช้แล้ว'
          : error.message
      );
    }
    return data;
  }

  function renderNav(){
    const labels={classtime:'ลงเวลา',video:'วิดีโอ',events:'ตาราง',live:'คอร์สสด',teachers:state.manager?'ทีมครู':'โปรไฟล์'};
    navEl.innerHTML=TABS.map(({id})=>'<button type="button" class="s29-nav-btn '+(activeTab===id?'is-active':'')+'" aria-pressed="'+(activeTab===id)+'" data-s29-tab="'+id+'">'+BioCards30.icon(id==='classtime'?'time':id)+'<span>'+labels[id]+'</span></button>').join('');
  }

  function showTab(tabId, msg = '') {
    activeTab = tabId;
    const route=new URL(location.href);route.searchParams.set('tab',time30||tabId);history.replaceState(null,'',route);
    editing = null;
    if (msg) toastText = msg;
    renderNav();

    if (activeTab === 'classtime') {
      timePane.classList.remove('s29-hidden');
      managePane.classList.add('s29-hidden');
      renderTodayTeachingAlert();
      Promise.resolve(window.BioClassTime?.reload?.()).then(()=>{
        if(time30){document.querySelector('[data-ct-mode="'+time30+'"]')?.click();time30=''}
      });
    } else {
      todayBanner?.classList.add('s29-hidden');
      timePane.classList.add('s29-hidden');
      managePane.classList.remove('s29-hidden');
      renderManageList();
    }
  }

  function buildDayTeachingItems(targetIso, filterTutorId = '') {
    if (!state) return { items: [], holiday: null };
    const parseIso = (iso) => {
      const [y, m, d] = String(iso).split('-').map(Number);
      return new Date(Date.UTC(y, (m || 1) - 1, d || 1, 12, 0, 0));
    };
    const wdRaw = parseIso(targetIso).getUTCDay();
    const targetWd = wdRaw === 0 ? 7 : wdRaw;
    const hol = findHolidayForDate(targetIso);
    const groupMap = new Map((state.groups || []).map((g) => [String(g.id), g]));
    const fmtHM = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

    const items = [];
    const fixedGroupKeys = new Set();
    const fixedStudentKeys = new Set();

    // 1. Scheduled events on targetIso
    for (const ev of state.events || []) {
      if (filterTutorId && String(ev.tutor) !== String(filterTutorId)) continue;
      const stDt = new Date(ev.start);
      const enDt = new Date(ev.end);
      if (Number.isNaN(stDt.getTime()) || Number.isNaN(enDt.getTime())) continue;
      const stIso = stDt.toLocaleDateString('sv-SE', { timeZone: 'Asia/Bangkok' });
      if (stIso !== targetIso) continue;
      const stHM = stDt.toLocaleTimeString('en-GB', { timeZone: 'Asia/Bangkok', hour: '2-digit', minute: '2-digit', hour12: false });
      const enHM = enDt.toLocaleTimeString('en-GB', { timeZone: 'Asia/Bangkok', hour: '2-digit', minute: '2-digit', hour12: false });
      const stM = parseTimeMin(stHM);
      const enM = Math.max(stM + 30, parseTimeMin(enHM));
      const grp = ev.groupId ? groupMap.get(String(ev.groupId)) : null;
      const members = grp && Array.isArray(grp.members) ? grp.members : [];
      const who = ev.isGroup
        ? String(ev.name || grp?.name || ev.title || 'คลาสกลุ่ม').replace(/^👥\s*/, '')
        : (ev.nickname ? `${ev.nickname} (${ev.name})` : ev.name || 'นักเรียน');
      items.push({
        kind: ev.isGroup ? 'group' : 'private',
        startMin: stM,
        endMin: enM,
        startHM: stHM,
        endHM: enHM,
        who,
        course: ev.course || grp?.course || ev.title || '',
        tutorId: ev.tutor,
        tutorName: findTeacher(ev.tutor)?.name || 'ติวเตอร์',
        mode: ev.mode || grp?.mode || 'online',
        location: ev.location || grp?.location || '',
        meetingUrl: ev.meetingUrl || '',
        membersCount: grp ? Number(grp.membersCount || members.length || 0) : 1,
        members,
        paused: false
      });
      if (ev.groupId) fixedGroupKeys.add(`${ev.groupId}|${stHM}`);
      else fixedStudentKeys.add(`${String(ev.name || '').toLowerCase()}|${stHM}`);
    }

    // 2. Recurring Group Weekly Schedules
    for (const g of state.groups || []) {
      if (filterTutorId && String(g.tutor) !== String(filterTutorId)) continue;
      const schs = Array.isArray(g.schedules) ? g.schedules : [];
      if (!schs.length) continue;
      const gStart = g.startDate ? String(g.startDate).slice(0, 10) : '';
      const gEnd = g.endDate ? String(g.endDate).slice(0, 10) : '';
      if (gStart && targetIso < gStart) continue;
      if (gEnd && targetIso > gEnd) continue;
      const members = Array.isArray(g.members) ? g.members : [];
      for (const s of schs) {
        if (Number(s.weekday) !== targetWd) continue;
        const stM = parseTimeMin(s.start);
        const enM = parseTimeMin(s.end);
        if (!Number.isFinite(stM) || !Number.isFinite(enM) || enM <= stM) continue;
        const stHM = fmtHM(stM);
        if (fixedGroupKeys.has(`${g.id}|${stHM}`)) continue;
        items.push({
          kind: 'group',
          startMin: stM,
          endMin: enM,
          startHM: stHM,
          endHM: fmtHM(enM),
          who: g.name || 'คลาสกลุ่ม',
          course: g.course || 'คลาสกลุ่ม',
          tutorId: g.tutor,
          tutorName: findTeacher(g.tutor)?.name || 'ติวเตอร์',
          mode: g.mode || 'online',
          location: g.location || '',
          meetingUrl: '',
          membersCount: Number(g.membersCount || members.length || 0),
          members,
          paused: Boolean(hol)
        });
      }
    }

    // 3. Recurring 1-on-1 Weekly Students
    for (const r of state.roster || []) {
      if (filterTutorId && String(r.tutor) !== String(filterTutorId)) continue;
      const slots = Array.isArray(r.studySlots) ? r.studySlots : [];
      if (!slots.length) continue;
      for (const sl of slots) {
        if (Number(sl.weekday) !== targetWd) continue;
        const stM = parseTimeMin(sl.start);
        const enM = parseTimeMin(sl.end);
        if (!Number.isFinite(stM) || !Number.isFinite(enM) || enM <= stM) continue;
        const stHM = fmtHM(stM);
        if (fixedStudentKeys.has(`${String(r.name || '').toLowerCase()}|${stHM}`)) continue;
        items.push({
          kind: 'private',
          startMin: stM,
          endMin: enM,
          startHM: stHM,
          endHM: fmtHM(enM),
          who: r.nickname ? `${r.nickname} (${r.name})` : (r.name || 'นักเรียน'),
          course: r.course || 'เรียนเดี่ยว 1-on-1',
          tutorId: r.tutor,
          tutorName: findTeacher(r.tutor)?.name || 'ติวเตอร์',
          mode: 'online',
          location: '',
          meetingUrl: '',
          membersCount: 1,
          members: [],
          hoursLeft: r.hoursUnlimited ? '' : Number(r.hoursTotal || 0) > 0 ? `${Math.max(0, Number(r.hoursTotal) - Number(r.hoursUsed || 0))} ชม.` : '',
          paused: Boolean(hol)
        });
      }
    }

    items.sort((a, b) => a.startMin - b.startMin || a.who.localeCompare(b.who));
    return { items, holiday: hol };
  }

  function renderTodayTeachingAlert() {
    if (!todayBanner || !state) return;
    if (activeTab !== 'classtime') {
      todayBanner.classList.add('s29-hidden');
      return;
    }
    todayBanner.classList.remove('s29-hidden');
    const isMgr = !!state.manager;
    const ownTutorId = state.self || state.teachers.find((t) => /พี่อาร์/.test(t.name || ''))?.id || '';
    const filterTid = isMgr ? (todayScope === 'mine' ? ownTutorId : '') : ownTutorId;

    const todayIso = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Bangkok' });
    const tmDt = new Date(todayIso + 'T12:00:00+07:00');
    tmDt.setDate(tmDt.getDate() + 1);
    const tomorrowIso = tmDt.toLocaleDateString('sv-SE', { timeZone: 'Asia/Bangkok' });

    const todayData = buildDayTeachingItems(todayIso, filterTid);
    const tomorrowData = buildDayTeachingItems(tomorrowIso, filterTid);
    const viewIso = todayViewDay === 'tomorrow' ? tomorrowIso : todayIso;
    const cur = todayViewDay === 'tomorrow' ? tomorrowData : todayData;

    const nowParts = new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Bangkok', hour: '2-digit', minute: '2-digit', hour12: false }).split(':');
    const nowMin = Number(nowParts[0]) * 60 + Number(nowParts[1]);
    const activeCount = cur.items.filter((x) => !x.paused).length;
    const liveNow = todayViewDay === 'today' && cur.items.some((x) => !x.paused && nowMin >= x.startMin && nowMin < x.endMin);
    const dayDateLabel = new Date(viewIso + 'T12:00:00+07:00').toLocaleDateString('th-TH', {
      weekday: 'long', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Bangkok'
    });

    const countBadgeCls = liveNow ? 'is-live' : activeCount === 0 ? 'is-free' : '';
    const countBadgeTxt = liveNow
      ? `🟢 กำลังสอน · ${activeCount} คาบ`
      : activeCount > 0
        ? `${todayViewDay === 'tomorrow' ? 'พรุ่งนี้' : 'วันนี้'}มีสอน ${activeCount} คาบ`
        : (cur.holiday ? '🏖️ วันหยุดเรียน' : `${todayViewDay === 'tomorrow' ? 'พรุ่งนี้' : 'วันนี้'}ยังไม่มีคาบสอน`);

    const holStrip = cur.holiday
      ? `<div class="s29-today-hol"><span>🏖️</span><div><strong>${todayViewDay === 'tomorrow' ? 'พรุ่งนี้ตรงกับวันหยุด:' : 'วันนี้ตรงกับวันหยุด:'} ${esc(cur.holiday.title || 'วันหยุดเรียน')}</strong>${cur.holiday.note ? ` · ${esc(cur.holiday.note)}` : ' · คาบประจำสัปดาห์จะพักสอนอัตโนมัติ'}</div></div>`
      : '';

    const fmtStatus = (it) => {
      if (it.paused) return { cls: 'is-paused', label: '🏖️ งดสอน' };
      if (todayViewDay === 'tomorrow') return { cls: '', label: 'พรุ่งนี้' };
      if (nowMin >= it.startMin && nowMin < it.endMin) return { cls: 'is-now', label: '🟢 กำลังสอน' };
      if (nowMin >= it.endMin) return { cls: 'is-done', label: '✓ เสร็จแล้ว' };
      const diff = it.startMin - nowMin;
      if (diff <= 60) return { cls: '', label: `⏰ อีก ${diff} นาที` };
      const h = Math.floor(diff / 60);
      const m = diff % 60;
      return { cls: '', label: m ? `อีก ${h} ชม. ${m} น.` : `อีก ${h} ชม.` };
    };

    const rowsHtml = cur.items.length
      ? `<div class="s29-today-list">${cur.items.map((it) => {
          const st = fmtStatus(it);
          const memList = (it.members || []).slice(0, 6).map((m) => {
            const nm = typeof m === 'string' ? m : (m.nickname || m.name || '');
            return nm ? `<span>${esc(nm)}</span>` : '';
          }).filter(Boolean).join('');
          const memMore = (it.members || []).length > 6 ? `<span>+${it.members.length - 6} คน</span>` : '';
          return `<article class="s29-today-row ${st.cls}">
            <div class="s29-today-row-l">
              <div class="s29-today-time">
                <b>${esc(it.startHM)}–${esc(it.endHM)}</b>
                <small>${st.label}</small>
              </div>
              <div class="s29-today-info">
                <div class="s29-today-who">
                  <span>${it.kind === 'group' ? '👥' : '👤'} ${esc(it.who)}</span>
                  <span class="s29-today-tag ${it.kind === 'group' ? '' : 'is-pri'}">${it.kind === 'group' ? `คลาสกลุ่ม · ${it.membersCount} คน` : 'เรียนเดี่ยว'}</span>
                  ${isMgr && todayScope === 'all' ? `<span class="s29-today-tag is-tutor">${esc(it.tutorName)}</span>` : ''}
                  ${it.paused ? '<span class="s29-today-tag is-pause">พักตามวันหยุด</span>' : ''}
                </div>
                <div class="s29-today-meta">${esc(it.course)}${it.location ? ' · 📍 ' + esc(it.location) : it.mode === 'online' ? ' · 💻 Online' : ''}${it.hoursLeft ? ' · เหลือ ' + esc(it.hoursLeft) : ''}</div>
                ${memList ? `<div class="s29-today-members">${memList}${memMore}</div>` : ''}
              </div>
            </div>
            <div class="s29-today-acts">
              ${it.meetingUrl ? `<a class="s29-btn s29-btn--primary s29-btn--sm" href="${esc(it.meetingUrl)}" target="_blank" rel="noopener">เข้าห้อง ↗</a>` : ''}
              <button type="button" class="s29-btn s29-btn--sm" data-s29-today-act="open_gcal">ปฏิทิน →</button>
            </div>
          </article>`;
        }).join('')}</div>`
      : `<div class="s29-today-empty">
          <span>${todayViewDay === 'tomorrow' ? 'พรุ่งนี้ยังไม่มีคาบสอนในตารางครับ' : 'วันนี้ไม่มีคาบสอนในตารางครับ พักผ่อนหรือเตรียมสื่อการสอนได้เลย ✨'}</span>
          ${todayViewDay === 'today' && tomorrowData.items.filter((x) => !x.paused).length > 0
            ? `<button type="button" class="s29-btn s29-btn--sm" data-s29-today-day="tomorrow">ดูตารางพรุ่งนี้ (${tomorrowData.items.filter((x) => !x.paused).length} คาบ) →</button>`
            : `<button type="button" class="s29-btn s29-btn--sm" data-s29-today-act="open_gcal">🗓️ เปิดปฏิทินทั้งหมด</button>`}
        </div>`;

    todayBanner.innerHTML = `
      <div class="s29-today-card">
        <div class="s29-today-head">
          <div class="s29-today-hl">
            <div class="s29-today-ic">🔔</div>
            <div style="min-width:0">
              <div class="s29-today-title-row">
                <h2 class="s29-today-title">${todayViewDay === 'tomorrow' ? 'พรุ่งนี้สอนใครบ้าง' : 'วันนี้สอนใครบ้าง'}</h2>
                <span class="s29-today-count ${countBadgeCls}">${countBadgeTxt}</span>
              </div>
              <div class="s29-today-sub">${esc(dayDateLabel)}</div>
            </div>
          </div>
          <div class="s29-today-ctrls">
            <div class="s29-today-seg" role="tablist" aria-label="เลือกวัน">
              <button type="button" class="${todayViewDay === 'today' ? 'is-on' : ''}" data-s29-today-day="today">วันนี้ (${todayData.items.filter((x) => !x.paused).length})</button>
              <button type="button" class="${todayViewDay === 'tomorrow' ? 'is-on' : ''}" data-s29-today-day="tomorrow">พรุ่งนี้ (${tomorrowData.items.filter((x) => !x.paused).length})</button>
            </div>
            ${isMgr ? `<div class="s29-today-seg" role="tablist" aria-label="ขอบเขตครู">
              <button type="button" class="${todayScope === 'all' ? 'is-on' : ''}" data-s29-today-scope="all">ครูทุกคน</button>
              <button type="button" class="${todayScope === 'mine' ? 'is-on' : ''}" data-s29-today-scope="mine">ของฉัน</button>
            </div>` : ''}
            <button type="button" class="s29-btn s29-btn--sm" data-s29-today-act="open_gcal">🗓️ ปฏิทิน</button>
            <button type="button" class="s29-btn s29-btn--sm" data-s29-today-act="toggle_fold" aria-label="ย่อหรือขยาย">${todayCollapsed ? 'แสดง ▾' : 'ย่อ ▴'}</button>
          </div>
        </div>
        ${todayCollapsed ? '' : holStrip + rowsHtml}
      </div>
    `;

    todayBanner.querySelectorAll('[data-s29-today-day]').forEach((b) => {
      b.onclick = () => { todayViewDay = b.dataset.s29TodayDay; todayCollapsed = false; renderTodayTeachingAlert(); };
    });
    todayBanner.querySelectorAll('[data-s29-today-scope]').forEach((b) => {
      b.onclick = () => { todayScope = b.dataset.s29TodayScope; renderTodayTeachingAlert(); };
    });
    todayBanner.querySelectorAll('[data-s29-today-act="open_gcal"]').forEach((b) => {
      b.onclick = () => { scheduleSub = 'calendar'; showTab('events'); };
    });
    todayBanner.querySelector('[data-s29-today-act="toggle_fold"]')?.addEventListener('click', () => {
      todayCollapsed = !todayCollapsed;
      renderTodayTeachingAlert();
    });
  }

  function teacherOptions(current, includeAll = false) {
    const list = (state?.teachers || []).filter((t) => includeAll || t.active || t.id === current);
    const first = includeAll ? '<option value="">ครูทุกคน</option>' : '<option value="">เลือกติวเตอร์</option>';
    return first + list.map((t) => `<option value="${esc(t.id)}" ${current === t.id ? 'selected' : ''}>${esc(t.name)}</option>`).join('');
  }

  function parseTimeMin(hhmm) {
    const m = String(hhmm || '').match(/^(\d{1,2}):(\d{2})/);
    if (!m) return NaN;
    return Number(m[1]) * 60 + Number(m[2]);
  }

  function findHolidayForDate(iso) {
    if (!iso || !holidaysList.length) return null;
    return holidaysList.find((h) => h.starts && h.ends && iso >= h.starts && iso <= h.ends) || null;
  }

  function calcCourseForecast(schedules, startDateIso, totalHours, usedHours = 0) {
    const cleanSch = (schedules || [])
      .map((s) => {
        const stM = parseTimeMin(s.start);
        const enM = parseTimeMin(s.end);
        const dur = Number.isFinite(stM) && Number.isFinite(enM) && enM > stM ? (enM - stM) / 60 : 0;
        return { weekday: Number(s.weekday), start: s.start, end: s.end, hours: dur };
      })
      .filter((s) => s.weekday >= 1 && s.weekday <= 7 && s.hours > 0);
    if (!cleanSch.length) return null;

    const weeklyHours = cleanSch.reduce((a, b) => a + b.hours, 0);
    const weeklySessions = cleanSch.length;
    const todayBkk = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Bangkok' });
    const rawStart = startDateIso && /^\d{4}-\d{2}-\d{2}$/.test(startDateIso) ? startDateIso : todayBkk;
    const baseStart = usedHours > 0 && rawStart < todayBkk ? todayBkk : rawStart;
    const tot = Number(totalHours || 0);
    const used = Math.max(0, Number(usedHours || 0));
    const remHours = tot > 0 ? Math.max(0, tot - used) : 0;

    const addDaysIso = (iso, n) => {
      const d = new Date(iso + 'T12:00:00+07:00');
      d.setDate(d.getDate() + n);
      return d.toLocaleDateString('sv-SE', { timeZone: 'Asia/Bangkok' });
    };

    const targetHours = remHours > 0 ? remHours : weeklyHours * 4;
    const sessions = [];
    const skippedHolidays = [];
    let accHours = 0;
    for (let i = 0; i < 400 && accHours < targetHours - 0.001 && sessions.length < 120; i++) {
      const iso = addDaysIso(baseStart, i);
      const jsDay = new Date(iso + 'T12:00:00+07:00').getDay();
      const isoDay = jsDay === 0 ? 7 : jsDay;
      for (const s of cleanSch) {
        if (s.weekday !== isoDay) continue;
        const hol = findHolidayForDate(iso);
        if (hol) {
          skippedHolidays.push({ day: iso, title: hol.title || 'วันหยุด' });
          continue;
        }
        sessions.push({ day: iso, start: s.start, end: s.end, hours: s.hours });
        accHours += s.hours;
        if (accHours >= targetHours - 0.001 || sessions.length >= 120) break;
      }
    }
    const endDateIso = sessions.length ? sessions[sessions.length - 1].day : baseStart;
    const spanWeeks = Math.max(1, Math.ceil(targetHours / Math.max(0.25, weeklyHours)));
    const fmtThDate = (iso) => {
      const d = new Date(iso + 'T12:00:00+07:00');
      return Number.isFinite(+d) ? d.toLocaleDateString('th-TH', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Bangkok' }) : iso;
    };
    return {
      weeklyHours: Math.round(weeklyHours * 100) / 100,
      weeklySessions,
      totalHours: tot,
      usedHours: used,
      remainingHours: Math.round(remHours * 100) / 100,
      sessions,
      skippedHolidays,
      sessionsCount: sessions.length,
      weeksNeeded: spanWeeks,
      startDateIso: baseStart,
      endDateIso,
      endDateLabel: fmtThDate(endDateIso),
      isFinished: tot > 0 && remHours <= 0
    };
  }

  function renderManageList() {
    const isMgr = !!state.manager;
    const canAdd = isMgr || activeTab !== 'teachers';
    const formatLabel = (f) => ({ individual: 'เรียนเดี่ยว', group: 'เรียนกลุ่ม', both: 'เดี่ยว & กลุ่ม' }[f] || 'เดี่ยว & กลุ่ม');
    const dayNames = ['', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์', 'อาทิตย์'];
    const isCalendarView = activeTab === 'events' && scheduleSub === 'calendar';
    const isAvailView = activeTab === 'events' && scheduleSub === 'availability';
    const isGroupsView = activeTab === 'events' && scheduleSub === 'groups';
    const isStudentsView = activeTab === 'events' && scheduleSub === 'students';
    const isHolidaysView = activeTab === 'events' && scheduleSub === 'holidays';
    const isExamsView = activeTab === 'events' && scheduleSub === 'exams';
    const addLabel = {
      live: '＋ เพิ่มคอร์สสด',
      video: '＋ เพิ่มวิดีโอคอร์ส',
      teachers: '＋ เพิ่มติวเตอร์',
      events: isAvailView ? '＋ เพิ่มช่วงเวลาว่าง' : isHolidaysView ? '＋ แจ้งหยุดล่วงหน้า' : isExamsView ? '＋ เพิ่มสนามสอบ' : '＋ นัดคาบเรียน'
    }[activeTab];
    const heading =
      activeTab === 'teachers'
        ? isMgr
          ? 'ทีมติวเตอร์ทั้งหมด'
          : 'โปรไฟล์ของฉัน'
        : { live: 'คอร์สสด', video: 'วิดีโอคอร์ส', events: isCalendarView ? 'ปฏิทินตารางสอน' : isAvailView ? 'ตารางเวลาว่าง' : isGroupsView ? 'ตารางคลาสกลุ่ม' : isStudentsView ? 'ตารางเรียนเดี่ยว (1-on-1)' : isHolidaysView ? 'แจ้งหยุดเรียนล่วงหน้า' : isExamsView ? 'จัดการวันสนามสอบ' : 'ตารางเรียนล่วงหน้า' }[activeTab];

    const nowMsList = Date.now();
    const listData = (state[activeTab] || []).filter((x) => {
      if (activeTab === 'events' && scheduleSub === 'events' && x.end && new Date(x.end).getTime() < nowMsList) return false;
      const matchesTutor = !tutorFilter || tutorFilter === (activeTab === 'teachers' ? x.id : x.tutor);
      const hay = [x.name, x.title, x.full, x.subject, x.subjects, x.email, findTeacher(x.tutor)?.name].join(' ').toLowerCase();
      return matchesTutor && hay.includes(searchTerm.trim().toLowerCase());
    });

    const cardsHtml = listData.length
      ? listData
          .map((row) => {
            const id = row.id;
            let thumb = 'BA';
            let title = esc(row.title || row.name);
            let badgeText = '';
            let badgeOn = false;
            let meta = '';
            let actions = '';

            if (activeTab === 'teachers') {
              const pic = portraitFor(row.name);
              thumb = pic ? `<img src="${pic}" alt="">` : esc((row.name || 'T')[0]);
              title = `${esc(row.name)}${row.full ? ` · ${esc(row.full)}` : ''}`;
              badgeOn = !!row.active;
              badgeText = row.active ? 'เปิดโปรไฟล์' : 'พักโปรไฟล์';
              const courseCount = [...state.live, ...state.video].filter((c) => c.tutor === id).length;
              meta = `${esc((row.subjects || []).join(' · ') || 'ยังไม่ระบุวิชา')} · ${courseCount} คอร์ส${isMgr ? ` · ${esc(row.email || 'ยังไม่ผูกอีเมล')}` : ''}`;
              actions = `<button type="button" class="s29-btn s29-btn--sm" data-s29-act="tutor_card" data-id="${esc(id)}">🪪 บัตรติวเตอร์${window.BioStudioPWA30?.badgeHtml?.('2026-12-30') || ''}</button><button type="button" class="s29-btn s29-btn--sm" data-s29-act="edit" data-id="${esc(id)}">แก้ไขโปรไฟล์</button>`;
              if (isMgr) {
                actions += row.email
                  ? `<button type="button" class="s29-btn s29-btn--sm" data-s29-act="setpass" data-id="${esc(id)}">ตั้งรหัสผ่าน</button><button type="button" class="s29-btn s29-btn--sm" data-s29-act="permission" data-id="${esc(id)}">${row.enabled ? 'พักสิทธิ์' : 'เปิดสิทธิ์'}</button>`
                  : `<button type="button" class="s29-btn s29-btn--sm" data-s29-act="link" data-id="${esc(id)}">เชื่อมบัญชี</button><button type="button" class="s29-btn s29-btn--primary s29-btn--sm" data-s29-act="invite" data-id="${esc(id)}">สร้างบัญชีครู</button>`;
              }
            } else if (activeTab === 'events') {
              thumb = '<b>'+new Date(row.start).toLocaleString('th-TH',{day:'numeric',timeZone:'Asia/Bangkok'})+'</b><small>'+new Date(row.start).toLocaleString('th-TH',{month:'short',timeZone:'Asia/Bangkok'})+'</small>';
              title = `${esc(row.title)} · ${esc(row.name)}`;
              badgeOn = true;
              badgeText = row.isGroup ? 'คลาสกลุ่ม' : 'นัดแล้ว';
              const fmt = (d, o) => new Date(d).toLocaleString('th-TH', { timeZone: 'Asia/Bangkok', ...o });
              meta = `${teacherName(row.tutor)} · ${fmt(row.start, { dateStyle: 'medium', timeStyle: 'short' })} – ${fmt(row.end, { timeStyle: 'short' })} น.${row.location ? ' · 📍 ' + esc(row.location) : ''}${row.meetingUrl ? ' · 🔗 มีลิงก์เข้าเรียน' : ''}`;
              actions = (row.meetingUrl ? `<a class="s29-btn s29-btn--sm" href="${esc(row.meetingUrl)}" target="_blank" rel="noopener">เข้าห้อง ↗</a>` : '') +
                `<button type="button" class="s29-btn s29-btn--sm s29-btn--danger" data-s29-act="event_delete" data-id="${esc(id)}">ยกเลิกคาบ</button>`;
            } else if (activeTab === 'live') {
              thumb = 'สด';
              const appr = row.approval || 'approved';
              badgeOn = appr === 'approved' && !!row.active;
              badgeText = appr === 'pending' ? 'รออนุมัติจาก Manager' : appr === 'rejected' ? 'ไม่ผ่านอนุมัติ' : row.active ? 'เปิดรับสมัคร' : 'ปิดรับสมัคร';
              const rosterCount = (state.roster || []).filter((x) => x.courseId === id).length;
              meta = `${teacherName(row.tutor)} · ${esc(row.subject || 'ทั่วไป')} · ${formatLabel(row.studyFormat)} · นักเรียน ${rosterCount} รายการ`;
              const canToggle = isMgr || appr === 'approved';
              actions =
                `<button type="button" class="s29-btn s29-btn--sm" data-s29-act="preview" data-id="${esc(id)}">ดูตัวอย่าง</button>` +
                `<button type="button" class="s29-btn s29-btn--sm" data-s29-act="edit" data-id="${esc(id)}">แก้ไข</button>` +
                (canToggle ? `<button type="button" class="s29-btn s29-btn--sm" data-s29-act="toggle_course" data-kind="live" data-id="${esc(id)}">${row.active ? 'ปิดรับ' : 'เปิดรับ'}</button>` : '') +
                `<button type="button" class="s29-btn s29-btn--sm s29-btn--danger" data-s29-act="delete_course" data-kind="live" data-id="${esc(id)}" title="ลบคอร์สสด">🗑️ ลบ</button>`;
              if (isMgr && appr === 'pending') {
                actions =
                  `<button type="button" class="s29-btn s29-btn--primary s29-btn--sm" data-s29-act="approve_live" data-id="${esc(id)}">✓ อนุมัติเปิดรับ</button>` +
                  `<button type="button" class="s29-btn s29-btn--sm" data-s29-act="reject_live" data-id="${esc(id)}">ไม่อนุมัติ</button>` +
                  actions;
              }
            } else if (activeTab === 'video') {
              thumb = '▶';
              badgeOn = !!row.active;
              badgeText = row.active ? 'เปิดรับสมัคร' : 'ปิดรับ / ร่าง';
              meta = `${teacherName(row.tutor)} · ${esc(row.subject || 'ทั่วไป')} · ${(row.clips || []).length} บทเรียน · ${Number(row.price || 0).toLocaleString('th-TH')} บาท / อายุ ${row.days} วัน`;
              actions =
                `<button type="button" class="s29-btn s29-btn--sm" data-s29-act="preview" data-id="${esc(id)}">ดูตัวอย่าง</button>` +
                `<button type="button" class="s29-btn s29-btn--sm" data-s29-act="edit" data-id="${esc(id)}">แก้ไขคอร์ส</button>` +
                `<button type="button" class="s29-btn s29-btn--sm" data-s29-act="toggle_course" data-kind="video" data-id="${esc(id)}">${row.active ? 'ปิดรับ' : 'เปิดรับ'}</button>` +
                `<button type="button" class="s29-btn s29-btn--sm s29-btn--danger" data-s29-act="delete_course" data-kind="video" data-id="${esc(id)}" title="ลบวิดีโอคอร์ส">🗑️ ลบ</button>` +
                `<button type="button" class="s29-btn s29-btn--primary s29-btn--sm" data-s29-act="lessons" data-id="${esc(id)}">จัดการบทเรียน (${(row.clips || []).length})</button>`;
            }

            if(activeTab==='video'||activeTab==='live'){
              const video=activeTab==='video',tObj=findTeacher(row.tutor),teacher=tObj?.name,cardData={...row,kind:video?'video':'live',teacher,teacher_image:tObj?.imageUrl||'',tutor_id:row.tutor};
              if(video){
                const clock=BioCards30.icon('time'),book=BioCards30.icon('book');
                const totals=row.clips.reduce((n,x)=>n+Number(x.duration||0),0);
                const duration=totals>=3600?Math.floor(totals/3600)+' ชม. '+Math.floor(totals%3600/60)+' นาที':totals>=60?Math.floor(totals/60)+' นาที':totals+' วินาที';
                return '<article class="tile30 procard30">'+BioCards30.cover(cardData)+
                 '<div class="track30"><span class="s29-badge '+(badgeOn?'is-on':'')+'">'+badgeText+'</span><span>'+book+' '+row.clips.length+' บทเรียน</span><span>'+clock+' '+duration+'</span></div>'+
                 '<div class="tuition30"><strong>฿'+Number(row.price).toLocaleString('th-TH')+'</strong><span>เรียนได้ '+row.days+' วัน</span></div>'+
                 '<div class="controls30">'+actions.replace('แก้ไขคอร์ส','แก้ไข').replace(/จัดการบทเรียน \(\d+\)/,'จัดการบทเรียน ↗')+'</div></article>';
              }
              const info = video ? Number(row.price).toLocaleString('th-TH') + ' บาท · อายุ ' + row.days + ' วัน' : formatLabel(row.studyFormat);
              return '<article class="tile30">'+BioCards30.cover(cardData)+'<div class="meta30"><span class="s29-badge '+(badgeOn?'is-on':'')+'">'+badgeText+'</span><span>'+info+'</span></div>'+(actions?'<div class="controls30">'+actions.replace('แก้ไขคอร์ส','แก้ไข').replace('จัดการบทเรียน','บทเรียน')+'</div>':'')+'</article>';
            }
            return `
              <article class="s29-item">
                <div class="s29-item-left">
                  <div class="s29-item-thumb">${thumb}</div>
                  <div style="min-width:0">
                    <div class="s29-item-title">${title} <span class="s29-badge ${badgeOn ? 'is-on' : ''}">${badgeText}</span></div>
                    <div class="s29-item-meta">${meta}</div>
                  </div>
                </div>
                <div class="s29-item-actions">${actions}</div>
              </article>
            `;
          })
          .join('')
      : `<div class="s29-empty">${searchTerm || tutorFilter ? 'ไม่พบรายการที่ค้นหา' : 'ยังไม่มีรายการในหมวดนี้'}</div>`;


    const teacher=state.manager?'พี่อาร์':findTeacher(state.self)?.name;
    const key30=BioCards30.slug(teacher);
    const pic=portraitFor(teacher);
    const art30=activeTab==='events'?'assets/books':activeTab==='live'?'assets/welcome':key30&&key30!=='ar'?'subjects/'+key30:'assets/course';
    const img30=activeTab==='teachers'&&!isMgr&&pic?pic:'../website/'+art30+'.webp';
    const count30=state.video.reduce((n,c)=>n+c.clips.length,0);
    const ownTutorId = state.self || state.teachers.find((t) => /พี่อาร์/.test(t.name || ''))?.id || state.teachers[0]?.id || '';
    const activeAvailTutor = isMgr ? (availTutor || ownTutorId) : ownTutorId;
    const availForSelected = (state.availability || []).filter((x) => String(x.tutor) === String(activeAvailTutor));
    const groupsList = (state.groups || []).filter((g) => !tutorFilter || String(g.tutor) === String(tutorFilter));
    const studentsList = (state.roster || []).filter((r) => !tutorFilter || String(r.tutor) === String(tutorFilter));
    const todayBkkIso = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Bangkok' });
    const upcomingHols = (holidaysList || [])
      .filter((h) => h && h.starts && String(h.ends || h.starts) >= todayBkkIso)
      .sort((a, b) => String(a.starts).localeCompare(String(b.starts)));
    const sortedExams = [...(examDatesList || [])].sort((a, b) => String(a.exam_date || '').localeCompare(String(b.exam_date || '')));
    const total30 = isAvailView ? availForSelected.length : isGroupsView ? groupsList.length : isStudentsView ? studentsList.length : isHolidaysView ? upcomingHols.length : isExamsView ? sortedExams.length : state[activeTab].length;
    const activeAvailName = findTeacher(activeAvailTutor)?.name || 'ฉัน';
    const upcomingEvCount = (state.events || []).filter((x) => !x.end || new Date(x.end).getTime() >= nowMsList).length;
    const summary30={video:total30+' คอร์ส · '+count30+' บทเรียน',live:total30+' คอร์ส · '+state.live.filter(x=>x.active).length+' เปิดรับสมัคร',events:isCalendarView?'มุมมอง Google Calendar · แสดงคลาสกลุ่ม + เรียนเดี่ยว + คาบนัด + วันหยุด':isAvailView?activeAvailName+' · '+total30+' รอบเวลาในตารางว่าง':isGroupsView?total30+' คลาสกลุ่ม · ลิงก์เวลาไม่ว่างอัตโนมัติ':isStudentsView?total30+' นักเรียนเรียนเดี่ยว · ตั้งวัน-เวลา + ล็อกเวลาไม่ว่างเหมือนคลาสกลุ่ม':isHolidaysView?upcomingHols.length+' ประกาศหยุดเรียนล่วงหน้า · แสดงอัตโนมัติบนหน้าหลักนักเรียน & ข้ามวันหยุดในตารางสอน':isExamsView?sortedExams.length+' สนามสอบกลาง · แก้ไขแล้วอัปเดตแสดงในทุกคลาสทันที':upcomingEvCount+' นัดหมายล่วงหน้า',teachers:isMgr?total30+' โปรไฟล์':esc(findTeacher(state.self)?.full||teacher)};
    const sub30={video:isMgr?'วิดีโอทั้งหมด':'คอร์สของฉัน',live:'รายการคอร์สสด',events:isCalendarView?'ปฏิทินสอนแบบ Google Calendar (กดที่คาบเพื่อดูว่าสอนใครบ้าง)':isAvailView?'ตารางเวลาว่างของ '+activeAvailName:isGroupsView?'ตั้งวัน-เวลาเรียนของแต่ละคลาสกลุ่ม (ล็อกเวลาไม่ว่างให้อัตโนมัติ)':isStudentsView?'ตั้งวัน-เวลาเรียนของนักเรียนเรียนเดี่ยว (ซิงก์ปฏิทิน + ล็อกเวลาไม่ว่างอัตโนมัติ)':isHolidaysView?'ประกาศหยุดเรียนล่วงหน้า (แสดงในระบบนักเรียน + ปฏิทิน + คำนวณวันจบคอร์สอัตโนมัติ)':isExamsView?'จัดการวัน “สนามสอบที่ใกล้ถึง” (แก้ไขแล้วซิงก์แสดงให้นักเรียนทุกคลาสทันที)':'รายการนัดหมายคาบเรียน',teachers:isMgr?'รายชื่อผู้สอน':'ข้อมูลการสอน'};
    const scheduleSwitchHtml = activeTab === 'events'
      ? `<div class="s29-subtabs" role="tablist" aria-label="หมวดตาราง">
          <button type="button" class="s29-subtab ${scheduleSub === 'calendar' ? 'is-active' : ''}" data-s29-sched="calendar">🗓️ ปฏิทิน (Google Calendar)</button>
          <button type="button" class="s29-subtab ${scheduleSub === 'groups' ? 'is-active' : ''}" data-s29-sched="groups">👥 คลาสกลุ่ม (${(state.groups || []).length})</button>
          <button type="button" class="s29-subtab ${scheduleSub === 'students' ? 'is-active' : ''}" data-s29-sched="students">👤 เรียนเดี่ยว (${(state.roster || []).length})</button>
          <button type="button" class="s29-subtab ${scheduleSub === 'events' ? 'is-active' : ''}" data-s29-sched="events">📅 คาบนัดล่วงหน้า (${upcomingEvCount})</button>
          <button type="button" class="s29-subtab ${scheduleSub === 'holidays' ? 'is-active' : ''}" data-s29-sched="holidays">🏖️ แจ้งหยุด (${upcomingHols.length})</button>
          <button type="button" class="s29-subtab ${scheduleSub === 'exams' ? 'is-active' : ''}" data-s29-sched="exams">🎯 วันสอบ (${sortedExams.length})</button>
          <button type="button" class="s29-subtab ${scheduleSub === 'availability' ? 'is-active' : ''}" data-s29-sched="availability">⏰ ตารางว่าง (${availForSelected.length})</button>
        </div>`
      : '';

    let finalBodyHtml = `<div class="${['live','video'].includes(activeTab)?'tiles30':'s29-list'}">${cardsHtml}</div>`;
    if (isCalendarView) {
      finalBodyHtml = '<div id="s29GcalMount"></div>';
    } else if (isExamsView) {
      const fmtThD = (iso) => {
        const d = new Date(String(iso) + 'T12:00:00+07:00');
        return Number.isFinite(+d) ? d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Bangkok' }) : iso;
      };
      const daysDiff = (iso) => {
        const a = new Date(todayBkkIso + 'T12:00:00+07:00').getTime();
        const b = new Date(String(iso) + 'T12:00:00+07:00').getTime();
        return Math.round((b - a) / 86400000);
      };
      const grpLabel = { tcas: 'TCAS / ม.ปลาย', olympiad: 'สอวน.', m4: 'เข้า ม.4' };
      const filtExams = sortedExams.filter((ex) => {
        const hay = [ex.name, ex.short_name, ex.official_source, ex.exam_category, ex.tip, ...(ex.grades || [])].join(' ').toLowerCase();
        return hay.includes(searchTerm.trim().toLowerCase());
      });
      finalBodyHtml = filtExams.length
        ? `<div class="s29-list">${filtExams.map((ex) => {
            const iso = String(ex.exam_date || '').slice(0, 10);
            const diff = daysDiff(iso);
            const pill = diff < 0
              ? '<span style="display:inline-flex;align-items:center;padding:3px 9px;border-radius:999px;background:#fee2e2;color:#b91c1c;font-size:11.5px;font-weight:800">ผ่านมาแล้ว · กดแก้ปีใหม่ได้</span>'
              : diff === 0
                ? '<span style="display:inline-flex;align-items:center;padding:3px 9px;border-radius:999px;background:#dcfce7;color:#15803d;font-size:11.5px;font-weight:800">🔥 สอบวันนี้!</span>'
                : `<span style="display:inline-flex;align-items:center;padding:3px 9px;border-radius:999px;background:#ede9fe;color:#5b3ec0;font-size:11.5px;font-weight:800">อีก ${diff} วัน</span>`;
            const grds = Array.isArray(ex.grades) ? ex.grades.join(', ') : '';
            return `<article class="s29-item" style="align-items:flex-start">
              <div class="s29-item-left" style="align-items:flex-start">
                <div class="s29-item-thumb" style="background:linear-gradient(135deg,#ede9fe,#eef2ff);font-size:20px">${esc(ex.icon || '📘')}</div>
                <div style="min-width:0">
                  <div class="s29-item-title">${esc(ex.name)} ${pill} ${ex.is_verified ? '<span class="s29-badge is-on">✓ อัปเดตแล้ว</span>' : ''}</div>
                  <div class="s29-item-meta">📅 ${esc(fmtThD(iso))} · ${esc(ex.official_source || '')} · หมวด ${esc(grpLabel[ex.group] || ex.group || 'TCAS')}${grds ? ` · ชั้น ${esc(grds)}` : ''}</div>
                  ${ex.tip ? `<div style="margin-top:5px;font-size:12.5px;color:#5b5375;line-height:1.45">💡 ${esc(ex.tip)}</div>` : ''}
                  <div style="font-size:11.5px;color:#047857;font-weight:600;margin-top:5px">✓ ซิงก์แสดงผลใน “สนามสอบที่ใกล้ถึง” ของนักเรียนทุกคลาสอัตโนมัติ</div>
                </div>
              </div>
              <div class="s29-item-actions" style="flex-wrap:wrap">
                <button type="button" class="s29-btn s29-btn--primary s29-btn--sm" data-s29-act="exam_date_edit" data-id="${esc(ex.id)}">✏️ แก้ไขวันสอบ</button>
                <button type="button" class="s29-btn s29-btn--sm s29-btn--danger" data-s29-act="exam_date_delete" data-id="${esc(ex.id)}">ลบ</button>
              </div>
            </article>`;
          }).join('')}</div>`
        : `<div class="s29-empty">ยังไม่มีข้อมูลวันสนามสอบ<div style="margin-top:12px"><button type="button" class="s29-btn s29-btn--coral s29-btn--sm" data-s29-act="exam_date_new">＋ เพิ่มสนามสอบแรก</button></div></div>`;
    } else if (isHolidaysView) {
      const fmtThD = (iso) => {
        const d = new Date(String(iso) + 'T12:00:00+07:00');
        return Number.isFinite(+d) ? d.toLocaleDateString('th-TH', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Bangkok' }) : iso;
      };
      const daysUntilHol = (iso) => {
        const a = new Date(todayBkkIso + 'T12:00:00+07:00').getTime();
        const b = new Date(String(iso) + 'T12:00:00+07:00').getTime();
        return Math.round((b - a) / 86400000);
      };
      const filtHols = upcomingHols.filter((h) => {
        const hay = [h.title, h.note, h.starts, h.ends].join(' ').toLowerCase();
        return hay.includes(searchTerm.trim().toLowerCase());
      });
      finalBodyHtml = filtHols.length
        ? `<div class="s29-list">${filtHols.map((h) => {
            const st = String(h.starts);
            const en = String(h.ends || h.starts);
            const isNow = todayBkkIso >= st && todayBkkIso <= en;
            const diff = daysUntilHol(st);
            const pill = isNow
              ? '<span style="display:inline-flex;align-items:center;padding:3px 9px;border-radius:999px;background:#fef3c7;color:#92400e;font-size:11.5px;font-weight:800">🏖️ กำลังหยุดอยู่</span>'
              : `<span style="display:inline-flex;align-items:center;padding:3px 9px;border-radius:999px;background:#ede9fe;color:#5b3ec0;font-size:11.5px;font-weight:800">${diff === 1 ? 'พรุ่งนี้' : `อีก ${diff} วัน`}</span>`;
            const rangeTxt = st === en ? fmtThD(st) : `${fmtThD(st)} – ${fmtThD(en)}`;
            const lead = Number(h.lead_days || 30);
            return `<article class="s29-item" style="align-items:flex-start">
              <div class="s29-item-left" style="align-items:flex-start">
                <div class="s29-item-thumb" style="background:linear-gradient(135deg,#fff7ed,#fef3c7);color:#b45309">🏖️</div>
                <div style="min-width:0">
                  <div class="s29-item-title">${esc(h.title || 'วันหยุดเรียน')} ${pill}</div>
                  <div class="s29-item-meta">📅 ${esc(rangeTxt)} · แจ้งเตือนนักเรียนล่วงหน้า ${lead} วัน</div>
                  ${h.note ? `<div style="margin-top:6px;font-size:12.5px;color:#5b5375;line-height:1.5">💬 ${esc(h.note)}</div>` : ''}
                  <div style="font-size:11.5px;color:#047857;font-weight:600;margin-top:6px">✓ แสดงแบนเนอร์บนหน้าระบบนักเรียน + ตารางเรียน + ข้ามวันหยุดตอนคำนวณวันจบคอร์สอัตโนมัติ</div>
                </div>
              </div>
              <div class="s29-item-actions" style="flex-wrap:wrap">
                <button type="button" class="s29-btn s29-btn--sm" data-s29-act="holiday_edit" data-id="${esc(h.id)}">แก้ไข</button>
                <button type="button" class="s29-btn s29-btn--sm s29-btn--danger" data-s29-act="holiday_delete" data-id="${esc(h.id)}">ลบ</button>
              </div>
            </article>`;
          }).join('')}</div>`
        : `<div class="s29-empty">ยังไม่มีประกาศหยุดเรียนล่วงหน้า<div style="margin-top:12px"><button type="button" class="s29-btn s29-btn--coral s29-btn--sm" data-s29-act="holiday_new">＋ แจ้งหยุดเรียนล่วงหน้า</button></div></div>`;
    } else if (isStudentsView) {
      const filtStudents = studentsList.filter((r) => {
        const hay = [r.name, r.nickname, r.course, teacherName(r.tutor), r.studyScheduleText].join(' ').toLowerCase();
        return hay.includes(searchTerm.trim().toLowerCase());
      });
      finalBodyHtml = filtStudents.length
        ? `<div class="s29-list">${filtStudents.map((r) => {
            const schList = Array.isArray(r.studySlots) ? r.studySlots : [];
            const fc = schList.length && !r.hoursUnlimited && Number(r.hoursTotal || 0) > 0
              ? calcCourseForecast(schList, r.enrolledAt, r.hoursTotal, r.hoursUsed)
              : null;
            const schHtml = schList.length
              ? schList.map((s) => `<span style="display:inline-flex;align-items:center;gap:4px;padding:4px 10px;border-radius:999px;background:#e6faf3;color:#0f685f;font-size:12px;font-weight:700">🗓️ วัน${dayNames[s.weekday] || ''} ${esc(s.start)}–${esc(s.end)} น.</span>`).join(' ')
              : '<span style="font-size:12px;color:#9a8db8">ยังไม่ได้ตั้งวัน-เวลาเรียนประจำสัปดาห์</span>';
            const hrsInfo = r.hoursUnlimited
              ? ' · ∞ ไม่จำกัดชั่วโมง'
              : Number(r.hoursTotal || 0) > 0
                ? ` · ⏱️ ${Number(r.hoursUsed || 0)}/${Number(r.hoursTotal)} ชม.`
                : '';
            const finishBadge = fc
              ? (fc.isFinished
                  ? `<span class="s29-grp-finish-pill">✓ ครบชั่วโมงคอร์สแล้ว</span>`
                  : `<span class="s29-grp-finish-pill">🎓 คาดว่าจะจบ: ${esc(fc.endDateLabel)} (เหลือ ~${fc.sessionsCount} คาบ)</span>`)
              : '';
            const displayWho = r.nickname ? `${r.nickname} (${r.name})` : r.name;
            return `<article class="s29-item" style="align-items:flex-start">
              <div class="s29-item-left" style="align-items:flex-start">
                <div class="s29-item-thumb" style="background:linear-gradient(135deg,#e2faf2,#eef7ff);color:#0f685f">👤</div>
                <div style="min-width:0">
                  <div class="s29-item-title">${esc(displayWho)} <span class="s29-badge is-on">1-on-1</span></div>
                  <div class="s29-item-meta">${esc(r.course || 'คอร์สเรียนเดี่ยว')} · ${teacherName(r.tutor)}${hrsInfo}</div>
                  <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">${schHtml}${finishBadge}</div>
                  ${schList.length ? '<div style="font-size:11.5px;color:#047857;font-weight:600;margin-top:6px">🔒 ลิงก์ปิดเวลาว่าง (ไม่ว่าง/ติดสอน) อัตโนมัติ &amp; แสดงในปฏิทิน Google Calendar</div>' : ''}
                </div>
              </div>
              <div class="s29-item-actions" style="flex-wrap:wrap">
                <button type="button" class="s29-btn s29-btn--primary s29-btn--sm" data-s29-act="student_schedule" data-id="${esc(r.id)}">🗓️ ตั้งวัน/เวลาเรียน</button>
                <button type="button" class="s29-btn s29-btn--sm" data-s29-act="student_event" data-id="${esc(r.id)}">📅 นัดคาบเพิ่ม</button>
              </div>
            </article>`;
          }).join('')}</div>`
        : `<div class="s29-empty">${searchTerm || tutorFilter ? 'ไม่พบนักเรียนเรียนเดี่ยวที่ค้นหา' : 'ยังไม่มีนักเรียนเรียนเดี่ยวที่กำลังเรียนอยู่ในความดูแล'}</div>`;
    } else if (isGroupsView) {
      const filtGroups = groupsList.filter((g) => {
        const hay = [g.name, g.code, g.course, teacherName(g.tutor), g.location].join(' ').toLowerCase();
        return hay.includes(searchTerm.trim().toLowerCase());
      });
      finalBodyHtml = filtGroups.length
        ? `<div class="s29-list">${filtGroups.map((g) => {
            const schList = Array.isArray(g.schedules) ? g.schedules : [];
            const fc = schList.length ? calcCourseForecast(schList, g.startDate, g.includedHours, g.usedHours) : null;
            const schHtml = schList.length
              ? schList.map((s) => `<span style="display:inline-flex;align-items:center;gap:4px;padding:4px 10px;border-radius:999px;background:#f3efff;color:#5b3ec0;font-size:12px;font-weight:700">🗓️ วัน${dayNames[s.weekday] || ''} ${esc(s.start)}–${esc(s.end)} น.</span>`).join(' ')
              : '<span style="font-size:12px;color:#9a8db8">ยังไม่ได้ตั้งวัน-เวลาเรียนประจำสัปดาห์</span>';
            const hrsInfo = Number(g.includedHours || 0) > 0
              ? ` · ⏱️ ${Number(g.usedHours || 0)}/${Number(g.includedHours)} ชม.`
              : '';
            const finishBadge = fc
              ? (fc.isFinished
                  ? `<span class="s29-grp-finish-pill">✓ ครบชั่วโมงคอร์สแล้ว</span>`
                  : `<span class="s29-grp-finish-pill">🎓 คาดว่าจะจบ: ${esc(fc.endDateLabel)} (เหลือ ~${fc.sessionsCount} คาบ)</span>`)
              : '';
            return `<article class="s29-item" style="align-items:flex-start">
              <div class="s29-item-left" style="align-items:flex-start">
                <div class="s29-item-thumb" style="background:linear-gradient(135deg,#ede9fe,#f5f3ff);color:#5b3ec0">👥</div>
                <div style="min-width:0">
                  <div class="s29-item-title">${esc(g.name)} <span class="s29-badge is-on">${Number(g.membersCount || 0)} คน</span></div>
                  <div class="s29-item-meta">${esc(g.course || 'คลาสกลุ่ม')} · ${teacherName(g.tutor)} · ${g.mode === 'onsite' ? '📍 ' + esc(g.location || 'Onsite') : '💻 Online'}${hrsInfo}</div>
                  <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">${schHtml}${finishBadge}</div>
                  ${schList.length ? '<div style="font-size:11.5px;color:#047857;font-weight:600;margin-top:6px">🔒 ลิงก์ปิดเวลาว่าง (ไม่ว่าง/ติดสอน) อัตโนมัติ &amp; แสดงในระบบนักเรียน</div>' : ''}
                </div>
              </div>
              <div class="s29-item-actions" style="flex-wrap:wrap">
                <button type="button" class="s29-btn s29-btn--primary s29-btn--sm" data-s29-act="group_schedule" data-id="${esc(g.id)}">🗓️ ตั้งวัน/เวลาเรียน</button>
                <button type="button" class="s29-btn s29-btn--sm" data-s29-act="group_event" data-id="${esc(g.id)}">📅 นัดคาบเพิ่ม</button>
              </div>
            </article>`;
          }).join('')}</div>`
        : `<div class="s29-empty">${searchTerm || tutorFilter ? 'ไม่พบคลาสกลุ่มที่ค้นหา' : 'ยังไม่มีคลาสกลุ่มในความดูแลของคุณ (สร้างคลาสกลุ่มได้ใน Manager → คลาสกลุ่ม แล้วตั้งวัน-เวลาที่นี่ได้ทันที)'}</div>`;
    } else if (isAvailView) {
      const tutorPickerHtml = isMgr && state.teachers.length > 1
        ? `<div class="s29-avail-who" role="tablist" aria-label="เลือกดูตารางว่างของติวเตอร์">${state.teachers
            .filter((t) => t.active || String(t.id) === String(activeAvailTutor))
            .map((t) => {
              const sl = BioCards30?.slug?.(t.name) || '';
              const ph = BioCards30?.resolveTutorPhoto ? BioCards30.resolveTutorPhoto(t.imageUrl, sl, '../') : { src: portraitFor(t.name) || '../website/assets/mito.svg', fallback: '../website/assets/mito.svg' };
              const cnt = (state.availability || []).filter((x) => String(x.tutor) === String(t.id)).length;
              const isSelf = String(t.id) === String(ownTutorId);
              return `<button type="button" class="s29-who-btn ${String(t.id) === String(activeAvailTutor) ? 'is-active' : ''}" data-s29-who="${esc(t.id)}"><img src="${esc(ph.src)}" alt="" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='${esc(ph.fallback)}'"><span>${esc(t.name)}${isSelf ? ' (ของฉัน)' : ''}</span><small>${cnt}</small></button>`;
            })
            .join('')}</div>`
        : '';
      const availRows = availForSelected.filter((x) => {
        const hay = [dayNames[x.weekday], x.label, x.start, x.end, x.note].join(' ').toLowerCase();
        return hay.includes(searchTerm.trim().toLowerCase());
      });
      const dayCards = [1, 2, 3, 4, 5, 6, 7].map((w) => {
        const daySlots = availRows.filter((x) => Number(x.weekday) === w);
        return `<article class="s29-day-box ${daySlots.length ? 'has-slots' : ''}">
          <div class="s29-day-top"><strong>วัน${dayNames[w]}</strong><button type="button" class="s29-btn s29-btn--sm" data-s29-act="slot_new" data-id="${w}">＋ เพิ่มรอบ</button></div>
          <div class="s29-day-list">${
            daySlots.length
              ? daySlots.map((sl) => {
                  const open = sl.status === 'available';
                  return `<div class="s29-slot-row ${open ? '' : 'is-blocked'}">
                    <div class="s29-slot-info">
                      <b>${esc(sl.start)} – ${esc(sl.end)} น.</b>
                      <span class="s29-badge ${open ? 'is-on' : ''}">${open ? 'เปิดว่าง' : 'ปิดชั่วคราว'}</span>
                      <small>รับได้ ${Number(sl.capacity || 1)} ที่นั่ง${sl.note ? ' · ' + esc(sl.note) : ''}</small>
                    </div>
                    <div class="s29-slot-btns">
                      <button type="button" class="s29-btn s29-btn--sm" data-s29-act="slot_toggle" data-id="${esc(sl.id)}">${open ? 'ปิดชั่วคราว' : 'เปิดว่าง'}</button>
                      <button type="button" class="s29-btn s29-btn--sm s29-btn--danger" data-s29-act="slot_delete" data-id="${esc(sl.id)}">ลบ</button>
                    </div>
                  </div>`;
                }).join('')
              : '<div class="s29-day-empty">ยังไม่มีรอบว่างในวันนี้</div>'
          }</div>
        </article>`;
      }).join('');
      finalBodyHtml = `${tutorPickerHtml}<div class="s29-avail-days">${dayCards}</div>`;
    }

    const isVideoReplays = activeTab === 'video' && videoSub === 'replays';
    const isVideoBundles = activeTab === 'video' && videoSub === 'bundles';
    const isVideoExams = activeTab === 'video' && videoSub === 'exams';
    const newBdg = window.BioStudioPWA30?.badgeHtml?.('2026-12-31', 'NEW') || '';
    const videoSwitchHtml = activeTab === 'video'
      ? `<div class="s29-subswitch" role="tablist" aria-label="หมวดวิดีโอ">
          <button type="button" class="s29-subswitch-btn ${!isVideoReplays && !isVideoBundles && !isVideoExams ? 'is-active' : ''}" data-s29-vsub="courses" role="tab" aria-selected="${!isVideoReplays && !isVideoBundles && !isVideoExams}">🎬 วิดีโอคอร์ส <span class="s29-sub-cnt">${(state.video || []).length}</span></button>
          <button type="button" class="s29-subswitch-btn ${isVideoBundles ? 'is-active' : ''}" data-s29-vsub="bundles" role="tab" aria-selected="${isVideoBundles}">📦 แพครวม${newBdg}</button>
          <button type="button" class="s29-subswitch-btn ${isVideoReplays ? 'is-active' : ''}" data-s29-vsub="replays" role="tab" aria-selected="${isVideoReplays}">📼 เรียนย้อนหลัง${newBdg}</button>
          <button type="button" class="s29-subswitch-btn ${isVideoExams ? 'is-active' : ''}" data-s29-vsub="exams" role="tab" aria-selected="${isVideoExams}">📝 ข้อสอบ${newBdg}</button>
        </div>`
      : '';
    if (isVideoReplays || isVideoBundles || isVideoExams) {
      const mountId = isVideoBundles ? 's29BundlesMount' : isVideoExams ? 's29ExamsMount' : 's29ReplaysMount';
      managePane.innerHTML = `<div class="s29-panel view30-video ${isMgr ? 'all30' : ''}">${videoSwitchHtml}<div id="${mountId}"></div></div>`;
      managePane.querySelectorAll('[data-s29-vsub]').forEach((b) => {
        b.onclick = () => { videoSub = b.dataset.s29Vsub; renderManageList(); };
      });
      if (isVideoBundles) window.BioBundles30?.mount?.(managePane.querySelector('#' + mountId));
      else if (isVideoExams) window.BioExamAdmin30?.mount?.(managePane.querySelector('#' + mountId));
      else window.BioReplays30?.mount?.(managePane.querySelector('#' + mountId));
      return;
    }

    const addAct = isAvailView ? 'slot_new' : isHolidaysView ? 'holiday_new' : isExamsView ? 'exam_date_new' : 'new';
    const header30='<div class="prohero30"><div><small><i></i> '+esc(isMgr?'BioAre':teacher||'BioAre')+' &nbsp; / &nbsp; Studio</small><h1>'+(activeTab==='events'?(isAvailView?'ตารางว่างของฉัน':isHolidaysView?'แจ้งหยุดล่วงหน้า':isExamsView?'วันสนามสอบกลาง':'ตารางเรียน'):heading)+'</h1><p>'+summary30[activeTab]+'</p>'+(canAdd?'<button class="create30" type="button" data-s29-act="'+addAct+'">'+(activeTab==='video'?'＋ สร้างคอร์ส':addLabel)+'</button>':'')+'</div><img src="'+img30+'" alt=""></div>';
    managePane.innerHTML = `
      <div class="s29-panel view30-${activeTab} ${isMgr?"all30":""}">${videoSwitchHtml}${header30}
        ${scheduleSwitchHtml}
        <div class="s29-panel-head">
          <div>
            <h2>${sub30[activeTab]}</h2>
            <p>${isMgr ? 'จัดการคอร์สและผู้สอนทั้งหมด' : 'แสดงเฉพาะข้อมูลที่คุณดูแล'}</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" aria-label="ค้นหารายการ" class="search30" onclick="this.closest('.s29-panel').classList.toggle('searching30');document.getElementById('s29Search')?.focus()"><svg viewBox="0 0 24 24" width="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg></button><button type="button" class="s29-btn s29-btn--sm" data-s29-act="refresh" aria-label="รีเฟรช">↻</button>
            ${canAdd ? `<button type="button" class="s29-btn s29-btn--coral s29-btn--sm" data-s29-act="${addAct}">${activeTab==="video"?"＋ เพิ่มคอร์ส":addLabel}</button>` : ''}
          </div>
        </div>
        <div class="s29-toolbar"${isAvailView ? ' style="display:none"' : ''}>
          <input type="search" id="s29Search" placeholder="${isHolidaysView ? 'ค้นหาประกาศวันหยุด...' : isExamsView ? 'ค้นหาชื่อสนามสอบ เช่น NETSAT, A-Level, สอวน....' : 'ค้นหาชื่อคอร์ส วิชา หรือนักเรียน...'}" value="${esc(searchTerm)}">
          ${isMgr && activeTab !== 'teachers' && !isHolidaysView && !isExamsView ? `<select id="s29TutorFilter" aria-label="กรองตามติวเตอร์">${teacherOptions(tutorFilter, true)}</select>` : ''}
        </div>
        ${finalBodyHtml}
        <div class="s29-toast" role="status">${esc(toastText)}</div>
      </div>
    `;

    if(searchTerm||tutorFilter||isMgr)managePane.querySelector('.s29-panel')?.classList.add('searching30');
    managePane.querySelectorAll('[data-s29-vsub]').forEach((b) => {
      b.onclick = () => { videoSub = b.dataset.s29Vsub; renderManageList(); };
    });
    $('#s29Search')?.addEventListener('input', (e) => {
      searchTerm = e.target.value;
      renderManageList();
      const inp = $('#s29Search');
      if (inp) {
        inp.focus();
        inp.setSelectionRange(inp.value.length, inp.value.length);
      }
    });
    $('#s29TutorFilter')?.addEventListener('change', (e) => {
      tutorFilter = e.target.value;
      renderManageList();
    });

    if (isCalendarView && window.BioStudioGCal30?.mount) {
      window.BioStudioGCal30.mount(managePane.querySelector('#s29GcalMount'), {
        state,
        holidays: holidaysList,
        tutorFilter,
        searchTerm,
        onEditGroup: (gid) => {
          const g = (state.groups || []).find((x) => x.id === gid);
          if (g) renderForm('group_schedule_save', g);
        },
        onEditStudent: (rid) => {
          const st = (state.roster || []).find((x) => x.id === rid);
          if (st) renderForm('student_schedule_save', st);
        },
        onDeleteEvent: async (evId) => {
          if (!confirm('ยืนยันยกเลิกคาบเรียนนัดหมายนี้ใช่ไหมครับ?')) return;
          try {
            await rpc({ op: 'event_delete', id: evId });
            await loadStudioState('ยกเลิกคาบเรียนเรียบร้อยแล้ว');
          } catch (e) {
            toastText = e.message || 'ไม่สามารถยกเลิกคาบเรียนได้';
            renderManageList();
          }
        }
      });
    }
  }

  function renderLessons(videoId) {
    const v = (state.video || []).find((x) => x.id === videoId);
    if (!v) return renderManageList();
    const sheetMap = new Map((v.chapterSheets || []).map((cs) => [String(cs.chapter || '').trim(), cs]));
    const groups = new Map();
    (v.clips || []).forEach((l) => {
      const ch = String(l.chapter || 'บทเรียนทั่วไป').trim();
      if (!groups.has(ch)) groups.set(ch, []);
      groups.get(ch).push(l);
    });
    for (const cs of v.chapterSheets || []) {
      const ch = String(cs.chapter || '').trim();
      if (ch && !groups.has(ch)) groups.set(ch, []);
    }

    const fmtMin = (sec) => `${Math.floor((sec || 0) / 60)}:${String((sec || 0) % 60).padStart(2, '0')}`;
    const chaptersHtml = groups.size
      ? [...groups.entries()]
          .map(([chap, items], gIdx) => {
            const chSheet = sheetMap.get(chap);
            const chSec = items.reduce((s, x) => s + Number(x.duration || 0), 0);
            const subHtml = items.length
              ? items
                  .map(
                    (l, subIdx) => `
                  <article class="s29-sub-item">
                    <div class="s29-sub-num">${gIdx + 1}.${subIdx + 1}</div>
                    <div class="s29-sub-body">
                      <strong>${esc(l.title)} ${l.free ? '<span class="s29-badge is-on">ดูฟรี</span>' : ''} ${l.hasVideo === false ? '<span class="s29-badge">⏳ รออัปโหลดคลิป</span>' : ''}</strong>
                      <small>${l.hasVideo === false ? 'ยังไม่ได้แนบวิดีโอ (กดแก้ไขเพื่อเพิ่มคลิปภายหลัง)' : '⏱ ' + fmtMin(l.duration) + ' นาที'}${l.sheet ? ' · 📎 มีชีทเฉพาะบทเรียนย่อย' : ''}</small>
                    </div>
                    <button type="button" class="s29-btn s29-btn--sm" data-s29-act="clip" data-id="${esc(videoId)}/${esc(l.id)}">แก้ไข</button>
                  </article>`
                  )
                  .join('')
              : '<div class="s29-sub-empty">ยังไม่มีบทเรียนย่อยในบทนี้ · กด “＋ เพิ่มบทเรียนย่อย” ด้านบนได้เลย</div>';

            return `
              <section class="s29-chap-group">
                <header class="s29-chap-head">
                  <div class="s29-chap-title">
                    <span class="s29-chap-no">บทที่ ${gIdx + 1}</span>
                    <div>
                      <strong>${esc(chap)}</strong>
                      <small>${items.length} บทเรียนย่อย · รวม ${fmtMin(chSec)} นาที${chSheet ? ` · 📎 ${esc(chSheet.title || 'มีชีทประจำบทแล้ว')}` : ''}</small>
                    </div>
                  </div>
                  <div class="s29-chap-acts">
                    <button type="button" class="s29-btn s29-btn--sm ${chSheet ? 'is-sheet-ok' : ''}" data-s29-act="chapter_sheet" data-id="${esc(videoId)}" data-chapter="${esc(chap)}">${chSheet ? '📎 แก้ไขชีทประจำบท ✓' : '📎 เพิ่มชีทประจำบท'}${window.BioStudioPWA30?.badgeHtml?.('2026-12-30') || ''}</button>
                    <button type="button" class="s29-btn s29-btn--primary s29-btn--sm" data-s29-act="clip_in_chapter" data-id="${esc(videoId)}" data-chapter="${esc(chap)}">＋ บทเรียนย่อย${window.BioStudioPWA30?.badgeHtml?.('2026-12-30') || ''}</button>
                  </div>
                </header>
                <div class="s29-sub-list">${subHtml}</div>
              </section>`;
          })
          .join('')
      : '<div class="s29-empty">ยังไม่มีบทเรียน กด “＋ เพิ่มบท / บทเรียนย่อย” แล้วค่อยเปิดรับสมัครคอร์สครับ</div>';

    const allSec = (v.clips || []).reduce((s, x) => s + Number(x.duration || 0), 0);
    const totalDurTxt = allSec >= 3600 ? `${Math.floor(allSec / 3600)} ชม. ${Math.floor((allSec % 3600) / 60)} นาที` : allSec >= 60 ? `${Math.floor(allSec / 60)} นาที` : allSec > 0 ? `${allSec} วินาที` : 'ยังไม่มีคลิป';
    managePane.innerHTML = `
      <div class="s29-panel">
        <div class="s29-panel-head">
          <div>
            <button type="button" class="s29-btn s29-btn--sm" data-s29-act="back" style="margin-bottom:10px">← กลับไปวิดีโอคอร์ส</button>
            <h2>${esc(v.title)}</h2>
            <div style="margin-top:6px;display:flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:13px;color:#5b5375">
              <span style="display:inline-flex;align-items:center;gap:4px;padding:3px 10px;border-radius:999px;background:#f3f0ff;color:#4c2fa0;font-weight:700">⏱ ความยาวรวมอัตโนมัติ: ${esc(totalDurTxt)}</span>
              <span>· ${(v.clips || []).length} บทเรียนย่อย · เพิ่มบทย่อยล่วงหน้าไว้ก่อนแล้วค่อยแนบคลิปทีหลังได้</span>
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="s29-btn s29-btn--sm" data-s29-act="edit" data-id="${esc(videoId)}">แก้ไขคอร์ส / เปิดรับสมัคร</button>
            <button type="button" class="s29-btn s29-btn--coral s29-btn--sm" data-s29-act="clip" data-id="${esc(videoId)}">＋ เพิ่มบท / บทเรียนย่อย</button>
          </div>
        </div>
        <div class="s29-chap-stack">${chaptersHtml}</div>
        <div class="s29-toast" role="status">${esc(toastText)}</div>
      </div>
    `;
  }

  function renderForm(op, row = {}, lesson = null) {
    editing = { op, row, lesson };
    const isMgr = !!state.manager;
    const isTeacherOp = ['profile', 'teacher'].includes(op);
    const item = op === 'clip' ? lesson || {} : row;

    const field = (k, label, type = 'text', attr = '', val = item[k]) =>
      `<label class="s29-field">${label}<input name="${k}" type="${type}" ${attr} value="${esc(val)}"></label>`;
    const check = (k, label, yes = item[k]) =>
      `<label class="s29-check"><input type="checkbox" name="${k}" ${yes ? 'checked' : ''}><span>${label}</span></label>`;

    let fieldsHtml = '';
    if (op === 'exam_date_save') {
      const todayBkk = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Bangkok' });
      const curGrades = new Set(Array.isArray(row.grades) && row.grades.length ? row.grades : ['ม.4', 'ม.5', 'ม.6']);
      const allGrades = ['ม.1', 'ม.2', 'ม.3', 'ม.4', 'ม.5', 'ม.6', 'ซิ่ว'];
      fieldsHtml =
        `<div style="padding:13px 15px;border-radius:16px;background:linear-gradient(135deg,#f5f2ff 0%,#eef6ff 100%);border:1.5px solid #ddd4fb;color:#3d2a85;font-size:13px;line-height:1.6">
          <strong style="display:block;font-size:14px;color:#22184c">🎯 แก้ไข / เพิ่มกำหนดการสนามสอบกลาง</strong>
          <span>เมื่อบันทึกแล้ว การ์ด “สนามสอบที่ใกล้ถึง” และตัวนับถอยหลังจะอัปเดตตรงกันในทุกคลาสของนักเรียนทันทีครับ</span>
        </div>` +
        field('name', 'ชื่อสนามสอบ (แสดงบนการ์ด)', 'text', 'required maxlength="100" placeholder="เช่น A-Level ชีววิทยา & วิชาสามัญ (TCAS70)"', row.name || '') +
        `<div class="s29-pair">${field('shortName', 'ชื่อสั้น (ไม่บังคับ)', 'text', 'maxlength="36" placeholder="เช่น A-Level, NETSAT รอบ 1"', row.short_name || '')}${field('examDate', 'วันสอบจริง (ค.ศ.)', 'date', 'required', row.exam_date ? String(row.exam_date).slice(0, 10) : todayBkk)}</div>` +
        `<div class="s29-pair">
          <label class="s29-field">หมวดสนามสอบ<select name="examGroup">
            <option value="tcas" ${(row.group || 'tcas') === 'tcas' ? 'selected' : ''}>TCAS / ม.ปลาย (A-Level, NETSAT, TGAT/TPAT)</option>
            <option value="olympiad" ${row.group === 'olympiad' ? 'selected' : ''}>สอวน. / โอลิมปิกวิชาการ</option>
            <option value="m4" ${row.group === 'm4' ? 'selected' : ''}>สอบเข้า ม.4 (เตรียมอุดมฯ / MWIT)</option>
          </select></label>
          ${field('officialSource', 'หน่วยงานจัดสอบ', 'text', 'maxlength="80" placeholder="เช่น ทปอ. (myTCAS), มหาวิทยาลัยขอนแก่น"', row.official_source || 'ทปอ. (myTCAS)')}
        </div>` +
        `<div class="s29-pair">${field('examCategory', 'แท็กหมวดข้อสอบ', 'text', 'maxlength="40" placeholder="เช่น A-Level, NETSAT, สอวน., เข้า ม.4"', row.exam_category || 'A-Level')}${field('icon', 'ไอคอน (อิโมจิ)', 'text', 'maxlength="8" placeholder="📘"', row.icon || '📘')}</div>` +
        `<div class="s29-field"><span>แสดงแนะนำสำหรับระดับชั้น</span><div class="s29-grade-picks">${allGrades
          .map((g) => `<label class="s29-grade-pick"><input type="checkbox" name="examGrades" value="${esc(g)}" ${curGrades.has(g) ? 'checked' : ''}><span>${esc(g)}</span></label>`)
          .join('')}</div></div>` +
        `<label class="s29-field">คำแนะนำสั้นๆ สำหรับนักเรียน (ไม่บังคับ)<textarea name="tip" rows="2" maxlength="200" placeholder="เช่น เน้นโจทย์วิเคราะห์การทดลอง พันธุศาสตร์ และระบบร่างกาย">${esc(row.tip || '')}</textarea></label>`;
    } else if (op === 'holiday_save') {
      const todayBkk = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Bangkok' });
      fieldsHtml =
        `<div style="padding:13px 15px;border-radius:16px;background:linear-gradient(135deg,#fff7ed 0%,#fef3c7 100%);border:1.5px solid #fde68a;color:#92400e;font-size:13px;line-height:1.6">
          <strong style="display:block;font-size:14px;color:#78350f">📢 ประกาศหยุดเรียนล่วงหน้า</strong>
          <span>เมื่อบันทึกแล้ว ระบบจะแสดงป้ายแจ้งหยุดบนหน้าแรกของนักเรียน + ปฏิทินตารางเรียน และข้ามวันหยุดให้อัตโนมัติตอนคำนวณวันจบคอร์สครับ</span>
        </div>` +
        field('title', 'ชื่อวันหยุด / เหตุผลการแจ้งหยุด', 'text', 'required maxlength="120" placeholder="เช่น หยุดวันสงกรานต์, ติดภารกิจราชการ, งดสอนชั่วคราว"', row.title || '') +
        `<div class="s29-pair">${field('starts', 'วันที่เริ่มหยุด', 'date', 'required', row.starts || todayBkk)}${field('ends', 'ถึงวันที่ (ถ้าหยุดวันเดียวให้ใส่วันเดียวกัน)', 'date', 'required', row.ends || row.starts || todayBkk)}</div>` +
        field('leadDays', 'แสดงประกาศแจ้งนักเรียนล่วงหน้า (วัน)', 'number', 'min="0" max="365" required', Number(row.lead_days ?? 30)) +
        `<label class="s29-field">ข้อความเพิ่มเติมถึงนักเรียน (ไม่บังคับ · เช่น วันชดเชยหรือหมายเหตุ)<textarea name="note" rows="3" maxlength="240" placeholder="เช่น ขอหยุดสอนชั่วคราวครับ ชดเชยสัปดาห์ถัดไปหรือทบทวนวิดีโอได้เลย">${esc(row.note || '')}</textarea></label>`;
    } else if (op === 'slot_save') {
      const defDay = Number(row.weekday) || 1;
      const ownTutorId = state.self || state.teachers.find((t) => /พี่อาร์/.test(t.name || ''))?.id || state.teachers[0]?.id || '';
      const defTutor = isMgr ? (availTutor || row.tutor || ownTutorId) : ownTutorId;
      const dayLabels = [[1, 'จ.'], [2, 'อ.'], [3, 'พ.'], [4, 'พฤ.'], [5, 'ศ.'], [6, 'ส.'], [7, 'อา.']];
      const templates = state.templates || [];
      fieldsHtml =
        (isMgr
          ? `<label class="s29-field">ติวเตอร์<select name="tutor" required>${teacherOptions(defTutor, false)}</select></label>`
          : `<p style="margin:0;font-weight:600;color:var(--teal-deep)">ผู้สอน: ${teacherName(ownTutorId)}</p>`) +
        `<div class="s29-field"><span>เลือกวันในสัปดาห์ (เลือกได้หลายวันพร้อมกัน)</span><div class="s29-day-picks">${dayLabels
          .map(([d, lb]) => `<label class="s29-day-pick"><input type="checkbox" name="weekdays" value="${d}" ${d === defDay ? 'checked' : ''}><span>${lb}</span></label>`)
          .join('')}</div></div>` +
        (templates.length
          ? `<label class="s29-field">เลือกช่วงเวลามาตรฐาน (หรือเว้นว่างเพื่อกำหนดเวลาเองด้านล่าง)<select name="templateId"><option value="">กำหนดเวลาเอง</option>${templates
              .map((t) => `<option value="${esc(t.id)}">${esc(t.label)} (${esc(t.start)}–${esc(t.end)})</option>`)
              .join('')}</select></label>`
          : '') +
        `<div class="s29-pair">${field('start', 'เวลาเริ่ม (กำหนดเอง)', 'time', '', '17:00')}${field('end', 'เวลาสิ้นสุด (กำหนดเอง)', 'time', '', '18:30')}</div>` +
        `<div class="s29-pair">${field('capacity', 'จำนวนที่รับ (ที่นั่ง)', 'number', 'min="1" max="100" required', 1)}<label class="s29-field">สถานะ<select name="status"><option value="available" selected>เปิดว่างให้จอง</option><option value="blocked">ปิดชั่วคราว</option></select></label></div>` +
        field('note', 'หมายเหตุ (ไม่บังคับ)', 'text', 'maxlength="120" placeholder="เช่น รับเฉพาะ ม.ปลาย หรือ ออนไลน์"', '');
    } else if (op === 'group_schedule_save' || op === 'student_schedule_save') {
      const isStuOp = op === 'student_schedule_save';
      const g = row || {};
      const dayNames = ['', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์', 'อาทิตย์'];
      const rawSch = isStuOp ? g.studySlots : g.schedules;
      const curSch = Array.isArray(rawSch) && rawSch.length ? rawSch : [{ weekday: 6, start: '18:00', end: '19:30' }];
      const todayBkk = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Bangkok' });
      const initStart = (isStuOp ? g.enrolledAt : g.startDate) || todayBkk;
      const initHours = Number((isStuOp ? g.hoursTotal : g.includedHours) || 0) > 0 ? Number(isStuOp ? g.hoursTotal : g.includedHours) : 20;
      const usedHrs = Number((isStuOp ? g.hoursUsed : g.usedHours) || 0);
      const headerLabel = isStuOp
        ? `👤 ${g.nickname ? `${g.nickname} (${g.name})` : (g.name || 'นักเรียนเรียนเดี่ยว')}`
        : `👥 ${g.name || 'คลาสกลุ่ม'}`;
      const subMeta = isStuOp
        ? `${esc(g.course || 'คอร์สเรียนเดี่ยว')}${usedHrs > 0 ? ` · เรียนไปแล้ว ${usedHrs} ชม.` : ''}`
        : `${esc(g.course || '')}${usedHrs > 0 ? ` · เรียนไปแล้ว ${usedHrs} ชม.` : ''} · สมาชิก ${Number(g.membersCount || 0)} คน`;
      const makeDayRowHtml = (s) => {
        const stM = parseTimeMin(s.start || '10:00');
        const enM = parseTimeMin(s.end || '12:00');
        const durTxt = Number.isFinite(stM) && Number.isFinite(enM) && enM > stM ? `${((enM - stM) / 60).toFixed(1).replace(/\.0$/, '')} ชม.` : '—';
        return `<div class="s29-gsch-row">
          <div class="s29-gsch-top">
            <select class="s29-gsch-day grp-s-day" aria-label="วันเรียน">${[1,2,3,4,5,6,7].map((d) => `<option value="${d}" ${Number(s.weekday)===d?'selected':''}>ทุกวัน${dayNames[d]}</option>`).join('')}</select>
            <span class="s29-gsch-dur grp-s-dur">${durTxt}</span>
            <button type="button" class="s29-btn s29-btn--sm s29-btn--danger grp-s-del" aria-label="ลบวันเรียน">×</button>
          </div>
          <div class="s29-gsch-times">
            <label class="s29-gsch-tfield"><span>เวลาเริ่ม</span><input type="time" class="grp-s-start" value="${esc(s.start || '10:00')}" /></label>
            <span class="s29-gsch-sep">–</span>
            <label class="s29-gsch-tfield"><span>เวลาสิ้นสุด</span><input type="time" class="grp-s-end" value="${esc(s.end || '12:00')}" /></label>
          </div>
        </div>`;
      };
      fieldsHtml =
        `<div style="padding:13px 15px;border-radius:18px;background:linear-gradient(135deg,${isStuOp ? '#ebfaf4 0%,#f7fdff 100%' : '#f5f2ff 0%,#fbfaff 100%'});border:1.5px solid ${isStuOp ? '#bfead8' : '#e2d8fb'};color:${isStuOp ? '#0f514b' : '#3d2a85'};font-size:13px;line-height:1.6">
          <strong style="font-size:14.5px;display:block;color:${isStuOp ? '#0b3b36' : '#22184c'}">${esc(headerLabel)}</strong>
          <span>${subMeta}</span>
        </div>` +

        `<section class="s29-sec-card">
          <div class="s29-sec-head"><span class="s29-sec-num">1</span><div><strong>วันและเวลาเรียนประจำสัปดาห์</strong><small>ตั้งวัน-เวลาเรียน ระบบจะล็อกตารางว่างเป็น “ไม่ว่าง” และแสดงบนปฏิทิน Google Calendar ให้อัตโนมัติ</small></div></div>
          <div id="s29GrpSchRows" class="s29-gsch-list">${curSch.map(makeDayRowHtml).join('')}</div>
          <button type="button" id="s29GrpSchAdd" class="s29-gsch-add">＋ เพิ่มวันเรียนอีกวัน</button>
        </section>` +

        `<section class="s29-sec-card">
          <div class="s29-sec-head"><span class="s29-sec-num">2</span><div><strong>วันเริ่มเรียน &amp; คาดการณ์วันจบคอร์สอัตโนมัติ</strong><small>ระบบคำนวณวันจบคอร์สและจำนวนคาบจากชั่วโมงเรียน (ข้ามวันหยุดสถาบันอัตโนมัติ)</small></div></div>
          <div class="s29-pair">
            ${field('startDate', 'วันที่เริ่มเรียน', 'date', '', initStart)}
            ${field('includedHours', 'ชั่วโมงรวมของคอร์ส (ชม.)', 'number', 'min="1" max="500" step="0.5"', initHours)}
          </div>
          <div id="s29GrpForecast" class="s29-forecast"></div>
          <input type="hidden" name="endDate" id="s29GrpEndDateAuto" value="${esc((isStuOp ? g.endedAt : g.endDate) || '')}" />
          <input type="hidden" name="includedSessions" id="s29GrpSessionsAuto" value="${esc(g.includedSessions || '')}" />
        </section>` +

        `<section class="s29-sec-card">
          <div class="s29-sec-head"><span class="s29-sec-num">3</span><div><strong>ช่องทางเรียน &amp; แสดงในระบบนักเรียน</strong><small>ซิงก์ลงปฏิทินของนักเรียนทันทีในคลิกเดียว</small></div></div>
          <div class="s29-pair">
            <label class="s29-field">รูปแบบการเรียน<select name="mode"><option value="online" ${g.mode !== 'onsite' ? 'selected' : ''}>💻 Online</option><option value="onsite" ${g.mode === 'onsite' ? 'selected' : ''}>📍 Onsite</option></select></label>
            ${field('location', 'สถานที่ / ห้องเรียน (ไม่บังคับ)', 'text', 'placeholder="เช่น Google Meet / ห้อง A"', g.location || '')}
          </div>
          ${field('meetingUrl', 'ลิงก์ห้องเรียนสด Google Meet / Zoom (ไม่บังคับ)', 'url', 'placeholder="https://meet.google.com/..."', '')}
          <label class="s29-toggle-card">
            <input type="checkbox" name="alsoGenEvents" checked />
            <div>
              <strong>📅 ซิงก์คาบเรียนทั้งหมดลงปฏิทินนักเรียน + 🔒 ล็อกเวลาไม่ว่างอัตโนมัติ</strong>
              <small>${isStuOp ? 'ระบบจะสร้างคาบเรียนตามวันคาดการณ์ขึ้นที่หน้าแรก “คาบถัดไป” และปุ่ม “ตารางเรียน” ในบัญชีนักเรียนคนนี้ (แทนที่นัดล่วงหน้าเดิมถ้าเปลี่ยนวัน-เวลา)' : 'ระบบจะสร้างคาบเรียนตามวันคาดการณ์ด้านบนขึ้นที่ปุ่ม “ตารางเรียน” ในบัญชีนักเรียนทุกคน และล็อกช่วงเวลานี้ใน “ตารางว่างของฉัน” ทันที'}</small>
            </div>
          </label>
        </section>`;
    } else if (op === 'event') {
      const roster = (state.roster || []).filter((x) => x.tutor && (!tutorFilter || x.tutor === tutorFilter));
      const groups = (state.groups || []).filter((g) => g.tutor && (!tutorFilter || g.tutor === tutorFilter));
      if (!roster.length && !groups.length) {
        toastText = 'ยังไม่มีนักเรียนหรือคลาสกลุ่มในความดูแล';
        return renderManageList();
      }
      const presetGroup = row && row._presetGroup ? row._presetGroup : null;
      const presetStudent = row && row._presetStudent ? row._presetStudent : null;
      const initTarget = presetGroup ? 'group' : presetStudent ? 'student' : (!roster.length && groups.length ? 'group' : 'student');
      const todayBkk = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Bangkok' });
      const defWeekday = (() => {
        const d = new Date(todayBkk + 'T12:00:00+07:00').getDay();
        return d === 0 ? 7 : d;
      })();
      const srcPresetSlots = presetGroup ? presetGroup.schedules : presetStudent ? presetStudent.studySlots : null;
      const presetWeekdays = Array.isArray(srcPresetSlots) && srcPresetSlots.length
        ? new Set(srcPresetSlots.map((s) => Number(s.weekday)))
        : new Set([defWeekday]);
      const presetStart = srcPresetSlots?.[0]?.start || '18:00';
      const presetEnd = srcPresetSlots?.[0]?.end || '19:30';
      fieldsHtml =
        `<div class="s29-field">นัดคาบเรียนให้ใคร?
          <div class="s29-ev-modes" id="s29EvTargetModes" role="radiogroup">
            <button type="button" class="s29-ev-mode ${initTarget === 'group' ? 'is-active' : ''}" data-ev-target="group">👥 คลาสกลุ่มทั้งห้อง (${groups.length})</button>
            <button type="button" class="s29-ev-mode ${initTarget === 'student' ? 'is-active' : ''}" data-ev-target="student">👤 นักเรียนรายคน (${roster.length})</button>
          </div>
          <input type="hidden" name="targetKind" value="${initTarget}" />
        </div>` +
        `<label class="s29-field" id="s29EvGroupWrap" ${initTarget !== 'group' ? 'hidden' : ''}>เลือกคลาสกลุ่ม<select name="groupId"><option value="">เลือกคลาสกลุ่ม</option>${groups
          .map((g) => `<option value="${esc(g.id)}" ${presetGroup?.id === g.id ? 'selected' : ''}>👥 ${esc(g.name)} (${Number(g.membersCount || 0)} คน) · ${teacherName(g.tutor)}</option>`)
          .join('')}</select></label>` +
        `<label class="s29-field" id="s29EvStudentWrap" ${initTarget !== 'student' ? 'hidden' : ''}>นักเรียนและคอร์สที่ลงเรียน<select name="id"><option value="">เลือกรายการ</option>${roster
          .map((x) => `<option value="${esc(x.id)}" ${presetStudent?.id === x.id ? 'selected' : ''}>${esc(x.nickname ? `${x.nickname} (${x.name})` : x.name)} · ${esc(x.course)} · ${teacherName(x.tutor)}</option>`)
          .join('')}</select></label>` +
        field('title', 'หัวข้อคาบเรียน', 'text', 'required placeholder="เช่น ปูพื้นฐานชีววิทยา ม.ปลาย"', presetGroup?.name || presetStudent?.course || '') +
        `<div class="s29-pair">
          <label class="s29-field">รูปแบบ<select name="mode"><option value="online" ${presetGroup?.mode !== 'onsite' ? 'selected' : ''}>💻 Online</option><option value="onsite" ${presetGroup?.mode === 'onsite' ? 'selected' : ''}>📍 Onsite</option></select></label>
          ${field('location', 'สถานที่ / ห้อง (ไม่บังคับ)', 'text', 'placeholder="เช่น Google Meet / ห้อง A"', presetGroup?.location || '')}
        </div>` +
        field('meetingUrl', 'ลิงก์ห้องเรียนสด (Google Meet / Zoom · ไม่บังคับ)', 'url', 'placeholder="https://meet.google.com/..."', '') +
        `<div class="s29-field">รูปแบบการนัดหมาย
          <div class="s29-ev-modes" id="s29EvModes" role="radiogroup" aria-label="รูปแบบการนัดหมาย">
            <button type="button" class="s29-ev-mode is-active" data-ev-mode="weekly">🔁 หลายวันประจำสัปดาห์</button>
            <button type="button" class="s29-ev-mode" data-ev-mode="custom">🗓️ หลายวัน / แยกเวลาเอง</button>
            <button type="button" class="s29-ev-mode" data-ev-mode="single">📅 นัดวันเดียว</button>
          </div>
          <input type="hidden" name="eventMode" value="weekly" />
        </div>` +
        `<div id="s29EvWeekly" class="s29-ev-box">
          <div class="s29-field">เลือกวันเรียนในสัปดาห์ (เลือกได้หลายวัน)
            <div class="s29-day-picks">${[[1, 'จ'], [2, 'อ'], [3, 'พ'], [4, 'พฤ'], [5, 'ศ'], [6, 'ส'], [7, 'อา']]
              .map(([d, lb]) => `<label class="s29-day-pick"><input type="checkbox" name="eventWeekdays" value="${d}" ${presetWeekdays.has(d) ? 'checked' : ''}><span>${lb}</span></label>`)
              .join('')}</div>
          </div>
          <div class="s29-pair">
            ${field('startDay', 'เริ่มตั้งแต่วันที่', 'date', `min="${todayBkk}"`, todayBkk)}
            ${field('weeks', 'จำนวนสัปดาห์ (1–24)', 'number', 'min="1" max="24"', 4)}
          </div>
          <div class="s29-pair">
            ${field('weeklyStart', 'เวลาเริ่ม', 'time', '', presetStart)}
            ${field('weeklyEnd', 'เวลาสิ้นสุด', 'time', '', presetEnd)}
          </div>
          <div id="s29EvPreview" class="s29-ev-preview"></div>
        </div>` +
        `<div id="s29EvCustom" class="s29-ev-box" hidden>
          <p class="s29-ev-hint">กำหนดวันและเวลาแยกแต่ละคาบได้อิสระ เช่น อังคาร 17:00–18:30 และ เสาร์ 10:00–12:00</p>
          <div id="s29EvRows" class="s29-ev-rows"></div>
          <button type="button" id="s29EvAddRow" class="s29-btn s29-btn--sm">＋ เพิ่มวันเรียนอีกวัน</button>
        </div>` +
        `<div id="s29EvSingle" class="s29-ev-box" hidden>
          ${field('day', 'วันที่เรียน (เวลาไทย)', 'date', `min="${todayBkk}"`, todayBkk)}
          <div class="s29-pair">${field('start', 'เวลาเริ่ม', 'time', '', presetStart)}${field('end', 'เวลาสิ้นสุด', 'time', '', presetEnd)}</div>
        </div>` +
        `<label class="s29-check" style="padding:10px 12px;border-radius:12px;background:#f5f3ff;border:1px solid #ddd6fe"><input type="checkbox" name="autoBlock" checked> <span><b>🔒 ลิงก์ปิดเวลาว่างอัตโนมัติ</b> (ตั้งช่วงวัน-เวลานี้ใน “ตารางว่างของฉัน” เป็นไม่ว่าง / ติดสอน ทันที)</span></label>`;
    } else if (op === 'setpass') {
      fieldsHtml =
        `<p style="margin:0;font-size:0.88rem;color:var(--ink-2)">${esc(row.name)} · ตั้งหรือเปลี่ยนรหัสผ่านใหม่สำหรับบัญชี <b>${esc(row.email)}</b> เพื่อให้ครูเข้า Tutor Studio ได้ทันที</p>` +
        field('email', 'อีเมลบัญชีครู', 'email', 'required readonly', row.email) +
        field('password', 'รหัสผ่านใหม่ (อย่างน้อย 8 ตัวอักษร)', 'password', 'required minlength="8" autocomplete="new-password"', '');
    } else if (op === 'invite' || op === 'link') {
      fieldsHtml =
        `<p style="margin:0;font-size:0.88rem;color:var(--ink-2)">${esc(row.name)} · ${
          op === 'invite'
            ? 'กรอกรหัสผ่านเพื่อสร้างบัญชีให้ครูเข้าใช้งานได้ทันที หรือเว้นว่างเพื่อส่งอีเมลคำเชิญ'
            : 'ใช้อีเมลบัญชีครูเดิม (ห้ามใช้บัญชีนักเรียน) สามารถตั้ง/รีเซ็ตรหัสผ่านให้ครูพร้อมเชื่อมบัญชีได้'
        }</p>` +
        field('email', 'อีเมลครู', 'email', 'required') +
        field(
          'password',
          op === 'invite' ? 'รหัสผ่านครู (อย่างน้อย 8 ตัว · เว้นว่างเพื่อส่งเมลเชิญ)' : 'ตั้ง/รีเซ็ตรหัสผ่านให้ครู (อย่างน้อย 8 ตัว · เว้นว่างเพื่อใช้รหัสเดิม)',
          'password',
          'minlength="8" autocomplete="new-password"',
          ''
        );
    } else {
      if (!isTeacherOp && op !== 'clip') {
        fieldsHtml +=
          !isMgr
            ? `<p style="margin:0;font-weight:600;color:var(--teal-deep)">ผู้สอน: ${teacherName(row.tutor || state.self)}</p>`
            : `<label class="s29-field">ผู้สอน<select name="tutor" required>${teacherOptions(row.tutor || tutorFilter, false)}</select></label>`;
      }
      fieldsHtml += field(
        'title',
        isTeacherOp ? 'ชื่อแสดงผล (เช่น พี่ต่อ)' : op === 'clip' ? 'ชื่อบทเรียน' : 'ชื่อคอร์ส',
        'text',
        'required maxlength="180"',
        isTeacherOp ? item.name : item.title
      );
      if (op === 'live' || op === 'video') {
        const subjectList = [...new Set([...state.teachers.flatMap((t) => t.subjects || []), ...state.live.map((c) => c.subject), ...state.video.map((c) => c.subject)])].filter(Boolean);
        fieldsHtml +=
          field('subject', 'วิชาที่แสดงบนหน้าหลัก', 'text', 'required list="s29Subjects" maxlength="90"') +
          `<datalist id="s29Subjects">${subjectList.map((s) => `<option value="${esc(s)}"></option>`).join('')}</datalist>` +
          field('cover', 'ลิงก์ภาพปกคอร์ส (รองรับลิงก์แชร์ Google Drive หรือ URL รูปภาพ https://)', 'url', 'placeholder="https://drive.google.com/file/d/.../view"', row.cover || '') +
          `<div class="coverPreview30" id="s29CoverPreview" hidden><img alt="ตัวอย่างภาพปก"></div>` +
          field('target', 'เหมาะสำหรับ / ระดับชั้น (เช่น ม.4–ม.6 · เตรียมสอบ A-Level)', 'text', 'maxlength="180"', row.target || '');
      }
      if (isTeacherOp) {
        fieldsHtml +=
          field('full', 'ชื่อ–นามสกุลจริง') +
          (isMgr ? field('subjects', 'วิชาที่สอน (คั่นด้วยเครื่องหมายจุลภาค ,)', 'text', '', (item.subjects || []).join(', ')) : '') +
          field('imageUrl', 'ลิงก์ภาพโปรไฟล์ครู (รองรับ Google Drive หรือ https://)', 'url', 'placeholder="https://drive.google.com/file/d/.../view"', item.imageUrl || '') +
          `<label class="s29-field">ประวัติการศึกษา (ขึ้นบรรทัดใหม่ต่อ 1 รายการ)<textarea name="education" placeholder="เช่น ปริญญาเอก สาขาเคมี จุฬาลงกรณ์มหาวิทยาลัย">${esc((item.education || []).join('\n'))}</textarea></label>` +
          `<label class="s29-field">ผลงาน / จุดเด่นการสอน (ขึ้นบรรทัดใหม่ต่อ 1 รายการ)<textarea name="awards" placeholder="เช่น หลักสูตรนานาชาติ IGCSE / A-Level">${esc((item.awards || []).join('\n'))}</textarea></label>`;
      }
      if (op !== 'clip') {
        fieldsHtml += `<label class="s29-field">${op === 'live' || op === 'video' ? 'คำอธิบายสั้น (แสดงบนการ์ดคอร์ส)' : 'รายละเอียด'}<textarea name="about">${esc(row.about || '')}</textarea></label>`;
      }
      if (op === 'live' || op === 'video') {
        fieldsHtml +=
          `<label class="s29-field">รายละเอียดคอร์สฉบับเต็ม<textarea name="fullDesc" placeholder="อธิบายแนวทางการสอน จุดเด่น สิ่งที่นักเรียนจะได้รับ...">${esc(row.fullDesc || '')}</textarea></label>` +
          `<label class="s29-field">หัวข้อ / โครงสร้างเนื้อหาที่เรียน (ขึ้นบรรทัดใหม่ต่อ 1 หัวข้อ)<textarea name="syllabus" placeholder="บทที่ 1 ...&#10;บทที่ 2 ...">${esc(row.syllabus || '')}</textarea></label>`;
      }
      if (op === 'live') {
        const curFmt = item.studyFormat || 'both';
        fieldsHtml +=
          `<div class="s29-pair">` +
          `<label class="s29-field">รูปแบบการเรียน<select name="studyFormat"><option value="both" ${curFmt === 'both' ? 'selected' : ''}>เรียนเดี่ยวและกลุ่ม</option><option value="individual" ${curFmt === 'individual' ? 'selected' : ''}>เรียนเดี่ยว</option><option value="group" ${curFmt === 'group' ? 'selected' : ''}>เรียนกลุ่ม</option></select></label>` +
          `<label class="s29-field">ประเภทเนื้อหา<select name="type"><option value="content" ${item.type !== 'exam' ? 'selected' : ''}>เนื้อหา</option><option value="exam" ${item.type === 'exam' ? 'selected' : ''}>ตะลุยโจทย์</option></select></label>` +
          `</div>` +
          check('university', 'ระดับมหาวิทยาลัย') +
          (isMgr
            ? check('active', 'เปิดรับสมัครบนหน้าเว็บ')
            : `<p style="margin:0;padding:10px 13px;border-radius:12px;background:#f5f2ff;border:1px solid #e4dcf8;font-size:0.84rem;color:#523ab0">คอร์สสดที่ครูสร้างจะถูกส่งให้เจ้าของสถาบัน (Manager) ตรวจสอบและอนุมัติก่อนเปิดรับสมัครบนหน้าเว็บครับ</p>`);
      }
      if (op === 'video') {
        fieldsHtml +=
          `<div class="s29-pair">${field('price', 'ราคา (บาท)', 'number', 'min="1" step="1" required')}${field('days', 'อายุคอร์ส (วันนับจากวันสมัคร)', 'number', 'min="1" max="3650" required', item.days || 180)}</div>` +
          (row.id ? check('active', 'เปิดรับสมัครบนหน้าเว็บ') : '<p style="margin:0;font-size:0.84rem;color:var(--ink-2)">บันทึกร่างก่อน แล้วเพิ่มอย่างน้อย 1 บทเรียนเพื่อเปิดรับสมัคร</p>');
      }
      if (op === 'chapter_sheet') {
        const curSheet = (row.chapterSheets || []).find((cs) => String(cs.chapter || '').trim() === String(lesson?.chapter || '').trim()) || null;
        fieldsHtml =
          `<p style="margin:0;font-size:0.88rem;color:var(--ink-2)">คอร์ส <b>${esc(row.title)}</b> · แนบชีท PDF หรือลิงก์ Google Drive ประจำบทนี้ นักเรียนทุกคนที่เปิดสิทธิ์คอร์สจะเห็นปุ่มดาวน์โหลดชีทประจำบททันที</p>` +
          field('chapter', 'ชื่อบทหลัก', 'text', 'required readonly', lesson?.chapter || '') +
          field('sheetTitle', 'ชื่อชีท (ไม่บังคับ · เช่น ชีทสรุปบทที่ 1 + โจทย์ฝึกหัด)', 'text', 'maxlength="160" placeholder="เช่น เอกสารประกอบการเรียนบทที่ 1"', curSheet?.title || '') +
          field('sheetUrl', 'ลิงก์ชีท (Google Drive / PDF https:// · เว้นว่างถ้าอัปโหลดไฟล์ PDF ด้านล่าง)', 'url', 'placeholder="https://drive.google.com/file/d/.../view"', curSheet?.isUrl ? curSheet.path : '') +
          field('sheet', curSheet && !curSheet.isUrl ? 'หรืออัปโหลดไฟล์ PDF ใหม่เพื่อแทนที่ชีทเดิม' : 'หรืออัปโหลดไฟล์ชีทประจำบท (.pdf)', 'file', 'accept=".pdf"', '') +
          (curSheet ? `<label class="s29-check"><input type="checkbox" name="remove"><span>ลบชีทประจำบทนี้ออก</span></label>` : '');
      }
      if (op === 'clip') {
        const chapList = [...new Set([...(row.clips || []).map((x) => x.chapter), ...(row.chapterSheets || []).map((x) => x.chapter)].filter(Boolean))];
        const defChap = lesson?.chapter || '';
        fieldsHtml +=
          field('chapter', 'ชื่อบทหลัก (เลือกบทเดิมเพื่อเพิ่มเป็นบทเรียนย่อย หรือพิมพ์ชื่อบทใหม่)', 'text', 'required list="s29Chapters30" placeholder="เช่น บทที่ 1 · กลศาสตร์"', defChap) +
          `<datalist id="s29Chapters30">${chapList.map((ch) => `<option value="${esc(ch)}"></option>`).join('')}</datalist>` +
          field('videoUrl', 'ลิงก์วิดีโอ (ไม่บังคับ · เว้นว่างได้ถ้ายังไม่มีคลิป / รองรับ YouTube, Drive, Cloudflare)', 'url', 'placeholder="https://youtu.be/... หรือเว้นว่างเพื่อสร้างบทย่อยไว้ก่อน"', item.videoUrl || '') +
          field('path', lesson?.id ? 'หรืออัปโหลดไฟล์วิดีโอแทนที่ (เว้นว่างเพื่อใช้เดิม/ลิงก์ด้านบน)' : 'หรืออัปโหลดไฟล์วิดีโอ (.mp4 / .webm · ไม่บังคับ)', 'file', 'accept=".mp4,.webm"', '') +
          field('duration', 'ความยาวคลิป (วินาที · ตรวจจับอัตโนมัติ / ใส่ 0 ถ้ายังไม่มีคลิป)', 'number', 'min="0" placeholder="0 (ตรวจจับอัตโนมัติเมื่อแนบคลิป)"', item.duration ?? 0) +
          field('sheetUrl', 'ลิงก์ชีทเฉพาะบทเรียนย่อยนี้ (ไม่บังคับ · Google Drive / PDF https://)', 'url', 'placeholder="https://drive.google.com/file/d/.../view"', item.sheetUrl || '') +
          field('sheet', 'หรืออัปโหลดไฟล์ชีทเฉพาะตอน (.pdf · ไม่บังคับ)', 'file', 'accept=".pdf"', '') +
          check('free', 'เปิดให้สมาชิกดูเป็นบทตัวอย่างฟรี');
      }
    }

    const titles = {
      clip: 'เพิ่ม / แก้ไขบทเรียนย่อย',
      chapter_sheet: 'จัดการชีทประจำบท',
      profile: 'แก้ไขโปรไฟล์ผู้สอน',
      teacher: 'เพิ่มติวเตอร์ใหม่',
      invite: 'สร้างบัญชีและส่งคำเชิญครู',
      link: 'เชื่อมบัญชีครูที่มีอยู่แล้ว',
      setpass: 'ตั้งรหัสผ่านครู',
      slot_save: 'เพิ่มช่วงเวลาว่างในตาราง',
      holiday_save: row?.id ? 'แก้ไขประกาศวันหยุดเรียน' : 'แจ้งหยุดเรียนล่วงหน้า',
      exam_date_save: row?.id ? 'แก้ไขกำหนดการสนามสอบ' : 'เพิ่มสนามสอบใหม่',
      group_schedule_save: 'ตั้งวันและเวลาเรียนของคลาสกลุ่ม',
      student_schedule_save: 'ตั้งวันและเวลาเรียนของนักเรียนเรียนเดี่ยว',
      event: 'นัดคาบเรียนสด',
      live: 'เพิ่ม / แก้ไขคอร์สสด',
      video: 'เพิ่ม / แก้ไขวิดีโอคอร์ส'
    };

    managePane.innerHTML = `
      <div class="s29-panel">
        <button type="button" class="s29-btn s29-btn--sm" data-s29-act="cancel" style="margin-bottom:14px">← ย้อนกลับ</button>
        <h2 style="margin:0 0 16px">${titles[op]}</h2>
        <form id="s29Form" class="s29-form-grid">
          ${fieldsHtml}
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:6px">
            <button type="submit" class="s29-btn s29-btn--coral">บันทึก${op === 'video' && !row.id ? 'และเพิ่มบทเรียน' : ''}</button>
            ${op === 'live' || op === 'video' ? '<button type="button" class="s29-btn" id="s29PreviewDetail">👁 ดูตัวอย่างหน้ารายละเอียด</button>' : ''}
            <button type="button" class="s29-btn" data-s29-act="cancel">ยกเลิก</button>
          </div>
        </form>
        <div class="s29-toast" role="status">${esc(toastText)}</div>
      </div>
    `;

    const prevDetailBtn = $('#s29PreviewDetail');
    if (prevDetailBtn) {
      prevDetailBtn.onclick = () => {
        const fd = new FormData($('#s29Form'));
        const tid = String(fd.get('tutor') || row.tutor || state.self || '');
        const tObj = findTeacher(tid);
        window.BioCards30?.openDetail?.(
          {
            kind: op,
            title: String(fd.get('title') || row.title || 'ชื่อคอร์ส').trim(),
            subject: String(fd.get('subject') || row.subject || 'BioAre').trim(),
            teacher: tObj?.name || 'BioAre',
            teacher_full: tObj?.full || '',
            teacher_image: tObj?.imageUrl || '',
            tutor_id: tid,
            cover: String(fd.get('cover') || '').trim(),
            target: String(fd.get('target') || '').trim(),
            about: String(fd.get('about') || '').trim(),
            full_desc: String(fd.get('fullDesc') || '').trim(),
            syllabus: String(fd.get('syllabus') || '').trim(),
            study_format: String(fd.get('studyFormat') || 'both'),
            price: Number(fd.get('price') || row.price || 0),
            days: Number(fd.get('days') || row.days || 0),
            clipsCount: (row.clips || []).length
          },
          { root: '../', preview: true }
        );
      };
    }

    const coverInp = $('#s29Form input[name="cover"]');
    const coverBox = $('#s29CoverPreview');
    if (coverInp && coverBox) {
      const showPreview = () => {
        const src = window.BioCards30?.resolveCover ? window.BioCards30.resolveCover(coverInp.value) : coverInp.value.trim();
        coverBox.hidden = !src;
        if (src) coverBox.querySelector('img').src = src;
      };
      coverInp.addEventListener('input', showPreview);
      showPreview();
    }

    if (op === 'clip') {
      window.BioVideoDuration30?.attach?.($('#s29Form'));
    }

    if (op === 'group_schedule_save' || op === 'student_schedule_save') {
      const formEl = $('#s29Form');
      const rowsWrap = $('#s29GrpSchRows');
      const fcEl = $('#s29GrpForecast');
      const endInp = $('#s29GrpEndDateAuto');
      const sessInp = $('#s29GrpSessionsAuto');
      const dayNames = ['', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์', 'อาทิตย์'];
      const usedHrs = Number((op === 'student_schedule_save' ? row?.hoursUsed : row?.usedHours) || 0);

      const readSchedules = () => [...rowsWrap.querySelectorAll('.s29-gsch-row')].map((r) => {
        const start = (r.querySelector('.grp-s-start')?.value || '').trim();
        const end = (r.querySelector('.grp-s-end')?.value || '').trim();
        const stM = parseTimeMin(start), enM = parseTimeMin(end);
        const durEl = r.querySelector('.grp-s-dur');
        if (durEl) durEl.textContent = Number.isFinite(stM) && Number.isFinite(enM) && enM > stM ? `${((enM - stM) / 60).toFixed(1).replace(/\.0$/, '')} ชม.` : 'เวลาไม่ถูกต้อง';
        return { weekday: Number(r.querySelector('.grp-s-day')?.value || 0), start, end };
      });

      const refreshForecast = () => {
        const sch = readSchedules();
        const startDate = formEl.querySelector('input[name="startDate"]')?.value || '';
        const totHours = Number(formEl.querySelector('input[name="includedHours"]')?.value || 0);
        const fc = calcCourseForecast(sch, startDate, totHours, usedHrs);
        if (!fc) {
          fcEl.className = 's29-forecast is-warn';
          fcEl.innerHTML = `<div style="font-size:13px;color:#92400e;font-weight:700">⚠️ กรุณาระบุเวลาเริ่ม–สิ้นสุดให้ถูกต้องเพื่อคำนวณวันจบคลาสอัตโนมัติ</div>`;
          return;
        }
        fcEl.className = 's29-forecast';
        if (endInp) endInp.value = fc.endDateIso;
        if (sessInp) sessInp.value = String(fc.sessionsCount);
        formEl._lastForecast = fc;
        const fmtChip = (iso) => new Date(iso + 'T12:00:00+07:00').toLocaleDateString('th-TH', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Bangkok' });
        const previewDates = fc.sessions.slice(0, 8).map((x) => `<span>${esc(fmtChip(x.day))}</span>`).join('') + (fc.sessions.length > 8 ? `<span>+อีก ${fc.sessions.length - 8} คาบ</span>` : '');
        fcEl.innerHTML = `
          <div class="s29-forecast-top">
            <span class="s29-forecast-kicker">✨ ระบบคำนวณวันจบคลาสอัตโนมัติ</span>
            ${usedHrs > 0 ? `<span class="s29-forecast-pill">เรียนแล้ว ${usedHrs}/${totHours} ชม. (เหลือ ${fc.remainingHours} ชม.)</span>` : ''}
          </div>
          <div class="s29-forecast-date">🎓 คาดว่าจะเรียนจบ: ${esc(fc.endDateLabel)}</div>
          <div class="s29-forecast-meta">
            <span class="s29-forecast-pill">⏱️ สัปดาห์ละ ${fc.weeklyHours} ชม. (${fc.weeklySessions} วัน/สัปดาห์)</span>
            <span class="s29-forecast-pill">📚 ประมาณ ${fc.sessionsCount} คาบ (~${fc.weeksNeeded} สัปดาห์)</span>
            ${fc.skippedHolidays?.length ? `<span class="s29-forecast-pill" style="background:#fffbeb;border-color:#fde68a;color:#92400e">🏖️ ข้ามวันหยุด ${fc.skippedHolidays.length} วัน (${esc([...new Set(fc.skippedHolidays.map((h) => h.title))].join(', '))})</span>` : ''}
          </div>
          <div class="s29-forecast-dates">${previewDates}</div>
        `;
      };

      const bindRows = () => {
        rowsWrap.querySelectorAll('.grp-s-del').forEach((b) => {
          b.onclick = () => { if (rowsWrap.children.length > 1) { b.closest('.s29-gsch-row')?.remove(); refreshForecast(); } };
        });
        rowsWrap.querySelectorAll('select, input').forEach((el) => {
          el.onchange = refreshForecast;
          el.oninput = refreshForecast;
        });
      };
      bindRows();
      $('#s29GrpSchAdd').onclick = () => {
        const div = document.createElement('div');
        div.className = 's29-gsch-row';
        div.innerHTML =
          `<div class="s29-gsch-top">
            <select class="s29-gsch-day grp-s-day" aria-label="วันเรียน">${[1,2,3,4,5,6,7].map((d) => `<option value="${d}" ${d===7?'selected':''}>ทุกวัน${dayNames[d]}</option>`).join('')}</select>
            <span class="s29-gsch-dur grp-s-dur">2 ชม.</span>
            <button type="button" class="s29-btn s29-btn--sm s29-btn--danger grp-s-del" aria-label="ลบวันเรียน">×</button>
          </div>
          <div class="s29-gsch-times">
            <label class="s29-gsch-tfield"><span>เวลาเริ่ม</span><input type="time" class="grp-s-start" value="18:00" /></label>
            <span class="s29-gsch-sep">–</span>
            <label class="s29-gsch-tfield"><span>เวลาสิ้นสุด</span><input type="time" class="grp-s-end" value="20:00" /></label>
          </div>`;
        rowsWrap.appendChild(div);
        bindRows();
        refreshForecast();
      };
      formEl.querySelector('input[name="startDate"]')?.addEventListener('change', refreshForecast);
      formEl.querySelector('input[name="includedHours"]')?.addEventListener('input', refreshForecast);
      refreshForecast();
    }

    if (op === 'event') {
      const formEl = $('#s29Form');
      const targetInp = formEl.querySelector('input[name="targetKind"]');
      const grpWrap = $('#s29EvGroupWrap');
      const stuWrap = $('#s29EvStudentWrap');
      const setTarget = (tk) => {
        if (targetInp) targetInp.value = tk;
        formEl.querySelectorAll('[data-ev-target]').forEach((b) => b.classList.toggle('is-active', b.dataset.evTarget === tk));
        if (grpWrap) { grpWrap.hidden = tk !== 'group'; grpWrap.style.display = tk === 'group' ? '' : 'none'; }
        if (stuWrap) { stuWrap.hidden = tk !== 'student'; stuWrap.style.display = tk === 'student' ? '' : 'none'; }
      };
      setTarget(targetInp?.value || 'student');
      formEl.querySelectorAll('[data-ev-target]').forEach((b) => {
        b.onclick = () => { setTarget(b.dataset.evTarget); if (typeof refreshPreview === 'function') refreshPreview(); };
      });
      const grpSel = formEl.querySelector('select[name="groupId"]');
      if (grpSel) {
        grpSel.onchange = () => {
          const g = (state.groups || []).find((x) => x.id === grpSel.value);
          if (!g) return;
          const titleInp = formEl.querySelector('input[name="title"]');
          if (titleInp && !titleInp.value.trim()) titleInp.value = g.name || '';
          if (Array.isArray(g.schedules) && g.schedules.length) {
            const wSet = new Set(g.schedules.map((s) => Number(s.weekday)));
            formEl.querySelectorAll('input[name="eventWeekdays"]').forEach((cb) => { cb.checked = wSet.has(Number(cb.value)); });
            const ws = formEl.querySelector('input[name="weeklyStart"]');
            const we = formEl.querySelector('input[name="weeklyEnd"]');
            if (ws && g.schedules[0].start) ws.value = g.schedules[0].start;
            if (we && g.schedules[0].end) we.value = g.schedules[0].end;
            if (typeof refreshPreview === 'function') refreshPreview();
          }
        };
      }
      const modeInput = formEl.querySelector('input[name="eventMode"]');
      const boxes = {
        weekly: $('#s29EvWeekly'),
        custom: $('#s29EvCustom'),
        single: $('#s29EvSingle')
      };
      const rowsEl = $('#s29EvRows');
      const previewEl = $('#s29EvPreview');
      const todayBkk = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Bangkok' });
      const addDaysIso = (iso, n) => {
        const d = new Date(iso + 'T12:00:00+07:00');
        d.setDate(d.getDate() + n);
        return d.toLocaleDateString('sv-SE', { timeZone: 'Asia/Bangkok' });
      };
      const addCustomRow = (dayVal = '', st = '18:00', en = '19:30') => {
        const r = document.createElement('div');
        r.className = 's29-ev-row';
        r.innerHTML =
          `<input type="date" class="ev-r-day" min="${todayBkk}" value="${esc(dayVal)}" aria-label="วันที่เรียน" />` +
          `<input type="time" class="ev-r-start" value="${esc(st)}" aria-label="เวลาเริ่ม" />` +
          `<input type="time" class="ev-r-end" value="${esc(en)}" aria-label="เวลาสิ้นสุด" />` +
          `<button type="button" class="s29-btn s29-btn--sm s29-btn--danger ev-r-del" aria-label="ลบวันเรียน">×</button>`;
        r.querySelector('.ev-r-del').onclick = () => {
          if (rowsEl.children.length > 1) r.remove();
        };
        rowsEl.appendChild(r);
      };
      addCustomRow(addDaysIso(todayBkk, 1), '18:00', '19:30');
      addCustomRow(addDaysIso(todayBkk, 3), '18:00', '19:30');
      $('#s29EvAddRow').onclick = () => {
        const last = rowsEl.lastElementChild;
        const baseDay = last?.querySelector('.ev-r-day')?.value || todayBkk;
        const baseSt = last?.querySelector('.ev-r-start')?.value || '18:00';
        const baseEn = last?.querySelector('.ev-r-end')?.value || '19:30';
        addCustomRow(addDaysIso(baseDay, 2), baseSt, baseEn);
      };
      const buildWeeklyDates = () => {
        const startIso = formEl.querySelector('input[name="startDay"]')?.value || todayBkk;
        const weeks = Math.max(1, Math.min(24, Number(formEl.querySelector('input[name="weeks"]')?.value || 4)));
        const st = formEl.querySelector('input[name="weeklyStart"]')?.value || '';
        const en = formEl.querySelector('input[name="weeklyEnd"]')?.value || '';
        const picked = new Set([...formEl.querySelectorAll('input[name="eventWeekdays"]:checked')].map((x) => Number(x.value)));
        if (!picked.size || !startIso) return [];
        const out = [];
        const nowMs = Date.now();
        for (let i = 0; i < weeks * 7 && out.length < 60; i++) {
          const iso = addDaysIso(startIso, i);
          const jsDay = new Date(iso + 'T12:00:00+07:00').getDay();
          const isoDay = jsDay === 0 ? 7 : jsDay;
          if (!picked.has(isoDay)) continue;
          if (findHolidayForDate(iso)) continue;
          if (en) {
            const endMs = new Date(`${iso}T${en}:00+07:00`).getTime();
            if (Number.isFinite(endMs) && endMs <= nowMs) continue;
          }
          out.push({ day: iso, start: st, end: en });
        }
        return out;
      };
      const refreshPreview = () => {
        const list = buildWeeklyDates();
        if (!list.length) {
          previewEl.innerHTML = '<span class="s29-ev-empty">เลือกวันในสัปดาห์อย่างน้อย 1 วัน เพื่อดูรายการคาบที่จะสร้าง</span>';
          return;
        }
        const fmtChip = (iso) => new Date(iso + 'T12:00:00+07:00').toLocaleDateString('th-TH', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Bangkok' });
        const chips = list.slice(0, 12).map((x) => `<span class="s29-ev-chip">${esc(fmtChip(x.day))}</span>`).join('');
        const more = list.length > 12 ? `<span class="s29-ev-chip is-more">+อีก ${list.length - 12} คาบ</span>` : '';
        // Auto-estimate course finish date for the selected student or group!
        let finishBanner = '';
        const tk = formEl.querySelector('input[name="targetKind"]')?.value || 'student';
        const pickedDays = [...formEl.querySelectorAll('input[name="eventWeekdays"]:checked')].map((x) => ({
          weekday: Number(x.value),
          start: list[0]?.start || '18:00',
          end: list[0]?.end || '19:30'
        }));
        const startIso = formEl.querySelector('input[name="startDay"]')?.value || todayBkk;
        if (tk === 'student') {
          const eid = formEl.querySelector('select[name="id"]')?.value || '';
          const stu = (state.roster || []).find((x) => x.id === eid);
          if (stu && !stu.hoursUnlimited && Number(stu.hoursTotal || 0) > 0) {
            const fc = calcCourseForecast(pickedDays, startIso, stu.hoursTotal, stu.hoursUsed);
            if (fc) {
              finishBanner = `<div style="margin-top:8px;padding:9px 12px;border-radius:12px;background:#ecfdf5;border:1px solid #a7f3d0;color:#065f46;font-size:12.5px;font-weight:700">🎓 คาดว่าคอร์สของ ${esc(stu.name)} จะจบวันที่ <b>${esc(fc.endDateLabel)}</b> (เหลือ ${fc.remainingHours}/${fc.totalHours} ชม. · ~${fc.sessionsCount} คาบ)</div>`;
            }
          }
        } else {
          const gid = formEl.querySelector('select[name="groupId"]')?.value || '';
          const grp = (state.groups || []).find((x) => x.id === gid);
          if (grp && Number(grp.includedHours || 0) > 0) {
            const fc = calcCourseForecast(pickedDays, startIso, grp.includedHours, grp.usedHours);
            if (fc) {
              finishBanner = `<div style="margin-top:8px;padding:9px 12px;border-radius:12px;background:#ecfdf5;border:1px solid #a7f3d0;color:#065f46;font-size:12.5px;font-weight:700">🎓 คาดว่าคลาสกลุ่มนี้จะจบวันที่ <b>${esc(fc.endDateLabel)}</b> (เหลือ ${fc.remainingHours}/${fc.totalHours} ชม. · ~${fc.sessionsCount} คาบ)</div>`;
            }
          }
        }
        previewEl.innerHTML = `<div class="s29-ev-prev-head">จะสร้างทั้งหมด <b>${list.length} คาบ</b> (${esc(list[0].start || '--:--')}–${esc(list[0].end || '--:--')} น.)</div><div class="s29-ev-chips">${chips}${more}</div>${finishBanner}`;
      };
      const setMode = (m) => {
        modeInput.value = m;
        formEl.querySelectorAll('[data-ev-mode]').forEach((b) => b.classList.toggle('is-active', b.dataset.evMode === m));
        Object.entries(boxes).forEach(([k, el]) => { if (el) el.hidden = k !== m; });
        if (m === 'weekly') refreshPreview();
      };
      formEl.querySelectorAll('[data-ev-mode]').forEach((b) => {
        b.onclick = () => setMode(b.dataset.evMode);
      });
      boxes.weekly.addEventListener('change', refreshPreview);
      boxes.weekly.addEventListener('input', refreshPreview);
      formEl.querySelector('select[name="id"]')?.addEventListener('change', refreshPreview);
      formEl._buildWeeklyDates = buildWeeklyDates;
      setMode('weekly');
    }

    $('#s29Form').onsubmit = (e) => {
      e.preventDefault();
      runSafe(() => submitForm(e.target));
    };
  }

  async function submitForm(formEl) {
    const { op, row, lesson } = editing;
    const fd = new FormData(formEl);
    const p = { op };
    for (const [k, v] of fd) if (typeof v === 'string') p[k] = v.trim();
    for (const chk of formEl.querySelectorAll('[type=checkbox]')) p[chk.name] = chk.checked;
    if (row.id) p.id = row.id;
    if (p.subjects !== undefined) p.subjects = p.subjects.split(',').map((s) => s.trim()).filter(Boolean);
    if (p.education !== undefined) p.education = p.education.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
    if (p.awards !== undefined) p.awards = p.awards.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);

    if (op === 'exam_date_save') {
      if (!p.name) throw Error('กรุณาระบุชื่อสนามสอบ');
      if (!p.examDate) throw Error('กรุณาระบุวันสอบ');
      const grades = [...formEl.querySelectorAll('input[name="examGrades"]:checked')].map((x) => x.value);
      const { error } = await client().rpc('bioare_exam_date_manage30', {
        p: {
          op: 'save',
          ...(row.id ? { id: row.id } : {}),
          name: p.name,
          shortName: p.shortName || p.name,
          examDate: p.examDate,
          examGroup: p.examGroup || 'tcas',
          examCategory: p.examCategory || 'A-Level',
          officialSource: p.officialSource || 'ทปอ. (myTCAS)',
          icon: p.icon || '📘',
          grades: grades.length ? grades : ['ม.4', 'ม.5', 'ม.6'],
          tip: p.tip || ''
        }
      });
      if (error) throw Error(error.message || 'บันทึกกำหนดการสอบไม่สำเร็จ');
      scheduleSub = 'exams';
      await loadStudioState(row.id ? 'อัปเดตวันสอบเรียบร้อยแล้ว · แสดงผลใหม่ในทุกคลาสทันที' : 'เพิ่มสนามสอบเรียบร้อยแล้ว · แสดงผลในทุกคลาสทันที');
      return;
    }

    if (op === 'holiday_save') {
      if (!p.title) throw Error('กรุณาระบุชื่อวันหยุดหรือเหตุผลการแจ้งหยุด');
      if (!p.starts) throw Error('กรุณาระบุวันที่เริ่มหยุด');
      const endsVal = p.ends || p.starts;
      if (endsVal < p.starts) throw Error('วันที่สิ้นสุดต้องไม่น้อยกว่าวันที่เริ่มหยุด');
      await rpc({
        op: 'holiday_save',
        ...(row.id ? { id: row.id } : {}),
        title: p.title,
        name: p.title,
        starts: p.starts,
        ends: endsVal,
        leadDays: Math.max(0, Math.min(365, Math.round(Number(p.leadDays === '' || p.leadDays == null ? 30 : p.leadDays) || 0))),
        note: p.note || ''
      });
      scheduleSub = 'holidays';
      await loadStudioState(row.id ? 'อัปเดตประกาศวันหยุดเรียบร้อยแล้ว' : 'บันทึกประกาศหยุดเรียนล่วงหน้าเรียบร้อยแล้ว (แสดงในระบบนักเรียนทันที)');
      return;
    }

    if (op === 'slot_save') {
      const days = [...formEl.querySelectorAll('input[name="weekdays"]:checked')].map((x) => Number(x.value));
      if (!days.length) throw Error('กรุณาเลือกวันในสัปดาห์อย่างน้อย 1 วัน');
      const tmpl = p.templateId || '';
      if (!tmpl && (!p.start || !p.end)) throw Error('กรุณาเลือกช่วงเวลามาตรฐาน หรือกรอกเวลาเริ่ม–สิ้นสุด');
      const tutorId = p.tutor || state.self;
      for (const w of days) {
        await rpc({
          op: 'slot_save',
          tutor: tutorId,
          weekday: w,
          templateId: tmpl || null,
          start: tmpl ? null : p.start,
          end: tmpl ? null : p.end,
          capacity: Number(p.capacity || 1),
          status: p.status || 'available',
          note: p.note || ''
        });
      }
      scheduleSub = 'availability';
      await loadStudioState('บันทึกตารางเวลาว่างเรียบร้อยแล้ว (อัปเดตหน้าเว็บและหน้าโปรไฟล์ทันที)');
      return;
    }

    if (op === 'group_schedule_save' || op === 'student_schedule_save') {
      const isStuOp = op === 'student_schedule_save';
      const schRows = [...formEl.querySelectorAll('#s29GrpSchRows .s29-gsch-row')].map((r) => ({
        weekday: Number(r.querySelector('.grp-s-day')?.value || 0),
        start: (r.querySelector('.grp-s-start')?.value || '').trim(),
        end: (r.querySelector('.grp-s-end')?.value || '').trim()
      })).filter((x) => x.weekday >= 1 && x.weekday <= 7);
      if (!schRows.length) throw Error('กรุณากำหนดวันและเวลาเรียนอย่างน้อย 1 วัน');
      for (const s of schRows) {
        if (!s.start || !s.end || s.start >= s.end) throw Error('กรุณาระบุเวลาเริ่มและเวลาสิ้นสุดให้ถูกต้อง');
      }
      const fc = calcCourseForecast(schRows, p.startDate, p.includedHours, Number((isStuOp ? row?.hoursUsed : row?.usedHours) || 0));
      if (isStuOp) {
        await rpc({
          op: 'student_schedule_save',
          id: row.id,
          startDate: p.startDate || '',
          endDate: fc?.endDateIso || p.endDate || '',
          includedHours: Number(p.includedHours || 0) > 0 ? Number(p.includedHours) : null,
          replaceFutureEvents: Boolean(p.alsoGenEvents),
          schedules: schRows
        });
      } else {
        await rpc({
          op: 'group_schedule_save',
          groupId: row.id,
          mode: p.mode || row.mode || 'online',
          location: p.location || '',
          startDate: p.startDate || '',
          endDate: fc?.endDateIso || p.endDate || '',
          includedHours: Number(p.includedHours || 0) > 0 ? Number(p.includedHours) : null,
          includedSessions: fc?.sessionsCount || null,
          schedules: schRows
        });
      }
      let createdEv = 0;
      if (p.alsoGenEvents && fc && Array.isArray(fc.sessions)) {
        const nowMs = Date.now();
        const toastEl = managePane.querySelector('.s29-toast');
        const toCreate = fc.sessions.filter((s) => {
          const endMs = new Date(`${s.day}T${s.end}:00+07:00`).getTime();
          return !Number.isFinite(endMs) || endMs > nowMs;
        }).slice(0, 60);
        for (let i = 0; i < toCreate.length; i++) {
          const s = toCreate[i];
          if (toastEl) toastEl.textContent = `กำลังซิงก์คาบเรียนลงปฏิทินนักเรียน ${i + 1}/${toCreate.length} (${s.day})…`;
          try {
            await rpc({
              op: 'event',
              ...(isStuOp ? { id: row.id } : { groupId: row.id }),
              title: isStuOp ? (row.course || 'คาบเรียนเดี่ยว') : (row.name || 'คาบเรียนกลุ่ม'),
              day: s.day,
              start: s.start,
              end: s.end,
              mode: p.mode || row.mode || 'online',
              location: p.location || '',
              meetingUrl: p.meetingUrl || '',
              autoBlock: true
            });
            createdEv++;
          } catch {}
        }
      }
      scheduleSub = isStuOp ? 'students' : 'groups';
      const labelTarget = isStuOp ? (row.nickname || row.name || 'นักเรียน') : (row.name || 'คลาสกลุ่ม');
      await loadStudioState(
        `บันทึกตาราง “${labelTarget}” + ล็อกเวลาไม่ว่างอัตโนมัติแล้ว` +
          (fc ? ` · คาดว่าจะจบ ${fc.endDateLabel}` : '') +
          (createdEv ? ` (ซิงก์ลงปฏิทินนักเรียน ${createdEv} คาบ)` : '')
      );
      return;
    }

    if (op === 'event') {
      const targetKind = p.targetKind || (p.groupId ? 'group' : 'student');
      if (targetKind === 'group' && !p.groupId) throw Error('กรุณาเลือกคลาสกลุ่ม');
      if (targetKind === 'student' && !p.id) throw Error('กรุณาเลือกนักเรียนและคอร์สที่ลงเรียน');
      const mode = p.eventMode || 'single';
      let sessions = [];
      if (mode === 'weekly') {
        sessions = typeof formEl._buildWeeklyDates === 'function' ? formEl._buildWeeklyDates() : [];
        if (!sessions.length) throw Error('กรุณาเลือกวันในสัปดาห์และวันเริ่มเรียนที่ยังไม่ผ่านมาอย่างน้อย 1 คาบ');
      } else if (mode === 'custom') {
        sessions = [...formEl.querySelectorAll('#s29EvRows .s29-ev-row')].map((r) => ({
          day: (r.querySelector('.ev-r-day')?.value || '').trim(),
          start: (r.querySelector('.ev-r-start')?.value || '').trim(),
          end: (r.querySelector('.ev-r-end')?.value || '').trim()
        })).filter((x) => x.day || x.start || x.end);
        if (!sessions.length) throw Error('กรุณากรอกวันและเวลาเรียนอย่างน้อย 1 คาบ');
      } else {
        if (!p.day || !p.start || !p.end) throw Error('กรุณากรอกวันที่และเวลาเรียนให้ครบ');
        sessions = [{ day: p.day, start: p.start, end: p.end }];
      }
      const seen = new Set();
      const uniqueSessions = [];
      for (const s of sessions) {
        if (!s.day || !s.start || !s.end) throw Error('กรุณากรอกวันที่ เวลาเริ่ม และเวลาสิ้นสุดให้ครบทุกแถว');
        if (s.start >= s.end) throw Error(`เวลาสิ้นสุดต้องมากกว่าเวลาเริ่ม (${s.day})`);
        const key = `${s.day}|${s.start}|${s.end}`;
        if (!seen.has(key)) { seen.add(key); uniqueSessions.push(s); }
      }
      let created = 0;
      const skipped = [];
      const toastEl = managePane.querySelector('.s29-toast');
      for (let i = 0; i < uniqueSessions.length; i++) {
        const s = uniqueSessions[i];
        if (toastEl && uniqueSessions.length > 1) toastEl.textContent = `กำลังบันทึกคาบเรียน ${i + 1}/${uniqueSessions.length} (${s.day})…`;
        try {
          const payload = {
            op: 'event',
            title: p.title,
            day: s.day,
            start: s.start,
            end: s.end,
            mode: p.mode || 'online',
            location: p.location || '',
            meetingUrl: p.meetingUrl || '',
            autoBlock: Boolean(p.autoBlock)
          };
          if (targetKind === 'group') payload.groupId = p.groupId;
          else payload.id = p.id;
          await rpc(payload);
          created++;
        } catch (err) {
          skipped.push(`${s.day} (${err?.message || 'ไม่สำเร็จ'})`);
        }
      }
      if (!created) throw Error(skipped[0] || 'ไม่สามารถนัดคาบเรียนได้ กรุณาตรวจสอบวันและเวลา');
      scheduleSub = 'events';
      const lockNote = p.autoBlock ? ' · ล็อกเวลาไม่ว่างอัตโนมัติแล้ว' : '';
      const summary = skipped.length
        ? `นัดคาบเรียนสำเร็จ ${created} คาบ (ข้าม ${skipped.length} คาบ: ${skipped.slice(0, 2).join(', ')})${lockNote}`
        : `นัดคาบเรียนสำเร็จ ${created} คาบเรียบร้อยแล้ว${lockNote}`;
      await loadStudioState(summary);
      return;
    }

    if (op === 'invite') {
      if (!confirm(`สร้างบัญชี ${row.name} ด้วย ${p.email}${p.password ? ' พร้อมตั้งรหัสผ่านให้ทันที?' : ' และส่งอีเมลคำเชิญ?'}`)) return;
      const { data, error } = await client().functions.invoke('invite-tutor28', { body: { mode: 'invite', tutor: row.id, email: p.email, password: p.password || '' } });
      if (error) {
        let msg = error.message;
        try { msg = (await error.context.json()).message || msg; } catch {}
        throw Error(msg);
      }
      await loadStudioState(data.message || 'สร้างบัญชีแล้ว');
      return;
    }

    if (op === 'link' || op === 'setpass') {
      if (op === 'setpass' || p.password) {
        const emailVal = op === 'setpass' ? row.email : p.email;
        const { data, error } = await client().functions.invoke('invite-tutor28', { body: { mode: 'link', tutor: row.id, email: emailVal, password: p.password } });
        if (error) {
          let msg = error.message;
          try { msg = (await error.context.json()).message || msg; } catch {}
          throw Error(msg);
        }
        await loadStudioState(data.message || 'ตั้งรหัสผ่านเรียบร้อยแล้ว');
        return;
      }
      p.tutor = row.id;
      delete p.id;
      delete p.password;
    }
    if (['live', 'video'].includes(op)) p.tutor = state.manager && p.tutor ? p.tutor : row.tutor || state.self;
    if (op === 'clip') p.tutor = row.tutor || p.tutor || state.self;

    if (op === 'chapter_sheet') {
      p.tutor = row.tutor || state.self;
      const sheetUrl = p.sheetUrl || '';
      delete p.sheetUrl;
      const pdfFile = fd.get('sheet');
      if (!p.remove) {
        if (pdfFile && pdfFile.size) {
          const ext = pdfFile.name.split('.').pop().toLowerCase();
          if (ext !== 'pdf') throw Error('ชีทอัปโหลดรองรับเฉพาะไฟล์ .pdf เท่านั้น');
          const path = `${p.tutor}/${crypto.randomUUID()}.pdf`;
          toastText = `กำลังอัปโหลดชีท ${pdfFile.name}…`;
          managePane.querySelector('.s29-toast').textContent = toastText;
          const { error } = await client().storage.from('bioare-course27').upload(path, pdfFile, { upsert: false });
          if (error) throw Error(error.message);
          p.sheet = path;
        } else if (sheetUrl) {
          p.sheet = sheetUrl;
        } else {
          throw Error('กรุณาอัปโหลดไฟล์ PDF หรือวางลิงก์ชีทประจำบท (https://)');
        }
      }
      await rpc(p);
      await loadStudioState(p.remove ? 'ลบชีทประจำบทแล้ว' : 'บันทึกชีทประจำบทเรียบร้อยแล้ว');
      renderLessons(row.id);
      return;
    }

    if (op === 'clip') {
      if (lesson?.id) p.clip = lesson.id;
      const videoUrl = p.videoUrl || '';
      const sheetUrl = p.sheetUrl || '';
      delete p.videoUrl;
      delete p.sheetUrl;
      const videoFile = fd.get('path');
      if (videoUrl && (!videoFile || !videoFile.size)) p.path = videoUrl;
      if (!p.duration) p.duration = '0';
      const sheetFile = fd.get('sheet');
      if (sheetUrl && (!sheetFile || !sheetFile.size)) p.sheet = sheetUrl;
      for (const key of ['path', 'sheet']) {
        const file = fd.get(key);
        if (!file?.size) continue;
        const ext = file.name.split('.').pop().toLowerCase();
        if (!(key === 'path' ? ['mp4', 'webm'] : ['pdf']).includes(ext)) throw Error('รองรับวิดีโอ MP4/WebM และชีท PDF เท่านั้น');
        const path = `${p.tutor}/${crypto.randomUUID()}.${ext}`;
        toastText = `กำลังอัปโหลด ${file.name}…`;
        managePane.querySelector('.s29-toast').textContent = toastText;
        const { error } = await client().storage.from('bioare-course27').upload(path, file, { upsert: false });
        if (error) throw Error(error.message);
        p[key] = path;
      }
    }

    const res = await rpc(p);
    const doneMsg = op === 'live' && !state.manager ? 'ส่งคอร์สสดเรียบร้อยแล้ว · รอ Manager อนุมัติเปิดรับสมัคร' : 'บันทึกข้อมูลเรียบร้อยแล้ว';
    await loadStudioState(doneMsg);
    if (op === 'clip' || (op === 'video' && !row.id)) {
      renderLessons(op === 'clip' ? row.id : res.id);
    }
  }

  async function loadStudioState(msg = '') {
    const [stRes, holRes, exRes] = await Promise.all([
      rpc({ op: 'list' }),
      client().rpc('bioare_active_holidays30').then((r) => (Array.isArray(r?.data) ? r.data : []), () => []),
      client().rpc('bioare_exam_dates_list30').then((r) => (Array.isArray(r?.data) ? r.data : []), () => [])
    ]);
    state = stRes;
    holidaysList = Array.isArray(holRes) ? holRes : [];
    examDatesList = Array.isArray(exRes) ? exRes : [];
    toastText = msg;
    const isMgr = !!state.manager;
    window.BIOARE_TUTOR_STUDIO_MODE = true;
    const selfObj = findTeacher(state.self) || (isMgr ? (state.teachers || []).find((t) => /พี่อาร์/.test(t.name || '')) || state.teachers?.[0] : null);
    window.BIOARE_STUDIO_SELF = {
      id: selfObj?.id || state.self || '',
      name: selfObj?.name || (isMgr ? 'พี่อาร์' : 'ผู้สอน BioAre'),
      full: selfObj?.full || '',
      imageUrl: selfObj?.imageUrl || '',
      isManager: isMgr
    };

    const profileName=selfObj?.name||'';
    const photo=portraitFor(profileName);
    const brand=appWrap.querySelector('.s29-brand span');if(brand)brand.textContent='BioAre Studio';
    rolePill.className = `s29-role-pill ${isMgr ? 'is-owner' : ''}`;
    rolePill.textContent = isMgr
      ? 'เจ้าของสถาบัน'
      : `${findTeacher(state.self)?.name || 'ผู้สอน'}`;
    if(photo&&!isMgr)rolePill.innerHTML='<img src="'+esc(photo)+'" alt=""><span>'+esc(profileName)+'</span>';
    mgrLink.classList.toggle('s29-hidden', !isMgr);

    authWrap.classList.add('s29-hidden');
    appWrap.classList.remove('s29-hidden');
    showTab(activeTab, msg);
  }

  async function runSafe(fn) {
    if (busy) return;
    busy = true;
    try {
      await fn();
    } catch (err) {
      toastText = err?.message || 'ดำเนินการไม่สำเร็จ';
      const el = managePane.querySelector('.s29-toast');
      if (el) el.textContent = toastText;
      else alert(toastText);
    } finally {
      busy = false;
    }
  }

  navEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-s29-tab]');
    if (!btn) return;
    searchTerm = '';
    tutorFilter = '';
    toastText = '';
    showTab(btn.dataset.s29Tab);
  });

  managePane.addEventListener('click', (e) => {
    const subBtn = e.target.closest('[data-s29-sched]');
    if (subBtn) {
      scheduleSub = subBtn.dataset.s29Sched;
      renderManageList();
      return;
    }
    const whoBtn = e.target.closest('[data-s29-who]');
    if (whoBtn) {
      availTutor = whoBtn.dataset.s29Who;
      renderManageList();
      return;
    }
    const btn = e.target.closest('[data-s29-act]');
    if (!btn) return;
    const act = btn.dataset.s29Act;
    const id = btn.dataset.id || '';
    runSafe(async () => {
      if (act === 'refresh') return loadStudioState('อัปเดตข้อมูลล่าสุดแล้ว');
      if (act === 'back') return renderManageList();
      if (act === 'cancel') return ['clip', 'chapter_sheet'].includes(editing?.op) ? renderLessons(editing.row.id) : renderManageList();
      if (act === 'slot_new') return renderForm('slot_save', { weekday: Number(id) || 1 });
      if (act === 'holiday_new') return renderForm('holiday_save', {});
      if (act === 'holiday_edit') {
        const h = (holidaysList || []).find((x) => x.id === id);
        if (!h) return;
        return renderForm('holiday_save', h);
      }
      if (act === 'holiday_delete') {
        if (!confirm('ลบประกาศวันหยุดนี้ออกจากระบบใช่ไหมครับ? (แบนเนอร์วันหยุดในหน้านักเรียนจะหายไปด้วย)')) return;
        await rpc({ op: 'holiday_delete', id });
        scheduleSub = 'holidays';
        return loadStudioState('ลบประกาศวันหยุดเรียบร้อยแล้ว');
      }
      if (act === 'exam_date_new') return renderForm('exam_date_save', {});
      if (act === 'exam_date_edit') {
        const ex = (examDatesList || []).find((x) => String(x.id) === String(id));
        if (!ex) return;
        return renderForm('exam_date_save', ex);
      }
      if (act === 'exam_date_delete') {
        if (!confirm('ลบสนามสอบนี้ออกจากการแสดงผลของนักเรียนทุกคลาสใช่ไหมครับ?')) return;
        const { error } = await client().rpc('bioare_exam_date_manage30', { p: { op: 'delete', id } });
        if (error) throw Error(error.message || 'ลบสนามสอบไม่สำเร็จ');
        scheduleSub = 'exams';
        return loadStudioState('ลบสนามสอบเรียบร้อยแล้ว · อัปเดตทุกคลาสทันที');
      }
      if (act === 'slot_toggle') {
        const sl = (state.availability || []).find((x) => x.id === id);
        if (!sl) return;
        const nextStatus = sl.status === 'available' ? 'blocked' : 'available';
        await rpc({ op: 'slot_save', tutor: sl.tutor, weekday: sl.weekday, templateId: sl.templateId, capacity: sl.capacity || 1, status: nextStatus, note: sl.note || '' });
        return loadStudioState(nextStatus === 'available' ? 'เปิดรอบเวลาว่างแล้ว' : 'ปิดรอบเวลาชั่วคราวแล้ว');
      }
      if (act === 'slot_delete') {
        if (!confirm('ลบรอบเวลานี้ออกจากตารางว่าง?')) return;
        await rpc({ op: 'slot_delete', id });
        return loadStudioState('ลบรอบเวลาเรียบร้อยแล้ว');
      }
      if (act === 'event_delete') {
        if (!confirm('ยกเลิกคาบเรียนนี้? (คาบนี้จะถูกลบออกจากปฏิทินของนักเรียนด้วย)')) return;
        await rpc({ op: 'event_delete', id });
        return loadStudioState('ยกเลิกคาบเรียนเรียบร้อยแล้ว');
      }
      if (act === 'group_schedule') {
        const g = (state.groups || []).find((x) => x.id === id);
        if (!g) return;
        return renderForm('group_schedule_save', g);
      }
      if (act === 'group_event') {
        const g = (state.groups || []).find((x) => x.id === id);
        if (!g) return;
        return renderForm('event', { _presetGroup: g });
      }
      if (act === 'student_schedule') {
        const st = (state.roster || []).find((x) => x.id === id);
        if (!st) return;
        return renderForm('student_schedule_save', st);
      }
      if (act === 'student_event') {
        const st = (state.roster || []).find((x) => x.id === id);
        if (!st) return;
        return renderForm('event', { _presetStudent: st });
      }
      if (act === 'lessons') return renderLessons(id);
      if (act === 'chapter_sheet') {
        const course = (state.video || []).find((x) => x.id === id);
        return renderForm('chapter_sheet', course, { chapter: btn.dataset.chapter || '' });
      }
      if (act === 'clip_in_chapter') {
        const course = (state.video || []).find((x) => x.id === id);
        return renderForm('clip', course, { chapter: btn.dataset.chapter || '' });
      }
      if (act === 'clip') {
        const [vid, cid] = id.split('/');
        const course = (state.video || []).find((x) => x.id === vid);
        return renderForm('clip', course, (course?.clips || []).find((c) => c.id === cid) || null);
      }
      const row = (state[activeTab] || []).find((x) => x.id === id) || {};
      if (act === 'tutor_card' && row.id) {
        return window.BioTutorCard30?.open?.(row);
      }
      if (act === 'preview' && row.id) {
        const tObj = findTeacher(row.tutor);
        return window.BioCards30?.openDetail?.(
          {
            kind: activeTab,
            title: row.title,
            subject: row.subject,
            teacher: tObj?.name || 'BioAre',
            teacher_full: tObj?.full || '',
            teacher_image: tObj?.imageUrl || '',
            tutor_id: row.tutor,
            cover: row.cover,
            target: row.target,
            about: row.about,
            full_desc: row.fullDesc,
            syllabus: row.syllabus,
            study_format: row.studyFormat,
            price: row.price,
            days: row.days,
            clipsCount: (row.clips || []).length,
            totalSeconds: (row.clips || []).reduce((s, x) => s + Number(x.duration || 0), 0)
          },
          { root: '../', preview: true }
        );
      }
      if (act === 'toggle_course' && row.id) {
        const kind = btn.dataset.kind || activeTab;
        const nextOn = !row.active;
        if (!confirm(`${nextOn ? 'เปิดรับสมัคร' : 'ปิดรับสมัครชั่วคราว'}คอร์ส "${row.title}"?`)) return;
        await rpc({ op: 'toggle_course', kind, id: row.id, active: nextOn });
        return loadStudioState(nextOn ? `เปิดรับสมัคร "${row.title}" แล้ว` : `ปิดรับสมัคร "${row.title}" แล้ว`);
      }
      if (act === 'delete_course' && row.id) {
        const kind = btn.dataset.kind || activeTab;
        if (!confirm(`ลบคอร์ส "${row.title}" ออกจากระบบถาวร?\n(หากมีนักเรียนลงทะเบียนเรียนแล้ว ระบบจะป้องกันไม่ให้ลบและแนะนำให้ปิดรับสมัครแทน)`)) return;
        await rpc({ op: 'delete_course', kind, id: row.id });
        return loadStudioState(`ลบคอร์ส "${row.title}" เรียบร้อยแล้ว`);
      }
      if (act === 'permission') {
        if (!confirm(`${row.enabled ? 'พัก' : 'เปิด'}สิทธิ์ Tutor Studio ของ ${row.name}?`)) return;
        await rpc({ op: 'permission', tutor: id, enabled: !row.enabled });
        return loadStudioState('อัปเดตสิทธิ์เรียบร้อยแล้ว');
      }
      if (act === 'approve_live' || act === 'reject_live') {
        const approve = act === 'approve_live';
        if (!confirm(approve ? `อนุมัติและเปิดรับสมัครคอร์ส "${row.title}" ทันที?` : `ไม่อนุมัติคอร์ส "${row.title}"?`)) return;
        await rpc({ op: 'approve_live', id, decision: approve ? 'approve' : 'reject' });
        return loadStudioState(approve ? 'อนุมัติและเปิดรับสมัครคอร์สสดแล้ว' : 'ปฏิเสธคำขอคอร์สสดแล้ว');
      }
      const op = ['link', 'invite', 'setpass'].includes(act)
        ? act
        : activeTab === 'teachers'
        ? row.id
          ? 'profile'
          : 'teacher'
        : activeTab === 'events'
        ? 'event'
        : activeTab;
      renderForm(op, row);
    });
  });

  $('#s29LogoutBtn')?.addEventListener('click', async () => {
    await client()?.auth.signOut();
    location.reload();
  });

  authForm?.addEventListener('submit', async (e) => {
    if(authForm.onsubmit)return;
    e.preventDefault();
    authMsg.textContent = 'กำลังตรวจสอบสิทธิ์…';
    try {
      const { email, password } = Object.fromEntries(new FormData(authForm));
      const { error } = await client().auth.signInWithPassword({ email, password });
      if (error) throw error;
      authMsg.textContent = '';
      await loadStudioState();
    } catch (err) {
      authMsg.textContent = err?.message || 'เข้าสู่ระบบไม่สำเร็จ';
    }
  });

  // Boot: Check active session + handle ?setup=1 password setup from tutor invite email
  client()
    ?.auth.getSession()
    .then(async ({ data }) => {
      if (!data?.session) return;
      if (new URLSearchParams(location.search).get('setup') === '1') {
        try {
          const check = await rpc({ op: 'list' });
          if (check && check.self && !check.manager) {
            authForm.innerHTML = `
              <h1 style="margin-top:16px">ตั้งรหัสผ่านสำหรับติวเตอร์</h1>
              <p class="s29-auth-sub">ตั้งรหัสผ่านใหม่ (อย่างน้อย 12 ตัวอักษร) เพื่อเข้าใช้งาน BioAre Tutor Studio</p>
              <label class="s29-field">รหัสผ่านใหม่<input type="password" name="password" minlength="12" autocomplete="new-password" required></label>
              <button type="submit" class="s29-btn s29-btn--primary" style="width:100%">บันทึกและเข้าสู่ระบบ</button>
              <div id="s29AuthMsg" class="s29-status" role="status"></div>
            `;
            authForm.onsubmit = async (ev) => {
              ev.preventDefault();
              const pw = authForm.elements.password.value;
              const { error } = await client().auth.updateUser({ password: pw });
              if (error) {
                $('#s29AuthMsg').textContent = error.message;
                return;
              }
              history.replaceState({}, '', location.pathname);
              location.reload();
            };
            return;
          }
        } catch {}
      }
      await loadStudioState();
    })
    .catch((err) => {
      authMsg.textContent = err?.message || 'เชื่อมต่อระบบไม่ได้';
    });
})();
