(()=>{
 const pictures={ar:'assets/ar-profile',tor:'portraits/tor',tong:'portraits/tong',emmy:'portraits/emmy'};
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const slug=v=>({พี่อาร์:'ar',พี่ต่อ:'tor',พี่ต้อง:'tong',พี่เอมมี่:'emmy',พี่เอ็มมี่:'emmy'})[String(v||'').replace(/^ครู/,'')]||'';
 const pathMap={people:'M14 21a6 6 0 0 0-12 0M12 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M16 4q6 3 0 7M17 15q5 1 5 6',upload:'M5 15v5h14v-5M12 15V3M7 8l5-5 5 5',history:'M3 5v6h6M3 11a9 9 0 1 1 2 7M12 7v5l3 2',refresh:'M4 5v6h6M4 11a8 8 0 1 1 1 5',search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0M15 15l6 6',time:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M12 6v6l4 2',video:'M3 5h18v14H3zM10 9l5 3-5 3z',events:'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4',live:'M3 5h18v12H3zM8 21h8M12 17v4',teachers:'M19 21a7 7 0 0 0-14 0M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',arrow:'M4 12h16M14 6l6 6-6 6',copy:'M9 9h11v12H9zM5 15H3V3h11v2',book:'M12 6Q7 3 3 5v14q4-2 9 1 5-3 9-1V5q-4-2-9 1v14'};
 const icon=key=>'<svg class="ic30" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+pathMap[key]+'"/></svg>';
 function cover(c,root='../'){
  const key=Object.hasOwn(pictures,c.slug)?c.slug:slug(c.teacher);
  const picture=key?pictures[key]+'.webp':'assets/welcome.webp';
  const href=key==='ar'?'AreWarin/':key?'team/'+key+'/':'';
  return '<div class="visual30 '+(key||'generic')+'"><div class="bio30"><span class="subject30">'+esc(c.subject||'BioAre')+'</span><strong>'+esc(c.title)+'</strong>'+(href?'<a href="'+root+href+'">'+esc(c.teacher)+' ↗</a>':'<span>'+esc(c.teacher)+'</span>')+'</div><img alt="" src="'+root+'website/'+picture+'"></div>'
 }
 window.BioCards30={esc,icon,cover,slug}
})();