(()=>{
const doc=document,host=doc.getElementById('carry17');
if(!host)return;
const node=(tag,txt='',cls='')=>{const n=doc.createElement(tag);n.textContent=txt;n.className=cls;return n};
const input=(placeholder='',type='text')=>Object.assign(node('input'),{type,placeholder,autocomplete:'off'});
const action=(name,fn)=>Object.assign(node('button',name,'primary16'),{type:'button',onclick:fn});
const label=(name,i)=>{const l=node('label',name);l.append(i);return l};
const rpc=async(name,args)=>{const {data,error}=await window.AreWarinAPI.sb.rpc(name,args);if(error)throw error;return data};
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
host.append(node('h2','นักเรียนเก่า · เชื่อมทะเบียนและคอร์ส'),node('p',demo?'ทดลองค้นบัญชี BA-DEMO-005 ของน้องฟ้าใส แล้วเลือกเพิ่มคอร์สเดิม':'ขอรหัสจากบัตรของนักเรียนที่เข้าสู่ระบบแล้ว ตรวจตัวตนกับประวัติที่ครูมีอยู่ก่อนบันทึก'),top,msg,details);
function draw(u,key){
 const badge=node('div','','account17');badge.append(node('strong',u.name+' · '+(u.line?'บัญชี LINE':'บัญชีสมาชิก')),node('p',u.student?'เชื่อมทะเบียนแล้ว · '+(u.code||'มีทะเบียน'):'ยังไม่เชื่อมทะเบียน'),node('small','คอร์สปัจจุบัน · '+(u.courses.join(' / ')||'ยังไม่มีคอร์ส')));
 const mode=node('select'),old=input('รหัสนักเรียนในทะเบียนเดิม'),name=input('ชื่อและนามสกุลตามทะเบียน'),phone=input('เบอร์โทรนักเรียน','tel'),grade=input('เช่น ม.6'),school=input('โรงเรียน'),catalog=node('select'),kind=node('select');
 if(u.student)mode.add(new Option('เพิ่มคอร์สในทะเบียนที่เชื่อมแล้ว','linked'));
 else{mode.add(new Option('มีทะเบียนเก่า · เชื่อมด้วยรหัสนักเรียน','existing'));mode.add(new Option('ยังไม่มีทะเบียน · สร้างจากข้อมูลที่ตรวจแล้ว','create'))}
 name.value=u.name==='สมาชิก'?'':u.name;
 if(demo){mode.value=u.student?'linked':'create';grade.value='ม.6';phone.value='0000000000';school.value='โรงเรียนตัวอย่าง'}
 catalog.add(new Option('เชื่อมทะเบียนอย่างเดียว',''));
 const choices=demo?window.BioDemo.courses:state.courses;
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
 const grid=node('div','','grid17'),extra=node('div','','grid17'),summary=node('div','','summary17'),feedback=node('p');feedback.role='status';
 const add=(box,text,control)=>{const n=label(text,control);box.append(n);return n};
 add(grid,'การเชื่อมบัญชี',mode);
 const oldBox=add(grid,'รหัสทะเบียนเดิม',old),nm=add(grid,'ชื่อจริงนักเรียน',name),tel=add(grid,'โทรศัพท์',phone),level=add(grid,'ระดับชั้น',grade),sch=add(grid,'โรงเรียน',school);
 add(grid,'วิชาที่เรียนอยู่',catalog);
 add(extra,'รูปแบบการเรียน',kind);add(extra,'ชั่วโมงที่ซื้อหรือชำระไว้',total);add(extra,'เรียนสะสมแล้ว (ชม.)',used);const rateBox=add(extra,'ราคา (บาท/ชม.)',rate);
 const save=action('ยืนยันการเชื่อม',async()=>{
  if(save.disabled||!checked.checked)return;
  const info={student_code:old.value.trim(),name:name.value.trim(),phone:phone.value.trim(),grade:grade.value.trim(),school:school.value.trim(),course:catalog.value,type:kind.value,total:+total.value,used:+used.value,rate:+rate.value,verified:verified.checked,checked:true};
  if(!confirm('บันทึกให้ '+u.name+' · '+catalog.selectedOptions[0].text+'\n'+summary.textContent+'\nไม่มีการรับเงินหรือออกใบเสร็จใหม่'))return;
  details.inert=true;save.disabled=true;code.disabled=find.disabled=true;
  try{
   const data=await rpc('bioare_transfer17',{p_code:key,p_uid:u.uid,p_mode:mode.value,p_info:info});
   if(!data?.ok)throw Error('ยังไม่ยืนยัน กรุณาตรวจทะเบียนก่อนทำซ้ำ');
   msg.textContent='เชื่อมสำเร็จ · '+data.name+(data.course?' · '+data.course:'')+' ให้นักเรียนกดรีเฟรชคอร์สของฉัน';
   details.replaceChildren();
   try{
    const fresh=await rpc('bioare_lookup17',{p_code:key});
    if(fresh?.uid!==u.uid||!fresh.student)throw Error();
    draw(fresh,key);
    msg.textContent+=' · เลือกวิชาถัดไปในบัญชีนี้ได้เลย';
   }catch{msg.textContent+=' · ค้นบัญชีอีกครั้งก่อนเพิ่มวิชาถัดไป'}
   if(demo)details.prepend(action('ดูฝั่งนักเรียน',()=>window.BioDemo.go('student')));
   msg.scrollIntoView({block:'nearest'});
  }catch(e){feedback.textContent=e.message;save.disabled=false}finally{details.inert=false;code.disabled=find.disabled=false}
 });
 function update(){
  save.textContent=u.student?'เพิ่มคอร์สในบัญชีนี้':'ยืนยันการเชื่อม';
  const create=mode.value==='create',existing=mode.value==='existing',hourly=kind.value==='hourly';
  oldBox.hidden=!existing;nm.hidden=!!u.student;tel.hidden=level.hidden=sch.hidden=!create;
  catalog.options[0].text=existing?'เชื่อมทะเบียนอย่างเดียว':'เลือกวิชา';
  const adding=!!catalog.value;
  extra.hidden=paidLabel.hidden=!adding;rateBox.hidden=!hourly;
  const balance=+(total.value-used.value).toFixed(2);
  summary.textContent=!adding?existing?'ใช้คอร์สที่มีอยู่ในทะเบียนเดิม':'เลือกวิชาจากคลังคอร์สเพื่อใส่ยอดยกมา':
   (balance<0&&hourly?'รอชำระ '+(-balance)+' ชม. · '+(-balance*rate.value).toFixed(2)+' บาท':'คงเหลือ '+balance+' ชม.')+' · ไม่มีการออกใบเสร็จใหม่';
  save.disabled=!checked.checked||!u.student&&!name.value.trim()||existing&&!old.value.trim()||create&&!/^\d{9,10}$/.test(phone.value.trim())||!existing&&!adding||adding&&(!total.value||!used.value||!total.validity.valid||!used.validity.valid||(!hourly&&balance<=0)||hourly&&(!(rate.value>0)||!rate.validity.valid));
 }
 details.replaceChildren(badge,grid,extra,paidLabel,summary,okLabel,feedback,save);
 details.oninput=ev=>{if(ev.target!==checked)checked.checked=false;update()};update()
}
})();
