(()=>{
 const host=document.getElementById('subjects28'),client=window.AreWarinAPI?.sb;
 if(!client||!host)return;
 const {cover,icon,esc}=BioCards30;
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
   find('list30').innerHTML=items.map(c=>{
    const u=new URL('register/index.html',location.href);u.searchParams.set('return','enroll');u.searchParams.set(c.kind==='live'?'course':'vc',c.id);u.searchParams.set('title',c.title);
    const info=c.kind==='live'?'เรียนสด':('วิดีโอ · '+Number(c.price).toLocaleString('th-TH')+' บาท');
    return '<article class="tile30">'+cover(c,'./')+'<div class="tilefoot30"><span>'+icon(c.kind)+info+'</span><a href="'+esc(u.href)+'">สมัครเรียน '+icon('arrow')+'</a></div></article>';
   }).join('')||'<p>ยังไม่มีคอร์สรูปแบบนี้ในวิชาที่เลือก</p>';
  }
  select.onchange=()=>{subject=select.value;update(true)};
  host.querySelectorAll('[data-mode30]').forEach(b=>b.onclick=()=>{kind=b.dataset.mode30;update(true)});
  find('share30').onclick=async()=>{try{await navigator.clipboard.writeText(url());find('share30').textContent='คัดลอกแล้ว';setTimeout(()=>find('share30').innerHTML=icon('copy'),1800)}catch{prompt('ลิงก์วิชา',url())}};
  update();if(location.hash==='#subjects28'||initial){const place=()=>window.scrollTo({top:window.scrollY+host.getBoundingClientRect().top-92,behavior:'instant'});requestAnimationFrame(place);if(document.readyState!=='complete')window.addEventListener('load',place,{once:true})}
 }
 render().catch(e=>console.error('BioAre directory',e))
})();