'use strict';
(()=>{
  const el=id=>document.getElementById(id);
  const grid=el('dayGrid');
  if(!grid)return;
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const slugOf=(name,knownSlug)=>{
    if(knownSlug&&['ar','tor','tong','emmy'].includes(knownSlug))return knownSlug;
    const n=String(name||'').replace(/\s+/g,'');
    if(/พี่อาร์|สุธาวริน/.test(n))return 'ar';
    if(/พี่ต่อ|กิตติศักดิ์/.test(n))return 'tor';
    if(/พี่ต้อง|ปราการ/.test(n))return 'tong';
    if(/พี่เอ[็็]?มมี่|กีรติยาพร/.test(n))return 'emmy';
    return knownSlug||'';
  };
  const photoOf=(slug,imgUrl)=>{
    if(window.BioCards30?.resolveTutorPhoto)return window.BioCards30.resolveTutorPhoto(imgUrl,slug,'./');
    const mito='website/assets/mito.svg';
    const local=slug==='ar'?'website/assets/ar-profile.webp':['tor','emmy','tong'].includes(slug)?'website/portraits/'+slug+'.webp':mito;
    const raw=String(imgUrl||'').trim();
    if(raw&&/^https:\/\//i.test(raw)&&!/pic\.in\.th/i.test(raw)){
      try{
        const u=new URL(raw);
        if(u.hostname.toLowerCase()==='drive.google.com'){
          const m=u.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
          const id=(m&&m[1])||u.searchParams.get('id')||'';
          if(id)return {src:'https://drive.google.com/thumbnail?id='+encodeURIComponent(id)+'&sz=w200',fallback:local};
        }
      }catch{}
      return {src:raw,fallback:local};
    }
    return {src:local,fallback:mito};
  };
  const profileUrlOf=(slug,id)=>slug==='ar'?'./AreWarin/':['tor','emmy','tong'].includes(slug)?'./team/'+slug+'/':'./team/profile.html?'+(slug?'slug='+encodeURIComponent(slug):'id='+encodeURIComponent(id));

  const date=(y,m,d)=>new Date(Date.UTC(y,m,d));
  const day=86400000;
  const format=(d,opts)=>d.toLocaleDateString('th-TH',{...opts,timeZone:'UTC'});
  const full=d=>format(d,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  const clock=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Bangkok',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  function bangkok(){
    const parts=Object.fromEntries(clock.formatToParts(new Date()).map(p=>[p.type,p.value]));
    return {today:date(+parts.year,+parts.month-1,+parts.day),time:parts.hour+':'+parts.minute};
  }

  let now=bangkok(),selected=now.today,tutors=[],records=[],activeTutor='all',state='loading',pending=false;

  function filteredRecords(){
    return activeTutor==='all'?records:records.filter(r=>String(r.tutor_id)===String(activeTutor));
  }

  function availableGroups(d){
    const weekday=d.getUTCDay()||7;
    const matched=filteredRecords().filter(r=>Number(r.weekday)===weekday &&
      (+d>+now.today || (+d===+now.today && String(r.start_time).slice(0,5)>now.time)));
    const byTutor=new Map();
    for(const r of matched){
      const tid=String(r.tutor_id);
      if(!byTutor.has(tid))byTutor.set(tid,new Set());
      byTutor.get(tid).add(String(r.start_time).slice(0,5)+'–'+String(r.end_time).slice(0,5));
    }
    const groups=[];
    for(const t of tutors){
      const set=byTutor.get(String(t.id));
      if(!set||!set.size)continue;
      groups.push({tutor:t,slots:[...set].sort()});
    }
    return groups;
  }

  function countSlots(d){
    return availableGroups(d).reduce((sum,g)=>sum+g.slots.length,0);
  }

  function renderTabs(){
    const tabHost=el('calTutorTabs');
    if(!tabHost)return;
    if(!tutors.length){tabHost.innerHTML='';return}
    tabHost.innerHTML=
      '<button type="button" class="cal-tbtn30" role="tab" data-cal-tutor="all" aria-selected="'+(activeTutor==='all')+'">ติวเตอร์ทุกท่าน <small>'+tutors.length+'</small></button>'+
      tutors.map(t=>{
        const sl=slugOf(t.display_name,t.slug);
        const ph=photoOf(sl,t.image_url);
        const cnt=new Set(records.filter(r=>String(r.tutor_id)===String(t.id)).map(r=>r.weekday+'|'+r.start_time)).size;
        return '<button type="button" class="cal-tbtn30" role="tab" data-cal-tutor="'+esc(t.id)+'" aria-selected="'+(String(activeTutor)===String(t.id))+'"><img src="'+esc(ph.src)+'" alt="" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src=\''+esc(ph.fallback)+'\'"><span>'+esc(t.display_name)+'</span>'+(cnt?'<small>'+cnt+'</small>':'')+'</button>';
      }).join('');
    tabHost.querySelectorAll('[data-cal-tutor]').forEach(btn=>{
      btn.onclick=()=>{
        activeTutor=btn.dataset.calTutor;
        if(!countSlots(selected)){
          for(let i=0;i<=7;i++){
            const next=new Date(+now.today+day*i);
            if(countSlots(next)){selected=next;break}
          }
        }
        render();
      };
    });
  }

  function render(){
    renderTabs();
    const year=selected.getUTCFullYear(),month=selected.getUTCMonth(),first=date(year,month,1);
    const focus=grid.contains(document.activeElement);
    el('monthName').textContent=format(selected,{month:'long',year:'numeric'});
    el('prevMonth').disabled=first<=now.today;
    grid.replaceChildren();
    for(let i=0;i<(first.getUTCDay()+6)%7;i++)grid.append(document.createElement('span'));
    for(let n=1;n<=date(year,month+1,0).getUTCDate();n++){
      const d=date(year,month,n),count=countSlots(d);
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
    if(focus)grid.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});

    const groups=availableGroups(selected);
    const totalSlots=groups.reduce((s,g)=>s+g.slots.length,0);
    const pickedTutor=activeTutor==='all'?null:tutors.find(t=>String(t.id)===String(activeTutor));
    el('calendar').classList.toggle('no-slots',!totalSlots);
    el('pickedDay').textContent=format(selected,{weekday:'long',day:'numeric',month:'short'});
    const kicker=el('calendar').querySelector('.agenda-kicker');
    if(kicker)kicker.textContent=pickedTutor?'รอบว่างของ'+pickedTutor.display_name:'รอบเรียนสดที่ว่างทุกท่าน';

    el('slotStatus').textContent=
      state==='loading'?'กำลังโหลดตาราง…':
      state==='error'?'โหลดตารางไม่ได้ กรุณาลองอัปเดตอีกครั้ง':
      totalSlots?(pickedTutor?'ว่าง '+totalSlots+' รอบ':'ว่างรวม '+totalSlots+' รอบ จาก '+groups.length+' ติวเตอร์'):
      filteredRecords().length?'ไม่มีรอบว่างในวันที่เลือก':'ยังไม่มีรอบว่างในตาราง';

    const nextOpen=el('nextOpen');
    nextOpen.hidden=true;
    if(!totalSlots&&state==='ready'&&filteredRecords().length){
      for(let i=1;i<=7;i++){
        const next=new Date(+selected+day*i);
        if(!countSlots(next))continue;
        nextOpen.textContent='ดูรอบว่าง '+format(next,{day:'numeric',month:'short'})+' →';
        nextOpen.hidden=false;
        nextOpen.onclick=()=>{selected=next;render();el('pickedDay').tabIndex=-1;el('pickedDay').focus({preventScroll:true})};
        break;
      }
    }

    const listEl=el('slotList');
    if(activeTutor==='all'){
      listEl.classList.add('is-grouped30');
      listEl.innerHTML=groups.map(g=>{
        const sl=slugOf(g.tutor.display_name,g.tutor.slug),ph=photoOf(sl,g.tutor.image_url),prof=profileUrlOf(sl,g.tutor.id);
        const imgTag='<img src="'+esc(ph.src)+'" alt="" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src=\''+esc(ph.fallback)+'\'">';
        const head=prof
          ?'<a class="cal-grp-head30" href="'+esc(prof)+'">'+imgTag+'<b>'+esc(g.tutor.display_name)+'</b><span>โปรไฟล์ ↗</span></a>'
          :'<div class="cal-grp-head30">'+imgTag+'<b>'+esc(g.tutor.display_name)+'</b></div>';
        return '<li class="cal-grp30">'+head+'<div class="cal-grp-times30">'+g.slots.map(t=>'<span>'+esc(t)+'</span>').join('')+'</div></li>';
      }).join('');
    }else{
      listEl.classList.remove('is-grouped30');
      const flat=groups[0]?.slots||[];
      listEl.innerHTML=flat.map(slot=>'<li>'+esc(slot)+'</li>').join('');
    }

    const cta=el('calendar').querySelector('.day-agenda .primary');
    if(cta){
      cta.href='./register/index.html?return=enroll';
      cta.innerHTML=(pickedTutor?'สมัครเรียนกับ'+esc(pickedTutor.display_name):'สมัครเรียนสด')+' <svg><use href="#arrow"/></svg>';
    }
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

  async function loadSchedule(){
    const sb=window.AreWarinAPI?.sb;
    if(sb){
      let people=[];
      const teamRes=await sb.rpc('bioare_team_directory30').then(x=>x,()=>({error:true}));
      if(!teamRes.error&&Array.isArray(teamRes.data)&&teamRes.data.length){
        people=teamRes.data.map(t=>({id:t.id,slug:t.slug||'',display_name:t.name,image_url:t.image_url||'',sort_order:t.sort_order??100}));
      }else{
        const tRes=await sb.from('tutors').select('id,display_name,image_url,sort_order,active').eq('active',true).order('sort_order',{ascending:true});
        if(tRes.error)throw tRes.error;
        people=(tRes.data||[]).filter(t=>t.active!==false);
      }
      const ids=people.map(p=>p.id);
      const sRes=ids.length?await sb.rpc('get_public_schedule',{p_tutor_ids:ids}):{data:[]};
      if(sRes.error)throw sRes.error;
      return {people,rows:Array.isArray(sRes.data)?sRes.data:[]};
    }
    const cfg=window.AREWARIN_CONFIG;
    const query=async(endpoint,data)=>{
      const result=await fetch(cfg.SUPABASE_URL+'/rest/v1/'+endpoint,{
        headers:{apikey:cfg.SUPABASE_ANON_KEY,'Content-Type':'application/json'},
        cache:'no-store',...(data?{method:'POST',body:JSON.stringify(data)}:{})
      });
      if(!result.ok)throw Error('schedule unavailable');
      return result.json();
    };
    const people=await query('tutors?select=id,display_name,image_url,sort_order&active=eq.true&order=sort_order.asc');
    const rows=people.length?await query('rpc/get_public_schedule',{p_tutor_ids:people.map(p=>p.id)}):[];
    return {people,rows};
  }

  async function refresh(){
    if(pending)return;
    pending=true;
    el('reloadSlots').disabled=true;
    el('reloadSlots').textContent='กำลังอัปเดต…';
    try{
      const {people,rows}=await loadSchedule();
      const firstLoad=state==='loading';
      tutors=people;
      const validIds=new Set(people.map(p=>String(p.id)));
      records=rows.filter(r=>validIds.has(String(r.tutor_id))&&r.status==='available'&&Number(r.remaining_seats)>0&&r.start_time&&r.end_time);
      state='ready';
      if(firstLoad&&+selected===+now.today&&!countSlots(selected)){
        for(let i=1;i<=7;i++){
          const next=new Date(+now.today+day*i);
          if(countSlots(next)){selected=next;break}
        }
      }
    }catch{
      state='error';records=[];
    }finally{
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
