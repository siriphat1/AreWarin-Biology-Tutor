(()=>{
const box=document.getElementById('subjects28');if(!box)return;
const el=(parent,tag,label,cls)=>{const node=document.createElement(tag);node.textContent=label||'';if(cls)node.className=cls;parent.append(node);return node};
const url=new URL(location.href);
const catalog=window.AreWarinAPI?.sb;
if(!catalog)return;
async function show(){
 const {data,error}=await catalog.rpc('bioare_directory28');
 if(error||!data?.length)return;
 box.hidden=false;box.replaceChildren();
 const top=el(box,'div','','d-head');
 el(top,'h3','เลือกคอร์สตามวิชา');
 const copy=el(top,'button','คัดลอกลิงก์วิชา');
 const filters=el(box,'div','','d-filters'),items=el(box,'div','','d-items');
 const subjects=[...new Set(data.map(c=>c.subject))];
 let selected=url.searchParams.get('subject')||'';
 if(!subjects.includes(selected))selected='';
 function update(){
  filters.replaceChildren();items.replaceChildren();
  for(const subject of ['',...subjects]){
   const b=el(filters,'button',subject||'ทุกวิชา');
   b.setAttribute('aria-pressed',String(subject===selected));
   b.onclick=()=>{selected=subject;history.replaceState({},'',address());copy.textContent='คัดลอกลิงก์วิชา';update()};
  }
  for(const c of data.filter(c=>!selected||c.subject===selected)){
   const a=el(items,'a');
   const link=new URL('register/index.html',location.href);
   link.searchParams.set('return','enroll');link.searchParams.set(c.kind==='live'?'course':'vc',c.id);
   link.searchParams.set('title',c.title);
   a.href=link.href;
   el(a,'small',(c.kind==='live'?'เรียนสด':'วิดีโอ')+' · '+c.subject,c.kind);
   el(a,'strong',c.title);el(a,'span',c.teacher+'  ↗');
  }
 }
 function address(){
  const target=new URL(location.pathname,location.origin);if(selected)target.searchParams.set('subject',selected);target.hash='subjects28';return target.href;
 }
 copy.onclick=async()=>{try{await navigator.clipboard.writeText(address());copy.textContent='คัดลอกแล้ว ✓'}catch{prompt('ลิงก์วิชา',address())}};
 update();if(location.hash==='#subjects28'||url.searchParams.has('subject'))box.scrollIntoView();
}
show().catch(()=>{box.hidden=true});
})();