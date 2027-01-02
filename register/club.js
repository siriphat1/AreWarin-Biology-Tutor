'use strict';
window.BioClub=(()=>{
  const el=id=>document.getElementById(id);
  const make=(tag,text)=>{const node=document.createElement(tag);node.textContent=text;return node};
  const pick=(...values)=>values.map(v=>typeof v==='string'?v.trim():'').find(v=>v&&!['สมาชิก BioAre','นักเรียน','-','สมาชิก'].includes(v))||'';
  const full=s=>pick([s.first_name,s.last_name].filter(Boolean).join(' '),s.full_name,s.fullname,s.student_name,s.display_name,s.name);
  const defaultAvatar='../website/assets/welcome.webp';
  function resolveAvatar(raw){
    const s=String(raw||'').trim();
    if(!/^https:\/\//i.test(s))return '';
    try{
      const u=new URL(s);
      if(u.hostname.toLowerCase()==='drive.google.com'){
        const m=u.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
        const id=(m&&m[1])||u.searchParams.get('id')||'';
        if(id)return 'https://drive.google.com/thumbnail?id='+encodeURIComponent(id)+'&sz=w400';
      }
    }catch{}
    return s;
  }
  function getStoredAvatar(uid){
    if(!uid)return '';
    try{return String(localStorage.getItem('bioare_avatar30_'+uid)||'').trim()}catch{return ''}
  }
  function setStoredAvatar(uid,url){
    if(!uid)return;
    try{
      if(url)localStorage.setItem('bioare_avatar30_'+uid,url);
      else localStorage.removeItem('bioare_avatar30_'+uid);
    }catch{}
  }
  function pickAvatar(user,data){
    const m=user?.user_metadata||{},s=data?.student||{},p=data?.application_profile||{};
    return String(
      m.avatar_url||s.avatar_url||p.avatar_url||
      m.picture||s.photo_url||s.picture||p.photo_url||
      getStoredAvatar(user?.id)||''
    ).trim();
  }
  function identity(user,data){
    const m=user.user_metadata||{},s=data?.student||{},p=data?.application_profile||{};
    const legal=pick(full(s),full(p));
    const avatar=pickAvatar(user,data);
    return {name:pick(m.card_name,legal,full(m),s.nickname,m.nickname),nickname:pick(m.nickname,s.nickname,p.nickname),legal,avatar};
  }
  function draw(person,linked){
    const {name,nickname,avatar}=person;
    const preferred=nickname||name.split(/\s+/)[0];
    el('myName').textContent=preferred?'สวัสดี '+preferred:'ยินดีต้อนรับ';
    const artBox=document.querySelector('#hello .profile-art');
    const artImg=artBox?.querySelector('img');
    if(artBox&&!artBox.dataset.en30Click){
      artBox.dataset.en30Click='1';
      artBox.title='แตะเพื่อเปลี่ยนภาพโปรไฟล์';
      artBox.style.cursor='pointer';
      artBox.onclick=()=>el('editName')?.click();
    }
    if(artImg){
      const src=resolveAvatar(avatar);
      artImg.referrerPolicy='no-referrer';
      artImg.onerror=()=>{artImg.onerror=null;artImg.src=defaultAvatar;artImg.classList.remove('has-avatar30')};
      if(src){artImg.src=src;artImg.classList.add('has-avatar30')}
      else{artImg.src=defaultAvatar;artImg.classList.remove('has-avatar30')}
    }
    document.querySelector('#intro>p').textContent=name?(linked?'บัตรนักเรียนของฉัน':'บัตรสมาชิกของฉัน'):'เพิ่มชื่อเพื่อให้บัตรและใบสมัครแสดงชื่อของเรา';
    el('holder').textContent=name||'เพิ่มชื่อบนบัตร';
    el('holder').style.fontSize=name.length>38?'3.3cqw':name.length>23?'4.55cqw':'';
    el('print').disabled=!name;
    el('editName').lastChild.textContent=name?' แก้ไขโปรไฟล์':' เพิ่มชื่อบนบัตร';
  }
  let avatarTipTimer=null,avatarTipAutoHide=null;
  function showAvatarReminderToast(){
    let toast=el('avatarTipToast30');
    if(!toast){
      toast=document.createElement('div');
      toast.id='avatarTipToast30';
      toast.className='avatarTipToast30';
      toast.setAttribute('role','status');
      toast.setAttribute('aria-live','polite');
      document.body.appendChild(toast);
    }
    toast.innerHTML=
      '<img src="../website/assets/welcome.webp" alt="น้อง Mito">'+
      '<div class="att30-body">'+
        '<span class="att30-kicker">น้อง Mito บอกไว้เผื่ออยากเปลี่ยนทีหลัง ✨</span>'+
        '<p class="att30-text" id="avatarTipType30"></p>'+
        '<div class="att30-actions">'+
          '<button type="button" class="att30-btn-edit" id="att30OpenEdit">เปลี่ยนเลยตอนนี้</button>'+
          '<button type="button" class="att30-btn-ok" id="att30Close">รับทราบครับ</button>'+
        '</div>'+
      '</div>'+
      '<button type="button" class="att30-x" id="att30X" aria-label="ปิด">×</button>';
    toast.hidden=false;
    requestAnimationFrame(()=>toast.classList.add('show'));
    const closeToast=()=>{
      clearInterval(avatarTipTimer);clearTimeout(avatarTipAutoHide);
      toast.classList.remove('show');
      setTimeout(()=>{if(!toast.classList.contains('show'))toast.hidden=true},260);
    };
    el('att30Close').onclick=closeToast;
    el('att30X').onclick=closeToast;
    el('att30OpenEdit').onclick=()=>{closeToast();el('editName')?.click()};
    const typeTarget=el('avatarTipType30');
    const msg='น้องสามารถเปลี่ยนภาพโปรไฟล์ได้ตลอดเลยนะครับ กดที่ปุ่ม “บัตรของฉัน → แก้ไขโปรไฟล์” หรือแตะที่รูปโปรไฟล์วงกลมด้านบนได้เลย!';
    clearInterval(avatarTipTimer);
    clearTimeout(avatarTipAutoHide);
    typeTarget.innerHTML='<span class="att30-t"></span><span class="att30-caret" aria-hidden="true"></span>';
    const span=typeTarget.querySelector('.att30-t');
    let i=0;
    avatarTipTimer=setInterval(()=>{
      i++;
      span.textContent=msg.slice(0,i);
      if(i>=msg.length){
        clearInterval(avatarTipTimer);
        setTimeout(()=>typeTarget.querySelector('.att30-caret')?.remove(),450);
      }
    },26);
    avatarTipAutoHide=setTimeout(closeToast,11000);
  }
  let avatarPrompted=false;
  function maybePromptAvatar(ctx){
    const dlg=el('avatarPrompt30'),form=el('avatarPromptForm');
    if(!dlg||!form||avatarPrompted||!ctx?.user?.id)return;
    const uid=ctx.user.id;
    const currentAvatar=pickAvatar(ctx.user,ctx.data);
    // If avatar already exists anywhere (user_metadata, LINE picture, student profile, or local backup), NEVER ask again!
    if(currentAvatar){
      setStoredAvatar(uid,currentAvatar);
      if(!ctx.user?.user_metadata?.avatar_url&&resolveAvatar(currentAvatar)){
        ctx.db.auth.updateUser({data:{avatar_url:currentAvatar}}).catch(()=>{});
      }
      return;
    }
    const dismissKey='bioare_avatar_prompt_later_'+uid;
    if(ctx.user?.user_metadata?.avatar_prompt_dismissed===true)return;
    try{if(localStorage.getItem(dismissKey)==='1')return}catch{}
    avatarPrompted=true;
    const inp=form.elements.avatar_url,prevImg=el('promptAvatarPreview')?.querySelector('img'),msgEl=el('avatarPromptMsg');
    if(inp)inp.value='';
    if(msgEl)msgEl.textContent='';
    if(prevImg)prevImg.src=defaultAvatar;
    if(inp&&prevImg){
      inp.oninput=()=>{
        const src=resolveAvatar(inp.value);
        prevImg.onerror=()=>{prevImg.onerror=null;prevImg.src=defaultAvatar};
        prevImg.src=src||defaultAvatar;
      };
    }
    el('avatarPromptLater').onclick=()=>{
      try{localStorage.setItem(dismissKey,'1')}catch{}
      ctx.db.auth.updateUser({data:{avatar_prompt_dismissed:true}}).catch(()=>{});
      dlg.close();
      showAvatarReminderToast();
    };
    form.onsubmit=async ev=>{
      ev.preventDefault();
      const url=String(inp?.value||'').trim();
      if(!url||!/^https:\/\//i.test(url)){
        if(msgEl)msgEl.textContent='กรุณาวางลิงก์รูปภาพที่ขึ้นต้นด้วย https:// (หรือกด "ยังก่อนดีกว่า")';
        return;
      }
      const btn=form.querySelector('.primary');btn.disabled=true;
      if(msgEl)msgEl.textContent='กำลังบันทึกภาพโปรไฟล์…';
      try{
        const res=await ctx.db.auth.updateUser({data:{avatar_url:url,avatar_prompt_dismissed:true}});
        if(res.error||!res.data?.user)throw Error(res.error?.message||'บันทึกไม่ได้');
        ctx.user=res.data.user;
        setStoredAvatar(uid,url);
        try{await ctx.db.auth.refreshSession?.()}catch{}
        if(ctx.data?.student)ctx.data.student.avatar_url=url;
        draw(identity(ctx.user,ctx.data),ctx.linked);
        dlg.close();
      }catch(err){
        if(msgEl)msgEl.textContent=err?.message||'บันทึกภาพโปรไฟล์ไม่สำเร็จ ลองใหม่อีกครั้ง';
      }finally{btn.disabled=false}
    };
    setTimeout(()=>{if(!document.querySelector('dialog[open]'))dlg.showModal()},450);
  }
  function profile(ctx){
    const form=el('nameForm'),modal=el('profileEdit');
    el('editName').onclick=()=>{
      const p=identity(ctx.user,ctx.data);
      const st=ctx.data?.student||{},hp=ctx.data?.home16?.profile||{},m=ctx.user?.user_metadata||{};
      form.elements.full_name.value=p.name;
      form.elements.nickname.value=p.nickname;
      if(form.elements.phone)form.elements.phone.value=st.phone||hp.phone||m.phone||'';
      if(form.elements.grade)form.elements.grade.value=st.grade||hp.grade||m.grade||'';
      if(form.elements.school)form.elements.school.value=st.school||hp.school||m.school||'';
      if(form.elements.avatar_url){
        form.elements.avatar_url.value=p.avatar||'';
        const box=el('profileAvatarPreview'),img=box?.querySelector('img');
        const sync=()=>{const src=resolveAvatar(form.elements.avatar_url.value);if(box)box.hidden=!src;if(src&&img)img.src=src};
        form.elements.avatar_url.oninput=sync;sync();
      }
      el('saveMsg').textContent='';
      modal.showModal();
    };
    maybePromptAvatar(ctx);
    el('dismiss').onclick=()=>modal.close();
    form.onsubmit=async ev=>{
      ev.preventDefault();
      const name=form.elements.full_name.value.trim(),nickname=form.elements.nickname.value.trim();
      const rawPhone=form.elements.phone?form.elements.phone.value.trim():'';
      const phoneDigits=rawPhone.replace(/\D/g,'');
      const phone=phoneDigits.length>6?phoneDigits.slice(0,3)+'-'+phoneDigits.slice(3,6)+'-'+phoneDigits.slice(6,10):rawPhone;
      const grade=form.elements.grade?form.elements.grade.value.trim():'';
      const school=form.elements.school?form.elements.school.value.trim():'';
      const avatarUrl=form.elements.avatar_url?form.elements.avatar_url.value.trim():'';
      if(!pick(name))return el('saveMsg').textContent='กรุณาใส่ชื่อของคุณ';
      if(avatarUrl&&!/^https:\/\//i.test(avatarUrl))return el('saveMsg').textContent='ลิงก์ภาพโปรไฟล์ต้องขึ้นต้นด้วย https:// (หรือเว้นว่างไว้)';
      if(rawPhone&&(phoneDigits.length<9||phoneDigits.length>10))return el('saveMsg').textContent='กรุณากรอกเบอร์โทรศัพท์ 9–10 หลักให้ถูกต้อง';
      const btn=form.querySelector('.primary');btn.disabled=true;
      try{
        const res=await ctx.db.auth.updateUser({data:{full_name:name,card_name:name,nickname,phone,grade,school,avatar_url:avatarUrl,...(avatarUrl?{avatar_prompt_dismissed:true}:{})}});
        if(res.error||!res.data?.user)throw Error();
        ctx.user=res.data.user;
        setStoredAvatar(ctx.user?.id,avatarUrl);
        try{await ctx.db.auth.refreshSession?.()}catch{}
        if(ctx.data?.student)ctx.data.student.avatar_url=avatarUrl;
        if(ctx.linked&&(grade||school||nickname||phone)){
          try{
            const r=await ctx.db.rpc('bioare_update_student_profile19',{
              p_grade:grade||null,p_school:school||null,p_nickname:nickname||null,p_phone:phone||null
            });
            if(r.error&&/Could not find the function|schema cache/i.test(String(r.error.message||''))){
              await ctx.db.rpc('bioare_update_student_profile19',{
                p_grade:grade||null,p_school:school||null,p_nickname:nickname||null
              });
            }else if(r.error){
              el('saveMsg').textContent=r.error.message||'บันทึกเบอร์โทรไม่สำเร็จ';
              return;
            }
          }catch{}
          if(ctx.data?.student){
            if(grade)ctx.data.student.grade=grade;
            if(school)ctx.data.student.school=school;
            if(nickname)ctx.data.student.nickname=nickname;
            if(phone)ctx.data.student.phone=phone;
          }
          if(ctx.data?.home16?.profile){
            if(grade)ctx.data.home16.profile.grade=grade;
            if(school)ctx.data.home16.profile.school=school;
            if(phone)ctx.data.home16.profile.phone=phone;
          }
          window.Hub16?.mount(ctx);
        }
        draw(identity(ctx.user,ctx.data),ctx.linked);modal.close();
      }catch{el('saveMsg').textContent='บันทึกไม่ได้ ลองใหม่อีกครั้ง'}
      finally{btn.disabled=false}
    };
  }
  function cleanCourseTitle(raw){
    let s=String(raw||'').trim();
    if(!s)return '';
    // Remove redundant English parenthetical when Thai title already includes A-Level / Biology / Chemistry / Physics
    if(/A[\s-]?Level/i.test(s)) s=s.replace(/\s*\([^()]*A[\s-]?Level[^()]*\)\s*/gi,' ').trim();
    // Prevent awkward line break between "A-" and "Level" on narrow phones
    s=s.replace(/\bA-Level\b/gi,'A\u2011Level');
    return s;
  }
  function bkkDateIso(d){
    const dt=d instanceof Date?d:new Date(d);
    return Number.isFinite(+dt)?dt.toLocaleDateString('sv-SE',{timeZone:'Asia/Bangkok'}):'';
  }
  function findActiveHoliday(holidays,iso){
    if(!iso||!Array.isArray(holidays)||!holidays.length)return null;
    return holidays.find(h=>h&&h.starts&&h.ends&&iso>=h.starts&&iso<=h.ends)||null;
  }
  function mergeAgenda(rows,notify,holidays=[]){
    // Prefer an explicit event over an outdated duplicate. Auto-skip active institution holidays!
    const result=new Map(),seen=new Set();
    for(const row of [...rows,...notify]){
      const start=row.start_at||row.starts_at,end=row.end_at||row.ends_at;
      if(!Number.isFinite(Date.parse(start))||!(Date.parse(start)<Date.parse(end)))continue;
      const evIso=bkkDateIso(start);
      if(findActiveHoliday(holidays,evIso))continue;
      const id=String(row.course_id||'')+'|'+(row.id||Date.parse(start));
      const time=String(row.course_id||row.title||row.id)+'|'+Date.parse(start);
      if(seen.has(id)||result.has(time))continue;
      seen.add(id);
      result.set(time,{...row,start_at:start,end_at:end,status:row.status||'scheduled'});
    }
    return Array.from(result.values());
  }
  function daysBetweenIso(a,b){
    const t1=Date.parse(a+'T00:00:00+07:00'),t2=Date.parse(b+'T00:00:00+07:00');
    return Number.isFinite(t1)&&Number.isFinite(t2)?Math.round((t2-t1)/86400000):999;
  }
  function fmtHolidayRange(h){
    const fmt=iso=>new Date(iso+'T12:00:00+07:00').toLocaleDateString('th-TH',{day:'numeric',month:'short',year:'2-digit',timeZone:'Asia/Bangkok'});
    if(!h?.starts)return '';
    return h.ends&&h.ends!==h.starts?(fmt(h.starts)+' – '+fmt(h.ends)):fmt(h.starts);
  }
  function renderHolidayNoticeBanner(holidays){
    const hub=el('hub'),upNext=el('upNext');
    el('holidayNotice30')?.remove();
    el('holidayBanner30')?.remove();
    if(!hub||!upNext||!Array.isArray(holidays)||!holidays.length)return;
    const todayIso=bkkDateIso(new Date());
    const relevant=holidays.filter(h=>{
      if(!h||!h.starts)return false;
      const ends=h.ends||h.starts;
      if(ends<todayIso)return false;
      if(h.starts<=todayIso&&ends>=todayIso)return true; // Ongoing now!
      const ahead=daysBetweenIso(todayIso,h.starts);
      const lead=Math.max(45,Number(h.lead_days||30));
      return ahead>=1&&ahead<=lead;
    }).sort((a,b)=>String(a.starts).localeCompare(String(b.starts)));
    if(!relevant.length)return;
    const box=document.createElement('div');
    box.id='holidayBanner30';
    box.className='hol30-banner';
    const hasOngoing=relevant.some(h=>h.starts<=todayIso&&(h.ends||h.starts)>=todayIso);
    const itemsHtml=relevant.slice(0,4).map(h=>{
      const ongoing=h.starts<=todayIso&&(h.ends||h.starts)>=todayIso;
      const ahead=daysBetweenIso(todayIso,h.starts);
      const tag=ongoing?'หยุดอยู่ตอนนี้':ahead===1?'พรุ่งนี้หยุด!':'อีก '+ahead+' วัน';
      const noteTxt=h.note?(' · '+String(h.note).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))):'';
      const titleTxt=String(h.title||'วันหยุดสถาบัน').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
      return `<div class="hol30-row ${ongoing?'is-now':''}">
        <span class="hol30-pill ${ongoing?'is-now':''}">${tag}</span>
        <div class="hol30-copy"><strong>${titleTxt}</strong><small>🗓 ${fmtHolidayRange(h)}${noteTxt}</small></div>
      </div>`;
    }).join('');
    box.innerHTML=`<div class="hol30-head"><span class="hol30-ic">${hasOngoing?'🏖️':'📢'}</span><div><span class="hol30-kicker">${hasOngoing?'ประกาศวันหยุดเรียน':'แจ้งหยุดเรียนล่วงหน้า'}</span><b>ตารางวันหยุดจาก BioAre</b></div></div><div class="hol30-list">${itemsHtml}</div>`;
    upNext.before(box);
  }
  function agenda(ctx,rows,failed=false,holidays=[]){
    const todayIso=bkkDateIso(new Date());
    const todayHoliday=findActiveHoliday(holidays,todayIso);
    const list=(rows||[]).filter(s=>['scheduled','rescheduled','in_progress'].includes(s.status)&&Date.parse(s.end_at)>Date.now()&&Date.parse(s.start_at)<Date.parse(s.end_at)&&!findActiveHoliday(holidays,bkkDateIso(s.start_at))).sort((a,b)=>Date.parse(a.start_at)-Date.parse(b.start_at));
    Campus.schedule(list,holidays);
    renderHolidayNoticeBanner(holidays);
    const next=list[0];
    el('lessonTopic').textContent='';
    el('lessonLabel').lastChild.textContent=todayHoliday?' ช่วงวันหยุดสถาบัน':next?(Date.parse(next.start_at)<=Date.now()?' กำลังเรียนสด':' คาบถัดไป'):' เรียนสดกับ BioAre';
    const reminders=el('reminders');
    el('calendarPick')?.remove();reminders.replaceChildren();
    if(!next){
      el('lessonName').textContent=todayHoliday?('หยุดเรียน · '+todayHoliday.title):ctx.linked?(failed?'โหลดตารางไม่สำเร็จ':'ยังไม่มีคาบที่ระบุวันที่'):'เริ่มเรียนกับพี่อาร์';
      el('lessonTime').textContent=todayHoliday?'พักผ่อนให้เต็มที่ครับ คาบเรียนถัดไปจะกลับมาแสดงอัตโนมัติหลังวันหยุด':ctx.linked?(failed?'ลองโหลดตารางอีกครั้ง':'ตรวจเวลาเรียนประจำสัปดาห์ได้ในตารางเรียน'):'เลือกคอร์สและเวลาที่สะดวก เมื่อยืนยันการสมัครแล้ว ตารางจะปรากฏที่นี่';
      if(ctx.linked){
        const more=make('button','เปิดตารางเรียน');more.type='button';more.onclick=()=>el('scheduleButton').click();
        const refresh=make('button','โหลดอีกครั้ง');refresh.type='button';refresh.onclick=()=>populate(ctx);
        reminders.append(more,refresh);
      }
      return;
    }
    const rawCourse=ctx.data.courses?.find(c=>c.id===next.course_id)?.title;
    const course=cleanCourseTitle(rawCourse);
    const nextTitle=cleanCourseTitle(next.title);
    el('lessonName').textContent=course||nextTitle||'คาบเรียนสด';
    el('lessonTopic').textContent=course&&nextTitle&&course!==nextTitle?nextTitle:'';
    const fmt={timeZone:'Asia/Bangkok',hour:'2-digit',minute:'2-digit'};
    const start=new Date(next.start_at),end=new Date(next.end_at);
    const date=make('div','');date.className='stamp';
    const th={timeZone:'Asia/Bangkok'};
    date.append(make('small',start.toLocaleDateString('th-TH',{...th,month:'short'})),make('b',start.toLocaleDateString('th-TH',{...th,day:'numeric'})));
    const clock=make('div','');clock.className='clock';
    clock.append(make('small',start.toLocaleDateString('th-TH',{...th,weekday:'long'})+' · เวลาไทย'),make('b',start.toLocaleTimeString('th-TH',fmt)+' – '+end.toLocaleTimeString('th-TH',fmt)));
    el('lessonTime').replaceChildren(date,clock);
    const events=list.map(s=>({id:s.id,course_id:s.course_id,topic:s.title||'เรียนสด',starts_at:s.start_at,ends_at:s.end_at}));
    const calendar=window.BioCalendar(ctx.data,txt=>el('lessonTime').textContent=txt);
    const google=make('a','+ Google Calendar');google.href=calendar.googleCalendarUrl(events[0]);google.target='_blank';google.rel='noopener noreferrer';
    const file=make('button','ดาวน์โหลด .ics');file.onclick=()=>calendar.downloadIcs(events,'BioAre.ics');
    const room=make('button','เข้าห้องเรียน →'),add=make('button','');
    add.innerHTML='<i class="fa-regular fa-calendar-plus"></i> เพิ่มปฏิทิน';
    room.onclick=()=>Campus.openRoom(ctx.enrollments.find(e=>e.course_id===next.course_id)?.id||next.course_id);
    const pick=make('div','');pick.id='calendarPick';pick.hidden=true;
    pick.append(google,file);reminders.after(pick);
    add.setAttribute('aria-expanded','false');add.onclick=()=>{pick.hidden=!pick.hidden;add.setAttribute('aria-expanded',String(!pick.hidden))};
    reminders.append(room,add);
  }
  function inbox(ctx,more,partial){
    let messages=[...(ctx.data?.notifications||[]),...more.map(x=>({...x,v24:true,is_read:!!(x.is_read||x.read_at)}))].sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at));
    const filter=el('readFilter');
    const PAGE_FIRST=3,PAGE_STEP=10;
    let limit=PAGE_FIRST;
    function render(){
      const unread=messages.filter(x=>!x.is_read);
      filter.textContent='ยังไม่อ่าน '+unread.length;
      el('unread').textContent=unread.length;el('unread').hidden=!unread.length;
      const inboxDock=document.querySelector('#dock16 button[data-go="inbox"]');
      if(inboxDock){
        inboxDock.classList.toggle('has-new-dot',unread.length>0);
        if(unread.length>0)inboxDock.dataset.newLabel=unread.length>9?'9+':String(unread.length);
        else delete inboxDock.dataset.newLabel;
      }
      const visible=filter.getAttribute('aria-pressed')==='true'?unread:messages;
      const shown=visible.slice(0,limit);
      const box=el('messages');box.replaceChildren();
      if(partial)box.append(make('p','โหลดประกาศเสริมไม่สำเร็จ กดอัปเดตข้อมูลเพื่อลองใหม่'));
      if(!visible.length){const empty=make('p',messages.length?'อ่านครบแล้ว':'ยังไม่มีข้อความใหม่');empty.className='no-data';box.append(empty)}
      for(const m of shown){
        const item=make('article','');
        const [kind,icon,section]=/ค้าง|รอชำระ|นัดชำระ/.test(m.title)?['due','wallet','รอชำระ']:
          /ชำระแล้ว|รับชำระ|รับเงิน/.test(m.title)?['paid','circle-check','ชำระแล้ว']:
          /ใกล้หมด|ครบแล้ว/.test(m.title)?['low','hourglass-half','ชั่วโมงเรียน']:
          /สอบ/.test(m.title)?['exam','calendar-days','กำหนดสอบ']:
          /คอร์ส/.test(m.title)?['course','graduation-cap','คอร์สเรียน']:['lesson','book-open','ห้องเรียน'];
        item.dataset.kind=kind;
        const top=make('div',''),symbol=make('i',''),status=make('span',m.is_read?'อ่านแล้ว ✓':'ใหม่');
        top.className='message-top';symbol.className='fa-solid fa-'+icon;symbol.setAttribute('aria-hidden','true');
        top.append(symbol,make('b',section),status);
        const foot=make('div','');foot.className='message-foot';
        const stamp=new Date(m.created_at);
        foot.append(make('small',Number.isFinite(+stamp)?stamp.toLocaleString('th-TH',{timeZone:'Asia/Bangkok',dateStyle:'medium',timeStyle:'short'})+' น.':''));
        item.append(top,make('strong',m.title||'ประกาศ'),make('p',m.body||m.message||''),foot);
        if(!m.is_read){
          item.className='new';
          const mark=make('button','ทำเครื่องหมายว่าอ่านแล้ว');
          mark.setAttribute('aria-label','ทำเครื่องหมายว่าอ่านแล้ว '+(m.title||'ประกาศ'));
          mark.onclick=async()=>{
            mark.disabled=true;
            try{
              const result=await ctx.db.rpc(m.v24?'student_v24_mark_notification_read':'student_v8_mark_notification_read',{p_id:m.id});
              if(result.error)throw Error();
              m.is_read=true;render();
            }catch{mark.disabled=false;mark.textContent='ลองอีกครั้ง'}
          };
          foot.append(mark);
        }
        box.append(item);
      }
      if(visible.length>PAGE_FIRST){
        const moreWrap=make('div','');moreWrap.className='inbox-more-wrap';
        const remain=visible.length-shown.length;
        if(remain>0){
          const moreBtn=make('button','ดูเพิ่มเติม (อีก '+remain+' รายการ) ');
          moreBtn.type='button';moreBtn.className='inbox-more';
          const down=make('i','');down.className='fa-solid fa-chevron-down';down.setAttribute('aria-hidden','true');
          moreBtn.append(down);
          moreBtn.onclick=()=>{limit+=PAGE_STEP;render()};
          moreWrap.append(moreBtn);
        }
        if(shown.length>PAGE_FIRST){
          const lessBtn=make('button','ย่อรายการ ');
          lessBtn.type='button';lessBtn.className='inbox-less';
          const up=make('i','');up.className='fa-solid fa-chevron-up';up.setAttribute('aria-hidden','true');
          lessBtn.append(up);
          lessBtn.onclick=()=>{limit=PAGE_FIRST;render()};
          moreWrap.append(lessBtn);
        }
        box.append(moreWrap);
      }
    }
    filter.onclick=()=>{filter.setAttribute('aria-pressed',String(filter.getAttribute('aria-pressed')!=='true'));limit=PAGE_FIRST;render()};
    render();
  }
  let revision=0;
  async function populate(ctx){
    const rev=++revision;
    el('hub').hidden=el('inbox').hidden=false;
    profile(ctx);
    el('classroom').href='#dashboard';
    el('classroom').lastChild.textContent=ctx.linked?'ห้องเรียน':'คอร์สของฉัน';
    el('lineState').textContent='เชื่อม LINE เพื่อรับข่าวจากห้องเรียน';
    if(ctx.db.functions?.invoke){
      ctx.db.functions.invoke('bioare-notify',{body:{action:'status'}}).then(({data,error})=>{
        if(revision!==rev||error||!data)return;
        if(data.linked)el('lineState').textContent=data.pushConfigured===false?'เชื่อมบัญชี LINE แล้ว · รอเปิดระบบส่งข้อความ':'เชื่อมบัญชี LINE แล้ว';
      }).catch(()=>{});
    }
    const notify=Array.isArray(ctx.data.notifySchedule)?ctx.data.notifySchedule:[];
    const initial=Array.isArray(ctx.data.v16_schedule)?ctx.data.v16_schedule:[];
    agenda(ctx,mergeAgenda(initial,notify));
    inbox(ctx,[],false);
    if(!ctx.linked){
      ctx.db.rpc('bioare_active_holidays30').then(({data})=>{
        if(revision!==rev||!Array.isArray(data))return;
        renderHolidayNoticeBanner(data);
      }).catch(()=>{});
      return;
    }
    const calendar=async()=>{
      const [c30,c19]=await Promise.all([
        Promise.resolve(ctx.db.rpc('bioare_calendar30')).catch(()=>({error:true})),
        Promise.resolve(ctx.db.rpc('student_v19_schedule')).catch(()=>({error:true}))
      ]);
      const list30=!c30?.error&&Array.isArray(c30?.data)?c30.data:null;
      const list19=!c19?.error&&Array.isArray(c19?.data)?c19.data:(!c19?.error&&Array.isArray(c19?.data?.v16_schedule)?c19.data.v16_schedule:null);
      if(!list30&&!list19)return null;
      return [...(list30||[]),...(list19||[])];
    };
    const [extra,cal,holRes]=await Promise.allSettled([
      ctx.db.rpc('student_v24_services_bootstrap'),
      calendar(),
      ctx.db.rpc('bioare_active_holidays30')
    ]);
    if(rev!==revision)return;
    const data=extra.value?.data;
    const holidays=Array.isArray(holRes.value?.data)?holRes.value.data:[];
    inbox(ctx,data?.notifications||[],!!extra.value?.error||extra.status==='rejected');
    const rows=cal.value;
    agenda(ctx,mergeAgenda(rows??initial,notify,holidays),!rows&&!Array.isArray(ctx.data.v16_schedule),holidays);
  }
  return {identity,draw,populate};
})();
