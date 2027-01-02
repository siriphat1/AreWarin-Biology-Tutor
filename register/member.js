'use strict';
const byId=id=>document.getElementById(id);
const db=window.AreWarinAPI?.sb;
const params=new URLSearchParams(location.search);
const chosen=params.get('title') || '';
const startLogin=params.get('view')==='login';
const startSignup=params.get('view')==='signup';
const EXAM_RETURN_KEY='bioare_exam_return_url';
function resolveSafeExamReturn30(){
  const candidates=[];
  if(params.has('return'))candidates.push(params.get('return'));
  try{
    const s1=sessionStorage.getItem(EXAM_RETURN_KEY);
    if(s1)candidates.push(s1);
    const s2=sessionStorage.getItem('bioare_exam_pass_return');
    if(s2)candidates.push(s2);
  }catch{}
  for(const raw of candidates){
    const s=String(raw||'').trim();
    if(!s)continue;
    if(s==='exam')return new URL('../exam/index.html',location.href).href;
    try{
      const u=new URL(s,location.origin);
      if(u.origin===location.origin && /\/(exam|eport|tcas|interview)(\/|$)/i.test(u.pathname))return u.href;
    }catch{}
  }
  return '';
}
const initialExamReturn=resolveSafeExamReturn30();
if(initialExamReturn){
  try{sessionStorage.setItem(EXAM_RETURN_KEY,initialExamReturn);}catch{}
}
const isStandalone=!!window.navigator.standalone||window.matchMedia?.('(display-mode: standalone)')?.matches===true;
const body=byId('body');
const info=byId('msg');
const tabs=document.querySelector('.switch');
let user,student,enrollments=[],linked=false;
const note=text=>{info.textContent=text};
const redirect=()=>location.protocol==='https:'||location.hostname==='localhost' ? new URL('index.html',location.href).href : undefined;
if(chosen){
  byId('selection').hidden=false;
  byId('selection').textContent='คอร์สที่สนใจ · '+chosen;
}else if(initialExamReturn){
  byId('selection').hidden=false;
  byId('selection').innerHTML=
    '<span style="display:inline-flex;align-items:center;justify-content:space-between;gap:10px;width:100%;flex-wrap:wrap">' +
    '<span>📝 เข้าสู่ระบบแล้วจะพากลับไปหน้าคลังข้อสอบ BioAre อัตโนมัติ</span>' +
    '<a href="'+initialExamReturn.replace(/"/g,'&quot;')+'" style="color:#4e2ec0;font-weight:700;text-decoration:underline">← กลับคลังข้อสอบ</a>' +
    '</span>';
}
const resolveAvatar30=raw=>{
  const s=String(raw||'').trim();
  if(!/^https:\/\//i.test(s))return '';
  try{
    const u=new URL(s);
    if(u.hostname.toLowerCase()==='drive.google.com'){
      const m=u.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
      const id=(m&&m[1])||u.searchParams.get('id')||'';
      if(id)return 'https://drive.google.com/thumbnail?id='+encodeURIComponent(id)+'&sz=w400';
    }
  }catch{}
  return s;
};
function typeSignupPrompt30(el,text,onDone){
  if(el)el.textContent=String(text||'');
  onDone?.();
}
const isLocalPreview = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
function buildLineTargets30(){
  const baseOrigin = location.hostname === 'www.bioare.online' ? 'https://bioare.online' : location.origin;
  const target=new URL('/Notify/index.html', baseOrigin);
  if(location.protocol==='file:') target.href=new URL('../Notify/index.html',location.href).href;
  target.searchParams.set('login','1');
  for(const k of ['course','vc','title','return','section','group','returning','action','ref'])if(params.has(k))target.searchParams.set(k,params.get(k));
  const pwaTarget=new URL('https://bioare.online/Notify/index.html');
  pwaTarget.searchParams.set('login','1');
  pwaTarget.searchParams.set('pwa_code','1');
  for(const k of ['course','vc','title','return','section','group','returning','action','ref'])if(params.has(k))pwaTarget.searchParams.set(k,params.get(k));
  return {target,pwaTarget};
}
function mountPwaPanel30(anchorEl,lineBtn){
  // On localhost preview, explain cleanly instead of bouncing away to bioare.online
  if(isLocalPreview && lineBtn){
    lineBtn.onclick=(ev)=>{
      ev.preventDefault();
      note('การเข้าสู่ระบบด้วย LINE ทำงานบนเว็บจริง https://bioare.online เท่านั้น — ในโหมดทดสอบ localhost กรุณาเลือก “เข้าสู่ระบบด้วยอีเมล” (เช่น student@demo.test / bioare28)');
    };
  }
  // Only show the 6-digit handoff panel inside installed iOS/Android Home Screen PWA (standalone)
  // Normal web browsers (Safari, Chrome, LINE) log in directly with LINE and NEVER need a 6-digit code.
  if(!isStandalone && params.get('pwa_line')!=='1') return;
  const {pwaTarget}=buildLineTargets30();
  const pwaPanel=document.createElement('div');
  pwaPanel.className='pwa-code-panel';
  pwaPanel.hidden=!(isStandalone&&params.get('pwa_line')==='1');
  pwaPanel.innerHTML=
    '<div class="pwa-code-head"><b>🔑 เข้าสู่ระบบแอปบนหน้าจอโฮมด้วย LINE</b><small>เพราะ iOS/Android แยกข้อมูลแอปบนหน้าจอโฮมออกจาก Safari จึงต้องยืนยัน LINE ผ่านเบราว์เซอร์แล้วนำรหัส 6 หลักกลับมาวางครั้งเดียวครับ</small></div>'+
    '<a class="pwa-open-line" href="'+pwaTarget.href+'" target="_blank" rel="noopener noreferrer"><i class="fa-brands fa-line"></i> 1. เปิด LINE เพื่อรับรหัส 6 หลัก ↗</a>'+
    '<div class="pwa-code-step2"><label>2. กรอกหรือวางรหัส 6 หลักที่ได้จากเบราว์เซอร์</label>'+
    '<div class="pwa-code-row"><input id="pwaCodeInput" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="one-time-code" maxlength="7" placeholder="000 000" aria-label="รหัสเข้าแอป 6 หลัก">'+
    '<button type="button" id="pwaPasteBtn" class="pwa-paste-btn">📋 วาง</button></div>'+
    '<button type="button" id="pwaRedeemBtn" class="primary pwa-redeem-btn">เข้าสู่ระบบในแอปทันที →</button></div>'+
    '<div id="pwaCodeMsg" role="status" class="pwa-code-msg"></div>';
  if(isStandalone&&lineBtn){
    lineBtn.onclick=(ev)=>{
      ev.preventDefault();
      pwaPanel.hidden=!pwaPanel.hidden;
      if(!pwaPanel.hidden)pwaPanel.querySelector('#pwaCodeInput')?.focus();
    };
  }
  anchorEl.after(pwaPanel);
  const codeInput=pwaPanel.querySelector('#pwaCodeInput');
  const pasteBtn=pwaPanel.querySelector('#pwaPasteBtn');
  const redeemBtn=pwaPanel.querySelector('#pwaRedeemBtn');
  const codeMsg=pwaPanel.querySelector('#pwaCodeMsg');
  const redeemCode=async()=>{
    const raw=String(codeInput.value||'').replace(/\D/g,'');
    if(raw.length!==6){codeMsg.textContent='กรุณากรอกรหัสตัวเลข 6 หลักให้ครบครับ';codeInput.focus();return}
    redeemBtn.disabled=true;codeMsg.textContent='กำลังเข้าสู่ระบบในแอป…';
    try{
      const {data,error}=await db.functions.invoke('bioare-notify',{body:{action:'redeem-pwa-code',code:raw}});
      if(error||!data?.ok||!data?.token_hash)throw new Error(data?.message||'รหัสไม่ถูกต้องหรือหมดอายุ กรุณากดรับรหัสใหม่ครับ');
      const res=await db.auth.verifyOtp({type:'email',token_hash:data.token_hash});
      if(res.error||!res.data?.session)throw new Error('บันทึกการเข้าสู่ระบบไม่สำเร็จ กรุณาลองอีกครั้ง');
      codeMsg.textContent='✓ เข้าสู่ระบบสำเร็จแล้ว กำลังเปิดห้องเรียน…';
      await boot();
    }catch(err){
      codeMsg.textContent=err?.message||'เข้าสู่ระบบไม่สำเร็จ กรุณารับรหัส 6 หลักใหม่อีกครั้ง';
      redeemBtn.disabled=false;
    }
  };
  codeInput.oninput=()=>{
    const d=codeInput.value.replace(/\D/g,'').slice(0,6);
    codeInput.value=d.length>3?d.slice(0,3)+' '+d.slice(3):d;
    if(d.length===6)codeMsg.textContent='';
  };
  codeInput.onkeydown=(ev)=>{if(ev.key==='Enter'){ev.preventDefault();redeemCode()}};
  pasteBtn.onclick=async()=>{
    try{
      const txt=await navigator.clipboard?.readText?.();
      const d=String(txt||'').replace(/\D/g,'').slice(0,6);
      if(d.length===6){codeInput.value=d.slice(0,3)+' '+d.slice(3);redeemCode()}
      else{codeMsg.textContent='ไม่พบรหัส 6 หลักในคลิปบอร์ด กรุณากดค้างในช่องแล้วเลือกวางครับ';codeInput.focus()}
    }catch{codeMsg.textContent='แตะค้างในช่องตัวเลขแล้วเลือก “วาง” ได้เลยครับ';codeInput.focus()}
  };
  redeemBtn.onclick=redeemCode;
}
function showAuth(view){
  note('');
  // 1) Warm Typewriter Welcome Gate ("มีบัญชีแล้ว หรือ ยังไม่มีบัญชี?")
  if(view==='welcome'){
    tabs.hidden=true;
    body.innerHTML=
      '<div class="auth30-gate">'+
        '<div class="auth30-mito-hero">'+
          '<div class="auth30-mito-av"><img src="../website/assets/welcome.webp" alt="น้อง Mito BioAre"></div>'+
          '<span class="auth30-kicker">BioAre Student Club · ยินดีต้อนรับ</span>'+
          '<h2 class="auth30-type-title" id="auth30TypeHead">ยินดีต้อนรับสู่ BioAre Academy</h2>'+
          '<p class="auth30-sub" id="auth30Sub">เลือกด้านล่างเพื่อเข้าสู่ระบบหรือสมัครสมาชิกใหม่ได้เลยครับ</p>'+
        '</div>'+
        '<div class="auth30-choices" id="auth30Choices">'+
          '<button type="button" class="auth30-choice-card is-primary" id="auth30GoNew">'+
            '<span class="auth30-ch-ic"><i class="fa-solid fa-seedling"></i></span>'+
            '<div><strong>ยังไม่มีบัญชี · สมัครสมาชิกใหม่</strong><small>เริ่มต้นใช้งานครั้งแรก ออกบัตรนักเรียนและเลือกคอร์สเรียนได้เลย</small></div>'+
            '<i class="fa-solid fa-arrow-right auth30-ch-arr"></i>'+
          '</button>'+
          '<button type="button" class="auth30-choice-card is-compact" id="auth30GoHave">'+
            '<span class="auth30-ch-ic alt sm"><i class="fa-solid fa-user-check"></i></span>'+
            '<div><strong>มีบัญชี BioAre อยู่แล้ว</strong><small>เข้าสู่ระบบ</small></div>'+
            '<i class="fa-solid fa-arrow-right auth30-ch-arr"></i>'+
          '</button>'+
        '</div>'+
      '</div>';
    byId('auth30GoNew').onclick=()=>showAuth('signup-choose');
    byId('auth30GoHave').onclick=()=>showAuth('login-choose');
    return;
  }

  // 2) Choose Login Method (LINE or Email)
  if(view==='login-choose'){
    tabs.hidden=true;
    const {target}=buildLineTargets30();
    body.innerHTML=
      '<div class="auth30-gate">'+
        '<button type="button" class="auth30-back-btn" id="auth30BackWelcome"><i class="fa-solid fa-arrow-left"></i> ย้อนกลับ</button>'+
        '<div class="auth30-mito-hero compact">'+
          '<div class="auth30-mito-av sm"><img src="../website/assets/welcome.webp" alt="น้อง Mito"></div>'+
          '<span class="auth30-kicker">เข้าสู่ระบบ BioAre</span>'+
          '<h2 class="auth30-type-title" id="auth30TypeHead">เลือกวิธีเข้าสู่ระบบ</h2>'+
        '</div>'+
        '<div class="auth30-choices" id="auth30Choices">'+
          '<a class="auth30-choice-card is-line" id="auth30LineBtn" href="'+target.href+'">'+
            '<span class="auth30-ch-ic line"><i class="fa-brands fa-line"></i></span>'+
            '<div><span class="auth30-rec-badge">★ แนะนำ · รวดเร็ว</span><strong>เข้าสู่ระบบด้วย LINE</strong><small>แตะครั้งเดียวเข้าห้องเรียนได้เลย พร้อมรับแจ้งเตือนคาบเรียน</small></div>'+
            '<i class="fa-solid fa-arrow-right auth30-ch-arr"></i>'+
          '</a>'+
          '<button type="button" class="auth30-choice-card" id="auth30EmailLogin">'+
            '<span class="auth30-ch-ic alt"><i class="fa-regular fa-envelope"></i></span>'+
            '<div><strong>เข้าสู่ระบบด้วยอีเมล</strong><small>ใช้อีเมลและรหัสผ่านที่เคยสมัครสมาชิกไว้</small></div>'+
            '<i class="fa-solid fa-arrow-right auth30-ch-arr"></i>'+
          '</button>'+
        '</div>'+
      '</div>';
    byId('auth30BackWelcome').onclick=()=>showAuth('welcome');
    byId('auth30EmailLogin').onclick=()=>showAuth('login');
    mountPwaPanel30(byId('auth30Choices'),byId('auth30LineBtn'));
    return;
  }

  // 3) Choose Signup Method (LINE recommended OR Email)
  if(view==='signup-choose'){
    tabs.hidden=true;
    const {target}=buildLineTargets30();
    body.innerHTML=
      '<div class="auth30-gate">'+
        '<button type="button" class="auth30-back-btn" id="auth30BackWelcome"><i class="fa-solid fa-arrow-left"></i> ย้อนกลับ</button>'+
        '<div class="auth30-mito-hero compact">'+
          '<div class="auth30-mito-av sm"><img src="../website/assets/welcome.webp" alt="น้อง Mito"></div>'+
          '<span class="auth30-kicker">สมัครสมาชิกใหม่ · เริ่มต้นง่ายๆ</span>'+
          '<h2 class="auth30-type-title" id="auth30TypeHead">เลือกวิธีสมัครสมาชิก</h2>'+
        '</div>'+
        '<div class="auth30-choices" id="auth30Choices">'+
          '<a class="auth30-choice-card is-line" id="auth30LineBtn" href="'+target.href+'">'+
            '<span class="auth30-ch-ic line"><i class="fa-brands fa-line"></i></span>'+
            '<div><span class="auth30-rec-badge">★ น้องไมโทแนะนำ · สะดวกที่สุด</span><strong>สมัครสมาชิกด้วย LINE</strong><small>ไม่ต้องจำรหัสผ่าน · เชื่อมแจ้งเตือนเวลาเรียนและรับชีทผ่าน LINE ทันที</small></div>'+
            '<i class="fa-solid fa-arrow-right auth30-ch-arr"></i>'+
          '</a>'+
          '<button type="button" class="auth30-choice-card" id="auth30EmailSignup">'+
            '<span class="auth30-ch-ic"><i class="fa-regular fa-envelope"></i></span>'+
            '<div><strong>สมัครสมาชิกด้วยอีเมล</strong><small>กรอกชื่อ–นามสกุลและอีเมลเพื่อสร้างบัญชีส่วนตัว</small></div>'+
            '<i class="fa-solid fa-arrow-right auth30-ch-arr"></i>'+
          '</button>'+
        '</div>'+
        '<a class="link" style="display:block;text-align:center;margin-top:14px" href="index.html?link=1&view=login">เคยเรียนแล้วแต่ยังไม่มีบัญชี? เชื่อมประวัติเดิม ↗</a>'+
      '</div>';
    byId('auth30BackWelcome').onclick=()=>showAuth('welcome');
    byId('auth30EmailSignup').onclick=()=>showAuth('signup');
    mountPwaPanel30(byId('auth30Choices'),byId('auth30LineBtn'));
    return;
  }

  const signup=view==='signup',reset=view==='reset',recover=view==='recover';
  tabs.hidden=true;
  tabs.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===view));
  const heading=signup?'สมัครสมาชิกด้วยอีเมล':reset?'ลืมรหัสผ่าน':recover?'ตั้งรหัสผ่านใหม่':'เข้าสู่ระบบด้วยอีเมล';
  const copy=signup?'กรอกชื่อและข้อมูลครั้งเดียว ระบบจะดึงไปใส่ให้อัตโนมัติตอนสมัครคอร์สเรียนครับ':reset?'กรอกอีเมลที่ใช้สมัคร เพื่อรับลิงก์ตั้งรหัสผ่านใหม่':recover?'ตั้งรหัสผ่านสำหรับการเข้าระบบครั้งต่อไป':'ใช้อีเมลและรหัสผ่านเดียวกับบัญชีนักเรียน BioAre';
  const submit=signup?'สร้างบัญชีของฉัน':reset?'ส่งลิงก์ตั้งรหัสผ่าน':recover?'บันทึกรหัสผ่าน':'เข้าสู่ระบบ';
  const backBtnHtml=(signup||view==='login'||reset)
    ?'<button type="button" class="auth30-back-btn" id="auth30BackMethod"><i class="fa-solid fa-arrow-left"></i> '+(reset?'กลับไปเข้าสู่ระบบ':'เปลี่ยนวิธี'+(signup?'สมัคร':'เข้าสู่ระบบ'))+'</button>'
    :'';
  const mitoBanner=(signup||view==='login')
    ?'<div class="mito-signup-type30"><img src="../website/assets/welcome.webp" alt="น้อง Mito"><div><span class="mito-signup-kicker30">'+(signup?'น้อง Mito · ยินดีต้อนรับสมาชิกใหม่':'น้อง Mito · ยินดีต้อนรับกลับมา')+'</span><strong id="signupMitoType30"></strong></div></div>'
    :'';
  body.innerHTML=backBtnHtml+'<h2>'+heading+'</h2><p>'+copy+'</p>'+mitoBanner+'<form id="auth">'+
    (signup?'<div class="signup-name-grid30"><label>ชื่อและนามสกุล<input name="fullname" placeholder="ชื่อ–นามสกุลจริง (ใช้บนบัตร)" autocomplete="name" maxlength="80" required></label><label>ชื่อเล่น (ให้พี่ๆ เรียก)<input name="nickname" placeholder="เช่น อาร์, พาย, บีม" autocomplete="nickname" maxlength="30"></label></div>':'')+
    (!recover?'<label>อีเมล<input name="email" type="email" autocomplete="email" placeholder="name@example.com" required></label>':'')+
    (!reset?'<label>รหัสผ่าน<input name="password" type="password" autocomplete="'+(signup||recover?'new-password':'current-password')+'" placeholder="'+(signup||recover?'อย่างน้อย 8 ตัว มีตัวอักษรและตัวเลข':'กรอกรหัสผ่าน')+'" required></label>':'')+
    (recover||signup?'<label>ยืนยันรหัสผ่าน<input name="confirm" type="password" autocomplete="new-password" placeholder="กรอกรหัสผ่านอีกครั้ง" required></label>':'')+
    (signup?'<label>ลิงก์ภาพโปรไฟล์ (ไม่บังคับ · รองรับ Google Drive หรือลิงก์รูป https://)<input name="avatar_url" type="url" maxlength="1200" placeholder="https://drive.google.com/file/d/.../view"></label><div class="avatarPreview30" id="signupAvatarPreview" hidden><img alt="ตัวอย่างภาพโปรไฟล์" referrerpolicy="no-referrer"><span>ตัวอย่างภาพโปรไฟล์</span></div>':'')+
    '<button class="primary" type="submit">'+submit+' →</button></form>'+
    (view==='login'?'<button id="forgot" class="link">ลืมรหัสผ่าน?</button>':'')+
    (signup?'<a class="link" href="index.html?link=1&view=login">เคยเรียนแล้วแต่ยังไม่มีบัญชี? เชื่อมประวัติเดิม ↗</a>':'');
  if(byId('auth30BackMethod')){
    byId('auth30BackMethod').onclick=()=>showAuth(reset?'login':signup?'signup-choose':'login-choose');
  }
  if(signup){
    typeSignupPrompt30(byId('signupMitoType30'),'สวัสดีครับ ยินดีต้อนรับสู่ BioAre นะครับ ✨ ขอทราบชื่อ–นามสกุลและชื่อเล่นของน้องหน่อยนะ');
    const fnEl=byId('auth')?.elements?.fullname,nnEl=byId('auth')?.elements?.nickname,holderEl=byId('holder');
    const syncPreview=()=>{
      const fn=fnEl?.value.trim()||'',nn=nnEl?.value.trim()||'';
      if(holderEl)holderEl.textContent=fn||(nn?'น้อง'+nn.replace(/^น้อง\s*/,''):'น้องไมโท');
    };
    fnEl?.addEventListener('input',syncPreview);
    nnEl?.addEventListener('input',syncPreview);
  }else if(view==='login'){
    typeSignupPrompt30(byId('signupMitoType30'),'กรอกอีเมลและรหัสผ่านบัญชี BioAre ของน้องได้เลยครับ ✨');
  }
  if(byId('forgot'))byId('forgot').onclick=()=>showAuth('reset');
  const avInp=byId('auth')?.elements?.avatar_url,avBox=byId('signupAvatarPreview');
  if(avInp&&avBox){
    const syncAv=()=>{const src=resolveAvatar30(avInp.value);avBox.hidden=!src;if(src)avBox.querySelector('img').src=src};
    avInp.addEventListener('input',syncAv);
  }
  byId('auth').onsubmit=async e=>{
    e.preventDefault();
    const data=new FormData(e.currentTarget);
    const email=String(data.get('email')||'').trim().toLowerCase();
    const password=String(data.get('password')||'');
    const name=String(data.get('fullname')||'').trim();
    const nickname=String(data.get('nickname')||'').trim().replace(/^น้อง\s*/,'');
    const avatarUrl=String(data.get('avatar_url')||'').trim();
    if(!db)return note('ไม่สามารถเชื่อมระบบบัญชีได้ โปรดลองอีกครั้ง');
    if(signup&&!name)return note('กรุณาใส่ชื่อที่ใช้บนบัตร');
    if(signup&&avatarUrl&&!/^https:\/\//i.test(avatarUrl))return note('ลิงก์ภาพโปรไฟล์ต้องขึ้นต้นด้วย https:// (หรือเว้นว่างไว้)');
    if(signup){
      try{localStorage.setItem('bioare_signup_prefill30',JSON.stringify({full_name:name,nickname,email,avatar_url:avatarUrl,ts:Date.now()}))}catch{}
    }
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
      const result=signup ? await db.auth.signUp({email,password,options:{emailRedirectTo:redirect(),data:{full_name:name,card_name:name,account_type:'bioare_member',...(nickname?{nickname}:{}),...(avatarUrl?{avatar_url:avatarUrl}:{})}}})
        : recover ? await db.auth.updateUser({password}) : await db.auth.signInWithPassword({email,password});
      if(result.error)throw result.error;
      if(signup&&!result.data.session){
        const isExisting=Array.isArray(result.data?.user?.identities)&&result.data.user.identities.length===0;
        const autoIn=await db.auth.signInWithPassword({email,password});
        if(autoIn.error){
          if(isExisting){
            note('อีเมลนี้มีบัญชี BioAre อยู่แล้วครับ กรุณาเข้าสู่ระบบด้วยรหัสผ่านเดิม หรือเข้าสู่ระบบด้วย LINE');
            return;
          }
          if(autoIn.error.code==='email_not_confirmed'||/email not confirmed/i.test(autoIn.error.message)){
            return note('สร้างบัญชีเรียบร้อยแล้ว — กรุณาปิด “Confirm email” ใน Supabase Auth (Authentication → Providers → Email) เพื่อให้สมัครแล้วเข้าใช้งานได้ทันที หรือใช้ปุ่มเข้าสู่ระบบด้วย LINE ครับ');
          }
          throw autoIn.error;
        }
      }
      await boot();
    }catch(err){
      if(!button.isConnected)return;
      if(err.code==='email_not_confirmed'||/email not confirmed/i.test(err.message)){
        return note('บัญชีนี้ยังติดสถานะรอยืนยันอีเมลจากระบบเดิม กรุณาเข้าสู่ระบบด้วย LINE หรือติดต่อทีมงาน BioAre เพื่อปลดล็อกให้ทันทีครับ');
      }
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
  window.BioCourseValidity30?.refresh?.();
  Campus.mount({data,db,linked,enrollments});window.Hub16?.mount({data,user,linked,enrollments});

}
let lastDashboard='',checking=false;
const fingerprint=(mine,requests,sync30)=>JSON.stringify([
  mine?.student?.id,
  mine?.enrollments,
  requests,
  sync30?.attendance?.length||0,
  sync30?.attendance?.[0]?.id||sync30?.attendance?.[0]?.created_at||'',
  sync30?.notifications?.length||0,
  sync30?.notifications?.[0]?.id||''
]);
async function readMember(){
  const [sync,mine,requests,sync30]=await Promise.all([
    db.rpc('bioare_sync_membership').then(x=>x,error=>({error})),
    db.rpc('bioare_member_courses').then(x=>x,error=>({error})),
    db.rpc('bioare_my_applications').then(x=>x,error=>({error})),
    db.rpc('bioare_student_sync30').then(x=>x,error=>({error}))
  ]);
  return {sync,mine,requests,sync30};
}
async function checkChanges(){
  if(checking||document.hidden||!lastDashboard||!user||document.querySelector('dialog[open]')||document.querySelector('#nameForm:focus-within'))return;
  checking=true;
  try{
    const {mine,requests,sync30}=await readMember();
    if(!mine.error&&!requests.error&&lastDashboard!==fingerprint(mine.data,requests.data,sync30?.data))await boot(true);
  }catch{}finally{checking=false}
}
document.addEventListener('visibilitychange',checkChanges);
window.addEventListener('pageshow',ev=>{if(ev.persisted)checkChanges()});
setInterval(checkChanges,30000);
async function boot(quiet=false){
  note('');
  try{
    if(!db)throw Error();
    let {data:sessionData,error}=await db.auth.getSession();
    if(error)throw error;
    if(!sessionData.session && params.get('signed_in')==='line'){
      // Brief retry in case mobile Safari/LINE browser is still flushing localStorage after OAuth redirect
      await new Promise(r=>setTimeout(r,260));
      const retry=await db.auth.getSession();
      if(!retry.error && retry.data?.session) sessionData=retry.data;
    }
    if(!sessionData.session){
      if(params.get('pwa_line')==='1'){
        showAuth('login-choose');
        const p=document.querySelector('.pwa-code-panel');
        if(p){p.hidden=false;p.querySelector('#pwaCodeInput')?.focus()}
        return;
      }
      if(params.get('connect_line')==='1'){
        showAuth('login');
        note('เข้าสู่ระบบด้วยอีเมลเดิมก่อน แล้วระบบจะพาไปเชื่อมบัญชี LINE ให้อัตโนมัติครับ');
        return;
      }
      if(params.get('signed_in')==='line'){
        showAuth('login-choose');
        note('ไม่พบเซสชัน LINE ในแท็บนี้ (มักเกิดจากเปิดผ่านโหมดไม่ระบุตัวตน, แอปหน้าจอโฮม หรือเข้าผ่าน www.bioare.online) กรุณาเปิด https://bioare.online ใน Safari/Chrome ปกติแล้วลองกดเข้าสู่ระบบด้วย LINE อีกครั้งครับ');
        return;
      }
      if(startLogin && params.get('link')==='1'){
        showAuth('login');
        return;
      }
      if(initialExamReturn && startLogin){
        showAuth('login-choose');
        return;
      }
      if(initialExamReturn && startSignup){
        showAuth('signup-choose');
        return;
      }
      showAuth('welcome');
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
    const examReturnDest=resolveSafeExamReturn30();
    if(examReturnDest){
      try{
        sessionStorage.removeItem(EXAM_RETURN_KEY);
        sessionStorage.removeItem('bioare_exam_pass_return');
      }catch{}
      location.replace(examReturnDest);
      return;
    }
    if(params.get('connect_line')==='1'){location.replace(new URL('../Notify/index.html',location.href).href);return}
    if(params.get('return')==='enroll'||params.has('group')){
      let synced={data:null};
      try{synced=await db.rpc('bioare_sync_membership')}catch{}
      const target=new URL('enroll.html',location.href);
      target.searchParams.set('source','bioare');
      if(synced?.data?.linked||params.get('returning')==='1')target.searchParams.set('returning','1');
      for(const k of ['course','vc','title','action','group'])if(params.has(k))target.searchParams.set(k,params.get(k));
      location.replace(target);return;
    }
    if(params.get('return')==='videos'){location.replace('videos.html');return}
    if(params.get('return')==='library'){location.replace('../library/index.html?section='+encodeURIComponent(params.get('section')||''));return}
    byId('logout').hidden=false;
    const raceTimeout=(p,ms,fallback)=>Promise.race([
      Promise.resolve(p).catch(error=>fallback??({error})),
      new Promise(res=>setTimeout(()=>res(fallback??({error:{message:'timeout'}})),ms))
    ]);
    const {sync:pending,mine,requests,sync30}=await readMember();
    const hasLinked=!!(sync30?.data?.student||mine?.data?.student);
    const profile=hasLinked
      ? await raceTimeout(db.rpc('student_v11_bootstrap'),10000,{data:null,error:null})
      : {data:null,error:null};
    if(profile.error&&!mine.data&&!sync30?.data&&!/not linked|timeout/i.test(profile.error.message||''))throw profile.error;
    const waiting=Array.isArray(requests.data)&&requests.data.length?requests.data:!!pending.data?.pending;
    const data=profile.data||{};
    const fresh=sync30?.data&&!sync30.error?sync30.data:null;
    const srcMine=fresh||mine.data;
    if(srcMine?.student){
      data.student={...data.student,...srcMine.student};
      const rows=srcMine.enrollments||[];
      const more=(data.enrollments||[]).filter(e=>!rows.some(r=>r.id===e.id)&&!['cancelled','rejected','inactive'].includes(e.status)&&!e.source_enrollment_id);
      data.enrollments=[...rows,...more];
      data.courses=[...(data.courses||[])];
      for(const c of (fresh?.courses||[]))if(c.id&&!data.courses.some(x=>x.id===c.id))data.courses.push(c);
      for(const e of rows)if(e.course_id&&!data.courses.some(c=>c.id===e.course_id))data.courses.push({id:e.course_id,title:e.course_label,cover_url:e.cover_url});
    }
    if(fresh){
      if(Array.isArray(fresh.attendance)&&fresh.attendance.length>=((data.attendance||[]).length)){
        data.attendance=fresh.attendance;
      }else if(Array.isArray(fresh.attendance)&&fresh.attendance.length){
        const seenA=new Set((data.attendance||[]).map(x=>x.id||x.session_id));
        data.attendance=[...fresh.attendance.filter(x=>!seenA.has(x.id||x.session_id)),...(data.attendance||[])];
      }
      if(Array.isArray(fresh.sessions)&&fresh.sessions.length){
        const mapS=new Map((data.sessions||[]).map(x=>[x.id,x]));
        for(const s of fresh.sessions)mapS.set(s.id,s);
        data.sessions=[...mapS.values()];
      }
      if(Array.isArray(fresh.notifications)&&fresh.notifications.length){
        const mapN=new Map((data.notifications||[]).map(x=>[x.id,x]));
        for(const n of fresh.notifications)mapN.set(n.id,n);
        data.notifications=[...mapN.values()].sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at));
      }
    }
    const [account]=await Promise.all([
      raceTimeout(Campus.prepare(db,data),10000,data),
      raceTimeout(window.Hub16?.prepare(db,data),10000,null)
    ]);
    Object.assign(account,{plan16:data.plan16,home16:data.home16,paymentCenter20:data.paymentCenter20,installments20:data.installments20,v26Tuition:data.v26Tuition,v26RegRequests:data.v26RegRequests,rawDue20:data.rawDue20,unavailable16:data.unavailable16});
    for(const e of account.enrollments||[]){const src=data.enrollments?.find(x=>x.id===e.id);if(src?.info16){e.info16=src.info16;if(src.hourly)Object.assign(e,{hourly:true,lifetime:src.lifetime,hours_used:src.hours_used,hours_unlimited:true});}}
    lastDashboard=fingerprint(mine.data,requests.data,fresh);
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
