'use strict';
const get=id=>document.getElementById(id);
const filter=get('course'), search=get('searchInput'), grid=get('reviewGrid');
const dialog=document.querySelector('dialog');
const notice=get('notice');
let reviews=[],ordered=[];
const school=get('schoolFilter'),shuffle=get('shuffle');

function card(row){
  const item=get('voice').content.firstElementChild.cloneNode(true);
  const name=row.student_name||'นักเรียน BioAre';
  const avatar=item.querySelector('.avatar');
  avatar.textContent=row.visit?'':name.slice(0,2);if(row.visit){avatar.classList.add('visit');item.classList.add('visiting')}
  if(/^https?:\/\//i.test(row.image_url||'')){
    const img=new Image();
    img.alt='';
    img.loading='lazy';
    img.onerror=()=>img.remove();
    img.src=row.image_url;
    avatar.append(img);
  }
  item.querySelector('h3').textContent=row.visit?row.school:name;
  item.querySelector('.school').textContent=row.visit?'เสียงจากผู้เข้าร่วมการบรรยาย':row.school||'';
  item.querySelector('.course').textContent=row.course_name||'BioAre';
  if(row.featured)item.classList.add('featured');
  const rating=Number(row.rating);
  if(Number.isInteger(rating)&&rating>=1&&rating<=5){
    const stars=item.querySelector('.rating');
    stars.textContent='★'.repeat(rating)+'☆'.repeat(5-rating);
    stars.setAttribute('aria-label',rating+' จาก 5 ดาว');
  }
  item.querySelector('blockquote').textContent=row.review_text;
  const open=item.querySelector('button');
  open.setAttribute('aria-label','อ่านรีวิวของ'+name);
  open.onclick=()=>{
    const copy=item.cloneNode(true);
    copy.querySelector('button').remove();
    dialog.querySelector('div').replaceChildren(copy);
    dialog.showModal();
  };
  return item;
}

function render(remix=false){
  const q=search.value.trim().toLocaleLowerCase();
  const filtered=reviews.filter(row=>(!school.value||row.school===school.value)&&(!filter.value||row.course_name===filter.value)&&
    [row.student_name,row.school,row.course_name,row.review_text].join(' ').toLocaleLowerCase().includes(q));
  get('resultCount').textContent=filtered.length+' รีวิว';
  notice.hidden=filtered.length>0;
  notice.textContent=reviews.length?'ไม่พบรีวิว ลองเปลี่ยนคำค้นหรือเลือกทุกคอร์ส':'ยังไม่มีรีวิวที่เผยแพร่';
  ordered=BioVoices.mix(filtered,remix===true?ordered[0]:null);
  shuffle.disabled=ordered.length<2;
  grid.replaceChildren(...ordered.map(card));
}
async function load(){
  school.disabled=search.disabled=filter.disabled=true;
  notice.textContent='กำลังโหลดรีวิว…';
  try{
    reviews=await BioVoices.load();
    const courses=new Set(reviews.map(r=>r.course_name).filter(Boolean));
    const schools=new Set(reviews.map(r=>r.school).filter(Boolean));
    const stats=get('stats');
    stats.hidden=!reviews.length;
    stats.textContent=[reviews.length+' รีวิว',schools.size&&schools.size+' โรงเรียน',courses.size&&courses.size+' คอร์ส'].filter(Boolean).join('   ·   ');
    for(const c of courses)filter.add(new Option(c,c));
    for(const s of [...schools].sort((a,b)=>a.localeCompare(b,'th')))school.add(new Option(s,s));
    const params=new URLSearchParams(location.search),start=params.get('course');
    if(schools.has(params.get('school')))school.value=params.get('school');
    if(courses.has(start))filter.value=start;
    school.disabled=search.disabled=filter.disabled=false;
    render();
  }catch{
    notice.textContent='โหลดรีวิวไม่ได้ในขณะนี้ ';
    const retry=document.createElement('button');
    retry.textContent='ลองอีกครั้ง';
    retry.onclick=load;
    notice.append(retry);
  }
}
dialog.querySelector('button').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
search.oninput=()=>render();school.onchange=()=>render();shuffle.onclick=()=>render(true);
filter.onchange=render;
load();
