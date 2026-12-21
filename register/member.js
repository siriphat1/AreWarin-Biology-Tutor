'use strict';
const byId=id=>document.getElementById(id);
const db=window.AreWarinAPI?.sb;
const params=new URLSearchParams(location.search);
const chosen=params.get('title') || '';
const startLogin=params.get('view')==='login';
const body=byId('body');
const info=byId('msg');
const tabs=document.querySelector('.switch');
let user,student,enrollments=[],linked=false;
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
    (signup?'<a class="link" href="index.html?link=1&view=login">เคยเรียนแล้วแต่ยังไม่มีบัญชี? เชื่อมประวัติเดิม ↗</a>':'');
  if(view==='login'||signup){
    const line=document.createElement('a');
    line.className='line-login';
    line.innerHTML='<i class="fa-brands fa-line"></i> '+(signup?'สมัครด้วย LINE':'เข้าสู่ระบบด้วย LINE');
    const target=new URL('https://bioare.online/Notify/index.html');
    target.searchParams.set('login','1');
    for(const k of ['course','title','return','section'])if(params.has(k))target.searchParams.set(k,params.get(k));
    line.href=target.href;byId('auth').before(line);
    const sep=document.createElement('small');sep.className='separate';sep.textContent='หรือใช้อีเมล';line.after(sep);
  }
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
async function dashboard(data,pending=false){
  student=data?.student||null;
  linked=!!student;
  const records=data?.enrollments||[];
  enrollments=records.filter(e=>!['cancelled','rejected'].includes(e.status));
  const identity=BioClub.identity(user,data);
  document.body.classList.add('signed');
  tabs.hidden=true;
  byId('logout').hidden=false;
  BioClub.draw(identity,linked);
  byId('cardType').textContent=student?.student_code?'บัตรนักเรียน':'บัตรสมาชิก';
  byId('codeLabel').textContent=student?.student_code?'STUDENT ID':'MEMBER ID';
  byId('code').textContent=student?.student_code||'BA-'+user.id.replaceAll('-','').slice(0,12).toUpperCase();
  document.querySelector('.pass-tools').hidden=false;
  byId('dashboard').hidden=false;
  BioClub.populate({db,user,data,linked,enrollments});
  const selected=params.get('course');
  const title=enrollments.length||pending?'ลงเรียนเพิ่ม':'สมัครคอร์สแรก';
  body.innerHTML='<small class="enroll-kicker">BIOARE LIVE</small><h2>'+title+'</h2><p></p><a id="enroll" class="primary">'+title+' →</a><a href="enroll.html?service=status" class="link" id="applicationStatus" hidden>ตรวจสถานะใบสมัคร</a>';
  body.querySelector('p').textContent=pending&&!chosen?'มีใบสมัครอยู่ระหว่างดำเนินการ สมัครเพิ่มเฉพาะวิชาใหม่ได้เลย':chosen?'ตรวจสอบรอบเรียนและค่าเรียนในใบสมัคร':'เลือกวิชา ผู้สอน และเวลาเรียนในใบสมัครได้เลย';
  const target=new URL('enroll.html',location.href);
  target.searchParams.set('source','bioare');
  if(selected)target.searchParams.set('course',selected);
  if(chosen)target.searchParams.set('title',chosen);
  byId('enroll').href=target.href;
  renderClub(data,enrollments,pending);
  Campus.mount({data,db,linked,enrollments});window.Hub16?.mount({data,user,linked,enrollments});

}
let lastDashboard='',checking=false;
const fingerprint=(mine,requests)=>JSON.stringify([mine?.student?.id,mine?.enrollments,requests]);
async function readMember(){
  const sync=await db.rpc('bioare_sync_membership');
  const [mine,requests]=await Promise.all([db.rpc('bioare_member_courses'),db.rpc('bioare_my_applications')]);
  return {sync,mine,requests};
}
async function checkChanges(){
  if(checking||document.hidden||!lastDashboard||!user||document.querySelector('dialog[open]')||document.querySelector('#nameForm:focus-within'))return;
  checking=true;
  try{
    const {mine,requests}=await readMember();
    if(!mine.error&&!requests.error&&lastDashboard!==fingerprint(mine.data,requests.data))await boot(true);
  }catch{}finally{checking=false}
}
document.addEventListener('visibilitychange',checkChanges);
window.addEventListener('pageshow',ev=>{if(ev.persisted)checkChanges()});
setInterval(checkChanges,30000);
async function boot(quiet=false){
  note('');
  try{
    if(!db)throw Error();
    const {data:sessionData,error}=await db.auth.getSession();
    if(error)throw error;
    if(!sessionData.session){
      showAuth(startLogin?'login':'signup');
      if(params.get('signed_in')==='line')note('ไม่พบเซสชัน LINE ในเบราว์เซอร์นี้ กรุณาเปิด bioare.online ในแท็บเดิมและอนุญาตการจัดเก็บข้อมูลเว็บไซต์');
      return;
    }
    if(params.get('signed_in')==='line'){
      const clean=new URL(location.href);clean.searchParams.delete('signed_in');clean.searchParams.delete('view');history.replaceState(null,'',clean.href);
    }
    const result=await db.auth.getUser();
    if(result.error||!result.data.user)throw Error();
    user=result.data.user;
    if(params.get('connect_line')==='1'){location.replace('https://bioare.online/Notify/index.html');return}
    if(params.get('return')==='enroll'){
      await db.rpc('bioare_sync_membership');
      const target=new URL('enroll.html',location.href);
      target.searchParams.set('source','bioare');
      for(const k of ['course','title'])if(params.has(k))target.searchParams.set(k,params.get(k));
      location.replace(target);return;
    }
    if(params.get('return')==='library'){location.replace('../library/index.html?section='+encodeURIComponent(params.get('section')||''));return}
    byId('logout').hidden=false;
    const {sync:pending,mine,requests}=await readMember();
    const profile=await db.rpc('student_v11_bootstrap');
    if(profile.error&&!mine.data&&!/not linked/i.test(profile.error.message))throw profile.error;
    const waiting=Array.isArray(requests.data)&&requests.data.length?requests.data:!!pending.data?.pending;
    const data=profile.data||{};
    if(mine.data?.student){
      data.student={...data.student,...mine.data.student};
      const rows=mine.data.enrollments||[];
      const more=(data.enrollments||[]).filter(e=>!rows.some(r=>r.id===e.id)&&!['cancelled','rejected','inactive'].includes(e.status)&&!e.source_enrollment_id);
      data.enrollments=[...rows,...more];
      data.courses=[...(data.courses||[])];
      for(const e of rows)if(e.course_id&&!data.courses.some(c=>c.id===e.course_id))data.courses.push({id:e.course_id,title:e.course_label,cover_url:e.cover_url});
    }
    const account=await Campus.prepare(db,data);await window.Hub16?.prepare(db,account);
    lastDashboard=fingerprint(mine.data,requests.data);
    await dashboard(account,waiting);
    if(!quiet&&chosen)byId('account').scrollIntoView({block:'center'});
    if(!quiet&&location.hash==='#pass'&&!byId('intro').classList.contains('expanded'))byId('showCard').click();
    if(!quiet&&['#inbox','#timeLog','#dashboard','#account'].includes(location.hash))byId(location.hash.slice(1)).scrollIntoView();
    byId('applicationStatus').hidden=!waiting&&!enrollments.some(e=>e.status==='pending');
    if(mine.error||requests.error||pending.error)note('ยังเชื่อมข้อมูลใบสมัครไม่ครบ กรุณาติดต่อทีมงานพร้อมเลขใบสมัคร ไม่ต้องสมัครซ้ำ');

  }catch{
    body.innerHTML='<h2>โหลดบัญชีไม่สำเร็จ</h2><p>ตรวจสอบอินเทอร์เน็ต แล้วลองใหม่อีกครั้ง</p><button class="primary" id="retry">ลองอีกครั้ง</button>';
    byId('retry').onclick=boot;
  }
}
byId('refresh').onclick=()=>boot(true);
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
