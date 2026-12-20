(()=>{
 const standalone=matchMedia('(display-mode: standalone)');
 let promptEvent,installed=!!navigator.standalone||standalone.matches;
 function sync(){document.documentElement.classList.toggle('class-installed',installed||standalone.matches)}
 sync();standalone.addEventListener?.('change',sync);
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptEvent=e});
 window.addEventListener('appinstalled',()=>{installed=true;promptEvent=null;sync()});
 if('serviceWorker' in navigator&&isSecureContext&&/^https?:$/.test(location.protocol)){
   navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{});
 }
 document.addEventListener('click',async e=>{
   const btn=e.target.closest('[data-install]');
   if(!btn)return;
   if(promptEvent){
     const ev=promptEvent;promptEvent=null;
     try{await ev.prompt();await ev.userChoice;return}catch{}
   }
   const d=document.createElement('dialog');
   d.className='install-help';d.setAttribute('aria-label','ติดตั้ง BioAre Classphere');
   d.innerHTML='<img alt="" src="../student/mito-192.png"><h2>BioAre Classphere</h2><p></p><button>เข้าใจแล้ว</button>';
   const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
   d.querySelector('p').textContent=location.protocol==='file:'||!isSecureContext?'การติดตั้งต้องเปิดเว็บผ่าน HTTPS บนอุปกรณ์ที่ต้องการติดตั้ง':ios?'เปิดหน้านี้ใน Safari แล้วแตะปุ่มแชร์ เลือก “เพิ่มไปยังหน้าจอโฮม” แล้วแตะ “เพิ่ม”':'เปิดหน้านี้ใน Chrome หรือ Edge แล้วมองหา “ติดตั้งแอป” หรือ “เพิ่มลงในหน้าจอหลัก” ในเมนูเบราว์เซอร์ หากไม่มีตัวเลือก ให้ตรวจว่าเคยติดตั้งแล้วหรือไม่ หรือเปิดผ่าน Safari บน iPhone';
   d.querySelector('button').onclick=()=>d.close();d.onclose=()=>d.remove();document.body.append(d);d.showModal();
 });
})();