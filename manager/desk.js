(()=>{
'use strict';
const by=id=>document.getElementById(id);
const demo=window.BioDemo||null;
const model=()=>demo||window.state;
const el=(tag,cls='',text='')=>{const n=document.createElement(tag);n.className=cls;if(text!==null)n.textContent=text;return n};
const paths={
 web:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M3 12h18M12 3q-8 9 0 18 8-9 0-18Z',
dashboard:'M3 4h7v9H3zM14 4h7v5h-7zM3 17h7v4H3zM14 13h7v8h-7z',
'file-invoice':'M5 21V3h14v18l-3.5-2-3.5 2-3.5-2zM9 8h6M9 12h4',
'circle-check':'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M8 12l3 3 5-6',
link:'M10 14l4-4M8 11l-3 3a4 4 0 0 0 6 6l3-3M16 13l3-3a4 4 0 0 0-6-6l-3 3',
clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6v6l4 2',
check:'M4 12l5 5L20 6',xmark:'M6 6l12 12M18 6 6 18',
'graduation-cap':'M2 9l10-5 10 5-10 5zM6 11v6q6 5 12 0v-6M22 9v7',
book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
user:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 6 0 0 1 16 0z',
phone:'M4 3h5l1 5-3 2a14 14 0 0 0 7 7l2-3 5 1v5C12 24 0 12 4 3Z',
mail:'M3 5h18v14H3zM3 6l9 7 9-7',
wallet:'M20 9V6H5a2 2 0 0 1 0-4h12v4M3 4v14q0 2 2 2h15v-4M21 10h-5a3 3 0 1 0 0 6h5z',
edit:'M4 16 16 4q2-2 4 0t0 4L8 20l-5 1zM14 6l4 4',
plus:'M12 4v16M4 12h16',refresh:'M20 10a8 8 0 1 0-1 7M20 4v6h-6',
power:'M12 3v9M7 6a8 8 0 1 0 10 0',
details:'M15 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0M14 15l7 6',
calendar:'M4 5h16v16H4zM8 3v5M16 3v5M4 11h16M8 15h3M15 15h1',
star:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
chart:'M4 4v16h17M9 15v-3M14 15V6M19 15V9',
arrow:'M4 12h16m-6-6 6 6-6 6',
image:'M3 4h18v16H3zM3 17l6-6 4 4 3-3 5 5M15 8h1'
};
const icon=name=>{const n=el('i','bd-icon');n.setAttribute('aria-hidden','true');n.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+(paths[name]||paths.book)+'"/></svg>';return n};
function identity(e){
 const box=el('div','bd-identity'),who=el('div');
 who.append(el('strong','',e.fullname),el('small','',e.receipt_no||'ใบสมัครใหม่'));
 box.append(el('span','bd-initial',Array.from(e.fullname||'B')[0]),who,badge(e));return box;
}
function line(name,title,value){
 const row=el('div','bd-field'),copy=el('div');
 copy.append(el('small','',title),el('strong','',value));row.append(icon(name),copy);return row;
}
function summary(e,full){
 const box=el('div','bd-summary');
 for(const [ico,key,value] of [['book','คอร์สเรียน',e.course_text],['user','ผู้สอน',e.tutor_text],['clock','เวลาเรียน',e.time_text],['phone','เบอร์โทร',full&&e.phone],['mail','อีเมล',full&&e.email],['graduation-cap','โรงเรียน',full&&e.school]])if(value)box.append(line(ico,key,value));
 dialog.append(identity(e),box);
 if(full)dialog.append(line('wallet','ยอดตามใบสมัคร',e.amount_quoted==null?'รอตรวจสอบ':money(e.amount_quoted)));
}
const button=(name,fn,cls='bd-secondary',ico)=>{const b=el('button',cls,name);b.type='button';b.onclick=fn;ico=ico||({'รายละเอียด':'details','เชื่อมคอร์ส':'link','ดูสลิป':'image','ใบเสร็จ':'file-invoice','ไม่ผ่าน':'xmark','ตรวจยอดและอนุมัติ':'check','ตัวเลือกเพิ่มเติม':'plus','ยืนยันและเปิดคอร์ส':'check','ยืนยันการเชื่อมบัญชี':'link','ยืนยันไม่อนุมัติ':'xmark'})[name];if(ico)b.prepend(icon(ico));return b};
const money=x=>Number(x||0).toLocaleString('th-TH',{maximumFractionDigits:2})+' บาท';
const payment=e=>model().payments.find(x=>x.enrollment_id===e.id&&['pending','paid'].includes(x.status))||model().payments.find(x=>x.enrollment_id===e.id);
const pending=e=>e.status==='pending_payment_verification';
const booked=e=>e.status==='confirmed';
let links={},filter='all',query='',page=0,busy=false,epoch=0;
const go=k=>{if(demo)return demo.go(k);const target=document.querySelector('.nav[data-section="'+k+'"]');if(!target)return;target.click();window.scrollTo({top:0,behavior:'instant'})};
const jump=k=>{filter=k;page=0;query='';by('deskSearch').value='';go('enrollments');render()};
const dialog=el('dialog','bd-dialog');dialog.setAttribute('aria-label','จัดการใบสมัคร');document.body.append(dialog);
dialog.oncancel=e=>{if(busy)e.preventDefault()};
function open(title){
 dialog.setAttribute('aria-label',title);dialog.replaceChildren();const top=el('div','bd-between');
 const close=button('',()=>{if(!busy)dialog.close()},'bd-close','xmark');close.setAttribute('aria-label','ปิด');
 top.append(el('h2','',title),close);dialog.append(top);
 if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
}
function message(title,body,action){
 open(title);dialog.append(el('p','bd-muted',body));if(action)dialog.append(action);
 dialog.append(button('ปิด',()=>dialog.close(),'bd-secondary bd-full'));
}
function badge(e){
 const b=el('span','bd-tag');
 if(pending(e)){b.textContent='รอตรวจสอบ';b.classList.add('wait')}
 else if(booked(e)){b.textContent=links[e.id]==='linked'?'เชื่อมคอร์สแล้ว':links[e.id]==='review'?'ตรวจการเชื่อมบัญชี':'ยืนยันแล้ว';if(links[e.id]==='review')b.classList.add('wait')}
 else{b.textContent=e.status==='rejected'?'ไม่ผ่าน':'ยกเลิก';b.classList.add('muted')}
 return b;
}
function review(e,mode){
 const p=payment(e),repair=mode==='repair',reject=mode==='reject',approve=mode==='approve';
 if(!repair&&!p)return message('ยังไม่มีรายการชำระเงิน','ตรวจสอบวิธีชำระหรือแผนผ่อนในเมนูการเงินก่อนเปิดคอร์ส');
 open(repair?'เชื่อมคอร์สที่ยืนยันแล้ว':reject?'ไม่อนุมัติใบสมัคร':'ตรวจสอบก่อนยืนยัน');
 summary(e,false);
 if(approve){
   const cost=el('div','bd-between');cost.append(el('span','',p.payment_method==='cash'?'เงินสด':'โอนเงิน'),el('strong','',money(p.amount_submitted)));dialog.append(cost);
   if(e.amount_quoted==null||Number(p.amount_submitted)!==Number(e.amount_quoted))return dialog.append(el('p','bd-error','ยอดไม่ตรงกับใบสมัคร โปรดตรวจแผนชำระเงินก่อน'));
   if(p.slip_path&&!demo){
    const preview=el('a','bd-secondary','เปิดสลิปในแท็บใหม่ ↗');preview.target='_blank';preview.rel='noopener noreferrer';preview.hidden=true;
    dialog.append(preview);
    window.AreWarinAPI.sb.storage.from('payment-slips').createSignedUrl(p.slip_path,180).then(({data})=>{if(data?.signedUrl){preview.href=data.signedUrl;preview.hidden=false}else preview.replaceWith(el('p','bd-error','เปิดสลิปไม่ได้ กรุณาตรวจยอดจากช่องทางรับเงิน'))});
   }
   dialog.append(el('p','bd-muted','เมื่อได้รับเงินจริงแล้ว กดยืนยันเพื่อบันทึกยอด ยืนยันตาราง และเปิดคอร์สในครั้งเดียว'));
 }
 const field=el('input','bd-input');
 if(repair||reject){
   const label=el('label','bd-label',repair?'อีเมลบัญชีนักเรียนตามใบสมัคร':'เหตุผลที่ไม่อนุมัติ');
   field.type=repair?'email':'text';field.placeholder=repair?'กรอกหลังตรวจตัวตนนักเรียนแล้ว':'เช่น ยอดไม่ตรงกับใบสมัคร';field.required=true;
   label.append(field);dialog.append(label);
   if(repair)dialog.append(el('p','bd-muted','ยืนยันตัวตนกับนักเรียนก่อนเชื่อม ระบบจะตรวจอีเมลกับใบสมัครและบัญชีเดิม โดยไม่เรียกเก็บเงินซ้ำ'+(demo?' · ทดลองกรอก '+e.email:'')));
 }
 const err=el('p','bd-error');err.setAttribute('role','alert');
 const send=button(repair?'ยืนยันการเชื่อมบัญชี':reject?'ยืนยันไม่อนุมัติ':'ยืนยันและเปิดคอร์ส',async()=>{
   if(busy)return;if((repair||reject)&&(!field.reportValidity()||!field.value.trim()))return;
   busy=true;err.textContent='';send.disabled=true;
   const args={p_eid:e.id,p_action:mode,p_amount:approve?Number(p.amount_submitted):null,p_email:repair?field.value.trim():null,p_reason:reject?field.value.trim():null};
   try{
     const {data,error}=demo?demo.review(args):await window.AreWarinAPI.sb.rpc('bioare_review_payment',args);
     if(error||!data?.link)throw error||Error();
     const ok=data.link==='linked';
     if(!reject)links[e.id]=ok?'linked':'review';
     if(reject)message('บันทึกแล้ว','ใบสมัครไม่ผ่านการตรวจสอบ');
     else if(ok)message('เชื่อมคอร์สเรียบร้อย',e.fullname+' · '+e.course_text+' เปิดดูได้ที่คอร์สของฉัน',demo?button('ดูหน้าของนักเรียน',()=>{dialog.close();demo.student=e.id;go('student')},'bd-primary bd-full','graduation-cap'):null);
     else message(data.changed?'ยืนยันยอดแล้ว · ยังไม่เชื่อมบัญชี':'ยังเชื่อมไม่ได้',({conflict:'ทะเบียนนี้มีบัญชีอื่นอยู่ หรือข้อมูลไม่ตรงกัน ระบบไม่ได้ย้ายสิทธิ์',no_student:'ยังไม่พบทะเบียนนักเรียนที่อ้างอิงใบสมัครนี้',no_course:'ไม่พบรายการคอร์สที่พร้อมเปิด ตรวจรายละเอียดคอร์สและรายการชำระเงิน'})[data.link]||'ตรวจสอบอีเมลและตัวตนของนักเรียน แล้วกดเชื่อมคอร์ส ไม่ต้องอนุมัติยอดอีกครั้ง',!repair?button('เชื่อมคอร์ส',()=>review(e,'repair'),'bd-primary bd-full'):null);
     if(!demo){try{await loadAll()}catch{dialog.append(el('p','bd-error','บันทึกแล้ว แต่โหลดรายการใหม่ไม่ได้ กรุณารีเฟรช'))}}
     render();
   }catch(ex){err.textContent=ex?.code==='PGRST202'?'ยังไม่ได้ติดตั้ง 01_LINK.sql':ex?.message||'ยังยืนยันผลไม่ได้ กรุณารีเฟรชก่อนทำรายการซ้ำ'}
   finally{busy=false;send.disabled=false}
 },(reject?'bd-danger':'bd-primary')+' bd-full');
 dialog.append(err,send);
}
function details(e){
 open('รายละเอียดใบสมัคร');const p=payment(e);
 summary(e,true);
 const actions=el('div','bd-actions');
 if(!demo&&p?.slip_path)actions.append(button('ดูสลิป',()=>{dialog.close();window.viewSlip(p.id)}));
 if(booked(e)&&!demo&&e.receipt_token)actions.append(button('ใบเสร็จ',()=>window.receiptPdf(e.receipt_token)));
 if(pending(e)){
  if(p?.status==='pending')actions.append(button('ไม่ผ่าน',()=>review(e,'reject'),'bd-danger'));
  actions.append(button('ตรวจยอดและอนุมัติ',()=>review(e,'approve'),'bd-primary'));
 }
 if(booked(e)&&links[e.id]!=='linked')actions.append(button('เชื่อมคอร์ส',()=>review(e,'repair'),'bd-primary'));
 if(!demo)actions.append(button('ตัวเลือกเพิ่มเติม',()=>{dialog.close();window.legacyEnrollment(e.id)},'bd-secondary'));
 if(demo&&links[e.id]==='linked')actions.append(button('ดูหน้าของนักเรียน',()=>{dialog.close();demo.student=e.id;go('student')},'bd-primary','graduation-cap'));dialog.append(actions);
}
function card(e){
 const row=el('article','bd-row');
 const person=el('div','bd-person'),text=el('div');
 text.append(el('strong','',e.fullname),el('small','',e.receipt_no||'ใบสมัครใหม่'));
 person.append(el('span','bd-initial',Array.from(e.fullname||'B')[0]),text);
 const course=el('div','bd-course');course.append(el('strong','',e.course_text||'คอร์สเรียน'),el('small','',e.time_text||e.tutor_text||'เรียนสด'));
 const cost=el('div','bd-cost');cost.append(el('strong','',money(e.amount_quoted)),badge(e));
 const act=el('div','bd-actions');
 act.append(button('รายละเอียด',()=>details(e)));
 if(pending(e))act.append(button('อนุมัติ',()=>review(e,'approve'),'bd-primary','check'));
 else if(booked(e)&&links[e.id]!=='linked')act.append(button('เชื่อมคอร์ส',()=>review(e,'repair'),'bd-primary','link'));
 row.append(person,course,cost,act);return row;
}
function list(target,rows,blank){
 target.replaceChildren(...rows.map(card));
 if(!rows.length){const box=el('div','bd-blank',blank);box.prepend(icon('circle-check'));target.append(box)}
}
function render(){
 const rows=model()?.enrollments||[],waiting=rows.filter(pending),active=rows.filter(booked),repair=active.filter(e=>links[e.id]==='review');
 by('bdWaiting').textContent=waiting.length;by('bdActive').textContent=active.length;by('bdRepair').textContent=repair.length;
 list(by('bdQueue'),[...waiting,...repair].slice(0,4),'ไม่มีใบสมัครรอตรวจในรายการที่โหลด');
 const filtered=({all:rows,pending:waiting,active,repair})[filter].filter(e=>[e.fullname,e.nickname,e.phone,e.receipt_no,e.course_text].join(' ').toLowerCase().includes(query));
 const pages=Math.max(1,Math.ceil(filtered.length/8));page=Math.min(page,pages-1);
 list(by('bdList'),filtered.slice(page*8,page*8+8),'ไม่พบใบสมัครในตัวกรองนี้');
 by('bdPage').textContent=(page+1)+' / '+pages;by('bdBack').disabled=page===0;by('bdMore').disabled=page>=pages-1;by('bdPager').hidden=pages<=1;
 document.querySelectorAll('[data-bd-filter]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.bdFilter===filter));
}
async function update(){
 const current=++epoch;render();if(demo)return;
 try{
 const ids=model().enrollments.filter(booked).map(e=>e.id);
 if(!ids.length)return;
 const {data,error}=await window.AreWarinAPI.sb.rpc('bioare_desk_links',{p_ids:ids});
 if(current!==epoch)return;
 if(error||!data)throw Error();links=data;by('bdWarning').hidden=true;render();
 }catch{by('bdWarning').hidden=false}
}
function setup(){
 const desk=el('div','bd-desk');
 desk.innerHTML='<header class="bd-head"><small>BIOARE MANAGER</small><h1>งานวันนี้</h1><p></p></header><div class="bd-kpis"></div><div class="bd-panel"><div class="bd-between"><h2>รอดำเนินการ</h2><button type="button" id="bdAll">ดูใบสมัครทั้งหมด →</button></div><div id="bdQueue"></div><p id="bdWarning" hidden>ยังตรวจสถานะบัญชีไม่ได้ ตรวจการติดตั้ง 01_LINK.sql</p></div>';
 desk.querySelector('p').textContent=new Date().toLocaleDateString('th-TH',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Bangkok'});
 for(const [id,name,ico,action] of [['bdWaiting','รอตรวจยอด','file-invoice','pending'],['bdActive','ยืนยันแล้ว','circle-check','active'],['bdRepair','รอเชื่อมบัญชี','link','repair'],['bdTime','ลงเวลาเรียน','clock','time']]){
  const b=button('',()=>action==='time'?go('classtime'):jump(action),'bd-kpi',ico);const d=el('div');d.append(el('small','',name),el('b','',action==='time'?'เช็กชื่อ →':'0'));d.lastChild.id=id;b.append(d);desk.querySelector('.bd-kpis').append(b);
 }
 desk.querySelector('.bd-head').append(button('ควบคุมเว็บไซต์',()=>go('bioare'),'bd-secondary web-control','web'),button('จัดการคอร์ส',()=>go('courses'),'bd-secondary','book'));by('section-dashboard').prepend(desk);
 const area=el('div','bd-desk');area.innerHTML='<div class="bd-panel"><div class="bd-between"><h2>ใบสมัครเรียน</h2><button id="bdRefresh" type="button">รีเฟรช ↻</button></div><input id="deskSearch" class="bd-input" type="search" placeholder="ค้นหาชื่อ เบอร์โทร วิชา หรือเลขใบสมัคร" aria-label="ค้นหาใบสมัคร"><div class="bd-filters"></div><div id="bdList"></div><div id="bdPager" hidden><button id="bdBack">‹ ก่อนหน้า</button><span id="bdPage"></span><button id="bdMore">ถัดไป ›</button></div></div>';
 by('section-enrollments').prepend(area);
 for(const [key,name] of [['all','ทั้งหมด'],['pending','รอตรวจยอด'],['active','ยืนยันแล้ว'],['repair','รอเชื่อมบัญชี']]){
   const b=button(name,()=>{filter=key;page=0;render()},'bd-filter');b.dataset.bdFilter=key;area.querySelector('.bd-filters').append(b);
 }
 by('bdAll').onclick=()=>jump('all');
 by('bdRefresh').onclick=async()=>{if(!demo)await loadAll();update()};
 by('deskSearch').oninput=e=>{page=0;query=e.target.value.trim().toLowerCase();render()};
 by('bdBack').onclick=()=>{page=Math.max(0,page-1);render()};by('bdMore').onclick=()=>{page++;render()};
 if(!demo){
   const table=by('enrollmentRows')?.closest('.card');
   if(table){const full=el('details','bd-extra');table.before(full);full.append(el('summary','','ตารางฉบับเต็มและเครื่องมือเดิม'),table)}
   new MutationObserver(update).observe(by('enrollmentRows'),{childList:true});
   window.legacyEnrollment=window.viewEnrollment;
   window.viewEnrollment=id=>{const e=model().enrollments.find(x=>x.id===id);if(e)details(e)};
   window.verifyPayment=(id,ok)=>{const p=model().payments.find(x=>x.id===id),e=model().enrollments.find(x=>x.id===p?.enrollment_id);if(e)review(e,ok?'approve':'reject')};
 }else links=demo.links;
 update();
}
window.BioDesk={render,review,go,icon,button,el,line,money,open,dialog};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup);else setup();
})();
(()=>{
'use strict';
const demo=window.BioDemo, {go,icon,button,el,line,money,open,dialog}=window.BioDesk;
const get=id=>document.getElementById(id),root=get('section-courses'),state=demo||window.state;
if(!root)return;
const panel=el('div','bd-desk');
const heads=el('div','bd-between'),actions=el('div','bd-actions'),board=el('div','bd-catalog'),tools=el('div','bd-tools'),filter=el('div','bd-filters'),search=el('input','bd-input'),note=el('p','bd-muted');
const old=root.querySelector(':scope > .grid');
let mode='all',legacy;
if(old){
 root.querySelector('.page-head')?.remove();
 legacy=el('details','bd-extra');old.before(legacy);legacy.append(el('summary','','แก้ไขรายละเอียด หมวดวิชา และโครงสร้างบทเรียน'),old);
 new MutationObserver(()=>{draw();window.AWCoursePackageManager?.reload()}).observe(get('courseList'),{childList:true});
 window.addEventListener('bio-price-change',draw);
}
function editor(course){
 if(!demo){
   legacy.open=true;
   if(course)window.editCourse(course.id);else get('courseReset').click();
   requestAnimationFrame(()=>{get('courseForm').scrollIntoView({block:'start'});get('courseName').focus({preventScroll:true})});
   return;
 }
 open(course?'แก้ไขคอร์ส':'เพิ่มคอร์ส');
 const form=el('form','bd-course-form');dialog.append(form);
 for(const [name,label] of [['name','ชื่อคอร์ส'],['short_detail','รายละเอียดสั้น'],['target_text','เหมาะกับใคร'],['tutor','ผู้สอน'],['syllabus','โครงสร้างบทเรียน']]){
   const input=el(name==='syllabus'?'textarea':'input','bd-input'),wrap=el('label','',label);
   input.name=name;input.value=course?.[name]||(name==='tutor'?'ครูพี่อาร์':'');input.required=['name','tutor'].includes(name);
   input.oninput=()=>input.setCustomValidity(input.required&&!input.value.trim()?'กรุณากรอกข้อมูล':'');
   wrap.append(input);form.append(wrap);
 }
 const file=el('input','bd-input'),cover=el('label','','ภาพปกคอร์ส'),check=el('input'),lbl=el('label','',' เปิดรับสมัคร');
 file.type='file';file.accept='image/jpeg,image/png,image/webp';cover.append(file);
 check.type='checkbox';check.checked=course?.active??true;lbl.prepend(check);
 const save=button('บันทึกคอร์ส',null,'bd-primary bd-full','check');save.type='submit';
 form.append(cover,lbl,save);
 form.onsubmit=ev=>{
  ev.preventDefault();
  const row=course||{id:String(state.courses.length+1),packages:demo.base.map(p=>({...p}))};
  for(const [key,value] of new FormData(form))row[key]=value.trim();
  row.active=check.checked;
  if(file.files[0])row.image_url=URL.createObjectURL(file.files[0]);
  if(!course)state.courses.unshift(row);mode='all';search.value='';dialog.close();draw();note.textContent='บันทึกคอร์สจำลองแล้ว';
 };
}
function pricing(c){
 if(!demo)return window.AWCoursePackageManager?.prices(c.id);
 open('แพ็กเกจและราคา');dialog.append(line('book','คอร์สเรียน',c.name));
 const form=el('form','bd-course-form');dialog.append(form);
 const controls=c.packages.map(p=>{
   const row=el('div','bd-package'),label=el('label','',p.label),check=el('input'),price=el('input','bd-input');
   check.type='checkbox';check.checked=p.enabled;label.prepend(check);
   price.type='number';price.min=0;price.step='.01';price.required=true;price.value=p.amount;price.setAttribute('aria-label','ราคา '+p.label);
   row.append(label,price,el('span','','บาท'));form.append(row);return {check,price};
 });
 form.append(el('p','bd-muted','เลือกแพ็กเกจที่เปิดรับ ราคาใหม่ใช้กับใบสมัครใหม่เท่านั้น'));
 const save=button('บันทึกราคา',null,'bd-primary bd-full','check');save.type='submit';form.append(save);
 form.onsubmit=ev=>{ev.preventDefault();controls.forEach(({check,price},i)=>Object.assign(c.packages[i],{enabled:check.checked,amount:Number(price.value)}));dialog.close();draw();note.textContent='บันทึกราคาจำลองแล้ว'};
}
function toggle(c){
 const active=!c.active,title=active?'เปิดรับสมัคร':'ปิดรับสมัคร';
 open(title);dialog.append(line('book','คอร์สเรียน',c.name),el('p','bd-muted',active?'ตรวจราคาและแพ็กเกจให้ครบก่อนเปิดรับนักเรียน':'นักเรียนที่ลงเรียนแล้วจะยังมีประวัติคอร์สเดิม'));
 const err=el('p','bd-error');
 const submit=button('ยืนยัน'+title,async()=>{
   submit.disabled=true;err.textContent='';
   try{
    if(!demo){
     const {data,error}=await window.AreWarinAPI.sb.from('courses').update({active,updated_at:new Date().toISOString()}).eq('id',c.id).eq('active',c.active).select('id,active').single();
     if(error||data?.active!==active)throw error||Error('ตรวจสอบสิทธิ์หรือรีเฟรชข้อมูลคอร์ส');
    }
    c.active=active;if(!demo&&get('courseId').value===c.id)get('courseActive').checked=active;if(submit.isConnected)dialog.close();draw();note.textContent=title+'แล้ว · '+c.name;
    if(!demo){renderCourses();await window.AWCoursePackageManager.reload()}
   }catch(e){err.textContent=e.message;submit.disabled=false}
 },active?'bd-primary bd-full':'bd-danger bd-full','power');
 dialog.append(err,submit);
}
function tutor(c){return c.tutor||state.tutors?.find(t=>t.id===c.tutor_id)?.display_name||'ยังไม่ระบุผู้สอน'}
function draw(){
 const courses=state.courses||[],q=search.value.trim().toLowerCase();board.replaceChildren();
 for(const b of filter.children){const v=b.dataset.mode;b.setAttribute('aria-pressed',mode===v);b.textContent=({all:'ทั้งหมด',open:'เปิดรับ',closed:'ปิดรับ'})[v]+' '+courses.filter(c=>v==='all'||!!c.active===(v==='open')).length}
 for(const [i,c] of courses.entries()){
  if(mode!=='all'&&!!c.active!==(mode==='open')||!(c.name+' '+tutor(c)).toLowerCase().includes(q))continue;
  const card=el('article','bd-course-card'),head=el('div','bd-cover'),img=el('div','bd-art'),info=el('div');
  img.style.setProperty('--art',['0 0','100% 0','0 100%','100% 100%'][i%4]);
  if(c.image_url){const pic=el('img');pic.alt='';pic.onerror=()=>pic.remove();pic.src=c.image_url;img.append(pic)}
  info.append(el('span','bd-tag'+(c.active?'':' muted'),c.active?'เปิดรับสมัคร':'ปิดรับสมัคร'),el('h2','',c.name),el('p','bd-muted',tutor(c)));
  head.append(img,info);card.append(head);
  if(c.short_detail)card.append(el('p','bd-muted',c.short_detail));
  const packs=el('div','bd-offers'),api=window.AWCoursePackageManager;
  const rows=demo?c.packages:api?.summary(c);
  if(rows)for(const p of rows.filter(p=>p.enabled)){
   const val=el('div');val.append(el('small','',p.label),el('strong','',p.amount==null?'ยังไม่ตั้งราคา':money(p.amount)));packs.append(val)
  }
  if(!packs.childElementCount)packs.append(el('span','bd-muted',rows?'ยังไม่เปิดแพ็กเกจ':'ยังโหลดราคาไม่ได้'));
  const bar=el('div','bd-actions');
  bar.append(button('แก้ไข',()=>editor(c),'bd-secondary','edit'),button('แพ็กเกจ / ราคา',()=>pricing(c),'bd-primary','wallet'),button(c.active?'ปิดรับ':'เปิดรับ',()=>toggle(c),c.active?'bd-danger':'bd-secondary','power'));
  card.append(packs,bar);board.append(card);
 }
 if(!board.children.length)board.append(el('p','bd-blank','ไม่พบคอร์ส ลองเปลี่ยนคำค้นหาหรือตัวกรอง'));
}
heads.append(el('h2','','จัดการคอร์ส'),actions);actions.append(button('เพิ่มคอร์ส',()=>editor(null),'bd-primary','plus'));
if(!demo)actions.prepend(button('ราคากลาง',()=>go('prices'),'bd-secondary','wallet'));
search.type='search';search.placeholder='ค้นหาคอร์สหรือชื่อผู้สอน';search.setAttribute('aria-label',search.placeholder);search.oninput=draw;
for(const v of ['all','open','closed']){const b=button('',()=>{mode=v;draw()},'bd-filter');b.dataset.mode=v;filter.append(b)}
tools.append(search,filter);note.setAttribute('role','status');panel.append(heads,tools,note,board);root.prepend(panel);draw();
})();
;(()=>{
 const root=document.querySelector('#section-courses .bd-catalog')?.parentElement;
 if(!root||!window.AreWarinAPI?.sb)return;
 const pane=document.createElement('details');pane.className='course-switches';
 pane.innerHTML='<summary><i class="fa-solid fa-sliders"></i> เปิด–ปิดรับสมัคร <small>หมวดวิชาและรูปแบบเรียน</small></summary><div class="rules15"><div></div><p>ปิดแล้วจะไม่รับใบสมัครใหม่ผ่านหน้าเว็บ คอร์สที่เรียนอยู่ยังใช้ได้ตามเดิม</p><button type="button" class="bd-primary">บันทึกการเปิดรับ</button> <button type="button" class="bd-secondary">จัดการหมวดวิชา</button> <button type="button" class="bd-secondary">แพ็กเกจกลาง</button><p role="status"></p></div>';
 root.querySelector('.bd-between').after(pane);
 const list=pane.querySelector('.rules15>div'),status=pane.querySelector('[role=status]'),[save,cats,packages]=pane.querySelectorAll('button');
 const db=window.AreWarinAPI.sb;
 const groups=[['BIOARE_CONTENT','เรียนเนื้อหา'],['BIOARE_EXAM','ตะลุยโจทย์ / สอบ'],['BIOARE_INDIVIDUAL','เรียนเดี่ยว'],['BIOARE_GROUP','เรียนกลุ่ม']];
 const inputs=groups.map(([key,text])=>{
  const lab=document.createElement('label'),i=document.createElement('input');
  i.type='checkbox';i.dataset.key=key;lab.append(i,text);list.append(lab);return i;
 });
 pane.ontoggle=async()=>{
  if(!pane.open)return;
  save.disabled=true;status.textContent='กำลังตรวจการเปิดรับ…';
  try{
    const conf=await window.AreWarinAPI.getAppConfig();
    for(const input of inputs)input.checked=conf[input.dataset.key]!=='CLOSE';
    status.textContent='';save.disabled=false;
  }catch{status.textContent='โหลดการตั้งค่าไม่ได้ กรุณาปิดแล้วเปิดแผงอีกครั้ง'}
 };
 const go=id=>{
   const target=document.getElementById(id);
   if(!target)return;
   document.querySelector('.nav[data-section="'+target.closest('.section').id.slice(8)+'"]')?.click();
   requestAnimationFrame(()=>target.scrollIntoView({block:'center'}));
 };
 cats.onclick=()=>go('categoryList');packages.onclick=()=>go('systemSettings');
 save.onclick=async()=>{
   if((!inputs[0].checked&&!inputs[1].checked||!inputs[2].checked&&!inputs[3].checked)&&!confirm('จะปิดรับสมัครทุกคอร์สบนหน้าเว็บ ยืนยันหรือไม่'))return;
   save.disabled=true;
   try{
    const rows=inputs.map(i=>({key:i.dataset.key,value:i.checked?'OPEN':'CLOSE',updated_at:new Date().toISOString()}));
    const {data,error}=await db.from('app_settings').upsert(rows,{onConflict:'key'}).select('key');
    if(error||data?.length!==rows.length)throw Error();
    status.textContent='บันทึกแล้ว · เปิดหน้าสมัครใหม่เพื่อดูผล';
   }catch{status.textContent='บันทึกไม่ได้ กรุณาตรวจสิทธิ์ผู้จัดการและลองอีกครั้ง'}
   finally{save.disabled=false}
 };
})();
