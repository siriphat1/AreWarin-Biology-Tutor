'use strict';
(()=>{
  const $=id=>document.getElementById(id);
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const params=new URLSearchParams(location.search);
  const wantSlug=(params.get('slug')||'').trim().toLowerCase();
  const wantId=(params.get('id')||'').trim();
  const dayNames=['','จันทร์','อังคาร','พุธ','พฤหัสบดี','ศุกร์','เสาร์','อาทิตย์'];

  function resolveImg(raw){
    const s=String(raw||'').trim();
    if(!/^https:\/\//i.test(s)&&!/^\//.test(s))return '';
    if(/pic\.in\.th/i.test(s))return '';
    try{
      if(/^https:\/\//i.test(s)){
        const u=new URL(s);
        if(u.hostname.toLowerCase()==='drive.google.com'){
          const m=u.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
          const id=(m&&m[1])||u.searchParams.get('id')||'';
          if(id)return 'https://drive.google.com/thumbnail?id='+encodeURIComponent(id)+'&sz=w800';
        }
      }
    }catch{}
    return s;
  }

  function localPortrait(slug){
    if(slug==='ar')return '../website/assets/ar-profile.webp';
    if(['tor','emmy','tong'].includes(slug))return '../website/portraits/'+slug+'.webp';
    return '';
  }

  function linkFor(t){
    if(t.slug==='ar')return '../AreWarin/index.html';
    if(['tor','emmy','tong'].includes(t.slug))return './'+t.slug+'/index.html';
    return t.slug?'./profile.html?slug='+encodeURIComponent(t.slug):'./profile.html?id='+encodeURIComponent(t.id);
  }

  async function boot(){
    const sb=window.AreWarinAPI?.sb;
    if(!sb){$('dynName').textContent='ไม่สามารถเชื่อมต่อฐานข้อมูลได้';return}
    const [teamRes,dirRes]=await Promise.all([
      sb.rpc('bioare_team_directory30'),
      sb.rpc('bioare_directory28')
    ]);
    const team=Array.isArray(teamRes.data)?teamRes.data:[];
    const allCourses=Array.isArray(dirRes.data)?dirRes.data:[];
    const tutor=team.find(t=>(wantSlug&&t.slug===wantSlug)||(wantId&&String(t.id)===wantId))||team.find(t=>!['ar','tor','emmy','tong'].includes(t.slug))||team[0];
    if(!tutor){
      $('dynName').textContent='ไม่พบข้อมูลติวเตอร์';
      $('dynAbout').textContent='กรุณาตรวจสอบลิงก์หรือกลับไปเลือกติวเตอร์จากหน้าแรกครับ';
      return;
    }

    document.title=tutor.name+' | BioAre Faculty';
    const isIntl=/international|igcse|a-level|ib|english|ph\.d|dr\./i.test([tutor.name,tutor.about,...(tutor.subjects||[])].join(' '));
    $('dynKicker').textContent=isIntl?'BioAre International Faculty':'BioAre Faculty';
    $('dynName').textContent=tutor.name;
    $('dynFullname').textContent=tutor.full&&tutor.full!==tutor.name?tutor.full:(isIntl?'International Program Instructor':'ทีมผู้สอน BioAre');
    $('dynSubjects').innerHTML=(tutor.subjects||[]).map(s=>'<span>'+esc(s)+'</span>').join('');
    $('dynAbout').textContent=tutor.about||'เปิดรับสอนสดแบบเรียนเดี่ยวและกลุ่มย่อย ปรับเนื้อหาตามพื้นฐานและเป้าหมายของนักเรียน';
    $('dynEnrollBtn').textContent='สมัครเรียนกับ '+tutor.name+' →';
    $('dynCourseHeading').textContent='คอร์สที่เปิดรับสมัครกับ '+tutor.name;
    $('dynAvailHeading').textContent='ตารางเวลาว่างของ '+tutor.name;
    $('dynBookBtn').textContent='จองรอบเรียนกับ '+tutor.name+' →';
    $('dynCapTitle').textContent=(tutor.subjects||[]).join(' · ')||tutor.name;
    $('dynCapSub').textContent=isIntl?'International Program · English Medium':'BioAre Academy';

    const imgSrc=resolveImg(tutor.image_url)||localPortrait(tutor.slug);
    const stage=$('dynPhotoStage');
    if(imgSrc){
      stage.innerHTML='<img class="t29-portrait" src="'+esc(imgSrc)+'" alt="'+esc(tutor.name)+'" referrerpolicy="no-referrer">';
    }else{
      const initials=String(tutor.name||'BA').replace(/^Dr\.\s*/i,'').trim().split(/\s+/).map(w=>w[0]).join('').slice(0,2).toUpperCase();
      stage.innerHTML='<div style="width:170px;height:170px;border-radius:50%;background:linear-gradient(145deg,#ffffff,#ebe4ff);border:5px solid #fff;box-shadow:0 20px 44px #3c2a7a26;display:grid;place-items:center;color:#5538b8;font:800 54px/1 Anuphan,sans-serif">'+esc(initials)+'</div>';
    }

    // Courses (unified BioCards30 card with cover image, circular tutor avatar, & Course Detail modal)
    const mine=allCourses.filter(c=>String(c.tutor_id)===String(tutor.id)).map(c=>({
      ...c,
      teacher:c.teacher||tutor.name,
      teacher_full:tutor.full||'',
      teacher_image:c.teacher_image||tutor.image_url||'',
      slug:c.slug||tutor.slug||''
    }));
    if(!mine.length){
      $('dynCourses').innerHTML=
        '<div class="t29-fallback-banner"><div><strong style="font-family:Anuphan,sans-serif;font-size:1.05rem;color:var(--t-primary);display:block">เปิดรับสอนสดแบบเรียนเดี่ยวและกลุ่มย่อยกับ '+esc(tutor.name)+'</strong>'+
        '<p style="margin:4px 0 0;font-size:.9rem;color:var(--t-ink-2)">สามารถเลือกวันและเวลาที่สะดวกในระบบสมัครเรียน หรือทักสอบถามคอร์สผ่าน LINE OA ได้ทันทีครับ</p></div>'+
        '<div class="t29-actions" style="margin:0"><a class="t29-btn t29-btn--primary" href="../register/index.html?return=enroll&amp;source=main-website">สมัครเรียนกับ '+esc(tutor.name)+' →</a><a class="t29-btn t29-btn--line" href="https://lin.ee/JLiQSeC" target="_blank" rel="noopener">สอบถามทาง LINE</a></div></div>';
    }else if(window.BioCards30?.cover){
      const cardsApi=window.BioCards30;
      $('dynCourses').innerHTML='<div class="tiles30">'+mine.map((c,idx)=>{
        const u=new URL('../register/index.html',location.href);
        u.searchParams.set('return','enroll');u.searchParams.set(c.kind==='live'?'course':'vc',c.id);u.searchParams.set('title',c.title);
        const info=c.kind==='live'?'เรียนสด':Number(c.price||0).toLocaleString('th-TH')+' บาท';
        return '<article class="tile30">'+cardsApi.cover(c,'../')+'<div class="tilefoot30"><span>'+cardsApi.icon(c.kind)+esc(info)+'</span><div class="tilefootActions30"><button type="button" class="detailBtn30" data-prof-detail="'+idx+'">รายละเอียด</button><a href="'+esc(u.href)+'">สมัครเรียน '+cardsApi.icon('arrow')+'</a></div></div></article>';
      }).join('')+'</div>';
      $('dynCourses').querySelectorAll('[data-prof-detail]').forEach(btn=>{
        btn.onclick=()=>{
          const c=mine[Number(btn.dataset.profDetail)];
          const u=new URL('../register/index.html',location.href);
          u.searchParams.set('return','enroll');u.searchParams.set(c.kind==='live'?'course':'vc',c.id);u.searchParams.set('title',c.title);
          cardsApi.openDetail?.(c,{enrollHref:u.href,root:'../'});
        };
      });
    }else{
      $('dynCourses').innerHTML='<div class="t29-courses-grid">'+mine.map(c=>{
        const u=new URL('../register/index.html',location.href);
        u.searchParams.set('return','enroll');u.searchParams.set(c.kind==='live'?'course':'vc',c.id);u.searchParams.set('title',c.title);
        const fmt={individual:'เรียนเดี่ยว',group:'เรียนกลุ่ม',both:'เดี่ยว & กลุ่ม'}[c.study_format]||'เรียนสดออนไลน์';
        const metaText=c.kind==='video'&&c.price?'<strong>'+Number(c.price).toLocaleString('th-TH')+' บาท</strong>'+(c.days?' · '+c.days+' วัน':''):'<span>'+esc(fmt)+'</span>';
        return '<article class="t29-course-card"><div class="t29-course-tags"><span class="t29-pill '+(c.kind==='video'?'is-video':'')+'">'+(c.kind==='video'?'วิดีโอคอร์ส':'เรียนสด')+'</span><span style="font-size:.8rem;font-weight:600;color:var(--t-accent)">'+esc(c.subject||'ทั่วไป')+'</span></div><h3>'+esc(c.title)+'</h3>'+(c.about?'<p>'+esc(c.about)+'</p>':'')+'<div class="t29-course-foot"><div style="font-size:.84rem;color:var(--t-ink-2)">'+metaText+'</div><a class="t29-course-link" href="'+esc(u.href)+'">สมัครคอร์สนี้ →</a></div></article>';
      }).join('')+'</div>';
    }

    // Live Weekly Availability
    try{
      const sRes=await sb.rpc('get_public_schedule',{p_tutor_ids:[tutor.id]});
      const rows=(sRes.data||[]).filter(r=>String(r.tutor_id)===String(tutor.id)&&r.status==='available'&&Number(r.remaining_seats)>0&&r.start_time&&r.end_time);
      const byDay=new Map();
      for(const r of rows){const w=Number(r.weekday);if(!byDay.has(w))byDay.set(w,new Set());byDay.get(w).add(String(r.start_time).slice(0,5)+' – '+String(r.end_time).slice(0,5))}
      const total=[...byDay.values()].reduce((s,set)=>s+set.size,0);
      if(total){
        $('dynAvail').innerHTML='<div class="t29-avail-grid">'+[1,2,3,4,5,6,7].map(w=>{
          const slots=[...(byDay.get(w)||[])].sort();
          return '<article class="t29-day-card '+(slots.length?'has-open':'is-off')+'"><div class="t29-day-head"><strong>วัน'+dayNames[w]+'</strong><span>'+(slots.length?slots.length+' รอบว่าง':'ยังไม่มีรอบว่าง')+'</span></div><div class="t29-day-slots">'+(slots.length?slots.map(t=>'<span>'+esc(t)+' น.</span>').join(''):'<small>สอบถามรอบเพิ่มทาง LINE ได้</small>')+'</div></article>';
        }).join('')+'</div><p class="t29-avail-note">เวลาประเทศไทย · อัปเดตตรงจากระบบตารางว่างของติวเตอร์</p>';
      }else{
        $('dynAvail').innerHTML='<div class="t29-fallback-banner"><div><strong style="font-family:Anuphan,sans-serif;color:var(--t-primary)">ยังไม่ได้ระบุรอบว่างในตารางอัตโนมัติ</strong><p style="margin:4px 0 0;font-size:.9rem;color:var(--t-ink-2)">สามารถนัดวัน-เวลาเรียนสดกับ '+esc(tutor.name)+' ได้โดยตรงทาง LINE OA หรือในหน้าสมัครเรียน</p></div><a class="t29-btn t29-btn--line" href="https://lin.ee/JLiQSeC" target="_blank" rel="noopener">ทักนัดเวลาทาง LINE ↗</a></div>';
      }
    }catch{$('dynAvail').innerHTML='<p style="color:var(--t-ink-2)">โหลดตารางไม่สำเร็จ ลองรีเฟรชหน้าใหม่อีกครั้ง</p>'}

    // Education & Awards Bento
    const edu=Array.isArray(tutor.education)?tutor.education.filter(Boolean):[];
    const awd=Array.isArray(tutor.awards)?tutor.awards.filter(Boolean):[];
    if(edu.length||awd.length){
      $('credentials').hidden=false;
      $('dynCredHeading').textContent='ประวัติการศึกษาและจุดเด่นของ '+tutor.name;
      $('dynBento').innerHTML=
        (edu.length?'<article class="t29-panel"><h3><span class="t29-panel-icon" aria-hidden="true">🎓</span>การศึกษาและคุณวุฒิ</h3><ul class="t29-list">'+edu.map(x=>'<li><strong>'+esc(x)+'</strong></li>').join('')+'</ul></article>':'')+
        (awd.length?'<article class="t29-panel"><h3><span class="t29-panel-icon" aria-hidden="true">✦</span>ความเชี่ยวชาญและผลงาน</h3><ul class="t29-list">'+awd.map(x=>'<li><strong>'+esc(x)+'</strong></li>').join('')+'</ul></article>':'');
    }

    // Team Switcher
    $('dynTeamGrid').innerHTML=team.map(t=>{
      const src=resolveImg(t.image_url)||localPortrait(t.slug)||'../website/assets/mito.svg';
      const isCur=String(t.id)===String(tutor.id);
      return '<a class="t29-peer '+(isCur?'is-current':'')+'" href="'+esc(linkFor(t))+'"><img src="'+esc(src)+'" alt="'+esc(t.name)+'" referrerpolicy="no-referrer"><div style="min-width:0"><strong>'+esc(t.name)+'</strong><span>'+esc((t.subjects||[]).slice(0,2).join(' · ')||'BioAre')+'</span></div></a>';
    }).join('');
  }

  boot().catch(err=>{$('dynName').textContent='โหลดข้อมูลไม่สำเร็จ';console.error(err)});
})();
