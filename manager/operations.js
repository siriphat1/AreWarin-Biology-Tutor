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
      const storage=await cloud().catch(()=>({failed:true}));
      if(storage.enabled)data.used=storage.used;
      get('cloudState').textContent=storage.failed?'เชื่อม Cloudflare ไม่สำเร็จ':(storage.enabled?'ตัวนับ AI บน Cloudflare D1':'ตัวนับ AI บน Supabase')+' · ภาพใหม่ที่ '+(storage.r2?'Cloudflare R2':'Supabase Storage');
      get('mitoUsage').textContent=(ai?'เปิดใช้งาน':'ปิดอยู่')+' · วันนี้ใช้ '+data.used+' / '+data.limit+' คำขอ · ต้องตั้งค่า Gemini บน Vercel';
      get('mitoBudget').value=data.limit;
      get('switchMito').textContent=ai?'พักน้อง Mito':'เปิดน้อง Mito';
      get('saveBudget').disabled=get('switchMito').disabled=false;
    }catch{get('mitoUsage').textContent='ตรวจสิทธิ์และการติดตั้ง BIOARE_MITO.sql'}
  }
  get('saveBudget').onclick=()=>{if(get('mitoBudget').reportValidity())aiState(null,Number(get('mitoBudget').value))};
  get('switchMito').onclick=()=>aiState(!ai);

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
    }catch{stats.replaceChildren();status.textContent='ยังโหลดข้อมูลไม่ได้ ตรวจสิทธิ์ Manager และการติดตั้ง BIOARE_NOTIFY.sql'}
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
