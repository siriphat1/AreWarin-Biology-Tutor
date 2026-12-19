'use strict';
(()=>{
  const profile=window.arewarinProfile;
  const $=q=>document.querySelector(q);
  const node=(tag,text,cls)=>{
    const el=document.createElement(tag);
    if(text)el.textContent=text;
    if(cls)el.className=cls;
    return el;
  };
  const menu=$('.menu');
  function setMenu(on){
    menu.setAttribute('aria-expanded',String(on));
    menu.setAttribute('aria-label',on?'ปิดเมนู':'เปิดเมนู');
    $('#navigation').classList.toggle('visible',on);
  }
  menu.onclick=()=>setMenu(menu.getAttribute('aria-expanded')!=='true');
  document.addEventListener('click',e=>{if(!menu.contains(e.target))setMenu(false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')setMenu(false)});
  $('#name span').textContent=profile.owner.th;
  $('.en').textContent=profile.owner.en;
  const routes=Array.from(document.querySelectorAll('nav a'));
  function current(){
    const selected=routes.filter(a=>$(a.hash).getBoundingClientRect().top<innerHeight*.37).pop()||routes[0];
    routes.forEach(a=>a===selected?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));
  }
  addEventListener('scroll',current,{passive:true});
  current();
  for(const key of ['education','experience']){
    for(const [year,title,place,description] of profile[key]){
      const li=node('li');
      li.append(node('span',year),node('h4',title),node('p',place),node('div',description));
      $('#'+key+' ol').append(li);
    }
  }
  function tabs(attr,callback){
    const buttons=document.querySelectorAll('[data-'+attr+']');
    buttons.forEach(b=>b.onclick=()=>{
      buttons.forEach(s=>s.setAttribute('aria-pressed',String(b===s)));
      callback(b.dataset[attr]);
    });
  }
  tabs('panel',key=>{for(const k of ['education','experience'])$('#'+k).hidden=key!==k});
  const titles={education:'การสอน',digital:'เทคโนโลยี',research:'งานวิจัย'};
  const illustrations={
    cpgenome:'<path d="M-34-50C48-25-53 31 34 53M36-50C-48-25 53 31-34 53" fill="none" stroke-width="12"/><path d="M-34-50C48-25-53 31 34 53M36-50C-48-25 53 31-34 53" fill="none" stroke="white" stroke-width="6"/><path d="M-21-26H21M-15-14H15M-15 14H15M-21 26H21"/>',
    aclab:'<rect x="-59" y="-42" width="118" height="83" rx="13"/><path d="M-59-23H59M-47-32h1m9 0h1m9 0h1"/><path class="tint" d="M-8-10v12l-13 21q-2 5 4 5h34q6 0 4-5L8 2v-12M-12-10h24M-11 10h22"/><path d="m-31-3-10 10 10 10M31-3l10 10-10 10" fill="none"/>',
    learning:'<path d="M-55-31q28-12 55 7 27-19 55-7v69Q25 27 0 45q-25-18-55-7z"/><path d="M0-24v69m-42-58 25 5m-25 11 25 5m-25 11 25 5" fill="none"/><path class="tint" d="m26-16 6 14 16 2-12 11 3 16-13-8-13 8 3-16L4 0l16-2z"/>',
    tools:'<rect x="-51" y="-40" width="102" height="88" rx="14"/><path d="M-51-13H51M-28-48v17M28-48v17"/><path class="tint" d="M-36 1h16v13h-16zM-36 22h16v13h-16zM-6 1h16v13H-6z"/><circle cx="31" cy="30" r="22"/><path d="m20 30 7 8 13-17" fill="none"/>',
    speaking:'<rect x="-18" y="-49" width="36" height="63" rx="18"/><path class="tint" d="M-18-30H0m-18 12H0M-18-6H0"/><path d="M-32-6q0 34 32 34T32-6M0 28v19m-18 0h36M43-22l11-7m-11 18h14M-43-22l-11-7m11 18h-14" fill="none"/>',
    tutoring:'<rect x="-58" y="-39" width="116" height="74" rx="10"/><path d="M-27 35l-8 13M27 35l8 13M8-19H38M8-4h20M8 12h26"/><circle class="tint" cx="-24" cy="-2" r="23"/><circle cx="-20" cy="-6" r="9"/><path d="M-36 7l8 5"/>',
    biology360:'<rect x="-35" y="-45" width="80" height="100" rx="9"/><rect x="-43" y="-53" width="80" height="100" rx="9"/><path d="M-28-53V46M-10 29H19"/><path class="tint" d="M-8 5Q-24-27 20-32 32 12-8 5Z"/><path d="M-12 15 7-13"/>',
    sakaerat:'<circle cx="27" cy="-26" r="19"/><path class="tint" d="M-65 34-22-31l25 39 19-18 38 44z"/><path d="M-51 45H47M-44 15V40M-55 15l11-27 11 27zM32 17 44-13l12 30zM44 17v23"/>'
  };
  function art(slug){
    const box=node('div',null,'art '+slug);
    box.setAttribute('aria-hidden','true');
    box.innerHTML='<svg viewBox="0 0 320 178"><g transform="translate(160 88) rotate(-8)"><ellipse rx="104" ry="31" fill="none" stroke="white" transform="rotate(-12)" stroke-width="1.6"/><circle cx="-94" cy="31" r="6" fill="white"/><g class="drawing">'+(illustrations[slug]||illustrations.learning)+'</g></g></svg>';
    return box;
  }
  const dialog=$('dialog'),detail=$('#detail');
  $('#close').onclick=()=>dialog.close();
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
  for(const raw of window.WORK_DATA.projects){
    const item={...raw.th,slug:raw.slug,category:raw.category==='systems'?'digital':raw.category};
    const tile=node('a');
    tile.href='work/project.html?slug='+encodeURIComponent(item.slug);
    tile.dataset.category=item.category;
    tile.append(art(item.slug),node('small',titles[item.category]),node('strong',item.title.replace(' (theaclab.in.th)','')),node('p',item.subtitle));
    $('#projects').append(tile);
  }
  tabs('filter',filter=>document.querySelectorAll('#projects a').forEach(tile=>{
    tile.hidden=filter!=='all'&&tile.dataset.category!==filter;
  }));
  const schools=new Map();
  [...profile.schools,...window.bioareSiteDefaults.schools].forEach(name=>{
    const key=name.replace(/^โรงเรียน/,'');
    if(!schools.has(key))schools.set(key,name);
  });
  schools.forEach(name=>$('#schoolList').append(node('li',name)));
  const photo=$('#photo img'),frames=[photo.src];
  let index=0;
  function draw(offset=0){
    index=(index+offset+frames.length)%frames.length;
    photo.src=frames[index];
    $('.controls span').textContent=(index+1)+' / '+frames.length;
    $('.controls').hidden=frames.length===1;
  }
  $('.controls button:first-child').onclick=()=>draw(-1);
  $('.controls button:last-child').onclick=()=>draw(1);
  $('#photo').onclick=()=>{
    const title=node('h2','ภาพกิจกรรมการสอน');
    title.id='detail-title';detail.replaceChildren(title,photo.cloneNode());
    dialog.showModal();dialog.scrollTop=0;
  };
  const load=new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting)return;
    load.disconnect();
    for(const id of window.bioareActivityPhotos||[]){
      const image=new Image();
      image.onload=()=>{frames.push(image.src);draw()};
      image.src='https://lh3.googleusercontent.com/d/'+id;
    }
  },{rootMargin:'300px'});
  load.observe($('#activities'));
})();
