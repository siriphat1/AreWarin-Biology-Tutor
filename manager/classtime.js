(()=>{
 const get=id=>document.getElementById('ct'+id),db=window.AreWarinAPI?.sb;
 const form=get('Form'),day=get('Day'),search=get('Query'),roster=get('Roster'),slot=get('Slot');
 const status={present:'มาเรียน',late:'มาสาย',leave:'ลา',absent:'ขาดเรียน'};
 let student,loading=0,timer,busy=false;
 const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Bangkok'});
 const fmt=n=>Number(n||0).toLocaleString('th-TH',{maximumFractionDigits:2});
 function clear(){
   student=null;form.hidden=true;get('Welcome').hidden=false;roster.replaceChildren();get('Result').textContent='';
 }
 const states=[...form.querySelectorAll('[data-check]')];
 states.forEach(b=>b.onclick=()=>{get('State').value=b.dataset.check;check()});
 function check(){
   states.forEach(b=>b.setAttribute('aria-pressed',b.dataset.check===get('State').value));
   const start=get('From').value,end=get('To').value,state=get('State').value;
   const toDate=t=>Date.parse(day.value+'T'+t+':00+07:00');
   const minutes=(toDate(end)-toDate(start))/60000;
   const attended=['present','late'].includes(state);
   const hours=attended?Math.round(minutes*100/60)/100:0;
   const error=!student||!day.value||!start||!end||!state?'กรอกเวลาและเลือกสถานะเพื่อดูยอดก่อนบันทึก':
    !(minutes>0)?'เวลาออกต้องหลังเวลาเข้า':toDate(end)>Date.now()?'คาบนี้ยังไม่จบ':
    attended&&!student.unlimited&&hours>student.remaining+Number(student.slots.find(x=>x.id===slot.value)?.hours||0)?'ชั่วโมงคงเหลือไม่พอ':'';
   const summary=error||(attended?'ใช้ '+fmt(hours)+' ชม. · +'+(state==='late'?student.rate.late:student.rate.present)+' Mito Coin':'ไม่ตัดชั่วโมง · ไม่เพิ่มเหรียญ');
   get('Summary').textContent=summary;get('Save').disabled=busy||!!error;
   return !error;
 }
 function preset(){
   const s=student.slots.find(x=>x.id===slot.value);
   get('From').value=s?.start||'';get('To').value=s?.end||'';
   get('Topic').value=s?.title||'';get('State').value=s?.correct?s.status:'';check();
 }
 async function select(raw,btn){
   const row={...raw};const date=day.value;student=row;form.hidden=true;get('Message').textContent='กำลังตรวจสอบทะเบียน…';
   try{await ClubManager.enrich(row,date)}catch{get('Message').textContent='ตรวจทะเบียนไม่ได้ กรุณาตรวจสอบ SQL 07';return}
   if(student!==row||date!==day.value)return;
   await window.Studio16?.billing(row,get('History'),()=>select(raw,btn),()=>student===row&&date===day.value);
   if(student!==row||date!==day.value)return;get('Message').textContent='';
   student=row;form.hidden=false;get('Welcome').hidden=true;
   roster.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b===btn));
   get('Name').textContent=row.name;get('Course').textContent=row.course+' · '+(row.hourly?'เรียนรายชั่วโมง':row.unlimited?'ไม่จำกัดชั่วโมง':'เหลือ '+fmt(row.remaining)+' ชม.');
   get('History').replaceChildren();
   for(const v of row.saved){
     const p=document.createElement('p');
     p.textContent='บันทึกแล้ว · '+(v.start||'')+' – '+(v.end||'')+' · '+(status[v.status]||v.status)+' · '+fmt(v.hours)+' ชม.';
     get('History').append(p);
   }
   slot.replaceChildren(...row.slots.map(s=>new Option(s.start+' – '+s.end+' '+(s.title||''),s.id)),new Option('ระบุเวลาด้วยตัวเอง',''));
   slot.selectedIndex=0;preset();
   if(innerWidth<840)form.scrollIntoView({block:'center'});
 }
 async function load(stay){
   const rev=++loading;clear();
   if(!day.value||!day.checkValidity()){get('Result').textContent='เลือกวันที่วันนี้หรือย้อนหลัง';return}
   get('Result').textContent='กำลังค้นหา…';
   try{
     const {data,error}=await db.rpc('bioare_time_roster',{p_search:search.value.trim(),p_day:day.value});
     if(rev!==loading)return;
     if(error||!Array.isArray(data))throw Error();
     get('Result').textContent=data.length===60?'แสดง 60 รายการแรก ระบุคำค้นให้เจาะจงขึ้น':data.length?data.length+' รายการ':'ไม่พบคอร์สที่กำลังเรียน';
     for(const row of data){
       const btn=document.createElement('button'),name=document.createElement('b'),course=document.createElement('small');
       name.textContent=row.name+' · '+(row.code||'ยังไม่มีรหัส');
       course.textContent=row.course+(row.slots.length?' · '+row.slots.length+' คาบ':'')+(row.saved.length?' · บันทึกแล้ว '+row.saved.length:'');
       btn.append(name,course);btn.onclick=()=>{
         if(busy)return;get('Message').textContent='';select(row,btn);

       };roster.append(btn);
       if(row.id===stay)select(row,btn);
     }
   }catch{if(rev===loading)get('Result').textContent='เปิดรายชื่อไม่ได้ ตรวจสิทธิ์และการติดตั้ง 06_BIOARE_CLASSPHERE.sql'}
 }
 function refresh(){if(busy)return;get('Message').textContent='';clearTimeout(timer);load()}
 document.querySelector('.nav[data-section="classtime"]').addEventListener('click',()=>{
   day.max=today();if(!day.value)day.value=day.max;refresh();
 });
 day.onchange=refresh;search.oninput=()=>{clearTimeout(timer);++loading;clear();timer=setTimeout(refresh,260)};
 form.oninput=check;slot.onchange=preset;
 form.onsubmit=async ev=>{
   ev.preventDefault();if(busy||!check())return;
   const args={p_day:day.value,p_enrollment:student.id,p_start:get('From').value,p_end:get('To').value,p_status:get('State').value,p_slot:slot.value||null,p_topic:get('Topic').value.trim()};
   if(!confirm([student.name+' · '+student.course,day.value+' · '+args.p_start+' – '+args.p_end+' น. · '+status[args.p_status],get('Summary').textContent,'ยืนยันการปิดคาบและแจ้งนักเรียน?'].join('\n')))return;
   function lock(value){busy=value;day.disabled=search.disabled=value;for(const item of form.elements)item.disabled=value}
   lock(true);get('Message').textContent='กำลังบันทึก…';
   try{
     if(student.remote){
       const found=student.slots.find(x=>x.id===slot.value);
       await ClubManager.api({action:'save',id:student.id,day:args.p_day,start:args.p_start,end:args.p_end,status:args.p_status==='leave'?'excused':args.p_status,slot:args.p_slot,topic:args.p_topic,correct:!!found?.correct});
       await load();get('Message').textContent='บันทึกผ่าน Notify แล้ว · เลือกชื่อเพื่อตรวจสอบ';return;
     }
     const {data,error}=await db.rpc('bioare_log_time',args);
     if(error||!data?.id)throw error||Error();
     get('Message').textContent='บันทึกสำเร็จ · ใช้ '+fmt(data.hours)+' ชม. · +'+data.coins+' Mito Coin';
     await load();
   }catch(e){get('Message').textContent=e.message?e.message:'ยืนยันผลไม่ได้ กรุณาโหลดประวัติอีกครั้งก่อนบันทึกซ้ำ'}
   finally{lock(false);check()}
 };
 db?.auth.onAuthStateChange(evt=>{if(evt==='SIGNED_OUT'){++loading;clearTimeout(timer);clear();form.reset();search.value='';get('Message').textContent=''}});
})();