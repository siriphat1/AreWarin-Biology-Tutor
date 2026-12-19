'use strict';
const get=id=>document.getElementById(id);
const filter=get('course'), search=get('searchInput'), grid=get('reviewGrid');
const dialog=document.querySelector('dialog');
const notice=get('notice');
let reviews=[];

function card(row){
  const item=get('voice').content.firstElementChild.cloneNode(true);
  const name=row.student_name||'นักเรียน BioAre';
  const avatar=item.querySelector('.avatar');
  avatar.textContent=name.slice(0,2);
  if(/^https?:\/\//i.test(row.image_url||'')){
    const img=new Image();
    img.alt='';
    img.loading='lazy';
    img.onerror=()=>img.remove();
    img.src=row.image_url;
    avatar.append(img);
  }
  item.querySelector('h3').textContent=name;
  item.querySelector('.school').textContent=row.school||'';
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

function render(){
  const q=search.value.trim().toLocaleLowerCase();
  const filtered=reviews.filter(row=>(!filter.value||row.course_name===filter.value)&&
    [row.student_name,row.school,row.course_name,row.review_text].join(' ').toLocaleLowerCase().includes(q));
  get('resultCount').textContent=filtered.length+' รีวิว';
  notice.hidden=filtered.length>0;
  notice.textContent=reviews.length?'ไม่พบรีวิว ลองเปลี่ยนคำค้นหรือเลือกทุกคอร์ส':'ยังไม่มีรีวิวที่เผยแพร่';
  grid.replaceChildren(...filtered.map(card));
}
async function load(){
  search.disabled=filter.disabled=true;
  notice.textContent='กำลังโหลดรีวิว…';
  try{
    const cfg=window.AREWARIN_CONFIG;
    const query='reviews?select=student_name,school,course_name,review_text,rating,image_url,featured&active=eq.true&order=featured.desc,sort_order.asc,created_at.desc';
    const response=await fetch(cfg.SUPABASE_URL+'/rest/v1/'+query,{headers:{apikey:cfg.SUPABASE_ANON_KEY},signal:AbortSignal.timeout(12000)});
    if(!response.ok)throw Error();
    reviews=(await response.json()).filter(r=>r.review_text?.trim());
    const courses=new Set(reviews.map(r=>r.course_name).filter(Boolean));
    const schools=new Set(reviews.map(r=>r.school).filter(Boolean));
    const stats=get('stats');
    stats.hidden=!reviews.length;
    stats.textContent=[reviews.length+' รีวิว',schools.size&&schools.size+' โรงเรียน',courses.size&&courses.size+' คอร์ส'].filter(Boolean).join('   ·   ');
    for(const c of courses)filter.add(new Option(c,c));
    const start=new URLSearchParams(location.search).get('course');
    if(courses.has(start))filter.value=start;
    search.disabled=filter.disabled=false;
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
search.oninput=render;
filter.onchange=render;
load();
