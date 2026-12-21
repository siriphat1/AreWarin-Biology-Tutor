'use strict';
const readSetting=BioPrefs.get,saveSetting=BioPrefs.set;
const welcome = $('#welcome');
const skies = document.createElement('div');
skies.className='sky-effects';
skies.ariaHidden='true';
for(let i=0;i<18;i++){
  const el=document.createElement('i');
  el.className=i<6?'bubble':'twinkle';
  el.style.cssText='left:'+Math.random()*99+'%;top:'+Math.random()*100+'%;animation-delay:-'+Math.random()*12+'s;--speed:'+(3+Math.random()*3)+'s';
  skies.append(el);
}
welcome.prepend(skies);
function effects(enabled){
  document.body.classList.toggle('still',!enabled);
  document.dispatchEvent(new CustomEvent('bio-motion',{detail:enabled}));
}
effects(!reduced.matches);
reduced.addEventListener('change',()=>effects(!reduced.matches));
welcome.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||welcome.classList.contains('paused')||document.body.classList.contains('still'))return;
  welcome.style.setProperty('--shiftX',(e.clientX/innerWidth-.5)*16+'px');
  welcome.style.setProperty('--shiftY',(e.clientY/innerHeight-.5)*12+'px');
});
$('#login').onclick=()=>{menu(false);location.assign('./register/index.html?view=login')};
const lead=$('.lead>div:last-child');
if(lead && teachers.find(t=>t.featured)?.id==='ar'){
  const more=document.createElement('a');
  more.className='link biography';
  more.href='./AreWarin/index.html';
  more.textContent='ดูประวัติเต็ม ↗';
  lead.classList.add('ar-bio');
  const course=lead.querySelector('.primary');
  lead.querySelectorAll('p').forEach(p=>p.remove());
  const facts=document.createElement('div');
  facts.className='ar-facts';
  facts.innerHTML='<div><svg><use href="#cap"/></svg><div><b>ชีววิทยา · เกียรตินิยมอันดับ 1</b><span>มหาวิทยาลัยอุบลราชธานี · ทุนเรียนดีตลอดหลักสูตร</span></div></div><div><svg><use href="#star"/></svg><div><b>วิทยากรและพี่เลี้ยงค่าย สอวน.</b><span>เหรียญทองทักษะวิทยาศาสตร์ระดับประเทศ</span></div></div>';
  const links=document.createElement('div');links.className='ar-links';
  const video=document.createElement('a');video.href='https://www.youtube.com/watch?v=n7OmFntD-Ss';
  video.target='_blank';video.rel='noopener noreferrer';video.innerHTML='<span class="clip"><img src="website/assets/ar-profile.webp" alt=""><b>▶</b></span><span>ดูวิดีโอ<small>แนะนำตัวพี่อาร์ ↗</small></span>';
  const photos=document.createElement('a');photos.href='./AreWarin/index.html#activities';photos.innerHTML='<span class="clip"><img src="website/assets/teacher-ar.jpg" alt=""></span><span>ภาพกิจกรรม<small>เปิดอัลบั้ม ↗</small></span>';
  links.append(video,photos);
  const actions=document.createElement('div');actions.className='ar-actions';
  course.textContent='ดูคอร์สพี่อาร์ →';actions.append(more,course);
  lead.append(facts,actions,links);
}
const vocabulary=[
  ['Mitochondrion','ออร์แกเนลล์ที่สร้าง ATP จากการหายใจระดับเซลล์','แหล่งสร้าง ATP'],
  ['Ribosome','โครงสร้างที่เชื่อมกรดอะมิโนเป็นสายโปรตีน','สังเคราะห์โปรตีน'],
  ['Chloroplast','ออร์แกเนลล์ที่เกิดการสังเคราะห์ด้วยแสงในพืช','สังเคราะห์ด้วยแสง'],
  ['Xylem','เนื้อเยื่อลำเลียงน้ำและแร่ธาตุจากราก','ลำเลียงน้ำ'],
  ['Phloem','เนื้อเยื่อที่ลำเลียงน้ำตาลไปยังส่วนต่าง ๆ ของพืช','ลำเลียงน้ำตาล'],
  ['Nucleus','ออร์แกเนลล์ที่เก็บสารพันธุกรรมส่วนใหญ่ของเซลล์ยูแคริโอต','เก็บ DNA ส่วนใหญ่'],
  ['Lysosome','ถุงที่มีเอนไซม์ย่อยสลายสารและชิ้นส่วนในเซลล์','ย่อยสารในเซลล์'],
  ['Neuron','เซลล์ที่รับและส่งสัญญาณในระบบประสาท','ส่งสัญญาณประสาท']
];
let word=Number(readSetting('flash',0))%vocabulary.length;
function flash(back=false){
  $('#flip').textContent=vocabulary[word][back?1:0];
  $('#flip').setAttribute('aria-pressed',back);
  $('#flip').dataset.hint=back?'พลิกกลับ ↻':'แตะเพื่อดูความหมาย ↻';
  $('#position').textContent=(word+1)+' / '+vocabulary.length;
  saveSetting('flash',word);
}
$('#flip').onclick=()=>flash($('#flip').getAttribute('aria-pressed')!=='true');
$('#earlier').onclick=()=>{word=(word+vocabulary.length-1)%vocabulary.length;flash()};
$('#later').onclick=()=>{word=(word+1)%vocabulary.length;flash()};
flash();
function shuffle(list){
  const copy=[...list];
  for(let i=copy.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]]}
  return copy;
}
function startMatch(){
  const terms=shuffle(vocabulary).slice(0,4), definitions=shuffle(terms);
  let picked=null, count=0;
  const box=$('#pairs'), note=$('#matchNote');
  note.textContent='เลือกคำศัพท์กับความหมายให้ครบ 4 คู่';
  box.replaceChildren();
  function add(term,side){
    const b=document.createElement('button');
    b.textContent=term[side?2:0];
    b.onclick=()=>{
      if(picked) picked.b.setAttribute('aria-pressed','false');
      if(!picked||picked.side===side){
        picked={b,term,side}; b.setAttribute('aria-pressed','true');
        note.textContent=side?'เลือกคำศัพท์ด้านซ้าย':'เลือกความหมายด้านขวา';
        return;
      }
      if(term===picked.term){
        b.disabled=picked.b.disabled=true;
        count++;
        note.textContent=count===4?'✦ ครบทุกคู่แล้ว เก่งมาก!':'ถูกต้อง '+count+' / 4 คู่';
      }else note.textContent='เกือบแล้ว ลองเลือกใหม่อีกทีนะ';
      picked=null;
    };
    box.append(b);
  }
  terms.forEach((t,i)=>{add(t,0);add(definitions[i],1)});
}
$('#restart').onclick=startMatch;
startMatch();
$('#fact p').textContent=['ไมโทคอนเดรียมี DNA ของตัวเอง แม้ DNA ส่วนใหญ่ของเซลล์จะอยู่ในนิวเคลียส','ผนังด้านในของลำไส้เล็กมีวิลลัสช่วยเพิ่มพื้นที่ดูดซึมสารอาหาร','เม็ดเลือดแดงที่โตเต็มที่ของคนไม่มีนิวเคลียส','เซลล์พืชมีทั้งไมโทคอนเดรียและคลอโรพลาสต์ในส่วนที่สังเคราะห์ด้วยแสง'][today%4];
function dateKey(d=new Date()){
  return [d.getFullYear(),twoDigits(d.getMonth()+1),twoDigits(d.getDate())].join('-');
}
let plans=readSetting('plan',[]);
function drawPlan(){
  $('#plan').replaceChildren();
  plans.sort((a,b)=>a.date.localeCompare(b.date));
  plans.forEach((item,i)=>{
    const row=document.createElement('div');
    row.innerHTML='<label><input type="checkbox"><span></span></label><button aria-label="ลบแผน">×</button>';
    $('span',row).textContent=item.date.split('-').reverse().join('/')+' · '+item.text;
    const check=$('input',row);
    check.checked=item.done;
    check.onchange=()=>{item.done=check.checked;saveSetting('plan',plans)};
    $('button',row).onclick=()=>{plans.splice(i,1);saveSetting('plan',plans);drawPlan()};
    $('#plan').append(row);
  });
}
$('#tasks').elements.date.value=dateKey();
$('#tasks').onsubmit=e=>{
  e.preventDefault();
  const {topic,date}=e.target.elements;
  if(!topic.value.trim())return;
  plans.push({date:date.value,text:topic.value.trim(),done:false});
  saveSetting('plan',plans);topic.value='';drawPlan();
};
drawPlan();
function quizImage(){
  const win=$('.quiz').classList.contains('won');
  if(!win&&!$('.retry'))return;
  const base=$('.quiz img');
  base.hidden=true;
  const reaction=$('.quizReaction')||document.createElement('div');
  reaction.className='quizReaction';
  reaction.setAttribute('role','img');
  reaction.setAttribute('aria-label',win?'ไมโทกระโดดดีใจ':'ไมโทส่งกำลังใจ');
  base.after(reaction);
}
$('#answers').addEventListener('click',quizImage);
quizImage();
const gallery=$('#gallery'), photo=$('#expandPhoto img'), photoPager=$('#photoPager');
const photos=[photo.src];
let photoIndex=0;
function choosePhoto(i){
  photoIndex=(i+photos.length)%photos.length;
  photo.src=photos[photoIndex];
  photo.alt='บรรยากาศการสอน ภาพที่ '+(photoIndex+1);
  $('span',photoPager).textContent=twoDigits(photoIndex+1)+' / '+twoDigits(photos.length);
  gallery.hidden=photoPager.hidden=photos.length<2;
  $$('button',gallery).forEach((b,index)=>b.setAttribute('aria-pressed',index===photoIndex));
}
function addPhoto(src,i){
  const b=document.createElement('button');
  b.setAttribute('aria-label','เลือกภาพที่ '+(i+1));
  const thumb=new Image();
  thumb.alt='';thumb.src=src;
  b.append(thumb);b.onclick=()=>choosePhoto(i);gallery.append(b);
}
addPhoto(photo.src,0);
choosePhoto(0);
$('button:first-child',photoPager).onclick=()=>choosePhoto(photoIndex-1);
$('button:last-child',photoPager).onclick=()=>choosePhoto(photoIndex+1);
$('#expandPhoto').onclick=()=>{
  modal('BioAre','บรรยากาศการสอน','<img class="activity-photo" alt="กิจกรรมการสอน">');
  $('.activity-photo').src=photo.src;
};
const photoSources=window.bioareActivityPhotos||[];
const loadPhotos=new IntersectionObserver(([entry])=>{
  if(!entry.isIntersecting)return;
  loadPhotos.disconnect();
  photoSources.forEach(id=>{
    const image=new Image();
    image.onload=()=>{
      addPhoto(image.src,photos.length);
      photos.push(image.src);
      choosePhoto(photoIndex);
    };
    image.src='https://lh3.googleusercontent.com/d/'+id;
  });
},{rootMargin:'500px'});
loadPhotos.observe($('#activities'));
async function published(path){
  const cfg=window.AREWARIN_CONFIG;
  const response=await fetch(cfg.SUPABASE_URL+'/rest/v1/'+path,{headers:{apikey:cfg.SUPABASE_ANON_KEY},signal:AbortSignal.timeout(7500)});
  if(!response.ok)throw Error('ข้อมูลยังไม่พร้อม');
  return response.json();
}
async function achievements(){
  const rows=await published('hall_of_fame?select=student_name,achievement_title,achievement_year&active=eq.true&order=featured.desc,sort_order.asc&limit=12');
  for(const r of rows){
    if(!r.achievement_title)continue;
    const item=document.createElement('article');
    item.className='card';
    item.innerHTML='<small></small><h3></h3><p></p>';
    $('small',item).textContent=r.achievement_year||'BioAre';
    $('h3',item).textContent=r.achievement_title;
    $('p',item).textContent=r.student_name||'นักเรียน BioAre';
    $('#hall .cards').append(item);
    $('#hall').hidden=false;
  }
}
achievements().catch(()=>{});
// Pair the public course cards with the same records used by Manager and checkout.
const catalogSources=new Map();
let courseRows=[],courseOffers=[],courseLinks={},courseDataReady=false;
function renderSources(){
  catalogSources.clear();
  const normalize=value=>String(value||'').normalize('NFKC').toLowerCase().replace(/[\s.\-–]/g,'');
  for(const p of programs){
    for(const name of [p.course,p.practice].filter(Boolean)){
      const id=courseLinks[name];
      const matches=courseRows.filter(c=>c.active!==false&&c.tutors?.active!==false&&
        (id?String(c.id)===String(id):normalize(c.name)===normalize(name)&&normalize(c.tutors?.display_name)===normalize(teacherName(p))));
      if(matches.length===1)catalogSources.set(name,matches[0]);
    }
  }
  paintCovers();
}
function paintCovers(){
  for(const button of $$('#catalog .card')){
    const title=$('h3',button).textContent;
    const row=catalogSources.get(title);
    const topic=/a-level/i.test(title)?'A-Level':/netsat/i.test(title)?'NETSAT':title.includes('สอวน')?'สอวน.':title.includes('ชีวเคมี')?'Biochemistry':'Biology';
    let cover=$('.course-cover',button);
    if(!cover){
      cover=document.createElement('div');
      cover.className='course-cover';
      cover.setAttribute('aria-hidden','true');
      cover.innerHTML='<div><span></span><b></b></div>';
      $('span',cover).textContent=button.dataset.variant==='practice'?'ฝึกโจทย์':'BioAre · Biology';
      $('b',cover).textContent=topic;
      button.prepend(cover);
    }
    const image=/^https?:\/\//i.test(row?.image_url||'')?row.image_url:'';
    if(cover.dataset.uri!==image){
      cover.dataset.uri=image;
      $('img',cover)?.remove();
      if(image){
        const pic=new Image();
        pic.alt='';
        pic.loading='lazy';
        pic.hidden=true;
        pic.onload=()=>{pic.classList.toggle('landscape',pic.naturalWidth>pic.naturalHeight*1.35);pic.hidden=false};
        pic.onerror=()=>pic.remove();
        cover.append(pic);pic.src=image;
      }
    }
    $('.offering',button)?.remove();
    button.dataset.courseId=row?.id||courseLinks[title]||'';
    if(!row)continue;
    const all=courseOffers.filter(o=>o.course_id===row.id);
    if(courseDataReady){
      const info=document.createElement('small');
      info.className='offering';
      info.textContent=all.some(BioPrices.openToday)&&BioPrices.list(row).length?'เปิดรับสมัคร':'ปิดรับสมัคร';
      button.append(info);
    }
  }
}
new MutationObserver(paintCovers).observe($('#catalog'),{childList:true});
paintCovers();
document.addEventListener('bio-course-links',e=>{courseLinks=e.detail||{};renderSources()});
async function loadTuition(){
  const state=document.querySelector('#tuition .fee-state');
  state.textContent='กำลังตรวจสอบค่าเรียนและรอบที่เปิดรับ…';
  try{
    const scope=await BioAdmissions.load(published);
    const courses=published('courses?select=id,course_type,name,image_url,is_university,tutor_id,active,tutors(display_name,active)&active=eq.true')
      .then(rows=>{courseRows=rows;renderSources()});
    const offers=published('course_offerings?select=course_id,status,enrollment_open,starts_on,ends_on');
    const [,rows]=await Promise.all([courses,offers,BioPrices.load(published)]);
    courseDataReady=true;courseOffers=rows.filter(o=>courseRows.some(c=>c.id===o.course_id&&scope.accepts(c)));paintCovers();BioPrices.guide(courseRows.filter(scope.accepts),courseOffers,scope.types);
  }catch{
    state.textContent='ยังโหลดค่าเรียนไม่ได้ ';
    const retry=document.createElement('button');retry.type='button';retry.className='link';
    retry.textContent='ลองอีกครั้ง ↻';retry.onclick=loadTuition;state.append(retry);
  }
}
loadTuition();
