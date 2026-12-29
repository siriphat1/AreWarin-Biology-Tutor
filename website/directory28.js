(()=>{
 const host=document.getElementById('subjects28'),client=window.AreWarinAPI?.sb;
 if(!client||!host)return;
 const {cover,icon,esc,resolveCover}=BioCards30;
 const modal=document.createElement('dialog');modal.className='detail30';document.body.append(modal);
 modal.onclick=e=>{if(e.target===modal)modal.close()};

 function openDetail(c,enrollHref){
  const sylLines=String(c.syllabus||'').split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
  const coverSrc=resolveCover(c.cover);
  const priceText=c.kind==='video'&&c.price?Number(c.price).toLocaleString('th-TH')+' บาท'+(c.days?' · สิทธิ์เรียน '+c.days+' วัน':''):'คอร์สเรียนสด (เลือกแพ็กเกจในหน้าสมัคร)';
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
 }
 team().catch(()=>{});

 async function render(){
  const {data,error}=await client.rpc('bioare_directory28');
  if(error||!data?.length)return;
  const subjects=[...new Set(data.map(c=>c.subject))],here=new URL(location.href);
  const initial=here.searchParams.get('subject'),mode=here.searchParams.get('kind');
  let subject=subjects.includes(initial)?initial:'',kind=['live','video'].includes(mode)?mode:'';
  const modes=[['','ทั้งหมด'],['live','เรียนสด'],['video','วิดีโอ']];
  host.hidden=false;
  host.innerHTML='<div class="dir30"><div class="dtop30"><div class="dirHeading30"><img src="website/assets/books.webp" alt=""><h3>เลือกคอร์สเรียน <span id="size30"></span></h3></div><button title="คัดลอกลิงก์วิชา" aria-label="คัดลอกลิงก์วิชา" id="share30">'+icon('copy')+'</button></div><div class="filters30"><div class="formats30">'+modes.map(([k,label])=>'<button data-mode30="'+k+'">'+label+'</button>').join('')+'</div><select id="subject30" aria-label="เลือกวิชา"><option value="">ทุกวิชา</option>'+subjects.map(s=>'<option>'+esc(s)+'</option>').join('')+'</select></div><div class="tiles30" id="list30"></div></div>';
  const find=id=>host.querySelector('#'+id),select=find('subject30');
  select.value=subject;
  function url(){
   const u=new URL(location.pathname,location.origin);
   if(kind)u.searchParams.set('kind',kind);if(subject)u.searchParams.set('subject',subject);u.hash='subjects28';return u.href;
  }
  function update(changed=false){
   if(changed)history.replaceState(null,'',url());
   const items=data.filter(x=>(!subject||x.subject===subject)&&(!kind||x.kind===kind));
   find('size30').textContent=items.length;
   for(const b of host.querySelectorAll('[data-mode30]'))b.setAttribute('aria-pressed',String(b.dataset.mode30===kind));
   find('list30').innerHTML=items.map((c,idx)=>{
    const u=new URL('register/index.html',location.href);u.searchParams.set('return','enroll');u.searchParams.set(c.kind==='live'?'course':'vc',c.id);u.searchParams.set('title',c.title);
    const info=c.kind==='live'?'เรียนสด':(Number(c.price).toLocaleString('th-TH')+' บาท');
    const hasDetail=Boolean(c.full_desc||c.target||c.syllabus||c.about);
    return '<article class="tile30">'+cover(c,'./')+'<div class="tilefoot30"><span>'+icon(c.kind)+info+'</span><div class="tilefootActions30">'+(hasDetail?'<button type="button" class="detailBtn30" data-detail30="'+idx+'">รายละเอียด</button>':'')+'<a href="'+esc(u.href)+'">สมัครเรียน '+icon('arrow')+'</a></div></div></article>';
   }).join('')||'<p>ยังไม่มีคอร์สรูปแบบนี้ในวิชาที่เลือก</p>';
   find('list30').querySelectorAll('[data-detail30]').forEach(btn=>{
    btn.onclick=()=>{
     const c=items[Number(btn.dataset.detail30)];
     const u=new URL('register/index.html',location.href);u.searchParams.set('return','enroll');u.searchParams.set(c.kind==='live'?'course':'vc',c.id);u.searchParams.set('title',c.title);
     openDetail(c,u.href);
    };
   });
  }
  select.onchange=()=>{subject=select.value;update(true)};
  host.querySelectorAll('[data-mode30]').forEach(b=>b.onclick=()=>{kind=b.dataset.mode30;update(true)});
  find('share30').onclick=async()=>{try{await navigator.clipboard.writeText(url());find('share30').textContent='คัดลอกแล้ว';setTimeout(()=>find('share30').innerHTML=icon('copy'),1800)}catch{prompt('ลิงก์วิชา',url())}};
  update();if(location.hash==='#subjects28'||initial){const place=()=>window.scrollTo({top:window.scrollY+host.getBoundingClientRect().top-92,behavior:'instant'});requestAnimationFrame(place);if(document.readyState!=='complete')window.addEventListener('load',place,{once:true})}
 }
 render().catch(e=>console.error('BioAre directory',e))
})();
