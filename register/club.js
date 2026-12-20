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
    document.querySelector('#intro h1').textContent=name?'สวัสดี '+(nickname||name):'ยินดีต้อนรับสู่ BioAre';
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
      form.elements.full_name.value=p.name;
      form.elements.nickname.value=p.nickname;
      el('saveMsg').textContent='';
      modal.showModal();
    };
    el('dismiss').onclick=()=>modal.close();
    form.onsubmit=async ev=>{
      ev.preventDefault();
      const name=form.elements.full_name.value.trim(),nickname=form.elements.nickname.value.trim();
      if(!pick(name))return el('saveMsg').textContent='กรุณาใส่ชื่อของคุณ';
      const btn=form.querySelector('.primary');btn.disabled=true;
      try{
        const res=await ctx.db.auth.updateUser({data:{full_name:name,card_name:name,nickname}});
        if(res.error||!res.data?.user)throw Error();
        ctx.user=res.data.user;
        draw(identity(ctx.user,ctx.data),ctx.linked);modal.close();
      }catch{el('saveMsg').textContent='บันทึกไม่ได้ ลองใหม่อีกครั้ง'}
      finally{btn.disabled=false}
    };
  }
  function agenda(ctx,rows){
    const list=(rows||[]).filter(s=>['scheduled','rescheduled','in_progress'].includes(s.status)&&Date.parse(s.end_at)>Date.now()&&Date.parse(s.start_at)<Date.parse(s.end_at)).sort((a,b)=>Date.parse(a.start_at)-Date.parse(b.start_at));
    const next=list[0];
    const reminders=el('reminders');
    reminders.replaceChildren();
    if(!next){
      el('lessonName').textContent=ctx.linked?'ยังไม่มีคาบเรียนที่กำลังจะถึง':'เริ่มต้นเรียนสดกับพี่อาร์';
      el('lessonTime').textContent=ctx.linked?'ดูตารางทั้งหมดได้ในห้องเรียน':'เลือกคอร์สและเวลาที่สะดวก เมื่อยืนยันการสมัครแล้ว ตารางจะปรากฏที่นี่';
      return;
    }
    const course=ctx.data.courses?.find(c=>c.id===next.course_id)?.title;
    el('lessonName').textContent=course||next.title||'คาบเรียนสด';
    const fmt={timeZone:'Asia/Bangkok',hour:'2-digit',minute:'2-digit'};
    el('lessonTime').textContent=new Date(next.start_at).toLocaleString('th-TH',{...fmt,weekday:'short',day:'numeric',month:'short'})+' – '+new Date(next.end_at).toLocaleTimeString('th-TH',fmt)+' น. เวลาไทย';
    const events=list.map(s=>({id:s.id,course_id:s.course_id,topic:s.title||'เรียนสด',starts_at:s.start_at,ends_at:s.end_at}));
    const calendar=window.BioCalendar(ctx.data,txt=>el('lessonTime').textContent=txt);
    const google=make('a','+ Google Calendar');google.href=calendar.googleCalendarUrl(events[0]);google.target='_blank';google.rel='noopener noreferrer';
    const file=make('button','บันทึกตาราง .ics');file.onclick=()=>calendar.downloadIcs(events,'BioAre.ics');
    reminders.append(google,file);
  }
  function inbox(ctx,more,partial){
    let messages=[...(ctx.data?.notifications||[]),...more.map(x=>({...x,v24:true,is_read:!!(x.is_read||x.read_at)}))].sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at));
    const filter=el('readFilter');
    function render(){
      const unread=messages.filter(x=>!x.is_read);
      el('unread').textContent=unread.length;el('unread').hidden=!unread.length;
      const visible=filter.getAttribute('aria-pressed')==='true'?unread:messages;
      const box=el('messages');box.replaceChildren();
      if(partial)box.append(make('p','โหลดประกาศเสริมไม่สำเร็จ กดอัปเดตข้อมูลเพื่อลองใหม่'));
      if(!visible.length)box.append(make('p',messages.length?'อ่านครบแล้ว':'ยังไม่มีการแจ้งเตือนใหม่'));
      for(const m of visible){
        const item=make('article','');
        item.append(make('strong',m.title||'ประกาศ'),make('p',m.body||m.message||''),make('small',new Date(m.created_at).toLocaleString('th-TH',{timeZone:'Asia/Bangkok',dateStyle:'medium',timeStyle:'short'})));
        if(!m.is_read){
          item.className='new';
          const mark=make('button','ทำเครื่องหมายว่าอ่านแล้ว');
          mark.onclick=async()=>{
            mark.disabled=true;
            try{
              const result=await ctx.db.rpc(m.v24?'student_v24_mark_notification_read':'student_v8_mark_notification_read',{p_id:m.id});
              if(result.error)throw Error();
              m.is_read=true;render();
            }catch{mark.disabled=false;mark.textContent='ลองอีกครั้ง'}
          };
          item.append(mark);
        }
        box.append(item);
      }
    }
    filter.onclick=()=>{filter.setAttribute('aria-pressed',String(filter.getAttribute('aria-pressed')!=='true'));render()};
    render();
  }
  let revision=0;
  async function populate(ctx){
    const rev=++revision;
    el('hub').hidden=el('inbox').hidden=false;
    profile(ctx);
    el('classroom').href=ctx.linked?'../student/index.html':'#mine';
    el('classroom').lastChild.textContent=ctx.linked?'ห้องเรียน':'คอร์สของฉัน';
    el('lineState').textContent='รับข่าวจากห้องเรียนผ่านบัญชี LINE ที่เชื่อมไว้';
    agenda(ctx,ctx.data?.v16_schedule);
    inbox(ctx,[],false);
    if(!ctx.linked)return;
    const [extra,cal]=await Promise.allSettled([ctx.db.rpc('student_v24_services_bootstrap'),ctx.db.rpc('student_v19_schedule')]);
    if(rev!==revision)return;
    const data=extra.value?.data;
    inbox(ctx,data?.notifications||[],!!extra.value?.error||extra.status==='rejected');
    if(Array.isArray(cal.value?.data))agenda(ctx,cal.value.data);
    else if(!ctx.data?.v16_schedule)el('lessonName').textContent='โหลดตารางไม่ได้ ลองอัปเดตข้อมูล';
  }
  return {identity,draw,populate};
})();
