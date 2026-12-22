(()=>{
const doc=document,host=doc.getElementById('carry17');
if(!host)return;
const node=(tag,txt='',cls='')=>{const n=doc.createElement(tag);n.textContent=txt;n.className=cls;return n};
const input=(placeholder='',type='text')=>Object.assign(node('input'),{type,placeholder,autocomplete:'off'});
const action=(name,fn)=>Object.assign(node('button',name,'primary16'),{type:'button',onclick:fn});
const label=(name,i)=>{const l=node('label',name);l.append(i);return l};
const rpc=async(name,args)=>{const {data,error}=await window.AreWarinAPI.sb.rpc(name,args);if(error)throw error;return data};
const DAYS=[[1,'จันทร์'],[2,'อังคาร'],[3,'พุธ'],[4,'พฤหัสบดี'],[5,'ศุกร์'],[6,'เสาร์'],[7,'อาทิตย์']];

function buildSlotsEditor(initial=[]){
 const wrap=node('div');
 wrap.style.cssText='grid-column:1/-1;background:#faf8ff;border:1px solid #e4dcfb;border-radius:16px;padding:12px 14px;display:grid;gap:8px';
 const head=node('div');
 head.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap';
 const title=node('strong','📅 วันและเวลาเรียนประจำ (ไม่บังคับ · แก้ทีหลังได้)');
 title.style.cssText='font-size:13px;color:#4c1d95';
 const addBtn=node('button','+ เพิ่มวันเรียน');
 addBtn.type='button';
 addBtn.style.cssText='border:1px solid #d8b4fe;background:#fff;color:#6d28d9;border-radius:10px;padding:5px 11px;font-size:12px;font-weight:700;cursor:pointer';
 head.append(title,addBtn);
 const list=node('div');
 list.style.cssText='display:grid;gap:7px';
 wrap.append(head,list);

 const slots=(Array.isArray(initial)?initial:[]).map(x=>({weekday:Number(x.weekday||x.day||1),start:String(x.start||x.start_time||'18:00').slice(0,5),end:String(x.end||x.end_time||'19:30').slice(0,5)}));

 function renderSlots(){
  list.replaceChildren();
  if(!slots.length){
   const empty=node('div','ยังไม่ได้ระบุวันเรียน — กด "+ เพิ่มวันเรียน" เพื่อเลือกวันและเวลาประจำสัปดาห์');
   empty.style.cssText='font-size:12px;color:#7c6fa1';
   list.append(empty);
   return;
  }
  slots.forEach((sl,idx)=>{
   const row=node('div');
   row.style.cssText='display:grid;grid-template-columns:minmax(105px,1fr) minmax(96px,1fr) minmax(96px,1fr) auto;gap:6px;align-items:center';
   const sel=node('select');
   sel.style.cssText='min-height:38px;border:1px solid #ddd6fe;border-radius:10px;padding:0 8px;background:#fff;font-size:13px';
   for(const [v,lbl] of DAYS)sel.add(new Option('วัน'+lbl,String(v)));
   sel.value=String(sl.weekday||1);
   sel.onchange=()=>{sl.weekday=Number(sel.value)};
   const st=input('','time');st.value=sl.start||'18:00';
   st.style.cssText='min-height:38px;border:1px solid #ddd6fe;border-radius:10px;padding:0 8px;background:#fff;font-size:13px';
   st.onchange=()=>{sl.start=st.value};
   const en=input('','time');en.value=sl.end||'19:30';
   en.style.cssText='min-height:38px;border:1px solid #ddd6fe;border-radius:10px;padding:0 8px;background:#fff;font-size:13px';
   en.onchange=()=>{sl.end=en.value};
   const rm=node('button','✕');
   rm.type='button';rm.title='ลบวันนี้';
   rm.style.cssText='width:34px;height:36px;border:1px solid #fecdd3;background:#fff1f2;color:#be123c;border-radius:10px;font-weight:700;cursor:pointer';
   rm.onclick=()=>{slots.splice(idx,1);renderSlots()};
   row.append(sel,st,en,rm);
   list.append(row);
  });
 }
 addBtn.onclick=()=>{slots.push({weekday:slots.length?((slots[slots.length-1].weekday%7)+1):6,start:'18:00',end:'19:30'});renderSlots()};
 renderSlots();
 return {
  el:wrap,
  getSlots:()=>slots.filter(x=>x.weekday>=1&&x.weekday<=7&&x.start&&x.end),
  formatText:()=>slots.filter(x=>x.weekday>=1&&x.weekday<=7).map(x=>{const d=DAYS.find(k=>k[0]===x.weekday)?.[1]||'';return `${d} ${x.start}–${x.end} น.`}).join(', ')
 };
}

const code=input('BA-… หรือรหัสนักเรียน'),details=node('div'),msg=node('p');msg.role='status';
const demo=!!window.BioDemo;
if(demo)code.value='BA-DEMO-005';
const find=action('ค้นบัญชี',async()=>{
 details.replaceChildren();msg.textContent='กำลังค้นหา…';find.disabled=true;
 const key=code.value.trim();
 try{
  if(!key)throw Error('กรอกรหัสที่นักเรียนส่งมา');
  const user=await rpc('bioare_lookup17',{p_code:key});
  if(key!==code.value.trim())return;
  if(!user?.uid)throw Error('ไม่พบบัญชี ตรวจการติดตั้ง SQL 17');
  msg.textContent='';draw(user,key)
 }catch(e){msg.textContent=e.message}finally{find.disabled=false}
});
code.oninput=()=>{msg.textContent='';details.replaceChildren()};
const top=node('div','','lookup17');top.append(label('รหัสจากบัตรสมาชิก',code),find);
host.append(node('h2','นักเรียนเก่า · เชื่อมทะเบียนและคอร์ส'),node('p',demo?'ทดลองค้นบัญชี BA-DEMO-005 ของน้องฟ้าใส แล้วเลือกเพิ่มคอร์สเดิม':'ขอรหัสจากบัตรของนักเรียนที่เข้าสู่ระบบแล้ว ตรวจตัวตนกับประวัติที่ครูมีอยู่ก่อนบันทึก พร้อมเลือกวันเรียนประจำได้เลย'),top,msg,details);

async function searchMatchingStudents(rawName,rawPhone){
 const sb=window.AreWarinAPI?.sb;
 if(!sb||demo)return [];
 const nm=String(rawName||'').trim();
 const digits=String(rawPhone||'').replace(/\D/g,'');
 const seen=new Map();
 const addRows=rows=>{for(const r of rows||[]){if(r?.id&&!seen.has(r.id))seen.set(r.id,r)}};
 try{
  if(digits.length>=9){
   const r1=await sb.from('os_students').select('id,student_code,display_name,phone,grade,school,status,archived,auth_user_id').or(`phone_key.eq.${digits},phone.ilike.%${digits.slice(-8)}%`).limit(6);
   addRows(r1.data);
  }
  if(nm.length>=2){
   const safe=nm.replace(/[%_,()]/g,' ').trim();
   if(safe){
    const r2=await sb.from('os_students').select('id,student_code,display_name,phone,grade,school,status,archived,auth_user_id').ilike('display_name',`%${safe}%`).limit(6);
    addRows(r2.data);
   }
  }
 }catch{}
 return [...seen.values()];
}

function draw(u,key){
 const badge=node('div','','account17');badge.append(node('strong',u.name+' · '+(u.line?'บัญชี LINE':'บัญชีสมาชิก')),node('p',u.student?'เชื่อมทะเบียนแล้ว · '+(u.code||'มีทะเบียน'):'ยังไม่เชื่อมทะเบียน'),node('small','คอร์สปัจจุบัน · '+(u.courses.join(' / ')||'ยังไม่มีคอร์ส')));
 const mode=node('select'),old=input('รหัสนักเรียนในทะเบียนเดิม'),name=input('ชื่อและนามสกุลตามทะเบียน'),phone=input('เบอร์โทรนักเรียน','tel'),grade=input('เช่น ม.6'),school=input('โรงเรียน'),catalog=node('select'),kind=node('select');
 if(u.student)mode.add(new Option('เพิ่มคอร์สในทะเบียนที่เชื่อมแล้ว','linked'));
 else{mode.add(new Option('มีทะเบียนเก่า · เชื่อมด้วยรหัสนักเรียน','existing'));mode.add(new Option('ยังไม่มีทะเบียน · สร้างจากข้อมูลที่ตรวจแล้ว','create'))}
 name.value=u.name==='สมาชิก'?'':u.name;
 if(demo){mode.value=u.student?'linked':'create';grade.value='ม.6';phone.value='0000000000';school.value='โรงเรียนตัวอย่าง'}
 catalog.add(new Option('เชื่อมทะเบียนอย่างเดียว',''));
 const choices=demo?window.BioDemo.courses:(window.state?.courses||[]);
 for(const c of choices){
  const already=u.course_ids?.includes(c.id)||(!u.course_ids&&u.courses.includes(c.name)&&choices.filter(v=>v.name===c.name).length===1);
  const option=new Option(c.name+(already?' · มีแล้ว':c.active===false?' (ปิดรับสมัคร)':''),c.id);
  option.disabled=!!already;catalog.add(option);
 }
 kind.add(new Option('แบบแพ็กเกจ','package'));kind.add(new Option('รายชั่วโมง','hourly'));
 const qty=value=>Object.assign(input('','number'),{step:'.01',min:0,max:10000,value});
 const total=qty(demo?10:''),used=qty(demo?4:0),rate=qty(200);
 const check=(text)=>{const i=input('','checkbox'),l=node('label','','tick17');l.append(i,node('span',text));return [i,l]};
 const [verified,paidLabel]=check('ครูตรวจหลักฐานยอดที่ชำระไว้แล้ว'),[checked,okLabel]=check('ตรวจชื่อและยืนยันแล้วว่าเป็นเจ้าของบัญชีและคอร์สนี้');
 const matchBox=node('div');matchBox.hidden=true;
 matchBox.style.cssText='margin:12px 0;padding:14px 16px;border-radius:16px;border:1px solid #fcd34d;background:#fffbeb;color:#78350f;display:grid;gap:8px;font-size:13.5px';
 const grid=node('div','','grid17'),extra=node('div','','grid17'),summary=node('div','','summary17'),feedback=node('p');feedback.role='status';
 const add=(box,text,control)=>{const n=label(text,control);box.append(n);return n};
 add(grid,'การเชื่อมบัญชี',mode);
 const oldBox=add(grid,'รหัสทะเบียนเดิม',old),nm=add(grid,'ชื่อจริงนักเรียน',name),tel=add(grid,'โทรศัพท์',phone),level=add(grid,'ระดับชั้น',grade),sch=add(grid,'โรงเรียน',school);
 add(grid,'วิชาที่เรียนอยู่',catalog);
 add(extra,'รูปแบบการเรียน',kind);add(extra,'ชั่วโมงที่ซื้อหรือชำระไว้',total);add(extra,'เรียนสะสมแล้ว (ชม.)',used);const rateBox=add(extra,'ราคา (บาท/ชม.)',rate);
 const slotsEditor=buildSlotsEditor([]);
 extra.append(slotsEditor.el);

 async function showMatches(customName,customPhone){
  if(u.student)return;
  const rows=await searchMatchingStudents(customName??name.value,customPhone??phone.value);
  matchBox.replaceChildren();
  if(!rows.length){matchBox.hidden=true;return}
  matchBox.hidden=false;
  const title=node('strong','🔎 พบทะเบียนนักเรียนเดิมในระบบแล้ว (ไม่ต้องสร้างทะเบียนใหม่ — กดเลือกด้านล่างเพื่อเชื่อมได้เลย)');
  title.style.color='#92400e';
  matchBox.append(title);
  for(const s of rows){
   const row=node('div');
   row.style.cssText='display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;border-radius:12px;background:#fff;border:1px solid #fde68a';
   const infoEl=node('div');
   const linkedNote=s.auth_user_id?' · ⚠️ เชื่อมบัญชีอื่นแล้ว':(s.archived||s.status!=='active')?' · ⚠️ สถานะ '+s.status:' · พร้อมเชื่อม';
   infoEl.append(node('strong',`${s.display_name||'ไม่มีชื่อ'} (${s.student_code||'ไม่มีรหัส'})`));
   const sub=node('div',`${s.phone||'ไม่มีเบอร์'}${s.grade?' · '+s.grade:''}${s.school?' · '+s.school:''}${linkedNote}`);
   sub.style.cssText='font-size:12px;color:#64748b;margin-top:2px';
   infoEl.append(sub);
   row.append(infoEl);
   if(!s.auth_user_id&&!s.archived&&s.status==='active'&&s.student_code){
    const pickBtn=node('button','ใช้ทะเบียนนี้เชื่อมเลย');
    pickBtn.type='button';
    pickBtn.style.cssText='border:0;border-radius:10px;padding:8px 13px;background:#6d28d9;color:#fff;font-weight:700;font-size:12.5px;cursor:pointer';
    pickBtn.onclick=()=>{
     mode.value='existing';
     old.value=s.student_code;
     name.value=s.display_name||'';
     feedback.textContent='เลือกทะเบียนเดิม '+s.student_code+' ให้แล้ว · ติ๊กยืนยันด้านล่างแล้วกด "ยืนยันการเชื่อม" ได้เลย';
     update();
    };
    row.append(pickBtn);
   }
   matchBox.append(row);
  }
 }

 const save=action('ยืนยันการเชื่อม',async()=>{
  if(save.disabled||!checked.checked)return;
  const cleanPhone=phone.value.replace(/\D/g,'');
  const studySlots=slotsEditor.getSlots();
  const schedTxt=slotsEditor.formatText();
  const info={student_code:old.value.trim(),name:name.value.trim(),phone:cleanPhone,grade:grade.value.trim(),school:school.value.trim(),course:catalog.value,type:kind.value,total:+total.value,used:+used.value,rate:+rate.value,verified:verified.checked,checked:true,study_slots:studySlots,study_schedule_text:schedTxt};
  if(!confirm('บันทึกให้ '+u.name+' · '+catalog.selectedOptions[0].text+(schedTxt?'\nวันเรียน: '+schedTxt:'')+'\n'+summary.textContent+'\nไม่มีการรับเงินหรือออกใบเสร็จใหม่'))return;
  details.inert=true;save.disabled=true;code.disabled=find.disabled=true;
  try{
   const data=await rpc('bioare_transfer17',{p_code:key,p_uid:u.uid,p_mode:mode.value,p_info:info});
   if(!data?.ok)throw Error('ยังไม่ยืนยัน กรุณาตรวจทะเบียนก่อนทำซ้ำ');
   window.AreWarinAPI?.sb?.functions?.invoke('bioare-notify',{body:{action:'dispatch-now'}}).catch(()=>{});
   msg.textContent='เชื่อมสำเร็จและส่งแจ้งเตือนเข้า LINE แล้ว · '+data.name+(data.course?' · '+data.course:'')+(data.schedule?' ('+data.schedule+')':'')+' ให้นักเรียนกดรีเฟรชคอร์สของฉัน';
   details.replaceChildren();
   try{
    const fresh=await rpc('bioare_lookup17',{p_code:key});
    if(fresh?.uid!==u.uid||!fresh.student)throw Error();
    draw(fresh,key);
    msg.textContent+=' · เลือกวิชาถัดไปในบัญชีนี้ได้เลย';
   }catch{msg.textContent+=' · ค้นบัญชีอีกครั้งก่อนเพิ่มวิชาถัดไป'}
   if(demo)details.prepend(action('ดูฝั่งนักเรียน',()=>window.BioDemo.go('student')));
   msg.scrollIntoView({block:'nearest'});
  }catch(e){
   feedback.textContent=e.message;
   save.disabled=false;
   if(/พบชื่อหรือเบอร์ในทะเบียนเดิม/.test(String(e?.message||''))){showMatches(name.value,phone.value)}
  }finally{details.inert=false;code.disabled=find.disabled=false}
 });
 function update(){
  save.textContent=u.student?'เพิ่มคอร์สในบัญชีนี้':'ยืนยันการเชื่อม';
  const create=mode.value==='create',existing=mode.value==='existing',hourly=kind.value==='hourly';
  if(hourly&&total.value==='')total.value='0';
  oldBox.hidden=!existing;nm.hidden=!!u.student;tel.hidden=level.hidden=sch.hidden=!create;
  catalog.options[0].text=existing?'เชื่อมทะเบียนอย่างเดียว':'เลือกวิชา';
  const adding=!!catalog.value;
  extra.hidden=paidLabel.hidden=!adding;rateBox.hidden=!hourly;
  const balance=+(total.value-used.value).toFixed(2);
  summary.textContent=!adding?existing?'ใช้คอร์สที่มีอยู่ในทะเบียนเดิม':'เลือกวิชาจากคลังคอร์สเพื่อใส่ยอดยกมา':
   (balance<0&&hourly?'รอชำระ '+(-balance)+' ชม. · '+(-balance*rate.value).toFixed(2)+' บาท':'คงเหลือ '+balance+' ชม.')+' · ไม่มีการออกใบเสร็จใหม่';
  const phoneDigits=phone.value.replace(/\D/g,'');
  const totalMissing=hourly?total.value==='':(!total.value||Number(total.value)<=0);
  save.disabled=!checked.checked||!u.student&&!name.value.trim()||existing&&!old.value.trim()||create&&!/^\d{9,10}$/.test(phoneDigits)||!existing&&!adding||adding&&(totalMissing||used.value===''||!total.validity.valid||!used.validity.valid||(!hourly&&balance<=0)||hourly&&(!(rate.value>0)||!rate.validity.valid));
 }
 details.replaceChildren(badge,matchBox,grid,extra,paidLabel,summary,okLabel,feedback,save);
 details.oninput=ev=>{if(ev.target!==checked)checked.checked=false;update()};
 update();
 if(!u.student)showMatches(u.name,'');
}
})();
