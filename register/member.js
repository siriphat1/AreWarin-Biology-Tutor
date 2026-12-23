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
const redirect=()=>location.protocol==='https:'||location.hostname==='localhost' ? new URL('index.html',location.href).href : undefined;
if(chosen){
  byId('selection').hidden=false;
  byId('selection').textContent='คอร์สที่สนใจ · '+chosen;
}
function showAuth(view){
  const signup=view==='signup',reset=view==='reset',recover=view==='recover';
  tabs.hidden=recover;
  tabs.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===view));
  const heading=signup?'สมัครสมาชิก':reset?'ลืมรหัสผ่าน':recover?'ตั้งรหัสผ่านใหม่':'ยินดีต้อนรับกลับมา';
  const copy=signup?'ใช้อีเมลที่เปิดอ่านได้ เพื่อรับลิงก์ยืนยันหลังสมัครสมาชิก':reset?'กรอกอีเมลที่ใช้สมัคร เพื่อรับลิงก์ตั้งรหัสผ่านใหม่':recover?'ตั้งรหัสผ่านสำหรับการเข้าระบบครั้งต่อไป':'ใช้บัญชีเดียวกับระบบนักเรียน BioAre';
  const submit=signup?'สร้างบัญชีของฉัน':reset?'ส่งลิงก์ตั้งรหัสผ่าน':recover?'บันทึกรหัสผ่าน':'เข้าสู่ระบบ';
  note('');
  body.innerHTML='<h2>'+heading+'</h2><p>'+copy+'</p><form id="auth">'+
    (signup?'<label>ชื่อและนามสกุล<input name="fullname" placeholder="ชื่อที่ใช้บนบัตร" autocomplete="name" maxlength="80" required></label>':'')+
    (!recover?'<label>อีเมล<input name="email" type="email" autocomplete="email" placeholder="name@example.com" required></label>':'')+
    (!reset?'<label>รหัสผ่าน<input name="password" type="password" autocomplete="'+(signup||recover?'new-password':'current-password')+'" placeholder="'+(signup||recover?'อย่างน้อย 8 ตัว มีตัวอักษรและตัวเลข':'กรอกรหัสผ่าน')+'" required></label>':'')+
    (recover||signup?'<label>ยืนยันรหัสผ่าน<input name="confirm" type="password" autocomplete="new-password" placeholder="กรอกรหัสผ่านอีกครั้ง" required></label>':'')+
    '<button class="primary" type="submit">'+submit+' →</button></form>'+
    (view==='login'?'<button id="forgot" class="link">ลืมรหัสผ่าน?</button> <button id="pendingEmail" class="link">ขอลิงก์ยืนยันอีเมลใหม่</button>':'')+
    (signup?'<a class="link" href="index.html?link=1&view=login">เคยเรียนแล้วแต่ยังไม่มีบัญชี? เชื่อมประวัติเดิม ↗</a>':'');
  if(view==='login'||signup){
    const line=document.createElement('a');
    line.className='line-login';
    line.innerHTML='<i class="fa-brands fa-line"></i> '+(signup?'สมัครด้วย LINE':'เข้าสู่ระบบด้วย LINE');
    const target=new URL('https://bioare.online/Notify/index.html');
    target.searchParams.set('login','1');
    for(const k of ['course','title','return','section','group'])if(params.has(k))target.searchParams.set(k,params.get(k));
    line.href=target.href;byId('auth').before(line);
    const sep=document.createElement('small');sep.className='separate';sep.textContent='หรือใช้อีเมล';line.after(sep);
  }
  if(byId('forgot'))byId('forgot').onclick=()=>showAuth('reset');
  if(byId('pendingEmail'))byId('pendingEmail').onclick=()=>{
    const field=byId('auth').elements.email;
    if(field.reportValidity())confirmEmail(field.value.trim().toLowerCase());
  };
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
      if(signup&&!result.data.session)return confirmEmail(email,true);
      await boot();
    }catch(err){
      if(!button.isConnected)return;
      if(err.code==='email_not_confirmed'||/email not confirmed/i.test(err.message))return confirmEmail(email);
      note(authError(err,signup||reset));
    }finally{button.disabled=false}
  };
}
function authError(err,mail=false){
  const reason=[err.code,err.message].join(' ');
  if(err.status===429||/rate.limit|security purposes/i.test(reason))return 'ส่งคำขอถี่เกินไป กรุณารอสักครู่แล้วลองใหม่';
  if(/email_address_not_authorized|sending (confirmation|recovery) email|smtp/i.test(reason))return 'ระบบส่งอีเมลไม่ได้ กรุณาแจ้งทีมงาน BioAre ให้ตรวจการส่งอีเมล หรือใช้ LINE';
  if(/signup_disabled|email_provider_disabled|signups not allowed/i.test(reason))return 'ระบบปิดรับสมัครผ่านอีเมลชั่วคราว กรุณาใช้ LINE หรือติดต่อทีมงาน';
  if(/invalid login|invalid_credentials/i.test(reason))return 'อีเมลหรือรหัสผ่านไม่ถูกต้อง';
  if(/already|user_exists/i.test(reason))return 'อีเมลนี้มีบัญชีแล้ว ลองเข้าสู่ระบบ';
  if(/invalid.*email|email_address_invalid/i.test(reason))return 'กรุณาตรวจสอบที่อยู่อีเมล';
  if(/password/i.test(reason))return 'รหัสผ่านไม่ตรงตามเงื่อนไขของระบบ';
  if(/database error/i.test(reason))return 'ระบบบันทึกบัญชีไม่ได้ กรุณาแจ้งทีมงาน BioAre';
  if(err.status>=500)return mail?'เซิร์ฟเวอร์ยังยืนยันการส่งอีเมลไม่ได้ กรุณาตรวจกล่องจดหมายก่อนลองใหม่ หากยังไม่ได้รับให้แจ้งทีมงาน BioAre':'เซิร์ฟเวอร์บัญชีขัดข้อง กรุณาลองใหม่ภายหลัง';
  return 'เชื่อมต่อระบบสมาชิกไม่สำเร็จ ตรวจสอบอินเทอร์เน็ตแล้วลองอีกครั้ง';
}
function confirmEmail(email,justSent=false){
  tabs.hidden=true;note('');
  body.innerHTML='<h2 tabindex="-1">ยืนยันอีเมลของคุณ</h2><p>เปิดลิงก์ยืนยันในอีเมลที่ส่งถึง</p><div class="notice"></div>'+
    '<p>หากยังไม่พบ ลองดูในจดหมายขยะหรือขอลิงก์ใหม่ ถ้ามีบัญชีอยู่แล้วให้เข้าสู่ระบบได้เลย</p>'+
    '<button class="primary" id="emailLogin">เข้าสู่ระบบหลังยืนยัน</button><button id="resend" class="link">ส่งลิงก์ยืนยันอีกครั้ง</button> <button class="link" id="fixEmail">แก้อีเมล</button>';
  body.querySelector('.notice').textContent=email;
  body.querySelector('h2').focus();
  const resend=byId('resend');
  const back=view=>{showAuth(view);byId('auth').elements.email.value=email};
  byId('emailLogin').onclick=async()=>{
    const session=await db.auth.getSession();
    if(!resend.isConnected)return;
    if(session.data?.session)await boot();else back('login');
  };
  byId('fixEmail').onclick=()=>back('signup');
  function cooldown(){
    resend.disabled=true;
    const until=Date.now()+60000;
    function tick(){
      if(!resend.isConnected)return;
      const seconds=Math.ceil((until-Date.now())/1000);
      resend.disabled=seconds>0;
      resend.textContent=seconds>0?'ส่งอีกครั้งได้ใน '+seconds+' วินาที':'ส่งลิงก์ยืนยันอีกครั้ง';
      if(seconds>0)setTimeout(tick,1000);
    }
    tick();
  }
  if(justSent)cooldown();
  resend.onclick=async()=>{
    resend.disabled=true;note('กำลังขอลิงก์ใหม่…');
    try{
      const {error}=await db.auth.resend({type:'signup',email,options:{emailRedirectTo:redirect()}});
      if(error)throw error;
      if(resend.isConnected){note('ส่งคำขอแล้ว กรุณาเปิดลิงก์ในอีเมลฉบับล่าสุด');cooldown()}
    }catch(err){if(resend.isConnected){note(authError(err,true));resend.disabled=false}}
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
  window.BioGifts?.personal(db).catch(()=>{});
  BioClub.populate({db,user,data,linked,enrollments});
  const selected=params.get('course');
  const isReturning=linked||enrollments.length>0;
  const title=isReturning||pending?'ลงเรียนเพิ่ม / ต่อคอร์ส':'สมัครคอร์สแรก';
  body.innerHTML='<small class="enroll-kicker">BIOARE LIVE</small><h2>'+title+'</h2><p></p><a id="enroll" class="primary">'+title+' →</a><a href="enroll.html?service=status" class="link" id="applicationStatus" hidden>ตรวจสถานะใบสมัคร</a>';
  body.querySelector('p').textContent=pending&&!chosen?'มีใบสมัครอยู่ระหว่างดำเนินการ สมัครเพิ่มเฉพาะวิชาใหม่ได้เลย':isReturning?'ระบบจะลิงก์เข้าสู่หน้าสมัครนักเรียนเก่าและดึงข้อมูลเดิมให้อัตโนมัติ (แก้ไขระดับชั้นหรือข้อมูลส่วนตัวได้)':chosen?'ตรวจสอบรอบเรียนและค่าเรียนในใบสมัคร':'เลือกวิชา ผู้สอน และเวลาเรียนในใบสมัครได้เลย';
  const target=new URL('enroll.html',location.href);
  target.searchParams.set('source','bioare');
  if(isReturning){
    target.searchParams.set('returning','1');
    target.searchParams.set('action',selected?'renew':'add');
  }
  if(selected)target.searchParams.set('course',selected);
  if(chosen)target.searchParams.set('title',chosen);
  byId('enroll').href=target.href;
  renderClub(data,enrollments,pending);
  Campus.mount({data,db,linked,enrollments});window.Hub16?.mount({data,user,linked,enrollments});

}
let lastDashboard='',checking=false;
const fingerprint=(mine,requests)=>JSON.stringify([mine?.student?.id,mine?.enrollments,requests]);
async function readMember(){
  const [sync,mine,requests]=await Promise.all([
    db.rpc('bioare_sync_membership').then(x=>x,error=>({error})),
    db.rpc('bioare_member_courses').then(x=>x,error=>({error})),
    db.rpc('bioare_my_applications').then(x=>x,error=>({error}))
  ]);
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
    user=sessionData.session.user;
    if(!user){
      const result=await db.auth.getUser();
      if(result.error||!result.data.user)throw Error();
      user=result.data.user;
    }
    if(params.get('connect_line')==='1'){location.replace('https://bioare.online/Notify/index.html');return}
    if(params.get('return')==='enroll'||params.has('group')){
      let synced={data:null};
      try{synced=await db.rpc('bioare_sync_membership')}catch{}
      const target=new URL('enroll.html',location.href);
      target.searchParams.set('source','bioare');
      if(synced?.data?.linked||params.get('returning')==='1')target.searchParams.set('returning','1');
      for(const k of ['course','title','action','group'])if(params.has(k))target.searchParams.set(k,params.get(k));
      location.replace(target);return;
    }
    if(params.get('return')==='library'){location.replace('../library/index.html?section='+encodeURIComponent(params.get('section')||''));return}
    byId('logout').hidden=false;
    const [{sync:pending,mine,requests},profile]=await Promise.all([
      readMember(),
      db.rpc('student_v11_bootstrap').then(x=>x,error=>({error}))
    ]);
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
    const [account]=await Promise.all([
      Campus.prepare(db,data),
      window.Hub16?.prepare(db,data)
    ]);
    Object.assign(account,{plan16:data.plan16,home16:data.home16,paymentCenter20:data.paymentCenter20,installments20:data.installments20,v26Tuition:data.v26Tuition,v26RegRequests:data.v26RegRequests,rawDue20:data.rawDue20,unavailable16:data.unavailable16});
    for(const e of account.enrollments||[]){const src=data.enrollments?.find(x=>x.id===e.id);if(src?.info16){e.info16=src.info16;if(src.hourly)Object.assign(e,{hourly:true,lifetime:src.lifetime,hours_used:src.hours_used,hours_unlimited:true});}}
    lastDashboard=fingerprint(mine.data,requests.data);
    await dashboard(account,waiting);
    if(!quiet&&chosen)byId('account').scrollIntoView({block:'center'});
    if(!quiet&&location.hash==='#pass'&&!byId('intro').classList.contains('expanded'))byId('showCard').click();
    if(!quiet&&['#inbox','#timeLog','#dashboard','#account','#hub'].includes(location.hash))byId(location.hash.slice(1)).scrollIntoView();
    byId('applicationStatus').hidden=!waiting&&!enrollments.some(e=>e.status==='pending');
    if(mine.error||requests.error||pending.error)note('ยังเชื่อมข้อมูลใบสมัครไม่ครบ กรุณาติดต่อทีมงานพร้อมเลขใบสมัคร ไม่ต้องสมัครซ้ำ');

  }catch(err){
    console.error('[BioAre member boot]',err);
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
if(db)db.auth.onAuthStateChange((event,session)=>{
  if(event==='SIGNED_IN'&&session&&byId('resend'))setTimeout(()=>{if(byId('resend'))boot()},0);
  if(event==='SIGNED_OUT'&&user)location.replace('index.html?view=login');
});
const authHash=new URLSearchParams(location.hash.slice(1));
if(authHash.has('error')||params.has('error_code')){
  const expired=(authHash.get('error_code')||params.get('error_code'))==='otp_expired';
  history.replaceState(null,'',location.pathname);
  showAuth('login');
  note((expired?'ลิงก์หมดอายุหรือถูกใช้แล้ว':'เปิดลิงก์ไม่สำเร็จ')+' ลองเข้าสู่ระบบ หรือกรอกอีเมลแล้วขอลิงก์ยืนยันใหม่');
}else if(authHash.get('type')==='recovery')showAuth('recover');
else boot();
