/* ============================================================================
   BioAre Tutor Studio · Google Calendar Teaching View (v30.127)
   Shows WHO you teach across Group Classes, 1-on-1 Weekly Slots, Scheduled Events,
   Holidays (auto-linked), & optional Free Availability backdrop.
   ============================================================================ */
(() => {
  'use strict';

  const HOUR_START = 8;
  const HOUR_END = 22;
  const PX_PER_HOUR = 56;
  const DOW_SHORT = ['จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.', 'อา.'];
  const DOW_FULL = ['', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์', 'อาทิตย์'];

  const esc = (v) =>
    String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let viewMode = window.innerWidth <= 680 ? 'day' : 'week'; // 'week' | 'month' | 'day'
  let anchorIso = '';
  let showAvail = false;
  let dlgEl = null;

  function bkkTodayIso() {
    return new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Bangkok' });
  }

  function bkkNowMinutes() {
    const parts = new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Bangkok', hour: '2-digit', minute: '2-digit', hour12: false }).split(':');
    return Number(parts[0]) * 60 + Number(parts[1]);
  }

  function parseIsoDate(iso) {
    const [y, m, d] = String(iso || bkkTodayIso()).split('-').map(Number);
    return new Date(Date.UTC(y, (m || 1) - 1, d || 1, 12, 0, 0));
  }

  function addDaysIso(iso, delta) {
    const dt = parseIsoDate(iso);
    dt.setUTCDate(dt.getUTCDate() + delta);
    return dt.toISOString().slice(0, 10);
  }

  function isoWeekday(iso) {
    const d = parseIsoDate(iso).getUTCDay(); // 0=Sun..6=Sat
    return d === 0 ? 7 : d; // 1=Mon..7=Sun
  }

  function startOfWeekIso(iso) {
    return addDaysIso(iso, -(isoWeekday(iso) - 1));
  }

  function startOfMonthIso(iso) {
    return String(iso || bkkTodayIso()).slice(0, 8) + '01';
  }

  function fmtThaiDate(iso, opts = { day: 'numeric', month: 'short', year: 'numeric' }) {
    return new Date(`${iso}T12:00:00+07:00`).toLocaleDateString('th-TH', { timeZone: 'Asia/Bangkok', ...opts });
  }

  function parseHM(hm) {
    const m = String(hm || '').match(/^(\d{1,2}):(\d{2})/);
    if (!m) return null;
    return Number(m[1]) * 60 + Number(m[2]);
  }

  function fmtHM(min) {
    const h = Math.floor(min / 60);
    const m = min % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  function isoToBkkDateAndMin(isoTs) {
    const d = new Date(isoTs);
    if (Number.isNaN(d.getTime())) return null;
    const date = d.toLocaleDateString('sv-SE', { timeZone: 'Asia/Bangkok' });
    const hm = d.toLocaleTimeString('en-GB', { timeZone: 'Asia/Bangkok', hour: '2-digit', minute: '2-digit', hour12: false });
    return { date, min: parseHM(hm), hm };
  }

  function findHoliday(iso, holidays) {
    for (const h of holidays || []) {
      const s = String(h.starts || '').slice(0, 10);
      const e = String(h.ends || h.starts || '').slice(0, 10);
      if (s && iso >= s && iso <= e) return h;
    }
    return null;
  }

  function buildOccurrences(ctx, rangeStartIso, rangeEndIso) {
    const { state, holidays, tutorFilter, searchTerm } = ctx;
    const q = String(searchTerm || '').trim().toLowerCase();
    const tName = (tid) => (state.teachers || []).find((t) => String(t.id) === String(tid))?.name || 'ติวเตอร์';
    const groupMap = new Map((state.groups || []).map((g) => [String(g.id), g]));

    const items = [];
    const fixedGroupKeys = new Set();
    const fixedStudentKeys = new Set();

    // 1. Fixed Scheduled Events (student_schedule_events)
    for (const ev of state.events || []) {
      if (tutorFilter && String(ev.tutor) !== String(tutorFilter)) continue;
      const st = isoToBkkDateAndMin(ev.start);
      const en = isoToBkkDateAndMin(ev.end);
      if (!st || !en) continue;
      if (st.date < rangeStartIso || st.date > rangeEndIso) continue;
      const grp = ev.groupId ? groupMap.get(String(ev.groupId)) : null;
      const members = grp && Array.isArray(grp.members) ? grp.members : [];
      const who = ev.isGroup
        ? String(ev.name || grp?.name || ev.title || 'คลาสกลุ่ม').replace(/^👥\s*/, '')
        : (ev.nickname ? `${ev.nickname} (${ev.name})` : ev.name || 'นักเรียน');
      const item = {
        uid: `ev_${ev.id}`,
        kind: ev.isGroup ? 'group' : 'event',
        source: 'event',
        eventId: ev.id,
        groupId: ev.groupId || '',
        date: st.date,
        startMin: st.min,
        endMin: Math.max(st.min + 30, en.min),
        startHM: st.hm,
        endHM: en.hm,
        who,
        title: ev.title || who,
        course: ev.course || grp?.course || '',
        tutorId: ev.tutor,
        tutorName: tName(ev.tutor),
        mode: ev.mode || grp?.mode || 'online',
        location: ev.location || grp?.location || '',
        meetingUrl: ev.meetingUrl || '',
        membersCount: grp ? Number(grp.membersCount || members.length || 0) : 1,
        members,
        holiday: findHoliday(st.date, holidays),
        isSkipped: false
      };
      items.push(item);
      if (ev.groupId) fixedGroupKeys.add(`${ev.groupId}|${st.date}|${st.hm}`);
      else fixedStudentKeys.add(`${String(ev.name || '').toLowerCase()}|${st.date}|${st.hm}`);
    }

    // Enumerate every day in [rangeStartIso..rangeEndIso]
    const allDates = [];
    for (let cur = rangeStartIso; cur <= rangeEndIso; cur = addDaysIso(cur, 1)) {
      allDates.push({ iso: cur, wd: isoWeekday(cur), hol: findHoliday(cur, holidays) });
    }

    // 2. Recurring Group Weekly Schedules
    for (const g of state.groups || []) {
      if (tutorFilter && String(g.tutor) !== String(tutorFilter)) continue;
      const schs = Array.isArray(g.schedules) ? g.schedules : [];
      if (!schs.length) continue;
      const gStart = g.startDate ? String(g.startDate).slice(0, 10) : '';
      const gEnd = g.endDate ? String(g.endDate).slice(0, 10) : '';
      const members = Array.isArray(g.members) ? g.members : [];
      for (const d of allDates) {
        if (gStart && d.iso < gStart) continue;
        if (gEnd && d.iso > gEnd) continue;
        for (const s of schs) {
          if (Number(s.weekday) !== d.wd) continue;
          const stM = parseHM(s.start);
          const enM = parseHM(s.end);
          if (stM == null || enM == null || enM <= stM) continue;
          const dedupKey = `${g.id}|${d.iso}|${fmtHM(stM)}`;
          if (fixedGroupKeys.has(dedupKey)) continue;
          items.push({
            uid: `grp_${g.id}_${d.iso}_${stM}`,
            kind: 'group',
            source: 'group_weekly',
            groupId: g.id,
            date: d.iso,
            startMin: stM,
            endMin: enM,
            startHM: fmtHM(stM),
            endHM: fmtHM(enM),
            who: g.name || 'คลาสกลุ่ม',
            title: g.name || 'คลาสกลุ่ม',
            course: g.course || '',
            tutorId: g.tutor,
            tutorName: tName(g.tutor),
            mode: g.mode || 'online',
            location: g.location || '',
            meetingUrl: '',
            membersCount: Number(g.membersCount || members.length || 0),
            members,
            holiday: d.hol,
            isSkipped: Boolean(d.hol)
          });
        }
      }
    }

    // 3. Recurring 1-on-1 Private Weekly Students (from os_student_course_enrollments.study_slots)
    for (const r of state.roster || []) {
      if (tutorFilter && String(r.tutor) !== String(tutorFilter)) continue;
      const slots = Array.isArray(r.studySlots) ? r.studySlots : [];
      if (!slots.length) continue;
      const displayWho = r.nickname ? `${r.nickname} (${r.name})` : r.name || 'นักเรียน';
      for (const d of allDates) {
        for (const sl of slots) {
          if (Number(sl.weekday) !== d.wd) continue;
          const stM = parseHM(sl.start);
          const enM = parseHM(sl.end);
          if (stM == null || enM == null || enM <= stM) continue;
          const dedupKey = `${String(r.name || '').toLowerCase()}|${d.iso}|${fmtHM(stM)}`;
          if (fixedStudentKeys.has(dedupKey)) continue;
          items.push({
            uid: `pri_${r.id}_${d.iso}_${stM}`,
            kind: 'private',
            source: 'private_weekly',
            rosterId: r.id,
            date: d.iso,
            startMin: stM,
            endMin: enM,
            startHM: fmtHM(stM),
            endHM: fmtHM(enM),
            who: r.nickname || r.name || 'นักเรียน',
            fullWho: displayWho,
            title: `${r.nickname || r.name} · ${r.course || 'เรียนเดี่ยว'}`,
            course: r.course || 'เรียนเดี่ยว 1-on-1',
            tutorId: r.tutor,
            tutorName: tName(r.tutor),
            mode: 'online',
            location: '',
            meetingUrl: '',
            membersCount: 1,
            members: [displayWho],
            hoursInfo: r.hoursUnlimited
              ? 'ไม่จำกัดชั่วโมง'
              : Number(r.hoursTotal || 0) > 0
                ? `เรียนแล้ว ${Number(r.hoursUsed || 0)}/${Number(r.hoursTotal)} ชม.`
                : '',
            holiday: d.hol,
            isSkipped: Boolean(d.hol)
          });
        }
      }
    }

    // Apply search filter if user typed in search bar
    const filtered = q
      ? items.filter((it) =>
          [it.who, it.fullWho, it.title, it.course, it.tutorName, ...(it.members || [])]
            .join(' ')
            .toLowerCase()
            .includes(q)
        )
      : items;

    filtered.sort((a, b) => a.date.localeCompare(b.date) || a.startMin - b.startMin);
    return filtered;
  }

  // Overlap lane layout for Google Calendar time columns
  function layoutDayLanes(dayItems) {
    const sorted = [...dayItems].sort((a, b) => a.startMin - b.startMin || b.endMin - a.endMin);
    const placed = [];
    let cluster = [];
    let clusterEnd = -1;

    const flushCluster = () => {
      if (!cluster.length) return;
      const lanes = [];
      for (const it of cluster) {
        let laneIdx = lanes.findIndex((endM) => endM <= it.startMin);
        if (laneIdx === -1) {
          laneIdx = lanes.length;
          lanes.push(it.endMin);
        } else {
          lanes[laneIdx] = it.endMin;
        }
        it._lane = laneIdx;
      }
      const total = Math.max(1, lanes.length);
      for (const it of cluster) {
        it._lanes = total;
        placed.push(it);
      }
      cluster = [];
      clusterEnd = -1;
    };

    for (const it of sorted) {
      if (cluster.length && it.startMin >= clusterEnd) flushCluster();
      cluster.push(it);
      clusterEnd = Math.max(clusterEnd, it.endMin);
    }
    flushCluster();
    return placed;
  }

  function buildGoogleCalLink(it) {
    const toGcalUtc = (iso, min) => {
      const dt = new Date(`${iso}T${fmtHM(min)}:00+07:00`);
      return dt.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
    };
    const title = `${it.kind === 'group' ? '👥 ' : '👤 '}${it.who}${it.course ? ' · ' + it.course : ''}`;
    const details = [
      `ผู้สอน: ${it.tutorName}`,
      it.course ? `คอร์ส: ${it.course}` : '',
      it.members?.length ? `ผู้เรียน (${it.membersCount} คน): ${it.members.join(', ')}` : '',
      it.meetingUrl ? `ห้องเรียน: ${it.meetingUrl}` : ''
    ].filter(Boolean).join('\n');
    const u = new URL('https://calendar.google.com/calendar/render');
    u.searchParams.set('action', 'TEMPLATE');
    u.searchParams.set('text', title);
    u.searchParams.set('dates', `${toGcalUtc(it.date, it.startMin)}/${toGcalUtc(it.date, it.endMin)}`);
    u.searchParams.set('details', details);
    if (it.location || it.meetingUrl) u.searchParams.set('location', it.location || it.meetingUrl);
    return u.toString();
  }

  function exportIcsFile(items, periodLabel) {
    const toIcsUtc = (iso, min) => {
      const dt = new Date(`${iso}T${fmtHM(min)}:00+07:00`);
      return dt.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
    };
    const escIcs = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
    const active = items.filter((x) => !x.isSkipped);
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//BioAre Academy//Tutor Studio Calendar//TH',
      'CALSCALE:GREGORIAN',
      'X-WR-CALNAME:ตารางสอน BioAre'
    ];
    for (const it of active) {
      lines.push(
        'BEGIN:VEVENT',
        `UID:${it.uid}@bioare.online`,
        `DTSTART:${toIcsUtc(it.date, it.startMin)}`,
        `DTEND:${toIcsUtc(it.date, it.endMin)}`,
        `SUMMARY:${escIcs((it.kind === 'group' ? '👥 ' : '👤 ') + it.who + (it.course ? ' · ' + it.course : ''))}`,
        `DESCRIPTION:${escIcs(`ผู้สอน: ${it.tutorName}\nผู้เรียน: ${(it.members || []).join(', ')}${it.meetingUrl ? '\nห้องเรียน: ' + it.meetingUrl : ''}`)}`,
        it.location || it.meetingUrl ? `LOCATION:${escIcs(it.location || it.meetingUrl)}` : '',
        'END:VEVENT'
      );
    }
    lines.push('END:VCALENDAR');
    const blob = new Blob([lines.filter(Boolean).join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `BioAre-Schedule-${anchorIso}.ics`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 600);
  }

  function ensureDlg() {
    if (dlgEl) return dlgEl;
    dlgEl = document.createElement('dialog');
    dlgEl.className = 'gcal30-dlg';
    dlgEl.addEventListener('click', (e) => { if (e.target === dlgEl) dlgEl.close(); });
    document.body.appendChild(dlgEl);
    return dlgEl;
  }

  function openDetail(it, ctx) {
    const d = ensureDlg();
    const kindLabel =
      it.kind === 'group'
        ? (it.source === 'event' ? '👥 คาบคลาสกลุ่ม (นัดลงปฏิทิน)' : '👥 คลาสกลุ่มประจำสัปดาห์')
        : it.kind === 'private'
          ? '👤 เรียนตัวต่อตัวประจำสัปดาห์ (1-on-1)'
          : '📌 คาบเรียนสดที่นัดไว้';
    const membersHtml = (it.members || []).length
      ? `<div class="gcal30-dmembers">
          <small>👥 สอนใครบ้าง (${it.membersCount} คน)</small>
          <div class="gcal30-mchips">${it.members.map((m) => `<span class="gcal30-mchip">${esc(m)}</span>`).join('')}</div>
        </div>`
      : '';

    d.innerHTML = `
      <div class="gcal30-dhead">
        <div>
          <span class="gcal30-dbadge ${it.kind === 'private' ? 'is-private' : it.kind === 'event' ? 'is-event' : ''}">${kindLabel}</span>
          <h3>${esc(it.fullWho || it.who)}</h3>
          ${it.course ? `<div style="font-size:12.5px;color:#625784;font-weight:600">${esc(it.course)}</div>` : ''}
        </div>
        <button type="button" class="gcal30-dx" id="gcal30Close" aria-label="ปิด">×</button>
      </div>
      <div class="gcal30-dbody">
        ${it.isSkipped && it.holiday ? `<div style="padding:10px 12px;border-radius:14px;background:#fffbeb;border:1px solid #fcd34d;color:#92400e;font-size:12.5px;font-weight:700">🏖️ ตรงกับวันหยุดสถาบัน: ${esc(it.holiday.title || 'วันหยุด')} — ระบบงดเรียนอัตโนมัติในวันนี้</div>` : ''}
        <div class="gcal30-dinfo">
          <div class="gcal30-dinfo-row"><span>🗓️</span><span><strong>วัน${DOW_FULL[isoWeekday(it.date)]}ที่ ${esc(fmtThaiDate(it.date))}</strong> · ${esc(it.startHM)} – ${esc(it.endHM)} น.</span></div>
          <div class="gcal30-dinfo-row"><span>👩‍🏫</span><span>ผู้สอน: <strong>${esc(it.tutorName)}</strong></span></div>
          <div class="gcal30-dinfo-row"><span>${it.mode === 'onsite' ? '📍' : '💻'}</span><span>${it.mode === 'onsite' ? 'Onsite' + (it.location ? ' · ' + esc(it.location) : '') : 'Online' + (it.location ? ' · ' + esc(it.location) : '')}</span></div>
          ${it.hoursInfo ? `<div class="gcal30-dinfo-row"><span>⏱️</span><span>${esc(it.hoursInfo)}</span></div>` : ''}
        </div>
        ${membersHtml}
        <div class="gcal30-dacts">
          ${it.meetingUrl ? `<a class="gcal30-da-pri" href="${esc(it.meetingUrl)}" target="_blank" rel="noopener">🎥 เข้าห้องเรียน ↗</a>` : ''}
          <a class="gcal30-da-gcal" href="${esc(buildGoogleCalLink(it))}" target="_blank" rel="noopener">📆 เพิ่มลง Google Calendar ↗</a>
          ${it.groupId && ctx.onEditGroup ? `<button type="button" class="gcal30-da-soft" id="gcal30EditGrp">🗓️ แก้ไขตารางกลุ่ม</button>` : ''}
          ${it.rosterId && ctx.onEditStudent ? `<button type="button" class="gcal30-da-soft" id="gcal30EditStu">🗓️ แก้ไขตารางเรียนเดี่ยว</button>` : ''}
          ${it.eventId && ctx.onDeleteEvent ? `<button type="button" class="gcal30-da-del" id="gcal30DelEv">🗑️ ยกเลิกคาบนี้</button>` : ''}
        </div>
      </div>
    `;
    d.querySelector('#gcal30Close').onclick = () => d.close();
    d.querySelector('#gcal30EditGrp')?.addEventListener('click', () => {
      d.close();
      ctx.onEditGroup(it.groupId);
    });
    d.querySelector('#gcal30EditStu')?.addEventListener('click', () => {
      d.close();
      ctx.onEditStudent(it.rosterId);
    });
    d.querySelector('#gcal30DelEv')?.addEventListener('click', () => {
      d.close();
      ctx.onDeleteEvent(it.eventId);
    });
    if (!d.open) d.showModal();
  }

  function renderTimeColumn(dayIso, dayItems, availSlots, holiday, isToday, isMgr) {
    const totalHeight = (HOUR_END - HOUR_START) * PX_PER_HOUR;
    const placed = layoutDayLanes(dayItems);

    const availHtml = showAvail
      ? availSlots
          .filter((a) => a.status === 'available')
          .map((a) => {
            const sM = parseHM(a.start);
            const eM = parseHM(a.end);
            if (sM == null || eM == null || eM <= HOUR_START * 60 || sM >= HOUR_END * 60) return '';
            const top = Math.max(0, ((sM - HOUR_START * 60) / 60) * PX_PER_HOUR);
            const h = Math.max(20, ((Math.min(eM, HOUR_END * 60) - Math.max(sM, HOUR_START * 60)) / 60) * PX_PER_HOUR);
            return `<div class="gcal30-avail-blk" style="top:${top}px;height:${h}px">ว่าง ${esc(a.start)}–${esc(a.end)}</div>`;
          })
          .join('')
      : '';

    const evHtml = placed
      .map((it) => {
        const clampedStart = Math.max(it.startMin, HOUR_START * 60);
        const clampedEnd = Math.min(Math.max(it.endMin, clampedStart + 30), HOUR_END * 60);
        if (clampedEnd <= HOUR_START * 60 || clampedStart >= HOUR_END * 60) return '';
        const top = ((clampedStart - HOUR_START * 60) / 60) * PX_PER_HOUR + 1;
        const height = Math.max(30, ((clampedEnd - clampedStart) / 60) * PX_PER_HOUR - 2);
        const pctW = 100 / it._lanes;
        const leftPct = it._lane * pctW;
        const cls = it.isSkipped ? 'is-skipped' : it.kind === 'private' ? 'is-private' : it.kind === 'event' ? 'is-event' : 'is-group';
        const badgePrefix = it.isSkipped ? '🏖️ ' : it.kind === 'group' ? '👥 ' : it.kind === 'private' ? '👤 ' : '📌 ';
        const subTxt = it.isSkipped
          ? `งด (${it.holiday?.title || 'วันหยุด'})`
          : it.kind === 'group'
            ? `${it.membersCount} คน${isMgr ? ' · ' + it.tutorName : ''}`
            : `${it.course || 'เรียนเดี่ยว'}${isMgr ? ' · ' + it.tutorName : ''}`;
        return `<button type="button" class="gcal30-ev ${cls}" data-gcal-uid="${esc(it.uid)}" style="top:${top}px;height:${height}px;left:calc(${leftPct}% + 2px);width:calc(${pctW}% - 4px)">
          <span class="gcal30-ev-time">${esc(it.startHM)}–${esc(it.endHM)}</span>
          <span class="gcal30-ev-who">${badgePrefix}${esc(it.who)}</span>
          ${height >= 48 ? `<span class="gcal30-ev-sub">${esc(subTxt)}</span>` : ''}
        </button>`;
      })
      .join('');

    let nowHtml = '';
    if (isToday) {
      const nowM = bkkNowMinutes();
      if (nowM >= HOUR_START * 60 && nowM <= HOUR_END * 60) {
        const top = ((nowM - HOUR_START * 60) / 60) * PX_PER_HOUR;
        nowHtml = `<div class="gcal30-now-line" style="top:${top}px"></div>`;
      }
    }

    return `<div class="gcal30-w-col ${isToday ? 'is-today' : ''} ${holiday ? 'is-holiday' : ''}" style="height:${totalHeight}px">${availHtml}${evHtml}${nowHtml}</div>`;
  }

  function mount(container, ctx) {
    if (!container || !ctx?.state) return;
    if (!anchorIso) anchorIso = bkkTodayIso();
    const today = bkkTodayIso();
    const isMgr = Boolean(ctx.state.manager);
    const activeTutor = isMgr ? (ctx.tutorFilter || '') : (ctx.state.self || '');

    // Determine visible date range
    let rangeStart, rangeEnd, periodLabel;
    if (viewMode === 'week') {
      rangeStart = startOfWeekIso(anchorIso);
      rangeEnd = addDaysIso(rangeStart, 6);
      periodLabel = `${fmtThaiDate(rangeStart, { day: 'numeric', month: 'short' })} – ${fmtThaiDate(rangeEnd, { day: 'numeric', month: 'short', year: 'numeric' })}`;
    } else if (viewMode === 'month') {
      const mFirst = startOfMonthIso(anchorIso);
      rangeStart = startOfWeekIso(mFirst);
      rangeEnd = addDaysIso(rangeStart, 41);
      periodLabel = fmtThaiDate(mFirst, { month: 'long', year: 'numeric' });
    } else {
      rangeStart = startOfWeekIso(anchorIso);
      rangeEnd = addDaysIso(rangeStart, 6);
      periodLabel = `วัน${DOW_FULL[isoWeekday(anchorIso)]}ที่ ${fmtThaiDate(anchorIso)}`;
    }

    const items = buildOccurrences(ctx, rangeStart, rangeEnd);
    const byDate = new Map();
    const byUid = new Map();
    for (const it of items) {
      if (!byDate.has(it.date)) byDate.set(it.date, []);
      byDate.get(it.date).push(it);
      byUid.set(it.uid, it);
    }

    const availList = (ctx.state.availability || []).filter((a) => !activeTutor || String(a.tutor) === String(activeTutor));
    const activeTeachCount = items.filter((x) => !x.isSkipped && (viewMode !== 'day' || x.date === anchorIso)).length;

    let bodyHtml = '';
    if (viewMode === 'week') {
      const days = Array.from({ length: 7 }, (_, i) => addDaysIso(rangeStart, i));
      const hourLabels = Array.from({ length: HOUR_END - HOUR_START }, (_, i) => `<div class="gcal30-w-hlabel">${String(HOUR_START + i).padStart(2, '0')}:00</div>`).join('');
      const headCols = days
        .map((d, idx) => {
          const hol = findHoliday(d, ctx.holidays);
          const dNum = Number(d.slice(8, 10));
          return `<div class="gcal30-w-dayhdr ${d === today ? 'is-today' : ''}" data-gcal-jumpday="${d}" title="ดูตารางรายวัน">
            <span class="gcal30-w-dow">${DOW_SHORT[idx]}</span>
            <span class="gcal30-w-dnum">${dNum}</span>
            ${hol ? `<span class="gcal30-w-holchip">🏖️ ${esc(hol.title || 'วันหยุด')}</span>` : ''}
          </div>`;
        })
        .join('');
      const bodyCols = days
        .map((d) => {
          const wd = isoWeekday(d);
          const hol = findHoliday(d, ctx.holidays);
          const dayAv = availList.filter((a) => Number(a.weekday) === wd);
          return renderTimeColumn(d, byDate.get(d) || [], dayAv, hol, d === today, isMgr);
        })
        .join('');

      bodyHtml = `
        <div class="gcal30-week-shell">
          <div class="gcal30-week-scroll" id="gcal30WeekScroll">
            <div class="gcal30-week-inner">
              <div class="gcal30-w-head"><div class="gcal30-w-tz">GMT+7</div>${headCols}</div>
              <div class="gcal30-w-body"><div class="gcal30-w-hours">${hourLabels}</div>${bodyCols}</div>
            </div>
          </div>
        </div>`;
    } else if (viewMode === 'month') {
      const curMonthPrefix = anchorIso.slice(0, 7);
      const cells = Array.from({ length: 42 }, (_, i) => {
        const d = addDaysIso(rangeStart, i);
        const dayEvs = byDate.get(d) || [];
        const hol = findHoliday(d, ctx.holidays);
        const isOut = !d.startsWith(curMonthPrefix);
        const shown = dayEvs.slice(0, 3);
        const more = dayEvs.length - shown.length;
        return `<div class="gcal30-m-cell ${isOut ? 'is-out' : ''} ${d === today ? 'is-today' : ''} ${d === anchorIso ? 'is-selected' : ''} ${hol ? 'is-holiday' : ''}" data-gcal-selday="${d}">
          <span class="gcal30-m-num">${Number(d.slice(8, 10))}</span>
          ${hol ? `<span class="gcal30-m-pill is-holiday">🏖️ ${esc(hol.title || 'วันหยุด')}</span>` : ''}
          ${shown
            .map((it) => {
              const cls = it.isSkipped ? 'is-skipped' : it.kind === 'private' ? 'is-private' : it.kind === 'event' ? 'is-event' : 'is-group';
              return `<button type="button" class="gcal30-m-pill ${cls}" data-gcal-uid="${esc(it.uid)}">${esc(it.startHM)} ${esc(it.who)}</button>`;
            })
            .join('')}
          ${more > 0 ? `<span class="gcal30-m-more">+${more} คาบ</span>` : ''}
        </div>`;
      }).join('');

      const selItems = byDate.get(anchorIso) || [];
      const selHol = findHoliday(anchorIso, ctx.holidays);
      bodyHtml = `
        <div class="gcal30-month-shell">
          <div class="gcal30-m-dows">${DOW_SHORT.map((w) => `<span>${w}</span>`).join('')}</div>
          <div class="gcal30-m-grid">${cells}</div>
        </div>
        ${renderAgendaBlock(anchorIso, selItems, selHol, isMgr)}`;
    } else {
      // Day View (super clean on mobile!)
      const weekDays = Array.from({ length: 7 }, (_, i) => addDaysIso(rangeStart, i));
      const stripHtml = `<div class="gcal30-day-strip">${weekDays
        .map((d, idx) => {
          const evs = (byDate.get(d) || []).filter((x) => !x.isSkipped);
          const dots = evs.slice(0, 3).map((x) => `<i style="background:${x.kind === 'private' ? '#0d9488' : x.kind === 'event' ? '#e11d48' : '#6d45e3'}"></i>`).join('');
          return `<button type="button" class="gcal30-ds-btn ${d === anchorIso ? 'is-active' : ''}" data-gcal-selday="${d}">
            <span>${DOW_SHORT[idx]}</span>
            <b>${Number(d.slice(8, 10))}</b>
            <span class="gcal30-ds-dots">${dots}</span>
          </button>`;
        })
        .join('')}</div>`;
      const dayItems = byDate.get(anchorIso) || [];
      const dayHol = findHoliday(anchorIso, ctx.holidays);
      bodyHtml = `${stripHtml}${renderAgendaBlock(anchorIso, dayItems, dayHol, isMgr)}`;
    }

    container.innerHTML = `
      <div class="gcal30-wrap">
        <div class="gcal30-bar">
          <div class="gcal30-nav-grp">
            <button type="button" class="gcal30-today-btn" id="gcal30Today">วันนี้</button>
            <button type="button" class="gcal30-arrow" id="gcal30Prev" aria-label="ก่อนหน้า">‹</button>
            <button type="button" class="gcal30-arrow" id="gcal30Next" aria-label="ถัดไป">›</button>
            <h3 class="gcal30-period">${esc(periodLabel)}</h3>
          </div>
          <div class="gcal30-right-grp">
            <div class="gcal30-views" role="tablist" aria-label="รูปแบบปฏิทิน">
              <button type="button" class="gcal30-vbtn ${viewMode === 'week' ? 'is-active' : ''}" data-gcal-v="week">สัปดาห์</button>
              <button type="button" class="gcal30-vbtn ${viewMode === 'month' ? 'is-active' : ''}" data-gcal-v="month">เดือน</button>
              <button type="button" class="gcal30-vbtn ${viewMode === 'day' ? 'is-active' : ''}" data-gcal-v="day">รายวัน</button>
            </div>
            <button type="button" class="gcal30-ics-btn" id="gcal30ExportIcs" title="ส่งออกไฟล์ .ics เพื่อนำเข้า Google Calendar หรือ Apple Calendar">📆 Export .ics</button>
          </div>
        </div>

        <div class="gcal30-meta-bar">
          <div class="gcal30-legend">
            <span class="gcal30-leg-item"><i class="gcal30-leg-dot is-group"></i>คลาสกลุ่ม</span>
            <span class="gcal30-leg-item"><i class="gcal30-leg-dot is-private"></i>เรียนเดี่ยว 1-on-1</span>
            <span class="gcal30-leg-item"><i class="gcal30-leg-dot is-event"></i>คาบนัดเฉพาะวัน</span>
            <span class="gcal30-leg-item"><i class="gcal30-leg-dot is-holiday"></i>วันหยุด</span>
            <span style="color:#4f31b8;font-weight:750">· พบ ${activeTeachCount} คาบสอน</span>
          </div>
          ${viewMode === 'week' ? `<label class="gcal30-avail-toggle"><input type="checkbox" id="gcal30ShowAvail" ${showAvail ? 'checked' : ''} />แสดงช่องว่างรับจอง</label>` : ''}
        </div>

        ${bodyHtml}
      </div>
    `;

    // Auto-scroll Week View to ~14:00 or earliest event so user immediately sees classes
    const wScroll = container.querySelector('#gcal30WeekScroll');
    if (wScroll) {
      const earliest = items.length ? Math.min(...items.map((x) => x.startMin)) : 16 * 60;
      const targetHour = Math.max(HOUR_START, Math.min(16, Math.floor(earliest / 60) - 1));
      wScroll.scrollTop = (targetHour - HOUR_START) * PX_PER_HOUR;
    }

    container.querySelector('#gcal30Today')?.addEventListener('click', () => {
      anchorIso = bkkTodayIso();
      mount(container, ctx);
    });
    container.querySelector('#gcal30Prev')?.addEventListener('click', () => {
      if (viewMode === 'week') anchorIso = addDaysIso(anchorIso, -7);
      else if (viewMode === 'day') anchorIso = addDaysIso(anchorIso, -1);
      else {
        const dt = parseIsoDate(startOfMonthIso(anchorIso));
        dt.setUTCMonth(dt.getUTCMonth() - 1);
        anchorIso = dt.toISOString().slice(0, 10);
      }
      mount(container, ctx);
    });
    container.querySelector('#gcal30Next')?.addEventListener('click', () => {
      if (viewMode === 'week') anchorIso = addDaysIso(anchorIso, 7);
      else if (viewMode === 'day') anchorIso = addDaysIso(anchorIso, 1);
      else {
        const dt = parseIsoDate(startOfMonthIso(anchorIso));
        dt.setUTCMonth(dt.getUTCMonth() + 1);
        anchorIso = dt.toISOString().slice(0, 10);
      }
      mount(container, ctx);
    });
    container.querySelectorAll('[data-gcal-v]').forEach((b) => {
      b.onclick = () => { viewMode = b.dataset.gcalV; mount(container, ctx); };
    });
    container.querySelector('#gcal30ShowAvail')?.addEventListener('change', (e) => {
      showAvail = Boolean(e.target.checked);
      mount(container, ctx);
    });
    container.querySelector('#gcal30ExportIcs')?.addEventListener('click', () => {
      exportIcsFile(items, periodLabel);
    });
    container.querySelectorAll('[data-gcal-jumpday]').forEach((el) => {
      el.onclick = () => { anchorIso = el.dataset.gcalJumpday; viewMode = 'day'; mount(container, ctx); };
    });
    container.querySelectorAll('[data-gcal-selday]').forEach((el) => {
      el.onclick = (e) => {
        if (e.target.closest('[data-gcal-uid]')) return;
        anchorIso = el.dataset.gcalSelday;
        mount(container, ctx);
      };
    });
    container.querySelectorAll('[data-gcal-uid]').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const found = byUid.get(btn.dataset.gcalUid);
        if (found) openDetail(found, ctx);
      };
    });
  }

  function renderAgendaBlock(dateIso, dayItems, hol, isMgr) {
    return `
      <section class="gcal30-agenda">
        <div class="gcal30-agenda-head">
          <h4>📅 วัน${DOW_FULL[isoWeekday(dateIso)]}ที่ ${esc(fmtThaiDate(dateIso))}</h4>
          <span style="font-size:12px;font-weight:700;color:#685d8c">${dayItems.filter((x) => !x.isSkipped).length} คาบสอน</span>
        </div>
        ${hol ? `<div style="padding:9px 12px;border-radius:13px;background:#fffbeb;border:1px solid #fcd34d;color:#92400e;font-size:12.5px;font-weight:700">🏖️ วันหยุดสถาบัน: ${esc(hol.title || 'วันหยุด')}</div>` : ''}
        <div class="gcal30-agenda-list">
          ${dayItems.length
            ? dayItems
                .map((it) => {
                  const cls = it.isSkipped ? 'is-skipped' : it.kind === 'private' ? 'is-private' : it.kind === 'event' ? 'is-event' : '';
                  const prefix = it.kind === 'group' ? '👥 ' : it.kind === 'private' ? '👤 ' : '📌 ';
                  const whoLine = it.kind === 'group'
                    ? `${it.who} (${it.membersCount} คน)`
                    : (it.fullWho || it.who);
                  const subLine = it.isSkipped
                    ? `🏖️ งดเรียนตามประกาศวันหยุด (${it.holiday?.title || 'วันหยุด'})`
                    : [
                        it.course,
                        isMgr ? `สอนโดย ${it.tutorName}` : '',
                        it.members?.length && it.kind === 'group' ? `นักเรียน: ${it.members.slice(0, 5).join(', ')}${it.members.length > 5 ? ` +${it.members.length - 5}` : ''}` : ''
                      ].filter(Boolean).join(' · ');
                  return `<button type="button" class="gcal30-agenda-card ${cls}" data-gcal-uid="${esc(it.uid)}">
                    <span class="gcal30-ag-time">${esc(it.startHM)} – ${esc(it.endHM)}</span>
                    <span class="gcal30-ag-copy">
                      <strong>${prefix}${esc(whoLine)}</strong>
                      <small>${esc(subLine)}</small>
                    </span>
                    <span style="font-size:16px;color:#8e80b8">›</span>
                  </button>`;
                })
                .join('')
            : '<div style="padding:18px;text-align:center;font-size:13px;color:#8d82ad">ไม่มีคาบสอนในวันนี้</div>'}
        </div>
      </section>`;
  }

  window.BioStudioGCal30 = { mount };
})();
