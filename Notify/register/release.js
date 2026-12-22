(()=>{
  const current=document.querySelector('meta[name=bioare-release]').content;
  const footer=document.querySelector('#managerRelease')||document.querySelector('footer'),demo=!!document.getElementById('try')||!!window.BioDemo;
  const label=document.createElement('small'),check=document.createElement('button'),status=document.createElement('span');
  label.textContent='© '+new Date().getFullYear()+' BioAre · แพตช์ความปลอดภัย '+current;
  status.setAttribute('role','status');
  check.type='button';check.textContent='ตรวจสอบอัปเดต';
  footer.classList.add('release');footer.append(label,check,status);
  let available='';
  async function inspect(manual){
    if(check.disabled||available)return;
    if(demo){status.textContent='ไฟล์ทดลองแบบออฟไลน์ อัปเดตได้จากแอป BioAre บนเว็บไซต์';return}
    check.disabled=true;
    if(manual)status.textContent='กำลังตรวจสอบ…';
    try{
      const response=await fetch('index.html',{cache:'no-store',signal:AbortSignal.timeout(10000)});
      if(!response.ok)throw Error();
      const markup=await response.text();
      const next=markup.match(/<meta name="bioare-release" content="(\d+\.\d+\.\d+)">/)?.[1];
      if(!next)throw Error();
      const diff=next.split('.').map((v,i)=>+v-Number(current.split('.')[i])).find(v=>v!==0);
      if(diff>0){
        available=next;check.textContent='อัปเดตเป็น '+next;
        status.textContent='บันทึกงานก่อนอัปเดต หน้านี้จะโหลดใหม่';
        const banner=document.createElement('button');
        banner.className='update-ready';banner.textContent='อัปเดต BioAre เป็น '+next+' ↻';
        banner.onclick=()=>check.click();
        if(footer.id!=='managerRelease')document.querySelector('header').after(banner);
      }else if(manual)status.textContent='ใช้รุ่นล่าสุดแล้ว';
    }catch{if(manual)status.textContent='ตรวจสอบไม่ได้ กรุณาลองใหม่เมื่อออนไลน์'}
    finally{check.disabled=false}
  }
  check.onclick=async()=>{
    if(!available)return inspect(true);
    if(!confirm('อัปเดต BioAre เป็น '+available+' และโหลดหน้าใหม่? ข้อมูลในฟอร์มที่ยังไม่ได้บันทึกจะหายไป'))return;
    check.disabled=true;
    try{const sw=await navigator.serviceWorker?.getRegistration();await sw?.update()}catch{}
    const url=new URL('index.html',location.href);
    url.searchParams.set('v',available);
    location.replace(url);
  };
  if(!demo&&/^https?:$/.test(location.protocol)){
    let checked=Date.now();
    inspect(false);
    const refresh=()=>{if(!document.hidden&&Date.now()-checked>=300000){checked=Date.now();inspect(false)}};
    document.addEventListener('visibilitychange',refresh);
    setInterval(refresh,300000);
  }
})();
