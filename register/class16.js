(()=>{
const $=id=>document.getElementById(id),demo=!!$('try'),db=()=>window.AreWarinAPI.sb;
const el=(tag,cls='',txt='')=>{let a=document.createElement(tag);a.className=cls;a.textContent=txt;return a};
const btn=(txt,onclick,cls='go16')=>Object.assign(el('button',cls,txt),{type:'button',onclick});
const row=(label,val)=>{const r=el('div','pair16');r.append(el('span','',label),el('b','',val||'—'));return r};
const n=x=>Number(x||0).toLocaleString('th-TH',{maximumFractionDigits:2}),date=x=>new Date(x).toLocaleDateString('th-TH',{dateStyle:'medium',timeZone:'Asia/Bangkok'}),today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Bangkok'});
const asset=k=>window.bioArt16?.[k]||'../website/assets/'+k+'.webp';
const field=(label,input)=>{const l=el('label','',label);l.append(input);return l};
const rpc=async(name,args)=>{const {data,error}=await db().rpc(name,args);if(error)throw error;return data};
let ctx,plan,profile;
const pop=el('dialog','pop16');document.body.append(pop);
function show(title){
 const bar=el('div','head16'),close=btn('×',()=>pop.close(),'close16'),b=el('div','body16');
 close.setAttribute('aria-label','ปิด');bar.append(el('h2','',title),close);pop.setAttribute('aria-label',title);pop.replaceChildren(bar,b);
 if(!pop.open)pop.showModal();pop.scrollTop=0;return b;
}
function picture(value,fallback){
 if(typeof value!=='string'||!value.trim())return fallback;
 if(/^https:\/\//i.test(value))return value;
 if(demo||!/^\/?(?:website\/assets|images|assets|uploads)\/[\w./%-]+$/i.test(value)||value.includes('..'))return fallback;
 return '../'+value.replace(/^\//,'');
}
function teacher(v){
 const t=el('div','teacher16'),pic=el('img');pic.alt='';
 const fallback=asset(/พี่อาร์/.test(v.teacher)?'ar-profile':'welcome');
 pic.src=picture(v.photo,fallback);pic.onerror=()=>{pic.onerror=null;pic.src=fallback};
 t.append(pic,el('span','',v.teacher||'รอระบุผู้สอน'));return t
}
function group(g){
 const box=el('div','class-group');
 const head=el('div','group-heading'),icon=el('i','fa-solid fa-user-group'),copy=el('div');
 copy.append(el('strong','',g.name||'เรียนกลุ่ม'),el('small','',[g.code,({online:'ออนไลน์',onsite:'ที่สถาบัน',hybrid:'ผสมผสาน'})[g.mode]].filter(Boolean).join(' · ')));
 head.append(icon,copy);
 if(g.members!=null)head.append(el('span','',g.members+(g.capacity?' / '+g.capacity:'')+' คน'));
 box.append(head);
 for(const x of g.slots||[]){
  const line=el('div','group-slot');
  line.append(el('i','fa-regular fa-calendar-days'),el('span','',['อาทิตย์','จันทร์','อังคาร','พุธ','พฤหัสบดี','ศุกร์','เสาร์','อาทิตย์'][x.day]),el('b','',x.start+' – '+x.end+' น.'));
  box.append(line)
 }
 return box;
}
function settle(e){
 const b=show('ทดลองรับชำระ'),i=Object.assign(el('input'),{type:'number',step:'.01',min:'.01',max:e.hours_used,value:e.hours_used,required:true}),sum=el('b');
 i.oninput=()=>sum.textContent=n(+i.value*e.info16.rate)+' บาท';i.oninput();
 b.append(el('p','','ข้อมูลจำลอง ไม่มีการโอนเงิน'),field('จำนวนชั่วโมงที่ชำระ',i),sum,btn('ยืนยันรับเงิน (ทดลอง)',()=>{if(i.reportValidity()){pop.close();window.demoSettle16(+i.value)}}))
}
function card(e,c,art,title){
 const v=e.info16||{},groups=v.groups?.length?v.groups:v.is_group?[{members:v.size}]:[],due=e.hourly&&+e.hours_used>0;
 if(v.cover)art.src=picture(v.cover,art.src);
 const paid=due?'มีชั่วโมงรอชำระ':v.verified?(Number(v.paid_amount)>0?'ชำระแล้ว · ฿'+n(v.paid_amount):'ชำระแล้ว'):v.partial_paid?('ชำระแล้ว ฿'+n(v.paid_amount)+' · ค้าง ฿'+n(v.remaining_amount)):v.carried?'คอร์สยกมา':e.hourly&&v.history?.length?'ไม่มียอดค้าง':v.pending?'รอตรวจสลิป':Number(v.paid_amount)>0?'ยืนยันยอดแล้ว ฿'+n(v.paid_amount):'รอตรวจสอบยอด';
 const type=groups.length?'เรียนกลุ่ม':e.hourly||v.local_hourly?'รายชั่วโมง':v.is_group===false?'เรียนเดี่ยว':'คอร์สเรียน';
 function open(){
  const b=show('รายละเอียดคอร์ส'),cover=el('div','cover16'),copy=el('div'),pic=art.cloneNode();pic.onerror=()=>{pic.onerror=null;pic.src=asset('welcome')};
  copy.append(el('h3','',title),teacher(v));cover.append(pic,copy);b.append(cover);
  if(v.carried)b.append(el('p','group16','คอร์สยกมาจากทะเบียนเก่า · ชั่วโมงสะสมรวมยอดเดิมแล้ว'));
  if(v.description)b.append(el('p','',v.description));
  if(Array.isArray(v.topics)&&v.topics.length){
   const list=el('details','topics16');list.append(el('summary','','หัวข้อที่เรียน · '+v.topics.length+' บท'));
   v.topics.forEach((x,i)=>list.append(el('p','',(i+1)+'. '+x)));b.append(list);
  }
  if(v.role)b.append(row('บทบาทผู้สอน',v.role));
  b.append(row('การชำระเงิน',paid),row('รูปแบบ',type),row('วันที่ลงทะเบียน',v.start?date(v.start):''),row('เวลาเรียน',v.time||'ดูตารางในห้องเรียน'));
  if(v.partial_paid){
   b.append(row('ยอดที่ยืนยันแล้ว','฿'+n(v.paid_amount)+' จาก ฿'+n(v.total_amount)),row('ยอดคงค้าง','฿'+n(v.remaining_amount)));
   const payRest=btn('💳 ชำระยอดคงค้าง & อัปสลิป →',()=>{pop.close();const pBtn=$('payCenterBtn20');if(pBtn)pBtn.click();else $('payAlerts20')?.scrollIntoView({behavior:'smooth'})});
   b.append(payRest);
  }else if(Number(v.paid_amount)>0){
   b.append(row('ยอดที่ยืนยันแล้ว','฿'+n(v.paid_amount)));
  }
  if(v.receipt)b.append(row('เลขเอกสาร',v.receipt));
  if(e.hourly){
   b.append(row('เรียนสะสม',n(e.lifetime)+' ชม.'),row('รอชำระ',n(e.hours_used)+' ชม.'+(v.rate?' · '+n(e.hours_used*v.rate)+' บาท':'')));
   if(v.rate)b.append(row('อัตราต่อชั่วโมง',n(v.rate)+' บาท'),row('ชำระไว้แล้ว',n(+v.prepaid + +v.paid)+' ชม.'));
   for(const z of v.history||[])b.append(row(date(z.date),n(z.hours)+' ชม. · '+n(z.amount)+' บาท'));
   if(demo&&due)b.append(btn('ทดลองตัดชำระ',()=>settle(e)));
  }else b.append(row('เรียนแล้ว',n(e.hours_used)+' ชม.'),row('คงเหลือ',e.hours_unlimited?'ไม่จำกัด':n(Math.max(0,e.hours_total-e.hours_used))+' ชม.'));
  groups.forEach(g=>b.append(group(g)));
  if(['active','completed'].includes(e.status))b.append(btn('เข้าห้องเรียน →',()=>{pop.close();Campus.openRoom(e.id||e.course_id)}));
  const doc=ctx.data.receipts?.find(r=>r.number&&r.number===v.receipt);
  if(doc?.token&&v.verified)b.append(btn('พิมพ์ใบเสร็จ',async ev=>{try{await AreWarinReceipt.download(doc.token)}catch{ev.target.textContent='เปิดเอกสารไม่สำเร็จ กรุณาลองอีกครั้ง'}},'soft16'))
 }
 c.querySelector('.course-copy').append(teacher(v));
 const top=c.querySelector('.course-top'),foot=c.querySelector('.course-actions'),tags=el('div','tags16');
 top.tabIndex=0;top.setAttribute('role','button');top.setAttribute('aria-label','รายละเอียด '+title);top.onclick=open;top.onkeydown=ev=>{if(['Enter',' '].includes(ev.key)){ev.preventDefault();open()}};
 tags.append(el('span',(due||v.partial_paid)?'due16':'',paid),el('span','',type));top.after(tags);
 groups.forEach(g=>foot.before(group(g)));
 if(e.hourly&&v.rate){const r=row('ยอดค้างชำระ',n(e.hours_used*v.rate)+' บาท');if(demo&&due)r.append(btn('ลองตัดชำระ',()=>settle(e),'soft16'));foot.before(r)}
 foot.prepend(btn('รายละเอียด',open,'soft16'));
}
async function prepare(db,data){
 // Background sync (never blocks initial login! PostgrestBuilder has .then, not .catch!)
 Promise.resolve(db.rpc('student_v261_sync_late_payment_requests')).catch(()=>{});
 const [a,b,c,pc]=await Promise.all(
  ['bioare_course16','bioare_plan16','bioare_home16','bioare_my_payment_center20'].map(async k=>{try{return await db.rpc(k)}catch(error){return {error}}})
 );
 data.plan16=b.data;data.home16=c.data;
 const center=(pc?.data&&pc.data.ok)?pc.data:null;
 data.paymentCenter20=center;
 if(center){
  data.installments20=Array.isArray(center.group_installments)?center.group_installments:[];
  data.v26Tuition={promptpay_id:center.promptpay_id||'1901001151577',orders:center.orders||[],installments:center.installments||[]};
  data.v26RegRequests=Array.isArray(center.requests)?center.requests:[];
  data.rawDue20=Array.isArray(center.raw_due)?center.raw_due:[];
 }else{
  const [inst,v26,v26req]=await Promise.all([
   (async()=>{try{return await db.rpc('bioare_my_installments20')}catch(error){return {error}}})(),
   (async()=>{try{return await db.rpc('student_v26_tuition_bootstrap')}catch(error){return {error}}})(),
   (async()=>{try{let r=await db.rpc('student_v263_registration_payment_requests');if(r.error)r=await db.rpc('student_v261_registration_payment_requests');return r}catch(error){return {error}}})()
  ]);
  data.installments20=Array.isArray(inst?.data)?inst.data:[];
  const v26Fallback=(v26?.data&&!v26.error)?v26.data:null;
  data.v26Tuition={promptpay_id:v26Fallback?.promptpay_id||'1901001151577',orders:v26Fallback?.orders||[],installments:v26Fallback?.installments||[]};
  data.v26RegRequests=Array.isArray(v26req?.data?.requests)?v26req.data.requests:[];
  data.rawDue20=[];
 }
 data.unavailable16=!!(a.error||b.error||c.error);
 for(const e of data.enrollments||[]){
  const v=Array.isArray(a.data)&&a.data.find(v=>v.id===e.id);if(!v)continue;e.info16=v;
  if(v.local_hourly&&v.rate!=null&&!v.shared)Object.assign(e,{hourly:true,lifetime:+v.used,hours_used:+v.due,hours_unlimited:true});
 }
}

async function save(patch,b){
 b.disabled=true;
 try{
  const next=demo?Object.assign(plan,patch):await rpc('bioare_plan16',{p_goal:patch.goal??null,p_exams:patch.exams??null});
  if(!Array.isArray(next?.exams))throw Error();ctx.data.plan16=next;pop.close();mount(ctx);
 }catch{b.disabled=false;b.textContent='บันทึกไม่สำเร็จ ลองอีกครั้ง'}
}
function planner(){
 const b=show('เป้าหมายและวันสอบ');b.classList.add('planner17');
 const ico=k=>el('i','fa-solid fa-'+k);
 const hero=el('div','goal17'),img=el('img');img.alt='';img.src=asset('course');
 const kicker=el('small','',' MY STUDY PLAN');kicker.prepend(ico('star'));
 const goal=Object.assign(el('input'),{maxLength:100,value:plan.goal??profile.goal??'',placeholder:'เช่น คณะวิทยาศาสตร์'});
 const goalSave=btn('บันทึกเป้าหมาย',ev=>save({goal:goal.value.trim()},ev.currentTarget),'goalSave17');goalSave.prepend(ico('check'));
 hero.append(img,kicker,field('คณะที่ใฝ่ฝัน',goal),goalSave);b.append(hero);
 const header=el('div','pTitle17'),list=el('div','agenda17');
 const count=el('small','',plan.exams.length+' / 25');
 if(plan.exams.length){
  header.append(ico('calendar-days'),el('b','','กำหนดสอบของฉัน'),count);b.append(header,list);
 }
 const form=el('div','new17'),head=el('div','pTitle17'),caption=el('b','','เพิ่มวันสอบ');
 head.append(ico('calendar-plus'),caption);
 const title=Object.assign(el('input'),{maxLength:80,placeholder:'เช่น A-Level ชีววิทยา'}),d=Object.assign(el('input'),{type:'date',min:today()});
 const remind=el('div','remind17',' เตือนล่วงหน้า'),chips=el('div','leads17'),hint=el('div','hint17'),err=el('div','error17');
 remind.prepend(ico('bell'));err.role='alert';hint.setAttribute('aria-live','polite');
 chips.setAttribute('role','group');chips.setAttribute('aria-label','เริ่มเตือนล่วงหน้า');
 let lead=7,index=-1;
 function update(){
  err.textContent='';
  for(const c of chips.children)c.setAttribute('aria-pressed',String(+c.dataset.days===lead));
  remind.hidden=chips.hidden=!d.value;
  if(!d.value||!d.validity.valid){hint.textContent='เพิ่มวันที่ภายหลังได้ ระบบจะเตือนเมื่อระบุวันสอบ';return}
  const first=new Date(Math.max(Date.parse(today()),Date.parse(d.value)-lead*86400000));
  hint.textContent='เริ่มเตือนในหน้าสมาชิก '+date(first);hint.prepend(ico('circle-check'));
 }
 for(const days of [0,1,3,7,14,30]){
  const c=btn(days?days+' วัน':'วันสอบ',()=>{lead=days;update()},'lead17');c.dataset.days=days;chips.append(c);
 }
 d.oninput=update;title.oninput=()=>{err.textContent=''};update();
 const submit=btn('บันทึกวันสอบ',ev=>{
  if(!title.value.trim()&&!d.value)return save({goal:goal.value.trim()},ev.currentTarget);
  if(!d.reportValidity())return;
  if(index<0&&plan.exams.length>=25){err.textContent='บันทึกได้สูงสุด 25 รายการ ลบวันสอบเก่าก่อนเพิ่มรายการใหม่';return}
  const exams=plan.exams.slice(),entry={title:title.value.trim()||'วันสอบของฉัน',date:d.value||null,lead:String(lead)};
  if(exams.some((x,i)=>i!==index&&x.title===entry.title&&x.date===entry.date)){err.textContent='มีการสอบนี้ในวันเดียวกันแล้ว';return}
  exams[index<0?exams.length:index]=entry;
  save({goal:goal.value.trim(),exams},ev.currentTarget);
 },'go16 save17');
 submit.prepend(ico('check'));
 const cancel=btn('ยกเลิก',()=>{index=-1;caption.textContent='เพิ่มวันสอบ';cancel.hidden=true;title.value=d.value='';lead=7;update()},'cancel17');cancel.hidden=true;head.append(cancel);
 submit.lastChild.textContent='บันทึกแผน';
 form.append(head,field('ชื่อการสอบ (ไม่บังคับ)',title),field('วันที่สอบ (ไม่บังคับ)',d),remind,chips,hint,err,submit);b.append(form);
 for(const {x,i} of plan.exams.map((x,i)=>({x,i})).sort((a,b)=>(a.x.date||'z').localeCompare(b.x.date||'z'))){
  const r=el('div','examRow17'),when=el('div','date17'),copy=el('div','examCopy17');
  if(x.date)when.append(el('b','',Number(x.date.slice(-2))),el('small','',new Date(x.date).toLocaleDateString('th-TH',{month:'short',timeZone:'Asia/Bangkok'})));
  else when.append(ico('calendar-days'));
  copy.append(el('b','',x.title),el('small','',x.date?date(x.date)+' · '+(x.date<today()?'สอบแล้ว':+x.lead?'เตือนก่อน '+x.lead+' วัน':'เตือนวันสอบ'):'รอกำหนดวันสอบ'));
  const edit=btn('',()=>{index=i;caption.textContent='แก้ไขวันสอบ';cancel.hidden=false;title.value=x.title;d.value=x.date;lead=+x.lead;update();form.scrollIntoView({block:'nearest'});title.focus({preventScroll:true})},'edit17');
  const del=btn('',ev=>{if(confirm('ลบวันสอบ '+x.title+' ออกจากแผน?'))save({exams:plan.exams.filter((_,j)=>i!==j)},ev.currentTarget)},'edit17');
  edit.append(ico('pen'));del.append(ico('trash-can'));edit.setAttribute('aria-label','แก้ไข '+x.title);del.setAttribute('aria-label','ลบ '+x.title);
  r.append(when,copy,edit,del);list.append(r)
 }
}
async function pay(x,noticeId){
 const b=show('ชำระค่าเรียน');b.classList.add('pay-sheet');
 const summary=el('div','fee-summary');
 summary.append(el('span','',x.title),el('small','','เลขใบสมัคร · '+x.number));
 b.append(summary);
 const fallback=()=>{const a=el('a','go16','ตรวจสอบใบสมัครและยอดชำระ →');a.href='enroll.html?service=status';b.append(a)};
 const args={p_phone:String(x.phone||'').replace(/\D/g,''),p_receipt_no:x.number};
 if(!demo&&(!args.p_phone||!x.number))return fallback();
 try{
  const v=demo?{...x,ok:true,can_pay:!x.sent,is_late:true,slip_submitted:x.sent}:await rpc('public_v266_late_payment_info',args);
  if(!v?.ok||!v.is_late||!demo&&v.receipt_no!==x.number||!(+v.amount>0)||!Number.isFinite(+v.amount))return fallback();
  summary.append(el('strong','',n(v.amount)+' บาท'),el('small','',x.date?'นัดชำระ '+date(x.date):'ยอดชำระ'));
  if(v.paid||v.payment_status==='paid')return b.append(el('p','','รับชำระแล้ว กรุณารีเฟรชข้อมูล'));
  if(!v.can_pay||(v.slip_submitted&&v.payment_status==='pending'))return b.append(el('p','',v.slip_submitted?'รอตรวจสลิป':'โปรดติดต่อทีมงานก่อนชำระ'));
  if(v.rejection_reason)b.append(el('p','',v.rejection_reason));
  if(demo)b.append(el('p','slip-demo','โหมดทดลอง · เลือกรูปตัวอย่างได้เลย ไม่ต้องโอนเงินจริง'));
  else{
   const id=String(v.promptpay_id||'').replace(/[- ]/g,'');
   if(!/^(?:\d{10}|\d{13}|\d{15})$/.test(id))return fallback();
   const qr=el('img','qr16');qr.alt='QR พร้อมเพย์';qr.referrerPolicy='no-referrer';
   if(noticeId){
    const {data,error}=await db().functions.invoke('bioare-notify',{body:{action:'payment20',id:noticeId}});
    if(!error&&data?.qr&&Number(data.amount)===Number(v.amount))qr.src=data.qr;
    else qr.src='https://promptpay.io/'+id+'/'+Number(v.amount).toFixed(2);
   }else qr.src='https://promptpay.io/'+id+'/'+Number(v.amount).toFixed(2);
   qr.onerror=fallback;b.append(qr,el('p','','สแกนด้วยแอปธนาคาร ตรวจสอบชื่อผู้รับและยอดก่อนโอน'));
  }
  const file=el('input');file.type='file';file.accept='image/jpeg,image/png,image/webp';file.required=true;
  const status=el('p');status.role='status';
  const send=btn('ส่งสลิปให้ตรวจสอบ',async()=>{
   if(!file.reportValidity())return;
   const f=file.files[0];if(!/^image\/(png|jpeg|webp)$/.test(f.type)||!f.size||f.size>5*1024*1024){status.textContent='ใช้รูป JPG PNG หรือ WebP ขนาดไม่เกิน 5 MB';return}
   send.disabled=true;status.textContent='กำลังส่งสลิป…';
   try{
    if(!demo){
     const start=await rpc('public_v267_start_late_slip_upload',{...args,p_file_name:f.name,p_mime_type:f.type,p_file_size:f.size});
     if(!start?.ok||!start.upload_token||!start.object_path)throw Error();
     const {error}=await db().storage.from('payment-slips').upload(start.object_path,f,{contentType:f.type,cacheControl:'3600',upsert:false});if(error)throw error;
     const done=await rpc('public_v267_finalize_late_slip_upload',{...args,p_upload_token:String(start.upload_token),p_slip_path:String(start.object_path)});if(!done?.ok&&!done?.success)throw Error();
    }
    // Notify Teacher LINE immediately after late slip upload (non-blocking)
    if(!demo){
     db().functions?.invoke('bioare-notify',{body:{action:'student-slip-alert',event:'v26_slip',courseName:x.title||'ค่าเรียน BioAre',amount:Number(v.amount||0),planLabel:'แนบสลิปชำระล่าช้า',receiptNo:x.number||''}}).catch(()=>{});
    }
    x.sent=true;send.hidden=true;file.disabled=true;status.textContent='ส่งแล้ว · รอตรวจสลิป';mount(ctx);
   }catch{send.disabled=false;status.textContent='ยังยืนยันการส่งไม่ได้ ตรวจสอบสถานะก่อนลองอีกครั้ง'}
  });
  const picker=el('label','slip-pick'),filename=el('b','','เลือกรูปสลิปโอนเงิน'),preview=el('img');
  preview.alt='ตัวอย่างสลิปที่เลือก';preview.hidden=true;
  picker.append(el('i','fa-solid fa-cloud-arrow-up'),filename,el('small','','JPG, PNG หรือ WebP ไม่เกิน 5 MB'),file,preview);
  file.onchange=()=>{
   const f=file.files[0];status.textContent='';preview.hidden=true;filename.textContent=f?.name||'เลือกรูปสลิปโอนเงิน';
   if(!f)return;
   if(!['image/jpeg','image/png','image/webp'].includes(f.type)||!f.size||f.size>5242880){file.value='';status.textContent='ตรวจชนิดและขนาดรูปอีกครั้ง';return}
   const reader=new FileReader();reader.onload=()=>{if(file.files[0]===f){preview.src=reader.result;preview.hidden=false}};reader.readAsDataURL(f);
  };
  send.prepend(el('i','fa-solid fa-paper-plane'));
  b.append(picker,send,status);
 }catch{fallback()}
}
function returningStudent(code){
 const help=el('section','returning-student'),heading=el('h3','','เคยเรียนกับพี่อาร์แล้ว?');
 heading.prepend(el('i','fa-solid fa-link'));
 const ticket=el('div','member-ticket'),label=el('div'),number=el('code','',code);
 label.append(el('small','','รหัสสมาชิก'),number);
 const status=el('small','copy-status');
 status.setAttribute('role','status');
 const copy=btn('คัดลอก',async()=>{
  try{
   await navigator.clipboard.writeText(code);
   copy.replaceChildren(el('i','fa-solid fa-check'),'คัดลอกแล้ว');
   status.textContent='คัดลอกรหัสแล้ว ส่งให้พี่อาร์ในแชตส่วนตัวได้เลย';
  }catch{
   const range=document.createRange();range.selectNodeContents(number);
   const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);
   status.textContent='แตะรหัสค้างไว้ แล้วเลือกคัดลอก';
  }
 },'copy-member');
 copy.prepend(el('i','fa-regular fa-copy'));
 ticket.append(label,copy);
 help.append(heading,el('p','','ส่งรหัสนี้ให้พี่อาร์ในแชตส่วนตัวเพื่อเชื่อมประวัติการเรียนเดิม ไม่ต้องสมัครหรือจ่ายซ้ำ'),ticket,status);
 return help;
}
function compressSlip20(file){
 return new Promise((resolve,reject)=>{
  const fallback=()=>{
   const r=new FileReader();
   r.onload=()=>{const du=String(r.result||'');resolve({blob:file,dataUrl:du,b64:du.split(',')[1]||'',name:file.name,type:file.type||'image/jpeg'})};
   r.onerror=()=>reject(new Error('อ่านไฟล์สลิปไม่สำเร็จ'));
   r.readAsDataURL(file);
  };
  if(!file||!file.type?.startsWith('image/')||file.size<=450*1024)return fallback();
  try{
   const url=URL.createObjectURL(file),img=new Image();
   img.onload=()=>{
    try{
     URL.revokeObjectURL(url);
     const max=1400;let w=img.naturalWidth||img.width,h=img.naturalHeight||img.height;
     if(w>max||h>max){const sc=max/Math.max(w,h);w=Math.round(w*sc);h=Math.round(h*sc)}
     const cv=document.createElement('canvas');cv.width=w;cv.height=h;
     const cx=cv.getContext('2d');if(!cx)return fallback();
     cx.fillStyle='#ffffff';cx.fillRect(0,0,w,h);cx.drawImage(img,0,0,w,h);
     const du=cv.toDataURL('image/jpeg',0.82),b64=du.split(',')[1]||'';
     if(!b64)return fallback();
     cv.toBlob(blob=>{
      const safe=(file.name||'slip').replace(/\.[^.]+$/,'')+'.jpg';
      resolve({blob:blob||file,dataUrl:du,b64,name:safe,type:'image/jpeg'});
     },'image/jpeg',0.82);
    }catch{fallback()}
   };
   img.onerror=()=>{URL.revokeObjectURL(url);fallback()};
   img.src=url;
  }catch{fallback()}
 });
}
function buildQrCard20(ppId,amount,customQrSrc=''){
 const id=String(ppId||'1901001151577').replace(/\D/g,'')||'1901001151577';
 const card=el('div','qr-card20');
 const badge=el('div','qr-badge20','พร้อมเพย์ · ยอดอัตโนมัติ');
 const frame=el('div','qr-frame20');
 const qr=el('img','qr16');qr.alt='QR พร้อมเพย์';qr.referrerPolicy='no-referrer';
 qr.src=customQrSrc||('https://promptpay.io/'+id+'/'+Number(amount||0).toFixed(2)+'.png');
 qr.onerror=()=>{qr.onerror=null;qr.src='https://promptpay.io/'+id+'/'+Number(amount||0).toFixed(2)};
 frame.append(qr);
 const bank=el('div','qr-bank20');
 const accText=el('div');
 accText.append(el('b','','ธ.กรุงไทย · 664-3-43697-4'),el('small','','ชื่อบัญชี อาวริน · พร้อมเพย์ '+id));
 const cp=btn('คัดลอกเลขบัญชี',async()=>{
  try{await navigator.clipboard.writeText('6643436974');cp.textContent='✓ คัดลอกแล้ว';setTimeout(()=>{cp.textContent='คัดลอกเลขบัญชี'},2000)}catch{}
 },'qr-copy20');
 bank.append(accText,cp);
 card.append(badge,frame,el('p','qr-hint20','สแกนด้วยแอปธนาคาร ยอด '+n(amount)+' บาท จะขึ้นให้อัตโนมัติ'),bank);
 return card;
}
async function payV26Installment(order,inst){
 const remain=Math.max(0,Number(inst.amount_due||0)-Number(inst.amount_paid||0));
 const totalCount=Math.max(1,Number(order.installment_count||1));
 const isInst=order.payment_mode==='installment';
 const b=show(isInst?`ชำระงวดที่ ${inst.installment_no} / ${totalCount}`:'ชำระค่าเรียนค้างชำระ');b.classList.add('pay-sheet','pay-sheet20');
 const hero=el('div','pay-hero20');
 const paidPct=Number(order.total_amount)>0?Math.min(100,Math.round((Number(order.paid_amount||0)/Number(order.total_amount))*100)):0;
 hero.append(
  el('span','pay-kicker20',isInst?`แบ่งชำระ ${totalCount} งวด · ดอกเบี้ย 0%`:'ชำระค่าเรียนภายหลัง'),
  el('h3','',order.course_text||order.title||'ค่าเรียน BioAre'),
  el('div','pay-amount20','฿'+n(remain)),
  el('small','',(inst.due_date?'กำหนดชำระ: '+date(inst.due_date)+' · ':'')+'ชำระแล้ว '+n(order.paid_amount||0)+' / '+n(order.total_amount||0)+' บาท ('+paidPct+'%)')
 );
 const bar=el('div','pay-bar20'),fill=el('span');fill.style.width=paidPct+'%';bar.append(fill);
 hero.append(bar);
 b.append(hero);
 if(inst.status==='paid')return b.append(el('div','pay-done20','✓ งวดนี้ชำระเรียบร้อยแล้ว ขอบคุณครับ!'));
 if(inst.status==='pending_verification')return b.append(el('div','pay-wait20','⏳ ส่งสลิปแล้ว · อยู่ระหว่างรอครูพี่อาร์ตรวจสอบ เมื่ออนุมัติแล้วระบบจะแจ้งเตือนเข้า LINE ทันที'));
 if(inst.status==='rejected')b.append(el('div','pay-rej20','⚠️ สลิปเดิมยังไม่ผ่านการตรวจ กรุณาตรวจสอบยอดและแนบสลิปใหม่อีกครั้ง'));
 const ppId=order.promptpay_id||ctx.data.v26Tuition?.promptpay_id||'1901001151577';
 b.append(buildQrCard20(ppId,remain));
 const file=el('input');file.type='file';file.accept='image/*';file.required=true;
 const noteInput=el('input');noteInput.type='text';noteInput.placeholder='หมายเหตุเพิ่มเติม (ไม่บังคับ เช่น เวลาที่โอน)';noteInput.className='pay-note20';
 const status=el('p','pay-status20');status.role='status';
 let prepared=null;
 const picker=el('label','slip-pick'),filename=el('b','','แตะเพื่อเลือกรูปสลิปโอนเงิน'),preview=el('img');
 preview.alt='ตัวอย่างสลิป';preview.hidden=true;
 picker.append(el('i','fa-solid fa-cloud-arrow-up'),filename,el('small','','รองรับรูปจากมือถือทุกขนาด (ย่อภาพอัตโนมัติ)'),file,preview);
 file.onchange=async()=>{
  const f=file.files[0];status.textContent='';preview.hidden=true;prepared=null;filename.textContent=f?.name||'แตะเพื่อเลือกรูปสลิปโอนเงิน';
  if(!f)return;
  if(!f.type?.startsWith('image/')||f.size>12*1024*1024){file.value='';status.textContent='กรุณาเลือกไฟล์รูปภาพไม่เกิน 12 MB';return}
  try{prepared=await compressSlip20(f);preview.src=prepared.dataUrl;preview.hidden=false}
  catch{status.textContent='อ่านไฟล์รูปไม่สำเร็จ ลองเลือกใหม่อีกครั้ง'}
 };
 const send=btn('ส่งสลิปชำระเงินให้ตรวจสอบ →',async()=>{
  if(!prepared){status.textContent='กรุณาแนบรูปสลิปก่อนกดส่ง';return}
  send.disabled=true;status.textContent='กำลังอัปโหลดสลิป…';
  try{
   const safe=prepared.name.replace(/[^\w.ก-๙-]+/g,'-');
   const path=`${ctx.user.id}/v26-tuition/${inst.id}/${Date.now()}-${safe}`;
   const {error:upErr}=await db().storage.from('portal-slips').upload(path,prepared.blob,{contentType:prepared.type,upsert:false});
   if(upErr)throw upErr;
   const {error:rpcErr}=await db().rpc('student_v26_submit_tuition_slip',{p_installment_id:inst.id,p_storage_path:path,p_original_filename:prepared.name,p_note:noteInput.value.trim()});
   if(rpcErr){await db().storage.from('portal-slips').remove([path]).catch(()=>{});throw rpcErr}
   // Notify Teacher LINE immediately after V26 installment/late slip upload (non-blocking)
   db().functions?.invoke('bioare-notify',{body:{action:'student-slip-alert',event:'v26_slip',courseName:order.course_text||order.title||'ค่าเรียน BioAre',amount:remain,planLabel:isInst?`แบ่งชำระ · งวดที่ ${inst.installment_no}/${totalCount}`:'ชำระค่าเรียนค้างชำระ',receiptNo:order.receipt_no||order.order_no||''}}).catch(()=>{});
   inst.status='pending_verification';
   order.status='slip_submitted';
   send.hidden=true;file.disabled=true;noteInput.disabled=true;
   status.className='pay-done20';
   status.textContent='✓ ส่งสลิปเรียบร้อยแล้ว! เมื่อครูพี่อาร์อนุมัติ ระบบจะแจ้งเตือนเข้า LINE ของคุณอัตโนมัติ';
   mount(ctx);
  }catch(err){send.disabled=false;status.textContent='ส่งไม่สำเร็จ: '+(err?.message||'ลองใหม่อีกครั้ง')}
 },'go16 pay-submit20');
 send.prepend(el('i','fa-solid fa-paper-plane'));
 b.append(picker,noteInput,send,status);
}
async function payInstallment2(inst){
 const p1=Math.max(1,Math.min(99,Math.round(Number(inst.first_pct||60))));
 const p2=100-p1;
 const b=show('ชำระผ่อนงวดที่ 2 ('+p2+'%)');b.classList.add('pay-sheet','pay-sheet20');
 const hero=el('div','pay-hero20');
 const pctBar=inst.second_status==='paid'?100:inst.first_status==='paid'?p1:Math.round(p1/2);
 hero.append(
  el('span','pay-kicker20',`แบ่งชำระ 2 งวด · งวดที่ 2 (${p2}%)`),
  el('h3','',inst.course_name||'คลาสกลุ่ม'),
  el('div','pay-amount20','฿'+n(inst.second_amount)),
  el('small','','เลขที่ '+(inst.receipt_no||'—')+' · งวดที่ 1 ('+p1+'%) ชำระแล้ว '+n(inst.first_amount)+' บ. · กำหนดงวด 2: '+date(inst.second_due_date))
 );
 const bar=el('div','pay-bar20'),fill=el('span');fill.style.width=pctBar+'%';bar.append(fill);
 hero.append(bar);
 b.append(hero);
 if(inst.second_status==='paid')return b.append(el('div','pay-done20','✓ ชำระครบทั้ง 2 งวดเรียบร้อยแล้ว ขอบคุณครับ!'));
 if(inst.second_status==='pending')return b.append(el('div','pay-wait20','⏳ ส่งสลิปงวดที่ 2 แล้ว · อยู่ระหว่างรอครูพี่อาร์ตรวจสอบ เมื่ออนุมัติแล้วระบบจะแจ้งเตือนเข้า LINE ทันที'));
 if(inst.second_rejection_reason)b.append(el('div','pay-rej20','⚠️ '+inst.second_rejection_reason));
 b.append(buildQrCard20('1901001151577',inst.second_amount));
 const file=el('input');file.type='file';file.accept='image/*';file.required=true;
 const status=el('p','pay-status20');status.role='status';
 let prepared=null;
 const picker=el('label','slip-pick'),filename=el('b','','แตะเพื่อเลือกรูปสลิปงวดที่ 2'),preview=el('img');
 preview.alt='ตัวอย่างสลิปงวดที่ 2';preview.hidden=true;
 picker.append(el('i','fa-solid fa-cloud-arrow-up'),filename,el('small','','รองรับรูปจากมือถือทุกขนาด (ย่อภาพอัตโนมัติ)'),file,preview);
 file.onchange=async()=>{
  const f=file.files[0];status.textContent='';preview.hidden=true;prepared=null;filename.textContent=f?.name||'แตะเพื่อเลือกรูปสลิปงวดที่ 2';
  if(!f)return;
  if(!f.type?.startsWith('image/')||f.size>12*1024*1024){file.value='';status.textContent='กรุณาเลือกไฟล์รูปภาพไม่เกิน 12 MB';return}
  try{prepared=await compressSlip20(f);preview.src=prepared.dataUrl;preview.hidden=false}
  catch{status.textContent='อ่านไฟล์รูปไม่สำเร็จ ลองเลือกใหม่อีกครั้ง'}
 };
 const send=btn('ส่งสลิปงวดที่ 2 ให้ตรวจสอบ →',async()=>{
  if(!prepared){status.textContent='กรุณาแนบรูปสลิปงวดที่ 2 ก่อนส่ง';return}
  send.disabled=true;status.textContent='กำลังอัปโหลดสลิปงวดที่ 2…';
  try{
   const {data,error}=await db().functions.invoke('create-enrollment',{body:{action:'pay_installment_second',installmentId:inst.id,fileData:prepared.b64,fileName:prepared.name,mimeType:prepared.type}});
   if(error){let m=error.message;try{const j=await error.context?.clone?.().json();if(j?.message)m=j.message}catch{}throw new Error(m)}
   if(!data?.success)throw new Error(data?.message||'ส่งไม่สำเร็จ');
   inst.second_status='pending';send.hidden=true;file.disabled=true;
   status.className='pay-done20';
   status.textContent='✓ ส่งสลิปงวดที่ 2 เรียบร้อยแล้ว! เมื่อครูพี่อาร์อนุมัติ ระบบจะแจ้งเตือนเข้า LINE ของคุณอัตโนมัติ';
   mount(ctx);
  }catch(err){send.disabled=false;status.textContent='ส่งไม่สำเร็จ: '+(err?.message||'ลองใหม่อีกครั้ง')}
 },'go16 pay-submit20');
 send.prepend(el('i','fa-solid fa-paper-plane'));
 b.append(picker,send,status);
}
let openedNotice='';
async function openNotice20(){
 const key=new URLSearchParams(location.search).get('section')||'';
 if(!/^notice-[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(key)||key===openedNotice||demo)return;
 openedNotice=key;
 const id=key.slice(7);
 const b=show('ข้อความจากน้องไมโท'),loading=el('p','','กำลังตรวจสอบรายการ…');b.append(loading);
 try{
  const v=await rpc('bioare_my_action20',{p_id:id});
  if(!b.isConnected||!pop.open)return;
  if(!v){loading.textContent='รายการนี้สิ้นสุดแล้ว หรือไม่ได้อยู่ในบัญชีนี้ กรุณาตรวจสอบบัญชีและสถานะล่าสุดก่อนชำระ';return}
  b.replaceChildren(el('h3','',v.title||'คอร์สของฉัน'));
  if(v.kind==='late'){
   const item=ctx.data.home16?.late?.find(x=>x.number&&x.number===v.number);
   if(item)return pay(item,id);
   const v26Ord=(ctx.data.v26Tuition?.orders||[]).find(o=>v.number&&(o.order_no===v.number||o.receipt_no===v.number));
   if(v26Ord){
    const nextInst=(ctx.data.v26Tuition?.installments||[]).filter(i=>String(i.order_id)===String(v26Ord.id)).sort((a,b)=>Number(a.installment_no)-Number(b.installment_no)).find(i=>!['paid','cancelled'].includes(i.status));
    if(nextInst)return payV26Installment(v26Ord,nextInst);
   }
   b.append(el('p','','ไม่พบยอดค้างของรายการนี้ โปรดตรวจสถานะก่อนโอน'));
  }else if(v.kind==='paid'){
   const doc=ctx.data.receipts?.find(x=>x.number&&x.number===v.receipt&&+x.amount===+v.amount)||ctx.data.receipts?.find(x=>x.number&&x.number===v.receipt);
   b.append(row('ยอดชำระแล้ว',n(v.amount)+' บาท'));
   if(v.date)b.append(row('วันที่ชำระ',date(v.date)));
   if(v.hours)b.append(row('จำนวนชั่วโมง',n(v.hours)+' ชม.'));
   if(doc?.token){
    b.append(row('เลขใบเสร็จ',doc.number),btn('เปิดใบเสร็จ PDF →',async ev=>{
     const target=ev.currentTarget;target.disabled=true;
     try{await window.AreWarinReceipt.download(doc.token)}catch{target.textContent='เปิดใบเสร็จอีกครั้ง'}finally{target.disabled=false}
    }));
   }else b.append(el('p','',v.hourly?'บันทึกรับชำระรายชั่วโมงแล้ว':'ยังไม่มีไฟล์ใบเสร็จสำหรับรายการนี้ กรุณาติดต่อพี่อาร์'));
  }else if(v.kind==='hour16'){
   const {data,error}=await db().functions.invoke('bioare-notify',{body:{action:'payment20',id}});
   if(error||!data?.amount)throw Error();
   b.append(row('ชั่วโมงค้าง',n(data.hours)+' ชม.'),row('ยอดล่าสุด',n(data.amount)+' บาท'));
   if(data.qr){
    const img=el('img','qr16');img.alt='QR พร้อมเพย์';img.referrerPolicy='no-referrer';img.src=data.qr;
    b.append(img,el('p','','สแกนจ่ายผ่านพร้อมเพย์ ตรวจสอบชื่อผู้รับและยอดก่อนโอน แล้วส่งสลิปให้พี่อาร์ทางแชตส่วนตัว'));
   }else b.append(el('p','','ยังไม่พร้อมรับชำระ กรุณาติดต่อพี่อาร์'));
  }else if(v.kind==='low'||v.kind==='end'){
   const url=new URL('enroll.html',location.href);
   url.searchParams.set('source','bioare');
   url.searchParams.set('returning','1');
   url.searchParams.set('action','renew');
   if(v.course)url.searchParams.set('course',v.course);
   if(v.title)url.searchParams.set('title',v.title);
   if(v.kind==='end'){
    const ring=el('img');ring.src='../Notify/mito19/complete.png';ring.alt='เรียนครบ 100%';
    ring.style.cssText='width:96px;height:96px;margin:4px auto 8px;display:block';
    b.append(ring,el('p','','ยินดีด้วย! เรียนครบตามคอร์สแล้ว เลือกต่อคอร์สหรือลงคอร์สถัดไปได้เลย (ระบบลิงก์ข้อมูลนักเรียนเก่าและแก้ระดับชั้นได้อัตโนมัติ)'));
   }else{
    b.append(el('p','','เลือกแพ็กเกจต่อคอร์ส (ระบบดึงข้อมูลนักเรียนเก่าให้อัตโนมัติและแก้ระดับชั้นได้)'));
   }
   b.append(btn(v.course?'ต่อคอร์สนี้เลย →':'เลือกคอร์สเรียนต่อ →',()=>location.assign(url.href)));
  }else if(v.kind==='holiday'){
   b.append(row('วันหยุด',date(v.starts)+(v.ends===v.starts?'':' – '+date(v.ends))),el('p','',v.note||'งดเรียนในช่วงนี้ พักผ่อนให้เต็มที่นะ'));
  }else if(v.kind==='inst1'||v.kind==='inst2'||v.kind==='instpaid'){
   const inst=ctx.data.installments20?.find(x=>x.id===v.installment_id);
   if(v.kind==='inst2'&&inst)return payInstallment2(inst);
   const p1=Math.max(1,Math.min(99,Math.round(Number(v.first_pct||60))));
   const p2=100-p1;
   b.append(row('ยอดรวมคอร์ส',n(v.total_amount)+' บาท'),row('งวดที่ 1 ('+p1+'%)','✓ ชำระแล้ว '+n(v.first_amount)+' บาท'));
   if(v.kind==='instpaid'){
    b.append(row('งวดที่ 2 ('+p2+'%)','✓ ชำระแล้ว '+n(v.second_amount)+' บาท'));
    const doc=ctx.data.receipts?.find(x=>x.number&&x.number===v.receipt);
    if(doc?.token)b.append(btn('เปิดใบเสร็จ PDF →',async ev=>{const t=ev.currentTarget;t.disabled=true;try{await window.AreWarinReceipt.download(doc.token)}finally{t.disabled=false}}));
   }else{
    b.append(row('งวดที่ 2 ('+p2+'%)',n(v.second_amount)+' บาท'),row('กำหนดชำระงวดที่ 2',date(v.due_date)));
    if(inst&&inst.second_status!=='paid')b.append(btn('ชำระงวดที่ 2 & แนบสลิป →',()=>payInstallment2(inst)));
   }
  }
 }catch{
  openedNotice='';
  b.replaceChildren(el('p','','ตรวจสอบรายการไม่ได้ โปรดตรวจสอบสถานะก่อนโอน'),btn('ลองใหม่',openNotice20));
 }
}
function mount(value){
 ctx=value;const {data,user}=ctx;
 if(!demo)queueMicrotask(openNotice20);
 profile={...data.student,...data.home16?.profile};
 plan=Array.isArray(data.plan16?.exams)?data.plan16:{exams:[]};
 const info=$('identity16');info.replaceChildren();
 const school=[profile.grade||data.student?.grade,profile.school||data.student?.school].filter(Boolean);
 if(school.length)info.append(el('i','fa-solid fa-graduation-cap'),el('span','',school.join(' · ')));
 const target=plan.goal??profile.goal;
 const goal=btn('',planner,'profile-goal');
 goal.append(el('i','fa-solid fa-bullseye'),el('span','',target||'เพิ่มคณะที่ใฝ่ฝัน'),el('i','fa-solid fa-'+(target?'pen':'plus')));
 goal.setAttribute('aria-label',target?'แก้ไขเป้าหมาย '+target:'เพิ่มคณะที่ใฝ่ฝัน');
 $('goalAction').replaceChildren(goal);
 const events=$('extras16');events.replaceChildren();
 // Dedicated top-of-hub alert banner right ABOVE #upNext so students see overdue / installment cards IMMEDIATELY!
 const hub=$('hub'),upNext=$('upNext');
 let payHost=$('payAlerts20');
 if(!payHost&&hub){
  payHost=el('div','pay-alerts20');payHost.id='payAlerts20';
  if(upNext)hub.insertBefore(payHost,upNext);else hub.prepend(payHost);
 }
 if(payHost)payHost.replaceChildren();
 const alertTarget=payHost||events;
 if(!ctx.linked&&!ctx.enrollments?.length&&user?.id)events.append(returningStudent($('code').textContent));
 const shownReceipts=new Set();
 const dueCards=[];
 function renderDueCard(opts){
  dueCards.push(opts);
  const card=el('article','pay-alert20 '+(opts.tone||'warn'));
  const top=el('div','pa20-top');
  const ico=el('div','pa20-ico');ico.append(el('i','fa-solid fa-'+(opts.icon||'wallet')));
  const titles=el('div','pa20-titles');
  titles.append(el('span','pa20-tag',opts.badge),el('strong','',opts.title));
  const duePill=opts.dueText?el('span','pa20-due'+(opts.overdue?' overdue':''),opts.dueText):null;
  top.append(ico,titles);if(duePill)top.append(duePill);
  card.append(top);
  if(opts.sub)card.append(el('p','pa20-sub',opts.sub));
  if(typeof opts.progress==='number'){
   const pr=el('div','pa20-prog'),bar=el('span');bar.style.width=Math.max(4,Math.min(100,opts.progress))+'%';pr.append(bar);
   card.append(pr);
  }
  const foot=el('div','pa20-foot');
  const amt=el('div','pa20-amt');
  amt.append(el('small','',opts.amtLabel||'ยอดที่ต้องชำระ'),el('b','','฿'+n(opts.amount)));
  const cta=btn(opts.ctaText,opts.onClick,'pa20-btn'+(opts.tone==='sent'?' sent':''));
  foot.append(amt,cta);
  card.append(foot);
  alertTarget.append(card);
 }
 // 1. Group-class 2-installment plans (bioare_installments20)
 for(const inst of (data.installments20||[]).filter(i=>i.second_status!=='paid'&&i.second_status!=='cancelled'&&i.first_status!=='rejected'&&i.first_status!=='cancelled'&&!['cancelled','rejected'].includes(i.enrollment_status))){
  if(inst.receipt_no)shownReceipts.add(inst.receipt_no);
  if(inst.enrollment_id)shownReceipts.add(String(inst.enrollment_id));
  const p1=Math.max(1,Math.min(99,Math.round(Number(inst.first_pct||60))));
  const p2=100-p1;
  const past=inst.second_due_date&&inst.second_due_date<today();
  const isWait=inst.second_status==='pending';
  const isRej=inst.second_status==='rejected';
  renderDueCard({
   tone:isWait?'sent':(past||isRej)?'danger':'violet',
   icon:isWait?'clock':'layer-group',
   badge:isWait?'⏳ งวดที่ 2 · รอตรวจสลิป':isRej?'⚠️ สลิปงวด 2 ไม่ผ่าน · ส่งใหม่':past?'🔴 ค้างชำระงวดที่ 2 (เลยกำหนด)':'💳 แบ่งชำระ 2 งวด · ค้างงวดที่ 2 ('+p2+'%)',
   title:inst.course_name||'คลาสกลุ่ม BioAre',
   sub:`งวดที่ 1 (${p1}%) ${inst.first_status==='paid'?'✓ ชำระแล้ว':'รอตรวจ'} ฿${n(inst.first_amount)} · ยอดรวมคอร์ส ฿${n(inst.total_amount)}`,
   dueText:inst.second_due_date?'กำหนด '+date(inst.second_due_date):'',
   overdue:past&&!isWait,
   progress:inst.first_status==='paid'?p1:Math.round(p1/2),
   amtLabel:'ยอดค้างงวดที่ 2',
   amount:inst.second_amount,
   ctaText:isWait?'ดูสถานะสลิป →':'ชำระเงิน & อัปสลิป →',
   onClick:()=>payInstallment2(inst)
  });
 }
 // 2. V26 Payment Terms (tuition orders: installment 2–3 / late payment)
 const v26Orders=(data.v26Tuition?.orders||[]).filter(o=>!['paid','cancelled'].includes(o.status)&&Number(o.remaining_amount??(Number(o.total_amount||0)-Number(o.paid_amount||0)))>0);
 const v26Insts=data.v26Tuition?.installments||[];
 for(const o of v26Orders){
  if(o.receipt_no)shownReceipts.add(o.receipt_no);
  if(o.enrollment_id)shownReceipts.add(String(o.enrollment_id));
  const items=v26Insts.filter(i=>String(i.order_id)===String(o.id)).sort((a,b)=>Number(a.installment_no)-Number(b.installment_no));
  const next=items.find(i=>!['paid','cancelled'].includes(i.status))||{
   id:null,order_id:o.id,installment_no:Number(o.next_installment_no||1),
   amount_due:Number(o.remaining_amount??(Number(o.total_amount||0)-Number(o.paid_amount||0))),
   amount_paid:0,due_date:o.next_due_date||null,status:o.status==='slip_submitted'?'pending_verification':'pending'
  };
  const remain=Math.max(0,Number(next.amount_due||0)-Number(next.amount_paid||0));
  if(remain<=0)continue;
  const isWait=next.status==='pending_verification'||o.status==='slip_submitted';
  const isRej=next.status==='rejected'||o.status==='rejected';
  const past=next.due_date&&String(next.due_date)<today();
  const isInst=o.payment_mode==='installment';
  const pct=Number(o.total_amount)>0?Math.round((Number(o.paid_amount||0)/Number(o.total_amount))*100):0;
  renderDueCard({
   tone:isWait?'sent':(past||isRej)?'danger':isInst?'violet':'warn',
   icon:isWait?'clock':isInst?'layer-group':'circle-exclamation',
   badge:isWait?'⏳ ส่งสลิปแล้ว · รอตรวจ':isRej?'⚠️ สลิปไม่ผ่าน · แนบใหม่':past?'🔴 เลยกำหนดชำระ':isInst?`💳 แบ่งชำระ · งวดที่ ${next.installment_no}/${o.installment_count||2}`:'🕒 ค้างชำระค่าเรียน',
   title:o.course_text||o.title||'ค่าเรียน BioAre',
   sub:`ชำระแล้ว ฿${n(o.paid_amount||0)} จาก ฿${n(o.total_amount||0)}${o.receipt_no?' · '+o.receipt_no:''}`,
   dueText:next.due_date?'กำหนด '+date(next.due_date):'',
   overdue:past&&!isWait,
   progress:isInst?pct:undefined,
   amtLabel:isInst?`ยอดงวดที่ ${next.installment_no}`:'ยอดค้างชำระ',
   amount:remain,
   ctaText:isWait?'ดูสถานะสลิป →':'ชำระเงิน & อัปสลิป →',
   onClick:()=>next.id?payV26Installment(o,next):(()=>{
    const b=show('ชำระค่าเรียนค้างชำระ');b.classList.add('pay-sheet','pay-sheet20');
    const hero=el('div','pay-hero20');
    hero.append(el('span','pay-kicker20',isInst?'INSTALLMENT PAYMENT':'TUITION PAYMENT'),el('h3','',o.course_text||o.title||'ค่าเรียน BioAre'),el('div','pay-amount20','฿'+n(remain)),el('small','','ชำระแล้ว '+n(o.paid_amount||0)+' / '+n(o.total_amount||0)+' บาท'));
    b.append(hero,buildQrCard20(o.promptpay_id||data.v26Tuition?.promptpay_id||'1901001151577',remain),el('div','pay-wait20','สแกนจ่ายผ่านพร้อมเพย์ แล้วส่งสลิปให้ครูพี่อาร์ในแชต LINE OA (@876qlurq) เพื่อตัดยอดทันที'));
   })()
  });
 }
 // 2b. Pending V26.3 Registration Payment Requests (just registered: 1st installment under review or late request)
 for(const q of (data.v26RegRequests||[]).filter(x=>x.status==='pending'&&(!x.receipt_no||!shownReceipts.has(x.receipt_no))&&(!x.core_enrollment_id||!shownReceipts.has(String(x.core_enrollment_id))))){
  if(q.receipt_no)shownReceipts.add(q.receipt_no);
  if(q.core_enrollment_id)shownReceipts.add(String(q.core_enrollment_id));
  const isInst=q.request_mode==='installment';
  renderDueCard({
   tone:isInst?'sent':'warn',
   icon:isInst?'clock':'circle-exclamation',
   badge:isInst?`⏳ แบ่งชำระ ${Number(q.requested_installment_count||2)} งวด · รอตรวจสลิปงวดแรก`:'🕒 ค้างชำระ · รอเปิดรายการชำระ',
   title:q.course_text||'คอร์สเรียน BioAre',
   sub:isInst?`แนบสลิปงวดแรกแล้ว (฿${n(q.first_payment_amount||0)}) · เมื่อครูพี่อาร์อนุมัติจะเปิดสิทธิ์เรียนและแจ้ง LINE อัตโนมัติ`:`คาดว่าจะชำระ ${q.expected_payment_date?date(q.expected_payment_date):'ตามที่นัดไว้'}${q.receipt_no?' · '+q.receipt_no:''}`,
   dueText:q.expected_payment_date&&!isInst?'กำหนด '+date(q.expected_payment_date):'',
   amtLabel:isInst?'ยอดงวดแรกที่ส่ง':'ยอดค่าเรียนเต็ม',
   amount:isInst?(q.first_payment_amount||q.amount_quoted):q.amount_quoted,
   ctaText:'รีเฟรชตรวจสถานะ →',
   onClick:()=>location.reload()
  });
 }
 // 2c. Raw Enrollments Fallback (catches ANY installment/late enrollment even if V26 order wasn't created!)
 for(const r of (data.rawDue20||[]).filter(x=>(!x.receipt_no||!shownReceipts.has(x.receipt_no))&&(!x.enrollment_id||!shownReceipts.has(String(x.enrollment_id)))&&Number(x.remaining_amount)>0)){
  if(r.receipt_no)shownReceipts.add(r.receipt_no);
  if(r.enrollment_id)shownReceipts.add(String(r.enrollment_id));
  const isInst=r.mode==='installment';
  const past=r.due_date&&String(r.due_date)<today();
  const isWait=!!r.slip_pending&&Number(r.paid_amount||0)===0;
  const pct=Number(r.total_amount)>0?Math.round((Number(r.paid_amount||0)/Number(r.total_amount))*100):0;
  renderDueCard({
   tone:isWait?'sent':past?'danger':isInst?'violet':'warn',
   icon:isWait?'clock':isInst?'layer-group':'circle-exclamation',
   badge:isWait?'⏳ ส่งสลิปแล้ว · รอตรวจ':past?'🔴 เลยกำหนดชำระ':isInst?`💳 แบ่งชำระ ${r.installment_count||2} งวด · คงเหลือ`:'🕒 ค้างชำระค่าเรียน',
   title:r.title||'คอร์สเรียน BioAre',
   sub:`ชำระแล้ว ฿${n(r.paid_amount||0)} จาก ฿${n(r.total_amount||0)}${r.receipt_no?' · '+r.receipt_no:''}`,
   dueText:r.due_date?'กำหนด '+date(r.due_date):'',
   overdue:past&&!isWait,
   progress:isInst?pct:undefined,
   amtLabel:'ยอดคงค้าง',
   amount:r.remaining_amount,
   ctaText:isWait?'ดูสถานะ →':'สแกนจ่าย & แนบสลิป →',
   onClick:()=>r.mode==='late'?pay({title:r.title,number:r.receipt_no,phone:r.phone,date:r.due_date,amount:r.remaining_amount,sent:r.slip_pending}):(()=>{
    const b=show('ชำระค่าเรียนคงค้าง');b.classList.add('pay-sheet','pay-sheet20');
    const hero=el('div','pay-hero20');
    hero.append(el('span','pay-kicker20',`แบ่งชำระ ${r.installment_count||2} งวด`),el('h3','',r.title||'คอร์สเรียน BioAre'),el('div','pay-amount20','฿'+n(r.remaining_amount)),el('small','','เลขที่ '+(r.receipt_no||'—')+' · ชำระแล้ว '+n(r.paid_amount||0)+' / '+n(r.total_amount||0)+' บาท'));
    const bar=el('div','pay-bar20'),fill=el('span');fill.style.width=pct+'%';bar.append(fill);hero.append(bar);
    b.append(hero,buildQrCard20(data.v26Tuition?.promptpay_id||'1901001151577',r.remaining_amount),el('div','pay-wait20','สแกนจ่ายพร้อมเพย์ยอดคงเหลือ แล้วส่งสลิปให้ครูพี่อาร์ทาง LINE OA (@876qlurq) เพื่อยืนยันและออกใบเสร็จครบ 100% ครับ'));
   })()
  });
 }
 // 3. Home16 late payments (avoid duplicates already shown above)
 for(const x of (data.home16?.late||[]).filter(x=>!x.number||!shownReceipts.has(x.number))){
  const past=x.date&&x.date<today();
  renderDueCard({
   tone:x.sent?'sent':past?'danger':'warn',
   icon:x.sent?'clock':'calendar-days',
   badge:x.sent?'⏳ รอตรวจสลิป':past?'🔴 เลยกำหนดชำระ':'🕒 ค้างชำระ · นัดชำระค่าเรียน',
   title:x.title||'ค่าเรียน BioAre',
   sub:x.number?'เลขที่ '+x.number:'',
   dueText:x.date?'กำหนด '+date(x.date):'',
   overdue:past&&!x.sent,
   amtLabel:'ยอดค้างชำระ',
   amount:x.amount,
   ctaText:x.sent?'ดูสถานะ →':'ชำระเงิน & อัปสลิป →',
   onClick:()=>pay(x)
  });
 }
 // 4. Hourly unpaid hours reminder
 for(const e of (ctx.enrollments||[]).filter(e=>e.hourly&&Number(e.hours_used)>0&&Number(e.info16?.rate)>0)){
  const amt=Math.round(Number(e.hours_used)*Number(e.info16.rate)*100)/100;
  renderDueCard({
   tone:'warn',
   icon:'hourglass-half',
   badge:'⏱ ค้างชำระรายชั่วโมง',
   title:e.info16?.name||'คอร์สรายชั่วโมง',
   sub:`เรียนไปแล้ว ${n(e.hours_used)} ชม. × ฿${n(e.info16.rate)}/ชม.`,
   amtLabel:'ยอดรายชั่วโมงคงค้าง',
   amount:amt,
   ctaText:'สแกนจ่ายพร้อมเพย์ →',
   onClick:()=>{
    const b=show('ชำระค่าเรียนรายชั่วโมง');b.classList.add('pay-sheet','pay-sheet20');
    const hero=el('div','pay-hero20');
    hero.append(el('span','pay-kicker20','HOURLY TUITION'),el('h3','',e.info16?.name||'คอร์สรายชั่วโมง'),el('div','pay-amount20','฿'+n(amt)),el('small','',`${n(e.hours_used)} ชม. × ${n(e.info16.rate)} บาท/ชม.`));
    b.append(hero,buildQrCard20('1901001151577',amt),el('div','pay-wait20','สแกนจ่ายผ่านพร้อมเพย์ แล้วส่งสลิปให้พี่อาร์ในแชต LINE OA (@876qlurq) เพื่อตัดยอดทันที'));
   }
  });
 }
 if(payHost)payHost.hidden=!dueCards.length;
 // Add/update dedicated "ผ่อนชำระ / ยอดค้าง" button in #studyTools so students can always open Payment Center in 1 click!
 const stTools=$('studyTools');
 if(stTools){
  let pBtn=$('payCenterBtn20');
  if(!pBtn){
   pBtn=document.createElement('button');pBtn.type='button';pBtn.id='payCenterBtn20';
   const billBtn=$('billButton');if(billBtn)billBtn.after(pBtn);else stTools.append(pBtn);
  }
  pBtn.innerHTML=`<i class="fa-solid fa-wallet"></i><span>${dueCards.length?`ค้างชำระ (${dueCards.length})`:'ชำระเงิน / ผ่อนจ่าย'}</span>`;
  pBtn.classList.toggle('has-due20',dueCards.length>0);
  pBtn.onclick=()=>{
   const b=show('การชำระเงินและแผนผ่อนชำระ');b.classList.add('pay-sheet','pay-sheet20');
   if(!dueCards.length){
    b.append(el('div','pay-done20','✓ ไม่มีรายการค้างชำระหรือผ่อนชำระในขณะนี้ ขอบคุณครับ!'),btn('ดูใบเสร็จรับเงินทั้งหมด →',()=>{pop.close();$('billButton')?.click()}));
   }else{
    for(const item of dueCards){
     const mini=el('article','pay-alert20 '+(item.tone||'warn'));
     const t=el('div','pa20-top'),ic=el('div','pa20-ico');ic.append(el('i','fa-solid fa-'+(item.icon||'wallet')));
     const tt=el('div','pa20-titles');tt.append(el('span','pa20-tag',item.badge),el('strong','',item.title));
     t.append(ic,tt);if(item.dueText)t.append(el('span','pa20-due'+(item.overdue?' overdue':''),item.dueText));
     mini.append(t);if(item.sub)mini.append(el('p','pa20-sub',item.sub));
     const f=el('div','pa20-foot'),a=el('div','pa20-amt');a.append(el('small','',item.amtLabel||'ยอดชำระ'),el('b','','฿'+n(item.amount)));
     f.append(a,btn(item.ctaText,item.onClick,'pa20-btn'+(item.tone==='sent'?' sent':'')));
     mini.append(f);b.append(mini);
    }
   }
  };
 }
 const exam=btn('วันสอบของฉัน',planner,'exam16');exam.prepend(el('i','fa-regular fa-calendar-days'));exam.append(el('span','','จัดการ  ›'));events.append(exam);
 if(data.unavailable16)events.append(el('small','','โหลดข้อมูลเสริมไม่ครบ กรุณารีเฟรชหรือติดต่อทีมงาน'));
 for(const x of plan.exams.filter(x=>x.date).sort((a,b)=>a.date.localeCompare(b.date))){
  const days=(Date.parse(x.date)-Date.parse(today()))/86400000;if(days<0)continue;
  const line=row(x.title,days===0?'สอบวันนี้':date(x.date)+' · อีก '+days+' วัน');if(days<=+x.lead)line.classList.add('alert16');events.append(line)
 }
}
function jump(id){pop.close();$(id)?.scrollIntoView({block:'start',behavior:'smooth'})}
const nav=$('dock16');
for(const b of nav.querySelectorAll('button')){
 if(b.dataset.go)b.onclick=()=>{for(const item of nav.children)item.removeAttribute('aria-current');b.setAttribute('aria-current','page');jump(b.dataset.go)};
 else if(demo)b.onclick=()=>{show('น้อง Mito · โหมดทดลอง').append(el('p','','โหมดนี้ยังไม่ส่งข้อความไปยัง AI'),btn('คอร์สของฉัน',()=>jump('dashboard')),btn('บันทึกเวลาเรียน',()=>jump('timeLog')),btn('ตั้งเตือนวันสอบ',planner))};
}
window.Hub16={prepare,card,mount};
})();
