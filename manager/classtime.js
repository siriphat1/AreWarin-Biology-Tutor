/* BioAre Manager 19.2 — Student-First Time Logging + Google Meet Import + Test LINE */
(() => {
  'use strict';
  const root = document.getElementById('section-classtime');
  const db = window.AreWarinAPI?.sb;
  if (!root || !db) return;

  const esc = (v) =>
    String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => Number(n || 0).toLocaleString('th-TH', { maximumFractionDigits: 2 });
  const todayBkk = () =>
    new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const offsetDayBkk = (deltaDays) => {
    const d = new Date();
    d.setDate(d.getDate() + deltaDays);
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  };
  const fmtThaiDate = (iso) => {
    if (!iso) return '—';
    try {
      return new Date(iso + 'T12:00:00Z').toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit', timeZone: 'UTC' });
    } catch {
      return iso;
    }
  };
  const STATUS_TH = { present: 'มาเรียน', late: 'มาสาย', leave: 'ลา', absent: 'ขาดเรียน' };
  const PKG_LABEL_TH = {
    yearly: 'แพ็กเกจรายปี',
    monthly: 'แพ็กเกจ 30 ชม.',
    pack20: 'แพ็กเกจ 20 ชม.',
    pack10: 'แพ็กเกจ 10 ชม.',
    hourly: 'เรียนรายชั่วโมง'
  };
  const PKG_EST_PRICE = { yearly: 12500, monthly: 4500, pack20: 3200, pack10: 1650, hourly: 200 };

  function getCourseSessions(st, c) {
    if (!st || !c) return [];
    const out = [];
    const seen = new Set();
    const pushItem = (raw) => {
      const day = String(raw.day || raw.session_date || '').slice(0, 10);
      const start = String(raw.start || raw.start_time || '').slice(0, 5);
      const end = String(raw.end || raw.end_time || '').slice(0, 5);
      const key = raw.session_id || raw.id || `${day}|${start}|${end}`;
      if (!day || seen.has(key)) return;
      seen.add(key);
      out.push({
        session_id: raw.session_id || raw.id || '',
        day,
        start,
        end,
        hours: Number(raw.hours || 0),
        status: raw.status || 'present',
        topic: raw.topic || raw.title || c.course || 'คอร์สเรียนสด',
        tutor: raw.tutor || raw.tutor_name || c.tutor || '',
        source: raw.source || raw.duration_source || 'manual',
        billed: Boolean(raw.billed),
        billed_at: raw.billed_at || null,
        cycle_label: raw.cycle_label || ''
      });
    };
    if (Array.isArray(c.history) && c.history.length) {
      c.history.forEach(pushItem);
    } else {
      (S.recentLogs || [])
        .filter((lg) => {
          if (lg.student_id && st.id && lg.student_id !== st.id) return false;
          if (!lg.student_id && lg.student_name !== st.name) return false;
          if (c.course_id && lg.course_id) return lg.course_id === c.course_id;
          return !lg.course_name || lg.course_name === c.course;
        })
        .forEach(pushItem);
    }
    if (Array.isArray(c.saved) && c.saved.length) {
      c.saved.forEach((sv) => pushItem({ ...sv, day: S.day }));
    }
    out.sort((a, b) => `${b.day} ${b.start}`.localeCompare(`${a.day} ${a.start}`));
    return out;
  }

  function buildCycleSummary(sessions) {
    const list = Array.isArray(sessions) ? sessions : [];
    const totalHours = Math.round(list.reduce((s, x) => s + Number(x.hours || 0), 0) * 100) / 100;
    if (!list.length) return { count: 0, totalHours: 0, rangeText: '', periodLabel: '' };
    const newest = list[0]?.day || '';
    const oldest = list[list.length - 1]?.day || newest;
    const rangeText = oldest && newest && oldest !== newest ? `${fmtThaiDate(oldest)} – ${fmtThaiDate(newest)}` : fmtThaiDate(newest);
    const periodLabel = `รอบเรียน ${rangeText} · ${list.length} คาบ (${fmt(totalHours)} ชม.)`;
    return { count: list.length, totalHours, rangeText, periodLabel };
  }

  const S = {
    mode: !window.BIOARE_TUTOR_STUDIO_MODE && new URLSearchParams(location.search).get('tab')==='history'?'history':'manual', // 'manual' | 'meet' | 'history'
    day: todayBkk(),
    search: '',
    filter: 'all', // 'all' | 'today' | 'low' | 'hourly'
    students: [],
    recentLogs: [],
    rate: { present: 10, late: 5, enabled: true },
    loading: false,
    saving: false,
    selectedStudentId: '',
    selectedCourseId: '', // enrollment_id
    selectedSlotId: '',
    startTime: '18:00',
    endTime: '19:30',
    status: 'present',
    topic: '',
    notifyLine: true,
    message: '',
    messageTone: '',
    // Meet state
    meetQueue: [],
    meetIndex: 0,
    meetSyncAll: false,
    meetBulkStudentId: '',
    meetBulkEnrollmentId: '',
    meetSaving: false,
    meetMessage: '',
    // History filter
    histSearch: '',
    histFilter: 'all', // 'all' | 'today' | 'meet'
    // Bulk Group Class Attendance state (v21.0)
    groups: [],
    selectedGroupId: '',
    groupDay: todayBkk(),
    groupWeekday: 1,
    groupStart: '18:00',
    groupEnd: '20:00',
    groupTopic: '',
    groupNotifyLine: true,
    groupNotifyChat: true,
    groupEntries: {},
    groupLoading: false,
    groupSaving: false,
    groupMessage: '',
    groupMessageTone: '',
    // Fallback mode when SQL 19.2 isn't installed yet
    legacyMode: false,
    showCutHistory: false,
    isManager: !window.BIOARE_TUTOR_STUDIO_MODE
  };

  let loadEpoch = 0, loadedDay = '';

  function findStudent(sid) {
    return S.students.find((x) => x.id === sid) || null;
  }
  function findCourse(sid, eid) {
    return findStudent(sid)?.courses?.find((c) => c.id === eid) || null;
  }
  function currentStudent() {
    return findStudent(S.selectedStudentId);
  }
  function currentCourse() {
    return findCourse(S.selectedStudentId, S.selectedCourseId);
  }

  function filteredStudents() {
    const terms = S.search.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return S.students.filter((st) => {
      if (S.filter === 'today' && !st.has_slot_today) return false;
      if (S.filter === 'low' && !st.courses.some((c) => !c.unlimited && !c.hourly && Number(c.remaining || 0) <= 4)) return false;
      if (S.filter === 'hourly' && !st.courses.some((c) => c.hourly)) return false;
      if (!terms.length) return true;
      const hay = [
        st.name,
        st.nickname,
        st.code,
        st.phone, String(st.phone||'').replace(/\D/g,''), st.email,
        st.grade,
        st.school,
        ...st.courses.map((c) => `${c.course} ${c.tutor}`)
      ]
        .join(' ')
        .toLowerCase();
      return terms.every(term => hay.includes(term) || (/^[+()0-9-]+$/.test(term) && term.match(/\d/) && hay.includes(term.replace(/\D/g,''))));
    });
  }

  async function loadData(keepSelection = true) {
    const rev = ++loadEpoch;
    S.loading = true;
    render();
    try {
      let { data, error } = await db.rpc('bioare_line_roster35', { p_day: S.day });
      if(error?.code==='PGRST202'||error?.code==='42883'){
        ({data,error}=await db.rpc('bioare_time_students19',{p_day:S.day}));
        line35.error='ยังไม่ได้ติดตั้ง SQL แจ้งเตือน LINE 30.35';
      }
      if (rev !== loadEpoch) return;
      if (error && error.code !== 'PGRST202' && error.code !== '42883') throw error;
      if (error || !data || !Array.isArray(data.students)) {
        // Graceful fallback to old bioare_time_roster if BIOARE_19.sql v19.2 hasn't been run yet
        if(!S.isManager)throw new Error('ยังไม่ได้ติดตั้งระบบลงเวลาสำหรับครู');
        const old = await db.rpc('bioare_time_roster', { p_day: S.day, p_search: '' });
        if (rev !== loadEpoch) return;
        if (old.error || !Array.isArray(old.data)) throw error || old.error || new Error('โหลดรายชื่อไม่สำเร็จ');
        S.legacyMode = true;
        const grouped = new Map();
        for (const r of old.data) {
          const key = `${r.code || ''}|${r.name}`;
          if (!grouped.has(key)) {
            grouped.set(key, {
              id: key,
              name: r.name,
              nickname: '',
              code: r.code || '',
              phone: '',
              email: '',
              grade: '',
              school: '',
              line_linked: false,
              notify_enabled: false,
              has_slot_today: (r.slots || []).length > 0,
              courses: []
            });
          }
          const st = grouped.get(key);
          if ((r.slots || []).length > 0) st.has_slot_today = true;
          st.courses.push({
            id: r.id,
            course_id: null,
            course: r.course,
            tutor: '',
            unlimited: !!r.unlimited,
            hourly: false,
            remaining: Number(r.remaining || 0),
            hours_total: 0,
            hours_used: 0,
            slots: r.slots || [],
            saved: r.saved || []
          });
        }
        S.students = [...grouped.values()];
        S.recentLogs = [];
      } else {
        S.legacyMode = false;
        S.students = data.students || [];
        S.recentLogs = data.recent_logs || [];
        if (typeof data.manager === 'boolean') S.isManager = data.manager;
        if (data.rate) S.rate = data.rate;
      }

      if (keepSelection && S.selectedStudentId) {
        const st = currentStudent();
        if (!st) {
          S.selectedStudentId = S.selectedCourseId = '';
        } else if (!currentCourse()) {
          S.selectedCourseId = st.courses.length === 1 ? st.courses[0].id : '';
          syncCourseDefaults();
        } else if(loadedDay !== S.day || (S.selectedSlotId && !currentCourse().slots?.some(x=>x.id===S.selectedSlotId))){
          syncCourseDefaults();
        }
      }
      loadedDay=S.day;
      line35.rows=null; if(S.mode==='history')void refreshLine35();
      S.loading = false;
      render();
      if (S.selectedStudentId && S.selectedCourseId) enrichSelectedCourse();
    } catch (err) {
      if (rev !== loadEpoch) return;
      S.loading = false;
      S.message = err?.message || 'เปิดรายชื่อนักเรียนไม่ได้ กรุณาตรวจสิทธิ์ Manager และการติดตั้ง SQL';
      S.messageTone = 'err';
      render();
    }
  }

  function syncCourseDefaults() {
    const c = currentCourse();
    if (!c) return;
    if (c.slots?.length) {
      const first = c.slots[0];
      S.selectedSlotId = first.id || '';
      S.startTime = first.start || '18:00';
      S.endTime = first.end || '19:30';
      S.topic = first.title || '';
    } else {
      S.selectedSlotId = '';
      S.startTime = '18:00';
      S.endTime = '19:30';
      S.topic = '';
    }
    S.status = 'present';
    const st = currentStudent();
    S.notifyLine = st?.line35==='ready'||st?.line35==='not_linked'||(!st?.line35&&!!st?.line_linked&&st.notify_enabled!==false);
  }

  async function enrichSelectedCourse() {
    const st = currentStudent();
    const c = currentCourse();
    if (!st || !c) return;
    const pairHost = document.getElementById('ctPair');
    const histHost = document.getElementById('ctBillingAnchor');
    const row = {
      id: c.id,
      name: st.name,
      code: st.code,
      course: c.course,
      unlimited: c.unlimited,
      hourly: c.hourly,
      remaining: c.remaining,
      slots: c.slots || [],
      saved: c.saved || [],
      rate: S.rate
    };
    const isStillCurrent = () => currentCourse()===c && pairHost?.isConnected && loadedDay===S.day;
    try {
      if (pairHost && window.ClubManager?.enrich) {
        await window.ClubManager.enrich(row, S.day);
        if (!isStillCurrent()) return;
        if (row.remote) {
          c.remote = true;
          c.hourly = row.hourly;
          c.unlimited = row.unlimited;
          c.remaining = row.remaining;
          c.slots = row.slots || [];
          c.saved = row.saved || [];
        }
      }
      if (histHost && window.Studio16?.billing) {
        await window.Studio16.billing(row, histHost, () => loadData(true), isStillCurrent);
      }
    } catch {}
  }

  function calcManualValidation() {
    const st = currentStudent();
    const c = currentCourse();
    if (!st || !c) return { ok: false, text: 'เลือกนักเรียนและคอร์สก่อนบันทึก' };
    if (S.loading || S.day !== loadedDay) return {ok:false,text:'กรุณาโหลดตารางของวันที่เลือกก่อนบันทึก'};
    if (!S.day) return { ok: false, text: 'กรุณาเลือกวันที่เรียน' };
    if (S.day > todayBkk()) return { ok: false, text: 'ไม่สามารถลงเวลาเรียนล่วงหน้าได้ เลือกวันนี้หรือย้อนหลัง' };
    if (!S.startTime || !S.endTime) return { ok: false, text: 'กรุณาระบุเวลาเข้า–ออก' };
    const startMs = Date.parse(`${S.day}T${S.startTime}:00+07:00`);
    const endMs = Date.parse(`${S.day}T${S.endTime}:00+07:00`);
    const mins = (endMs - startMs) / 60000;
    if (!(mins > 0)) return { ok: false, text: 'เวลาออกต้องอยู่หลังเวลาเข้า' };
    if (endMs > Date.now() + 45 * 60 * 1000) return { ok: false, text: 'เวลาออกเกินเวลาปัจจุบัน (กรุณาตรวจสอบเวลา)' };
    const attended = ['present', 'late'].includes(S.status);
    const hours = attended ? Math.round((mins / 60) * 100) / 100 : 0;
    if (attended && !c.unlimited && !c.hourly && hours > Number(c.remaining || 0)) {
      return { ok: false, text: `ชั่วโมงคงเหลือไม่พอ (เหลือ ${fmt(c.remaining)} ชม. แต่จะหัก ${fmt(hours)} ชม.)` };
    }
    const coins = attended && S.rate?.enabled !== false ? Number(S.status === 'late' ? S.rate.late : S.rate.present) || 0 : 0;
    const afterRem = Math.max(0, Math.round((Number(c.remaining || 0) - hours) * 100) / 100);
    const detail = attended
      ? c.hourly
        ? `บันทึกเพิ่ม ${fmt(hours)} ชม. (รายชั่วโมง)${coins ? ` · +${coins} Mito Coin` : ''}`
        : c.unlimited
        ? `ใช้ ${fmt(hours)} ชม. (ไม่จำกัดชั่วโมง)${coins ? ` · +${coins} Mito Coin` : ''}`
        : `หัก ${fmt(hours)} ชม. → คงเหลือ ${fmt(afterRem)} ชม.${coins ? ` · +${coins} Mito Coin` : ''}`
      : `${STATUS_TH[S.status] || S.status} · ไม่หักชั่วโมง · ไม่เพิ่มเหรียญ`;
    return { ok: true, hours, mins: Math.round(mins), coins, afterRem, text: detail };
  }

  const line35={day:'',busy:false,seq:0,rows:null,error:'',note:'',loading:false};
  const state35={ready:'เชื่อม LINE แล้ว',sent:'LINE รับแล้ว',busy:'เพิ่งส่งคำขอ · ตรวจอีกครั้งใน 1 นาที',pending:'ยังไม่มีประวัติส่ง',retry:'ยังไม่ยืนยันการส่ง',quiet:'ปิดส่งไว้ตอนลงเวลา',not_linked:'ยังไม่เชื่อม LINE',ambiguous:'ตรวจบัญชี LINE ที่ซ้ำ',muted:'นักเรียนปิดรับ LINE',missing:'ไม่พบรายการแจ้งเตือนเดิม',duplicate:'มีรายการแจ้งซ้ำ · ตรวจสอบก่อน'};
  async function refreshLine35(keepNote=false){
    const seq=++line35.seq;
    line35.loading=true;line35.error='';line35.rows=null;
    if(!keepNote)line35.note='';
    render();
    try{
      const {data,error}=await db.rpc('bioare_line_history35',{p_day:line35.day||null});
      if(seq!==line35.seq)return;
      if(error||!Array.isArray(data))throw error||new Error('history');
      line35.rows=data;
    }catch(e){
      if(seq!==line35.seq)return;
      line35.error=e?.code==='42501'?'ไม่มีสิทธิ์เปิดประวัติ':'ตรวจสถานะ LINE ไม่ได้ · ตรวจ SQL 30.35 และการเชื่อมต่อ';
    }finally{
      if(seq===line35.seq){line35.loading=false;if(S.mode==='history')render()}
    }
  }
  function linePanel35(r){
    if(!r.line_state)return '';
    const quiet=r.line_state==='quiet';
    const missing=r.line_state==='missing'&&S.isManager&&r.session_id;
    const allow=missing||(r.notification_id&&(['pending','retry'].includes(r.line_state)||(S.isManager&&quiet)));
    return '<div class="ct35result"><span class="ct35tag '+(r.line_state==='sent'?'ok':allow?'wait':'')+'">'+esc(state35[r.line_state]||'ตรวจสอบสถานะ')+'</span>'+
      (allow?'<button type="button" class="ct35send" data-send35="'+esc(r.notification_id||r.session_id+':'+r.student_id)+'" '+(line35.busy?'disabled':'')+'>'+(missing?'ตรวจคาบและส่ง LINE':quiet?'ยืนยันส่งย้อนหลัง':'ส่ง LINE ย้อนหลัง')+'</button>':'')+'</div>';
  }
  let activeBatch36=null;
  function bulkButton36(){
    if(!S.isManager||window.BIOARE_TUTOR_STUDIO_MODE)return '';
    const label=line35.day?fmtThaiDate(line35.day):'ทุกวัน · รวมคาบเก่ากว่า 80 รายการ';
    return '<div class="ct36launch"><div><b>ส่งเฉพาะคาบที่ค้าง</b><small>'+esc(label)+' · ไม่ใช้ตัวกรองรายชื่อ</small></div>'+
      '<button type="button" id="ct36open" '+(line35.busy||line35.loading?'disabled':'')+'>ส่ง LINE ย้อนหลังทั้งหมด</button></div>';
  }
  async function openBatch36(){
    if(!S.isManager||window.BIOARE_TUTOR_STUDIO_MODE||activeBatch36||line35.busy)return;
    const day=line35.day||null;
    const dialog=document.createElement('dialog');
    const task=activeBatch36={dialog,stop:false,running:false};
    dialog.className='ct36modal';
    dialog.setAttribute('aria-labelledby','ct36title');
    document.body.appendChild(dialog);
    const title=day?fmtThaiDate(day):'ทุกวันในประวัติ';
    dialog.innerHTML='<small>BioAre · '+esc(title)+'</small><h2 id="ct36title">ส่ง LINE ย้อนหลังทั้งหมด</h2>'+
      '<div id="ct36status" role="status">กำลังตรวจคาบและสถานะผู้รับ…</div>'+
      '<div id="ct36items"></div><div class="ct36buttons"><button type="button" id="ct36cancel">ปิด</button>'+
      '<button type="button" hidden id="ct36confirm"></button></div>';
    const find=id=>dialog.querySelector('#ct36'+id);
    const status=find('status'),items=find('items'),cancel=find('cancel'),confirm=find('confirm');
    cancel.onclick=()=>{
      if(!task.running){dialog.close();return}
      task.stop=true;cancel.disabled=true;cancel.textContent='รอรายการปัจจุบัน…';
    };
    dialog.oncancel=e=>{if(task.running){e.preventDefault();cancel.click()}};
    dialog.onclose=()=>{task.stop=true;if(activeBatch36===task)activeBatch36=null;dialog.remove()};
    dialog.showModal();
    let rows;
    try{
      const {data,error}=await db.rpc('bioare_bulk_preview36',{p_day:day});
      if(!dialog.open||task.stop)return;
      if(error||!Array.isArray(data))throw error;
      rows=data;
    }catch{
      status.textContent='ตรวจรายการไม่ได้ กรุณาตรวจสิทธิ์ Manager และ SQL 30.36';return;
    }
    const total=rows.length,people=new Set(rows.map(r=>r.student_id)).size;
    const label=r=>[r.student_name,r.course_name,fmtThaiDate(r.session_date),r.start_label+' น.'].join(' · ');
    const detail='ข้ามคาบที่ LINE รับแล้ว ปิดส่งไว้ ยังไม่เชื่อมบัญชี หรือยืนยันผลเดิมไม่ได้ ตรวจคาบที่ข้ามได้ในประวัติ';
    if(!total){status.textContent='ไม่มีคาบที่พร้อมส่งย้อนหลังในช่วงนี้';items.textContent=detail;return}
    status.textContent=people+' คน · '+total+' ข้อความ';
    items.innerHTML='<p>ส่ง 1 ข้อความต่อคนต่อคาบ รวมทุกชื่อในช่วงที่เลือก หากค้างหลายคาบจะได้รับหลายข้อความ ไม่มีการหักชั่วโมงเพิ่ม</p>'+
      '<ol>'+rows.map(r=>'<li>'+esc(label(r))+'</li>').join('')+'</ol><p>'+detail+'</p>';
    confirm.hidden=false;confirm.textContent='ยืนยันส่ง '+total+' ข้อความ';
    cancel.textContent='ยกเลิก';
    confirm.onclick=async()=>{
      if(task.running||task.stop||!dialog.open||activeBatch36!==task||!S.isManager)return;
      task.running=true;confirm.disabled=true;confirm.hidden=true;cancel.textContent='หยุดส่ง';
      let sent=0,skipped=0,done=0;
      const issues=[];
      const warn=e=>{e.preventDefault();e.returnValue=true};
      window.addEventListener('beforeunload',warn);
      items.innerHTML='<progress max="'+total+'" value="0"></progress><p>กรุณาเปิดหน้านี้ไว้จนกว่าจะส่งครบ</p>';
      try{
        for(const r of rows){
          if(task.stop||!dialog.open||!S.isManager||activeBatch36!==task)break;
          status.textContent='กำลังตรวจและส่ง '+(done+1)+' / '+total+' · '+r.student_name;
          let outcome;
          try{
            const {data,error}=await db.functions.invoke('bioare-notify',{body:{
              action:'push-attendance-bulk',studentId:r.student_id,notificationId:r.notification_id,
              sessionId:r.session_id,lessonDate:r.session_date
            }});
            if(error||!data?.status)throw error;
            outcome=data;
          }catch{outcome={status:'uncertain',message:'ตรวจผลไม่ได้ โปรดเช็กประวัติและ Edge Function 30.36'}}
          if(activeBatch36!==task||!dialog.open)return;
          done++;items.querySelector('progress').value=done;
          if(outcome.status==='sent'&&outcome.delivered===true)sent++;
          else if(['already','skipped','busy','muted','not_linked','ambiguous'].includes(outcome.status))skipped++;
          else{
            issues.push(label(r)+' — '+(outcome.message||'ตรวจสอบการส่งอีกครั้ง'));
            if(outcome.status!=='rejected'||outcome.httpStatus!==400)break;
          }
        }
      }finally{
        window.removeEventListener('beforeunload',warn);
        task.running=false;
        if(activeBatch36===task&&dialog.open){
          const summary='LINE รับแล้ว '+sent+' · ข้าม '+skipped+' · ต้องตรวจ '+issues.length+' · ยังไม่ได้ดำเนินการ '+(total-done);
          status.textContent=summary;
          items.innerHTML=(issues.length?'<ol>'+issues.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol>':'')+
             '<p>ตรวจประวัติได้อีกครั้ง ระบบจะข้ามคาบที่ LINE รับแล้ว</p>';
          cancel.disabled=false;cancel.textContent='ปิด';
          line35.note=summary;
          if(S.mode==='history')void refreshLine35(true);
        }
      }
    };
  }
  function lineBar35(){
    return '<div class="ct35bar"><div><b>ประวัติการส่ง LINE</b><small>'+(line35.day?'คาบวันที่ '+esc(fmtThaiDate(line35.day)):'80 รายการล่าสุด · เลือกวันเพื่อดูคาบก่อนหน้า')+'</small></div>'+
      '<div class="ct35date"><input aria-label="วันที่ต้องการตรวจการส่ง LINE" id="ct35day" type="date" max="'+todayBkk()+'" value="'+esc(line35.day)+'"><button type="button" id="ct35refresh">ตรวจสถานะ</button>'+
      (line35.day?'<button type="button" id="ct35latest">ล่าสุด</button>':'')+'</div>'+
      bulkButton36()+'<div role="status" class="ct35note">'+esc(line35.loading?'กำลังตรวจสถานะ…':line35.error||line35.note)+'</div></div>';
  }
  function bindLine35(){
    root.querySelector('#ct36open')?.addEventListener('click',openBatch36);
    root.querySelector('#ct35day')?.addEventListener('change',e=>{line35.day=e.target.value;S.histFilter='all';refreshLine35()});
    root.querySelector('#ct35refresh')?.addEventListener('click',()=>refreshLine35());
    root.querySelector('#ct35latest')?.addEventListener('click',()=>{line35.day='';S.histFilter='all';refreshLine35()});
    root.querySelectorAll('[data-send35]').forEach(button=>button.onclick=async()=>{
      const r=line35.rows?.find(x=>(x.notification_id||x.session_id+':'+x.student_id)===button.dataset.send35);
      if(!r||line35.busy)return;
      const quiet=r.line_state==='quiet';
      const missing=r.line_state==='missing';
      if((quiet||missing)&&!S.isManager)return;
      const summary=[r.student_name,r.course_name,fmtThaiDate(r.session_date)+' '+r.start_time+'–'+r.end_time+' น.'].join(' · ');
      if(!window.confirm((missing?'ไม่มีรหัสแจ้งเตือนเดิม จึงตรวจการส่งในอดีตไม่ได้ ยืนยันสร้างรายการในกล่องข่าวนักเรียนและส่ง LINE สำหรับคาบนี้หรือไม่?':quiet?'คาบนี้เคยปิดการส่ง LINE ไว้ ต้องการส่งย้อนหลังเป็นกรณีพิเศษหรือไม่?':'ยืนยันส่งสรุปคาบนี้ทาง LINE หรือไม่?')+'\n'+summary+'\nส่งข้อความเท่านั้น ไม่หักชั่วโมงเพิ่ม'))return;
      const epoch=line35.seq;
      line35.busy=true;line35.note='กำลังส่งสรุปคาบเรียน…';render();
      let result;
      try{
        let id=r.notification_id;
        if(missing){
          const {data,error}=await db.rpc('bioare_prepare_line35',{p_session:r.session_id,p_student:r.student_id,p_confirm:true});
          if(error||!data)throw Error(error?.message||'สร้างรายการแจ้งเตือนไม่สำเร็จ');
          id=data;
        }
        result=await pushAttendanceToLine({studentId:r.student_id,notificationId:id,confirmQuiet:quiet||missing});
      }catch(e){result={note:e.message||'ไม่สามารถส่ง LINE ได้'}}

      line35.busy=false;
      if(epoch!==line35.seq)return;
      line35.note=summary+' · '+result.note;
      await refreshLine35(true);
    });
  }

  async function pushAttendanceToLine(payload) {
    if(!payload.notificationId)return {delivered:false,note:'ไม่พบรหัสแจ้งเตือนคาบนี้ กรุณาตรวจฐานข้อมูล'};
    try{
      const {data,error}=await db.functions.invoke('bioare-notify',{body:{action:'push-attendance',...payload}});
      if(error){
        let details;
        try{details=await error.context.clone().json()}catch{}
        const status=error.context?.status;
        return {delivered:false,note:status===403?'ไม่มีสิทธิ์ส่ง LINE สำหรับคาบนี้':status===401?'กรุณาเข้าสู่ระบบอีกครั้ง':details?.message||'ตรวจสอบการส่งไม่ได้ กรุณาตรวจประวัติและ Edge Function bioare-notify'};
      }
      return {delivered:data?.delivered===true,note:data?.message||(data?.delivered?'LINE รับรายการแล้ว':'ยังไม่ยืนยันการส่ง LINE · ดูประวัติลงเวลา')};
    }catch{return {delivered:false,note:'ยังยืนยันการส่งไม่ได้ กรุณาตรวจประวัติก่อนส่งซ้ำ'}}
  }

  async function saveManualAttendance(e) {
    e.preventDefault();
    if (S.saving) return;
    const v = calcManualValidation();
    if (!v.ok) {
      S.message = v.text;
      S.messageTone = 'err';
      render();
      return;
    }
    const st = currentStudent();
    const c = currentCourse();
    const confirmLines = [
      `นักเรียน: ${st.name}${st.nickname ? ' (' + st.nickname + ')' : ''}`,
      `คอร์ส: ${c.course}`,
      `วันที่: ${fmtThaiDate(S.day)} · ${S.startTime}–${S.endTime} น. (${STATUS_TH[S.status]})`,
      v.text,
      S.notifyLine && st.line_linked ? '📲 ส่งการ์ดสรุปเข้า LINE นักเรียนทันที' : ''
    ].filter(Boolean);
    if (!confirm(confirmLines.join('\n') + '\n\nยืนยันการบันทึกเวลาเรียน?')) return;

    S.saving = true;
    S.message = 'กำลังบันทึกเวลาเรียน…';
    S.messageTone = '';
    render();
    try {
      let resData;
      if (c.remote && window.ClubManager?.api) {
        await window.ClubManager.api({
          action: 'save',
          id: c.id,
          day: S.day,
          start: S.startTime,
          end: S.endTime,
          status: S.status === 'leave' ? 'excused' : S.status,
          slot: S.selectedSlotId || null,
          topic: S.topic.trim(),
          correct: false
        });
        resData = { hours: v.hours, coins: v.coins };
      } else if (!S.legacyMode) {
        const { data, error } = await db.rpc(S.notifyLine?'bioare_log_time19':'bioare_quiet_time218', {
          p_enrollment: c.id,
          p_day: S.day,
          p_start: S.startTime,
          p_end: S.endTime,
          p_status: S.status,
          p_slot: S.selectedSlotId || null,
          p_topic: S.topic.trim(),
          p_source: 'manual'
        });
        if(error?.code==='PGRST202' && /bioare_quiet/.test(error.message||''))throw Error('กรุณาติดตั้ง BIOARE_21_8_1.sql เพื่อบันทึกแบบไม่แจ้ง LINE');
        if (error) throw error;
        resData = data;
      } else {
        const { data, error } = await db.rpc('bioare_log_time', {
          p_enrollment: c.id,
          p_day: S.day,
          p_start: S.startTime,
          p_end: S.endTime,
          p_status: S.status,
          p_slot: S.selectedSlotId || null,
          p_topic: S.topic.trim()
        });
        if(error?.code==='PGRST202' && /bioare_quiet/.test(error.message||''))throw Error('กรุณาติดตั้ง BIOARE_21_8_1.sql เพื่อบันทึกแบบไม่แจ้ง LINE');
        if (error) throw error;
        resData = data;
      }

      let lineNote = !S.notifyLine?' · ปิดส่ง LINE สำหรับคาบนี้':c.remote?' · คาบนี้ใช้ระบบ Notify แยก':S.legacyMode?' · ระบบลงเวลารุ่นเก่า ไม่พบรายการ LINE':'';
      if (S.notifyLine && resData?.student_id && !c.remote) {
        const pushed = await pushAttendanceToLine({
          studentId: resData.student_id,
          notificationId: resData.notification_id,
          studentName: resData.student_name || st.name,
          courseName: resData.course_name || c.course,
          topic: resData.topic || S.topic.trim(),
          lessonDate: S.day,
          startTime: S.startTime,
          endTime: S.endTime,
          status: S.status,
          hours: resData.hours ?? v.hours,
          remaining: resData.remaining,
          unlimited: resData.unlimited,
          hourly: resData.hourly,
          coins: resData.coins ?? v.coins
        });
        if (pushed.note) lineNote = ' · ' + pushed.note;
      }
      if (!c.remote) {
        // Dispatch any low-hour / course-complete / hourly-due LINE alerts immediately without waiting for Cron
        if(S.isManager) db.functions?.invoke('bioare-notify', { body: { action: 'dispatch-now' } }).catch(() => {});
      }

      S.saving = false;
      S.topic = '';
      S.message = `✓ บันทึกสำเร็จ · ${st.name} · ${c.course} (${fmt(resData?.hours ?? v.hours)} ชม.${resData?.coins ? ` · +${resData.coins} เหรียญ` : ''})${lineNote}`;
      S.messageTone = 'ok';
      await loadData(true);
    } catch (err) {
      S.saving = false;
      S.message = err?.message || 'บันทึกไม่สำเร็จ กรุณาตรวจสอบข้อมูลและลองอีกครั้ง';
      S.messageTone = 'err';
      render();
    }
  }

  /* ==================== GOOGLE MEET IMPORT ==================== */
  async function handleMeetFiles(fileList) {
    const M = window.AWT_MEET;
    if (!M) { S.meetMessage = 'ไม่พบโมดูลอ่านไฟล์ Google Meet (awt-meet.js)'; render(); return; }
    const files = [...(fileList || [])].filter((f) => /\.(xlsx|xls|csv|tsv)$/i.test(f?.name || ''));
    if (!files.length) { S.meetMessage = 'กรุณาเลือกไฟล์ .xlsx, .xls หรือ .csv จาก Google Meet'; render(); return; }
    if (!S.students.length) await loadData(true);
    let teacherEmail = '';
    try { teacherEmail = (await db.auth.getUser()).data?.user?.email || ''; } catch {}

    const loaded = [];
    const errs = [];
    for (const f of files) {
      try {
        const parsed=await M.parseMeetFile(f,{students:S.students,teacherEmail});
        if(parsed.fingerprint && [...S.meetQueue,...loaded].some(q=>q.fingerprint===parsed.fingerprint)){
          errs.push(f.name+' · มีไฟล์นี้ในรายการแล้ว');continue;
        }
        loaded.push(parsed);
      } catch (err) {
        errs.push(`${f.name}: ${err?.message || 'อ่านไฟล์ไม่สำเร็จ'}`);
      }
    }
    if (loaded.length) {
      S.meetQueue = [...S.meetQueue, ...loaded];
      S.meetIndex = S.meetQueue.length - loaded.length;
      S.mode = 'meet';
      S.meetMessage = `✓ อ่านไฟล์ Google Meet สำเร็จ ${loaded.length} ไฟล์ — ตรวจจับคู่นักเรียนและคอร์สด้านล่างแล้วกดบันทึกได้เลย`;
    }
    if (errs.length) S.meetMessage = errs[0];
    render();
  }

  function normMeetId(v) {
    return String(v || '').trim().toLowerCase().replace(/\s+/g, ' ');
  }

  function syncMeetParticipantAcrossQueue(sourceDraft, sourceRow) {
    if (!S.meetSyncAll || S.meetQueue.length <= 1) return;

    const srcEmail = normMeetId(sourceRow.meetEmail);
    if(!srcEmail || !sourceRow.studentId || !sourceRow.enrollmentId)return;
    for (const q of S.meetQueue) {
      if (q === sourceDraft || q.saved) continue;
      const nonTutors = (q.people || []).filter((x) => !x.isTutor);
      for (const row of nonTutors) {
        // Match the same email only. Never infer identity from class size.
        if (row.persisted || row.studentId && row.studentId !== sourceRow.studentId) continue;
        if (normMeetId(row.meetEmail)===srcEmail && (!row.enrollmentId || row.enrollmentId===sourceRow.enrollmentId)) {
          row.studentId = sourceRow.studentId;
          row.enrollmentId = sourceRow.enrollmentId;
          row.include = Boolean(sourceRow.enrollmentId);
          row.rememberAlias = Boolean(sourceRow.enrollmentId);
        }
      }
    }
  }

  async function saveMeetDraft(idx, opts = {}) {
    const M = window.AWT_MEET;
    const draft = S.meetQueue[idx];
    if (!draft || !M || S.meetSaving || draft.saved || draft.sampleOnly || S.loading) return false;
    if(draft.duplicateInfo && !confirm('ไฟล์นี้เคยบันทึกแล้ว ตรวจประวัติและวันที่ให้แน่ใจก่อนทำต่อ ต้องการดำเนินการต่อหรือไม่?'))return false;
    const checked = draft.people.filter((p) => p.include && !p.isTutor && !p.persisted);
    if (!checked.length) { if (!opts.silent) { S.meetMessage = 'กรุณาติ๊กเลือกนักเรียนอย่างน้อย 1 คน'; render(); } return false; }
    if(!draft.lessonDate||draft.lessonDate>todayBkk()||new Set(checked.map(p=>p.studentId)).size!==checked.length||
      checked.some(p=>draft.people.some(x=>x.persisted && x.studentId===p.studentId))){
      S.meetMessage='ตรวจวันเรียนและรายชื่อนักเรียนซ้ำในไฟล์ก่อนบันทึก';render();return false;
    }
    if (checked.some((p) => !findCourse(p.studentId,p.enrollmentId))) {
      if (!opts.silent) { S.meetMessage = 'กรุณาเลือกนักเรียนและคอร์สให้ครบทุกคนที่ติ๊กเลือก'; render(); }
      return false;
    }

    S.meetSaving = true;
    S.meetMessage = `กำลังบันทึกเวลาจาก "${draft.filename}"…`;
    render();

    try {
      let okCount = 0;
      let lineSent = 0, lineIssue35='';
      const errors = [];

      for (const p of checked) {
        const st = findStudent(p.studentId);
        const c = findCourse(p.studentId, p.enrollmentId);
        if (!st || !c) {errors.push('ไม่พบทะเบียนหรือคอร์สที่เลือก');continue}
        const clk = M.effectiveRowClock(draft, p);
        try {
          let resData;
          if (!S.legacyMode) {
            const { data, error } = await db.rpc(draft.notifyLine?'bioare_log_time19':'bioare_quiet_time218', {
              p_enrollment: c.id,
              p_day: draft.lessonDate,
              p_start: clk.checkIn,
              p_end: clk.checkOut,
              p_status: p.status || 'present',
              p_slot: null,
              p_topic: draft.topic || `คลาส Google Meet (${draft.lessonDate})`,
              p_source: 'meet'
            });
            if(error?.code==='PGRST202' && /bioare_quiet/.test(error.message||''))throw Error('กรุณาติดตั้ง BIOARE_21_8_1.sql เพื่อบันทึกแบบไม่แจ้ง LINE');
        if (error) throw error;
            resData = data;
          } else {
            const { data, error } = await db.rpc('bioare_log_time', {
              p_enrollment: c.id,
              p_day: draft.lessonDate,
              p_start: clk.checkIn,
              p_end: clk.checkOut,
              p_status: p.status || 'present',
              p_slot: null,
              p_topic: draft.topic || `คลาส Google Meet (${draft.lessonDate})`
            });
            if(error?.code==='PGRST202' && /bioare_quiet/.test(error.message||''))throw Error('กรุณาติดตั้ง BIOARE_21_8_1.sql เพื่อบันทึกแบบไม่แจ้ง LINE');
        if (error) throw error;
            resData = data;
          }
          if(resData?.ok===false || !resData)throw new Error(resData?.message || 'ไม่พบผลยืนยันการบันทึก');
          p.persisted=true;
          p.include=false;
          okCount += 1;
          if (p.rememberAlias) {
            M.saveAlias({ meetName: p.meetName, meetEmail: p.meetEmail, studentId: st.id, enrollmentId: c.id });
          }
          if (draft.notifyLine && resData?.student_id) {
            const pushed = await pushAttendanceToLine({
              studentId: resData.student_id,
              notificationId: resData.notification_id,
              studentName: resData.student_name || st.name,
              courseName: resData.course_name || c.course,
              topic: resData.topic || draft.topic,
              lessonDate: draft.lessonDate,
              startTime: clk.checkIn,
              endTime: clk.checkOut,
              status: p.status || 'present',
              hours: resData.hours ?? clk.hours,
              remaining: resData.remaining,
              unlimited: resData.unlimited,
              hourly: resData.hourly,
              coins: resData.coins ?? 0
            });
            if (pushed.delivered) lineSent += 1;else lineIssue35 ||= pushed.note;
          }
        } catch (rowErr) {
          errors.push(`${st.name}: ${rowErr?.message || 'บันทึกไม่สำเร็จ'}`);
        }
      }

      if (okCount > 0) {
        draft.saved = errors.length === 0;
        if(draft.saved)
        M.recordImportFingerprint(draft.fingerprint, { filename: draft.filename, lessonDate: draft.lessonDate, savedCount: okCount });
        if(S.isManager) db.functions?.invoke('bioare-notify', { body: { action: 'dispatch-now' } }).catch(() => {});
      }
      S.meetSaving = false;
      if (!opts.silent) {
        await loadData(true);
        S.meetMessage =
          errors.length && !okCount
            ? `บันทึกไม่สำเร็จ: ${errors.join(' | ')}`
            : `✓ บันทึกจาก Google Meet สำเร็จ ${okCount} คน${draft.notifyLine ? ` · LINE รับแล้ว ${lineSent} คน${lineIssue35?' · '+lineIssue35:''}` : ''}${errors.length ? ` · ⚠️ ข้าม ${errors.length} รายการ (${errors[0]})` : ''}`;
        render();
      }
      return draft.saved===true;
    } catch (err) {
      S.meetSaving = false;
      S.meetMessage = `บันทึกไม่สำเร็จ: ${err?.message || 'ตรวจสอบข้อมูล'}`;
      render();
      return false;
    }
  }

  async function saveAllMeetDrafts() {
    if (S.meetSaving) return;
    const ready = S.meetQueue
      .map((q, idx) => ({ q, idx }))
      .filter(({ q }) => !q.saved && !q.sampleOnly && (q.people || []).some((p) => p.include && !p.isTutor && p.studentId && p.enrollmentId))
      .map((x) => x.idx);
    if (!ready.length) { S.meetMessage = 'ยังไม่มีไฟล์ที่พร้อมบันทึก'; render(); return; }
    let okFiles = 0;
    for (const idx of ready) {
      S.meetIndex = idx;
      if (await saveMeetDraft(idx, { silent: true })) okFiles += 1;
    }
    await loadData(true);
    S.meetMessage = 'บันทึก Google Meet สำเร็จครบ '+okFiles+' จาก '+ready.length+' ไฟล์'+(okFiles<ready.length?' · ตรวจแถวที่ยังไม่บันทึกก่อนลองใหม่':'');
    render();
  }

  /* ==================== TEST LINE DIALOG ==================== */
  let testDlg;
  async function openLineTestModal(preselectStudentId = '') {
    if (!testDlg) {
      testDlg = document.createElement('dialog');
      testDlg.className = 'ct-dialog';
      document.body.append(testDlg);
    }
    testDlg.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><h3>🧪 ทดสอบส่งแจ้งเตือน LINE</h3><button type="button" class="ct-btn small" id="ctCloseTest">✕</button></div><p style="font-size:13px;color:#625589;margin:8px 0 0">กำลังโหลดรายชื่อบัญชีที่เชื่อม LINE…</p>`;
    testDlg.showModal();
    testDlg.querySelector('#ctCloseTest').onclick = () => testDlg.close();

    let recipients = [];
    try {
      const { data } = await db.rpc('bioare_line_recipients19');
      if (Array.isArray(data)) recipients = data;
    } catch {}

    const pre = preselectStudentId ? recipients.find((r) => r.student_id === preselectStudentId) : null;
    testDlg.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:6px">
        <h3>🧪 ทดสอบส่งแจ้งเตือน LINE</h3>
        <button type="button" class="ct-btn small" id="ctCloseTest">✕</button>
      </div>
      <p style="font-size:13px;color:#625589;margin:0 0 12px">ส่งการ์ด LINE Flex Card จริงเข้าแชตเพื่อทดสอบ โดย<b>ไม่หักชั่วโมงจริง</b>และไม่สร้างประวัติเรียนปลอม</p>
      ${
        recipients.length
          ? `<form id="ctTestLineForm">
              <label>เลือกผู้รับที่เชื่อม LINE แล้ว (${recipients.length} บัญชี)
                <select name="userId" required><option value="">เลือกบัญชีผู้รับก่อนทดสอบ</option>
                  ${recipients
                    .map(
                      (r) =>
                        `<option value="${esc(r.user_id)}" data-name="${esc(r.name)}" ${pre && pre.user_id === r.user_id ? 'selected' : ''}>${esc(r.name)}${r.nickname ? ' (' + esc(r.nickname) + ')' : ''} · ${esc(r.code)}${r.notify_enabled === false ? ' [ปิดแจ้งเตือนไว้]' : ''}</option>`
                    )
                    .join('')}
                </select>
              </label>
              <label>รูปแบบการ์ดที่ต้องการทดสอบ
                <select name="cardType">
                  <option value="attendance">⏱ การ์ดสรุปลงเวลาเรียน (หลังจบคาบ)</option>
                  <option value="paid">🧾 การ์ดใบเสร็จรับเงิน / ยืนยันชำระ (มีปุ่มเปิด PDF)</option>
                  <option value="paid_hourly">💚 การ์ดรับชำระรายชั่วโมง</option>
                  <option value="hour16">📲 การ์ดแจ้งยอดรายชั่วโมง (+ QR พร้อมเพย์)</option>
                  <option value="late">💳 การ์ดรอชำระ / นัดชำระ (+ QR พร้อมเพย์)</option>
                  <option value="low">🔥 การ์ดคอร์สใกล้หมด (Progress + ปุ่มต่อคอร์ส)</option>
                  <option value="end">🎓 การ์ดเรียนครบ 100% (วงกลมสถานะ + ต่อคอร์ส)</option>
                  <option value="holiday">📅 การ์ดประกาศวันหยุด BioAre</option>
                  <option value="remind">⏰ การ์ดเตือนก่อนเริ่มเรียน 30 นาที (คลาสปกติ)</option>
                  <option value="group_remind">👥 การ์ดเตือนคลาสกลุ่มก่อนเรียน 30 นาที (บอทกลุ่ม LINE)</option>
                  <option value="inst1">🟣 การ์ดแบ่งชำระงวดที่ 1 เสร็จสิ้น</option>
                  <option value="inst2">🔔 การ์ดแจ้งเตือนชำระผ่อนงวดที่ 2 (+ QR)</option>
                  <option value="instpaid">🎉 การ์ดชำระผ่อนครบทั้ง 2 งวดแล้ว (100%)</option>
                  <option value="course">📚 การ์ดเปิดคอร์สเรียนแล้ว</option>
                  <option value="test">✅ การ์ดทดสอบเชื่อมต่อ LINE</option>
                </select>
              </label>
              <label>ข้อความหมายเหตุ (ไม่บังคับ)
                <input name="note" maxlength="90" placeholder="เช่น ทดสอบจาก BioAre Manager">
              </label>
              <div id="ctTestLineResult" class="ct-msg" role="status"></div>
              <div style="display:flex;gap:8px;margin-top:16px">
                <button type="submit" class="ct-btn line" style="flex:1" id="ctSendTestBtn">📲 ส่งการ์ดทดสอบเข้า LINE</button>
                <button type="button" class="ct-btn" id="ctCancelTest">ปิด</button>
              </div>
            </form>`
          : `<div class="meet-notice">ยังไม่พบบัญชีที่เชื่อม LINE OA ในระบบ (หรือยังไม่ได้รัน SQL 19.2) · ให้ผู้รับเข้าสู่ระบบด้วย LINE ที่ <b>bioare.online/Notify</b> หรือเชื่อม LINE ในหน้าสมาชิกก่อนทดสอบ</div>
             <div style="margin-top:14px;display:flex;gap:8px">
               <button type="button" class="ct-btn line" id="ctTrySelfTest" style="flex:1">ลองส่งเข้าบัญชีที่ล็อกอินอยู่ตอนนี้</button>
               <button type="button" class="ct-btn" id="ctCancelTest">ปิด</button>
             </div>
             <div id="ctTestLineResult" class="ct-msg" role="status"></div>`
      }
    `;
    testDlg.querySelector('#ctCloseTest').onclick = () => testDlg.close();
    testDlg.querySelector('#ctCancelTest').onclick = () => testDlg.close();

    const readInvokeErr = async (error) => {
      const res = error?.context;
      const status = res?.status;
      let payload = null;
      let rawText = '';
      if (res) {
        try { payload = await res.clone().json(); } catch {
          try { rawText = (await res.clone().text()).slice(0, 200); } catch {}
        }
      }
      if (payload?.message) return payload.message;
      const code = payload?.error || '';
      if (code === 'setup' && status === 400) return 'Edge Function bioare-notify บน Supabase ยังเป็นเวอร์ชันเก่า (ยังไม่ได้ Deploy รุ่น 20.2 ที่รองรับปุ่มทดสอบ)';
      if (code === 'not_linked' || status === 404) return 'บัญชีที่เลือกยังไม่ได้เชื่อม LINE OA (ให้เลือกผู้รับคนอื่นที่เชื่อมแล้ว หรือเชื่อมที่ bioare.online/Notify ก่อน)';
      if (code === 'forbidden' || status === 403) return 'บัญชีนี้ไม่มีสิทธิ์ Manager';
      if (code === 'login' || status === 401) return 'เซสชันหมดอายุ กรุณารีเฟรชหน้าแล้วเข้าสู่ระบบ Manager ใหม่';
      if (status === 500 || status === 502 || status === 503) {
        return `เซิร์ฟเวอร์ bioare-notify มีปัญหา (HTTP ${status}${code ? ' · ' + code : ''}${payload?.detail ? ' · ' + payload.detail : rawText ? ' · ' + rawText : ''}) — ตรวจว่าอัปครบทั้ง 5 ไฟล์ (index.ts, events.js, qr20.js, flex.js, identity.js) และตั้ง LINE_CHANNEL_ACCESS_TOKEN แล้ว`;
      }
      return `${error?.message || 'ติดต่อ bioare-notify ไม่สำเร็จ'}${status ? ' (HTTP ' + status + (code ? ' · ' + code : '') + ')' : ''}`;
    };

    const doSend = async (body, btn) => {
      const out = testDlg.querySelector('#ctTestLineResult');
      btn.disabled = true;
      out.className = 'ct-msg';
      out.textContent = 'กำลังส่งการ์ดทดสอบไปยัง LINE…';
      try {
        const { data, error } = await db.functions.invoke('bioare-notify', { body: { action: 'test-push', ...body } });
        if (error) throw new Error(await readInvokeErr(error));
        if (!data?.ok) throw new Error(data?.message || data?.error || 'ส่งไม่สำเร็จ');
        out.className = 'ct-msg ok';
        out.textContent = `✓ ส่งการ์ดทดสอบถึง "${data.recipientName}" เข้า LINE เรียบร้อยแล้ว! (ไม่หักชั่วโมงจริง)`;
      } catch (err) {
        out.className = 'ct-msg err';
        out.textContent = `ส่งไม่สำเร็จ: ${err?.message || 'ตรวจการ Deploy ฟังก์ชัน bioare-notify และ LINE_CHANNEL_ACCESS_TOKEN'}`;
      } finally {
        btn.disabled = false;
      }
    };

    const form = testDlg.querySelector('#ctTestLineForm');
    if (form) {
      form.onsubmit = (ev) => {
        ev.preventDefault();
        const fd = new FormData(form);
        const sel = form.querySelector('select[name=userId]');
        const optName = sel?.selectedOptions?.[0]?.dataset?.name || '';
        if(!fd.get('userId') || !confirm('ส่งข้อความทดสอบจริงเข้า LINE ของ '+sel.selectedOptions[0].textContent+' หรือไม่?'))return;
        doSend(
          { userId: fd.get('userId'), studentName: optName, cardType: fd.get('cardType'), note: fd.get('note') },
          testDlg.querySelector('#ctSendTestBtn')
        );
      };
    }
    const selfBtn = testDlg.querySelector('#ctTrySelfTest');
    if (selfBtn) {
      selfBtn.onclick = () => doSend({ cardType: 'test' }, selfBtn);
    }
  }

  /* ==================== RENDERERS ==================== */
  function renderManualTab() {
    const list = filteredStudents();
    const st = currentStudent();
    const c = currentCourse();
    const today = todayBkk();
    const yesterday = offsetDayBkk(-1);
    const todayCount = S.students.filter((x) => x.has_slot_today).length;
    const lowCount = S.students.filter((x) => x.courses.some((k) => !k.unlimited && !k.hourly && Number(k.remaining || 0) <= 4)).length;
    const hrCount = S.students.filter((x) => x.courses.some((k) => k.hourly)).length;

    const studentCardsHtml = S.loading
      ? `<div style="padding:28px;text-align:center;color:#736599">กำลังโหลดรายชื่อนักเรียน…</div>`
      : list.length
      ? list
          .map((item) => {
            const active = item.id === S.selectedStudentId;
            const totalSavedToday = item.courses.reduce((sum, k) => sum + (k.saved?.length || 0), 0);
            const firstChar = Array.from(item.nickname || item.name || 'น')[0];
            const firstCourse = item.courses?.[0];
            const remQuick = firstCourse
              ? firstCourse.hourly
                ? `<span class="ct-pill info">⏱ รายชม.</span>`
                : firstCourse.unlimited
                ? `<span class="ct-pill ok">∞ ไม่จำกัด</span>`
                : `<span class="ct-pill ${Number(firstCourse.remaining || 0) <= 4 ? 'warn' : ''}">เหลือ ${fmt(firstCourse.remaining)} ชม.</span>`
              : '';
            return `
            <div class="ct-student-row30 ${active ? 'active' : ''}">
              <button type="button" class="ct-student-card ${active ? 'active' : ''}" data-pick-student="${esc(item.id)}">
                <div class="ct-avatar">${esc(firstChar)}</div>
                <div class="ct-st-meta">
                  <strong>${esc(item.name)}${item.nickname ? ` <span style="font-weight:600;color:#6c4ac7">(${esc(item.nickname)})</span>` : ''}</strong>
                  <small>${esc([item.code || 'ไม่มีรหัส', item.grade, item.phone].filter(Boolean).join(' · '))}</small>
                  <div class="ct-badges">
                    <span class="ct-pill">${item.courses.length} คอร์ส</span>
                    ${remQuick}
                    ${item.has_slot_today ? `<span class="ct-pill info">📅 มีคาบวันนี้</span>` : ''}
                    ${totalSavedToday ? `<span class="ct-pill ok">✓ ลงเวลาแล้ว ${totalSavedToday}</span>` : ''}
                    ${item.line_linked ? `<span class="ct-pill ok">LINE ✓</span>` : ''}
                  </div>
                </div>
              </button>
              <button type="button" class="ct-qlog-chip30" data-quick-log-student="${esc(item.id)}" title="ลงเวลาด่วนสำหรับ ${esc(item.name)}">⚡ ลงเวลา</button>
            </div>`;
          })
          .join('')
      : `<div style="padding:28px;text-align:center;color:#75679b">ไม่พบนักเรียนที่ตรงกับคำค้นหา</div>`;

    let rightHtml = '';
    if (!st) {
      rightHtml = `
        <div style="text-align:center;padding:42px 16px">
          <img src="../website/assets/course.webp" alt="" style="width:160px;margin:0 auto 14px" onerror="this.remove()">
          <h2 style="margin-bottom:6px">① แตะเลือกนักเรียนทางซ้ายก่อน</h2>
          <p style="color:#675a8e;font-size:14px;max-width:360px;margin:0 auto">เมื่อเลือกชื่อนักเรียนแล้ว ระบบจะแสดงคอร์สทั้งหมดของนักเรียนคนนั้นให้กดเลือก พร้อมปุ่มเลือกวันเรียน (วันนี้ / ย้อนหลัง) ได้ทันที</p>
        </div>`;
    } else {
      const coursesHtml = st.courses
        .map((item) => {
          const active = item.id === S.selectedCourseId;
          const remBadge = item.hourly
            ? `<span class="ct-pill info">รายชั่วโมง</span>`
            : item.unlimited
            ? `<span class="ct-pill ok">ไม่จำกัดชม.</span>`
            : `<span class="ct-pill ${Number(item.remaining || 0) <= 4 ? 'warn' : 'ok'}">เหลือ ${fmt(item.remaining)} ชม.</span>`;
          return `
            <button type="button" class="ct-course-card ${active ? 'active' : ''}" data-pick-course="${esc(item.id)}">
              <strong>${esc(item.course)}</strong>
              <small>${esc(item.tutor || 'ผู้สอน BioAre')}</small>
              <div class="ct-badges" style="margin-top:8px">
                ${remBadge}
                ${item.slots?.length ? `<span class="ct-pill info">มีตาราง ${item.slots.length} คาบ</span>` : ''}
                ${item.saved?.length ? `<span class="ct-pill ok">ลงแล้ว ${item.saved.length}</span>` : ''}
              </div>
            </button>`;
        })
        .join('');

      const check = calcManualValidation();
      const slotsHtml =
        c && c.slots?.length
          ? `<div style="margin-top:10px">
              <div style="font-size:12.5px;font-weight:700;color:#554488">คาบในตารางวันที่ ${fmtThaiDate(S.day)}:</div>
              <div class="ct-pill-group">
                ${c.slots
                  .map(
                    (sl) =>
                      `<button type="button" class="ct-quick-pill ${S.selectedSlotId === sl.id ? 'active' : ''}" data-pick-slot="${esc(sl.id)}">📅 ${esc(sl.start)}–${esc(sl.end)} ${esc(sl.title || '')}</button>`
                  )
                  .join('')}
                <button type="button" class="ct-quick-pill ${!S.selectedSlotId ? 'active' : ''}" data-pick-slot="">ระบุเวลาเอง</button>
              </div>
            </div>`
          : '';

      const savedTodayHtml =
        c && c.saved?.length
          ? `<div class="ct-history-list">
              <div style="font-size:12.5px;font-weight:800;color:#554488">บันทึกไว้แล้วในวันที่ ${fmtThaiDate(S.day)}:</div>
              ${c.saved
                .map(
                  (sv) =>
                    `<div class="ct-history-item"><span><b>${esc(sv.start || '')}–${esc(sv.end || '')} น.</b> · ${esc(sv.title || c.course)}</span><span>${esc(STATUS_TH[sv.status] || sv.status)} · <b>${fmt(sv.hours)} ชม.</b></span></div>`
                )
                .join('')}
            </div>`
          : '';

      const courseSessions = c ? getCourseSessions(st, c) : [];
      const cycleSum = buildCycleSummary(courseSessions);
      const enrolledIso = c?.enrolled_at ? String(c.enrolled_at).slice(0, 10) : (courseSessions[courseSessions.length - 1]?.day || '');
      const hoursTotal = Number(c?.hours_total || 0);
      const hoursUsed = Number(c?.hours_used || 0);
      const hoursRem = Number(c?.remaining || 0);
      const usedPct = !c?.unlimited && !c?.hourly && hoursTotal > 0 ? Math.min(100, Math.max(0, Math.round((hoursUsed / hoursTotal) * 100))) : 0;
      const isLow = c && !c.unlimited && !c.hourly && hoursRem <= 4;
      const courseStatusPill = !c
        ? ''
        : c.hourly
        ? `<span class="ct-pill info">⏱ เรียนรายชั่วโมง</span>`
        : c.unlimited
        ? `<span class="ct-pill ok">∞ ไม่จำกัดชั่วโมง</span>`
        : isLow
        ? `<span class="ct-pill warn">⏳ ใกล้หมดชั่วโมง (${fmt(hoursRem)} ชม.)</span>`
        : `<span class="ct-pill ok">● กำลังเรียนปกติ</span>`;
      const pkgText = c ? (PKG_LABEL_TH[c.package_code] || (c.hourly ? 'เรียนรายชั่วโมง' : hoursTotal ? `แพ็กเกจ ${fmt(hoursTotal)} ชม.` : 'คอร์สเรียนสด')) : '';

      const courseOverviewHtml = c
        ? `<section class="ct-course-overview30" aria-label="ภาพรวมคอร์สและสถานะการเรียน">
            <div class="ct-ov-head30">
              <div>
                <div class="ct-ov-kicker30">ภาพรวมคอร์สครบวงจร</div>
                <strong>${esc(c.course)}</strong>
              </div>
              <div class="ct-badges" style="margin-top:0">
                ${courseStatusPill}
                <span class="ct-pill">${esc(pkgText)}</span>
              </div>
            </div>
            <div class="ct-ov-grid30">
              <div class="ct-ov-kpi30">
                <small>วันลงทะเบียน / เริ่มเรียน</small>
                <strong>${enrolledIso ? fmtThaiDate(enrolledIso) : '—'}</strong>
                <span>${c.status === 'active' || !c.status ? 'สถานะ: เปิดเรียนอยู่' : esc(c.status)}</span>
              </div>
              <div class="ct-ov-kpi30 ${isLow ? 'is-warn' : 'is-accent'}">
                <small>${c.hourly ? 'ชั่วโมงสะสม' : 'ชั่วโมงคงเหลือ'}</small>
                <strong>${c.hourly ? `${fmt(hoursUsed)} ชม.` : c.unlimited ? 'ไม่จำกัด' : `${fmt(hoursRem)} ชม.`}</strong>
                <span>${c.hourly ? 'คิดตามชั่วโมงเรียนจริง' : c.unlimited ? `เรียนแล้ว ${fmt(hoursUsed)} ชม.` : `ใช้ไป ${fmt(hoursUsed)} / ${fmt(hoursTotal)} ชม.`}</span>
              </div>
              <div class="ct-ov-kpi30">
                <small>บันทึกการเรียนในคอร์ส</small>
                <strong>${cycleSum.count} คาบ (${fmt(cycleSum.totalHours)} ชม.)</strong>
                <span>${courseSessions[0]?.day ? `ล่าสุด ${fmtThaiDate(courseSessions[0].day)}` : 'ยังไม่มีบันทึกการเรียน'}</span>
              </div>
              <div class="ct-ov-kpi30">
                <small>ผู้สอน &amp; การแจ้งเตือน</small>
                <strong>${esc(c.tutor || 'ผู้สอน BioAre')}</strong>
                <span>${st.line_linked ? 'เชื่อม LINE แล้ว ✓' : 'ยังไม่เชื่อม LINE · ส่ง QR ได้'}</span>
              </div>
            </div>
            ${
              !c.unlimited && !c.hourly && hoursTotal > 0
                ? `<div class="ct-ov-progress30">
                    <div class="ct-ov-prog-meta30">
                      <span>ความคืบหน้าชั่วโมงเรียน</span>
                      <b>ใช้ไป ${usedPct}% (${fmt(hoursUsed)} / ${fmt(hoursTotal)} ชม.)</b>
                    </div>
                    <div class="ct-ov-bar30"><i class="${isLow ? 'is-warn' : ''}" style="width:${usedPct}%"></i></div>
                  </div>`
                : ''
            }
          </section>`
        : '';

      const unbilledSessions = courseSessions.filter((x) => !x.billed);
      const billedSessions = courseSessions.filter((x) => x.billed);
      const activeCycleSum = buildCycleSummary(unbilledSessions);
      const visibleHistList = S.showCutHistory ? courseSessions : unbilledSessions;

      const studentHistoryHtml = c
        ? `<section class="ct-st-history30" aria-label="ประวัติการเรียนของนักเรียน">
            <div class="ct-st-hist-head30">
              <div>
                <strong>📚 ประวัติการเรียนของ ${esc(st.nickname || st.name)}</strong>
                <small>${
                  activeCycleSum.count
                    ? `รอบปัจจุบัน ${activeCycleSum.count} คาบ · รวม ${fmt(activeCycleSum.totalHours)} ชม. (${esc(activeCycleSum.rangeText)})`
                    : billedSessions.length
                    ? `ตัดรอบครบแล้ว (${billedSessions.length} คาบถูกซ่อน · น้องยังดูย้อนหลังได้ครบ)`
                    : 'ยังไม่มีประวัติการลงเวลาในคอร์สนี้'
                }${billedSessions.length && activeCycleSum.count ? ` · ตัดรอบแล้ว ${billedSessions.length} คาบ` : ''}</small>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
                ${
                  billedSessions.length
                    ? `<button type="button" class="ct-btn small" id="ctToggleCutHist">${S.showCutHistory ? `🙈 ซ่อนที่ตัดรอบแล้ว (${billedSessions.length})` : `👁 ดูที่ตัดรอบแล้ว (${billedSessions.length})`}</button>`
                    : ''
                }
                ${
                  S.isManager && unbilledSessions.some((x) => x.session_id)
                    ? `<button type="button" class="ct-btn small" id="ctCutCycleBtn" title="ซ่อนคาบในรอบนี้จาก Manager/Studio (เด็กยังดูประวัติย้อนหลังได้ครบ)">✂️ ตัดรอบบิลนี้</button>`
                    : ''
                }
                <button type="button" class="qr30-trigger" data-qr-bill-student="${esc(st.id)}" title="ออกใบแจ้งยอด QR พร้อมเลือกรอบเวลาเรียน">🧾 ออก QR รอบนี้</button>
              </div>
            </div>
            ${
              visibleHistList.length
                ? `<div class="ct-st-hist-list30">
                    ${visibleHistList
                      .map((hs) => {
                        const stTone = hs.status === 'present' ? 'ok' : hs.status === 'late' ? 'warn' : hs.status === 'leave' ? 'info' : 'err';
                        const srcTxt = hs.source === 'meet' ? 'Meet' : 'ลงเวลาเอง';
                        return `
                        <div class="ct-st-hist-row30 ${hs.billed ? 'is-billed' : ''}">
                          <div class="ct-st-hist-date30">
                            <b>${fmtThaiDate(hs.day)}</b>
                            <small>${hs.start && hs.end ? `${esc(hs.start)}–${esc(hs.end)}` : '—'}</small>
                          </div>
                          <div class="ct-st-hist-body30">
                            <strong>${esc(hs.topic)} ${hs.billed ? '<span class="ct-pill warn">✂️ ตัดรอบแล้ว</span>' : ''}</strong>
                            <small>${esc([hs.tutor ? 'ผู้สอน: ' + hs.tutor : '', srcTxt, hs.billed && hs.cycle_label ? hs.cycle_label : ''].filter(Boolean).join(' · '))}</small>
                          </div>
                          <div class="ct-st-hist-right30">
                            <span class="ct-pill ${stTone}">${esc(STATUS_TH[hs.status] || hs.status)}</span>
                            <b>${fmt(hs.hours)} ชม.</b>
                            ${hs.billed && S.isManager && hs.session_id ? `<button type="button" class="ct-uncut-btn30" data-uncut-session="${esc(hs.session_id)}">↩ คืนรอบ</button>` : ''}
                          </div>
                        </div>`;
                      })
                      .join('')}
                  </div>`
                : `<div class="ct-st-hist-empty30">${
                    billedSessions.length
                      ? `ไม่มีคาบค้างรอบปัจจุบัน (มี ${billedSessions.length} คาบที่ตัดรอบแล้ว · กด “👁 ดูที่ตัดรอบแล้ว” เพื่อเปิดดูได้ทุกเมื่อ และนักเรียนยังดูประวัติย้อนหลังได้ครบครับ)`
                      : 'เมื่อบันทึกเวลาเรียนด้านบน ประวัติการเรียนทั้งหมดของคอร์สนี้จะแสดงที่นี่และแนบไปกับใบแจ้งยอด QR อัตโนมัติครับ'
                  }</div>`
            }
          </section>`
        : '';

      rightHtml = `
        <div class="ct-mobile-backbar30">
          <button type="button" class="ct-btn small" id="ctMobileBackBtn">← รายชื่อทั้งหมด</button>
          <strong class="ct-mobile-stname30">${esc(st.nickname || st.name)}</strong>
          <button type="button" class="ct-btn primary small" data-quick-log-student="${esc(st.id)}">⚡ ลงเวลาด่วน</button>
        </div>
        <div class="ct-selected-student">
          <div>
            <div style="font-size:18px;font-weight:800;color:#0f172a">${esc(st.name)}${st.nickname ? ` (${esc(st.nickname)})` : ''}</div>
            <div style="font-size:12.5px;color:#64748b">${esc([st.code, st.grade, st.school, st.phone].filter(Boolean).join(' · '))}</div>
          </div>
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
            ${
              st.line_linked
                ? `<span class="ct-pill ok">LINE เชื่อมแล้ว ✓</span>${S.isManager ? `<button type="button" class="ct-btn small line" data-test-line-student="${esc(st.id)}">🧪 ทดสอบ LINE</button>` : ''}`
                : `<span class="ct-pill grey">ยังไม่เชื่อม LINE</span>`
            }
            ${window.BioGrowth30?.open ? `<button type="button" class="ct-btn small" data-progress-report-student="${esc(st.id)}" title="สร้างการ์ดรายงานผลการเรียนส่งผู้ปกครอง">📊 การ์ดรายงานผล</button>` : ''}
            <button type="button" class="qr30-trigger" data-qr-bill-student="${esc(st.id)}" title="สร้างการ์ด QR แจ้งยอดผู้ปกครองพร้อมประวัติการเรียนรอบนี้"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM18 18h3v3h-3z"/></svg> QR แจ้งผู้ปกครอง</button>
          </div>
        </div>
        ${c ? `<div class="ct-jump-strip30"><button type="button" class="ct-jump-pill30" data-jump-to="#ctManualForm">⚡ ไปฟอร์มลงเวลา</button><button type="button" class="ct-jump-pill30" data-jump-to=".ct-course-overview30">📊 ภาพรวมคอร์ส</button><button type="button" class="ct-jump-pill30" data-jump-to=".ct-st-history30">📚 ประวัติเรียน</button></div>` : ''}

        <span class="ct-step-kicker">ขั้นที่ 2 · เลือกคอร์สที่จะลงเวลา</span>
        <div class="ct-course-grid">${coursesHtml}</div>
        ${courseOverviewHtml}

        ${
          c
            ? `<form id="ctManualForm">
                <span class="ct-step-kicker">ขั้นที่ 3 · เลือกวันเรียน (วันนี้มั้ย?) และเวลา</span>
                <div class="ct-date-row">
                  <button type="button" class="ct-quick-pill ${S.day === today ? 'active' : ''}" data-set-day="${today}">📅 วันนี้ (${fmtThaiDate(today)})</button>
                  <button type="button" class="ct-quick-pill ${S.day === yesterday ? 'active' : ''}" data-set-day="${yesterday}">เมื่อวาน</button>
                  <input type="date" id="ctDay" max="${today}" value="${esc(S.day)}" aria-label="เลือกวันเรียน">
                </div>

                ${slotsHtml}

                <div class="ct-times" style="margin-top:8px">
                  <label>เวลาเข้า<input type="time" id="ctStartInput" value="${esc(S.startTime)}" required></label>
                  <label>เวลาออก<input type="time" id="ctEndInput" value="${esc(S.endTime)}" required></label>
                </div>

                <div class="ct-pill-group">
                  <span style="font-size:12px;font-weight:700;color:#6c5e94">ระยะเวลาด่วน:</span>
                  ${[
                    [60, '1 ชม.'],
                    [90, '1.5 ชม.'],
                    [120, '2 ชม.'],
                    [180, '3 ชม.']
                  ]
                    .map(([m, lbl]) => `<button type="button" class="ct-quick-pill" data-quick-dur="${m}">${lbl}</button>`)
                    .join('')}
                </div>

                <label>สถานะการเข้าเรียน</label>
                <div class="ct-status-grid">
                  ${Object.entries(STATUS_TH)
                    .map(
                      ([k, lbl]) =>
                        `<button type="button" class="ct-status-btn ${S.status === k ? 'active' : ''}" data-set-status="${k}">${lbl}</button>`
                    )
                    .join('')}
                </div>

                <label>หัวข้อที่สอน (ไม่บังคับ · เว้นว่างจะใช้ชื่อคอร์ส)
                  <input type="text" id="ctTopicInput" maxlength="160" value="${esc(S.topic)}" placeholder="เช่น พันธุศาสตร์ / ตะลุยโจทย์ A-Level">
                </label>

                <label class="ct-check-line">
                  <input type="checkbox" id="ctNotifyChk" ${S.notifyLine ? 'checked' : ''}>
                  <span><b>ส่งแจ้งเตือนเข้า LINE นักเรียนทันทีหลังบันทึก</b> ${st.line35 ? ' · '+esc(state35[st.line35]) : st.line_linked ? '(เชื่อม LINE แล้ว ✓)' : '(ยังไม่เชื่อม LINE)'}</span>
                </label>

                <div class="ct-summary-box ${check.ok ? '' : 'error'}" id="ctSummaryLive">${esc(check.text)}</div>

                <button type="submit" class="ct-btn primary" style="width:100%;padding:13px" ${S.saving || !check.ok ? 'disabled' : ''}>
                  ${S.saving ? 'กำลังบันทึกและส่งแจ้งเตือน…' : '✓ บันทึกเวลาเรียนและปิดคาบ'}
                </button>
              </form>
              <div class="ct-msg ${S.messageTone}" role="status">${esc(S.message)}</div>
              ${savedTodayHtml}
              ${studentHistoryHtml}
              <div id="ctPair"></div>
              <div id="ctBillingAnchor"></div>`
            : `<p style="color:#6c5e94">เลือกคอร์สของนักเรียนด้านบนเพื่อเริ่มลงเวลา</p>`
        }`;
    }

    return `
      <div class="ct-grid ${st ? 'ct-has-picked' : ''}">
        <div class="ct-panel">
          <span class="ct-step-kicker">ขั้นที่ 1 · เลือกนักเรียน</span>
          <div class="ct-search-wrap">
            <i class="fas fa-magnifying-glass"></i>
            <input type="search" id="ctStudentSearch" value="${esc(S.search)}" placeholder="ค้นหาชื่อ ชื่อเล่น รหัส เบอร์ หรือคอร์ส…">
          </div>
          <div class="ct-filter-chips">
            <button type="button" class="ct-chip ${S.filter === 'all' ? 'active' : ''}" data-st-filter="all">ทั้งหมด (${S.students.length})</button>
            <button type="button" class="ct-chip ${S.filter === 'today' ? 'active' : ''}" data-st-filter="today">📅 มีคาบ (${todayCount})</button>
            <button type="button" class="ct-chip ${S.filter === 'low' ? 'active' : ''}" data-st-filter="low">⏳ ใกล้หมดชม. (${lowCount})</button>
            <button type="button" class="ct-chip ${S.filter === 'hourly' ? 'active' : ''}" data-st-filter="hourly">⏱ รายชม. (${hrCount})</button>
          </div>
          <div class="ct-list-meta30">
            <span>แสดง <b>${list.length}</b> จาก ${S.students.length} คน</span>
            ${list.length > 4 ? `<span class="ct-scroll-cue30">↕ เลื่อนดูรายชื่อทั้งหมด</span>` : ''}
          </div>
          <div id="ctStudentList">${studentCardsHtml}</div>
        </div>
        <div class="ct-panel">${rightHtml}</div>
      </div>`;
  }

  function renderMeetTab() {
    const M = window.AWT_MEET;
    const queue = S.meetQueue;
    const curIdx = Math.min(S.meetIndex, Math.max(0, queue.length - 1));
    const draft = queue[curIdx] || null;
    const today = todayBkk();

    let reviewHtml = '';
    if (draft && M) {
      const checkedRows = draft.people.filter((p) => p.include && !p.isTutor && !p.persisted);
      const tutorRows = draft.people.filter((p) => p.isTutor);
      const showTutors = !!draft.showTutors;
      let totalDeductHrs = 0;
      const missingRows = checkedRows.filter((p) => !p.studentId || !p.enrollmentId);
      const lowBalNames = [];

      const rowsHtml = draft.people
        .map((p, rIdx) => {
          if (p.isTutor && !showTutors) return '';
          const clk = M.effectiveRowClock(draft, p);
          const stObj = findStudent(p.studentId);
          const cObj = findCourse(p.studentId, p.enrollmentId);
          const isShort = p.include && cObj && !cObj.unlimited && !cObj.hourly && Number(cObj.remaining || 0) - clk.hours < 0;
          if (p.include) totalDeductHrs += clk.hours;
          if (isShort) lowBalNames.push(stObj?.name || p.meetName);

          const matchBadge = p.isTutor
            ? `<span class="ct-pill grey">👨‍🏫 ผู้สอน (ข้าม)</span>`
            : p.enrollmentId
            ? `<span class="ct-pill ok">${p.matchConfidence === 'verified' ? '✓ จำชื่อไว้แล้ว' : '✓ พร้อมบันทึก'}</span>`
            : `<span class="ct-pill warn">👉 เลือกนักเรียน & คอร์ส</span>`;

          const studentOpts = S.students
            .map(
              (s) =>
                `<option value="${esc(s.id)}" ${p.studentId === s.id ? 'selected' : ''}>${esc(s.name)}${s.nickname ? ' (' + esc(s.nickname) + ')' : ''}${s.code ? ' · ' + esc(s.code) : ''}</option>`
            )
            .join('');

          const courseOpts = stObj
            ? stObj.courses
                .map(
                  (c) =>
                    `<option value="${esc(c.id)}" ${p.enrollmentId === c.id ? 'selected' : ''}>${esc(c.course)} (${c.hourly ? 'รายชม.' : c.unlimited ? 'ไม่จำกัด' : 'เหลือ ' + fmt(c.remaining) + ' ชม.'})</option>`
                )
                .join('')
            : '';

          return `
            <tr class="${p.isTutor ? 'is-tutor' : !p.enrollmentId || isShort ? 'is-warn' : ''}">
              <td style="text-align:center;width:38px">
                <input type="checkbox" data-meet-inc="${rIdx}" ${p.include ? 'checked' : ''} style="width:17px;height:17px;accent-color:#6b44ca">
              </td>
              <td>
                <div style="font-weight:800;color:#2c1f50">${esc(p.meetName)}</div>
                <div style="font-size:11.5px;color:#74679b">${esc(p.meetEmail || 'ไม่มีอีเมลในไฟล์')}</div>
                <div style="margin-top:4px">${matchBadge}${p.joins > 1 ? ` <span class="ct-pill grey">${p.joins} รอบ</span>` : ''}</div>
              </td>
              <td style="white-space:nowrap">
                <div style="font-weight:800">${esc(clk.checkIn)}–${esc(clk.checkOut)} น.</div>
                <div style="font-size:11.5px;color:#74679b">เข้าจริง ${p.joinTime && p.leaveTime ? `${esc(p.joinTime)}–${esc(p.leaveTime)} (${M.fmtMinutesTh(p.actualMinutes)})` : M.fmtMinutesTh(p.actualMinutes)}</div>
              </td>
              <td style="min-width:240px">
                <select data-meet-student="${rIdx}" style="margin-top:0;padding:8px 10px;font-size:13px">
                  <option value="">① เลือกนักเรียน…</option>
                  ${studentOpts}
                </select>
                ${
                  stObj
                    ? `<select data-meet-course="${rIdx}" style="margin-top:6px;padding:8px 10px;font-size:13px;border-color:${!p.enrollmentId ? '#e0a22e' : ''}">
                        <option value="">② เลือกคอร์สของ ${esc(stObj.nickname || stObj.name)}…</option>
                        ${courseOpts}
                      </select>`
                    : ''
                }
                ${
                  p.enrollmentId && !p.isTutor
                    ? `<label style="display:inline-flex;align-items:center;gap:6px;margin:6px 0 0;font-size:11.5px;font-weight:600;color:#625589;cursor:pointer">
                        <input type="checkbox" data-meet-rem="${rIdx}" ${p.rememberAlias ? 'checked' : ''} style="width:14px;height:14px;accent-color:#6b44ca"> จำชื่อ Meet นี้ไว้ ครั้งหน้าจับคู่อัตโนมัติ ✓
                      </label>
                      ${stObj && !stObj.line_linked ? `<div style="font-size:11px;color:#7a6e9c;margin-top:2px">⚪ น้องยังไม่เชื่อม LINE (บันทึกเวลาได้ปกติ)</div>` : ''}`
                    : ''
                }
              </td>
              <td style="min-width:140px">
                <div style="display:flex;align-items:center;gap:6px">
                  <input type="number" class="meet-min-input" min="5" max="480" step="5" data-meet-min="${rIdx}" value="${clk.minutes}">
                  <span style="font-size:12px;color:#6c5e94">นาที</span>
                </div>
                <div style="font-size:12px;font-weight:800;margin-top:5px;color:${isShort ? '#b91c1c' : cObj?.hourly ? '#0f766e' : '#5736b5'}">
                  ${
                    !cObj
                      ? `รอเลือกคอร์ส (${fmt(clk.hours)} ชม.)`
                      : cObj.hourly
                      ? `⏱ รายชม. +${fmt(clk.hours)} ชม.`
                      : cObj.unlimited
                      ? `∞ ไม่จำกัด (${fmt(clk.hours)} ชม.)`
                      : `หัก ${fmt(clk.hours)} ชม. ${isShort ? `· ⚠️ ไม่พอ (เหลือ ${fmt(cObj.remaining)})` : `→ เหลือ ${fmt(Math.max(0, Number(cObj.remaining || 0) - clk.hours))} ชม.`}`
                  }
                </div>
              </td>
            </tr>`;
        })
        .join('');

      // Aggregate across all files in queue
      const totals = queue.reduce(
        (acc, q) => {
          const qb = q.basis || 'longest';
          const rawM =
            qb === 'tutor' ? q.tutorClock?.minutes ?? q.classMinutes ?? 0 : qb === 'student' ? q.studentMaxClock?.minutes ?? q.classMinutes ?? 0 : q.longestClock?.minutes ?? q.classMinutes ?? 0;
          const stRows = (q.people || []).filter((p) => !p.isTutor);
          const ch = stRows.filter((p) => p.include);
          const ref = ch.length ? ch : stRows;
          const planM = ref.length ? Math.max(...ref.map((p) => M.effectiveRowClock(q, p).minutes || 0)) : q.classMinutes || 0;
          acc.rawMin += Number(rawM || 0);
          acc.planMin += Number(planM || 0);
          return acc;
        },
        { rawMin: 0, planMin: 0 }
      );
      const remMod = totals.planMin % 60;
      const isWhole = totals.planMin > 0 && remMod === 0;
      const floorH = Math.floor(totals.planMin / 60);
      const ceilH = Math.ceil(totals.planMin / 60);
      const unsavedReady = queue.filter((q) => !q.saved && !q.sampleOnly && (q.people || []).some((p) => p.include && !p.isTutor && p.studentId && p.enrollmentId)).length;

      const bulkStudent = findStudent(S.meetBulkStudentId);
      const bulkCourses = bulkStudent?.courses || [];
      if (bulkStudent && !bulkCourses.some((c) => String(c.id) === String(S.meetBulkEnrollmentId))) {
        S.meetBulkEnrollmentId = bulkCourses[0]?.id ? String(bulkCourses[0].id) : '';
      }
      const bulkStudentOpts = S.students
        .map(
          (st) =>
            `<option value="${esc(st.id)}" ${String(st.id) === String(S.meetBulkStudentId) ? 'selected' : ''}>${esc(st.name)}${st.nickname ? ` (${esc(st.nickname)})` : ''}${st.student_code ? ` · ${esc(st.student_code)}` : ''}</option>`
        )
        .join('');
      const bulkCourseOpts = bulkCourses
        .map(
          (c) =>
            `<option value="${esc(c.id)}" ${String(c.id) === String(S.meetBulkEnrollmentId) ? 'selected' : ''}>${esc(c.course_label || c.course_name || c.title || c.label || c.name || 'คอร์สเรียน')}${c.unlimited ? ' (ไม่จำกัด ชม.)' : ` (เหลือ ${fmt(c.remaining)} ชม.)`}</option>`
        )
        .join('');

      reviewHtml = `
        <div class="meet-bulk-bar">
          <div class="meet-bulk-head">
            <span class="meet-bulk-kicker">⚡ เลือกผู้เรียนครั้งเดียว · ใช้กับทุกไฟล์ที่อัปโหลด</span>
            <small>เหมาะสำหรับเรียนเดี่ยวหรืออัปโหลดหลายไฟล์ของน้องคนเดียวกัน ไม่ต้องกดเลือกทีละไฟล์</small>
          </div>
          <div class="meet-bulk-controls">
            <select id="meetBulkStudentSel" aria-label="เลือกนักเรียนใช้กับทุกไฟล์">
              <option value="">① เลือกนักเรียนครั้งเดียว...</option>
              ${bulkStudentOpts}
            </select>
            <select id="meetBulkCourseSel" aria-label="เลือกคอร์สใช้กับทุกไฟล์" ${bulkCourses.length ? '' : 'disabled'}>
              <option value="">${bulkStudent ? (bulkCourses.length ? '② เลือกคอร์ส...' : 'ไม่พบคอร์สที่ใช้งานอยู่') : '② เลือกนักเรียนก่อน...'}</option>
              ${bulkCourseOpts}
            </select>
            <button type="button" class="ct-btn primary" id="meetBulkApplyBtn" ${S.meetBulkStudentId && S.meetBulkEnrollmentId ? '' : 'disabled'}>
              ⚡ ใช้กับทุกไฟล์ (${queue.length} ไฟล์)
            </button>
          </div>
        </div>

        ${
          queue.length > 1
            ? `<div class="meet-file-tabs">${queue
                .map(
                  (q, idx) =>
                    `<button type="button" class="meet-file-tab ${idx === curIdx ? 'active' : ''} ${q.saved ? 'done' : ''}" data-meet-tab="${idx}">${q.saved ? '✓ ' : '📄 '}${esc(q.filename)}</button>`
                )
                .join('')}</div>
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;padding:10px 14px;border-radius:14px;background:#f3efff;border:1px solid #dcd0fb;margin-bottom:10px">
                <label style="display:inline-flex;align-items:center;gap:8px;margin:0;font-size:13px;font-weight:700;cursor:pointer">
                  <input type="checkbox" id="meetSyncAllChk" ${S.meetSyncAll ? 'checked' : ''} style="width:16px;height:16px;accent-color:#6b44ca">
                  ⚡ โหมดหลายไฟล์ (${queue.length} ไฟล์): ใช้คอร์สเดียวกันเฉพาะผู้ที่มีอีเมล Meet ตรงกัน
                </label>
              </div>`
            : ''
        }

        <div class="meet-total-bar">
          <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap">
            <div>
              <div style="font-size:11.5px;color:#6e6196;font-weight:700">⏱ เวลารวมจริง (${queue.length} ไฟล์)</div>
              <div style="font-size:16px;font-weight:800;color:#2c1f50">${M.fmtMinutesTh(totals.rawMin)} (${fmt(totals.rawMin / 60)} ชม.)</div>
            </div>
            <div>
              <div style="font-size:11.5px;color:#6e6196;font-weight:700">${isWhole ? '✅ รวมที่จะบันทึก (เต็มชั่วโมง)' : '🧮 รวมที่จะบันทึก'}</div>
              <div style="font-size:16px;font-weight:800;color:#5a37b3">${fmt(totals.planMin / 60)} ชม. (${totals.planMin} นาที)</div>
            </div>
          </div>
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
            ${
              isWhole
                ? `<span class="ct-pill ok">✓ ลงตัว ${floorH} ชม. พอดี</span>`
                : `${floorH >= 1 ? `<button type="button" class="ct-btn small" data-meet-snap="${floorH * 60}">ปัดลง ${floorH} ชม.</button>` : ''}
                   <button type="button" class="ct-btn small" data-meet-snap="${ceilH * 60}">ปัดขึ้น ${ceilH} ชม.</button>`
            }
          </div>
        </div>

        <div class="meet-review-card">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
            <div>
              <div style="font-size:15.5px;font-weight:800;color:#2c1f50">📄 ${esc(draft.filename)}</div>
              <div style="font-size:12.5px;color:#6b5e94">นักเรียนในไฟล์ ${Math.max(0, draft.people.length - tutorRows.length)} คน · พร้อมบันทึก ${checkedRows.length} คน ${draft.saved ? '· บันทึกไฟล์นี้แล้ว ✓' : ''}</div>
            </div>
            <div style="display:flex;gap:6px;align-items:center">
              <span class="ct-pill ${draft.dateSource === 'file' ? 'ok' : draft.dateSource === 'filename' ? 'info' : 'warn'}">${draft.dateSource === 'file' ? 'อ่านวันที่จากไฟล์' : draft.dateSource === 'filename' ? 'อ่านวันที่จากชื่อไฟล์' : 'ใช้วันนี้ · แก้ได้'}</span>
              <button type="button" class="ct-btn small" id="clearMeetBtn">ล้างไฟล์</button>
            </div>
          </div>

          ${draft.duplicateInfo ? `<div class="meet-notice"><b>⚠️ ตรวจพบไฟล์ซ้ำ!</b> ไฟล์นี้เคยนำเข้าแล้ว (${draft.duplicateInfo.savedCount} คน) กรุณาตรวจสอบก่อนบันทึกซ้ำ</div>` : ''}

          <div class="meet-settings-grid">
            <div>
              <label style="margin-top:0">วันที่เรียนจริง *
                <div style="display:flex;gap:6px;margin-top:5px">
                  <input type="date" data-meet-field="lessonDate" max="${today}" value="${esc(draft.lessonDate)}" style="margin-top:0">
                  <button type="button" class="ct-btn small" id="meetTodayBtn" style="white-space:nowrap">วันนี้</button>
                </div>
              </label>
            </div>
            <div>
              <label style="margin-top:0">หัวข้อคาบเรียน (แสดงบนการ์ด LINE)
                <input type="text" data-meet-field="topic" value="${esc(draft.topic)}" placeholder="เช่น ชีวะ A-Level บทพันธุศาสตร์">
              </label>
            </div>
            <div>
              <label style="margin-top:0">ช่วงเวลา (${M.fmtMinutesTh(draft.classMinutes)})
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:5px">
                  <input type="time" data-meet-field="classStart" value="${esc(draft.classStart)}" style="margin-top:0">
                  <input type="time" data-meet-field="classEnd" value="${esc(draft.classEnd)}" style="margin-top:0">
                </div>
              </label>
            </div>
          </div>

          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
            <div style="font-size:13px;font-weight:800;color:#5a37b3">จับคู่นักเรียน & เลือกคอร์ส (เลือกนักเรียนก่อน แล้วคอร์สจะโผล่ให้เลือกทันที)</div>
            ${tutorRows.length ? `<button type="button" class="ct-btn small" id="toggleMeetTutorsBtn">👨‍🏫 ${showTutors ? 'ซ่อนแถวผู้สอน' : `ซ่อนผู้สอนไว้ ${tutorRows.length} คน (ดู/แสดง)`}</button>` : ''}
          </div>

          <div class="meet-table-wrap">
            <table class="meet-table">
              <thead><tr><th>เลือก</th><th>ชื่อใน Google Meet</th><th>เวลาเข้า–ออก</th><th>① นักเรียน → ② คอร์ส</th><th>เวลาที่จะบันทึก</th></tr></thead>
              <tbody>${rowsHtml || '<tr><td colspan="5" style="text-align:center;padding:20px;color:#736599">ไม่พบรายชื่อนักเรียนในไฟล์นี้</td></tr>'}</tbody>
            </table>
          </div>

          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:10px">
            <div class="ct-pill-group" style="margin-top:0">
              <span style="font-size:12px;font-weight:700;color:#6c5e94">ปัดเวลา:</span>
              ${[
                ['exact', 'ตามจริง'],
                ['near-15', 'ใกล้ 15 น.'],
                ['fixed-60', '1 ชม.'],
                ['fixed-90', '1.5 ชม.'],
                ['fixed-120', '2 ชม.']
              ]
                .map(([k, lbl]) => `<button type="button" class="ct-quick-pill ${draft.rounding === k ? 'active' : ''}" data-meet-round="${k}">${lbl}</button>`)
                .join('')}
            </div>
            <div class="ct-pill-group" style="margin-top:0">
              <span style="font-size:12px;font-weight:700;color:#6c5e94">อิงเวลาจาก:</span>
              <button type="button" class="ct-quick-pill ${draft.basis === 'longest' ? 'active' : ''}" data-meet-basis="longest">⭐ นานที่สุด</button>
              <button type="button" class="ct-quick-pill ${draft.basis === 'tutor' ? 'active' : ''}" data-meet-basis="tutor">👨‍🏫 คนสอน</button>
              <button type="button" class="ct-quick-pill ${draft.basis === 'student' ? 'active' : ''}" data-meet-basis="student">🎓 เด็ก</button>
            </div>
          </div>

          <label class="ct-check-line" style="margin:0!important">
            <input type="checkbox" data-meet-field="notifyLine" ${draft.notifyLine ? 'checked' : ''}>
            <span>ส่งการ์ดสรุปเวลาเรียนเข้า LINE OA นักเรียนทุกคนที่เชื่อมบัญชีแล้วทันที</span>
          </label>

          ${missingRows.length ? `<div class="meet-notice"><b>ยังไม่ได้จับคู่ ${missingRows.length} คน:</b> เลือกนักเรียนและคอร์สในแถวสีเหลือง หรือเอาติ๊กถูกออก</div>` : ''}
          ${lowBalNames.length ? `<div class="meet-notice"><b>ชั่วโมงคงเหลือไม่พอ:</b> ${esc(lowBalNames.join(', '))} — ปรับนาทีที่จะบันทึกหรือเติมชั่วโมงก่อน</div>` : ''}

          <div class="meet-action-bar">
            <div>
              <div style="font-size:15px;font-weight:800;color:#2c1f50">พร้อมบันทึก ${checkedRows.length} คน · รวม ${fmt(totalDeductHrs)} ชม.</div>
              <div style="font-size:12px;color:#5e5285">ตัดชั่วโมง + แจก Mito Coin + ส่งแจ้งเตือน LINE ในคลิกเดียว</div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              ${
                queue.length > 1 && unsavedReady > 1
                  ? `<button type="button" class="ct-btn teal" id="saveAllMeetBtn" ${S.meetSaving ? 'disabled' : ''}>⚡ บันทึกทุกไฟล์พร้อมกัน (${unsavedReady} ไฟล์)</button>`
                  : ''
              }
              <button type="button" class="ct-btn primary" id="saveMeetBtn" ${S.meetSaving || S.loading || draft.saved || draft.sampleOnly || !checkedRows.length || missingRows.length || lowBalNames.length ? 'disabled' : ''}>
                ${draft.sampleOnly ? 'ตัวอย่างเท่านั้น · ไม่บันทึกจริง' : draft.saved ? 'บันทึกไฟล์นี้แล้ว ✓' : S.meetSaving ? 'กำลังบันทึก…' : `✓ บันทึก${queue.length > 1 ? 'ไฟล์นี้' : 'ทั้งหมด'} (${checkedRows.length} คน)`}
              </button>
            </div>
          </div>
        </div>`;
    }

    return `
      <div class="meet-steps">
        <div class="meet-step"><strong>① ลากไฟล์ Google Meet มาวาง</strong>รองรับ .xlsx / .xls / .csv หลายไฟล์พร้อมกัน</div>
        <div class="meet-step"><strong>② เลือกนักเรียน → เลือกคอร์ส</strong>ซ่อนผู้สอนอัตโนมัติ จำชื่อ Meet ให้ครั้งหน้า</div>
        <div class="meet-step"><strong>③ กดบันทึกครั้งเดียวจบ</strong>ตัดชั่วโมง + แจกเหรียญ + ส่งการ์ด LINE ทันที</div>
      </div>

      <div class="meet-dropzone" id="meetDropzone">
        <div style="font-size:32px;margin-bottom:6px">📥</div>
        <div style="font-size:16px;font-weight:800;color:#2c1f50">ลากไฟล์รายงานการเข้าร่วม Google Meet มาวางที่นี่</div>
        <div style="font-size:13px;color:#66588e;margin:4px 0 14px">รองรับไฟล์ .xlsx · .xls · .csv จาก Google Meet ทั้งภาษาไทยและภาษาอังกฤษ</div>
        <div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap">
          <label class="ct-btn primary" for="meetFileInput" style="cursor:pointer;margin:0">＋ เลือกไฟล์ Google Meet</label>
          <button type="button" class="ct-btn" id="loadSampleMeetBtn">🧪 ทดลองโหลดไฟล์ตัวอย่าง</button>
        </div>
        <input id="meetFileInput" type="file" accept=".xlsx,.xls,.csv,.tsv" multiple hidden>
      </div>
      <div class="ct-msg ${S.meetMessage.startsWith('✓') ? 'ok' : S.meetMessage ? 'err' : ''}" role="status">${esc(S.meetMessage)}</div>
      ${reviewHtml}`;
  }

  function renderHistoryTab() {
    const today = todayBkk();
    const q = S.histSearch.trim().toLowerCase();
    const source35=line35.rows??(line35.day||line35.loading?[]:S.recentLogs);
    const rows = source35.filter((r) => {
      if(S.histFilter==='line'&&!['pending','retry','quiet','missing'].includes(r.line_state))return false;
      if (S.histFilter === 'today' && r.session_date !== today) return false;
      if (S.histFilter === 'meet' && r.duration_source !== 'meet') return false;
      if (!q) return true;
      return [r.student_name, r.nickname, r.student_code, r.course_name, r.title, r.session_date].join(' ').toLowerCase().includes(q);
    });
    return `
      <div class="ct-panel">
        ${lineBar35()}
        <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin-bottom:12px">
          <div class="ct-search-wrap" style="flex:1;min-width:220px">
            <i class="fas fa-magnifying-glass"></i>
            <input type="search" id="ctHistSearch" value="${esc(S.histSearch)}" placeholder="ค้นหานักเรียน คอร์ส หรือวันที่…">
          </div>
          <div class="ct-filter-chips" style="margin:0">
            <button type="button" class="ct-chip ${S.histFilter === 'all' ? 'active' : ''}" data-hist-filter="all">ทั้งหมด (${source35.length})</button>
            <button type="button" class="ct-chip ${S.histFilter==='line'?'active':''}" data-hist-filter="line">รอตรวจส่ง LINE</button>
            <button type="button" class="ct-chip ${S.histFilter === 'today' ? 'active' : ''}" data-hist-filter="today">วันนี้</button>
            <button type="button" class="ct-chip ${S.histFilter === 'meet' ? 'active' : ''}" data-hist-filter="meet">📥 จาก Google Meet</button>
          </div>
        </div>
        <div class="meet-table-wrap rollHistory30">
          <table class="meet-table">
            <thead><tr><th>วันที่เรียน</th><th>นักเรียน</th><th>คอร์ส / หัวข้อ</th><th>เวลาเข้า–ออก</th><th>ชั่วโมง</th><th>สถานะ</th><th>ช่องทาง</th><th>LINE / จัดการ</th></tr></thead>
            <tbody>
              ${
                rows.length
                  ? rows
                      .map(
                        (r) => `
                        <tr>
                          <td style="white-space:nowrap;font-weight:700">${fmtThaiDate(r.session_date)}</td>
                          <td><b>${esc(r.student_name)}</b>${r.nickname ? ` (${esc(r.nickname)})` : ''}<div style="font-size:11px;color:#736599">${esc(r.student_code)}</div></td>
                          <td><b>${esc(r.course_name)}</b>${r.title && r.title !== r.course_name ? `<div style="font-size:11.5px;color:#6c5e94">${esc(r.title)}</div>` : ''}</td>
                          <td style="white-space:nowrap">${esc(r.start_time || '—')}–${esc(r.end_time || '—')} น.</td>
                          <td style="font-weight:800;color:#5a37b3">${fmt(r.hours)} ชม.</td>
                          <td><span class="ct-pill ${r.status === 'present' ? 'ok' : r.status === 'late' ? 'warn' : 'grey'}">${esc(STATUS_TH[r.status] || r.status)}</span></td>
                          <td><span class="ct-pill ${r.duration_source === 'meet' ? 'info' : 'grey'}">${r.duration_source === 'meet' ? '📥 Meet' : '⚡ กรอกเอง'}</span></td>
                          <td class="ct35actions">
                            ${linePanel35(r)}
                            ${S.isManager && r.session_id && r.student_id ? `<button type="button" class="ct-btn small" data-hist-edit="${esc(r.session_id)}|${esc(r.student_id)}|${esc(r.hours)}" title="แก้ชั่วโมง">✏️</button> <button type="button" class="ct-btn small" style="color:#be123c;border-color:#fecdd3;background:#fff1f2" data-hist-del="${esc(r.session_id)}|${esc(r.student_id)}|${esc(r.hours)}|${esc(r.student_name)}" title="ลบคาบและคืนชั่วโมง">🗑</button>` : '<span style="color:#94a3b8;font-size:12px">บันทึกแล้ว</span>'}
                          </td>
                        </tr>`
                      )
                      .join('')
                  : `<tr><td colspan="8" style="text-align:center;padding:24px;color:#736599">${S.legacyMode ? 'กรุณารัน BIOARE_19.sql เพื่อดูประวัติลงเวลารวมทั้งหมด' : 'ยังไม่มีประวัติลงเวลาในตัวกรองนี้'}</td></tr>`
              }
            </tbody>
          </table>
        </div>
      </div>`;
  }

  /* ==================== BULK GROUP CLASS ATTENDANCE (V21.0) ==================== */
  const DAY_TH_MAP = { 1: 'จ.', 2: 'อ.', 3: 'พ.', 4: 'พฤ.', 5: 'ศ.', 6: 'ส.', 7: 'อา.' };

  function currentGroup() {
    return S.groups.find((g) => g.id === S.selectedGroupId) || null;
  }

  function syncGroupSelectionDefaults(g) {
    if (!g) return;
    const scheds = Array.isArray(g.schedules) ? g.schedules : [];
    const match = scheds.find((x) => Number(x.weekday) === Number(S.groupWeekday)) || scheds[0];
    if (match?.start && match?.end) {
      S.groupStart = String(match.start).slice(0, 5);
      S.groupEnd = String(match.end).slice(0, 5);
    }
    const map = {};
    for (const m of g.members || []) {
      map[m.student_id] = {
        include: Boolean(m.enrollment_id && !m.logged_today),
        status: 'present'
      };
    }
    S.groupEntries[g.id] = map;
  }

  async function loadGroups(keepSelection = true) {
    S.groupLoading = true;
    render();
    try {
      const { data, error } = await db.rpc('bioare_group_attendance_roster21', { p_day: S.groupDay });
      if(error?.code==='PGRST202' && /bioare_quiet/.test(error.message||''))throw Error('กรุณาติดตั้ง BIOARE_21_8_1.sql เพื่อบันทึกแบบไม่แจ้ง LINE');
        if (error) throw error;
      S.groups = Array.isArray(data?.groups) ? data.groups : [];
      S.groupWeekday = Number(data?.weekday || 1);
      if (!keepSelection || !S.selectedGroupId || !S.groups.some((x) => x.id === S.selectedGroupId)) {
        const pick = S.groups.find((x) => x.has_class_today && (x.members || []).length) || S.groups.find((x) => (x.members || []).length) || S.groups[0];
        S.selectedGroupId = pick?.id || '';
      }
      const g = currentGroup();
      if (g) syncGroupSelectionDefaults(g);
      S.groupLoading = false;
      render();
    } catch (e) {
      S.groupLoading = false;
      const m = String(e?.message || e);
      S.groupMessage = /bioare_group_attendance_roster21|Could not find|schema cache/i.test(m)
        ? 'ยังไม่ได้รันไฟล์ BIOARE_21_0_PRO_FEATURES.sql ใน Supabase SQL Editor เพื่อเปิดโหมดเช็กชื่อคลาสกลุ่มยกห้อง'
        : m;
      S.groupMessageTone = 'err';
      render();
    }
  }

  async function saveGroupAttendance() {
    const g = currentGroup();
    if (!g || S.groupSaving) return;
    const entryMap = S.groupEntries[g.id] || {};
    const chosen = (g.members || []).filter((m) => entryMap[m.student_id]?.include && m.enrollment_id);
    if (!chosen.length) {
      S.groupMessage = 'กรุณาติ๊กเลือกนักเรียนที่มีคอร์สอย่างน้อย 1 คน';
      S.groupMessageTone = 'err';
      render();
      return;
    }
    if (!S.groupStart || !S.groupEnd || S.groupEnd <= S.groupStart) {
      S.groupMessage = 'กรุณาตรวจสอบเวลาเข้า–ออกให้ถูกต้อง';
      S.groupMessageTone = 'err';
      render();
      return;
    }
    const entries = chosen.map((m) => ({
      student_id: m.student_id,
      enrollment_id: m.enrollment_id,
      name: m.name,
      status: entryMap[m.student_id]?.status || 'present'
    }));
    const countSummary = ['present', 'late', 'leave', 'absent']
      .map((k) => {
        const c = entries.filter((x) => x.status === k).length;
        return c ? `${STATUS_TH[k]} ${c} คน` : '';
      })
      .filter(Boolean)
      .join(' · ');

    if (!confirm(`บันทึกเวลาเรียนยกคลาส "${g.name}"\nวันที่ ${fmtThaiDate(S.groupDay)} · ${S.groupStart}–${S.groupEnd} น.\nรวม ${entries.length} คน (${countSummary})${S.groupNotifyLine ? '\n📲 ส่งการ์ด LINE ให้นักเรียนที่เชื่อมแล้วทุกคนทันที' : ''}${S.groupNotifyChat && g.line_group_linked ? `\n👥 ส่งการ์ดสรุปเข้ากลุ่ม LINE "${g.line_group_name || 'กลุ่มเรียน'}" ทันที` : ''}`)) return;

    S.groupSaving = true;
    S.groupMessage = `กำลังบันทึกเวลาเรียนทั้งกลุ่ม (${entries.length} คน)…`;
    S.groupMessageTone = '';
    render();

    try {
      const { data, error } = await db.rpc(S.groupNotifyLine?'bioare_log_group_time21':'bioare_quiet_group218', {
        p_group_id: g.id,
        p_day: S.groupDay,
        p_start: S.groupStart,
        p_end: S.groupEnd,
        p_topic: S.groupTopic.trim() || g.name,
        p_entries: entries
      });
      if(error?.code==='PGRST202' && /bioare_quiet/.test(error.message||''))throw Error('กรุณาติดตั้ง BIOARE_21_8_1.sql เพื่อบันทึกแบบไม่แจ้ง LINE');
        if (error) throw error;
      const results = Array.isArray(data?.results) ? data.results : [];
      const okRows = results.filter((r) => r.ok);
      const failRows = results.filter((r) => !r.ok);

      let lineSent = 0, groupIssue35='', groupChatNote = '';
      if (S.groupNotifyLine && okRows.length) {
        const pushedList = await Promise.all(
          okRows.map((r) =>
            pushAttendanceToLine({
              studentId: r.student_id,
              notificationId: r.notification_id,
              studentName: r.student_name || '',
              courseName: r.course_name || g.name,
              topic: r.topic || S.groupTopic.trim() || g.name,
              lessonDate: S.groupDay,
              startTime: S.groupStart,
              endTime: S.groupEnd,
              status: r.status || 'present',
              hours: r.hours ?? 0,
              remaining: r.remaining,
              unlimited: r.unlimited,
              hourly: r.hourly,
              coins: r.coins ?? 0
            }).catch(() => ({ delivered: false }))
          )
        );
        lineSent = pushedList.filter((x) => x?.delivered).length;
        groupIssue35=pushedList.find(x=>!x?.delivered)?.note||'';
      }
      if (S.groupNotifyChat && okRows.length && db.functions?.invoke) {
        try {
          const [sh, sm] = S.groupStart.split(':').map(Number);
          const [eh, em] = S.groupEnd.split(':').map(Number);
          const sessHrs = Math.max(0, Math.round((((eh * 60 + em) - (sh * 60 + sm)) / 60) * 100) / 100);
          const grpPush = await db.functions.invoke('bioare-notify', {
            body: {
              action: 'push-group-attendance',
              groupId: g.id,
              groupName: data?.group_name || g.name,
              tutorName: data?.tutor_name || g.tutor_name || 'พี่อาร์',
              topic: S.groupTopic.trim() || g.name,
              lessonDate: S.groupDay,
              startTime: S.groupStart,
              endTime: S.groupEnd,
              hours: sessHrs,
              attendanceSummary: countSummary,
              groupHoursTotal: data?.group_hours_total ?? g.included_hours ?? 0,
              groupHoursUsed: data?.group_hours_used ?? g.group_hours_used ?? 0,
              groupHoursRemaining: data?.group_hours_remaining ?? g.group_hours_remaining ?? null
            }
          });
          if (grpPush?.data?.delivered) groupChatNote = ` · กลุ่ม LINE รับแล้ว ✓`;
          else if (grpPush?.data?.status && grpPush.data.status !== 'no_group_link') groupChatNote = ` · ${grpPush.data.message || 'ส่งกลุ่ม LINE ไม่สำเร็จ'}`;
        } catch {}
      }
      if (okRows.length) {
        if(S.isManager) db.functions?.invoke('bioare-notify', { body: { action: 'dispatch-now' } }).catch(() => {});
      }

      S.groupSaving = false;
      S.groupTopic = '';
      S.groupMessage =
        okRows.length > 0
          ? `✓ บันทึกยกคลาส "${g.name}" สำเร็จ ${okRows.length} คน${S.groupNotifyLine ? ` · LINE รายคน ${lineSent} คน${groupIssue35?' · '+groupIssue35:''}` : ''}${groupChatNote}${failRows.length ? ` · ⚠️ ข้าม ${failRows.length} คน (${failRows[0].name}: ${failRows[0].error})` : ''}`
          : `บันทึกไม่สำเร็จ (${failRows[0]?.name || ''}: ${failRows[0]?.error || 'ตรวจสอบข้อมูล'})`;
      S.groupMessageTone = okRows.length > 0 ? 'ok' : 'err';
      await Promise.all([loadGroups(true), loadData(true)]);
    } catch (e) {
      S.groupSaving = false;
      S.groupMessage = e?.message || 'บันทึกยกคลาสไม่สำเร็จ';
      S.groupMessageTone = 'err';
      render();
    }
  }

  function renderGroupTab() {
    const today = todayBkk();
    const yesterday = offsetDayBkk(-1);
    const g = currentGroup();
    const entryMap = (g && S.groupEntries[g.id]) || {};
    const members = g?.members || [];
    const checkedCount = members.filter((m) => entryMap[m.student_id]?.include && m.enrollment_id).length;

    const totalGroupCount = S.groups.length;
    const totalMemberSlots = S.groups.reduce((sum, x) => sum + Number(x.member_count ?? (x.members || []).length ?? 0), 0);
    const uniqueStudentIds = new Set();
    S.groups.forEach((x) => (x.members || []).forEach((m) => { if (m.student_id) uniqueStudentIds.add(String(m.student_id)); }));
    const totalUniqueMembers = uniqueStudentIds.size || totalMemberSlots;
    const todayGroupCount = S.groups.filter((x) => x.has_class_today).length;

    const groupVisual = (item) => {
      const hint = `${item.tutor_name || ''} ${item.name || ''} ${item.course_name || ''}`;
      let sl = '';
      if (/พี่ต่อ|กิตติศักดิ์|ฟิสิกส์|คณิต|ดาราศาสตร์/.test(hint)) sl = 'tor';
      else if (/พี่เอมมี่|พี่เอ็มมี่|กีรติยาพร|เคมี/.test(hint)) sl = 'emmy';
      else if (/พี่ต้อง|ปราการ/.test(hint)) sl = 'tong';
      else if (/พี่อาร์|อาวริน|สุธาวริน|ชีว/.test(hint)) sl = 'ar';
      const cover = item.cover_url || item.image_url || (sl && sl !== 'ar' ? `../website/subjects/${sl}.webp` : '../website/assets/course.webp');
      const tutorImg = item.tutor_image || (sl === 'ar' ? '../website/assets/ar-profile.webp' : sl ? `../website/portraits/${sl}.webp` : '../website/assets/mito.svg');
      const isArt = !item.cover_url && !item.image_url;
      return { cover, tutorImg, isArt };
    };

    const avatarStackHtml = (list = [], maxShow = 5) => {
      if (!list.length) return '<span class="ct-grp-stack-empty">ยังไม่มีสมาชิกในกลุ่ม</span>';
      const tones = ['#ede9fe|#5b3fd4', '#e0f2fe|#0369a1', '#dcfce7|#15803d', '#fef3c7|#b45309', '#fce7f3|#be185d'];
      const shown = list.slice(0, maxShow);
      const extra = list.length - shown.length;
      const names = shown.map((m) => m.nickname || (m.name || '').split(/\s+/)[0]).filter(Boolean);
      return `
        <div class="ct-grp-stack30">
          <div class="ct-grp-avs30">
            ${shown.map((m, idx) => {
              const [bg, fg] = tones[idx % tones.length].split('|');
              const ch = Array.from(m.nickname || m.name || 'น')[0];
              return `<span class="ct-grp-av30" style="background:${bg};color:${fg}" title="${esc(m.name || '')}">${esc(ch)}</span>`;
            }).join('')}
            ${extra > 0 ? `<span class="ct-grp-av30 is-more">+${extra}</span>` : ''}
          </div>
          <span class="ct-grp-av-names30">${esc(names.join(', '))}${extra > 0 ? ` และอีก ${extra} คน` : ''}</span>
        </div>`;
    };

    const leftHtml = S.groupLoading && !S.groups.length
      ? '<div class="ct-empty">กำลังโหลดรายชื่อคลาสกลุ่ม…</div>'
      : S.groups.length
      ? S.groups
          .map((item) => {
            const active = item.id === S.selectedGroupId;
            const sch = (item.schedules || []).map((x) => `${DAY_TH_MAP[x.weekday] || ''} ${x.start}–${x.end}`).join(' · ');
            const modeLabel = item.mode === 'onsite' ? (item.location ? `📍 ${item.location}` : '📍 Onsite') : '💻 Online';
            const cleanCode = String(item.group_code || '').replace(/-COPY-[A-Z0-9]+$/i, '');
            const vis = groupVisual(item);
            const mList = item.members || [];
            const mCount = Number(item.member_count ?? mList.length ?? 0);
            const incHrs = Number(item.included_hours || 0);
            const usedHrs = Number(item.group_hours_used || 0);
            const remHrs = item.group_hours_remaining !== null && item.group_hours_remaining !== undefined
              ? Number(item.group_hours_remaining)
              : incHrs > 0 ? Math.max(0, Math.round((incHrs - usedHrs) * 100) / 100) : null;
            const grpPct = incHrs > 0 ? Math.min(100, Math.round((usedHrs / incHrs) * 100)) : 0;
            const hrsBadge = incHrs > 0 && remHrs !== null
              ? `<span class="ct-pill ${remHrs <= 3 ? 'warn' : 'ok'}">⏱ เหลือ ${fmt(remHrs)} / ${fmt(incHrs)} ชม.</span>`
              : usedHrs > 0
              ? `<span class="ct-pill info">⏱ สอนแล้ว ${fmt(usedHrs)} ชม.</span>`
              : '';
            return `
              <button type="button" class="ct-group-card ${active ? 'active' : ''}" data-pick-group="${esc(item.id)}">
                <div class="ct-grp-top">
                  <div class="ct-grp-thumb30">
                    <img class="ct-grp-cover30 ${vis.isArt ? 'is-art' : ''}" src="${esc(vis.cover)}" alt="${esc(item.name)}" onerror="this.onerror=null;this.src='../website/assets/course.webp';this.classList.add('is-art')" />
                    <img class="ct-grp-tutav30" src="${esc(vis.tutorImg)}" alt="${esc(item.tutor_name || 'ผู้สอน')}" title="${esc(item.tutor_name || 'ผู้สอน')}" onerror="this.onerror=null;this.src='../website/assets/mito.svg'" />
                  </div>
                  <div class="ct-grp-title-wrap">
                    <span class="ct-grp-title">${esc(item.name)}</span>
                    <div class="ct-grp-sub">
                      ${item.tutor_name ? `<span>${esc(item.tutor_name)}</span><span>·</span>` : ''}
                      <span>🕒 ${esc(sch || 'ยังไม่กำหนดเวลาเรียน')}</span>
                    </div>
                  </div>
                  <span class="ct-grp-count">${mCount} คน</span>
                </div>
                ${avatarStackHtml(mList, 5)}
                ${incHrs > 0 ? `<div class="ct-grp-hbar30"><i style="width:${grpPct}%" class="${remHrs !== null && remHrs <= 3 ? 'is-warn' : ''}"></i></div>` : ''}
                <div class="ct-grp-foot">
                  <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center">
                    ${hrsBadge}
                    ${item.line_group_linked ? `<span class="ct-pill ok" title="เชื่อมกลุ่ม LINE แล้ว: ${esc(item.line_group_name || 'กลุ่มเรียน')}">📲 กลุ่ม LINE ✓</span>` : ''}
                    ${item.has_class_today ? '<span class="ct-pill ok">📅 มีคาบวันนี้</span>' : ''}
                    <span class="ct-pill grey">${esc(modeLabel)}</span>
                  </div>
                  ${cleanCode ? `<span class="ct-grp-code" title="${esc(item.group_code || '')}">${esc(cleanCode)}</span>` : ''}
                </div>
              </button>`;
          })
          .join('')
      : '<div class="ct-empty">ยังไม่มีคลาสกลุ่มที่เปิดใช้งาน</div>';

    let rightHtml = '';
    if (!g) {
      rightHtml = `
        <div class="ct-empty" style="padding:52px 22px">
          <div style="font-size:40px;margin-bottom:8px">👥</div>
          <h2 style="margin-bottom:6px">เลือกคลาสกลุ่มทางซ้ายเพื่อเช็กชื่อยกห้อง</h2>
          <p style="color:#675a8e;font-size:14px;max-width:390px;margin:0 auto">ติ๊ก มาเรียน / มาสาย / ลา / ขาดเรียน ทุกคนพร้อมกัน แล้วกดบันทึกครั้งเดียว ระบบตัดชั่วโมงและส่งการ์ด LINE ให้นักเรียนทุกคนอัตโนมัติ</p>
        </div>`;
    } else {
      const schText = (g.schedules || []).map((x) => `${DAY_TH_MAP[x.weekday] || ''} ${x.start}–${x.end} น.`).join(' · ');
      const memberRows = members.length
        ? members
            .map((m) => {
              const st = entryMap[m.student_id] || { include: false, status: 'present' };
              const noWallet = !m.enrollment_id;
              const initial = Array.from(m.nickname || m.name || 'น')[0];
              const remTag = noWallet
                ? '<span class="ct-pill warn">ยังไม่ผูกคอร์ส</span>'
                : m.unlimited
                ? '<span class="ct-pill ok">ไม่จำกัดชม.</span>'
                : m.hourly
                ? '<span class="ct-pill info">รายชั่วโมง</span>'
                : `<span class="ct-pill ${Number(m.remaining || 0) <= 3 ? 'warn' : 'ok'}">เหลือ ${fmt(m.remaining)} ชม.</span>`;
              return `
                <div class="ct-grp-member ${st.include ? 'checked' : ''} ${noWallet ? 'disabled' : ''}">
                  <label class="ct-grp-mleft" style="cursor:${noWallet ? 'not-allowed' : 'pointer'}">
                    <input type="checkbox" data-grp-inc="${esc(m.student_id)}" ${st.include ? 'checked' : ''} ${noWallet ? 'disabled' : ''}>
                    <div class="ct-grp-mavatar">${esc(initial)}</div>
                    <div style="min-width:0">
                      <div class="ct-grp-mname">${esc(m.name)}${m.nickname ? ` <span style="font-weight:600;color:#6c4ac7">(${esc(m.nickname)})</span>` : ''}</div>
                      <div class="ct-badges" style="margin-top:3px">
                        ${remTag}
                        ${m.line_linked ? '<span class="ct-pill ok">LINE ✓</span>' : '<span class="ct-pill grey">ยังไม่เชื่อม LINE</span>'}
                        ${m.logged_today ? '<span class="ct-pill info">✓ ลงวันที่นี้แล้ว</span>' : ''}
                      </div>
                    </div>
                  </label>
                  <div class="ct-grp-st-bar">
                    ${Object.entries(STATUS_TH)
                      .map(
                        ([k, lbl]) =>
                          `<button type="button" class="ct-grp-st-btn ${st.status === k ? 'active' : ''}" data-st="${k}" data-grp-st="${esc(m.student_id)}|${k}" ${noWallet ? 'disabled' : ''}>${lbl}</button>`
                      )
                      .join('')}
                  </div>
                </div>`;
            })
            .join('')
        : '<div class="ct-empty">ยังไม่มีนักเรียนในคลาสกลุ่มนี้ — เพิ่มนักเรียนในเมนู คลาสกลุ่ม ก่อนนะครับ</div>';

      const gVis = groupVisual(g);
      const gTotalHrs = Number(g.included_hours || 0);
      const gUsedHrs = Number(g.group_hours_used || 0);
      const gRemHrs = g.group_hours_remaining !== null && g.group_hours_remaining !== undefined
        ? Number(g.group_hours_remaining)
        : gTotalHrs > 0 ? Math.max(0, Math.round((gTotalHrs - gUsedHrs) * 100) / 100) : null;
      const gSessUsed = Number(g.group_sessions_used || 0);
      const gSessTotal = Number(g.included_sessions || 0);
      const gPct = gTotalHrs > 0 ? Math.min(100, Math.round((gUsedHrs / gTotalHrs) * 100)) : 0;
      rightHtml = `
        <div class="ct-selected-student" style="flex-wrap:wrap;gap:10px 12px;align-items:center">
          <div style="display:flex;align-items:center;gap:12px;min-width:0;flex:1 1 220px">
            <div class="ct-grp-thumb30">
              <img class="ct-grp-cover30 ${gVis.isArt ? 'is-art' : ''}" src="${esc(gVis.cover)}" alt="${esc(g.name)}" onerror="this.onerror=null;this.src='../website/assets/course.webp';this.classList.add('is-art')" />
              <img class="ct-grp-tutav30" src="${esc(gVis.tutorImg)}" alt="${esc(g.tutor_name || 'ผู้สอน')}" onerror="this.onerror=null;this.src='../website/assets/mito.svg'" />
            </div>
            <div style="min-width:0;flex:1">
              <div style="font-size:16.5px;font-weight:800;color:#2c1f50;line-height:1.35;overflow-wrap:anywhere">${esc(g.name)}</div>
              <div style="font-size:12.5px;color:#5f5287;margin-top:3px;line-height:1.4">${esc([g.tutor_name, schText || 'ยังไม่ตั้งเวลาประจำ'].filter(Boolean).join(' · '))}</div>
            </div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;flex:0 1 auto">
            <span class="ct-pill info" style="padding:5px 11px;font-size:12.5px">สมาชิก ${members.length} คน</span>
            ${g.line_group_linked ? `<span class="ct-pill ok" style="padding:5px 11px;font-size:12px">📲 กลุ่ม LINE: ${esc(g.line_group_name || 'เชื่อมแล้ว')}</span>` : `<span class="ct-pill grey" style="padding:5px 11px;font-size:12px">ยังไม่เชื่อมกลุ่ม LINE</span>`}
          </div>
        </div>

        <div class="ct-grp-hours-box30">
          <div class="ct-grp-hours-grid30">
            <div class="ct-grp-hkpi30">
              <span>ชั่วโมงรวมของกลุ่ม</span>
              <strong>${gTotalHrs > 0 ? `${fmt(gTotalHrs)} ชม.` : 'ไม่จำกัด / ตามรายคน'}</strong>
            </div>
            <div class="ct-grp-hkpi30">
              <span>สอนไปแล้ว</span>
              <strong>${fmt(gUsedHrs)} ชม.${gSessUsed > 0 ? ` <small>(${gSessUsed}${gSessTotal > 0 ? `/${gSessTotal}` : ''} คาบ)</small>` : ''}</strong>
            </div>
            <div class="ct-grp-hkpi30 ${gRemHrs !== null && gRemHrs <= 3 ? 'is-warn' : 'is-rem'}">
              <span>ชั่วโมงคงเหลือของกลุ่ม</span>
              <strong>${gRemHrs !== null ? `เหลือ ${fmt(gRemHrs)} ชม.` : 'นับตามรายคน'}</strong>
            </div>
          </div>
          ${gTotalHrs > 0 ? `<div class="ct-grp-hbar30" style="margin-top:8px"><i style="width:${gPct}%" class="${gRemHrs !== null && gRemHrs <= 3 ? 'is-warn' : ''}"></i></div>` : ''}
        </div>

        <div class="ct-date-row" style="margin-top:10px">
          <button type="button" class="ct-quick-pill ${S.groupDay === today ? 'active' : ''}" data-grp-day="${today}">📅 วันนี้ (${fmtThaiDate(today)})</button>
          <button type="button" class="ct-quick-pill ${S.groupDay === yesterday ? 'active' : ''}" data-grp-day="${yesterday}">เมื่อวาน</button>
          <input type="date" id="ctGroupDay" max="${today}" value="${esc(S.groupDay)}" aria-label="เลือกวันเรียนคลาสกลุ่ม">
        </div>

        <div class="ct-times" style="margin-top:10px">
          <label>เวลาเข้า<input type="time" id="ctGroupStart" value="${esc(S.groupStart)}" required></label>
          <label>เวลาออก<input type="time" id="ctGroupEnd" value="${esc(S.groupEnd)}" required></label>
        </div>

        <label style="margin-top:8px">หัวข้อที่สอนวันนี้ (ไม่บังคับ)
          <input type="text" id="ctGroupTopic" maxlength="160" value="${esc(S.groupTopic)}" placeholder="เช่น ${esc(g.name)} · บทที่ 3 พันธุศาสตร์">
        </label>

        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin:14px 0 8px">
          <span class="ct-step-kicker" style="margin:0">② เช็กชื่อสมาชิก (${checkedCount} / ${members.length} คนที่เลือก)</span>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="ct-quick-pill" data-grp-all="present">✓ มาทุกคน</button>
            <button type="button" class="ct-quick-pill" data-grp-all="unlogged">เฉพาะยังไม่ลง</button>
            <button type="button" class="ct-quick-pill" data-grp-all="none">ล้างติ๊ก</button>
          </div>
        </div>

        <div class="ct-grp-members">${memberRows}</div>

        <label class="ct-check-line" style="margin-top:12px">
          <input type="checkbox" id="ctGroupNotifyChk" ${S.groupNotifyLine ? 'checked' : ''}>
          <span><b>ส่งการ์ดสรุปเวลาเรียนเข้า LINE ส่วนตัวนักเรียนทุกคนที่เชื่อมแล้ว</b></span>
        </label>
        <label class="ct-check-line" style="margin-top:6px;background:#f5f2ff;border-color:#ddd6fe;color:#4c2fa0!important">
          <input type="checkbox" id="ctGroupNotifyChatChk" ${S.groupNotifyChat ? 'checked' : ''}>
          <span><b>📲 ส่งการ์ดสรุปเวลา + ชั่วโมงคงเหลือเข้ากลุ่ม LINE${g.line_group_linked ? ` (${esc(g.line_group_name || 'กลุ่มเรียน')})` : ' (เมื่อเชื่อมบอทกลุ่ม LINE แล้ว)'}</b></span>
        </label>

        <div class="ct-msg ${S.groupMessageTone}" role="status" style="margin:8px 0">${esc(S.groupMessage)}</div>

        <button type="button" class="ct-btn primary" id="ctSaveGroupBtn" style="width:100%;padding:13px" ${S.groupSaving || !checkedCount ? 'disabled' : ''}>
          ${S.groupSaving ? 'กำลังบันทึกทั้งกลุ่มและส่ง LINE…' : `✓ บันทึกเวลาเรียนยกกลุ่ม (${checkedCount} คน)`}
        </button>`;
    }

    return `
      <div class="ct-grid">
        <div class="ct-panel">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px">
            <span class="ct-step-kicker" style="margin:0">① เลือกคลาสกลุ่ม (${totalGroupCount})</span>
            <button type="button" class="ct-btn small" id="ctReloadGroups">↻ โหลดใหม่</button>
          </div>
          <div class="ct-grp-overview30">
            <div class="ct-grp-kpi30">
              <span>กลุ่มทั้งหมด</span>
              <strong>${totalGroupCount} กลุ่ม</strong>
            </div>
            <div class="ct-grp-kpi30 is-accent">
              <span>สมาชิกรวม</span>
              <strong>${totalMemberSlots} คน${totalUniqueMembers !== totalMemberSlots ? ` <small>(${totalUniqueMembers} คนไม่ซ้ำ)</small>` : ''}</strong>
            </div>
            <div class="ct-grp-kpi30">
              <span>คาบวันนี้</span>
              <strong>${todayGroupCount} กลุ่ม</strong>
            </div>
          </div>
          <div class="ct-group-list">${leftHtml}</div>
        </div>
        <div class="ct-panel">${rightHtml}</div>
      </div>`;
  }

  // Quick 1-Tap Time-Log Modal (2 taps from anywhere, zero scrolling!)
  function openQuickLogModal(preStudentId = '') {
    if (!S.students.length) return;
    let qdlg = document.getElementById('ctQuickLogDlg');
    if (qdlg) qdlg.remove();
    qdlg = document.createElement('dialog');
    qdlg.id = 'ctQuickLogDlg';
    qdlg.className = 'ct-dialog ct-qlog-dlg';
    const today = todayBkk();
    const yesterday = offsetDayBkk(-1);
    const defaultStId = preStudentId || S.selectedStudentId || S.students[0]?.id || '';
    const pad2 = (n) => String(n).padStart(2, '0');
    const calcPairForDur = (mins) => {
      const now = new Date();
      const bkk = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Bangkok' }));
      let endMin = bkk.getHours() * 60 + bkk.getMinutes();
      endMin = Math.floor(endMin / 5) * 5;
      if (endMin < mins + 60) {
        return { start: '18:00', end: pad2(Math.floor((18 * 60 + mins) / 60)) + ':' + pad2((18 * 60 + mins) % 60) };
      }
      const startMin = endMin - mins;
      return {
        start: pad2(Math.floor(startMin / 60)) + ':' + pad2(startMin % 60),
        end: pad2(Math.floor(endMin / 60)) + ':' + pad2(endMin % 60)
      };
    };
    const initPair = calcPairForDur(90);

    qdlg.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px">
        <h3>⚡ ลงเวลาเรียนด่วน</h3>
        <button type="button" class="ct-btn small" id="qlCloseBtn">✕ ปิด</button>
      </div>
      <form id="ctQuickLogForm" style="display:grid;gap:10px">
        <label style="margin:0">เลือกนักเรียน
          <select name="studentId" id="qlStudentSel" required>
            ${S.students.map((st) => `<option value="${esc(st.id)}" ${st.id === defaultStId ? 'selected' : ''}>${esc(st.name)}${st.nickname ? ' (' + esc(st.nickname) + ')' : ''}</option>`).join('')}
          </select>
        </label>
        <label style="margin:0">เลือกคอร์ส
          <select name="courseId" id="qlCourseSel" required></select>
        </label>
        <div>
          <span style="display:block;font-size:12.5px;font-weight:700;color:#334155;margin-bottom:5px">วันเรียน</span>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
            <button type="button" class="ct-quick-pill active" data-ql-day="${today}">วันนี้</button>
            <button type="button" class="ct-quick-pill" data-ql-day="${yesterday}">เมื่อวาน</button>
            <input type="date" name="day" id="qlDayInp" max="${today}" value="${today}" style="flex:1;min-width:135px;margin:0">
          </div>
        </div>
        <div>
          <span style="display:block;font-size:12.5px;font-weight:700;color:#334155;margin-bottom:5px">ระยะเวลาเรียน (กดเลือกได้เลย)</span>
          <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px">
            <button type="button" class="ct-quick-pill" data-ql-dur="60">1 ชม.</button>
            <button type="button" class="ct-quick-pill active" data-ql-dur="90">1.5 ชม.</button>
            <button type="button" class="ct-quick-pill" data-ql-dur="120">2 ชม.</button>
            <button type="button" class="ct-quick-pill" data-ql-dur="180">3 ชม.</button>
          </div>
          <div class="ct-times" style="margin-top:8px">
            <label style="margin:0">เวลาเข้า<input type="time" name="start" id="qlStartInp" value="${initPair.start}" required></label>
            <label style="margin:0">เวลาออก<input type="time" name="end" id="qlEndInp" value="${initPair.end}" required></label>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          <label style="margin:0">สถานะ
            <select name="status" id="qlStatusSel">
              <option value="present" selected>มาเรียน</option>
              <option value="late">มาสาย</option>
              <option value="leave">ลา (ไม่หักชม.)</option>
              <option value="absent">ขาดเรียน</option>
            </select>
          </label>
          <label style="margin:0">หัวข้อที่สอน (ไม่บังคับ)
            <input type="text" name="topic" id="qlTopicInp" maxlength="160" placeholder="เช่น ตะลุยโจทย์บทที่ 3">
          </label>
        </div>
        <label class="ct-check-line" style="margin:2px 0!important">
          <input type="checkbox" name="notify" id="qlNotifyChk" checked>
          <span id="qlNotifyLbl">ส่งการ์ดสรุปเข้า LINE นักเรียนทันที</span>
        </label>
        <div id="qlMsg" class="ct-msg" role="status" style="margin:0"></div>
        <button type="submit" class="ct-btn primary" id="qlSaveBtn" style="width:100%;padding:12px">✓ บันทึกเวลาเรียนทันที</button>
      </form>
    `;
    document.body.append(qdlg);
    const stSel = qdlg.querySelector('#qlStudentSel');
    const cSel = qdlg.querySelector('#qlCourseSel');
    const dayInp = qdlg.querySelector('#qlDayInp');
    const startInp = qdlg.querySelector('#qlStartInp');
    const endInp = qdlg.querySelector('#qlEndInp');
    const notifyChk = qdlg.querySelector('#qlNotifyChk');
    const notifyLbl = qdlg.querySelector('#qlNotifyLbl');
    const qlMsg = qdlg.querySelector('#qlMsg');
    const qlSaveBtn = qdlg.querySelector('#qlSaveBtn');

    const syncCourses = () => {
      const st = findStudent(stSel.value);
      const courses = st?.courses || [];
      cSel.innerHTML = courses
        .map((c) => `<option value="${esc(c.id)}">${esc(c.course)} (${c.hourly ? 'รายชม.' : c.unlimited ? 'ไม่จำกัด' : 'เหลือ ' + fmt(c.remaining) + ' ชม.'})</option>`)
        .join('');
      notifyChk.checked = st?.line35==='ready'||st?.line35==='not_linked'||(!st?.line35&&Boolean(st?.line_linked&&st.notify_enabled!==false));
      notifyLbl.textContent = st?.line35?'ส่ง LINE หลังบันทึก · '+state35[st.line35]:st?.line_linked
        ? 'ส่งการ์ดสรุปเข้า LINE นักเรียนทันที (เชื่อม LINE แล้ว ✓)'
        : 'บันทึกเวลาเรียนปกติ (น้องยังไม่เชื่อม LINE)';
    };
    stSel.onchange = syncCourses;
    syncCourses();

    qdlg.querySelectorAll('[data-ql-day]').forEach((b) => {
      b.onclick = () => {
        dayInp.value = b.dataset.qlDay;
        qdlg.querySelectorAll('[data-ql-day]').forEach((x) => x.classList.toggle('active', x === b));
      };
    });
    qdlg.querySelectorAll('[data-ql-dur]').forEach((b) => {
      b.onclick = () => {
        const mins = Number(b.dataset.qlDur || 90);
        const pair = calcPairForDur(mins);
        startInp.value = pair.start;
        endInp.value = pair.end;
        qdlg.querySelectorAll('[data-ql-dur]').forEach((x) => x.classList.toggle('active', x === b));
      };
    });
    qdlg.querySelector('#qlCloseBtn').onclick = () => { qdlg.close(); qdlg.remove(); };
    qdlg.onclick = (e) => { if (e.target === qdlg) { qdlg.close(); qdlg.remove(); } };

    qdlg.querySelector('#ctQuickLogForm').onsubmit = async (ev) => {
      ev.preventDefault();
      const st = findStudent(stSel.value);
      const c = findCourse(stSel.value, cSel.value);
      if (!st || !c) return;
      const dayVal = dayInp.value;
      const startVal = startInp.value;
      const endVal = endInp.value;
      const statusVal = qdlg.querySelector('#qlStatusSel').value;
      const topicVal = qdlg.querySelector('#qlTopicInp').value.trim() || c.course;
      const wantLine = notifyChk.checked;
      if (!dayVal || !startVal || !endVal || endVal <= startVal) {
        qlMsg.className = 'ct-msg err';
        qlMsg.textContent = 'กรุณาตรวจสอบวันและเวลาเข้า–ออกให้ถูกต้องครับ';
        return;
      }
      qlSaveBtn.disabled = true;
      qlMsg.className = 'ct-msg';
      qlMsg.textContent = 'กำลังบันทึกเวลาเรียน…';
      try {
        const { data, error } = await db.rpc(wantLine ? 'bioare_log_time19' : 'bioare_quiet_time218', {
          p_enrollment: c.id,
          p_day: dayVal,
          p_start: startVal,
          p_end: endVal,
          p_status: statusVal,
          p_slot: null,
          p_topic: topicVal,
          p_source: 'manual'
        });
        if (error) throw error;
        let quickNote='';
        if (wantLine) {
          const pushed=await pushAttendanceToLine({
            studentId: st.id,
            notificationId: data.notification_id,
            studentName: st.name,
            courseName: c.course,
            topic: topicVal,
            lessonDate: dayVal,
            startTime: startVal,
            endTime: endVal,
            status: statusVal,
            hours: data.hours ?? 0,
            remaining: data.remaining,
            unlimited: c.unlimited,
            hourly: c.hourly,
            coins: data.coins ?? 0
          });quickNote=' · '+pushed.note;
        }
        S.selectedStudentId = st.id;
        S.selectedCourseId = c.id;
        S.message = `✓ ลงเวลาด่วนให้ ${st.nickname || st.name} (${c.course}) เรียบร้อยแล้ว`+quickNote;
        S.messageTone = 'ok';
        qdlg.close();
        qdlg.remove();
        await loadData(true);
      } catch (err) {
        qlMsg.className = 'ct-msg err';
        qlMsg.textContent = err?.message || 'บันทึกเวลาไม่สำเร็จ กรุณาตรวจสอบเวลาหรือชั่วโมงคงเหลือ';
        qlSaveBtn.disabled = false;
      }
    };
    qdlg.showModal();
  }

  // The Studio presentation shares the Manager state, validations and save handlers.
  function studioHeader30(){
    const {icon}=window.BioCards30;
    const day=S.mode==='group'?S.groupDay:S.day;
    const sections=[['manual','รายคน','teachers','ลงเวลาเรียน'],['group','กลุ่ม','people','เช็กชื่อกลุ่ม'],['meet','Google Meet','upload','นำเข้า Google Meet'],['history','ประวัติ','history','ประวัติลงเวลา']];
    const heading=sections.find(([id])=>id===S.mode)[3];
    const selfInfo=window.BIOARE_STUDIO_SELF||{};
    const tutorLabel=selfInfo.name||(S.isManager?'พี่อาร์':'ผู้สอน BioAre');
    const slug=window.BioCards30?.slug?.(tutorLabel)||'ar';
    const photo=window.BioCards30?.resolveTutorPhoto
      ? window.BioCards30.resolveTutorPhoto(selfInfo.imageUrl||'',slug,'../')
      : {src:slug==='ar'?'../website/assets/ar-profile.webp':'../website/portraits/'+slug+'.webp',fallback:'../website/assets/ar-profile.webp'};
    const todayCount=S.students.filter(x=>x.has_slot_today).length;
    const subline=S.mode==='manual'
      ? `${S.students.length} นักเรียน${todayCount?' · '+todayCount+' คาบวันนี้':''}`
      : S.mode==='history'
      ? `${S.recentLogs.length} รายการล่าสุด`
      : S.mode==='group'
      ? `${S.groups.length} คลาสกลุ่ม · สมาชิกรวม ${S.groups.reduce((sum,x)=>sum+Number(x.member_count??(x.members||[]).length??0),0)} คน`
      : 'ลงเวลาจากไฟล์รายชื่อ Google Meet';
    return '<div class="roll30 roll30-portrait"><div class="roll30-main"><b><i></i> '+esc(tutorLabel)+' &nbsp;/&nbsp; Studio</b><h1>'+(S.mode==='manual'?'สวัสดี '+esc(tutorLabel):heading)+'</h1><p class="roll30-sub">'+esc(subline)+'</p><div class="roll30-acts">'+
     (['manual','group'].includes(S.mode)?'<label class="roll30-date">'+icon('events')+esc(fmtThaiDate(day))+'<input id="rollDay30" type="date" max="'+todayBkk()+'" value="'+esc(day)+'" aria-label="เลือกวันที่ลงเวลา"></label>':'')+
     (S.students.length?'<button type="button" class="roll30-qbtn" id="ctHeroQuickLog">⚡ ลงเวลาด่วน'+(window.BioStudioPWA30?.badgeHtml?.('2026-12-30')||'')+'</button>':'')+
     '</div></div><div class="roll30-portrait-wrap"><img class="roll30-avatar" alt="'+esc(tutorLabel)+'" src="'+esc(photo.src)+'" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src=\''+esc(photo.fallback)+'\'"></div></div>'+
     '<nav class="switch30" aria-label="วิธีลงเวลา">'+sections.map(([id,label,pic])=>'<button type="button" data-ct-mode="'+id+'" aria-pressed="'+(S.mode===id)+'">'+icon(pic)+label+'</button>').join('')+'</nav>'+
     (S.isManager?'<button class="ct-btn line small" id="ctOpenTestLine" type="button" style="margin-bottom:10px">🧪 ทดสอบแจ้ง LINE</button>':'');
  }
  function studioRoster30(){
    const {icon}=window.BioCards30;
    const grid=root.querySelector('.ct-grid');
    if(!grid)return;
    grid.classList.add('roster30');
    grid.classList.toggle('picked30',!!currentStudent());
    const panel=grid.firstElementChild,menu=document.createElement('div');
    menu.className='rollTools30';
    const options=Array.from(panel.querySelectorAll('[data-st-filter]')).map(btn=>
      '<option value="'+btn.dataset.stFilter+'" '+(btn.dataset.stFilter===S.filter?'selected':'')+'>'+esc(btn.textContent.replace(/^[^ก-๙]+/u,''))+'</option>');
    menu.innerHTML='<h2>เลือกนักเรียน</h2><select aria-label="กรองนักเรียน">'+options.join('')+'</select><button type="button" aria-label="รีเฟรชรายชื่อ" id="ctRefreshAll">'+icon('refresh')+'</button>';
    panel.querySelector('.ct-filter-chips').remove();
    panel.querySelector('.ct-step-kicker').replaceWith(menu);
    menu.querySelector('select').onchange=e=>{S.filter=e.target.value;render()};
    panel.querySelector('.ct-search-wrap i').outerHTML=icon('search');
    panel.querySelector('#ctStudentSearch').placeholder='ค้นหาชื่อ ชื่อเล่น รหัส หรือคอร์ส';
    const students=new Map(S.students.map(x=>[String(x.id),x]));
    for(const item of panel.querySelectorAll('[data-pick-student]')){
      const row=students.get(item.dataset.pickStudent);
      if(row){
        const nameList=row.courses.map(c=>c.title||c.course_name||c.course||c.name).filter(x=>typeof x==='string');
        if(nameList.length)item.querySelector('.ct-pill').textContent=nameList.slice(0,2).join(' · ')+(nameList.length>2?' +'+(nameList.length-2):'');
      }
      item.insertAdjacentHTML('beforeend',icon('arrow'))
    }
    if(currentStudent()){
      const back=document.createElement('button');
      back.type='button';back.className='back30';back.textContent='← เลือกนักเรียนคนอื่น';
      back.onclick=()=>{S.selectedStudentId=S.selectedCourseId=S.selectedSlotId='';S.message='';render()};
      grid.lastElementChild.prepend(back);
    }
  }
  function render() {
    const studio30 = window.BIOARE_TUTOR_STUDIO_MODE && window.BioCards30;
    root.innerHTML = `
      ${studio30?studioHeader30():`<div class="ct-head-bar">
        <div>
          <small>${S.isManager ? 'BIOARE ECOSYSTEM · OWNER FULL ACCESS' : 'BIOARE TUTOR STUDIO · เฉพาะนักเรียนและคอร์สของฉัน'}</small>
          <h1>ลงเวลาเรียน &amp; นำเข้า Google Meet</h1>
          <p>${S.isManager ? 'เลือกนักเรียนก่อน → เลือกคอร์ส → เลือกวันเรียน (วันนี้ / ย้อนหลัง) หรือลากไฟล์ Google Meet มาลงเวลาทั้งห้องในคลิกเดียว' : 'ระบบแสดงเฉพาะนักเรียนและคอร์สในความดูแลของคุณ บันทึกเวลา นำเข้า Google Meet และส่งแจ้งเตือน LINE ในชื่อคุณได้ทันที'}</p>
        </div>
        <div class="ct-head-actions">
          ${S.students.length ? `<button type="button" class="ct-btn primary" id="ctHeroQuickLog">⚡ ลงเวลาด่วน</button>` : ''}
          ${S.isManager ? `<button type="button" class="ct-btn line" id="ctOpenTestLine">🧪 ทดสอบแจ้ง LINE</button>` : ''}
          <button type="button" class="ct-btn" id="ctRefreshAll">↻ รีเฟรชรายชื่อ</button>
        </div>
      </div>

      <div class="ct-mode-tabs" role="tablist">
        <button type="button" class="ct-mode-tab ${S.mode === 'manual' ? 'active' : ''}" data-ct-mode="manual">⚡ ลงเวลาเรียนรายคน</button>
        <button type="button" class="ct-mode-tab ${S.mode === 'group' ? 'active' : ''}" data-ct-mode="group">👥 เช็กชื่อคลาสกลุ่ม (ยกห้อง)${S.groups.length ? ` (${S.groups.length})` : ''}</button>
        <button type="button" class="ct-mode-tab ${S.mode === 'meet' ? 'active' : ''}" data-ct-mode="meet">📥 นำเข้าไฟล์ Google Meet${S.meetQueue.length ? ` (${S.meetQueue.length})` : ''}</button>
        <button type="button" class="ct-mode-tab ${S.mode === 'history' ? 'active' : ''}" data-ct-mode="history">📋 ประวัติลงเวลา (${S.recentLogs.length})</button>
      </div>

      `}${S.mode === 'manual' ? renderManualTab() : S.mode === 'group' ? renderGroupTab() : S.mode === 'meet' ? renderMeetTab() : renderHistoryTab()}
    `;
    if(studio30){
      if(S.mode==='manual')studioRoster30();
      root.querySelector('#rollDay30')?.addEventListener('change',e=>{
        if(!e.target.value||e.target.value>todayBkk())return render();
        if(S.mode==='group'){S.groupDay=e.target.value;loadGroups(true)}
        else {S.day=e.target.value;loadData(true)}
      });
    }
    root.inert = Boolean(S.saving || S.meetSaving || S.groupSaving || line35.busy);
    if(S.mode==='meet'){
      const draft=S.meetQueue[S.meetIndex];
      root.querySelectorAll('[data-meet-inc]').forEach(input=>{
        if(!draft?.people[input.dataset.meetInc]?.persisted)return;
        const row=input.closest('tr');
        row?.querySelectorAll('select,input,button').forEach(c=>c.disabled=true);
        if(row)row.cells[0].textContent='บันทึกแล้ว ✓';
      });
    }
    bindEvents();
  }

  function bindEvents() {
    root.querySelector('#ctHeroQuickLog')?.addEventListener('click', () => openQuickLogModal(S.selectedStudentId));
    root.querySelector('#ctOpenTestLine')?.addEventListener('click', () => openLineTestModal(S.selectedStudentId));
    root.querySelector('#ctRefreshAll')?.addEventListener('click', () => loadData(true));
    root.querySelectorAll('[data-ct-mode]').forEach((b) => {
      b.onclick = () => {
        S.mode = b.dataset.ctMode;
        if(S.mode==='history'){void refreshLine35();return}
        if (S.mode === 'group' && !S.groups.length && !S.groupLoading) loadGroups(true);
        else render();
      };
    });

    if (S.mode === 'group') {
      root.querySelector('#ctReloadGroups')?.addEventListener('click', () => loadGroups(true));
      root.querySelectorAll('[data-pick-group]').forEach((b) => {
        b.onclick = () => {
          S.selectedGroupId = b.dataset.pickGroup;
          S.groupMessage = '';
          const g = currentGroup();
          if (g) syncGroupSelectionDefaults(g);
          render();
        };
      });
      root.querySelectorAll('[data-grp-day]').forEach((b) => {
        b.onclick = () => {
          if (S.groupDay === b.dataset.grpDay) return;
          S.groupDay = b.dataset.grpDay;
          loadGroups(true);
        };
      });
      root.querySelector('#ctGroupDay')?.addEventListener('change', (e) => {
        if (e.target.value) { S.groupDay = e.target.value; loadGroups(true); }
      });
      root.querySelector('#ctGroupStart')?.addEventListener('change', (e) => { S.groupStart = e.target.value; });
      root.querySelector('#ctGroupEnd')?.addEventListener('change', (e) => { S.groupEnd = e.target.value; });
      root.querySelector('#ctGroupTopic')?.addEventListener('input', (e) => { S.groupTopic = e.target.value; });
      root.querySelector('#ctGroupNotifyChk')?.addEventListener('change', (e) => { S.groupNotifyLine = e.target.checked; });
      root.querySelector('#ctGroupNotifyChatChk')?.addEventListener('change', (e) => { S.groupNotifyChat = e.target.checked; });
      const g = currentGroup();
      if (g) {
        const entryMap = (S.groupEntries[g.id] = S.groupEntries[g.id] || {});
        root.querySelectorAll('[data-grp-inc]').forEach((chk) => {
          chk.onchange = () => {
            const sid = chk.dataset.grpInc;
            entryMap[sid] = { ...(entryMap[sid] || { status: 'present' }), include: chk.checked };
            render();
          };
        });
        root.querySelectorAll('[data-grp-st]').forEach((btn) => {
          btn.onclick = () => {
            const [sid, st] = btn.dataset.grpSt.split('|');
            entryMap[sid] = { include: true, status: st };
            render();
          };
        });
        root.querySelectorAll('[data-grp-all]').forEach((btn) => {
          btn.onclick = () => {
            const act = btn.dataset.grpAll;
            for (const m of g.members || []) {
              if (!m.enrollment_id) continue;
              if (act === 'present') entryMap[m.student_id] = { include: true, status: 'present' };
              else if (act === 'unlogged') entryMap[m.student_id] = { include: !m.logged_today, status: entryMap[m.student_id]?.status || 'present' };
              else if (act === 'none') entryMap[m.student_id] = { ...(entryMap[m.student_id] || { status: 'present' }), include: false };
            }
            render();
          };
        });
        root.querySelector('#ctSaveGroupBtn')?.addEventListener('click', saveGroupAttendance);
      }
    }

    if (S.mode === 'manual') {
      const searchEl = root.querySelector('#ctStudentSearch');
      if (searchEl) {
        searchEl.oninput = (e) => {
          const pos = e.target.selectionStart;
          S.search = e.target.value;
          render();
          const again = root.querySelector('#ctStudentSearch');
          if (again) { again.focus(); try { again.setSelectionRange(pos, pos); } catch {} }
        };
      }
      root.querySelectorAll('[data-st-filter]').forEach((b) => {
        b.onclick = () => { S.filter = b.dataset.stFilter; render(); };
      });
      root.querySelector('#ctMobileBackBtn')?.addEventListener('click', () => {
        S.selectedStudentId = S.selectedCourseId = S.selectedSlotId = '';
        S.message = '';
        render();
        root.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      root.querySelectorAll('[data-jump-to]').forEach((b) => {
        b.onclick = () => {
          const target = root.querySelector(b.dataset.jumpTo);
          target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        };
      });
      root.querySelectorAll('[data-quick-log-student]').forEach((b) => {
        b.onclick = (ev) => {
          ev.stopPropagation();
          openQuickLogModal(b.dataset.quickLogStudent);
        };
      });
      root.querySelectorAll('[data-pick-student]').forEach((b) => {
        b.onclick = () => {
          S.selectedStudentId = b.dataset.pickStudent;
          const st = currentStudent();
          S.selectedCourseId = st?.courses?.length === 1 ? st.courses[0].id : '';
          S.message = '';
          syncCourseDefaults();
          render();
          enrichSelectedCourse();
          if (window.innerWidth <= 960) {
            requestAnimationFrame(() => root.scrollIntoView({ behavior: 'smooth', block: 'start' }));
          }
        };
      });
      root.querySelectorAll('[data-pick-course]').forEach((b) => {
        b.onclick = () => {
          S.selectedCourseId = b.dataset.pickCourse;
          S.message = '';
          syncCourseDefaults();
          render();
          enrichSelectedCourse();
        };
      });
      root.querySelectorAll('[data-test-line-student]').forEach((b) => {
        b.onclick = () => openLineTestModal(b.dataset.testLineStudent);
      });
      root.querySelectorAll('[data-progress-report-student]').forEach((b) => {
        b.onclick = () => {
          window.BioGrowth30?.open?.('progress');
        };
      });
      root.querySelector('#ctToggleCutHist')?.addEventListener('click', () => {
        S.showCutHistory = !S.showCutHistory;
        render();
      });
      root.querySelector('#ctCutCycleBtn')?.addEventListener('click', async () => {
        const stObj = currentStudent();
        const curC = currentCourse();
        if (!stObj || !curC) return;
        const unbilled = getCourseSessions(stObj, curC).filter((x) => !x.billed && x.session_id);
        if (!unbilled.length) return;
        const cyc = buildCycleSummary(unbilled);
        if (!confirm(`ยืนยันตัดรอบบิล ${unbilled.length} คาบ (${fmt(cyc.totalHours)} ชม.) ของ ${stObj.name}?\n\nคาบเหล่านี้จะถูกซ่อนจากรอบใหม่ใน Manager/Studio แต่นักเรียนยังสามารถเข้าดูประวัติย้อนหลังได้ครบ 100% ครับ`)) return;
        try {
          const { error } = await db.rpc('bioare_cut_cycle30', {
            p: { op: 'cut', studentId: stObj.id, sessionIds: unbilled.map((x) => x.session_id), cycleLabel: cyc.periodLabel }
          });
          if (error) throw error;
          S.message = `✓ ตัดรอบเรียบร้อยแล้ว ${unbilled.length} คาบ (ซ่อนจากรอบใหม่ · เด็กยังดูย้อนหลังได้ครบ)`;
          S.messageTone = 'ok';
          await loadData(true);
        } catch (err) {
          S.message = err?.message || 'ตัดรอบไม่สำเร็จ (กรุณารัน PATCH-30.11 ใน Supabase ก่อน)';
          S.messageTone = 'err';
          render();
        }
      });
      root.querySelectorAll('[data-uncut-session]').forEach((b) => {
        b.onclick = async () => {
          const stObj = currentStudent();
          if (!stObj) return;
          try {
            const { error } = await db.rpc('bioare_cut_cycle30', {
              p: { op: 'uncut', studentId: stObj.id, sessionIds: [b.dataset.uncutSession] }
            });
            if (error) throw error;
            S.message = '↩ คืนคาบเรียนกลับมารอบปัจจุบันแล้ว';
            S.messageTone = 'ok';
            await loadData(true);
          } catch (err) {
            S.message = err?.message || 'คืนรอบไม่สำเร็จ';
            S.messageTone = 'err';
            render();
          }
        };
      });
      root.querySelectorAll('[data-qr-bill-student]').forEach((b) => {
        b.onclick = () => {
          const stObj = findStudent(b.dataset.qrBillStudent);
          const curC = currentCourse() || stObj?.courses?.[0] || null;
          if (!stObj || !window.BioParentQR) return;
          const used = Number(curC?.hours_used || 0);
          const rem = Number(curC?.remaining || 0);
          const allSess = getCourseSessions(stObj, curC);
          const unbilled = allSess.filter((x) => !x.billed);
          const activeSess = unbilled.length ? unbilled : allSess;
          const cyc = buildCycleSummary(activeSess);
          const detail = curC?.hourly
            ? `เรียนรายชั่วโมง · รอชำระ ${fmt(cyc.totalHours || used)} ชม.${cyc.count ? ` (${cyc.count} คาบ)` : ''}`
            : curC && !curC.unlimited && rem <= 4
            ? `ชั่วโมงเรียนคงเหลือ ${fmt(rem)} ชม. (แจ้งเติมชั่วโมง / ต่อคอร์ส)`
            : cyc.count
            ? `สรุปการเรียนรอบนี้ ${cyc.count} คาบ (${fmt(cyc.totalHours)} ชม.) · เหลือ ${fmt(rem)} ชม.`
            : 'แจ้งยอดชำระค่าเรียน';
          const rate = Number(curC?.hourly_rate || 200);
          const estAmount = curC?.hourly
            ? Math.max(rate, Math.round((cyc.totalHours || used || 1) * rate))
            : (PKG_EST_PRICE[curC?.package_code] || 1650);
          window.BioParentQR.open({
            studentId: stObj.id,
            enrollmentId: curC?.id || '',
            studentName: stObj.name + (stObj.nickname ? ' (' + stObj.nickname + ')' : ''),
            courseName: curC?.course || 'คอร์สเรียน BioAre',
            detail,
            periodLabel: cyc.periodLabel,
            sessions: activeSess,
            allSessions: allSess,
            isManager: S.isManager,
            hourly: Boolean(curC?.hourly),
            hourlyRate: rate,
            amount: estAmount,
            autoCreate: true
          });
        };
      });
      root.querySelectorAll('[data-set-day]').forEach((b) => {
        b.onclick = () => {
          if (S.day === b.dataset.setDay) return;
          S.day = b.dataset.setDay;
          loadData(true);
        };
      });
      root.querySelector('#ctDay')?.addEventListener('change', (e) => {
        if(e.target.value && e.target.checkValidity()){S.day=e.target.value;loadData(true)}else{e.target.value=S.day}
      });
      root.querySelectorAll('[data-pick-slot]').forEach((b) => {
        b.onclick = () => {
          S.selectedSlotId = b.dataset.pickSlot;
          const c = currentCourse();
          const sl = c?.slots?.find((x) => x.id === S.selectedSlotId);
          if (sl) { S.startTime = sl.start || S.startTime; S.endTime = sl.end || S.endTime; S.topic = sl.title || ''; }
          render();
        };
      });
      root.querySelector('#ctStartInput')?.addEventListener('input', (e) => { S.startTime = e.target.value; updateLiveSummary(); });
      root.querySelector('#ctEndInput')?.addEventListener('input', (e) => { S.endTime = e.target.value; updateLiveSummary(); });
      root.querySelector('#ctTopicInput')?.addEventListener('input', (e) => { S.topic = e.target.value; });
      root.querySelector('#ctNotifyChk')?.addEventListener('change', (e) => { S.notifyLine = e.target.checked; });
      root.querySelectorAll('[data-quick-dur]').forEach((b) => {
        b.onclick = () => {
          const mins = Number(b.dataset.quickDur || 90);
          if (window.AWT_MEET?.computeClockPair) {
            const pair = window.AWT_MEET.computeClockPair(S.startTime || '18:00', mins);
            S.startTime = pair.checkIn;
            S.endTime = pair.checkOut;
          }
          render();
        };
      });
      root.querySelectorAll('[data-set-status]').forEach((b) => {
        b.onclick = () => { S.status = b.dataset.setStatus; render(); };
      });
      root.querySelector('#ctManualForm')?.addEventListener('submit', saveManualAttendance);
    }

    if (S.mode === 'meet') {
      const dz = root.querySelector('#meetDropzone');
      const fi = root.querySelector('#meetFileInput');
      if (fi) fi.onchange = () => { if (fi.files?.length) handleMeetFiles(fi.files); fi.value = ''; };
      if (dz) {
        dz.ondragover = (e) => { e.preventDefault(); dz.classList.add('dragover'); };
        dz.ondragleave = () => dz.classList.remove('dragover');
        dz.ondrop = (e) => { e.preventDefault(); dz.classList.remove('dragover'); if (e.dataTransfer?.files?.length) handleMeetFiles(e.dataTransfer.files); };
      }
      root.querySelector('#loadSampleMeetBtn')?.addEventListener('click', async () => {
        if (!window.AWT_MEET) return;
        if (!S.students.length) await loadData(true);
        const sample = await window.AWT_MEET.createSampleMeetDraft({ students: S.students });
        sample.sampleOnly=true;sample.notifyLine=false;S.meetQueue.push(sample);
        S.meetIndex = S.meetQueue.length - 1;
        S.meetMessage = '🧪 โหลดไฟล์ตัวอย่าง Google Meet แล้ว — ลองปรับจับคู่นักเรียนหรือเวลาดูได้เลย';
        render();
      });
      const draft = S.meetQueue[S.meetIndex];
      if (draft) {
        root.querySelectorAll('[data-meet-tab]').forEach((b) => {
          b.onclick = () => { S.meetIndex = Number(b.dataset.meetTab); render(); };
        });
        root.querySelector('#meetBulkStudentSel')?.addEventListener('change', (e) => {
          S.meetBulkStudentId = e.target.value;
          const st = findStudent(S.meetBulkStudentId);
          S.meetBulkEnrollmentId = st?.courses?.length ? String(st.courses[0].id) : '';
          render();
        });
        root.querySelector('#meetBulkCourseSel')?.addEventListener('change', (e) => {
          S.meetBulkEnrollmentId = e.target.value;
          render();
        });
        root.querySelector('#meetBulkApplyBtn')?.addEventListener('click', () => {
          if (!S.meetBulkStudentId || !S.meetBulkEnrollmentId) return;
          const st = findStudent(S.meetBulkStudentId);
          const course = st?.courses?.find((c) => String(c.id) === String(S.meetBulkEnrollmentId));
          let touchedFiles = 0;
          let touchedRows = 0;
          S.meetQueue.forEach((q) => {
            if (q.saved) return;
            let fileHit = false;
            (q.people || []).forEach((p) => {
              if (p.isTutor || p.persisted) return;
              p.studentId = String(S.meetBulkStudentId);
              p.enrollmentId = String(S.meetBulkEnrollmentId);
              p.include = true;
              p.rememberAlias = true;
              touchedRows++;
              fileHit = true;
            });
            if (fileHit) touchedFiles++;
          });
          const label = [st?.name || 'นักเรียน', course?.course_label || course?.course_name || course?.title || course?.label || ''].filter(Boolean).join(' · ');
          S.meetMessage = `✓ จับคู่ “${label}” ให้ครบ ${touchedFiles} ไฟล์ (${touchedRows} รายการ) เรียบร้อยแล้ว — กดบันทึกได้เลย!`;
          render();
        });
        root.querySelector('#meetSyncAllChk')?.addEventListener('change', (e) => { S.meetSyncAll = e.target.checked; });
        root.querySelector('#clearMeetBtn')?.addEventListener('click', () => { S.meetQueue = []; S.meetIndex = 0; S.meetMessage = ''; render(); });
        root.querySelector('#toggleMeetTutorsBtn')?.addEventListener('click', () => { draft.showTutors = !draft.showTutors; render(); });
        root.querySelector('#meetTodayBtn')?.addEventListener('click', () => { draft.lessonDate = todayBkk(); draft.dateSource = 'today'; render(); });

        root.querySelectorAll('[data-meet-field]').forEach((el) => {
          const f = el.dataset.meetField;
          const handler = () => {
            if (el.type === 'checkbox') draft[f] = el.checked;
            else draft[f] = el.value;
            if ((f === 'classStart' || f === 'classEnd') && window.AWT_MEET) {
              const a = window.AWT_MEET.parseTimeCell(draft.classStart);
              const b = window.AWT_MEET.parseTimeCell(draft.classEnd);
              if (a && b) {
                const [ah, am] = a.split(':').map(Number);
                const [bh, bm] = b.split(':').map(Number);
                const diff = bh * 60 + bm - (ah * 60 + am);
                if (diff > 0) { draft.classMinutes = diff; draft._manualClassClock = true; }
              }
            }
            if (f !== 'topic') render();
          };
          el.addEventListener(f === 'topic' ? 'input' : 'change', handler);
        });

        root.querySelectorAll('[data-meet-inc]').forEach((el) => {
          el.onchange = () => { draft.people[Number(el.dataset.meetInc)].include = el.checked; render(); };
        });
        root.querySelectorAll('[data-meet-rem]').forEach((el) => {
          el.onchange = () => { draft.people[Number(el.dataset.meetRem)].rememberAlias = el.checked; };
        });
        root.querySelectorAll('[data-meet-student]').forEach((el) => {
          el.onchange = () => {
            const row = draft.people[Number(el.dataset.meetStudent)];
            row.studentId = el.value;
            const st = findStudent(row.studentId);
            row.enrollmentId = st?.courses?.length === 1 ? st.courses[0].id : '';
            row.include = Boolean(row.enrollmentId);
            row.rememberAlias = Boolean(row.enrollmentId);
            syncMeetParticipantAcrossQueue(draft, row);
            render();
          };
        });
        root.querySelectorAll('[data-meet-course]').forEach((el) => {
          el.onchange = () => {
            const row = draft.people[Number(el.dataset.meetCourse)];
            row.enrollmentId = el.value;
            row.include = Boolean(row.enrollmentId);
            row.rememberAlias = Boolean(row.enrollmentId);
            syncMeetParticipantAcrossQueue(draft, row);
            render();
          };
        });
        root.querySelectorAll('[data-meet-min]').forEach((el) => {
          el.onchange = () => {
            const row = draft.people[Number(el.dataset.meetMin)];
            const v = Number(el.value);
            row.manualMinutes = Number.isFinite(v) && v >= 5 ? Math.round(v) : null;
            render();
          };
        });
        root.querySelectorAll('[data-meet-round]').forEach((b) => {
          b.onclick = () => {
            draft.rounding = b.dataset.meetRound;
            draft.people.forEach((p) => { p.manualMinutes = null; });
            window.AWT_MEET?.syncDraftClock(draft);
            render();
          };
        });
        root.querySelectorAll('[data-meet-basis]').forEach((b) => {
          b.onclick = () => {
            draft.basis = b.dataset.meetBasis;
            draft.people.forEach((p) => { p.manualMinutes = null; });
            window.AWT_MEET?.syncDraftClock(draft);
            render();
          };
        });
        root.querySelectorAll('[data-meet-snap]').forEach((b) => {
          b.onclick = () => {
            const targetTotal = Number(b.dataset.meetSnap || 0);
            if (!targetTotal || !window.AWT_MEET) return;
            const perFile = Math.max(15, Math.round(targetTotal / S.meetQueue.length));
            S.meetQueue.forEach((q) => {
              const pair = window.AWT_MEET.computeClockPair(q.classStart || '18:00', perFile);
              q.classStart = pair.checkIn;
              q.classEnd = pair.checkOut;
              q.classMinutes = pair.minutes;
              q._manualClassClock = true;
              q.people.forEach((p) => { p.manualMinutes = null; });
            });
            render();
          };
        });
        root.querySelector('#saveMeetBtn')?.addEventListener('click', () => saveMeetDraft(S.meetIndex));
        root.querySelector('#saveAllMeetBtn')?.addEventListener('click', saveAllMeetDrafts);
      }
    }

    if (S.mode === 'history') {
      bindLine35();
      const hs = root.querySelector('#ctHistSearch');
      if (hs) {
        hs.oninput = (e) => {
          const pos = e.target.selectionStart;
          S.histSearch = e.target.value;
          render();
          const again = root.querySelector('#ctHistSearch');
          if (again) { again.focus(); try { again.setSelectionRange(pos, pos); } catch {} }
        };
      }
      root.querySelectorAll('[data-hist-filter]').forEach((b) => {
        b.onclick = () => { S.histFilter = b.dataset.histFilter;if(S.histFilter==='today'){line35.day=todayBkk();void refreshLine35()}else render(); };
      });
      root.querySelectorAll('[data-hist-edit]').forEach((b) => {
        b.onclick = async () => {
          const [sid, stid, oldH] = b.dataset.histEdit.split('|');
          const next = prompt(`แก้จำนวนชั่วโมงที่บันทึก (เดิม ${oldH} ชม.):`, oldH);
          if (next === null) return;
          const num = Number(next);
          if (!Number.isFinite(num) || num < 0 || num > 24) return alert('กรุณากรอกชั่วโมงระหว่าง 0 ถึง 24');
          const reason = prompt('เหตุผลที่แก้ชั่วโมง (ไม่บังคับ):', 'ลงเวลาผิด') || '';
          try {
            const { error } = await db.rpc('bioare_mgr_attendance_action20', {
              p_session_id: sid, p_student_id: stid, p_action: 'update_hours', p_hours: num, p_reason: reason
            });
            if(error?.code==='PGRST202' && /bioare_quiet/.test(error.message||''))throw Error('กรุณาติดตั้ง BIOARE_21_8_1.sql เพื่อบันทึกแบบไม่แจ้ง LINE');
        if (error) throw error;
            if (window.Swal?.fire) Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: `แก้เป็น ${num} ชม. และปรับยอดคืนแล้ว`, showConfirmButton: false, timer: 2400 });
            await loadData(true);
          } catch (e) { alert(e?.message || 'แก้ชั่วโมงไม่สำเร็จ (กรุณารัน BIOARE_20_5_BACKOFFICE.sql)'); }
        };
      });
      root.querySelectorAll('[data-hist-del]').forEach((b) => {
        b.onclick = async () => {
          const [sid, stid, oldH, sname] = b.dataset.histDel.split('|');
          if (!confirm(`ยืนยันลบรายการลงเวลาของ ${sname}?\nระบบจะคืนชั่วโมง +${oldH} ชม. กลับเข้าคอร์สให้อัตโนมัติ`)) return;
          try {
            const { error } = await db.rpc('bioare_mgr_attendance_action20', {
              p_session_id: sid, p_student_id: stid, p_action: 'delete', p_reason: 'ลบคาบลงเวลาผิด'
            });
            if(error?.code==='PGRST202' && /bioare_quiet/.test(error.message||''))throw Error('กรุณาติดตั้ง BIOARE_21_8_1.sql เพื่อบันทึกแบบไม่แจ้ง LINE');
        if (error) throw error;
            if (window.Swal?.fire) Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: `ลบคาบและคืน +${oldH} ชม. แล้ว`, showConfirmButton: false, timer: 2400 });
            await loadData(true);
          } catch (e) { alert(e?.message || 'ลบไม่สำเร็จ (กรุณารัน BIOARE_20_5_BACKOFFICE.sql)'); }
        };
      });
    }
  }

  function updateLiveSummary() {
    const box = root.querySelector('#ctSummaryLive');
    const submitBtn = root.querySelector('#ctManualForm button[type=submit]');
    const v = calcManualValidation();
    if (box) {
      box.textContent = v.text;
      box.className = `ct-summary-box ${v.ok ? '' : 'error'}`;
    }
    if (submitBtn) submitBtn.disabled = S.saving || !v.ok;
  }

  // Public helper so Student 360° or Dashboard can jump straight to a student or Meet tab
  window.BioClassTime = {
    openStudent(studentId) {
      document.querySelector('.nav[data-section="classtime"]')?.click();
      S.mode = 'manual';
      S.selectedStudentId = studentId || '';
      const pick = () => {
        const st = findStudent(studentId);
        if (st) {
          S.selectedCourseId = st.courses?.length === 1 ? st.courses[0].id : '';
          syncCourseDefaults();
          render();
          enrichSelectedCourse();
        }
      };
      if (S.students.length) pick();
      else loadData(false).then(pick);
    },
    openMeet() {
      document.querySelector('.nav[data-section="classtime"]')?.click();
      S.mode = 'meet';
      if (!S.students.length) loadData(true);
      else render();
    },
    openGroup() {
      document.querySelector('.nav[data-section="classtime"]')?.click();
      S.mode = 'group';
      loadGroups(true);
    },
    openTestLine: (...args)=>S.isManager && openLineTestModal(...args),
    reload() {
      if (!S.day) S.day = todayBkk();
      return loadData(true);
    }
  };

  document.querySelector('.nav[data-section="classtime"]')?.addEventListener('click', () => {
    if (!S.day) S.day = todayBkk();
    loadData(true);
  });

  db.auth.onAuthStateChange((evt) => {
    if (evt === 'SIGNED_OUT') {
      if(activeBatch36){activeBatch36.stop=true;activeBatch36.dialog.close();activeBatch36=null}
      ++loadEpoch;
      ++line35.seq;Object.assign(line35,{day:'',rows:null,note:'',error:'',loading:false,busy:false});
      S.students = [];
      S.recentLogs = [];
      S.selectedStudentId = '';
      S.selectedCourseId = '';
      S.meetQueue = [];
      S.message = '';
      render();
    }
  });

  render();
})();
