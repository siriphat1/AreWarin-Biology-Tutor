'use strict';
window.BioClub=(()=>{
  const el=id=>document.getElementById(id);
  const make=(tag,text)=>{const node=document.createElement(tag);node.textContent=text;return node};
  const pick=(...values)=>values.map(v=>typeof v==='string'?v.trim():'').find(v=>v&&!['สมาชิก BioAre','นักเรียน','-','สมาชิก'].includes(v))||'';
  const full=s=>pick([s.first_name,s.last_name].filter(Boolean).join(' '),s.full_name,s.fullname,s.student_name,s.display_name,s.name);
  function identity(user,data){
    const m=user.user_metadata||{},s=data?.student||{},p=data?.application_profile||{};
    const legal=pick(full(s),full(p));
    return {name:pick(m.card_name,legal,full(m),s.nickname,m.nickname),nickname:pick(m.nickname,s.nickname,p.nickname),legal};
  }
  function draw(person,linked){
    const {name,nickname}=person;
    const preferred=nickname||name.split(/\s+/)[0];
    el('myName').textContent=preferred?'สวัสดี '+preferred:'ยินดีต้อนรับ';
    document.querySelector('#intro>p').textContent=name?(linked?'บัตรนักเรียนของฉัน':'บัตรสมาชิกของฉัน'):'เพิ่มชื่อเพื่อให้บัตรและใบสมัครแสดงชื่อของเรา';
    el('holder').textContent=name||'เพิ่มชื่อบนบัตร';
    el('holder').style.fontSize=name.length>38?'3.3cqw':name.length>23?'4.55cqw':'';
    el('print').disabled=!name;
    el('editName').lastChild.textContent=name?' แก้ไขโปรไฟล์':' เพิ่มชื่อบนบัตร';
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
      el('saveMsg').textContent='';
      modal.showModal();
    };
    el('dismiss').onclick=()=>modal.close();
    form.onsubmit=async ev=>{
      ev.preventDefault();
      const name=form.elements.full_name.value.trim(),nickname=form.elements.nickname.value.trim();
      const rawPhone=form.elements.phone?form.elements.phone.value.trim():'';
      const phoneDigits=rawPhone.replace(/\D/g,'');
      const phone=phoneDigits.length>6?phoneDigits.slice(0,3)+'-'+phoneDigits.slice(3,6)+'-'+phoneDigits.slice(6,10):rawPhone;
      const grade=form.elements.grade?form.elements.grade.value.trim():'';
      const school=form.elements.school?form.elements.school.value.trim():'';
      if(!pick(name))return el('saveMsg').textContent='กรุณาใส่ชื่อของคุณ';
      if(rawPhone&&(phoneDigits.length<9||phoneDigits.length>10))return el('saveMsg').textContent='กรุณากรอกเบอร์โทรศัพท์ 9–10 หลักให้ถูกต้อง';
      const btn=form.querySelector('.primary');btn.disabled=true;
      try{
        const res=await ctx.db.auth.updateUser({data:{full_name:name,card_name:name,nickname,phone,grade,school}});
        if(res.error||!res.data?.user)throw Error();
        ctx.user=res.data.user;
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
  function mergeAgenda(rows,notify){
    // Prefer an explicit event over an outdated duplicate. Keep unrelated local dates.
    const result=new Map(),seen=new Set();
    for(const row of [...rows,...notify]){
      const start=row.start_at||row.starts_at,end=row.end_at||row.ends_at;
      if(!Number.isFinite(Date.parse(start))||!(Date.parse(start)<Date.parse(end)))continue;
      const id=String(row.course_id||'')+'|'+(row.id||Date.parse(start));
      const time=String(row.course_id||row.title||row.id)+'|'+Date.parse(start);
      if(seen.has(id)||result.has(time))continue;
      seen.add(id);
      result.set(time,{...row,start_at:start,end_at:end,status:row.status||'scheduled'});
    }
    return Array.from(result.values());
  }
  function agenda(ctx,rows,failed=false){
    const list=(rows||[]).filter(s=>['scheduled','rescheduled','in_progress'].includes(s.status)&&Date.parse(s.end_at)>Date.now()&&Date.parse(s.start_at)<Date.parse(s.end_at)).sort((a,b)=>Date.parse(a.start_at)-Date.parse(b.start_at));
    Campus.schedule(list);
    const next=list[0];
    el('lessonTopic').textContent='';
    el('lessonLabel').lastChild.textContent=next?(Date.parse(next.start_at)<=Date.now()?' กำลังเรียนสด':' คาบถัดไป'):' เรียนสดกับ BioAre';
    const reminders=el('reminders');
    el('calendarPick')?.remove();reminders.replaceChildren();
    if(!next){
      el('lessonName').textContent=ctx.linked?(failed?'โหลดตารางไม่สำเร็จ':'ยังไม่มีคาบที่ระบุวันที่'):'เริ่มเรียนกับพี่อาร์';
      el('lessonTime').textContent=ctx.linked?(failed?'ลองโหลดตารางอีกครั้ง':'ตรวจเวลาเรียนประจำสัปดาห์ได้ในตารางเรียน'):'เลือกคอร์สและเวลาที่สะดวก เมื่อยืนยันการสมัครแล้ว ตารางจะปรากฏที่นี่';
      if(ctx.linked){
        const more=make('button','เปิดตารางเรียน');more.type='button';more.onclick=()=>el('scheduleButton').click();
        const refresh=make('button','โหลดอีกครั้ง');refresh.type='button';refresh.onclick=()=>populate(ctx);
        reminders.append(more,refresh);
      }
      return;
    }
    const course=ctx.data.courses?.find(c=>c.id===next.course_id)?.title;
    el('lessonName').textContent=course||next.title||'คาบเรียนสด';
    el('lessonTopic').textContent=course&&course!==next.title?next.title||'':'';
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
    if(!ctx.linked)return;
    const calendar=async()=>{
      for(const [key,extract] of [['student_v19_schedule',x=>x?.v16_schedule??x],['student_v16_bootstrap',x=>x?.v16_schedule],['bioare_calendar30',x=>x]]){
        try{
          const {data,error}=await ctx.db.rpc(key);
          const items=extract(data);
          if(!error&&Array.isArray(items)&&(items.length||key==='bioare_calendar30'))return items;
        }catch{}
      }
      return null;
    };
    const [extra,cal]=await Promise.allSettled([ctx.db.rpc('student_v24_services_bootstrap'),calendar()]);
    if(rev!==revision)return;
    const data=extra.value?.data;
    inbox(ctx,data?.notifications||[],!!extra.value?.error||extra.status==='rejected');
    const rows=cal.value;
    agenda(ctx,mergeAgenda(rows??initial,notify),!rows&&!Array.isArray(ctx.data.v16_schedule));
  }
  return {identity,draw,populate};
})();
