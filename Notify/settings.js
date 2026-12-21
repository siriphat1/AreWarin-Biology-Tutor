'use strict';
(async()=>{
  const endpoint='https://bioare.online/Notify/index.html';
  const params=new URLSearchParams(location.search);
  const redirect=new URL(endpoint);
  for(const k of ['login','course','title','return','section']){
    if(params.has(k))redirect.searchParams.set(k,params.get(k));
  }
  if(location.origin+location.pathname!==endpoint){
    // Restart on HTTPS before starting OAuth. Never forward a code or token across origins.
    if(params.has('code')||params.has('liff.state')||params.has('error')){
      document.getElementById('msg').textContent='ที่อยู่รับกลับจาก LINE ไม่ตรงกับเว็บ BioAre กรุณาเริ่มใหม่ที่ bioare.online';
      const link=document.createElement('a');link.href=endpoint+'?login=1';link.className='primary';link.textContent='เข้าสู่ระบบใหม่';document.getElementById('msg').after(link);
      return;
    }
    location.replace(redirect.href);return;
  }
  const cfg=window.AREWARIN_CONFIG;
  // Leave the LINE redirect query for LIFF. Reuse the existing Supabase session.
  const db=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY,{auth:{detectSessionInUrl:false}}),btn=document.getElementById('action'),msg=document.getElementById('msg');
  const request=async(action,idToken,extra={})=>{
    if((action==='link'||action==='login')&&!idToken)throw Error('openid');
    const {data,error}=await db.functions.invoke('bioare-notify',{body:{...extra,action,idToken}});
    if(error||data?.error){
      let reason=data?.error;
      try{reason=(await error.context.json()).error}catch{}
      throw Error(reason||'connection');
    }
    return data;
  };
  const control=(text,fn)=>{
    btn.hidden=false;btn.textContent=text;
    btn.onclick=async()=>{
      btn.disabled=true;
      try{await fn()}catch(e){msg.textContent=({openid:'อ่านบัญชี LINE ไม่ได้ ตรวจสิทธิ์ openid ใน LIFF',link_conflict:'บัญชี LINE นี้เชื่อมกับสมาชิกอื่นแล้ว',staff:'บัญชีทีมงานกรุณาเข้าสู่ระบบด้วยอีเมล',login:'กรุณาเข้าสู่ระบบสมาชิกใหม่',setup:'ตรวจ LINE_LIFF_ID และ LINE_LOGIN_CHANNEL_ID ใน Supabase',not_available:'ตรวจสอบบัญชี LINE ไม่ผ่าน กรุณาเข้าสู่ระบบอีกครั้ง'})[e.message]||'ดำเนินการไม่ได้ ตรวจสอบบัญชี LINE และลองอีกครั้ง'}
      finally{btn.disabled=false}
    };
  };
  // LIFF browsers may supply the first destination inside liff.state.
  const inner=params.get('liff.state');
  if(inner?.includes('?')){
    const values=new URLSearchParams(inner.slice(inner.indexOf('?')+1));
    for(const k of ['login','course','title','return','section'])if(values.has(k)&&!params.has(k))params.set(k,values.get(k));
  }
  const callback=params.has('code')||params.has('liff.state')||params.has('error');
  const cached=key=>{try{return sessionStorage.getItem(key)}catch{return null}};
  const save=(key,val)=>{try{if(val)sessionStorage.setItem(key,val);else sessionStorage.removeItem(key)}catch{}};
  const saved=cached('bioare-login-target');
  const login=params.get('login')==='1'||(!params.has('link')&&callback&&!!saved&&!!cached('bioare-line-return'));
  const dest=new URL('../register/index.html',location.href);
  const prev=saved?new URL(saved,location.href).searchParams:new URLSearchParams();
  if(login)for(const k of ['course','title','return','section']){
    const value=params.get(k)??(callback?prev.get(k):null);
    if(value)dest.searchParams.set(k,value);
  }
  if(!callback)save('bioare-login-target',login?dest.pathname+dest.search:null);
  const finish=(email=false)=>{
    save('bioare-login-target',null);save('bioare-line-return',null);
    dest.searchParams.set('view','login');
    if(!email)dest.searchParams.set('signed_in','line');
    location.replace(dest.href);
  };
  async function registerLine(){
    document.querySelector('#account h2').textContent='สมัครสมาชิกด้วย LINE';
    document.querySelector('#account p').textContent='ใช้ LINE เข้าเรียนครั้งต่อไปได้เลย ไม่ต้องตั้งรหัสผ่าน';
    document.querySelector('#account p+p').textContent='ถ้ามีคอร์สหรือบัญชีเดิมอยู่แล้ว ให้เข้าสู่ระบบด้วยอีเมลเดิมแล้วเชื่อม LINE เพื่อเก็บประวัติการเรียนไว้';
    btn.hidden=true;
    msg.textContent='';
    const form=document.createElement('form');form.className='join-line';
    form.innerHTML='<label>ชื่อและนามสกุล<input type="text" name="fullName" required maxlength="80" autocomplete="name" placeholder="ชื่อที่จะแสดงบนบัตรสมาชิก"></label><label class="join-option"><input type="checkbox" name="consent" required><span>ยินยอมให้ BioAre เก็บชื่อและรหัสผู้ใช้ LINE สำหรับสร้างบัญชีและเข้าสู่ระบบ</span></label><label class="join-option"><input type="checkbox" name="notifications"><span>รับข่าวสารห้องเรียนผ่าน LINE (เลือกได้)</span></label><p role="alert"></p><button class="primary" type="submit">สมัครและเข้าหน้าสมาชิก →</button><button type="button" class="link">มีบัญชีเดิม · เชื่อมด้วยอีเมล</button>';
    const existing=form.querySelector('[type=button]');
    existing.onclick=()=>{dest.searchParams.set('connect_line','1');finish(true)};
    const submit=form.querySelector('[type=submit]'),error=form.querySelector('[role=alert]');
    msg.append(form);
    form.onsubmit=async e=>{
      e.preventDefault();if(submit.disabled)return;
      const name=form.elements.fullName.value.trim();
      if(!name||/[<>]/.test(name)){error.textContent='กรุณาตรวจสอบชื่อและนามสกุล';return}
      error.textContent='';submit.disabled=true;existing.disabled=true;submit.textContent='กำลังสร้างบัญชี…';
      try{
        const result=await request('signup',window.liff.getIDToken(),{name,consent:form.elements.consent.checked,notifications:form.elements.notifications.checked});
        await accept(result);
      }catch(e){
        error.textContent=e.message==='session'?'บันทึกบัญชีแล้ว กรุณาเข้าสู่ระบบด้วย LINE อีกครั้งในเบราว์เซอร์เดิม':'สมัครสมาชิกไม่สำเร็จ กรุณาลองใหม่ หากยังไม่ได้ให้ติดต่อทีมงาน';
        submit.disabled=false;existing.disabled=false;submit.textContent='ลองอีกครั้ง';
      }
    };
  }
  async function signIn(){
    msg.textContent='กำลังตรวจบัญชีสมาชิก BioAre…';
    btn.hidden=true;
    const data=await request('login',window.liff.getIDToken());
    if(data.needsLink&&data.canSignup)return registerLine();
    if(data.needsLink){
      msg.textContent='บัญชี LINE นี้ยังไม่ได้ผูกกับ BioAre ให้เข้าสู่ระบบด้วยอีเมล แล้วเลือกตั้งค่า LINE ในหน้าสมาชิก';
      control('เข้าสู่ระบบด้วยอีเมลเพื่อผูกบัญชี',()=>finish(true));return;
    }
    return accept(data);
  }
  async function accept(data){
    if(!data?.token_hash)throw Error('account');
    const result=await db.auth.verifyOtp({type:'email',token_hash:data.token_hash});
    if(result.error||!result.data?.session)throw Error('session');
    const current=await db.auth.getSession();
    if(!current.data?.session?.user?.id||current.data.session.user.id!==result.data.session.user.id)throw Error('session');
    msg.textContent='เข้าสู่ระบบแล้ว กำลังเปิดหน้าสมาชิก…';
    finish();
  }
  async function connect(liffId){
    await new Promise((resolve,reject)=>{
      if(window.liff)return resolve();
      const script=document.createElement('script');script.src='https://static.line-scdn.net/liff/edge/2/sdk.js';
      script.onload=resolve;script.onerror=reject;document.head.append(script);
    });
    await window.liff.init({liffId});
    if(!window.liff.isLoggedIn()){
      if(params.has('code')||params.has('error'))throw Error('callback');
      save('bioare-line-return','1');
      const uri=new URL(endpoint);
      if(login){
        uri.searchParams.set('login','1');
        for(const [k,v] of dest.searchParams)uri.searchParams.set(k,v);
      }else uri.searchParams.set('link','1');
      return window.liff.login({redirectUri:uri.href});
    }
    if(!window.liff.getIDToken())throw Error('openid');
    if(login)return signIn();
    const person=await window.liff.getProfile();
    msg.textContent='บัญชี LINE ที่เลือก · '+person.displayName;
    control('ยืนยันรับแจ้งเตือนผ่าน LINE',async()=>{
      const data=await request('link',window.liff.getIDToken());
      save('bioare-line-return',null);
      render(data);
    });
  }
  function render(data){
    if(data.linked&&data.lineOnly){
      const enabled=data.notifications!==false;
      msg.textContent='ใช้ LINE เข้าสู่ระบบอยู่ · '+(enabled?'เปิดรับการแจ้งเตือนแล้ว':'พักการแจ้งเตือนอยู่');
      document.querySelector('#account p+p').textContent='บัญชีนี้ใช้ LINE เข้าสู่ระบบ คุณเปิดหรือพักการแจ้งเตือนได้โดยไม่เสียสิทธิ์เข้าเรียน';
      control(enabled?'พักการแจ้งเตือน':'เปิดรับการแจ้งเตือน',async()=>render(await request('preferences',undefined,{notifications:!enabled})));
      return;
    }
    if(data.linked){
      msg.textContent=data.pushConfigured===false?'ผูกบัญชีเพื่อเข้าเรียนแล้ว รอเปิดระบบส่งข้อความ':data.delivered===false?'เชื่อมแล้ว แต่ยังส่งการ์ดไม่ได้ กรุณาตรวจว่าได้เพิ่มเพื่อนแล้ว':'เชื่อม LINE แล้ว';
      control('ยกเลิกการเชื่อมต่อ',async()=>{
        if(!confirm('หยุดแจ้งเตือนและลบรหัส LINE ที่เชื่อมไว้หรือไม่?'))return;
        await request('unlink');location.reload();
      });
    }else if(data.liffId){
      msg.textContent='ยังไม่ได้เชื่อม LINE';
      control('เลือกบัญชี LINE',()=>connect(data.liffId));
      if(callback&&(params.get('link')==='1'||cached('bioare-line-return'))){
        save('bioare-line-return',null);btn.click();
      }
    }else throw Error();
  }
  try{
    if(login){
      document.querySelector('#account h2').textContent='เข้าสู่ระบบด้วย LINE';
      document.querySelector('#account p').textContent='ใช้ LINE เข้าสู่ระบบหรือสมัครสมาชิก BioAre';
      document.querySelector('#account p+p').textContent='หากเป็นสมาชิกอยู่แล้ว ระบบจะเปิดหน้าสมาชิกให้ทันที';
      document.querySelector('#account a:last-child').textContent='ใช้อีเมลแทน →';
      const emailLink=document.querySelector('#account a:last-child');
      emailLink.href='../register/index.html?view=login';
      emailLink.onclick=e=>{e.preventDefault();finish(true)};
      msg.textContent='กำลังเข้าสู่ระบบด้วย LINE…';
      if(params.has('error'))throw Error('callback');
      if((await db.auth.getSession()).data.session)return finish();
      const {liffId}=await request('config');
      if(!liffId)throw Error();
      await connect(liffId);return;
    }
    if(!(await db.auth.getSession()).data.session){
      msg.textContent='เข้าเรียนด้วย LINE ได้เลย หากมีบัญชีอีเมลอยู่แล้ว ให้เข้าด้วยอีเมลเดิมแล้วเชื่อม LINE';
      control('เข้าสู่ระบบหรือสมัครด้วย LINE',()=>location.assign(endpoint+'?login=1'));return;
    }
    render(await request('status'));
  }catch(e){
    const reasons={staff:'บัญชีทีมงานต้องเข้าสู่ระบบด้วยอีเมล',account:'ตรวจสอบอีเมลสมาชิกไม่ได้ กรุณาติดต่อทีมงาน',openid:'อ่านบัญชี LINE ไม่ได้ กรุณาตรวจสิทธิ์ openid',callback:'LINE ยังไม่ยืนยันการเข้าสู่ระบบ ลองใหม่ในเบราว์เซอร์เดิม',session:'บันทึกการเข้าสู่ระบบไม่ได้ กรุณาอนุญาตการจัดเก็บข้อมูลเว็บไซต์',not_available:'ตรวจสอบการยืนยันจาก LINE ไม่ผ่าน ลองเข้าสู่ระบบใหม่'};
    msg.textContent=reasons[e.message]||(login?'LINE ยังไม่พร้อม กรุณาเข้าสู่ระบบด้วยอีเมล':'ยังเชื่อม LINE ไม่ได้ตอนนี้ คุณยังอ่านประกาศได้ในกล่องข้อความสมาชิก');
    if(login)control('เข้าสู่ระบบด้วยอีเมล',()=>finish(true));
    else control('ลองอีกครั้ง',()=>location.replace(endpoint));
  }
})();
