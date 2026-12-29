(()=>{
 const host=document.getElementById('subjects28'),client=window.AreWarinAPI?.sb;
 if(!client||!host)return;
 const {cover,icon,esc,resolveCover}=BioCards30;
 const modal=document.createElement('dialog');modal.className='detail30';document.body.append(modal);
 modal.onclick=e=>{if(e.target===modal)modal.close()};

 function openDetail(c,enrollHref){
  const sylLines=String(c.syllabus||'').split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
  const coverSrc=resolveCover(c.cover);
  const fmtMap={individual:'เรียนเดี่ยว',group:'เรียนกลุ่ม',both:'เรียนเดี่ยวและกลุ่ม'};
  const priceText=c.kind==='video'&&c.price?Number(c.price).toLocaleString('th-TH')+' บาท'+(c.days?' · สิทธิ์เรียน '+c.days+' วัน':''):'คอร์สเรียนสด · '+(fmtMap[c.study_format]||'เรียนเดี่ยวและกลุ่ม');
  modal.innerHTML=(coverSrc?'<div class="cover30"><img class="coverImg30" src="'+esc(coverSrc)+'" alt="'+esc(c.title)+'" referrerpolicy="no-referrer"></div>':'')+
   '<div class="detail30-body">'+
    '<div class="detail30-top"><div><small style="color:#6745cc;font-weight:700">'+esc(c.subject||'BioAre')+' · '+esc(c.teacher)+'</small><h3 style="margin:4px 0 0;font-size:21px;line-height:1.3">'+esc(c.title)+'</h3></div><button type="button" class="detail30-close" aria-label="ปิด">×</button></div>'+
    (c.target?'<div class="detail30-sec"><h4>เหมาะสำหรับ / ระดับชั้น</h4><p>'+esc(c.target)+'</p></div>':'')+
    ((c.full_desc||c.about)?'<div class="detail30-sec"><h4>รายละเอียดคอร์ส</h4><p>'+esc(c.full_desc||c.about)+'</p></div>':'')+
    (sylLines.length?'<div class="detail30-sec"><h4>หัวข้อ / โครงสร้างเนื้อหาที่เรียน</h4><ul>'+sylLines.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></div>':'')+
    '<div class="detail30-foot"><span style="font-size:14px;font-weight:700;color:#4f3ab0">'+esc(priceText)+'</span><a href="'+esc(enrollHref)+'">สมัครเรียนคอร์สนี้ '+icon('arrow')+'</a></div>'+
   '</div>';
  modal.querySelector('.detail30-close').onclick=()=>modal.close();
  modal.showModal();
 }

 async function team(){
  const {data,error}=await client.rpc('bioare_team_directory30');
  if(error||!Array.isArray(data))return;
  const teamGrid=document.querySelector('#tutors .ba-team');
  for(const slug of ['tor','tong','emmy']){
   const card=document.querySelector('#tutors .ba-'+slug);
   if(!card)continue;
   const row=data.find(x=>x.slug===slug);
   card.hidden=!row;if(!row)continue;
   card.querySelector('h3').textContent=row.name;
   card.querySelector('.ba-whom strong').textContent=row.full||'';
   const more=card.querySelector('.ba-more');
   if(more?.firstChild?.nodeType===3)more.firstChild.nodeValue='รู้จัก'+row.name;
   if(Array.isArray(row.subjects))card.querySelector('.ba-subjects').replaceChildren(...row.subjects.map(textContent=>Object.assign(document.createElement('span'),{textContent})));
  }
  if(!teamGrid)return;
  teamGrid.querySelectorAll('.ba-dynamic30').forEach(n=>n.remove());
  const core=new Set(['ar','tor','tong','emmy']);
  const extras=data.filter(x=>!core.has(x.slug)&&!/^ครู?พี่อาร์$/.test(x.name||''));
  const palettes=['ba-arnold','ba-rahmaga','ba-intl30'];
  extras.forEach((row,idx)=>{
   const a=document.createElement('a');
   const themeCls=row.slug==='arnold'?'ba-arnold':row.slug==='rahmaga'?'ba-rahmaga':palettes[idx%palettes.length];
   a.className='card teacher ba-tutor ba-dynamic30 '+themeCls;
   const param=row.slug?'slug='+encodeURIComponent(row.slug):'id='+encodeURIComponent(row.id);
   a.href='./team/profile.html?'+param;
   const imgSrc=resolveCover(row.image_url);
   const isIntl=/international|igcse|a-level|ib|english|ph\.d|dr\./i.test([row.name,row.about,...(row.subjects||[])].join(' '));
   const initials=String(row.name||'BA').replace(/^Dr\.\s*/i,'').trim().split(/\s+/).map(w=>w[0]).join('').slice(0,2).toUpperCase();
   const artInner=imgSrc
    ?'<img class="ba-dyn-photo30" src="'+esc(imgSrc)+'" alt="'+esc(row.name)+'" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">'
    :'<div class="ba-monogram30" aria-hidden="true"><span>'+esc(initials)+'</span>'+(isIntl?'<small>INTERNATIONAL</small>':'')+'</div>';
   const subHtml=(row.subjects||[]).map(s=>'<span>'+esc(s)+'</span>').join('');
   const showFull=row.full&&row.full.trim()!==row.name.trim()?row.full:(isIntl?'International Faculty':'BioAre Tutor');
   a.innerHTML=
    '<div class="ba-art ba-art-dyn30">'+artInner+(isIntl&&imgSrc?'<span class="ba-intl-pill30">International</span>':'')+'</div>'+
    '<div class="ba-info">'+
     '<div class="ba-whom"><h3>'+esc(row.name)+'</h3><strong>'+esc(showFull)+'</strong></div>'+
     (subHtml?'<div class="ba-subjects">'+subHtml+'</div>':'')+
     (row.about?'<p>'+esc(row.about)+'</p>':'')+
     '<div class="ba-more">รู้จัก '+esc(row.name)+'<i><svg class="ne"><use href="#arrow"/></svg></i></div>'+
    '</div>';
   teamGrid.append(a);
  });
 }
 team().catch(()=>{});

 async function render(){
  const legacyFilters=document.getElementById('filters'),legacyCatalog=document.getElementById('catalog');
  const showLegacy=()=>{if(legacyFilters)legacyFilters.hidden=false;if(legacyCatalog)legacyCatalog.hidden=false};
  const {data,error}=await client.rpc('bioare_directory28');
  if(error||!data?.length){showLegacy();return}
  if(legacyFilters)legacyFilters.hidden=true;
  if(legacyCatalog)legacyCatalog.hidden=true;

  const subjects=[...new Set(data.map(c=>c.subject).filter(Boolean))];
  const teachers=[];
  for(const c of data){
   if(c.teacher&&!teachers.some(t=>t.name===c.teacher)){
    teachers.push({name:c.teacher,slug:c.slug||BioCards30.slug(c.teacher)});
   }
  }
  const avatarOf=slug=>slug==='ar'?'website/assets/ar-profile.webp':slug?'website/portraits/'+slug+'.webp':'website/assets/mito.svg';

  const here=new URL(location.href);
  const initial=here.searchParams.get('subject'),mode=here.searchParams.get('kind'),initTutor=here.searchParams.get('tutor');
  let subject=subjects.includes(initial)?initial:'';
  let kind=['live','video'].includes(mode)?mode:'';
  let teacher=teachers.some(t=>t.name===initTutor)?initTutor:'';
  let query='',expanded=false;
  const LIMIT=6;
  const modes=[['','ทั้งหมด'],['live','เรียนสด'],['video','วิดีโอคอร์ส']];

  host.hidden=false;
  host.innerHTML=
   '<div class="dir30">'+
    '<div class="dtop30">'+
     '<div class="dirHeading30"><img src="website/assets/books.webp" alt=""><h3>เลือกคอร์สเรียน <span id="size30"></span></h3></div>'+
     '<button type="button" title="คัดลอกลิงก์หน้านี้" aria-label="คัดลอกลิงก์หน้านี้" id="share30">'+icon('copy')+'</button>'+
    '</div>'+
    '<div class="dirPanel30">'+
     '<div class="filters30">'+
      '<div class="formats30" role="group" aria-label="รูปแบบการเรียน">'+modes.map(([k,label])=>'<button type="button" data-mode30="'+k+'">'+label+'</button>').join('')+'</div>'+
      '<label class="search30"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 20l-3.5-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><input id="search30" type="search" placeholder="ค้นหาคอร์ส วิชา ระดับชั้น หรือครู..." autocomplete="off"></label>'+
     '</div>'+
     '<div class="chipRow30" id="subjectChips30" role="group" aria-label="เลือกวิชา"></div>'+
     (teachers.length>1?'<div class="chipRow30 tutorRow30" id="tutorChips30" role="group" aria-label="เลือกติวเตอร์"></div>':'')+
    '</div>'+
    '<div class="tiles30" id="list30"></div>'+
    '<div class="dirFoot30" id="dirFoot30" hidden></div>'+
   '</div>';

  const find=id=>host.querySelector('#'+id);
  const searchInput=find('search30'),subjBox=find('subjectChips30'),tutorBox=find('tutorChips30'),footBox=find('dirFoot30');

  function url(){
   const u=new URL(location.pathname,location.origin);
   if(kind)u.searchParams.set('kind',kind);
   if(subject)u.searchParams.set('subject',subject);
   if(teacher)u.searchParams.set('tutor',teacher);
   u.hash='subjects28';return u.href;
  }

  function renderChips(){
   const baseForSubj=data.filter(x=>(!kind||x.kind===kind)&&(!teacher||x.teacher===teacher));
   const subjCounts=new Map();
   for(const x of baseForSubj)subjCounts.set(x.subject,(subjCounts.get(x.subject)||0)+1);
   subjBox.innerHTML=
    '<button type="button" class="chip30" data-subj30="" aria-pressed="'+(!subject)+'">ทุกวิชา <small>'+baseForSubj.length+'</small></button>'+
    subjects.map(s=>{
     const cnt=subjCounts.get(s)||0;
     return '<button type="button" class="chip30" data-subj30="'+esc(s)+'" aria-pressed="'+(subject===s)+'">'+esc(s)+' <small>'+cnt+'</small></button>';
    }).join('');
   subjBox.querySelectorAll('[data-subj30]').forEach(b=>b.onclick=()=>{subject=b.dataset.subj30;expanded=false;update(true)});

   if(tutorBox){
    tutorBox.innerHTML=
     '<button type="button" class="chip30 tchip30" data-tutor30="" aria-pressed="'+(!teacher)+'">ติวเตอร์ทุกคน</button>'+
     teachers.map(t=>'<button type="button" class="chip30 tchip30" data-tutor30="'+esc(t.name)+'" aria-pressed="'+(teacher===t.name)+'"><img src="'+esc(avatarOf(t.slug))+'" alt="">'+esc(t.name)+'</button>').join('');
    tutorBox.querySelectorAll('[data-tutor30]').forEach(b=>b.onclick=()=>{teacher=b.dataset.tutor30;expanded=false;update(true)});
   }
  }

  function update(changed=false){
   if(changed)history.replaceState(null,'',url());
   renderChips();
   const q=query.trim().toLowerCase();
   const items=data.filter(x=>{
    if(subject&&x.subject!==subject)return false;
    if(kind&&x.kind!==kind)return false;
    if(teacher&&x.teacher!==teacher)return false;
    if(q){
     const hay=[x.title,x.subject,x.teacher,x.target,x.about,x.full_desc,x.syllabus].join(' ').toLowerCase();
     if(!hay.includes(q))return false;
    }
    return true;
   });
   find('size30').textContent=items.length;
   for(const b of host.querySelectorAll('[data-mode30]'))b.setAttribute('aria-pressed',String(b.dataset.mode30===kind));

   const hasFilter=Boolean(subject||kind||teacher||q);
   const visible=(!hasFilter&&!expanded&&items.length>LIMIT)?items.slice(0,LIMIT):items;

   if(!visible.length){
    find('list30').innerHTML='<div class="empty30"><p>ไม่พบคอร์สที่ตรงกับตัวกรองที่เลือก</p><button type="button" id="resetFilter30">แสดงคอร์สทั้งหมด</button></div>';
    find('resetFilter30').onclick=()=>{subject='';kind='';teacher='';query='';expanded=false;searchInput.value='';update(true)};
    footBox.hidden=true;
    return;
   }

   find('list30').innerHTML=visible.map((c,idx)=>{
    const u=new URL('register/index.html',location.href);u.searchParams.set('return','enroll');u.searchParams.set(c.kind==='live'?'course':'vc',c.id);u.searchParams.set('title',c.title);
    const info=c.kind==='live'?'เรียนสด':(Number(c.price).toLocaleString('th-TH')+' บาท');
    const hasDetail=Boolean(c.full_desc||c.target||c.syllabus||c.about);
    return '<article class="tile30">'+cover(c,'./')+'<div class="tilefoot30"><span>'+icon(c.kind)+info+'</span><div class="tilefootActions30">'+(hasDetail?'<button type="button" class="detailBtn30" data-detail30="'+idx+'">รายละเอียด</button>':'')+'<a href="'+esc(u.href)+'">สมัครเรียน '+icon('arrow')+'</a></div></div></article>';
   }).join('');

   find('list30').querySelectorAll('[data-detail30]').forEach(btn=>{
    btn.onclick=()=>{
     const c=visible[Number(btn.dataset.detail30)];
     const u=new URL('register/index.html',location.href);u.searchParams.set('return','enroll');u.searchParams.set(c.kind==='live'?'course':'vc',c.id);u.searchParams.set('title',c.title);
     openDetail(c,u.href);
    };
   });

   if(!hasFilter&&items.length>LIMIT){
    footBox.hidden=false;
    const moreCount=items.length-LIMIT;
    footBox.innerHTML='<button type="button" class="moreBtn30" id="moreBtn30">'+(expanded?'ย่อรายการคอร์ส ↑':'ดูคอร์สทั้งหมด (อีก '+moreCount+' คอร์ส) ↓')+'</button>';
    find('moreBtn30').onclick=()=>{expanded=!expanded;update(false)};
   }else{
    footBox.hidden=true;
   }
  }

  searchInput.oninput=()=>{query=searchInput.value;expanded=false;update(false)};
  host.querySelectorAll('[data-mode30]').forEach(b=>b.onclick=()=>{kind=b.dataset.mode30;expanded=false;update(true)});
  find('share30').onclick=async()=>{try{await navigator.clipboard.writeText(url());find('share30').textContent='คัดลอกแล้ว';setTimeout(()=>find('share30').innerHTML=icon('copy'),1800)}catch{prompt('ลิงก์วิชา',url())}};
  update();if(location.hash==='#subjects28'||initial||initTutor){const place=()=>window.scrollTo({top:window.scrollY+host.getBoundingClientRect().top-92,behavior:'instant'});requestAnimationFrame(place);if(document.readyState!=='complete')window.addEventListener('load',place,{once:true})}
 }
 render().catch(e=>console.error('BioAre directory',e))
})();
