'use strict';
(async()=>{
  const cfg=window.AREWARIN_CONFIG;
  // Leave the LINE redirect query for LIFF. Reuse the existing Supabase session.
  const db=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY,{auth:{detectSessionInUrl:false}}),btn=document.getElementById('action'),msg=document.getElementById('msg');
  const request=async(action,idToken)=>{
    if((action==='link'||action==='login')&&!idToken)throw Error('openid');
    const {data,error}=await db.functions.invoke('bioare-notify',{body:{action,idToken}});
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
  const params=new URLSearchParams(location.search);
  if(params.get('login')==='1'){
    const dest=new URL('../register/index.html',location.href);
    dest.searchParams.set('view','login');
    for(const key of ['course','title','return'])if(params.has(key))dest.searchParams.set(key,params.get(key));
    sessionStorage.setItem('bioare-login-target',dest.pathname+dest.search);
  }
  if(!params.has('login')&&!params.has('code')&&!params.has('liff.state'))sessionStorage.removeItem('bioare-login-target');
  const loginTarget=sessionStorage.getItem('bioare-login-target');
  const login=!!loginTarget&&(params.get('login')==='1'||params.has('code')||params.has('liff.state'));
  const finish=()=>{
    sessionStorage.removeItem('bioare-login-target');sessionStorage.removeItem('bioare-line-return');
    const target=new URL(loginTarget,location.href);
    location.replace(target.origin===location.origin?target.href:'../register/index.html');
  };
  async function connect(liffId){
    await new Promise((resolve,reject)=>{
      if(window.liff)return resolve();
      const script=document.createElement('script');script.src='https://static.line-scdn.net/liff/edge/2/sdk.js';
      script.onload=resolve;script.onerror=reject;document.head.append(script);
    });
    await window.liff.init({liffId});
    if(!window.liff.isLoggedIn()){
      sessionStorage.setItem('bioare-line-return','1');
      return window.liff.login({redirectUri:location.origin+location.pathname});
    }
    const person=await window.liff.getProfile();
    if(!window.liff.getIDToken())throw Error('openid');
    msg.textContent='บัญชี LINE ที่เลือก · '+person.displayName;
    if(login){
      control('เข้าสู่ระบบด้วยบัญชีนี้',async()=>{
        const data=await request('login',window.liff.getIDToken());
        if(data.needsLink){
          msg.textContent='LINE นี้ยังไม่ได้ผูกกับ BioAre ให้เข้าสู่ระบบด้วยอีเมลก่อน แล้วเลือกตั้งค่า LINE ในหน้าสมาชิก';
          control('กลับไปใช้อีเมล',finish);return;
        }
        const result=await db.auth.verifyOtp({type:'email',token_hash:data.token_hash});
        if(result.error||!result.data?.session)throw Error();
        finish();
      });
      return;
    }
    control('ยืนยันรับแจ้งเตือนผ่าน LINE',async()=>{
      const data=await request('link',window.liff.getIDToken());
      sessionStorage.removeItem('bioare-line-return');
      render(data);
    });
  }
  function render(data){
    if(data.linked){
      msg.textContent=data.pushConfigured===false?'ผูกบัญชีเพื่อเข้าเรียนแล้ว รอเปิดระบบส่งข้อความ':data.delivered===false?'เชื่อมแล้ว แต่ยังส่งการ์ดไม่ได้ กรุณาตรวจว่าได้เพิ่มเพื่อนแล้ว':'เชื่อม LINE แล้ว';
      control('ยกเลิกการเชื่อมต่อ',async()=>{
        if(!confirm('หยุดแจ้งเตือนและลบรหัส LINE ที่เชื่อมไว้หรือไม่?'))return;
        await request('unlink');location.reload();
      });
    }else if(data.liffId){
      msg.textContent='ยังไม่ได้เชื่อม LINE';
      control('เลือกบัญชี LINE',()=>connect(data.liffId));
      if(sessionStorage.getItem('bioare-line-return')&&location.search.includes('code=')){
        sessionStorage.removeItem('bioare-line-return');btn.click();
      }
    }else throw Error();
  }
  try{
    if(login){
      document.querySelector('#account h2').textContent='เข้าสู่ระบบด้วย LINE';
      document.querySelector('#account p').textContent='ใช้ LINE ที่ผูกกับบัญชีสมาชิก BioAre ไว้แล้ว';
      document.querySelector('#account p+p').textContent='ครั้งแรกให้สมัครด้วยอีเมล แล้วผูก LINE จากหน้าสมาชิก';
      document.querySelector('#account a:last-child').textContent='ใช้อีเมลแทน →';
      document.querySelector('#account a:last-child').href='../register/index.html?view=login';
      if((await db.auth.getSession()).data.session)return finish();
      const {liffId}=await request('config');
      if(!liffId)throw Error();
      await connect(liffId);return;
    }
    if(!(await db.auth.getSession()).data.session){
      msg.textContent='เข้าสู่ระบบสมาชิกก่อนเชื่อม LINE';
      control('เข้าสู่ระบบ',()=>location.assign('../register/index.html?view=login'));return;
    }
    render(await request('status'));
  }catch(e){
    msg.textContent=e.message==='openid'?'ไม่มีสิทธิ์ openid โปรดติดต่อทีมงาน':login?'LINE ยังไม่พร้อม กรุณาเข้าสู่ระบบด้วยอีเมล':'ยังเชื่อม LINE ไม่ได้ตอนนี้ คุณยังอ่านประกาศได้ในกล่องข้อความสมาชิก';
    if(login)control('เข้าสู่ระบบด้วยอีเมล',finish);else control('ลองอีกครั้ง',()=>location.reload());
  }
})();
