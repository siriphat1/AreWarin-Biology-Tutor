// Extends the existing authenticated checkout. No independent identity or cart.
window.BioCourse27=(()=>{
 const $=id=>document.getElementById(id),db=()=>window.AreWarinAPI.sb;
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const clock=d=>[Math.floor(d/3600)||null,Math.floor(d/60)%60,d%60].filter(n=>n!==null).map((n,i)=>i?String(n).padStart(2,'0'):String(n)).join(':');
 let requestedVideo=new URLSearchParams(location.search).get('vc');
 let requestedLesson=new URLSearchParams(location.search).get('lesson');
 let requestedTime=Number(new URLSearchParams(location.search).get('t')||0);
 const requestedTab=new URLSearchParams(location.search).get('tab');
 let shelfMode=requestedTab==='replays'?'replays':'courses';
 let replayGroupBy='class',cachedReplays=[],replayErr='';
 let selected=null,version=0,courses=[],saveQueue=Promise.resolve();
const library=$('library30');
 let viewerId=null,viewerTag='';
 let ytApiPromise=null;
 let pageShieldCleanup=()=>{};
 function loadYouTubeAPI(){
  if(window.YT&&window.YT.Player)return Promise.resolve(window.YT);
  if(ytApiPromise)return ytApiPromise;
  ytApiPromise=new Promise((resolve,reject)=>{
   const prev=window.onYouTubeIframeAPIReady;
   window.onYouTubeIframeAPIReady=()=>{prev?.();resolve(window.YT)};
   const s=document.createElement('script');
   s.src='https://www.youtube.com/iframe_api';s.async=true;
   s.onerror=()=>reject(Error('yt-api'));
   document.head.append(s);
   setTimeout(()=>{if(!(window.YT&&window.YT.Player))reject(Error('yt-timeout'))},9000);
  });
  return ytApiPromise;
 }
 async function shelf(){
  const node=$('owned30');
  pageShieldCleanup();
  panel.querySelector('video')?.pause();
  panel.hidden=true;version++;
  $('shelf30').hidden=false;
  try{
   const {data:auth,error:authErr}=await db().auth.getUser();
   if(!auth?.user){location.replace('index.html?view=login&return=videos');return}
   viewerId=auth.user.id;
   viewerTag=(auth.user.user_metadata?.nickname||auth.user.email||'BioAre Member')+' · '+auth.user.id.slice(0,6).toUpperCase();
   await saveQueue;
   const {data,error}=await db().rpc('bioare_video_list27');
   if(error||!Array.isArray(data))throw Error();
   const mine=data.filter(c=>c.owned&&c.lessons?.length);
   const pending=data.filter(c=>!c.owned&&c.pending);
   const dir=await db().rpc('bioare_directory28');
   replayErr='';
   try{
    const repRes=await db().rpc('bioare_my_replays30');
    if(repRes?.error){
     replayErr=repRes.error.message||'โหลดคลิปย้อนหลังไม่สำเร็จ';
     cachedReplays=[];
    }else{
     cachedReplays=Array.isArray(repRes?.data)?repRes.data:[];
    }
   }catch(e){replayErr=e?.message||'โหลดคลิปย้อนหลังไม่สำเร็จ';cachedReplays=[]}
   const hasCourses=mine.length>0||pending.length>0;
   const hasReplays=cachedReplays.length>0;
   const showReplayTab=hasReplays||requestedTab==='replays'||shelfMode==='replays';
   if(!hasCourses&&hasReplays&&requestedTab!=='courses')shelfMode='replays';
   else if(hasCourses&&!hasReplays&&requestedTab!=='replays'&&shelfMode!=='replays')shelfMode='courses';

   const isNew30=(iso)=>{const ms=Date.parse(String(iso||'2026-12-31')+'T00:00:00+07:00');const age=Date.now()-ms;return Number.isFinite(ms)&&age>=-86400000&&age<=30*86400000};
   const newPill30=isNew30('2026-12-31')?'<em class="vc-new30">NEW</em>':'';
   let sw=$('rpShelfSwitch30');
   if((hasCourses&&showReplayTab)||(hasReplays&&!hasCourses&&requestedTab==='courses')){
    if(!sw){
     sw=document.createElement('div');
     sw.id='rpShelfSwitch30';
     sw.className='rp-shelf-switch30';
     const topBar=$('shelf30')?.querySelector('.top30');
     if(topBar)topBar.before(sw);else node.before(sw);
    }
    sw.hidden=false;
    sw.innerHTML=
     `<button type="button" class="${shelfMode==='courses'?'is-active':''}" data-sm="courses"><span>🎬 วิดีโอคอร์ส</span><b>${mine.length}</b></button>`+
     `<button type="button" class="${shelfMode==='replays'?'is-active':''}" data-sm="replays"><span>📼 เรียนย้อนหลัง${newPill30}</span><b>${cachedReplays.length}</b></button>`;
    sw.querySelectorAll('[data-sm]').forEach(b=>{b.onclick=()=>{shelfMode=b.dataset.sm;shelf()}});
   }else if(sw){
    sw.remove();
   }
   $('rpShelfPills30')?.remove();
   const heroH1=$('shelf30')?.querySelector('.hero30 h1');
   if(shelfMode==='replays'){
    if(heroH1)heroH1.textContent='คลิปเรียนย้อนหลัง';
    $('progress30').textContent=cachedReplays.length?'ทบทวนบทเรียนย้อนหลังจากห้องเรียนสดของคุณ ('+cachedReplays.length+' คลิป)':'คลิปเรียนย้อนหลังจากห้องเรียนสดของคุณจะอยู่ที่นี่';
    const topH=$('shelf30')?.querySelector('.top30 h2');if(topH)topH.textContent='ห้องเรียนย้อนหลังของฉัน';
    if(cachedReplays.length>1){
     const pills=document.createElement('div');
     pills.id='rpShelfPills30';pills.className='rp-shelf-pills30';
     const modes=[['class','🎓 แยกตามคลาส'],['chapter','📖 แยกตามบท'],['date','📅 ล่าสุด']];
     pills.innerHTML=modes.map(([k,lb])=>`<button type="button" class="${replayGroupBy===k?'is-active':''}" data-rg="${k}">${lb}</button>`).join('');
     pills.querySelectorAll('[data-rg]').forEach(b=>{b.onclick=()=>{replayGroupBy=b.dataset.rg;shelf()}});
     node.before(pills);
    }
    node.replaceChildren();
    if(!cachedReplays.length){
     node.innerHTML=`<div style="grid-column:1/-1;text-align:center;color:#5a4d84;padding:28px 20px;background:#fff;border-radius:20px;border:1.5px dashed #d6cbf8;display:grid;gap:8px;justify-items:center"><strong style="font-size:15.5px;color:#2c2150">${replayErr?'ยังโหลดคลิปเรียนย้อนหลังไม่สำเร็จ':'ยังไม่มีคลิปเรียนย้อนหลังในกลุ่มหรือคลาสของคุณ'}</strong><p style="margin:0;font-size:13.5px;color:#6c638c;max-width:440px">${replayErr?esc(replayErr)+' (หากเพิ่งอัปเดตระบบ กรุณารันไฟล์ SQL PATCH-30.37 และ PATCH-30.48 ใน Supabase)':'เมื่อครูอัปโหลดคลิปย้อนหลังให้กลุ่ม คอร์สสด หรือรายบุคคลของคุณ คลิปจะปรากฏที่นี่ทันทีครับ'}</p></div>`;
     return;
    }
    const fmtD=iso=>{try{return iso?new Date(iso+'T12:00:00+07:00').toLocaleDateString('th-TH',{day:'numeric',month:'short',year:'2-digit',timeZone:'Asia/Bangkok'}):''}catch{return iso||''}};
    const fmtDayShort=iso=>{
     if(!iso)return {d:'—',m:''};
     try{
      const dt=new Date(iso+'T12:00:00+07:00');
      return {
       d:dt.toLocaleDateString('th-TH',{day:'numeric',timeZone:'Asia/Bangkok'}),
       m:dt.toLocaleDateString('th-TH',{month:'short',timeZone:'Asia/Bangkok'})
      };
     }catch{return {d:'—',m:''}}
    };
    const topicOf=(r,classTitle)=>{
     const raw=String(r.topic||r.title||'').trim();
     const cleaned=raw.replace(/^คลิปย้อนหลัง\s*[·\-:]\s*/,'').trim();
     if(r.topic&&r.topic.trim())return r.topic.trim();
     if(classTitle&&cleaned.startsWith(classTitle)){
      const rest=cleaned.slice(classTitle.length).replace(/^[\s·\-:()]+/,'').replace(/\)+$/,'').trim();
      if(rest)return rest;
     }
     return cleaned||r.chapter||'บทเรียนย้อนหลัง';
    };
    const openReplayGroup=(title,items,startIdx=0)=>{
     const first=items[startIdx]||items[0]||{};
     const synthetic={
      id:'replay-'+title,
      title,
      teacher:first.teacher||'BioAre',
      about:'คลิปเรียนย้อนหลังประจำคลาสเรียน',
      owned:true,
      isReplay:true,
      days:365,
      price:0,
      chapter_sheets:[],
      lessons:items.map(r=>({
       id:r.id,
       chapter:r.chapter||'รายการคลิปย้อนหลัง (เรียงตามวันที่สอน)',
       title:(r.lessonDate?fmtD(r.lessonDate)+' · ':'')+topicOf(r,title),
       duration:Number(r.duration||0),
       path:r.path||'',
       sheet:r.sheet||'',
       free:false,
       done:false,
       seconds:0
      }))
     };
     outline(synthetic);
     if(items[startIdx]?.path)setTimeout(()=>panel.querySelector('[data-clip="'+startIdx+'"]')?.click(),30);
    };

    if(replayGroupBy==='class'){
     const grouped=new Map();
     cachedReplays.forEach(r=>{
      const key=(r.groupId||'')+'|'+(r.courseId||'')+'|'+(r.groupName||r.courseName||r.subject||'เรียนย้อนหลัง');
      if(!grouped.has(key))grouped.set(key,{
       title:r.groupName||r.courseName||r.subject||'คลิปเรียนย้อนหลัง',
       teacher:r.teacher||'BioAre',
       teacher_image:r.teacherImage||'',
       cover:r.cover||'',
       subject:'เรียนย้อนหลัง',
       items:[]
      });
      grouped.get(key).items.push(r);
     });
     for(const grp of grouped.values()){
      const latest=grp.items[0];
      const dirMatch=dir.data?.find(x=>(latest.courseId&&x.id===latest.courseId)||(x.teacher===grp.teacher&&x.cover));
      const coverCard=BioCards30.cover({
       title:grp.title,
       teacher:grp.teacher,
       teacher_image:grp.teacher_image||dirMatch?.teacher_image||'',
       cover:grp.cover||dirMatch?.cover||'',
       subject:grp.items.length+' คลิปย้อนหลัง',
       slug:dirMatch?.slug||BioCards30.slug(grp.teacher),
       kind:'video'
      }).replace('วิดีโอคอร์ส','เรียนย้อนหลัง');
      const rowsHtml=grp.items.slice(0,3).map((r,idx)=>{
       const dm=fmtDayShort(r.lessonDate);
       const topicTxt=topicOf(r,grp.title);
       const subLine=[r.chapter,r.duration?clock(r.duration):''].filter(Boolean).join(' · ');
       return `<button type="button" class="rp-ep30" data-rp-ep="${idx}">
        <span class="rp-ep-date30"><b>${esc(dm.d)}</b><small>${esc(dm.m)}</small></span>
        <span class="rp-ep-body30"><strong>${esc(topicTxt)}</strong>${subLine?`<small>${esc(subLine)}</small>`:''}</span>
        <span class="rp-ep-go30">▶</span>
       </button>`;
      }).join('');
      const card=document.createElement('article');
      card.className='tile30 rp-card30';
      card.innerHTML=coverCard+
       '<div class="watch30">'+
        '<div class="rp-ep-list30">'+rowsHtml+'</div>'+
        '<button type="button" class="rp-open-btn30">'+icon('play')+(grp.items.length>1?'ดูย้อนหลังทั้งหมด ('+grp.items.length+' คลิป)':'เข้าดูคลิปย้อนหลัง')+'</button>'+
       '</div>';
      card.querySelectorAll('[data-rp-ep]').forEach(ep=>{
       ep.onclick=()=>openReplayGroup(grp.title,grp.items,Number(ep.dataset.rpEp));
      });
      card.querySelector('.rp-open-btn30').onclick=()=>openReplayGroup(grp.title,grp.items,0);
      node.append(card);
     }
     return;
    }

    // Chapter or Latest Date clean compact list (Date -> Topic)
    const grouped=new Map();
    cachedReplays.forEach(r=>{
     const k=replayGroupBy==='chapter'?(r.chapter||'บทเรียนทั่วไป'):(r.lessonDate?fmtD(r.lessonDate):'ไม่ระบุวันที่');
     if(!grouped.has(k))grouped.set(k,[]);
     grouped.get(k).push(r);
    });
    for(const [label,items] of grouped.entries()){
     const sec=document.createElement('section');sec.className='rp-student-sec30';
     sec.innerHTML=`<header class="rp-student-head30"><strong>${esc(label)}</strong><span>${items.length} คลิป</span></header><div>${items.map((r,idx)=>{
      const dm=fmtDayShort(r.lessonDate);
      const classTitle=r.groupName||r.courseName||r.subject||'';
      const topicTxt=topicOf(r,classTitle);
      const line=[classTitle,r.teacher,r.duration?clock(r.duration):''].filter(Boolean).join(' · ');
      return `<div class="rp-student-row30">
       <span class="rp-ep-date30"><b>${esc(dm.d)}</b><small>${esc(dm.m)}</small></span>
       <div class="rp-student-meta30">
        <strong>${esc(topicTxt)}</strong>
        <p class="rp-student-line30">${esc(line)}</p>
       </div>
       <button type="button" class="rp-student-play30" data-rp-idx="${idx}" ${!r.path?'disabled':''}>${r.path?icon('play')+'ดูคลิป':'รอคลิป'}</button>
      </div>`;
     }).join('')}</div>`;
     sec.querySelectorAll('[data-rp-idx]').forEach(btn=>{
      btn.onclick=()=>openReplayGroup(label,items,Number(btn.dataset.rpIdx));
     });
     node.append(sec);
    }
    return;
   }
   if(heroH1)heroH1.textContent='วิดีโอคอร์สของฉัน';
   const topH=$('shelf30')?.querySelector('.top30 h2');if(topH)topH.textContent='คอร์สของฉัน';
   $('progress30').textContent=mine.length?'เรียนจบแล้ว '+mine.reduce((a,c)=>a+completed(c),0)+' จาก '+mine.reduce((a,c)=>a+c.lessons.length,0)+' บทเรียน':'วิดีโอที่เปิดสิทธิ์แล้วจะอยู่ที่นี่';
   node.replaceChildren();
   const fmtExp=iso=>{try{return iso?new Date(iso).toLocaleDateString('th-TH',{day:'numeric',month:'short',year:'2-digit',timeZone:'Asia/Bangkok'}):''}catch{return ''}};
   for(const c of mine){
    const course=dir.data?.find(x=>x.kind==='video'&&x.id===c.id);
    const card=document.createElement('article');card.className='tile30';
    const upcoming=c.lessons.find(l=>l.path&&!l.done&&l.seconds>0)||c.lessons.find(l=>l.path&&!l.done)||c.lessons.find(l=>l.path);
    const remBadge=c.days_left!=null
     ? `<div class="rem30 ${c.days_left<=14?'is-warn':''}"><span><i class="rem-dot30"></i>เหลือ ${c.days_left} วัน</span>${c.expires_at?`<small>หมดอายุ ${esc(fmtExp(c.expires_at))}</small>`:''}</div>`
     : `<div class="rem30 is-neutral"><span>⏳ อายุคอร์ส ${esc(c.days||180)} วันนับจากวันสมัคร</span></div>`;
    card.innerHTML=BioCards30.cover({...c,kind:'video',subject:course?.subject||'วิดีโอคอร์ส',slug:course?.slug})+'<div class="watch30"><div class="info30"><span>'+completed(c)+' / '+c.lessons.length+' บทเรียน</span><strong>'+percent(c)+'%</strong></div><progress max="100" value="'+percent(c)+'"></progress>'+remBadge+(upcoming?'<div class="lesson30"><span class="l-ico30">'+BioCards30.icon('video')+'</span><div class="l-txt30"><b>'+esc(upcoming.title)+'</b><time>'+esc(clock(upcoming.duration||0))+'</time></div></div>':'')+'<button type="button" class="cta30">'+icon('play')+(percent(c)===100?'ทบทวนบทเรียน':c.lessons.some(l=>l.seconds||l.done)?'เรียนต่อ':'เริ่มเรียน')+'</button></div>';
    card.querySelector('button').onclick=()=>{outline(c);$('continue27')?.click()};node.append(card);
   }
   for(const c of pending)node.append(Object.assign(document.createElement('p'),{textContent:c.title+' · รอตรวจสอบการชำระเงิน'}));
   if(!mine.length&&!pending.length)node.textContent='ยังไม่มีวิดีโอคอร์สที่เปิดสิทธิ์ เลือกลงคอร์สเพื่อดูบทเรียนตัวอย่างได้เลย';
   if(requestedVideo&&requestedVideo!=='all'){
    const want=requestedVideo;requestedVideo=null;
    const wantLesson=requestedLesson;requestedLesson=null;
    const wantTime=requestedTime;requestedTime=0;
    const target=mine.find(c=>String(c.id)===String(want));
    if(target){
     let lIdx=-1;
     if(wantLesson!=null&&wantLesson!==''){
      lIdx=target.lessons.findIndex((l,idx)=>String(l.id)===String(wantLesson)||String(idx)===String(wantLesson));
      if(lIdx>=0&&wantTime>0&&!target.lessons[lIdx].done)target.lessons[lIdx].seconds=Math.floor(wantTime);
     }
     outline(target);
     if(lIdx>=0&&panel.querySelector('[data-clip="'+lIdx+'"]'))panel.querySelector('[data-clip="'+lIdx+'"]').click();
     else $('continue27')?.click();
    }
   }
  }catch{$('progress30').textContent='ยังโหลดวิดีโอไม่ได้';node.innerHTML='<button type="button">ลองอีกครั้ง</button>';node.firstChild.onclick=shelf}
 }
 const valid=()=>library?!!viewerId:memberCheckout.active&&memberCheckout.user?.id&&$('pdpaCheck').checked;

 const icon=(kind)=>{
  const paths={
   play:'M8 5v14l11-7Z',pause:'M7 5v14M17 5v14',next:'M6 5v14l10-7Z M19 5v14',video:'M3 6h12v12H3z M15 10l6-3v10l-6-3',
   arrow:'M4 12h16m-7-7 7 7-7 7',back:'M20 12H4m7-7-7 7 7 7',chev:'M6 9l6 6 6-6',
   clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M12 6v6l4 2',check:'m5 12 4 4 10-10',
   book:'M3 5Q7 3 12 6Q17 3 21 5v14q-4-2-9 1-5-3-9-1zM12 6v14',
   file:'M5 3h9l5 5v13H5z M14 3v6h5M9 13h6M9 17h4',
   lock:'M5 10h14v10H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v2',
   screen:'M2 4h20v13H2zM8 21h8M12 17v4M10 8l4 2.5-4 2.5Z',
   search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0M15 15l6 6',
   gear:'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-3a7.5 7.5 0 0 0-.1-1l2-1.5-2-3.4-2.3 1a7.3 7.3 0 0 0-1.7-1L15 3h-6l-.3 2.5a7.3 7.3 0 0 0-1.7 1l-2.3-1-2 3.4 2 1.5a7.5 7.5 0 0 0 0 2l-2 1.5 2 3.4 2.3-1a7.3 7.3 0 0 0 1.7 1L9 21h6l.3-2.5a7.3 7.3 0 0 0 1.7-1l2.3 1 2-3.4-2-1.5c.1-.3.1-.7.1-1Z',
   vol:'M11 5 6 9H2v6h4l5 4V5Zm4.5 3.5a5 5 0 0 1 0 7m3-10a9 9 0 0 1 0 13',
   mute:'M11 5 6 9H2v6h4l5 4V5Zm11 4-6 6m0-6 6 6',
   fs:'M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3',
   fsExit:'M4 14h6v6M20 10h-6V4M14 10l7-7M10 14l-7 7'
  };
  return `<svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" class="vc-i" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[kind]}"/></svg>`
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
  const chapSheetMap=new Map((c.chapter_sheets||[]).map(cs=>[String(cs.chapter||'').trim(),cs]));
  const row=(i,l,gIdx,sIdx)=>`<button type="button" class="vc-clip" data-clip="${i}" data-done="${Boolean(l.done)}" ${l.path?'':'disabled'}>
    <i>${icon(l.done?'check':l.path?'play':c.owned?'clock':'lock')}</i><span><em class="vc-cnum30">${gIdx+1}.${sIdx+1}</em><b>${esc(l.title)}</b>
    ${l.preview&&!c.owned?'<b class="vc-free">เรียนฟรี</b>':''}
    ${!l.path&&c.owned?'<small class="vc-soon30">กำลังอัปเดตคลิป</small>':''}
    ${l.seconds>0&&!l.done?`<small>ดูถึง ${clock(l.seconds)}</small>`:''}</span>
    <time>${l.duration?clock(l.duration):''}</time></button>`;
  const chapters=[...groups.entries()].map(([title,items],idx)=>{
   const open=items.some(([i])=>i===resume())||(resume()<0&&!idx);
   const cs=chapSheetMap.get(String(title||'').trim());
   const sheetBar=cs&&c.owned?`<div class="vc-chap-sheet-row30"><button type="button" class="vc-chap-sheet30" data-chap-sheet="${esc(cs.path)}">${icon('file')}<span>${esc(cs.title||'ดาวน์โหลดชีทประจำบท')}</span></button></div>`:'';
   return `<details ${open?'open':''}><summary><span class="vc-chapno">${String(idx+1).padStart(2,'0')}</span>
    <span class="vc-chap-txt30"><b>${esc(title)}</b><small>${[items.length+' คลิป',totalTime(items.map(x=>x[1]))].filter(Boolean).join(' · ')}</small></span>${icon('chev')}</summary>
    ${sheetBar}<div class="vc-clip-list30">${items.map(([i,l],sIdx)=>row(i,l,idx,sIdx)).join('')}</div></details>`
  }).join('');
  const info=c.isReplay
   ? `<div class="vc-pl-head30"><div class="vc-pl-top30"><div><small>CLASS REPLAY</small><strong>คลิปเรียนย้อนหลังประจำคลาส</strong></div><span class="vc-pl-pct30">${c.lessons.length} คลิป</span></div><p class="vc-pl-sub30">เลือกวันที่หรือหัวข้อด้านล่างเพื่อรับชมย้อนหลังได้ทันที</p></div>`
   : c.owned
   ? `<div class="vc-pl-head30"><div class="vc-pl-top30"><div><small>COURSE PROGRESS</small><strong id="done27"></strong></div><span class="vc-pl-pct30" id="ring27">0%</span></div><div class="vc-pl-track30"><span id="progFill27" style="width:0%"></span></div><p class="vc-pl-sub30" id="target27"></p>${control('เริ่มเรียน','continue27','play')}</div>`
   : `<div class="vc-offer">${stats(c)}<p>${esc(c.about)}</p>${c.pending?'<strong>ส่งใบสมัครแล้ว · รอตรวจสอบการชำระเงิน</strong>':control('สมัครคอร์สนี้ · '+money(c),'join27')}</div>`;
  const expChip=c.isReplay
   ? `<span class="vc-chip30 is-purple">📼 ห้องเรียนย้อนหลัง</span>`
   : c.owned&&c.days_left!=null
   ? `<span class="vc-chip30 ${c.days_left<=14?'is-warn':'is-ok'}"><i class="rem-dot30"></i>เหลือ ${c.days_left} วัน${c.expires_at?' · หมดอายุ '+new Date(c.expires_at).toLocaleDateString('th-TH',{day:'numeric',month:'short',year:'2-digit',timeZone:'Asia/Bangkok'}):''}</span>`
   : `<span class="vc-chip30">⏳ อายุคอร์ส ${c.days} วัน</span>`;
  const tKey=art(c);
  const tFallback=tKey==='ar'?'../website/assets/ar-profile.webp':'../website/portraits/'+tKey+'.webp';
  const teacherPhoto=(c.teacher_image&&/^https:\/\//i.test(c.teacher_image)&&!/pic\.in\.th/i.test(c.teacher_image))?c.teacher_image:tFallback;
  const classroomBody=
   `<div class="vc-studio-bar30">`+
    `<div class="vc-course-id30">`+
     `<img class="vc-t-av30" src="${esc(teacherPhoto)}" alt="${esc(c.teacher)}" onerror="this.onerror=null;this.src='../website/assets/mito.svg'">`+
     `<div class="vc-course-titles30"><h2>${esc(c.title)}</h2><div class="vc-course-chips30"><span class="vc-chip30 is-tutor">${esc(c.teacher)}</span>${expChip}</div></div>`+
    `</div>`+
   `</div>`+
   `<div class="vc-workspace30">`+
    `<div class="vc-stage-col30"><div id="watch27"></div>${!c.owned?`<div class="vc-summary" id="summary27">${info}</div>`:''}</div>`+
    `<aside class="vc-side-col30"><div class="vc-playlist30">${c.owned?`<div id="summary27">${info}</div>`:''}<div class="vc-pl-label30"><h3>${c.isReplay?'รายการคลิปย้อนหลัง':'สารบัญบทเรียน'}</h3><span>${groups.size} บท · ${c.lessons.length} คลิป</span></div><div class="vc-chapters30">${chapters}</div></div></aside>`+
   `</div>`;
  draw(c.title,'',classroomBody,catalog,'outline',c.isReplay?'เรียนย้อนหลัง':c.owned?'ห้องเรียนของฉัน':'รายละเอียดคอร์ส',art(c));
  panel.querySelector('.vc-head')?.remove();
  if(c.isReplay&&$('back27'))$('back27').innerHTML=icon('back')+'เรียนย้อนหลัง';
  // Load Video Course Chapter Quizzes from Cloudflare Exam API (non-blocking, v30.70)
  if(c.owned&&!c.isReplay){
   (async()=>{
    try{
     const examApi=String(window.BIOARE_EXAM_API||window.BIOARE_CONFIG?.EXAM_API_URL||'https://bioare-exam-api.arewarin-biology.workers.dev').replace(/\/+$/,'');
     const {data:ses}=await db().auth.getSession();
     const tk=ses?.session?.access_token||'';
     const [r, asgR] = await Promise.all([
      fetch(`${examApi}/api/exam/chapter-quizzes?course_id=${encodeURIComponent(c.id)}`,{headers:tk?{Authorization:'Bearer '+tk}:{}}),
      fetch(`${examApi}/api/exam/my-assignments?course_id=${encodeURIComponent(c.id)}`,{headers:tk?{Authorization:'Bearer '+tk}:{}}).catch(()=>null)
     ]);
     const qData = r.ok ? await r.json().catch(()=>({})) : {};
     const asgData = asgR && asgR.ok ? await asgR.json().catch(()=>({})) : {};
     const asgMapped = (asgData?.assignments||[]).map(a=>({
      id: a.id,
      title: a.title,
      chapter: a.chapter || '',
      question_count: a.question_count || 10,
      duration_minutes: a.duration_minutes || 20,
      pass_percent: a.pass_percent || 60,
      is_assignment: true,
      my_stats: a.my_best ? { passed: a.my_best.passed, best_score: a.my_best.score, max_score: a.my_best.max_score, best_percent: a.my_best.percent } : null
     }));
     const qList=[...(qData?.quizzes||[]), ...asgMapped];
     if(!qList.length)return;
     const placed=new Set();
     const makeQuizBar=(q)=>{
      const ms=q.my_stats;
      const pillHtml=ms
       ?`<span style="display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;font:800 11px/1.2 Anuphan,sans-serif;background:${ms.passed?'#ecfdf5':'#fff1f2'};color:${ms.passed?'#047857':'#be123c'}">${ms.passed?'🏆 ผ่านแล้ว':'💪 ทำแล้ว'} ${ms.best_score}/${ms.max_score} (${ms.best_percent}%)</span>`
       :`<span style="display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;font:700 11px/1.2 Anuphan,sans-serif;background:#efeaff;color:#5535c1">ยังไม่ได้ทำ</span>`;
      const bar=document.createElement('div');
      bar.style.cssText='padding:12px 14px;border-top:1px dashed #dfd6fb;background:linear-gradient(125deg,#faf8ff,#f3f0ff);display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap';
      bar.setAttribute('data-ch-quiz',q.id);
      const href=q.is_assignment
       ? `../exam/index.html?assign=${encodeURIComponent(q.id)}&return=${encodeURIComponent(location.href)}`
       : `../exam/index.html?quiz=${encodeURIComponent(q.id)}&return=${encodeURIComponent(location.href)}`;
      bar.innerHTML=`<div style="min-width:0;display:grid;gap:4px"><div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap"><strong style="font:800 13.5px/1.3 Anuphan,sans-serif;color:#351f82">${q.is_assignment?'📋':'📝'} ${esc(q.title)}</strong>${pillHtml}</div><small style="font-size:12px;color:#6c628d">${q.question_count} ข้อ · จับเวลา ${q.duration_minutes} นาที · เกณฑ์ผ่าน ${q.pass_percent||60}%</small></div><a href="${href}" style="padding:8px 14px;border-radius:11px;background:linear-gradient(120deg,#7c5ae8,#5839c7);color:#fff;font:750 12.5px Anuphan,sans-serif;text-decoration:none;white-space:nowrap;box-shadow:0 8px 16px -10px rgba(88,57,199,.65)">${ms?'ทำซ้ำ / เพิ่มคะแนน →':q.is_assignment?'เริ่มทำการบ้าน →':'เริ่มสอบท้ายบท →'}</a>`;
      return bar;
     };
     panel.querySelectorAll('details').forEach(det=>{
      const chTitle=(det.querySelector('.vc-chap-txt30 b')?.textContent||det.querySelector('summary span:nth-child(2)')?.firstChild?.textContent||'').trim();
      const matched=qList.filter(q=>q.chapter===chTitle||(chTitle&&q.chapter&&(chTitle.includes(q.chapter)||q.chapter.includes(chTitle))));
      matched.forEach(q=>{
       if(det.querySelector('[data-ch-quiz="'+q.id+'"]'))return;
       placed.add(q.id);
       det.append(makeQuizBar(q));
      });
     });
     const leftover=qList.filter(q=>!placed.has(q.id));
     if(leftover.length){
      const pl=panel.querySelector('.vc-playlist30');
      if(pl){
       const box=document.createElement('div');
       box.style.cssText='margin-top:12px;border-radius:16px;overflow:hidden;border:1px solid #dfd6fb;background:#fff';
       box.innerHTML='<div style="padding:10px 14px;background:#f3efff;font:800 13px Anuphan,sans-serif;color:#4527a8">📝 แบบทดสอบท้ายบทประจำคอร์ส</div>';
       leftover.forEach(q=>box.append(makeQuizBar(q)));
       pl.append(box);
      }
     }
    }catch{}
   })();
  }
  const progress=()=>{
   if(!c.owned||!$('ring27'))return;
   const n=percent(c),i=resume();
   $('ring27').textContent=n+'%';
   const fillEl=$('progFill27');if(fillEl)fillEl.style.width=n+'%';
   $('done27').textContent='เรียนจบแล้ว '+completed(c)+' / '+c.lessons.length+' บท';
   $('target27').textContent=n===100?'🎉 เรียนครบทุกบทแล้ว':(c.lessons[i]?.title?'ถัดไป: '+c.lessons[i].title:'');
   $('continue27').innerHTML=(n===100?'ทบทวนบทเรียน':completed(c)||c.lessons[i]?.seconds?'เรียนต่อ':'เริ่มเรียน')+icon('play');
   $('continue27').disabled=i<0;$('continue27').onclick=()=>play(i);
   window.BioELearning30?.onCourseOpen?.(c);
  };progress();
  const file=async path=>{
   if(/^https:\/\//i.test(path))return path;
   const result=await db().storage.from('bioare-course27').createSignedUrl(path,3600);
   if(result.error||!result.data?.signedUrl)throw Error();return result.data.signedUrl
  };
  panel.querySelectorAll('[data-chap-sheet]').forEach(btn=>{
   btn.onclick=async()=>{
    if(window.BioELearning30?.openSplitSheet&&$('watch27')?.querySelector('.vc-player')){
     window.BioELearning30.openSplitSheet(btn.dataset.chapSheet,btn.textContent?.trim()||'ชีทประจำบท');
     return;
    }
    btn.disabled=true;
    try{
     const url=await file(btn.dataset.chapSheet);
     window.open(url,'_blank','noopener,noreferrer');
    }catch{alert('เปิดชีทประจำบทไม่สำเร็จ กรุณาลองใหม่อีกครั้ง')}
    finally{btn.disabled=false}
   };
  });
  const parseEmbed=url=>{
   if(!/^https:\/\//i.test(url))return null;
   try{
    const u=new URL(url),h=u.hostname.toLowerCase();
    // YouTube (watch, youtu.be, shorts, embed) -> locked custom player
    if(h.includes('youtu.be')||h.includes('youtube.com')||h.includes('youtube-nocookie.com')){
     let id=u.searchParams.get('v')||'';
     if(!id){const m=u.pathname.match(/^\/(?:embed|shorts|live)\/([a-zA-Z0-9_-]{6,})/)|| (h.includes('youtu.be')&&u.pathname.match(/^\/([a-zA-Z0-9_-]{6,})/));if(m)id=m[1]}
     const ytOrigin=location.protocol==='https:'?'&origin='+encodeURIComponent(location.origin):'';
     if(id)return {kind:'youtube',id,url:'https://www.youtube.com/embed/'+encodeURIComponent(id)+'?controls=0&rel=0&iv_load_policy=3&cc_load_policy=0&disablekb=1&fs=0&playsinline=1&modestbranding=1&enablejsapi=1'+ytOrigin};
    }
    // Google Drive (file/d/ID/view or open?id=ID) -> preview with pop-out blocker
    if(h==='drive.google.com'){
     const m=u.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
     const id=(m&&m[1])||u.searchParams.get('id')||'';
     if(id)return {kind:'drive',id,url:'https://drive.google.com/file/d/'+encodeURIComponent(id)+'/preview'};
    }
    // Cloudflare Stream iframe
    if((h.includes('cloudflarestream.com')||h.includes('videodelivery.net'))&&!/\.(mp4|webm|m3u8)(\?|$)/i.test(u.pathname)){
     return {kind:'stream',url:url.includes('/iframe')?url:url.replace(/\/+$/,'')+'/iframe'};
    }
   }catch{}
   return null;
  };
 let activeCleanup=()=>{};
 function mountPageShield(getIsIframeEmbed,onPauseMedia){
  pageShieldCleanup();
  document.body.classList.add('vc-protected30');
  let curtain=document.getElementById('vcPageCurtain30');
  if(!curtain){
   curtain=document.createElement('div');
   curtain.id='vcPageCurtain30';
   curtain.setAttribute('role','alert');
   curtain.innerHTML='<strong>🛡️ ระบบป้องกันการแคปและแชร์หน้าจอ BioAre</strong><small id="vcCurtainReason30">หน้าจอถูกซ่อนอัตโนมัติเพื่อความปลอดภัยของเนื้อหาคอร์สเรียน (ห้ามบันทึกภาพ อัดวิดีโอ หรือแชร์หน้าจอ)</small><span>▶ แตะเพื่อกลับเข้าเรียน</span>';
   document.body.append(curtain);
  }
  const setReason=txt=>{const el=document.getElementById('vcCurtainReason30');if(el&&txt)el.textContent=txt};
  const engage=(reason)=>{
   setReason(reason||'ตรวจพบการสลับหน้าต่าง แคปหน้าจอ หรือแชร์หน้าจอ — ระบบซ่อนเนื้อหาอัตโนมัติ');
   document.body.classList.add('vc-page-blackout30');
   document.getElementById('vcStage27')?.classList.add('is-blackout');
   try{onPauseMedia?.()}catch{}
  };
  const disengage=()=>{
   if(!document.hasFocus())return;
   document.body.classList.remove('vc-page-blackout30');
   document.getElementById('vcStage27')?.classList.remove('is-blackout');
  };
  curtain.onclick=disengage;

  // Intercept browser screen-share / tab-capture API (getDisplayMedia)
  const md=navigator.mediaDevices;
  const origGetDisplay=md&&typeof md.getDisplayMedia==='function'?md.getDisplayMedia.bind(md):null;
  if(md&&origGetDisplay){
   try{
    md.getDisplayMedia=async()=>{
     engage('ไม่อนุญาตให้แชร์หน้าจอหรือบันทึกแท็บขณะเปิดเนื้อหาคอร์สเรียน BioAre');
     throw new DOMException('Screen sharing is disabled in BioAre Classroom','NotAllowedError');
    };
   }catch{}
  }

  const onVis=()=>{if(document.hidden)engage('ระบบซ่อนหน้าจออัตโนมัติเมื่อสลับแท็บหรือเปิดแอปจับภาพ')};
  let blurCheckTimer=null;
  const onBlur=()=>{
   clearTimeout(blurCheckTimer);
   if(getIsIframeEmbed?.()){
    blurCheckTimer=setTimeout(()=>{
     if(document.activeElement?.tagName==='IFRAME'&&document.hasFocus())return;
     engage('ตรวจพบการเปลี่ยนโฟกัส / เปิดเครื่องมือจับภาพหรือแชร์หน้าจอ');
    },40);
   }else{
    engage('ตรวจพบการเปลี่ยนโฟกัส / เปิดเครื่องมือจับภาพหรือแชร์หน้าจอ');
   }
  };
  const onKey=e=>{
   const k=String(e.key||'').toLowerCase();
   const isCapture=k==='printscreen'||e.keyCode===44||k==='f12'
    ||((e.ctrlKey||e.metaKey)&&k==='p')
    ||((e.ctrlKey||e.metaKey)&&e.shiftKey&&['i','j','c','s','3','4','5','6'].includes(k))
    ||(e.metaKey&&e.shiftKey&&['3','4','5','6','s'].includes(k));
   if(isCapture){
    try{e.preventDefault();e.stopPropagation()}catch{}
    engage('ตรวจพบปุ่มลัดแคปหน้าจอหรือเครื่องมือตรวจสอบ — เนื้อหาถูกซ่อนทันที');
    if(k==='printscreen'||e.keyCode===44){try{navigator.clipboard?.writeText?.('BioAre Protected Content')}catch{}}
   }
  };
  const onCtx=e=>{e.preventDefault();return false};
  const onCopy=e=>{e.preventDefault();return false};
  const onPip=()=>{
   try{if(document.pictureInPictureElement)document.exitPictureInPicture?.()}catch{}
   engage('ไม่อนุญาตให้เปิดโหมด Picture-in-Picture เพื่อป้องกันการอัดหน้าจอ');
  };
  // Detect newly opened docked DevTools relative to initial window chrome (avoids false positives on sidebars/DPI)
  const baseDw=Math.max(0,Math.abs((window.outerWidth||0)-(window.innerWidth||0)));
  const baseDh=Math.max(0,Math.abs((window.outerHeight||0)-(window.innerHeight||0)));
  const devTimer=setInterval(()=>{
   if(window.innerWidth<640)return;
   const dw=Math.abs((window.outerWidth||0)-(window.innerWidth||0));
   const dh=Math.abs((window.outerHeight||0)-(window.innerHeight||0));
   if((dw-baseDw)>180||(dh-baseDh)>200)engage('กรุณาปิดเครื่องมือนักพัฒนา (DevTools) ก่อนรับชมบทเรียน');
  },1500);

  document.addEventListener('visibilitychange',onVis);
  window.addEventListener('blur',onBlur);
  window.addEventListener('keydown',onKey,true);
  window.addEventListener('keyup',onKey,true);
  document.addEventListener('contextmenu',onCtx,true);
  document.addEventListener('copy',onCopy,true);
  document.addEventListener('enterpictureinpicture',onPip,true);

  pageShieldCleanup=()=>{
   clearTimeout(blurCheckTimer);
   clearInterval(devTimer);
   document.removeEventListener('visibilitychange',onVis);
   window.removeEventListener('blur',onBlur);
   window.removeEventListener('keydown',onKey,true);
   window.removeEventListener('keyup',onKey,true);
   document.removeEventListener('contextmenu',onCtx,true);
   document.removeEventListener('copy',onCopy,true);
   document.removeEventListener('enterpictureinpicture',onPip,true);
   if(md&&origGetDisplay){try{md.getDisplayMedia=origGetDisplay}catch{}}
   document.body.classList.remove('vc-protected30','vc-page-blackout30');
  };
  return {engage,disengage};
 }
 // Clean up full-page shield when returning to shelf or leaving outline
 const origBack=$('back27')?.onclick;
 if($('back27'))$('back27').onclick=()=>{activeCleanup();pageShieldCleanup();origBack?.()};
 let pauseActiveMedia=()=>{panel.querySelector('video')?.pause()};
 let isCurrentIframeEmbed=false;
 const pageShield=mountPageShield(()=>isCurrentIframeEmbed,()=>pauseActiveMedia());

  async function play(i){
   const lesson=c.lessons[i],slot=$('watch27');if(!lesson?.path||!slot)return;
   const request=++version;
   activeCleanup();activeCleanup=()=>{};
   slot.querySelector('video')?.pause();
   slot.textContent='กำลังเปิดบทเรียน…';
   const active=panel.querySelector('[data-clip="'+i+'"]');
   panel.querySelector('[aria-current]')?.removeAttribute('aria-current');
   active.setAttribute('aria-current','true');active.closest('details').open=true;
   try{
    const embed=parseEmbed(lesson.path);
    isCurrentIframeEmbed=!!(embed&&embed.kind!=='youtube');
    const videoURL=embed?embed.url:await file(lesson.path);if(request!==version)return;
    const nowClock=()=>new Date().toLocaleTimeString('th-TH',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Bangkok'});
    const baseTag=viewerTag||(memberCheckout?.user?.email?memberCheckout.user.email+' · '+memberCheckout.user.id.slice(0,6).toUpperCase():'BioAre Protected');
    const wmText=baseTag+' · '+nowClock();
    const wmGridHtml=`<div class="vc-wm-grid30" id="vcWmGrid27" aria-hidden="true">${Array.from({length:9},()=>`<span>${esc(wmText)}</span>`).join('')}</div>`;
    const blackoutHtml=`<div class="vc-blackout30" id="vcBlackout27" role="alert"><strong>🛡️ ระบบป้องกันการแคปและแชร์หน้าจอ BioAre</strong><small>วิดีโอถูกซ่อนและหยุดชั่วคราวเพื่อความปลอดภัยของเนื้อหาคอร์สเรียน</small><span>▶ แตะเพื่อเรียนต่อ</span></div>`;
    const customBarHtml=(prefix)=>`<div class="vc-bar30" id="${prefix}Bar27">`+
     `<div class="vc-seek-row30"><input type="range" id="${prefix}Seek" min="0" max="100" value="0" step="0.1" style="--p:0%" aria-label="ตำแหน่งเวลา"></div>`+
     `<div class="vc-ctrl-row30">`+
      `<button type="button" class="vc-b" id="${prefix}PlayBtn" aria-label="เล่น/หยุด">${icon('play')}</button>`+
      `<button type="button" class="vc-b vc-skip" id="${prefix}Back10" title="ย้อน 10 วินาที">↺10</button>`+
      `<button type="button" class="vc-b vc-skip" id="${prefix}Fwd10" title="ข้าม 10 วินาที">↻10</button>`+
      `<span class="vc-t30" id="${prefix}Time">0:00 / 0:00</span>`+
      `<span class="vc-ctrl-spacer30"></span>`+
      `<div class="vc-qwrap30"><button type="button" class="vc-b vc-qbtn30" id="${prefix}Qual" title="ตั้งค่าความคมชัดและความเร็ว" aria-label="ตั้งค่าวิดีโอ">${icon('gear')}</button><div class="vc-qmenu30" id="${prefix}QualMenu" hidden></div></div>`+
      `<button type="button" class="vc-b" id="${prefix}Mute" title="เสียง" aria-label="เสียง">${icon('vol')}</button>`+
      `<button type="button" class="vc-b" id="${prefix}Full" title="เต็มจอ" aria-label="เต็มจอ">${icon('fs')}</button>`+
     `</div>`+
    `</div>`;
    const skipToastHtml=`<div class="vc-skip-toast30 is-left" id="vcSkipL27">↺ 10 วิ</div><div class="vc-skip-toast30 is-right" id="vcSkipR27">↻ 10 วิ</div>`;
    const usesCustomBar=embed?.kind==='youtube'||!embed;
    let stageHtml='';
    if(embed?.kind==='youtube'){
     stageHtml=
      `<div class="vc-stage vc-locked-yt" id="vcStage27">`+
       `<div class="vc-yt-framebox30"><div class="vc-yt-crop"><div id="ytMount27"></div></div></div>`+
       `<div class="vc-yt-shield" id="ytShield27" title="แตะเพื่อเล่น/หยุด · แตะซ้ำ 2 ครั้งซ้าย/ขวาเพื่อข้าม 10 วิ"></div>`+
       `<div class="vc-yt-cover" id="ytCover27"><button type="button" class="vc-bigplay" aria-label="เล่นวิดีโอ">${icon('play')}<span>กดเพื่อเริ่มเรียน</span></button><small>${esc(lesson.title)}</small></div>`+
       skipToastHtml+
       wmGridHtml+
       `<div class="vc-wm30" id="vcWm27">${esc(wmText)}</div>`+
       blackoutHtml+
      `</div>`+
      customBarHtml('yt');
    }else if(embed?.kind==='drive'){
     stageHtml=
      `<div class="vc-stage vc-locked-drive" id="vcStage27">`+
       `<div class="vc-drive-scaler30" id="vcDriveScaler27"><iframe src="${esc(videoURL)}" title="${esc(lesson.title)}" allow="autoplay; fullscreen" allowfullscreen referrerpolicy="no-referrer"></iframe></div>`+
       `<div class="vc-drive-blocker" title="ป้องกันการคัดลอกลิงก์">BioAre</div>`+
       wmGridHtml+
       `<div class="vc-wm30" id="vcWm27">${esc(wmText)}</div>`+
       blackoutHtml+
      `</div>`;
    }else if(embed){
     stageHtml=
      `<div class="vc-stage" id="vcStage27">`+
       `<iframe src="${esc(videoURL)}" title="${esc(lesson.title)}" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`+
       wmGridHtml+
       `<div class="vc-wm30" id="vcWm27">${esc(wmText)}</div>`+
       blackoutHtml+
      `</div>`;
    }else{
     stageHtml=
      `<div class="vc-stage" id="vcStage27">`+
       `<video playsinline controlslist="nodownload noplaybackrate" disablepictureinpicture preload="metadata" aria-label="${esc(lesson.title)}"></video>`+
       `<div class="vc-stage-tap30" id="nvShield27" title="แตะเพื่อเล่น/หยุด · แตะซ้ำ 2 ครั้งซ้าย/ขวาเพื่อข้าม 10 วิ"></div>`+
       skipToastHtml+
       wmGridHtml+
       `<div class="vc-wm30" id="vcWm27">${esc(wmText)}</div>`+
       blackoutHtml+
      `</div>`+
      customBarHtml('nv');
    }

    slot.innerHTML=`<div class="vc-player">${stageHtml}
     <div class="vc-now-wrap30">
      <div class="vc-now"><div class="vc-now-meta30"><small>บทเรียนที่ ${i+1} จาก ${c.lessons.length}</small><span role="status" id="save27"></span></div><strong>${esc(lesson.title)}</strong></div>
      <div class="vc-tools">${!usesCustomBar?`<button type="button" id="vcFsBtn27">⛶ เต็มจอ</button><button type="button" id="vcSharpBtn27">✨ คมชัดพิเศษ</button>`:''}${embed&&embed.kind!=='youtube'&&c.owned&&!c.isReplay&&!lesson.done?`<button type="button" id="markDone27">${icon('check')} เรียนจบแล้ว</button>`:''}${lesson.sheet?`<button type="button" id="sheet27">${icon('file')} ชีทบทนี้</button>`:''}
      ${c.lessons[i+1]?.path?control('บทถัดไป','next27','next'):''}</div>
     </div></div>`;

    // Lock right-click & drag on player stage + gently move watermark every 16s
    const stageEl=$('vcStage27'),wmEl=$('vcWm27'),wmGridEl=$('vcWmGrid27'),wrapEl=slot.querySelector('.vc-player');
    if(stageEl){
     stageEl.oncontextmenu=e=>{e.preventDefault();return false};
     stageEl.ondragstart=e=>{e.preventDefault();return false};
     if(!usesCustomBar){
      const exitBtn=document.createElement('button');
      exitBtn.type='button';exitBtn.id='vcFsExit27';exitBtn.className='vc-fs-exit30';exitBtn.textContent='✕ ออกเต็มจอ';
      stageEl.append(exitBtn);
     }
    }
    const setFsUI=(isFs,btn)=>{
     if(btn){
      btn.innerHTML=isFs?icon('fsExit'):icon('fs');
      btn.title=isFs?'ออกจากเต็มจอ':'เต็มจอ';
      btn.setAttribute('aria-label',isFs?'ออกจากเต็มจอ':'เต็มจอ');
     }
     document.body.classList.toggle('vc-fs-lock30',isFs);
     if(!isFs)wrapEl?.classList.remove('vc-bars-hidden');
    };
    const isPlayerFs=()=>!!(document.fullscreenElement||document.webkitFullscreenElement||wrapEl?.classList.contains('vc-fs30'));
    let barHideTimer=null,isCurrentlyPlaying=false;
    const activeQualMenu=()=>$(embed?.kind==='youtube'?'ytQualMenu':'nvQualMenu');
    const scheduleBarHide=()=>{
     clearTimeout(barHideTimer);
     if(!wrapEl)return;
     if(!isPlayerFs()||!isCurrentlyPlaying){wrapEl.classList.remove('vc-bars-hidden');return}
     barHideTimer=setTimeout(()=>{
      const qm=activeQualMenu();
      if(isPlayerFs()&&isCurrentlyPlaying&&(!qm||qm.hidden))wrapEl.classList.add('vc-bars-hidden');
     },2600);
    };
    const wakeBars=()=>{
     if(!wrapEl)return;
     wrapEl.classList.remove('vc-bars-hidden');
     scheduleBarHide();
    };
    let sharpEnabled=false;
    const toggleSharp=(onMenuRefresh)=>{
     if(!stageEl)return;
     sharpEnabled=stageEl.classList.toggle('vc-sharp30');
     if(sharpEnabled)stageEl.classList.remove('vc-soft30');
     const sb1=$('vcSharpBtn27');if(sb1)sb1.textContent=sharpEnabled?'✨ คมชัดพิเศษ (เปิด)':'✨ คมชัดพิเศษ';
     onMenuRefresh?.();
    };
    if($('vcSharpBtn27'))$('vcSharpBtn27').onclick=()=>toggleSharp();

    // Link player blackout click to disengage both player + full-page curtain
    const blackoutEl=$('vcBlackout27');
    pauseActiveMedia=()=>{slot.querySelector('video')?.pause()};
    if(blackoutEl)blackoutEl.onclick=()=>pageShield.disengage();
    const cleanupShield=()=>{clearTimeout(barHideTimer)};
    const togglePlayerFs=async(btn)=>{
     if(!wrapEl)return;
     const nativeFs=document.fullscreenElement||document.webkitFullscreenElement;
     if(nativeFs){
      try{await(document.exitFullscreen?.()||document.webkitExitFullscreen?.())}catch{}
      wrapEl.classList.remove('vc-fs30');
      setFsUI(false,btn);
      try{screen.orientation?.unlock?.()}catch{}
      return;
     }
     if(wrapEl.classList.contains('vc-fs30')){
      wrapEl.classList.remove('vc-fs30');
      setFsUI(false,btn);
      try{screen.orientation?.unlock?.()}catch{}
      return;
     }
     const req=(document.fullscreenEnabled||document.webkitFullscreenEnabled)?(wrapEl.requestFullscreen||wrapEl.webkitRequestFullscreen):null;
     let enteredNative=false;
     if(typeof req==='function'){
      try{
       const p=req.call(wrapEl,{navigationUI:'hide'});
       if(p&&typeof p.then==='function'){
        await Promise.race([p.catch(()=>{}),new Promise(r=>setTimeout(r,220))]);
       }
       enteredNative=!!(document.fullscreenElement||document.webkitFullscreenElement);
      }catch{}
     }
     if(!enteredNative)wrapEl.classList.add('vc-fs30');
     setFsUI(true,btn);
     try{await Promise.race([Promise.resolve(screen.orientation?.lock?.('landscape')).catch(()=>{}),new Promise(r=>setTimeout(r,150))])}catch{}
    };
    const onFsChange=()=>{
     const nativeFs=!!(document.fullscreenElement||document.webkitFullscreenElement);
     const fsBtn=$(embed?.kind==='youtube'?'ytFull':'nvFull');
     if(!nativeFs&&wrapEl&&!wrapEl.classList.contains('vc-fs30')){
      setFsUI(false,fsBtn);
      try{screen.orientation?.unlock?.()}catch{}
     }else if(nativeFs){
      setFsUI(true,fsBtn);
     }
    };
    document.addEventListener('fullscreenchange',onFsChange);
    document.addEventListener('webkitfullscreenchange',onFsChange);
    if($('vcFsBtn27'))$('vcFsBtn27').onclick=()=>togglePlayerFs(null);
    if($('vcFsExit27'))$('vcFsExit27').onclick=()=>togglePlayerFs(null);
    // Keep Google Drive /preview at virtual 640px desktop width on narrow phones so its seek bar stays cleanly at the bottom!
    let driveResizeObs=null,fitDriveFn=null;
    const driveScaler=$('vcDriveScaler27');
    if(embed?.kind==='drive'&&stageEl&&driveScaler){
     fitDriveFn=()=>{
      const w=stageEl.clientWidth||0,h=stageEl.clientHeight||0;
      if(!w||!h)return;
      if(w<640){
       const sc=w/640;
       driveScaler.style.width='640px';
       driveScaler.style.height=Math.round(h/sc)+'px';
       driveScaler.style.transform=`scale(${sc})`;
      }else{
       driveScaler.style.width='100%';
       driveScaler.style.height='100%';
       driveScaler.style.transform='none';
      }
     };
     fitDriveFn();
     if(typeof ResizeObserver==='function'){driveResizeObs=new ResizeObserver(fitDriveFn);driveResizeObs.observe(stageEl)}
     window.addEventListener('resize',fitDriveFn);
    }
    const moveWm=()=>{
     const stamp=baseTag+' · '+nowClock();
     if(wmEl){
      const spots=[[12,8],[14,52],[46,18],[64,48],[74,12],[28,62]];
      const [t,l]=spots[Math.floor(Math.random()*spots.length)];
      wmEl.style.top=t+'%';wmEl.style.left=l+'%';
      wmEl.textContent=stamp;
     }
     if(wmGridEl){
      wmGridEl.querySelectorAll('span').forEach(sp=>{sp.textContent=stamp});
     }
    };
    moveWm();
    const wmTimer=setInterval(moveWm,16000);

    const video=slot.querySelector('video'),note=$('save27');
    let last=lesson.seconds||0;
    const save=(done,secOverride)=>{
     if(!c.owned||c.isReplay)return;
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
      window.BioELearning30?.onProgressSave?.(c);
      if(row.done){active.dataset.done='true';active.querySelector('i').innerHTML=icon('check');active.querySelector('small')?.remove();$('markDone27')?.remove()}
      else{
       const stamp=active.querySelector('small')||document.createElement('small');
       stamp.textContent='ดูถึง '+clock(row.seconds);active.querySelector('span').append(stamp)
      }
     }).catch(()=>note.textContent='บันทึกความคืบหน้าไม่ได้');
    };

    const showSkipToast=(side)=>{
     const el=$(side==='L'?'vcSkipL27':'vcSkipR27');
     if(!el)return;
     el.classList.add('is-show');
     clearTimeout(el._t);
     el._t=setTimeout(()=>el.classList.remove('is-show'),550);
    };
    const bindStageTap=(shieldEl,onSingleTap,onSkip)=>{
     if(!shieldEl)return;
     let lastTap=0,lastSide='',tapTimer=null;
     shieldEl.onclick=e=>{
      const rect=shieldEl.getBoundingClientRect();
      const x=e.clientX-rect.left;
      const side=x<rect.width*0.35?'L':x>rect.width*0.65?'R':'M';
      const now=Date.now();
      if(side!=='M'&&side===lastSide&&now-lastTap<300){
       clearTimeout(tapTimer);lastTap=0;
       onSkip(side==='L'?-10:10);
       showSkipToast(side);
       return;
      }
      lastTap=now;lastSide=side;
      clearTimeout(tapTimer);
      tapTimer=setTimeout(()=>onSingleTap(),side==='M'?0:210);
     };
    };

    const paintSeek=(el,pct)=>{
     if(!el)return;
     const p=Math.max(0,Math.min(100,Number(pct)||0));
     el.value=String(Math.round(p*10)/10);
     el.style.setProperty('--p',p.toFixed(2)+'%');
    };
    if(embed?.kind==='youtube'){
     let ytPlayer=null,ytTimer=null,ytResizeObs=null,ytResizeFn=null,rates=[0.75,1,1.25,1.5,2],curRate=1,isSeeking=false,selectedQuality='auto';
     const coverEl=$('ytCover27'),playBtn=$('ytPlayBtn'),seekEl=$('ytSeek'),timeEl=$('ytTime'),muteBtn=$('ytMute'),fullBtn=$('ytFull'),qualBtn=$('ytQual'),qualMenu=$('ytQualMenu');
     const YT_QLABELS={
      highres:{short:'4K',label:'2160p',tag:'4K'},
      hd2160:{short:'2160p',label:'2160p',tag:'4K'},
      hd1440:{short:'1440p',label:'1440p',tag:'2K'},
      hd1080:{short:'1080p',label:'1080p',tag:'HD'},
      hd720:{short:'720p',label:'720p',tag:'HD'},
      large:{short:'480p',label:'480p',tag:''},
      medium:{short:'360p',label:'360p',tag:''},
      small:{short:'240p',label:'240p',tag:''},
      tiny:{short:'144p',label:'144p',tag:''}
     };
     const renderYtQualityMenu=()=>{
      if(!qualMenu||!qualBtn)return;
      let levels=[];
      try{levels=(ytPlayer?.getAvailableQualityLevels?.()||[]).filter(k=>k&&k!=='auto'&&YT_QLABELS[k])}catch{}
      if(!levels.length)levels=['hd1080','hd720','large','medium','small'];
      let curQ='';
      try{curQ=ytPlayer?.getPlaybackQuality?.()||''}catch{}
      const curShort=YT_QLABELS[curQ]?.short||'';
      const qBadge=selectedQuality==='auto'?curShort:(YT_QLABELS[selectedQuality]?.short||'HD');
      qualBtn.innerHTML=icon('gear')+(qBadge?`<span>${qBadge}</span>`:'');
      qualMenu.innerHTML=
       `<div class="vc-qhead30"><span>ความละเอียด · ${curShort||'Auto'}</span><button type="button" data-qclose="1" style="width:auto;padding:2px 8px;border-radius:8px;background:#ffffff1c;color:#fff;font-size:12px">✕</button></div>`+
       `<button type="button" data-q="auto" class="${selectedQuality==='auto'?'is-active':''}"><span>อัตโนมัติ (Auto${curShort?' · '+curShort:''})</span>${selectedQuality==='auto'?'<span>✓</span>':''}</button>`+
       levels.map(q=>{
        const m=YT_QLABELS[q];
        return `<button type="button" data-q="${q}" class="${selectedQuality===q?'is-active':''}"><span>${m.label}${m.tag?` <em class="vc-qtag30">${m.tag}</em>`:''}</span>${selectedQuality===q?'<span>✓</span>':''}</button>`;
       }).join('')+
       `<hr><div class="vc-qhead30"><span>ความเร็ว</span><span>${curRate}x</span></div>`+
       `<div class="vc-qrates30">${rates.map(r=>`<button type="button" data-r="${r}" class="${curRate===r?'is-active':''}">${r}x</button>`).join('')}</div>`+
       `<hr><button type="button" data-sharp="1" class="${sharpEnabled?'is-active':''}"><span>✨ คมชัดพิเศษ</span><span>${sharpEnabled?'เปิด':'ปิด'}</span></button>`;
      qualMenu.querySelector('[data-qclose]')?.addEventListener('click',e=>{e.stopPropagation();qualMenu.hidden=true;wakeBars()});
      qualMenu.querySelectorAll('[data-q]').forEach(qb=>{
       qb.onclick=e=>{
        e.stopPropagation();
        selectedQuality=qb.dataset.q;
        try{
         if(selectedQuality==='auto'){
          ytPlayer?.setPlaybackQualityRange?.(levels[levels.length-1]||'small',levels[0]||'hd2160');
          ytPlayer?.setPlaybackQuality?.('default');
         }else{
          ytPlayer?.setPlaybackQualityRange?.(selectedQuality,selectedQuality);
          ytPlayer?.setPlaybackQuality?.(selectedQuality);
         }
        }catch{}
        renderYtQualityMenu();
        qualMenu.hidden=true;
        wakeBars();
       };
      });
      qualMenu.querySelectorAll('[data-r]').forEach(rb=>{
       rb.onclick=e=>{
        e.stopPropagation();
        curRate=Number(rb.dataset.r)||1;
        ytPlayer?.setPlaybackRate?.(curRate);
        renderYtQualityMenu();
        wakeBars();
       };
      });
      qualMenu.querySelector('[data-sharp]')?.addEventListener('click',e=>{
       e.stopPropagation();
       toggleSharp(renderYtQualityMenu);
       qualMenu.hidden=true;
       wakeBars();
      });
     };
     renderYtQualityMenu();
     let ytRevealTimer=null;
     const setPlaying=playing=>{
      isCurrentlyPlaying=playing;
      clearTimeout(ytRevealTimer);
      if(coverEl){
       if(playing){
        ytRevealTimer=setTimeout(()=>{if(isCurrentlyPlaying&&coverEl)coverEl.classList.add('is-playing')},380);
       }else{
        coverEl.classList.remove('is-playing');
        const lbl=coverEl.querySelector('.vc-bigplay span');
        if(lbl)lbl.textContent='กดเพื่อเรียนต่อ';
       }
      }
      if(playBtn)playBtn.innerHTML=playing?'<svg class="vc-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>':icon('play');
      if(playing)scheduleBarHide();else{clearTimeout(barHideTimer);wrapEl?.classList.remove('vc-bars-hidden')}
     };
     pauseActiveMedia=()=>{try{if(ytPlayer?.getPlayerState?.()===1)ytPlayer.pauseVideo()}catch{}};
     const togglePlay=()=>{
      if(!ytPlayer||typeof ytPlayer.getPlayerState!=='function')return;
      const st=ytPlayer.getPlayerState();
      if(st===1)ytPlayer.pauseVideo();else ytPlayer.playVideo();
     };
     const jumpYtTo=sec=>{
      if(!ytPlayer?.seekTo)return;
      const d=Number(ytPlayer.getDuration?.()||lesson.duration||0);
      const t=Math.max(0,d>0?Math.min(d,sec):sec);
      ytPlayer.seekTo(t,true);
      if(d>0)paintSeek(seekEl,(t*100)/d);
      timeEl.textContent=clock(Math.floor(t))+' / '+clock(Math.floor(d));
     };
     bindStageTap($('ytShield27'),()=>{
      if(qualMenu&&!qualMenu.hidden){qualMenu.hidden=true;return}
      if(isPlayerFs()&&wrapEl?.classList.contains('vc-bars-hidden')){wakeBars();return}
      togglePlay();
      wakeBars();
     },delta=>{
      if(ytPlayer?.getCurrentTime)jumpYtTo(ytPlayer.getCurrentTime()+delta);
      wakeBars();
     });
     wrapEl?.addEventListener('mousemove',()=>{if(isPlayerFs())wakeBars()});
     $('ytBar27')?.addEventListener('click',wakeBars);
     coverEl.onclick=()=>{togglePlay();wakeBars()};
     playBtn.onclick=()=>{togglePlay();wakeBars()};
     $('ytBack10').onclick=()=>{if(ytPlayer?.getCurrentTime)jumpYtTo(ytPlayer.getCurrentTime()-10);wakeBars()};
     $('ytFwd10').onclick=()=>{if(ytPlayer?.getCurrentTime)jumpYtTo(ytPlayer.getCurrentTime()+10);wakeBars()};
     if(qualBtn&&qualMenu){
      qualBtn.onclick=e=>{
       e.stopPropagation();
       renderYtQualityMenu();
       qualMenu.hidden=!qualMenu.hidden;
       if(!qualMenu.hidden)clearTimeout(barHideTimer);else scheduleBarHide();
      };
     }
     muteBtn.onclick=()=>{
      if(!ytPlayer)return;
      if(ytPlayer.isMuted?.()){ytPlayer.unMute();muteBtn.innerHTML=icon('vol')}else{ytPlayer.mute();muteBtn.innerHTML=icon('mute')}
      wakeBars();
     };
     fullBtn.onclick=async()=>{await togglePlayerFs(fullBtn);wakeBars()};
     seekEl.oninput=()=>{isSeeking=true;paintSeek(seekEl,seekEl.value);clearTimeout(barHideTimer)};
     seekEl.onchange=()=>{
      isSeeking=false;
      paintSeek(seekEl,seekEl.value);
      const dur=ytPlayer?.getDuration?.()||0;
      if(dur>0)ytPlayer.seekTo((Number(seekEl.value)/100)*dur,true);
      scheduleBarHide();
     };
     activeCleanup=()=>{
      clearInterval(wmTimer);clearInterval(ytTimer);clearTimeout(ytRevealTimer);
      try{ytResizeObs?.disconnect?.()}catch{}
      if(ytResizeFn)window.removeEventListener('resize',ytResizeFn);
      cleanupShield();
      document.removeEventListener('fullscreenchange',onFsChange);
      document.removeEventListener('webkitfullscreenchange',onFsChange);
      document.body.classList.remove('vc-fs-lock30');
      try{screen.orientation?.unlock?.()}catch{}
      try{ytPlayer?.destroy?.()}catch{}
     };
     window.BioClassroomHook={
      getTime:()=>{if(typeof ytPlayer?.getCurrentTime==='function')return Math.max(0,Math.floor(ytPlayer.getCurrentTime()));return lesson.done?0:Math.floor(last||0)},
      getDuration:()=>Math.floor(ytPlayer?.getDuration?.()||lesson.duration||0),
      seekTo:sec=>{jumpYtTo(Number(sec)||0);wakeBars()},
      togglePlay:()=>{if(!ytPlayer?.getPlayerState)return true;const playing=ytPlayer.getPlayerState()===1;if(playing)ytPlayer.pauseVideo();else ytPlayer.playVideo();wakeBars();return !playing},
      skip:delta=>{if(ytPlayer?.getCurrentTime){jumpYtTo(ytPlayer.getCurrentTime()+delta);wakeBars()}},
      toggleMute:()=>{if(!ytPlayer)return false;const willMute=!ytPlayer.isMuted?.();if(willMute){ytPlayer.mute();muteBtn.innerHTML=icon('mute')}else{ytPlayer.unMute();muteBtn.innerHTML=icon('vol')}wakeBars();return willMute},
      toggleFs:()=>{togglePlayerFs(fullBtn);wakeBars()},
      resolveFile:file
     };
     try{
      const cropEl=stageEl?.querySelector('.vc-yt-crop');
      const mountEl=$('ytMount27');
      if(!mountEl)return;
      const syncYtSize=()=>{
       const box=cropEl?.getBoundingClientRect?.();
       const w=Math.max(320,Math.round(box?.width||stageEl?.clientWidth||640));
       const h=Math.max(240,Math.round(box?.height||((stageEl?.clientHeight||360)+270)));
       const fr=cropEl?.querySelector('iframe');
       if(fr){fr.setAttribute('width',String(w));fr.setAttribute('height',String(h))}
       try{ytPlayer?.setSize?.(w,h)}catch{}
      };
      // Pre-create iframe with exact size + origin and wait for load BEFORE attaching YT.Player
      // so YouTube never initializes at 640x360 top-left and never spams postMessage origin mismatch errors!
      const box0=cropEl?.getBoundingClientRect?.();
      const initW=Math.max(320,Math.round(box0?.width||stageEl?.clientWidth||640));
      const initH=Math.max(240,Math.round(box0?.height||((stageEl?.clientHeight||360)+270)));
      const ytFrame=document.createElement('iframe');
      ytFrame.id='ytMount27';
      ytFrame.width=String(initW);
      ytFrame.height=String(initH);
      ytFrame.title=lesson.title||'BioAre Video';
      ytFrame.allow='accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture';
      ytFrame.referrerPolicy='strict-origin-when-cross-origin';
      ytFrame.setAttribute('frameborder','0');
      const qp=new URLSearchParams({
       controls:'0',rel:'0',iv_load_policy:'3',cc_load_policy:'0',
       disablekb:'1',fs:'0',playsinline:'1',modestbranding:'1',enablejsapi:'1'
      });
      if(location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1'){
       qp.set('origin',location.origin);
       qp.set('widget_referrer',location.href);
      }
      const frameLoaded=new Promise(resolve=>{
       let settled=false;
       const done=()=>{if(!settled){settled=true;resolve()}};
       ytFrame.addEventListener('load',done,{once:true});
       setTimeout(done,4500);
      });
      ytFrame.src='https://www.youtube.com/embed/'+encodeURIComponent(embed.id)+'?'+qp.toString();
      mountEl.replaceWith(ytFrame);
      const [YT]=await Promise.all([loadYouTubeAPI(),frameLoaded]);
      if(request!==version||!ytFrame.isConnected)return;
      ytResizeFn=()=>syncYtSize();
      if(typeof ResizeObserver==='function'&&cropEl){
       ytResizeObs=new ResizeObserver(ytResizeFn);
       ytResizeObs.observe(cropEl);
      }
      window.addEventListener('resize',ytResizeFn);
      ytPlayer=new YT.Player(ytFrame,{
       events:{
        onReady:ev=>{
         if(request!==version)return;
         syncYtSize();
         setTimeout(syncYtSize,250);
         if(!lesson.done&&last>0)ev.target.seekTo(last,true);
         const dur=Math.floor(ev.target.getDuration?.()||lesson.duration||0);
         const initCur=lesson.done?0:Math.floor(last||0);
         timeEl.textContent=clock(initCur)+' / '+clock(dur);
         if(dur>0)paintSeek(seekEl,(initCur*100)/dur);
         renderYtQualityMenu();
         ytTimer=setInterval(()=>{
          if(!ytPlayer||typeof ytPlayer.getCurrentTime!=='function')return;
          const rawCur=Number(ytPlayer.getCurrentTime()||0);
          const cur=Math.floor(rawCur);
          const rawD=Number(ytPlayer.getDuration?.()||lesson.duration||0);
          const d=Math.floor(rawD);
          timeEl.textContent=clock(cur)+' / '+clock(d);
          if(!isSeeking&&rawD>0)paintSeek(seekEl,(rawCur*100)/rawD);
          if(ytPlayer.getPlayerState?.()===1&&Math.abs(cur-last)>=15)save(false,cur);
         },500);
        },
        onPlaybackQualityChange:()=>{renderYtQualityMenu()},
        onStateChange:ev=>{
         const st=ev.data;
         setPlaying(st===1);
         if(st===1){syncYtSize();setTimeout(renderYtQualityMenu,350)}
         if(st===2&&ytPlayer?.getCurrentTime)save(false,Math.floor(ytPlayer.getCurrentTime()||0));
         if(st===0){paintSeek(seekEl,100);setPlaying(false);if(!lesson.done)save(true,Math.floor(ytPlayer?.getDuration?.()||lesson.duration||0))}
        }
       }
      });
     }catch{
      if(request===version&&$('ytMount27')){
       const m=$('ytMount27');
       if(m.tagName!=='IFRAME')m.innerHTML=`<iframe src="${esc(videoURL)}" title="${esc(lesson.title)}" allow="autoplay; encrypted-media; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
       coverEl.classList.add('is-playing');
       note.textContent='โหมดสำรอง · กดปุ่มทำเครื่องหมายเมื่อเรียนจบ';
      }
     }
    }else if(video){
     const playBtn=$('nvPlayBtn'),seekEl=$('nvSeek'),timeEl=$('nvTime'),muteBtn=$('nvMute'),fullBtn=$('nvFull'),qualBtn=$('nvQual'),qualMenu=$('nvQualMenu');
     let rates=[0.75,1,1.25,1.5,2],curRate=1,isSeeking=false,srcHeight=0,selectedNvQ='auto';
     const buildNativeLevels=h=>{
      const all=[{h:2160,label:'2160p',tag:'4K'},{h:1440,label:'1440p',tag:'2K'},{h:1080,label:'1080p',tag:'HD'},{h:720,label:'720p',tag:'HD'},{h:480,label:'480p',tag:''},{h:360,label:'360p',tag:''}];
      if(!h||h<240)return [{h:h||720,label:(h||720)+'p',tag:'ต้นฉบับ'}];
      const tiers=all.filter(x=>x.h<=h);
      if(!tiers.length||tiers[0].h<h-60)tiers.unshift({h,label:h+'p',tag:h>=720?'HD':''});
      return tiers;
     };
     const renderNvQualityMenu=()=>{
      if(!qualMenu||!qualBtn)return;
      const tiers=buildNativeLevels(srcHeight);
      const top=tiers[0];
      const curLabel=selectedNvQ==='auto'?top.label:selectedNvQ+'p';
      qualBtn.innerHTML=icon('gear')+(srcHeight?`<span>${curLabel}</span>`:'');
      qualMenu.innerHTML=
       `<div class="vc-qhead30"><span>ความละเอียด · ${srcHeight?srcHeight+'p':'Auto'}</span><button type="button" data-qclose="1" style="width:auto;padding:2px 8px;border-radius:8px;background:#ffffff1c;color:#fff;font-size:12px">✕</button></div>`+
       `<button type="button" data-nq="auto" class="${selectedNvQ==='auto'?'is-active':''}"><span>อัตโนมัติ (ต้นฉบับ ${top.label})</span>${selectedNvQ==='auto'?'<span>✓</span>':''}</button>`+
       tiers.map((t,idx)=>`<button type="button" data-nq="${t.h}" class="${String(selectedNvQ)===String(t.h)?'is-active':''}"><span>${t.label}${idx===0?' <em class="vc-qtag30">ต้นฉบับ</em>':t.tag?` <em class="vc-qtag30">${t.tag}</em>`:''}</span>${String(selectedNvQ)===String(t.h)?'<span>✓</span>':''}</button>`).join('')+
       `<hr><div class="vc-qhead30"><span>ความเร็ว</span><span>${curRate}x</span></div>`+
       `<div class="vc-qrates30">${rates.map(r=>`<button type="button" data-nr="${r}" class="${curRate===r?'is-active':''}">${r}x</button>`).join('')}</div>`+
       `<hr><button type="button" data-sharp="1" class="${sharpEnabled?'is-active':''}"><span>✨ คมชัดพิเศษ</span><span>${sharpEnabled?'เปิด':'ปิด'}</span></button>`;
      qualMenu.querySelector('[data-qclose]')?.addEventListener('click',e=>{e.stopPropagation();qualMenu.hidden=true;wakeBars()});
      qualMenu.querySelectorAll('[data-nq]').forEach(qb=>{
       qb.onclick=e=>{
        e.stopPropagation();
        selectedNvQ=qb.dataset.nq;
        const n=Number(selectedNvQ);
        stageEl?.classList.toggle('vc-soft30',selectedNvQ!=='auto'&&n<=(top.h*0.6));
        renderNvQualityMenu();
        qualMenu.hidden=true;
        wakeBars();
       };
      });
      qualMenu.querySelectorAll('[data-nr]').forEach(rb=>{
       rb.onclick=e=>{
        e.stopPropagation();
        curRate=Number(rb.dataset.nr)||1;
        video.playbackRate=curRate;
        renderNvQualityMenu();
        wakeBars();
       };
      });
      qualMenu.querySelector('[data-sharp]')?.addEventListener('click',e=>{
       e.stopPropagation();
       toggleSharp(renderNvQualityMenu);
       qualMenu.hidden=true;
       wakeBars();
      });
     };
     renderNvQualityMenu();
     const syncNvPlayUI=()=>{
      const playing=!video.paused&&!video.ended;
      isCurrentlyPlaying=playing;
      if(playBtn)playBtn.innerHTML=playing?'<svg class="vc-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>':icon('play');
      if(playing)scheduleBarHide();else{clearTimeout(barHideTimer);wrapEl?.classList.remove('vc-bars-hidden')}
     };
     const toggleNvPlay=()=>{if(video.paused)video.play().catch(()=>{});else video.pause()};
     bindStageTap($('nvShield27'),()=>{
      if(qualMenu&&!qualMenu.hidden){qualMenu.hidden=true;return}
      if(isPlayerFs()&&wrapEl?.classList.contains('vc-bars-hidden')){wakeBars();return}
      toggleNvPlay();
      wakeBars();
     },delta=>{
      video.currentTime=Math.max(0,Math.min(video.duration||0,(video.currentTime||0)+delta));
      wakeBars();
     });
     wrapEl?.addEventListener('mousemove',()=>{if(isPlayerFs())wakeBars()});
     $('nvBar27')?.addEventListener('click',wakeBars);
     playBtn.onclick=()=>{toggleNvPlay();wakeBars()};
     $('nvBack10').onclick=()=>{video.currentTime=Math.max(0,(video.currentTime||0)-10);wakeBars()};
     $('nvFwd10').onclick=()=>{video.currentTime=Math.min(video.duration||0,(video.currentTime||0)+10);wakeBars()};
     if(qualBtn&&qualMenu){
      qualBtn.onclick=e=>{
       e.stopPropagation();
       renderNvQualityMenu();
       qualMenu.hidden=!qualMenu.hidden;
       if(!qualMenu.hidden)clearTimeout(barHideTimer);else scheduleBarHide();
      };
     }
     muteBtn.onclick=()=>{video.muted=!video.muted;muteBtn.innerHTML=video.muted?icon('mute'):icon('vol');wakeBars()};
     fullBtn.onclick=async()=>{await togglePlayerFs(fullBtn);wakeBars()};
     seekEl.oninput=()=>{isSeeking=true;paintSeek(seekEl,seekEl.value);clearTimeout(barHideTimer)};
     seekEl.onchange=()=>{
      isSeeking=false;
      paintSeek(seekEl,seekEl.value);
      if(video.duration>0)video.currentTime=(Number(seekEl.value)/100)*video.duration;
      scheduleBarHide();
     };
     video.onplay=syncNvPlayUI;
     video.onpause=()=>{syncNvPlayUI();save(video.ended)};
     activeCleanup=()=>{
      clearInterval(wmTimer);
      cleanupShield();
      document.removeEventListener('fullscreenchange',onFsChange);
      document.removeEventListener('webkitfullscreenchange',onFsChange);
      document.body.classList.remove('vc-fs-lock30');
      try{screen.orientation?.unlock?.()}catch{}
     };
     video.onloadedmetadata=()=>{
      srcHeight=video.videoHeight||0;
      renderNvQualityMenu();
      const d=Math.floor(video.duration||lesson.duration||0);
      if(!lesson.done&&last>0&&last<video.duration)video.currentTime=last;
      timeEl.textContent=clock(Math.floor(video.currentTime||0))+' / '+clock(d);
      if(video.duration>0)paintSeek(seekEl,(video.currentTime*100)/video.duration);
     };
     video.ontimeupdate=()=>{
      const cur=Math.floor(video.currentTime||0),d=Math.floor(video.duration||lesson.duration||0);
      timeEl.textContent=clock(cur)+' / '+clock(d);
      if(!isSeeking&&video.duration>0)paintSeek(seekEl,(video.currentTime*100)/video.duration);
      if(Math.abs(video.currentTime-last)>=15)save(false);
     };
     video.onended=()=>{paintSeek(seekEl,100);syncNvPlayUI();if(!lesson.done)save(true)};
     video.onerror=()=>note.textContent='เปิดคลิปไม่ได้ กรุณาเลือกบทเรียนอีกครั้ง';
     window.BioClassroomHook={
      getTime:()=>{if(video&&video.readyState>=1)return Math.max(0,Math.floor(video.currentTime||0));return lesson.done?0:Math.floor(last||0)},
      getDuration:()=>Math.floor(video.duration||lesson.duration||0),
      seekTo:sec=>{video.currentTime=Math.max(0,Number(sec)||0);wakeBars()},
      togglePlay:()=>{const willPlay=video.paused;if(willPlay)video.play().catch(()=>{});else video.pause();wakeBars();return willPlay},
      skip:delta=>{video.currentTime=Math.max(0,Math.min(video.duration||Infinity,(video.currentTime||0)+delta));wakeBars()},
      toggleMute:()=>{video.muted=!video.muted;muteBtn.innerHTML=video.muted?icon('mute'):icon('vol');wakeBars();return video.muted},
      toggleFs:()=>{togglePlayerFs(fullBtn);wakeBars()},
      resolveFile:file
     };
     video.src=videoURL;if(library)video.play().catch(()=>{});
    }else{
     window.BioClassroomHook={
      getTime:()=>Math.floor(last||0),
      getDuration:()=>Math.floor(lesson.duration||0),
      seekTo:()=>{},
      togglePlay:()=>true,
      skip:()=>{},
      toggleMute:()=>false,
      toggleFs:()=>{togglePlayerFs(null)},
      resolveFile:file
     };
     activeCleanup=()=>{
      clearInterval(wmTimer);
      cleanupShield();
      driveResizeObs?.disconnect();
      if(fitDriveFn)window.removeEventListener('resize',fitDriveFn);
      document.removeEventListener('fullscreenchange',onFsChange);
      document.removeEventListener('webkitfullscreenchange',onFsChange);
      document.body.classList.remove('vc-fs-lock30');
      try{screen.orientation?.unlock?.()}catch{}
     };
     if($('markDone27'))$('markDone27').onclick=()=>save(true,lesson.duration||0);
    }
    if($('next27'))$('next27').onclick=()=>play(i+1);
    const sheet=$('sheet27');
    if(sheet)sheet.onclick=async()=>{
     if(/^https:\/\//i.test(lesson.sheet||'')){window.open(lesson.sheet,'_blank','noopener');return}
     sheet.disabled=true;
     try{
      const {data,error}=await db().storage.from('bioare-course27').createSignedUrl(lesson.sheet,300,{download:true});
      if(error||!data?.signedUrl)throw Error();
      const a=document.createElement('a');a.href=data.signedUrl;a.rel='noopener';a.download='';a.click()
     }catch{note.textContent='ยังดาวน์โหลดชีทไม่ได้ กรุณาลองใหม่'}finally{sheet.disabled=false}
    };
    window.BioELearning30?.onLessonPlay?.(c,lesson,i);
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
