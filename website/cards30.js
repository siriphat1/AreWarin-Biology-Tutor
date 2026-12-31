(()=>{
 const pictures={ar:'assets/ar-profile',tor:'portraits/tor',tong:'portraits/tong',emmy:'portraits/emmy'};
 const subjectsArt={ar:'assets/course',tor:'subjects/tor',tong:'subjects/tong',emmy:'subjects/emmy'};
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const slug=v=>({พี่อาร์:'ar',พี่ต่อ:'tor',พี่ต้อง:'tong',พี่เอมมี่:'emmy',พี่เอ็มมี่:'emmy'})[String(v||'').replace(/^ครู/,'')]||'';
 const pathMap={people:'M14 21a6 6 0 0 0-12 0M12 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M16 4q6 3 0 7M17 15q5 1 5 6',upload:'M5 15v5h14v-5M12 15V3M7 8l5-5 5 5',history:'M3 5v6h6M3 11a9 9 0 1 1 2 7M12 7v5l3 2',refresh:'M4 5v6h6M4 11a8 8 0 1 1 1 5',search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0M15 15l6 6',time:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M12 6v6l4 2',video:'M3 5h18v14H3zM10 9l5 3-5 3z',events:'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4',live:'M3 5h18v12H3zM8 21h8M12 17v4',teachers:'M19 21a7 7 0 0 0-14 0M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',arrow:'M4 12h16M14 6l6 6-6 6',copy:'M9 9h11v12H9zM5 15H3V3h11v2',book:'M12 6Q7 3 3 5v14q4-2 9 1 5-3 9-1V5q-4-2-9 1v14',info:'M12 22a10 10 0 1 1 0-20 10 10 0 0 1 0 20ZM12 16v-4M12 8h.01',spark:'M12 3l1.9 5.3L19 10l-5.1 1.7L12 17l-1.9-5.3L5 10l5.1-1.7z'};
 const icon=key=>'<svg class="ic30" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+(pathMap[key]||pathMap.book)+'"/></svg>';

 // Convert Google Drive share links into direct-loadable thumbnail URLs
 function resolveCover(raw){
  const s=String(raw||'').trim();
  if(!/^https:\/\//i.test(s))return '';
  try{
   const u=new URL(s);
   if(u.hostname.toLowerCase()==='drive.google.com'){
    const m=u.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    const id=(m&&m[1])||u.searchParams.get('id')||'';
    if(id)return 'https://drive.google.com/thumbnail?id='+encodeURIComponent(id)+'&sz=w1200';
   }
  }catch{}
  return s;
 }

 function resolveTutorPhoto(imgUrl,key,root='./'){
  const mito=root+'website/assets/mito.svg';
  const local=key&&Object.hasOwn(pictures,key)?root+'website/'+pictures[key]+'.webp':mito;
  const raw=String(imgUrl||'').trim();
  // Skip known dead legacy image hosts; allow Google Drive, Supabase Storage, or any live https URL
  if(raw&&/^https:\/\//i.test(raw)&&!/pic\.in\.th/i.test(raw)){
   return {src:resolveCover(raw)||local,fallback:local,mito};
  }
  return {src:local,fallback:mito,mito};
 }

 function tutorHrefFor(c,key,root='./'){
  if(key==='ar')return root+'AreWarin/';
  if(key)return root+'team/'+key+'/';
  if(c.slug)return root+'team/profile.html?slug='+encodeURIComponent(c.slug);
  if(c.tutor_id||c.tutor)return root+'team/profile.html?id='+encodeURIComponent(c.tutor_id||c.tutor);
  return '';
 }

 function cover(c,root='../'){
  const key=Object.hasOwn(pictures,c.slug)?c.slug:slug(c.teacher);
  const photo=resolveTutorPhoto(c.teacher_image||c.image_url,key,root);
  const fallbackCover=root+'website/'+(key?subjectsArt[key]+'.webp':'assets/course.webp');
  const coverSrc=resolveCover(c.cover);
  const href=tutorHrefFor(c,key,root);
  const fmtMap={individual:'เรียนเดี่ยว',group:'เรียนกลุ่ม',both:'เดี่ยว & กลุ่ม'};
  const fmtKey=c.study_format||c.studyFormat;
  const fmtTag=c.kind==='live'&&fmtKey&&fmtMap[fmtKey]?' · '+fmtMap[fmtKey]:'';
  const isBundle=Boolean(c.is_bundle||c.bundle_count>0||(Array.isArray(c.bundle_items)&&c.bundle_items.length>0));
  const kindLabel=isBundle?'📦 แพครวม '+Number(c.bundle_count||c.bundle_items?.length||0)+' คอร์ส':c.kind==='video'?'วิดีโอคอร์ส':'เรียนสด'+fmtTag;
  const avImg='<img alt="'+esc(c.teacher||'')+'" src="'+esc(photo.src)+'" loading="lazy" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src=\''+esc(photo.fallback)+'\'">';
  const tutorHtml=href
   ?'<a class="tutor30" href="'+esc(href)+'"><span class="avatar30">'+avImg+'</span><span class="tmeta30"><b>'+esc(c.teacher||'BioAre')+'</b><small>'+esc(c.subject||'BioAre')+'</small></span></a>'
   :'<div class="tutor30"><span class="avatar30">'+avImg+'</span><span class="tmeta30"><b>'+esc(c.teacher||'BioAre')+'</b><small>'+esc(c.subject||'BioAre')+'</small></span></div>';

  const mediaHtml=coverSrc
   ?'<img class="coverImg30" src="'+esc(coverSrc)+'" alt="'+esc(c.title)+'" loading="lazy" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src=\''+esc(fallbackCover)+'\';this.classList.add(\'is-fallback\')">'
   :'<img class="coverImg30 is-fallback" src="'+esc(fallbackCover)+'" alt="'+esc(c.title)+'" loading="lazy">';

  const subBits=[c.target,c.about].filter(Boolean);
  const descHtml=subBits.length?'<p class="desc30">'+esc(subBits.join(' · '))+'</p>':'';

  return '<div class="cover30 '+(key||'generic')+'">'+mediaHtml+
   '<span class="badge30 '+(c.kind==='video'?'is-video':'is-live')+'">'+icon(c.kind||'live')+kindLabel+'</span>'+
   '</div>'+
   '<div class="cardBody30">'+
    tutorHtml+
    '<strong class="title30">'+esc(c.title)+'</strong>'+
    descHtml+
   '</div>';
 }

 // Unified Course Detail Modal (with Tutor Photo, Spotlight Card, Syllabus, & Mobile-ready layout)
 let detailModal=null;
 function ensureDetailModal(){
  if(detailModal&&document.body.contains(detailModal))return detailModal;
  detailModal=document.createElement('dialog');
  detailModal.className='detail30';
  detailModal.addEventListener('click',e=>{if(e.target===detailModal)detailModal.close()});
  document.body.append(detailModal);
  return detailModal;
 }

 function openDetail(c,opts={}){
  const root=opts.root||'./';
  const enrollHref=opts.enrollHref||'';
  const isPreview=!!opts.preview;
  const modal=ensureDetailModal();

  const key=Object.hasOwn(pictures,c.slug)?c.slug:slug(c.teacher);
  const photo=resolveTutorPhoto(c.teacher_image||c.image_url,key,root);
  const fallbackCover=root+'website/'+(key?subjectsArt[key]+'.webp':'assets/course.webp');
  const coverSrc=resolveCover(c.cover);
  const href=tutorHrefFor(c,key,root);
  const fmtMap={individual:'เรียนเดี่ยว',group:'เรียนกลุ่ม',both:'เรียนเดี่ยวและกลุ่ม'};
  const fmtKey=c.study_format||c.studyFormat||'both';
  const isVideo=c.kind==='video';
  const bundleItems=Array.isArray(c.bundle_items)?c.bundle_items:[];
  const isBundle=Boolean(c.is_bundle||bundleItems.length>0);
  const fmtLabel=isBundle?'📦 คอร์สแพครวม ('+(c.bundle_count||bundleItems.length)+' คอร์ส)':isVideo?'วิดีโอคอร์สออนไลน์':'คอร์สเรียนสด · '+(fmtMap[fmtKey]||'เรียนเดี่ยวและกลุ่ม');
  const fullDesc=c.full_desc||c.fullDesc||'';
  const shortDesc=c.about||'';
  const sylLines=String(c.syllabus||'').split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
  const daysNum=isVideo?Number(c.days||0):0;
  const priceHtml=isVideo&&c.price
   ?'<strong>฿'+Number(c.price).toLocaleString('th-TH')+'</strong>'+(daysNum>0?'<small>อายุคอร์ส '+esc(daysNum)+' วันนับจากวันสมัคร</small>':'')
   :'<strong>'+esc(fmtMap[fmtKey]||'เรียนเดี่ยวและกลุ่ม')+'</strong><small>คอร์สเรียนสดกับผู้สอนโดยตรง</small>';

  const chips=[];
  const totalSec=Number(c.total_seconds||c.totalSeconds||0);
  const clipsCnt=Number(c.clips_count||c.clipsCount||0);
  const fmtTotalDur=s=>{
   if(s>=3600){const h=Math.floor(s/3600),m=Math.floor((s%3600)/60);return 'รวม '+h+' ชม.'+(m?' '+m+' นาที':'');}
   if(s>=60)return 'รวม '+Math.floor(s/60)+' นาที';
   return s>0?'รวม '+s+' วินาที':'';
  };
  if(c.subject)chips.push('<span class="d30-chip is-subj">'+icon('book')+esc(c.subject)+'</span>');
  chips.push('<span class="d30-chip '+(isVideo?'is-vid':'is-live')+'">'+icon(isVideo?'video':'live')+esc(isBundle?'📦 แพครวม '+(c.bundle_count||bundleItems.length)+' คอร์ส':isVideo?'วิดีโอคอร์ส':(fmtMap[fmtKey]||'เรียนสด'))+'</span>');
  if(isVideo&&daysNum>0)chips.push('<span class="d30-chip">'+icon('time')+'อายุคอร์ส '+esc(daysNum)+' วัน</span>');
  if(clipsCnt>0)chips.push('<span class="d30-chip">'+icon('video')+esc(clipsCnt)+' บทเรียน</span>');
  if(totalSec>0)chips.push('<span class="d30-chip is-vid">'+icon('time')+esc(fmtTotalDur(totalSec))+'</span>');

  const coverImgHtml=coverSrc
   ?'<img class="d30-hero-img" src="'+esc(coverSrc)+'" alt="'+esc(c.title)+'" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src=\''+esc(fallbackCover)+'\';this.classList.add(\'is-art\')">'
   :'<img class="d30-hero-img is-art" src="'+esc(fallbackCover)+'" alt="'+esc(c.title)+'">';

  const tutorCardHtml=
   '<div class="d30-tutor">'+
    '<div class="d30-tutor-left">'+
     '<span class="d30-tutor-av"><img src="'+esc(photo.src)+'" alt="'+esc(c.teacher||'ผู้สอน')+'" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src=\''+esc(photo.fallback)+'\'"></span>'+
     '<div class="d30-tutor-meta">'+
      '<span class="d30-tutor-kicker">ผู้สอนประจำคอร์ส</span>'+
      '<strong>'+esc(c.teacher||'ทีมผู้สอน BioAre')+'</strong>'+
      '<small>'+esc((c.teacher_full?c.teacher_full+' · ':'')+(c.subject||'BioAre Academy'))+'</small>'+
     '</div>'+
    '</div>'+
    (href&&!isPreview?'<a class="d30-tutor-link" href="'+esc(href)+'">ดูโปรไฟล์ผู้สอน ↗</a>':'')+
   '</div>';

  const descBlock=fullDesc||shortDesc
   ?'<section class="d30-sec"><h4><span class="d30-sec-ic">'+icon('info')+'</span>รายละเอียดคอร์ส</h4><p>'+esc(fullDesc||shortDesc)+'</p>'+(fullDesc&&shortDesc&&fullDesc!==shortDesc?'<p class="d30-sec-note">'+esc(shortDesc)+'</p>':'')+'</section>'
   :'<section class="d30-sec"><h4><span class="d30-sec-ic">'+icon('info')+'</span>รายละเอียดคอร์ส</h4><p>ปูพื้นฐานและต่อยอดเนื้อหาอย่างเป็นระบบ ปรับความเร็วตามพื้นฐานของผู้เรียน พร้อมสรุปประเด็นสำคัญและแนวข้อสอบร่วมกับผู้สอนโดยตรง</p></section>';

  const bundleBlock=bundleItems.length
   ?'<section class="d30-sec"><h4><span class="d30-sec-ic">'+icon('spark')+'</span>คอร์สที่รวมอยู่ในแพคนี้ (เรียงตามลำดับ) <span class="d30-count">'+bundleItems.length+' คอร์ส</span></h4><ol class="d30-syl">'+bundleItems.map((it,i)=>{
     const subParts=[];
     if(it.clips_count)subParts.push(it.clips_count+' บทเรียน');
     if(it.total_seconds)subParts.push(fmtTotalDur(it.total_seconds));
     return '<li><b>'+String(it.sort_order||i+1).padStart(2,'0')+'</b><span>'+esc(it.title)+(subParts.length?' <small style="color:#6c638c">('+esc(subParts.join(' · '))+')</small>':'')+'</span></li>';
   }).join('')+'</ol></section>'
   :'';

  const sylBlock=sylLines.length
   ?'<section class="d30-sec"><h4><span class="d30-sec-ic">'+icon('book')+'</span>โครงสร้างเนื้อหา / หัวข้อที่เรียน <span class="d30-count">'+sylLines.length+' หัวข้อ</span></h4><ol class="d30-syl">'+sylLines.map((x,i)=>'<li><b>'+String(i+1).padStart(2,'0')+'</b><span>'+esc(x)+'</span></li>').join('')+'</ol></section>'
   :'';

  const footAction=isPreview
   ?'<button type="button" class="d30-cta" data-d30-close>ปิดหน้าต่างตัวอย่าง</button>'
   :'<a class="d30-cta" href="'+esc(enrollHref)+'">สมัครเรียนคอร์สนี้ '+icon('arrow')+'</a>';

  modal.innerHTML=
   '<div class="d30-hero '+(key||'generic')+'">'+
    coverImgHtml+
    '<div class="d30-hero-scrim"></div>'+
    '<div class="d30-hero-top">'+
     '<span class="d30-hero-pill">'+esc(isPreview?'ตัวอย่างหน้ารายละเอียดคอร์ส':fmtLabel)+'</span>'+
     '<button type="button" class="d30-close" data-d30-close aria-label="ปิด">×</button>'+
    '</div>'+
   '</div>'+
   '<div class="d30-body">'+
    '<div class="d30-head">'+
     '<div class="d30-chips">'+chips.join('')+'</div>'+
     '<h3 class="d30-title">'+esc(c.title||'ชื่อคอร์ส')+'</h3>'+
    '</div>'+
    tutorCardHtml+
    (c.target?'<section class="d30-sec is-target"><h4><span class="d30-sec-ic">'+icon('people')+'</span>เหมาะสำหรับ / ระดับชั้น</h4><p>'+esc(c.target)+'</p></section>':'')+
    descBlock+
    bundleBlock+
    sylBlock+
   '</div>'+
   '<div class="d30-foot">'+
    '<div class="d30-price">'+priceHtml+'</div>'+
    footAction+
   '</div>';

  modal.querySelectorAll('[data-d30-close]').forEach(b=>b.onclick=()=>modal.close());
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;
 }

 window.BioCards30={esc,icon,cover,slug,resolveCover,resolveTutorPhoto,tutorHrefFor,openDetail}
})();
