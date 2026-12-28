// Extends the existing authenticated checkout. No independent identity or cart.
window.BioCourse27=(()=>{
 const $=id=>document.getElementById(id),db=()=>window.AreWarinAPI.sb;
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const clock=d=>[Math.floor(d/3600)||null,Math.floor(d/60)%60,d%60].filter(n=>n!==null).map((n,i)=>i?String(n).padStart(2,'0'):String(n)).join(':');
 let selected=null,version=0,courses=[],saveQueue=Promise.resolve();
 const valid=()=>memberCheckout.active&&memberCheckout.user?.id&&$('pdpaCheck').checked;
 const back=label=>`<button type="button" class="piv4-btn piv4-back" id="back27"><i class="fas fa-arrow-left"></i> ${label}</button>`;
 const panel=document.createElement('div');
 panel.className='step-content onb-v3-shell p-4 md:p-6 rounded-b-[2.5rem]';panel.id='stepCourse27';$('step2').after(panel);
 function draw(title,desc,body,prev){
  if(!valid())return showStep('step2');
  version++;panel.querySelector('video')?.pause();
  panel.innerHTML=`<section class="onb3-hero"><div class="onb3-hero-row"><div class="onb3-hero-icon"><i class="fas fa-book-open-reader"></i></div><div><p class="onb3-kicker">BioAre · BioCourse</p><h2 class="onb3-title">${esc(title)}</h2><p class="onb3-subtitle">${esc(desc)}</p></div></div></section>
  ${body}<div class="vc-foot">${back('ย้อนกลับ')}</div>`;
  $('back27').onclick=prev;showStep(panel.id)
 }
 function choices(){
  if(selected){appearance(false);courseCart=[];selected=null;selectedMode='monthly';selectedTimes=[];selectedScheduleSlots=[]}
  const card=(live,title,desc)=>`<button type="button" class="onb3-study-card vc-mode" id="${live?'vcLive':'vcVideo'}"><span class="onb3-study-surface"><img src="../website/assets/${live?'welcome':'course'}.webp" alt=""><span class="onb3-study-name">${title}</span><span class="onb3-study-desc">${desc}</span><span class="vc-next">เลือกเรียน <i class="fas fa-arrow-right"></i></span></span></button>`;
  draw('เลือกรูปแบบการเรียน','เลือกวิธีเรียนที่เหมาะกับเวลาของน้อง',`<div class="onb3-grid">${card(false,'วิดีโอคอร์ส','ดูตัวอย่าง เลือกบทเรียนและทบทวนได้ตามเวลา') }${card(true,'เรียนสด','เรียนกับติวเตอร์ เลือกเรียนเดี่ยวหรือกลุ่มตามรอบที่เปิด')}</div>`,()=>showStep('step2'));
  $('vcLive').onclick=()=>{if(valid()){ $('vcLive').disabled=true;return memberCheckout.continue()}};
  $('vcVideo').onclick=catalog;
 }
 async function catalog(){
  if(!valid())return showStep('step2');
  draw('วิดีโอคอร์ส','เลือกคอร์สเพื่อดูเนื้อหาและบทเรียนตัวอย่าง','<div id="list27" role="status">กำลังโหลดคอร์ส…</div>',choices);
  const request=version;
  try{
   const {data,error}=await db().rpc('bioare_video_list27');
   if(request!==version)return;
   if(error||!Array.isArray(data))throw Error();
   courses=data;
   $('list27').innerHTML=data.map((c,i)=>`<button type="button" class="renew-card vc-row" data-course="${i}"><span><small>${esc(c.teacher)} · ${c.lessons.length} บทเรียน</small><strong>${esc(c.title)}</strong>${esc(c.about)}</span><b>${c.owned?'เข้าเรียน':c.pending?'รอตรวจสอบ':Number(c.price).toLocaleString('th-TH')+' บาท'} ›</b></button>`).join('')||'<div class="renew-card">ยังไม่มีวิดีโอคอร์สเปิดรับในขณะนี้</div>';
   panel.querySelectorAll('[data-course]').forEach(b=>b.onclick=()=>outline(courses[b.dataset.course]));
  }catch{
   if(request!==version)return;
   $('list27').innerHTML='<p>ยังโหลดวิดีโอคอร์สไม่ได้ ลองใหม่อีกครั้งหรือกลับไปเลือกเรียนสด</p><button type="button" class="vc-next" id="retry27">ลองอีกครั้ง</button>';
   $('retry27').onclick=catalog
  }
 }
 function outline(c){
  const groups=new Map();c.lessons.forEach((l,i)=>{if(!groups.has(l.chapter))groups.set(l.chapter,[]);groups.get(l.chapter).push([i,l])});
  const chapters=[...groups.entries()].map(([title,items],index)=>`<details ${index?'':'open'}><summary>${esc(title)}</summary>${items.map(([i,l])=>`<button type="button" class="vc-clip" data-clip="${i}" ${l.path?'':'disabled'}><i class="fas fa-${l.path?'video':'lock'}"></i><span>${esc(l.title)} ${l.preview?'<b>เรียนฟรี</b>':''} <em>${l.done?'✓':''}</em></span><time>${clock(l.duration)}</time></button>`).join('')}</details>`).join('');
  draw(c.title,c.teacher+' · เรียนได้ '+c.days+' วัน',`<div class="vc-body"><p>${esc(c.about)}</p><div id="watch27"></div>${c.owned?'<progress id="progress27"></progress>':''}${chapters}${c.owned?'':c.pending?'<p>ส่งใบสมัครแล้ว รอตรวจสอบการชำระเงิน</p>':`<button type="button" class="piv4-btn piv4-next" id="join27">สมัครคอร์สนี้ · ${Number(c.price).toLocaleString('th-TH')} บาท</button>`}</div>`,catalog);
  const progress=()=>{if($('progress27'))$('progress27').value=c.lessons.filter(l=>l.done).length/c.lessons.length};progress();
  const file=async path=>{
   const result=await db().storage.from('bioare-course27').createSignedUrl(path,3600);
   if(result.error||!result.data?.signedUrl)throw Error();return result.data.signedUrl
  };
  async function play(i){
   const lesson=c.lessons[i],slot=$('watch27');if(!lesson?.path||!slot)return;
   const request=++version;slot.querySelector('video')?.pause();slot.textContent='กำลังเปิดบทเรียน…';
   try{
    const videoURL=await file(lesson.path);if(request!==version)return;
    slot.innerHTML=`<strong>${esc(lesson.title)}</strong><video controls playsinline controlslist="nodownload" preload="metadata"></video><div class="vc-row"><small id="save27"></small>${lesson.sheet?'<a id="sheet27" target="_blank" rel="noopener">เปิดชีท ↗</a>':''}${c.lessons[i+1]?.path?'<button type="button" id="next27">บทถัดไป →</button>':''}</div>`;
    const video=slot.querySelector('video'),note=$('save27');
    let last=lesson.seconds||0;
    video.onloadedmetadata=()=>{if(!lesson.done&&last<video.duration)video.currentTime=last};
    const save=done=>{
     if(!c.owned)return;
     lesson.seconds=last=Math.floor(video.currentTime);lesson.done=lesson.done||done;
     const row={clip_id:lesson.id,member_id:memberCheckout.user.id,seconds:last,done:lesson.done};
     saveQueue=saveQueue.then(async()=>{
      const {error}=await db().from('bioare_video_progress27').upsert(row);
      if(error)throw error;
      note.textContent=row.done?'เรียนจบแล้ว ✓':'บันทึกตำแหน่งแล้ว';progress();
      if(row.done)panel.querySelector('[data-clip="'+i+'"] em').textContent='✓'
     }).catch(()=>note.textContent='บันทึกความคืบหน้าไม่ได้');
    };
    video.ontimeupdate=()=>{if(Math.abs(video.currentTime-last)>=15)save(false)};
    video.onpause=()=>save(video.ended);video.onended=()=>save(true);
    video.onerror=()=>note.textContent='เปิดคลิปไม่ได้ กรุณาเลือกบทเรียนอีกครั้ง';
    video.src=videoURL;
    if($('next27'))$('next27').onclick=()=>play(i+1);
    slot.scrollIntoView({block:'center'});
    const sheet=$('sheet27');if(sheet)sheet.href=await file(lesson.sheet)
   }catch{if(request===version)slot.textContent='เปิดสื่อไม่ได้ กรุณาตรวจสอบสิทธิ์หรือลองใหม่'}
  }
  panel.querySelectorAll('[data-clip]').forEach(b=>b.onclick=()=>play(Number(b.dataset.clip)));
  if($('join27'))$('join27').onclick=()=>start(c)
 }
 const labels=Array.from(document.querySelectorAll('#step4 .piv4-next,#stepOldInfo .renew-next'),el=>[el,el.innerHTML]);
 function appearance(active){
  document.body.classList.toggle('vc-active',active);
  for(const [el,old] of labels)el.innerHTML=active?'ตรวจสอบใบสมัคร →':old;
 }
 function start(c){
  if(!valid())return showStep('step2');
  panel.querySelector('video')?.pause();version++;
  selected=c;appearance(true);selectedGroupClass=null;groupSize=1;selectedStudyType='individual';selectedTutor=c.teacher;
  selectedScheduleSlots=[];selectedTimes=[];
  studentType=(memberCheckout.profile?.id||memberCheckout.memberCourses?.length||memberCheckout.returningIntent)?'old':'new';
  courseCart=[{course:c.title,tutor:c.teacher,tutorId:c.tutor,isUni:false}];
  if(studentType==='old'){
   existingStudentRecord=memberCheckout.buildSyntheticReturningRecord();existingStudentRenewalMode='member';
   prefillExistingStudentProfile();renderOldSelectedCourses();
   showStep('stepOldInfo')
  }else showStep('step4')
 }
 function summary(){
  selectedMode='video';selectedStudyType='individual';groupSize=1;currentPrice=finalPrice=Number(selected.price);
  updatePriceUI();renderSummary();$('sumTime').textContent='เรียนได้ทุกเวลา';$('sumMode').textContent='วิดีโอคอร์ส · '+selected.days+' วัน';
  showStep('step6')
 }
 function fill(fd){
  Object.assign(fd,{registrationPath:'video',memberId:memberCheckout.user.id,videoCourseId:selected.id,price:Number(selected.price),
   selectedMode:'video',modeLabel:'วิดีโอคอร์ส',time:'เรียนได้ทุกเวลา',hours:selected.days+' วัน',onsite:false,courseItems:[],scheduleSelections:[],discountCode:''})
 }
 return {choices,summary,fill,get current(){return selected},back(){appearance(false);const c=selected;selected=null;courseCart=[];selectedMode='monthly';outline(c)}}
})();
