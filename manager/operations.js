(()=>{
  const get=id=>document.getElementById(id),db=window.AreWarinAPI?.sb;
  const frame=get('feedbackFrame'),stats=get('notifyStats'),toggle=get('toggleDispatch'),status=get('notifyStatus');
  let enabled=false,ai=false;
  async function cloud(file){
    if(location.protocol==='file:')return {enabled:false};
    const {data}=await db.auth.getSession();
    if(!data.session)throw Error('กรุณาเข้าสู่ระบบ');
    const response=await fetch('/api/cloud',{method:file?'POST':'GET',headers:{Authorization:'Bearer '+data.session.access_token,...(file?{'Content-Type':'application/octet-stream'}:{})},body:file});
    if(response.status===404&&!file)return {enabled:false};
    if(!response.ok)throw Error('เชื่อม Cloudflare ไม่ได้ กรุณาตรวจการตั้งค่า');
    return response.json();
  }
  window.bioareUploadMedia=async file=>{
    const status=await cloud();
    if(!status.r2)return null;
    if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>3400000)throw Error('รูปสำหรับ R2 ต้องเป็น JPG, PNG หรือ WebP ขนาดไม่เกิน 3.4 MB');
    const {url}=await cloud(file);
    if(!url)throw Error('บันทึกรูปไม่ได้');
    return url;
  };
  async function aiState(p_enabled=null,p_limit=null){
    get('saveBudget').disabled=get('switchMito').disabled=true;
    try{
      const {data,error}=await db.rpc('bioare_mito_admin',{p_enabled,p_limit});
      if(error||!data)throw Error();
      ai=data.enabled;
      get('cloudState').textContent='น้อง Mito · Gemini ผ่าน Supabase Edge Functions';
      get('mitoUsage').textContent=(ai?'เปิดใช้งาน':'ปิดอยู่')+' · วันนี้ใช้ '+data.used+' / '+data.limit+' คำขอ';
      get('mitoBudget').value=data.limit;
      get('switchMito').textContent=ai?'พักน้อง Mito':'เปิดน้อง Mito';
      get('saveBudget').disabled=get('switchMito').disabled=false;
    }catch{get('mitoUsage').textContent='ตรวจสิทธิ์และการติดตั้ง 07_GEMINI.sql'}
  }
  get('geminiProbe').onclick=async()=>{
    const button=get('geminiProbe'),output=get('geminiResult');
    button.disabled=true;output.textContent='กำลังทดสอบคำตอบจาก Gemini…';
    try{
      const {data,error}=await db.functions.invoke('bioare-mito',{body:{action:'diagnostics'}});
      if(error||typeof data?.ok!=='boolean'){
        const http=error?.context?.status;
        output.textContent=http===401||http===403?'กรุณาเข้าสู่ระบบใหม่ด้วยบัญชี Manager':http===404?'ไม่พบ Edge Function bioare-mito':'ติดต่อ bioare-mito ไม่สำเร็จ ตรวจ Logs ของฟังก์ชันใน Supabase';
        return;
      }
      const reasons={
        missing_key:'ยังไม่มี GEMINI_API_KEY ใน Supabase Secrets',
        invalid_key:'Google ไม่รับคีย์นี้ ให้เปลี่ยน GEMINI_API_KEY ใน Supabase Secrets',
        model:'ตรวจชื่อโมเดลใน MITO_MODEL หรือ SERINE_AI_MODEL',
        quota:'ถึงโควตาของ Google ตรวจการใช้งานใน AI Studio ก่อนทดสอบอีกครั้ง',
        access:'ตรวจสิทธิ์ของคีย์และโมเดลที่ Google AI Studio',
        request:'Google ไม่รับรูปแบบคำขอ ตรวจเวอร์ชันฟังก์ชันและโมเดล',
        location:'Google ไม่รองรับพื้นที่ของคำขอนี้ ตรวจพื้นที่ที่รองรับ',
        billing:'ตรวจการเรียกเก็บเงินของโปรเจกต์ Google AI Studio',
        limit:'ระบบพักอยู่หรือถึงเพดานคำขอ ตรวจสวิตช์และโควตา BioAre',
        database:'ตรวจการติดตั้ง 07_GEMINI.sql',
        provider:'Google ตอบข้อผิดพลาด ลองอีกครั้งหลังจากรอสักครู่',
        busy:'Gemini ไม่พร้อมให้บริการชั่วคราว รอประมาณหนึ่งนาทีแล้วลองอีกครั้ง',
        network:'Supabase เชื่อมต่อ Google ไม่สำเร็จ ตรวจ Edge Function Logs',
        timeout:'Gemini ใช้เวลาตอบเกิน 24 วินาที',
        empty:'Google ไม่ส่งเนื้อหาคำตอบกลับมา',
        format:'รูปแบบคำตอบไม่ตรงที่กำหนด ตรวจรุ่นของ bioare-mito',
        blocked:'Gemini ระงับคำตอบทดสอบ',
        truncated:'Gemini ตอบไม่จบภายในจำนวนโทเคนที่ตั้งไว้'
      };
      const model=/^gemini-[a-z0-9.-]{2,64}$/i.test(data.model||'')?' · '+data.model:'';
      const http=Number.isInteger(data.upstream)?' · Google HTTP '+data.upstream:'';
      output.textContent=(data.ok?'Gemini ตอบสำเร็จ':Object.hasOwn(reasons,data.reason)?reasons[data.reason]:'ตรวจรหัสข้อผิดพลาดที่ Supabase → bioare-mito → Logs')+http+model;
      await aiState();
    }catch{output.textContent='ตรวจสิทธิ์ Manager และการติดตั้งฟังก์ชัน bioare-mito'}
    finally{button.disabled=false}
  };
  get('saveBudget').onclick=()=>{if(get('mitoBudget').reportValidity())aiState(null,Number(get('mitoBudget').value))};
  get('switchMito').onclick=()=>aiState(!ai);

  get('lineProbe').onclick=async()=>{
    const probe=get('lineProbe'),out=get('lineProbeResult');probe.disabled=true;out.textContent='กำลังตรวจสอบ…';
    try{
      const {data,error}=await db.functions.invoke('bioare-notify',{body:{action:'diagnostics'}});
      if(error||typeof data?.bot!=='boolean')throw Error();
      out.textContent=[data.liff?'รหัส LIFF ตรงกับ Channel ID':'ตรวจ LIFF ID กับ Channel ID',data.bot?'เชื่อมบัญชี OA สำเร็จ':'ตรวจโทเคน Messaging API',data.cronKey?'ตั้งคีย์ Cron แล้ว':'ยังไม่พบ BIOARE_CRON_SECRET ใน Edge Functions → Secrets'].join(' · ')+' · การส่งอัตโนมัติต้องมีคีย์ตรงกับ Vault และมีงานใน Supabase Cron';
    }catch{out.textContent='ตรวจสอบไม่ได้ กรุณาตรวจสิทธิ์ Manager และ Edge Function bioare-notify'}
    finally{probe.disabled=false}
  };
  async function refresh(value=null){
    toggle.disabled=true;
    status.textContent='กำลังตรวจสอบ…';
    try{
      const {data,error}=await db.rpc('bioare_notify_admin',{p_enabled:value});
      if(error||!data)throw Error();
      enabled=data.enabled;
      stats.replaceChildren();
      for(const [key,label] of [['linked','บัญชีที่ผูก LINE'],['sent','ส่งสำเร็จใน 24 ชม.'],['retry','รอส่งซ้ำ'],['failed','ส่งไม่สำเร็จ']]){
        const item=document.createElement('div'),num=document.createElement('strong');
        num.textContent=data[key]??0;item.append(num,label);stats.append(item);
      }
      status.textContent=enabled?'เปิดใช้งานคิวส่ง LINE · การส่งจริงต้องตั้งค่าเซิร์ฟเวอร์และงานตามเวลาแล้ว':'พักคิวส่ง LINE อยู่';
      toggle.textContent=enabled?'พักการส่งอัตโนมัติ':'เปิดคิวส่งอัตโนมัติ';
      toggle.disabled=false;
    }catch{stats.replaceChildren();status.textContent='ยังโหลดข้อมูลไม่ได้ ตรวจสิทธิ์ Manager และการติดตั้ง 04_LINE.sql'}
  }
  toggle.onclick=()=>{
    if(confirm(enabled?'พักการส่ง LINE อัตโนมัติหรือไม่?':'เปิดคิวส่งแจ้งเตือน LINE อัตโนมัติสำหรับผู้ที่ผูกบัญชีแล้วหรือไม่?'))refresh(!enabled);
  };
  get('reloadNotify').onclick=()=>refresh();
  document.querySelector('.nav[data-section="notify"]').addEventListener('click',()=>{refresh();aiState()});
  const panel=get('section-feedback'),app=get('app');
  const showFeedback=()=>{
    if(!app.classList.contains('hidden')&&panel.classList.contains('active')&&!frame.hasAttribute('src')){
      frame.src=frame.dataset.src;
    }
  };
  const watch=new MutationObserver(showFeedback);
  watch.observe(panel,{attributes:true,attributeFilter:['class']});
  watch.observe(app,{attributes:true,attributeFilter:['class']});
  showFeedback();
  db?.auth.onAuthStateChange(event=>{
    if(event==='SIGNED_OUT'){frame.removeAttribute('src');stats.replaceChildren();toggle.disabled=true}
  });
})();

;(()=>{
 const root=document.getElementById('section-library'),app=document.getElementById('app'),frame=document.getElementById('libraryStudioFrame'),status=document.getElementById('studioPermissions'),db=window.AreWarinAPI?.sb;
 if(!root||!db)return;
 let seq=0;
 function clear(){seq++;frame.hidden=true;frame.removeAttribute('src');status.textContent='กำลังตรวจสิทธิ์ผู้จัดการ'}
 async function sync(){
   if(app.classList.contains('hidden')){clear();return}
   if(!root.classList.contains('active')||frame.hasAttribute('src'))return;
   const token=++seq;
   try{
    const {data,error}=await db.rpc('is_manager');
    if(token!==seq)return;
    if(error||data!==true)throw Error();
    status.textContent='เพิ่มและแก้ไขหนังสือ ชีท ข้อสอบ และกำหนดสิทธิ์การอ่าน';
    frame.src='../library/index.html?studio=manager&v=14';frame.hidden=false;
   }catch{status.textContent='เข้าได้เฉพาะบัญชีผู้จัดการ กรุณาตรวจสิทธิ์ในระบบ'}
 }
 const watch=new MutationObserver(sync);
 for(const n of [root,app])watch.observe(n,{attributes:true,attributeFilter:['class']});
 db.auth.onAuthStateChange(e=>{if(e==='SIGNED_OUT')clear()});sync();
})();
