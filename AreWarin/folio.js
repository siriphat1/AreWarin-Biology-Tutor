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
  function art(key){
    const box=node('div',null,'art');
    const image=node('img');
    image.src=key==='book'?'../website/assets/books.webp':key==='tutoring'?'../website/assets/course.webp':'work/assets/'+key+'-sm.webp';
    image.alt='';image.loading='lazy';box.append(image);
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
    tile.append(art(raw.art),node('small',titles[item.category]),node('strong',item.title.replace(' (theaclab.in.th)','')),node('p',item.subtitle));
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
