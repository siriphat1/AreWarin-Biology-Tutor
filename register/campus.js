(()=>{
const $=id=>document.getElementById(id);
const el=(tag,text,cls='')=>{const n=document.createElement(tag);n.className=cls;if(text!=null)n.textContent=text;return n};
const n=v=>Number(v||0).toLocaleString('th-TH',{maximumFractionDigits:2});
const when=d=>new Date(d).toLocaleString('th-TH',{timeZone:'Asia/Bangkok',dateStyle:'medium',timeStyle:'short'});
const dialog=$('campus'),content=$('campusContent'),demo=!!$('try');
let context,rows=[],revision=0;
const act=(txt,fn,cls='study-button')=>{const b=el('button',txt,cls);b.onclick=fn;return b};
function show(title){
 $('campusTitle').textContent=title;content.replaceChildren();
 if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
}
function course(id){return context.data?.courses?.find(x=>x.id===id)?.title||'คอร์สเรียนสด'}
function displaySchedule(target,courseId){
 const list=rows.filter(r=>!courseId||courseId===r.course_id);
 if(!list.length)target.append(el('p','ยังไม่มีคาบที่กำลังจะถึง','no-data'));
 for(const r of list){
   const item=el('article',null,'lecture'),time=el('div',null,'day-stamp'),detail=el('div');
   const date=new Date(r.start_at),zone={timeZone:'Asia/Bangkok'};
   time.append(el('b',date.toLocaleDateString('th-TH',{...zone,day:'numeric'})),el('small',date.toLocaleDateString('th-TH',{...zone,month:'short'})));
   detail.append(el('strong',r.title||course(r.course_id)),el('small',course(r.course_id)),el('p',when(date)+' – '+new Date(r.end_at).toLocaleTimeString('th-TH',{...zone,timeStyle:'short'})+' น.'),el('small',r.location||''));
   if(/^https:\/\//i.test(r.meeting_url)){const a=el('a','เข้าห้องเรียนสด ↗','study-button');a.target='_blank';a.rel='noopener noreferrer';a.href=r.meeting_url;detail.append(a)}
   if(!demo){const c=BioCalendar(context.data,()=>{});const a=el('a','เพิ่มในปฏิทิน','paper-link');a.target='_blank';a.rel='noopener noreferrer';a.href=c.googleCalendarUrl({...r,topic:r.title,starts_at:r.start_at,ends_at:r.end_at});detail.append(a)}
   item.append(time,detail);target.append(item);
 }
}
function advanced(tab,id){
 if(demo){window.practiceDemo?.(id);return}
 show('เครื่องมือการเรียน');
 const iframe=el('iframe');iframe.title='Classphere';iframe.src='../student/workspace.html?tab='+encodeURIComponent(tab)+(id?'&course='+encodeURIComponent(id):'');content.append(iframe);
}
function openRoom(id){
 const view=String(id||'');const entry=context.enrollments.find(e=>String(e.id||e.course_id)===view);
 if(!entry){
   show('ห้องเรียนของฉัน');
   for(const e of context.enrollments.filter(e=>['active','completed'].includes(e.status))){
     content.append(act(course(e.course_id)+'  →',()=>openRoom(e.id||e.course_id),'room-entry'));
   }
   if(!content.childElementCount)content.append(el('p','ยังไม่มีคอร์สที่เปิดเรียน','no-data'),act('เลือกคอร์ส',()=>{dialog.close();$('enroll').click()}));
   return;
 }
 const k=entry.course_id;
 show(course(k));
 const head=el('div',null,'room-head');
 head.append(el('small',entry.hourly?'เรียนรายชั่วโมง':'ชั่วโมงเรียนของฉัน'),el('b','เรียนแล้ว '+n(entry.lifetime??entry.hours_used)+' ชม.'),el('span',entry.hourly?'รอชำระ '+n(entry.hours_used)+' ชม.':entry.hours_unlimited?'ไม่จำกัดชั่วโมง':'เหลือ '+n(Math.max(0,entry.hours_total-entry.hours_used))+' ชม.'));
 content.append(head,el('h3','ตารางเรียน'));displaySchedule(content,k);
 content.append(el('h3','ชีทเรียน'));
 const sheets=context.sheets?.filter(s=>s.course_id===k)||[];
 if(!sheets.length)content.append(el('p',context.sheetError?'โหลดรายการไม่ได้ กรุณารีเฟรช':'ครูยังไม่ได้เพิ่มชีทสำหรับคอร์สนี้','no-data'));
 sheets.forEach(s=>content.append(sheetButton(s)));
 content.append(el('h3','ทบทวนบทเรียน'),act(demo?'ลองทำโจทย์':'เนื้อหาและวิดีโอย้อนหลัง',()=>advanced('learning',k)));
 if(!demo)content.append(act('การบ้าน',()=>advanced('assignments')));
}
function sheetButton(s){
 return act('↓  '+s.title,async e=>{
  const b=e.currentTarget;b.disabled=true;
  try{
    let file=s.file;
    if(!file){const result=await context.db.storage.from('bioare-sheets').download(s.object_key);if(result.error)throw result.error;file=result.data}
    const a=el('a');a.href=URL.createObjectURL(file);a.download=s.title.replace(/[\\/:*?"<>|]/g,'-')+(s.file?'.txt':'.pdf');document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  }catch{b.textContent='โหลดไม่ได้ · กดเพื่อลองใหม่'}
  finally{b.disabled=false}
 },'room-entry');
}
function openSheets(){
 show('โหลดชีทเรียน');
 if(!context.sheets?.length)content.append(el('p',context.sheetError?'โหลดรายการไม่ได้ ลองรีเฟรชใหม่':'ยังไม่มีชีทจากคอร์สที่เรียน','no-data'));
 for(const s of context.sheets||[])content.append(el('small',course(s.course_id)),sheetButton(s));
}
function paintWallet(){
 const w=context.wallet;
 $('balance').textContent=w?n(w.balance):'—';
 const r=w?.rules||{};
 context.earning=!w?'ตรวจสอบยอดอีกครั้งเมื่อเชื่อมระบบแล้ว':r.enabled?'ตรงเวลา +'+r.present+' · มาสาย +'+r.late+' · ทุก '+r.unit+' บาทรับ 1 เหรียญ':'พักการแลกรางวัล';
 if(!w)return;
 const tier=[[30000,'Universe',2],[15000,'Galaxy',1.5],[8000,'Star',1.25],[3000,'Moon',1.1],[0,'Cloud',1]].find(t=>w.paid>=t[0]);
 $('pass').dataset.tier=tier[1];$('cardType').textContent='✦ '+tier[1]+' · '+(context.linked?'นักเรียน':'สมาชิก');
 w.tier=tier;
}
function wallet(){
 show('Mito Wallet');const w=context.wallet;
 if(!w)return content.append(el('p','ยังตรวจสอบยอดไม่ได้ โปรดลองอีกครั้ง','no-data'));
 const box=el('div',null,'room-head wallet-head');
 box.append(el('small',w.tier[1]+' · ตัวคูณยอดชำระครั้งถัดไป ×'+w.tier[2]),el('b','★ '+n(w.balance)+' Mito Coin'),el('span','ยอดชำระที่ยืนยันแล้ว '+n(w.paid)+' บาท'));
 content.append(box,el('h3','สะสม Mito Coin'),el('p',context.earning,'entry-note'),el('h3','รางวัลของฉัน'));
 if(!w.rewards?.length||!w.rules.enabled)content.append(el('p','ยังไม่มีรางวัลที่เปิดแลก','no-data'));
 else for(const x of w.rewards){
   const b=act(x.title+' · '+n(x.cost)+' เหรียญ',async()=>{
     if(!confirm('ใช้ '+x.cost+' เหรียญเพื่อขอแลก '+x.title+'?'))return;
     b.disabled=true;
     try{
       if(!demo){
         const res=await context.db.rpc('bioare_wallet_action',{p_action:'redeem',p_id:x.id,p_ref:crypto.randomUUID()});
         if(res.error)throw res.error;
       }
       if(demo)window.demoReward?.({label:x.title,delta:-x.cost,state:'requested'});w.balance-=x.cost;w.events.unshift({label:x.title,delta:-x.cost,state:'requested'});paintWallet();wallet();
     }catch{b.textContent='ยืนยันไม่ได้ โปรดรีเฟรชเพื่อตรวจยอด'}
   },'room-entry');b.disabled=x.cost>w.balance;content.append(b);
 }
 content.append(el('h3','ประวัติเหรียญ'));
 for(const line of w.events||[]){
   const row=el('div',null,'coin-line');row.append(el('span',(line.state==='requested'?'รอทีมงาน · ':line.state==='fulfilled'?'รับแล้ว · ':'')+line.label),el('b',(line.delta>0?'+':'')+n(line.delta)));content.append(row);
 }
}
function bills(){
 show('ค่าเรียนและใบเสร็จ');
 if(!context.receipts?.length)content.append(el('p','ใบเสร็จจะแสดงเมื่อยืนยันยอดชำระแล้ว','no-data'));
 for(const r of context.receipts||[])content.append(act('↓  '+r.number+' · '+r.course+' · '+n(r.amount)+' บาท',async e=>{
   const b=e.currentTarget;b.disabled=true;
   try{await window.AreWarinReceipt.download(r.token)}catch{b.textContent='เปิดเอกสารไม่ได้ · ลองใหม่'}finally{b.disabled=false}
 },'room-entry'));
 if(!demo&&context.linked)content.append(act('ดูรายการชำระเงิน',()=>advanced('payments')));
}
function schedule(list){
 rows=(list||[]).slice();
 $('scheduleCount').textContent=rows.length?'ตาราง ('+rows.length+')':'ตารางเรียน';
}
async function prepare(db,data){
 const out={...data};const pairs=async()=>{const res=await db.rpc('bioare_pairs');return Array.isArray(res.data)?res.data:[]};
 let maps=await pairs();
 if(maps.length){
   try{
    const token=(await db.auth.getSession()).data.session.access_token;
    const r=await fetch('/api/classphere',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({action:'sync'}),signal:AbortSignal.timeout(10000)});
    if(!(await r.json()).ok)throw Error();
    maps=await pairs();
   }catch{out.stale=true}
 }
 out.maps=maps;
 if(data?.student){
   const newAlerts=await db.rpc('bioare_my_alerts');
   if(newAlerts.data>0){const feed=await db.rpc('student_v11_bootstrap');if(feed.data?.notifications)out.notifications=feed.data.notifications}
 }
 const [w,s,r]=await Promise.all([db.rpc('bioare_wallet'),db.from('bioare_sheets').select('id,title,object_key,course_id').eq('published',true).order('created_at',{ascending:false}),db.rpc('bioare_receipts')]);
 out.wallet=w.data?.rules?w.data:null;out.sheets=Array.isArray(s.data)?s.data:[];out.sheetError=!!s.error;out.receipts=Array.isArray(r.data)?r.data:[];
 if(!maps.length)return out;
 const mapped=new Set(maps.map(x=>x.course)),sessions=(out.sessions||[]).filter(s=>!mapped.has(s.course_id)),keep=new Set(sessions.map(s=>s.id));
 out.sessions=sessions;out.attendance=(out.attendance||[]).filter(a=>keep.has(a.session_id));out.notifySchedule=[];
 for(const m of maps){
   const e=out.enrollments.find(x=>x.id===m.id),v=m.data;if(!e||!v)continue;
   e.hourly=v.hourly;e.hours_used=v.used;e.hours_total=v.purchased;e.hours_unlimited=v.hourly;e.hour_pool_id=null;
   e.lifetime=v.attendance.reduce((a,x)=>a+Number(x.hours),0);
   for(const x of v.attendance){
     const id=m.id+'-'+x.id;
     sessions.push({id,title:x.topic,session_date:x.lesson_date,course_id:m.course,status:'completed',actual_start_at:x.check_in_at||x.starts_at,actual_end_at:x.check_out_at||x.ends_at,remote:true});
     out.attendance.push({status:x.status==='excused'?'leave':x.status,session_id:id,checked_in_at:x.check_in_at,checked_out_at:x.check_out_at,deducted_hours:x.hours});
   }
   if(e.status==='active')for(const x of v.slots)out.notifySchedule.push({...x,course_id:m.course,start_at:x.starts_at,end_at:x.ends_at,title:x.topic});
 }
 return out;
}
function mount(ctx){
 context={...ctx.data,...ctx};revision++;
 $('studyTools').hidden=false;
 $('notifySync').textContent=context.stale?'Notify ออฟไลน์ · แสดงข้อมูลล่าสุดที่บันทึกไว้':context.maps?.length?'เชื่อมประวัติจาก Notify แล้ว':'';
 $('classroom').onclick=e=>{e.preventDefault();openRoom()};
 $('scheduleButton').onclick=()=>{show('ตารางเรียนของฉัน');displaySchedule(content)};
 $('sheetLibrary').onclick=openSheets;
 $('billButton').onclick=bills;
 $('walletButton').onclick=e=>{e.preventDefault();wallet()};
 $('oldTools').onclick=()=>advanced('assignments');
 $('oldTools').hidden=demo||!ctx.linked;
 paintWallet();
 if(!demo&&revision===1){
  const params=new URLSearchParams(location.search);
  if(params.get('class')){const selected=ctx.enrollments.find(e=>e.course_id===params.get('class'));openRoom(selected?.id)}
  if(location.hash==='#sheets')openSheets();
  if(location.hash==='#schedule')$('scheduleButton').click();
  if(params.get('link')==='1'&&!ctx.linked)advanced('account');
 }
}
$('campusClose').onclick=()=>dialog.close();dialog.onclose=()=>{content.replaceChildren()};
window.Campus={prepare,mount,schedule,openRoom,openSheets};
})();