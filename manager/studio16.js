(()=>{
const el=(tag,text='',cls='')=>{const n=document.createElement(tag);n.textContent=text;n.className=cls;return n};
const button=(label,action,cls='')=>Object.assign(el('button',label,cls),{type:'button',onclick:action});
const field=(text,i)=>{const l=el('label',text);l.append(i);return l};
const db=()=>window.AreWarinAPI.sb;
function draw(){
 const host=document.getElementById('section-schedule'),select=document.getElementById('scheduleTutorFilter');
 if(!host||!select)return;
 let box=document.getElementById('editor16');if(!box){box=el('div','','studio16');box.id='editor16';host.prepend(box)}
 const tutor=activeScheduleTutorId||select.value;
 const who=el('select');for(const t of state.tutors)who.add(new Option(t.display_name,t.id));who.value=tutor;
 const changes=new Map(),msg=el('p'),grid=el('div','','week16'),scroll=el('div','','scroll16');scroll.append(grid);
 who.onchange=()=>{if(changes.size&&!confirm('ละทิ้งการแก้ไขที่ยังไม่ได้บันทึก?')){who.value=tutor;return}select.value=who.value;select.dispatchEvent(new Event('change',{bubbles:true}));draw()};
 box.replaceChildren(el('h2','ตารางว่างรายสัปดาห์'),field('ผู้สอน',who));
 const times=state.scheduleTemplates.filter(t=>t.active).sort((a,b)=>a.start_time.localeCompare(b.start_time));
 if(!times.length||!tutor){box.append(el('p','เลือกผู้สอนและเพิ่มช่วงเวลาในส่วนด้านล่าง'));return}
 const days=['เวลา','จ.','อ.','พ.','พฤ.','ศ.','ส.','อา.'];
 days.forEach(d=>grid.append(el('b',d)));
 const save=button('บันทึก',async()=>{
  if(!changes.size)return;
  box.inert=true;msg.textContent='กำลังบันทึก…';
  try{
   const {error}=await db().rpc('bioare_week16',{p_tutor:tutor,p_changes:[...changes.values()]});if(error)throw error;
   changes.clear();save.disabled=true;await loadAll();draw();document.getElementById('editor16')?.prepend(el('b','บันทึกตารางแล้ว'));
  }catch(e){msg.textContent='ตรวจสอบตารางอีกครั้ง · '+e.message}finally{box.inert=false}
 },'primary16');save.disabled=true;
 const refresh=()=>{save.disabled=!changes.size;save.textContent='บันทึก '+changes.size+' ช่อง';msg.textContent=changes.size?'ช่องที่มีกรอบคือรายการที่กำลังแก้ไข':'แตะช่องเพื่อเปิดหรือปิดเวลาเรียน ช่องที่มีผู้จองจะถูกล็อก'};
 for(const t of times){
  const label=t.start_time.slice(0,5)+'–'+t.end_time.slice(0,5);grid.append(el('b',label));
  for(let day=1;day<=7;day++){
   const old=state.schedules.find(x=>x.tutor_id===tutor&&+x.weekday===day&&x.time_template_id===t.id);
   const reserved=old&&(scheduleUsed(old.id)>0||!['available','blocked'].includes(old.status)),available=old?.status==='available',key=t.id+':'+day;
   let active=available;
   const b=button('',()=>{
    active=!active;
    if(available===active)changes.delete(key);else changes.set(key,{id:t.id,day,status:active?'available':'blocked',row:old?.id||null,version:old?.updated_at||null});
    display();refresh();
   });
   function display(){b.textContent=reserved?'ล็อก':active?'ว่าง':'ปิด';b.setAttribute('aria-label',days[day]+' '+label+' '+b.textContent);b.disabled=!!reserved;b.setAttribute('aria-pressed',String(active&&!reserved));b.classList.toggle('edited16',changes.has(key))}
   display();grid.append(b);
  }
 }
 refresh();box.append(msg,scroll,save,button('ยกเลิกการแก้ไข',draw));
}
async function billing(row,container,reload,valid){
 const box=el('div','','studio16');box.id='bill16';document.getElementById('bill16')?.remove();container.after(box);box.hidden=true;
 try{
  const {data,error}=await db().rpc('bioare_course16',{p_id:row.id});if(error)throw error;if(!valid())return;
  const v=data?.[0];if(!v?.local_hourly||v.shared)return;
  if(v.rate)row.unlimited=row.hourly=true;
  box.hidden=false;
  box.append(el('h3','ค่าเรียนรายชั่วโมง'),el('p','เรียนสะสม '+v.used+' ชม. · ชำระล่วงหน้า '+v.prepaid+' ชม. · ตัดชำระแล้ว '+v.paid+' ชม.'));
  if(v.rate)box.append(el('b','ค้าง '+v.due+' ชม. × '+v.rate+' บาท'));
  for(const entry of v.history||[])box.append(el('small',new Date(entry.date).toLocaleDateString('th-TH')+' · '+entry.hours+' ชม. · '+entry.amount+' บาท'));
  if(v.rate&&!+v.due)return;
  const input=Object.assign(el('input'),{type:'number',min:'.01',step:'.01',max:v.rate?v.due:99999,value:v.rate?v.due:v.suggested||''});
  const ref=Object.assign(el('input'),{maxLength:90,placeholder:'เลขอ้างอิงรายการรับเงิน'}),message=el('p');
  box.append(field(v.rate?'ชั่วโมงที่รับชำระ':'อัตราค่าเรียนต่อชั่วโมง',input));
  if(v.rate)box.append(field('อ้างอิง',ref));else box.append(el('p','เมื่อเปิดใช้ จะลงเวลาเกินชั่วโมงที่ซื้อไว้ได้และคิดยอดค้างตามอัตรานี้ โปรดตรวจสอบก่อนยืนยัน'));
  const save=button('',async()=>{
   if(!valid()||!input.reportValidity()||!(+input.value>0)||v.rate&&!ref.value.trim()){message.textContent='ตรวจสอบข้อมูลรับเงินให้ครบ';return}
   if(!confirm(save.textContent+' สำหรับ '+row.name+' · '+row.course+' ?'))return;
   save.disabled=true;
   try{
    const args=v.rate?{p_hours:+input.value,p_due:+v.due,p_reference:ref.value.trim()}:{p_rate:+input.value};
    const {error}=await db().rpc('bioare_pay16',{p_id:row.id,...args});if(error)throw error;
    if(valid())await reload();
   }catch(e){message.textContent=e.message;save.disabled=false}
  },'primary16');
  input.addEventListener('keydown',ev=>{if(ev.key==='Enter')ev.preventDefault()});ref.addEventListener('keydown',ev=>{if(ev.key==='Enter')ev.preventDefault()});input.oninput=()=>save.textContent=v.rate?'ตัดชำระ '+(+input.value*v.rate).toFixed(2)+' บาท':'เปิดใช้รายชั่วโมง '+input.value+' บาท/ชม.';input.oninput();
  box.append(save,message);
 }catch{if(valid()){box.hidden=false;box.textContent='โหลดข้อมูลค่าเรียนไม่สำเร็จ ตรวจสอบการติดตั้ง SQL 16'}}
}
window.Studio16={draw,billing};
})();