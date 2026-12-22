'use strict';
(()=>{
  const el=id=>document.getElementById(id);
  const grid=el('dayGrid');
  const date=(y,m,d)=>new Date(Date.UTC(y,m,d));
  const day=86400000;
  const format=(d,opts)=>d.toLocaleDateString('th-TH',{...opts,timeZone:'UTC'});
  const full=d=>format(d,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  const clock=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Bangkok',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  function bangkok(){
    const parts=Object.fromEntries(clock.formatToParts(new Date()).map(p=>[p.type,p.value]));
    return {today:date(+parts.year,+parts.month-1,+parts.day),time:parts.hour+':'+parts.minute};
  }
  let now=bangkok(),selected=now.today,records=[],state='loading',pending=false;
  function available(d){
    const weekday=d.getUTCDay()||7;
    return [...new Set(records.filter(r=>Number(r.weekday)===weekday &&
      (+d>+now.today || (+d===+now.today && r.start_time.slice(0,5)>now.time)))
      .map(r=>r.start_time.slice(0,5)+'–'+r.end_time.slice(0,5)))].sort();
  }
  function render(){
    const year=selected.getUTCFullYear(),month=selected.getUTCMonth(),first=date(year,month,1);
    const focus=grid.contains(document.activeElement);
    el('monthName').textContent=format(selected,{month:'long',year:'numeric'});
    el('prevMonth').disabled=first<=now.today;
    grid.replaceChildren();
    for(let i=0;i<(first.getUTCDay()+6)%7;i++)grid.append(document.createElement('span'));
    for(let n=1;n<=date(year,month+1,0).getUTCDate();n++){
      const d=date(year,month,n),count=available(d).length;
      const btn=document.createElement('button');
      btn.textContent=n;
      btn.disabled=d<now.today;
      btn.setAttribute('aria-pressed',String(+d===+selected));
      btn.setAttribute('aria-label',full(d)+(count?' ว่าง '+count+' รอบ':''));
      if(count)btn.className='has-slots';
      if(+d===+now.today)btn.setAttribute('aria-current','date');
      btn.onclick=()=>{selected=d;render()};
      grid.append(btn);
    }
    if(focus)grid.querySelector('[aria-pressed=true]').focus({preventScroll:true});
    const slots=available(selected);
    el('calendar').classList.toggle('no-slots',!slots.length);
    el('pickedDay').textContent=format(selected,{weekday:'long',day:'numeric',month:'short'});
    el('slotStatus').textContent=state==='loading'?'กำลังโหลดตาราง…':state==='error'?'โหลดตารางไม่ได้ กรุณาลองอัปเดตอีกครั้ง':
      slots.length?'ว่าง '+slots.length+' รอบ':records.length?'ไม่มีรอบว่างในวันที่เลือก':'ยังไม่มีรอบว่างในตาราง';
    const nextOpen=el('nextOpen');
    nextOpen.hidden=true;
    if(!slots.length&&state==='ready'&&records.length){
      for(let i=1;i<=7;i++){
        const next=new Date(+selected+day*i);
        if(!available(next).length)continue;
        nextOpen.textContent='ดูรอบว่าง '+format(next,{day:'numeric',month:'short'})+' →';
        nextOpen.hidden=false;
        nextOpen.onclick=()=>{selected=next;render();el('pickedDay').tabIndex=-1;el('pickedDay').focus({preventScroll:true})};
        break;
      }
    }
    el('slotList').replaceChildren(...slots.map(slot=>{
      const li=document.createElement('li');
      li.textContent=slot;
      return li;
    }));
  }
  function changeMonth(diff){
    const first=date(selected.getUTCFullYear(),selected.getUTCMonth()+diff,1);
    selected=first<now.today?now.today:first;render();
  }
  el('prevMonth').onclick=()=>changeMonth(-1);
  el('nextMonth').onclick=()=>changeMonth(1);
  el('goToday').onclick=()=>{now=bangkok();selected=now.today;render()};
  grid.addEventListener('keydown',e=>{
    const step={ArrowRight:1,ArrowLeft:-1,ArrowDown:7,ArrowUp:-7}[e.key];
    if(!step)return;
    e.preventDefault();
    const d=date(selected.getUTCFullYear(),selected.getUTCMonth(),+e.target.textContent+step);
    if(d>=now.today){selected=d;render()}
  });
  async function refresh(){
    if(pending)return;
    pending=true;
    el('reloadSlots').disabled=true;
    el('reloadSlots').textContent='กำลังอัปเดต…';
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);
    try{
      const cfg=window.AREWARIN_CONFIG;
      async function query(endpoint,data){
        const result=await fetch(cfg.SUPABASE_URL+'/rest/v1/'+endpoint,{
          headers:{apikey:cfg.SUPABASE_ANON_KEY,'Content-Type':'application/json'},
          signal:controller.signal,cache:'no-store',
          ...(data?{method:'POST',body:JSON.stringify(data)}:{})
        });
        if(!result.ok)throw Error('schedule unavailable');
        return result.json();
      }
      const people=await query('tutors?select=id,display_name&active=eq.true');
      const name=window.bioAreContent.teachers.find(t=>t.active&&t.id==='ar')?.name;
      const ar=people.find(t=>t.display_name===name);
      const rows=ar?await query('rpc/get_public_schedule',{p_tutor_ids:[ar.id]}):[];
      const firstLoad=state==='loading';
      records=rows.filter(r=>r.tutor_id===ar.id&&r.status==='available'&&Number(r.remaining_seats)>0&&r.start_time&&r.end_time);
      state='ready';
      if(firstLoad&&+selected===+now.today&&!available(selected).length){
        for(let i=1;i<=7;i++){
          const next=new Date(+now.today+day*i);
          if(available(next).length){selected=next;break}
        }
      }
    }catch{
      state='error';records=[];
    }finally{
      clearTimeout(timeout);
      pending=false;now=bangkok();
      if(selected<now.today)selected=now.today;
      el('reloadSlots').disabled=false;
      el('reloadSlots').textContent=state==='error'?'ลองอีกครั้ง ↻':'อัปเดตตาราง ↻';
      render();
    }
  }
  el('reloadSlots').onclick=refresh;
  render();
  let visible=false;
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    if(visible)refresh();
  },{rootMargin:'400px'}).observe(el('calendar'));
  const update=()=>{if(visible&&!document.hidden)refresh()};
  setInterval(update,60000);
  window.addEventListener('focus',update);
})();
