(()=>{
 const pictures={ar:'assets/ar-profile',tor:'portraits/tor',tong:'portraits/tong',emmy:'portraits/emmy'};
 const subjectsArt={ar:'assets/course',tor:'subjects/tor',tong:'subjects/tong',emmy:'subjects/emmy'};
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const slug=v=>({พี่อาร์:'ar',พี่ต่อ:'tor',พี่ต้อง:'tong',พี่เอมมี่:'emmy',พี่เอ็มมี่:'emmy'})[String(v||'').replace(/^ครู/,'')]||'';
 const pathMap={people:'M14 21a6 6 0 0 0-12 0M12 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M16 4q6 3 0 7M17 15q5 1 5 6',upload:'M5 15v5h14v-5M12 15V3M7 8l5-5 5 5',history:'M3 5v6h6M3 11a9 9 0 1 1 2 7M12 7v5l3 2',refresh:'M4 5v6h6M4 11a8 8 0 1 1 1 5',search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0M15 15l6 6',time:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M12 6v6l4 2',video:'M3 5h18v14H3zM10 9l5 3-5 3z',events:'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4',live:'M3 5h18v12H3zM8 21h8M12 17v4',teachers:'M19 21a7 7 0 0 0-14 0M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',arrow:'M4 12h16M14 6l6 6-6 6',copy:'M9 9h11v12H9zM5 15H3V3h11v2',book:'M12 6Q7 3 3 5v14q4-2 9 1 5-3 9-1V5q-4-2-9 1v14',info:'M12 22a10 10 0 1 1 0-20 10 10 0 0 1 0 20ZM12 16v-4M12 8h.01'};
 const icon=key=>'<svg class="ic30" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+(pathMap[key]||pathMap.book)+'"/></svg>';

 // Convert Google Drive share links into direct-loadable thumbnail URLs (with lh3 fallback)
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

 function cover(c,root='../'){
  const key=Object.hasOwn(pictures,c.slug)?c.slug:slug(c.teacher);
  const avatarSrc=root+'website/'+(key?pictures[key]+'.webp':'assets/mito.svg');
  const fallbackCover=root+'website/'+(key?subjectsArt[key]+'.webp':'assets/course.webp');
  const coverSrc=resolveCover(c.cover);
  const href=key==='ar'?'AreWarin/':key?'team/'+key+'/':'';
  const fmtMap={individual:'เรียนเดี่ยว',group:'เรียนกลุ่ม',both:'เดี่ยว & กลุ่ม'};
  const fmtTag=c.kind==='live'&&c.study_format&&fmtMap[c.study_format]?' · '+fmtMap[c.study_format]:'';
  const kindLabel=c.kind==='video'?'วิดีโอคอร์ส':'เรียนสด'+fmtTag;
  const tutorHtml=href
   ?'<a class="tutor30" href="'+root+href+'"><span class="avatar30"><img alt="'+esc(c.teacher)+'" src="'+avatarSrc+'" loading="lazy"></span><span class="tmeta30"><b>'+esc(c.teacher)+'</b><small>'+esc(c.subject||'BioAre')+'</small></span></a>'
   :'<div class="tutor30"><span class="avatar30"><img alt="'+esc(c.teacher)+'" src="'+avatarSrc+'" loading="lazy"></span><span class="tmeta30"><b>'+esc(c.teacher)+'</b><small>'+esc(c.subject||'BioAre')+'</small></span></div>';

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

 window.BioCards30={esc,icon,cover,slug,resolveCover}
})();
