// Extends the existing authenticated checkout. No independent identity or cart.
window.BioCourse27=(()=>{
 const $=id=>document.getElementById(id),db=()=>window.AreWarinAPI.sb;
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const clock=d=>[Math.floor(d/3600)||null,Math.floor(d/60)%60,d%60].filter(n=>n!==null).map((n,i)=>i?String(n).padStart(2,'0'):String(n)).join(':');
 let requestedVideo=new URLSearchParams(location.search).get('vc');
 let selected=null,version=0,courses=[],saveQueue=Promise.resolve();
const library=$('library30');
 let viewerId=null;
 async function shelf(){
  const node=$('owned30');
  panel.querySelector('video')?.pause();
  panel.hidden=true;version++;
  $('shelf30').hidden=false;
  try{
   const {data:auth,error:authErr}=await db().auth.getUser();
   if(!auth?.user){location.replace('index.html?view=login&return=videos');return}
   viewerId=auth.user.id;
   await saveQueue;
   const {data,error}=await db().rpc('bioare_video_list27');
   if(error||!Array.isArray(data))throw Error();
   const mine=data.filter(c=>c.owned&&c.lessons?.length);
   const pending=data.filter(c=>!c.owned&&c.pending);
   const dir=await db().rpc('bioare_directory28');
   $('progress30').textContent=mine.length?'เรียนจบแล้ว '+mine.reduce((a,c)=>a+completed(c),0)+' จาก '+mine.reduce((a,c)=>a+c.lessons.length,0)+' บทเรียน':'วิดีโอที่เปิดสิทธิ์แล้วจะอยู่ที่นี่';
   node.replaceChildren();
   for(const c of mine){
    const course=dir.data?.find(x=>x.kind==='video'&&x.id===c.id);
    const card=document.createElement('article');card.className='tile30';
    const upcoming=c.lessons.find(l=>l.path&&!l.done&&l.seconds>0)||c.lessons.find(l=>l.path&&!l.done)||c.lessons.find(l=>l.path);
    card.innerHTML=BioCards30.cover({...c,subject:course?.subject||'วิดีโอคอร์ส',slug:course?.slug})+'<div class="watch30"><div class="info30"><span>'+completed(c)+' / '+c.lessons.length+' บทเรียน</span><strong>'+percent(c)+'%</strong></div><progress max="100" value="'+percent(c)+'"></progress>'+(upcoming?'<div class="lesson30">'+BioCards30.icon('video')+'<span>'+esc(upcoming.title)+'</span><time>'+esc(clock(upcoming.duration||0))+'</time></div>':'')+'<button type="button">'+icon('play')+(percent(c)===100?'ทบทวนบทเรียน':c.lessons.some(l=>l.seconds||l.done)?'เรียนต่อ':'เริ่มเรียน')+'</button></div>';
    card.querySelector('button').onclick=()=>{outline(c);$('continue27')?.click()};node.append(card);
   }
   for(const c of pending)node.append(Object.assign(document.createElement('p'),{textContent:c.title+' · รอตรวจสอบการชำระเงิน'}));
   if(!mine.length&&!pending.length)node.textContent='ยังไม่มีวิดีโอคอร์สที่เปิดสิทธิ์ เลือกลงคอร์สเพื่อดูบทเรียนตัวอย่างได้เลย';
   if(requestedVideo&&requestedVideo!=='all'){
    const want=requestedVideo;requestedVideo=null;
    const target=mine.find(c=>String(c.id)===String(want));
    if(target){outline(target);$('continue27')?.click()}
   }
  }catch{$('progress30').textContent='ยังโหลดวิดีโอไม่ได้';node.innerHTML='<button type="button">ลองอีกครั้ง</button>';node.firstChild.onclick=shelf}
 }
 const valid=()=>library?!!viewerId:memberCheckout.active&&memberCheckout.user?.id&&$('pdpaCheck').checked;

 const icon=(kind)=>{
  const paths={
   play:'M8 5v14l11-7Z',next:'M6 5v14l10-7Z M19 5v14',video:'M3 6h12v12H3z M15 10l6-3v10l-6-3',
   arrow:'M4 12h16m-7-7 7 7-7 7',back:'M20 12H4m7-7-7 7 7 7',chev:'M6 9l6 6 6-6',
   clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M12 6v6l4 2',check:'m5 12 4 4 10-10',
   book:'M3 5Q7 3 12 6Q17 3 21 5v14q-4-2-9 1-5-3-9-1zM12 6v14',
   file:'M5 3h9l5 5v13H5z M14 3v6h5M9 13h6M9 17h4',
   lock:'M5 10h14v10H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v2',
   screen:'M2 4h20v13H2zM8 21h8M12 17v4M10 8l4 2.5-4 2.5Z',
   search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0M15 15l6 6'
  };
  return `<svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" class="vc-i" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[kind]}"/></svg>`
 };
 const money=c=>Number(c.price).toLocaleString('th-TH',{maximumFractionDigits:2})+' บาท';
 const totalTime=list=>{
  const seconds=list.reduce((a,l)=>a+Math.max(0,Number(l.duration)||0),0);
  if(seconds<60)return seconds?seconds+' วินาที':'';
  const m=Math.floor(seconds/60);
  return m>=60?Math.floor(m/60)+' ชม.'+(m%60?' '+m%60+' นาที':''):m?m+' นาที':'';
 };
 const completed=c=>c.lessons.filter(l=>l.done).length;
 const percent=c=>Math.round(100*completed(c)/Math.max(1,c.lessons.length));
 const art=c=>{
  const f=String(c.teacher||'').replace(/\s+/g,'');
  return f.includes('พี่ต่อ')?'tor':f.includes('พี่ต้อง')?'tong':/พี่เ[อเ]ม/.test(f)?'emmy':'ar'
 };
 const hero=(key)=>key==='ar'?'../website/assets/course.webp':'../website/subjects/'+key+'.webp';
 const panel=document.createElement('div');
 panel.className='step-content onb-v3-shell p-4 md:p-6 rounded-b-[2.5rem]';panel.id='stepCourse27';$('step2').after(panel);
 const control=(label,id,kind='arrow')=>`<button class="vc-cta" type="button" id="${id}">${esc(label)}${icon(kind)}</button>`;
 function draw(title,desc,body,prev,stage='choose',badge='BioCourse',tone='ar'){
  if(!valid())return showStep('step2');
  version++;panel.querySelector('video')?.pause();
  panel.dataset.stage=stage;panel.dataset.tone=tone;
  panel.innerHTML=`<div class="vc-shell"><div class="vc-trail">
    <button type="button" id="back27">${icon('back')}${stage==='choose'?'ข้อตกลง':stage==='list'?'รูปแบบการเรียน':'วิดีโอคอร์ส'}</button>
    <span>${esc(badge)}</span></div>
    <div class="vc-head"><h2>${esc(title)}</h2><p>${esc(desc)}</p></div>${body}</div>`;
  $('back27').onclick=library?shelf:prev;if(library){$('shelf30').hidden=true;panel.hidden=false;window.scrollTo(0,0)}else showStep(panel.id)
 }
 function choices(){
  if(selected){appearance(false);courseCart=[];selected=null;selectedMode='monthly';selectedTimes=[];selectedScheduleSlots=[]}
  const card=(live,title,desc)=>`<button type="button" class="vc-mode" id="${live?'vcLive':'vcVideo'}">
    <span class="vc-scene"><img src="../website/assets/${live?'welcome':'course'}.webp" alt=""><i>${icon(live?'video':'screen')}</i></span>
    <span class="vc-copy"><small>${live?'LIVE CLASS':'VIDEO COURSE'}</small><strong>${title}</strong>
    <span class="vc-description">${desc}</span><span class="vc-link">${live?'เลือกรอบเรียน':'สำรวจคอร์ส'}${icon('arrow')}</span></span></button>`;
  draw('อยากเรียนแบบไหน?','เลือกวิธีเรียนที่เหมาะกับตารางของน้อง',`<div class="vc-modes">${card(false,'วิดีโอคอร์ส','เลือกบทเรียน ดูซ้ำ และเรียนต่อจากจุดที่ค้างไว้') }${card(true,'เรียนสด','ถามตอบกับติวเตอร์ได้ทันที เลือกเรียนเดี่ยวหรือกลุ่ม')}</div>`,()=>showStep('step2'));
  if(memberCheckout.liveClosed){$('vcLive').disabled=true;$('vcLive').textContent='ปิดรับสมัครเรียนสดชั่วคราว'}
  $('vcLive').onclick=async()=>{if(!valid())return;const btn=$('vcLive');btn.disabled=true;try{await memberCheckout.continue()}finally{btn.disabled=false}};
  $('vcVideo').onclick=catalog;
  const target=requestedVideo?'vcVideo':memberCheckout.selection?'vcLive':null;
  if(target){const hint=document.createElement('strong');hint.textContent='คอร์สที่เลือก · '+(new URLSearchParams(location.search).get('title')||'วิดีโอคอร์ส');hint.style.cssText='display:block;color:#5743b2;text-align:center;padding:12px;overflow-wrap:anywhere';panel.querySelector('.vc-head').append(hint);$(target).style.outline='3px solid #8c75df'}
 }
 const stats=c=>`<span class="vc-meta"><span>${icon('book')}${c.lessons.length} บทเรียน</span>${totalTime(c.lessons)?'<span>'+icon('clock')+totalTime(c.lessons)+'</span>':''}</span>`;
 function listing(c,i){
  const key=art(c);
  return `<button type="button" class="vc-course" data-course="${i}" data-tint="${key}">
   <span class="vc-cover"><img src="${hero(key)}" alt=""></span><span class="vc-copy">
   <small>${esc(c.teacher)}${!c.owned&&!c.pending&&c.lessons.some(l=>l.preview)?'<b class="vc-free">มีบทเรียนฟรี</b>':''}</small>
   <strong>${esc(c.title)}</strong>${stats(c)}
   ${c.owned?`<span class="vc-meter"><progress aria-label="ความคืบหน้า" value="${percent(c)}" max="100"></progress>${percent(c)}%</span>`:''}
   <span class="vc-action">${c.owned?(percent(c)===100?'ทบทวนบทเรียน':'เข้าเรียน'):c.pending?'รอตรวจสอบ':money(c)}${icon('arrow')}</span></span></button>`
 }
 async function catalog(){
  if(!valid())return showStep('step2');
  draw('วิดีโอคอร์ส','เลือกคอร์สเพื่อดูเนื้อหาและบทเรียนตัวอย่าง','<div id="list27" role="status"><p class="vc-empty">กำลังโหลดคอร์ส…</p></div>',choices,'list');
  const request=version;
  try{
   const {data,error}=await db().rpc('bioare_video_list27');
   if(request!==version)return;
   if(error||!Array.isArray(data))throw Error();
   courses=data.filter(c=>c.lessons?.length&&(!memberCheckout.liveClosed||c.owned)).sort((a,b)=>Number(!!b.owned)-Number(!!a.owned));
   $('list27').innerHTML=courses.length?`${courses.length>3?`<label class="vc-search">${icon('search')}<input id="search27" type="search" aria-label="ค้นหาคอร์สหรือชื่อผู้สอน" placeholder="ค้นหาคอร์สหรือชื่อผู้สอน"></label>`:''}<div id="results27"></div>`:'<p class="vc-empty">ยังไม่มีวิดีโอคอร์สเปิดรับในขณะนี้</p>';
   const render=()=>{
    const query=$('search27')?.value.trim().toLowerCase()||'';
    $('results27').innerHTML=courses.map((c,i)=>(c.title+' '+c.teacher).toLowerCase().includes(query)?listing(c,i):'').join('')||'<p class="vc-empty">ไม่พบคอร์สที่ตรงกับคำค้น</p>';
    panel.querySelectorAll('[data-course]').forEach(b=>b.onclick=()=>outline(courses[b.dataset.course]));
   };
   if($('search27'))$('search27').oninput=render;
   if(courses.length)render();
   const requested=requestedVideo;
   requestedVideo=null;
   if(requested&&requested!=='all'){
    const offer=courses.find(c=>String(c.id)===requested);
    if(offer)return outline(offer);
    const info=document.createElement('p');info.textContent='คอร์สที่เลือกยังไม่เปิดรับสมัคร';$('list27').prepend(info);
   }
  }catch{
   if(request!==version)return;
   $('list27').innerHTML=`<div class="vc-empty"><p>ยังโหลดคอร์สไม่ได้ กรุณาลองอีกครั้ง</p>${control('โหลดใหม่','retry27')}</div>`;
   $('retry27').onclick=catalog
  }
 }
 function outline(c){
  const groups=new Map();
  c.lessons.forEach((l,i)=>{if(!groups.has(l.chapter))groups.set(l.chapter,[]);groups.get(l.chapter).push([i,l])});
  const resume=()=>{const partial=c.lessons.findIndex(l=>l.path&&!l.done&&l.seconds>0);if(partial>=0)return partial;
    const todo=c.lessons.findIndex(l=>l.path&&!l.done);return todo>=0?todo:c.lessons.findIndex(l=>l.path)};
  const row=(i,l)=>`<button type="button" class="vc-clip" data-clip="${i}" data-done="${Boolean(l.done)}" ${l.path?'':'disabled'}>
    <i>${icon(l.done?'check':l.path?'play':'lock')}</i><span>${esc(l.title)}
    ${l.preview&&!c.owned?'<b class="vc-free">เรียนฟรี</b>':''}
    ${l.seconds>0&&!l.done?`<small>ดูถึง ${clock(l.seconds)}</small>`:''}</span>
    <time>${l.duration?clock(l.duration):''}</time></button>`;
  const chapters=[...groups.entries()].map(([title,items],idx)=>{
   const open=items.some(([i])=>i===resume())||(resume()<0&&!idx);
   return `<details ${open?'open':''}><summary><span class="vc-chapno">${String(idx+1).padStart(2,'0')}</span>
    <span>${esc(title)}<small>${[items.length+' บทเรียน',totalTime(items.map(x=>x[1]))].filter(Boolean).join(' · ')}</small></span>${icon('chev')}</summary>
    ${items.map(([i,l])=>row(i,l)).join('')}</details>`
  }).join('');
  const info=c.owned?`<div class="vc-resume"><div class="vc-ring" id="ring27"></div><div class="vc-resume-text"><b id="done27"></b><span id="target27"></span></div></div>${control('เรียนต่อ','continue27','play')}`:
   `<div class="vc-offer">${stats(c)}<p>${esc(c.about)}</p>${c.pending?'<strong>ส่งใบสมัครแล้ว · รอตรวจสอบการชำระเงิน</strong>':control('สมัครคอร์สนี้ · '+money(c),'join27')}</div>`;
  draw(c.title,c.teacher+' · เรียนได้ '+c.days+' วัน',`<div class="vc-body"><div class="vc-summary" id="summary27">${info}</div>
    <div id="watch27"></div><div class="vc-heading"><h3>เนื้อหาในคอร์ส</h3><span>${groups.size} หัวข้อ</span></div>${chapters}</div>`,catalog,'outline',c.owned?'ห้องเรียนของฉัน':'รายละเอียดคอร์ส',art(c));
  const progress=()=>{
   if(!c.owned||!$('ring27'))return;
   const n=percent(c),i=resume();
   $('ring27').textContent=n+'%';$('ring27').style.setProperty('--pct',n+'%');
   $('done27').textContent='เรียนจบแล้ว '+completed(c)+' จาก '+c.lessons.length+' บท';
   $('target27').textContent=n===100?'เรียนครบทุกบทแล้ว':c.lessons[i]?.title||'';
   $('continue27').innerHTML=(n===100?'ทบทวนบทเรียน':completed(c)||c.lessons[i]?.seconds?'เรียนต่อ':'เริ่มเรียน')+icon('play');
   $('continue27').disabled=i<0;$('continue27').onclick=()=>play(i)
  };progress();
  const file=async path=>{
   if(/^https:\/\//i.test(path))return path;
   const result=await db().storage.from('bioare-course27').createSignedUrl(path,3600);
   if(result.error||!result.data?.signedUrl)throw Error();return result.data.signedUrl
  };
  const parseEmbed=url=>{
   if(!/^https:\/\//i.test(url))return null;
   try{
    const u=new URL(url),h=u.hostname.toLowerCase();
    // YouTube (watch, youtu.be, shorts, embed)
    if(h.includes('youtu.be')||h.includes('youtube.com')||h.includes('youtube-nocookie.com')){
     let id=u.searchParams.get('v')||'';
     if(!id){const m=u.pathname.match(/^\/(?:embed|shorts|live)\/([a-zA-Z0-9_-]{6,})/)|| (h.includes('youtu.be')&&u.pathname.match(/^\/([a-zA-Z0-9_-]{6,})/));if(m)id=m[1]}
     if(id)return 'https://www.youtube-nocookie.com/embed/'+encodeURIComponent(id)+'?rel=0&modestbranding=1';
    }
    // Google Drive (file/d/ID/view or open?id=ID)
    if(h==='drive.google.com'){
     const m=u.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
     const id=(m&&m[1])||u.searchParams.get('id')||'';
     if(id)return 'https://drive.google.com/file/d/'+encodeURIComponent(id)+'/preview';
    }
    // Cloudflare Stream iframe
    if((h.includes('cloudflarestream.com')||h.includes('videodelivery.net'))&&!/\.(mp4|webm|m3u8)(\?|$)/i.test(u.pathname)){
     return url.includes('/iframe')?url:url.replace(/\/+$/,'')+'/iframe';
    }
   }catch{}
   return null;
  };
  async function play(i){
   const lesson=c.lessons[i],slot=$('watch27');if(!lesson?.path||!slot)return;
   const request=++version;slot.querySelector('video')?.pause();
   slot.textContent='กำลังเปิดบทเรียน…';
   const active=panel.querySelector('[data-clip="'+i+'"]');
   panel.querySelector('[aria-current]')?.removeAttribute('aria-current');
   active.setAttribute('aria-current','true');active.closest('details').open=true;
   try{
    const embedURL=parseEmbed(lesson.path);
    const videoURL=embedURL?embedURL:await file(lesson.path);if(request!==version)return;
    const mediaHtml=embedURL
     ?`<iframe src="${esc(videoURL)}" title="${esc(lesson.title)}" style="display:block;width:100%;aspect-ratio:16/9;border:0;background:#19172e" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`
     :`<video controls playsinline controlslist="nodownload" preload="metadata" aria-label="${esc(lesson.title)}"></video>`;
    slot.innerHTML=`<div class="vc-player">${mediaHtml}
     <div class="vc-now"><small>บทเรียนที่ ${i+1} / ${c.lessons.length}</small><strong>${esc(lesson.title)}</strong>
     <span role="status" id="save27"></span></div>
     <div class="vc-tools">${embedURL&&c.owned&&!lesson.done?`<button type="button" id="markDone27">${icon('check')} ทำเครื่องหมายว่าเรียนจบแล้ว</button>`:''}${lesson.sheet?`<button type="button" id="sheet27">${icon('file')} ดาวน์โหลดชีท</button>`:''}
     ${c.lessons[i+1]?.path?control('บทถัดไป','next27','next'):''}</div></div>`;
    const video=slot.querySelector('video'),note=$('save27');
    let last=lesson.seconds||0;
    const save=(done,secOverride)=>{
     if(!c.owned)return;
     const seconds=secOverride!==undefined?secOverride:Math.floor(video?.currentTime||0);
     if(!Number.isFinite(seconds)||(!done&&seconds===last))return;
     lesson.seconds=last=seconds;lesson.done=lesson.done||done;
     const row={clip_id:lesson.id,member_id:library?viewerId:memberCheckout.user.id,seconds:last,done:lesson.done};
     saveQueue=saveQueue.then(async()=>{
      const {error}=await db().from('bioare_video_progress27').upsert(row);
      if(error)throw error;
      note.textContent=row.done?'เรียนจบแล้ว ✓':'บันทึกที่ '+clock(row.seconds)+' แล้ว';
      if(!active.isConnected)return;
      progress();
      if(row.done){active.dataset.done='true';active.querySelector('i').innerHTML=icon('check');active.querySelector('small')?.remove();$('markDone27')?.remove()}
      else{
       const stamp=active.querySelector('small')||document.createElement('small');
       stamp.textContent='ดูถึง '+clock(row.seconds);active.querySelector('span').append(stamp)
      }
     }).catch(()=>note.textContent='บันทึกความคืบหน้าไม่ได้');
    };
    if(video){
     video.onloadedmetadata=()=>{if(!lesson.done&&last<video.duration)video.currentTime=last};
     video.ontimeupdate=()=>{if(Math.abs(video.currentTime-last)>=15)save(false)};
     video.onpause=()=>save(video.ended);video.onended=()=>{if(!lesson.done)save(true)};
     video.onerror=()=>note.textContent='เปิดคลิปไม่ได้ กรุณาเลือกบทเรียนอีกครั้ง';
     video.src=videoURL;if(library)video.play().catch(()=>{});
    }else if($('markDone27')){
     $('markDone27').onclick=()=>save(true,lesson.duration||0);
    }
    if($('next27'))$('next27').onclick=()=>play(i+1);
    const sheet=$('sheet27');
    if(sheet)sheet.onclick=async()=>{
     sheet.disabled=true;
     try{
      const {data,error}=await db().storage.from('bioare-course27').createSignedUrl(lesson.sheet,300,{download:true});
      if(error||!data?.signedUrl)throw Error();
      const a=document.createElement('a');a.href=data.signedUrl;a.rel='noopener';a.download='';a.click()
     }catch{note.textContent='ยังดาวน์โหลดชีทไม่ได้ กรุณาลองใหม่'}finally{sheet.disabled=false}
    };
    if(!library)slot.scrollIntoView({block:'center'});else if(slot.getBoundingClientRect().bottom>innerHeight||slot.getBoundingClientRect().top<0)slot.scrollIntoView({block:'start'});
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
 if(library)shelf();
 return {choices,summary,fill,get current(){return selected},back(){appearance(false);const c=selected;selected=null;courseCart=[];selectedMode='monthly';outline(c)}}
})();
