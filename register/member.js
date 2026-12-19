'use strict';
const byId=id=>document.getElementById(id);
const db=window.AreWarinAPI?.sb;
const params=new URLSearchParams(location.search);
const chosen=params.get('title') || '';
const startLogin=params.get('view')==='login';
const body=byId('body');
const info=byId('msg');
const tabs=document.querySelector('.switch');
let user,student,enrollments=[],options=[],linked=false;
const note=text=>{info.textContent=text};
const redirect=()=>location.protocol==='https:'||location.hostname==='localhost' ? location.origin+location.pathname : undefined;
if(chosen){
  byId('selection').hidden=false;
  byId('selection').textContent='คอร์สที่สนใจ · '+chosen;
}
function showAuth(view){
  const signup=view==='signup',reset=view==='reset',recover=view==='recover';
  tabs.hidden=recover;
  tabs.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===view));
  const heading=signup?'สมัครสมาชิก':reset?'ลืมรหัสผ่าน':recover?'ตั้งรหัสผ่านใหม่':'ยินดีต้อนรับกลับมา';
  const copy=signup?'ยังไม่มีคอร์สก็สมัครได้ ใช้อีเมลสำหรับเข้าระบบครั้งต่อไป':reset?'กรอกอีเมลที่ใช้สมัคร เพื่อรับลิงก์ตั้งรหัสผ่านใหม่':recover?'ตั้งรหัสผ่านสำหรับการเข้าระบบครั้งต่อไป':'ใช้บัญชีเดียวกับระบบนักเรียน BioAre';
  const submit=signup?'สร้างบัญชีของฉัน':reset?'ส่งลิงก์ตั้งรหัสผ่าน':recover?'บันทึกรหัสผ่าน':'เข้าสู่ระบบ';
  note('');
  body.innerHTML='<h2>'+heading+'</h2><p>'+copy+'</p><form id="auth">'+
    (signup?'<label>ชื่อและนามสกุล<input name="fullname" placeholder="ชื่อที่ใช้บนบัตร" autocomplete="name" maxlength="80" required></label>':'')+
    (!recover?'<label>อีเมล<input name="email" type="email" autocomplete="email" placeholder="name@example.com" required></label>':'')+
    (!reset?'<label>รหัสผ่าน<input name="password" type="password" autocomplete="'+(signup||recover?'new-password':'current-password')+'" placeholder="'+(signup||recover?'อย่างน้อย 8 ตัว มีตัวอักษรและตัวเลข':'กรอกรหัสผ่าน')+'" required></label>':'')+
    (recover||signup?'<label>ยืนยันรหัสผ่าน<input name="confirm" type="password" autocomplete="new-password" placeholder="กรอกรหัสผ่านอีกครั้ง" required></label>':'')+
    '<button class="primary" type="submit">'+submit+' →</button></form>'+
    (view==='login'?'<button id="forgot" class="link">ลืมรหัสผ่าน?</button>':'')+
    (signup?'<a class="link" href="../student/index.html">เคยเรียนแล้วแต่ยังไม่มีบัญชี? เชื่อมประวัติเดิม ↗</a>':'');
  if(byId('forgot'))byId('forgot').onclick=()=>showAuth('reset');
  byId('auth').onsubmit=async e=>{
    e.preventDefault();
    const data=new FormData(e.currentTarget);
    const email=String(data.get('email')||'').trim().toLowerCase();
    const password=String(data.get('password')||'');
    const name=String(data.get('fullname')||'').trim();
    if(!db)return note('ไม่สามารถเชื่อมระบบบัญชีได้ โปรดลองอีกครั้ง');
    if(signup&&!name)return note('กรุณาใส่ชื่อที่ใช้บนบัตร');
    if(signup||recover){
      if(password.length<8||!/[0-9]/.test(password)||!/[a-zA-Zก-ฮ]/.test(password))return note('ใช้รหัสผ่านอย่างน้อย 8 ตัว มีทั้งตัวอักษรและตัวเลข');
      if(password!==data.get('confirm'))return note('รหัสผ่านทั้งสองช่องไม่ตรงกัน');
    }
    const button=e.currentTarget.querySelector('button');
    button.disabled=true;
    note('กำลังเชื่อมต่อ…');
    try{
      if(reset){
        const result=await db.auth.resetPasswordForEmail(email,{redirectTo:redirect()});
        if(result.error)throw result.error;
        return note('ตรวจกล่องจดหมายและอีเมลขยะเพื่อเปิดลิงก์ที่ระบบส่งให้');
      }
      const result=signup ? await db.auth.signUp({email,password,options:{emailRedirectTo:redirect(),data:{full_name:name,account_type:'bioare_member'}}})
        : recover ? await db.auth.updateUser({password}) : await db.auth.signInWithPassword({email,password});
      if(result.error)throw result.error;
      if(signup&&!result.data.session){
        showAuth('login');
        byId('auth').elements.email.value=email;
        return note('ระบบยังไม่ได้เปิดให้เข้าใช้งานทันที กรุณาติดต่อทีมงานก่อนสมัครซ้ำ');
      }
      await boot();
    }catch(err){
      const message=String(err.message||'');
      note(/invalid login/i.test(message)?'อีเมลหรือรหัสผ่านไม่ถูกต้อง':/confirmed/i.test(message)?'บัญชีนี้ยังไม่พร้อมใช้งาน กรุณาติดต่อทีมงาน':/already/i.test(message)?'อีเมลนี้มีบัญชีแล้ว ลองเข้าสู่ระบบ':/rate limit/i.test(message)?'ส่งคำขอถี่เกินไป โปรดรอสักครู่':/password/i.test(message)?'รหัสผ่านไม่ตรงตามเงื่อนไขของระบบ':'เชื่อมต่อระบบสมาชิกไม่สำเร็จ ตรวจสอบอินเทอร์เน็ตแล้วลองอีกครั้ง');
    }finally{button.disabled=false}
  };
}
tabs.querySelectorAll('button').forEach(button=>button.onclick=()=>showAuth(button.dataset.view));
function checkout(course){
  const url=new URL('enroll.html',location.href);
  url.searchParams.set('source','bioare');
  if(course?.id)url.searchParams.set('course',course.id);
  if(course?.name)url.searchParams.set('title',course.name);
  location.assign(url);
}
async function dashboard(data){
  student=data?.student||null;
  linked=!!student;
  const records=data?.enrollments||[];
  enrollments=records.filter(e=>!['cancelled','rejected'].includes(e.status));
  const name=student?.display_name||user.user_metadata?.full_name||'สมาชิก BioAre';
  document.body.classList.add('signed');
  tabs.hidden=true;
  byId('logout').hidden=false;
  document.querySelector('#intro h1').textContent='สวัสดี '+name;
  document.querySelector('#intro p').textContent=linked?'บัตรนักเรียนของฉัน':'บัตรสมาชิกสำหรับเลือกคอร์สแรก';
  byId('holder').textContent=name;
  byId('cardType').textContent=student?.student_code?'บัตรนักเรียน':'บัตรสมาชิก';
  byId('codeLabel').textContent=student?.student_code?'STUDENT ID':'MEMBER ID';
  byId('code').textContent=student?.student_code||'BA-'+user.id.replaceAll('-','').slice(0,12).toUpperCase();
  document.querySelector('.pass-tools').hidden=false;
  byId('dashboard').hidden=false;
  byId('mine').replaceChildren();
  const active=enrollments.filter(e=>e.status==='active');
  for(const e of enrollments){
    const item=document.createElement('article');
    item.className='card';
    item.innerHTML='<h3></h3><p></p><small></small>';
    item.querySelector('h3').textContent=(data.courses||[]).find(c=>c.id===e.course_id)?.title||'คอร์สของฉัน';
    item.querySelector('p').textContent=({active:'กำลังเรียน',completed:'เรียนจบแล้ว',paused:'พักการเรียน',pending:'รอตรวจสอบ'})[e.status]||'กำลังดำเนินการ';
    item.querySelector('small').textContent=e.hours_unlimited?'ไม่จำกัดชั่วโมง':e.hours_total!=null?'เหลือ '+Math.max(0,Number(e.hours_total)-Number(e.hours_used||0))+' ชม.':'';
    byId('mine').append(item);
  }
  if(!enrollments.length)byId('mine').textContent=linked?'ยังไม่มีคอร์ส เลือกคอร์สแรกได้เลย':'ยังไม่มีประวัติที่เชื่อมกับบัญชีนี้ หากเคยเรียนแล้ว ให้ติดต่อทีมงานเพื่อเชื่อมบัญชีเดิม';
  const title=enrollments.length?'ลงเรียนเพิ่ม':'สมัครคอร์สแรก';
  body.innerHTML='<h2>'+title+'</h2><p></p><label>คอร์สที่เปิดรับ<select id="course"><option>กำลังค้นหาคอร์ส…</option></select></label><button id="enroll" class="primary" disabled>'+title+' →</button><a href="enroll.html?service=status" class="link">ตรวจสถานะใบสมัคร</a>';
  body.querySelector('p').textContent=active.length?'มีคอร์สที่กำลังเรียน '+active.length+' คอร์ส เลือกเรียนเพิ่มได้โดยใช้บัญชีนี้':'เลือกคอร์ส แล้วตรวจสอบตารางและค่าเรียนก่อนยืนยัน';
  const select=byId('course');
  let unavailable=false;
  try{
    const catalog=await window.AreWarinAPI.getPublicCatalog();
    const date=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Bangkok'});
    options=Object.values(catalog.coursesByTutor).flat().filter(c=>c.offering && (!c.offering.starts_on||c.offering.starts_on<=date)&&(!c.offering.ends_on||c.offering.ends_on>=date));
  }catch{
    options=(data?.open_courses||[]).map(c=>({...c,name:c.title}));
    unavailable=!options.length;
  }
  select.replaceChildren();
  const requested=params.get('course');
  for(const [i,c] of options.entries()){
    const current=active.some(e=>e.course_id===c.id);
    const pending=enrollments.some(e=>e.course_id===c.id&&e.status==='pending');
    const option=new Option(c.name+(current?' · เรียนอยู่':pending?' · รอตรวจสอบ':''),String(i));
    option.disabled=pending;
    select.add(option);
  }
  if(!options.length)select.add(new Option(unavailable?'โหลดคอร์สไม่สำเร็จ':'ยังไม่มีรอบเปิดรับ',''));
  const selected=options.findIndex(c=>requested?c.id===requested:c.name===chosen);
  if(selected>=0)select.selectedIndex=selected;
  else if(chosen||requested){select.selectedIndex=-1;note('ไม่พบคอร์สที่เลือกในรอบเปิดรับ ลองเลือกคอร์สอื่นหรือติดต่อทีมงาน')}
  if(unavailable)note('ยังโหลดรอบเรียนไม่ได้ กดอัปเดตข้อมูลเพื่อลองใหม่');
  select.onchange=()=>{
    byId('enroll').disabled=!options.length||!select.selectedOptions[0]||select.selectedOptions[0].disabled;
    if(!byId('enroll').disabled)note('');
  };
  select.onchange();
  byId('enroll').onclick=()=>checkout(options[select.selectedIndex]);
}
async function boot(){
  note('');
  try{
    if(!db)throw Error();
    const {data,error}=await db.auth.getSession();
    if(error)throw error;
    if(!data.session)return showAuth(startLogin?'login':'signup');
    const result=await db.auth.getUser();
    if(result.error||!result.data.user)throw Error();
    user=result.data.user;
    byId('logout').hidden=false;
    const pending=await db.rpc('bioare_sync_membership');
    const profile=await db.rpc('student_v11_bootstrap');
    if(profile.error&&!/not linked/i.test(profile.error.message))throw profile.error;
    await dashboard(profile.data);
    if(!student&&pending.data?.pending)note('ส่งใบสมัครแล้ว รอทีมงานยืนยันการลงเรียน');
  }catch{
    body.innerHTML='<h2>โหลดบัญชีไม่สำเร็จ</h2><p>ตรวจสอบอินเทอร์เน็ต แล้วลองใหม่อีกครั้ง</p><button class="primary" id="retry">ลองอีกครั้ง</button>';
    byId('retry').onclick=boot;
  }
}
byId('refresh').onclick=boot;
byId('print').onclick=()=>window.print();
byId('logout').onclick=async()=>{
  const result=await db.auth.signOut({scope:'local'});
  if(result.error)return note('ออกจากระบบไม่สำเร็จ กรุณาลองใหม่');
  location.replace('index.html?view=login');
};
if(db)db.auth.onAuthStateChange(event=>{
  if(event==='SIGNED_OUT'&&user)location.replace('index.html?view=login');
});
if(location.hash.includes('type=recovery'))showAuth('recover');
else boot();
