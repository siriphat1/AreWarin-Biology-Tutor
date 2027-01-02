(()=>{
const $=id=>document.getElementById(id);
const el=(tag,text,cls='')=>{const n=document.createElement(tag);n.className=cls;if(text!=null)n.textContent=text;return n};
const n=v=>Number(v||0).toLocaleString('th-TH',{maximumFractionDigits:2});
const when=d=>new Date(d).toLocaleString('th-TH',{timeZone:'Asia/Bangkok',dateStyle:'medium',timeStyle:'short'});
const dialog=$('campus'),content=$('campusContent'),demo=!!$('try');
let context,rows=[],holidays=[],revision=0;
const act=(txt,fn,cls='study-button')=>{const b=el('button',txt,cls);b.onclick=fn;return b};
function show(title){
 $('campusTitle').textContent=title;content.replaceChildren();
 if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
}
function course(id){return context.data?.courses?.find(x=>x.id===id)?.title||'คอร์สเรียนสด'}
function displaySchedule(target,courseId){
 const todayIso=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Bangkok'});
 const upHols=(holidays||[]).filter(h=>h&&h.starts&&(h.ends||h.starts)>=todayIso);
 if(upHols.length){
   const box=el('div',null,'hol30-modal-box');
   const fmt=iso=>new Date(iso+'T12:00:00+07:00').toLocaleDateString('th-TH',{day:'numeric',month:'short',year:'2-digit',timeZone:'Asia/Bangkok'});
   box.append(el('strong','📢 แจ้งวันหยุดเรียนล่วงหน้า / วันหยุดสถาบัน'));
   for(const h of upHols.slice(0,5)){
     const rng=h.ends&&h.ends!==h.starts?(fmt(h.starts)+' – '+fmt(h.ends)):fmt(h.starts);
     box.append(el('p','🏖️ '+(h.title||'วันหยุด')+' ('+rng+')'+(h.note?' · '+h.note:'')));
   }
   target.append(box);
 }
 const list=rows.filter(r=>!courseId||courseId===r.course_id);
 if(!list.length)target.append(el('p','ยังไม่มีคาบที่ระบุวันที่','no-data'));
 const recurring=new Set();
 for(const e of context.enrollments||[]){
   if(e.status!=='active'||(courseId&&courseId!==e.course_id))continue;
   for(const group of e.info16?.groups||[])for(const slot of group.slots||[]){
     const day=['อาทิตย์','จันทร์','อังคาร','พุธ','พฤหัสบดี','ศุกร์','เสาร์','อาทิตย์'][slot.day];
     if(!day||!slot.start||!slot.end)continue;
     const text=(e.course_label||course(e.course_id))+' · '+day+' '+slot.start+' – '+slot.end+' น.';
     if(!recurring.size)target.append(el('h3','เวลาเรียนประจำสัปดาห์'));
     if(!recurring.has(text))target.append(el('p',text));
     recurring.add(text);
   }
 }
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
function matchVideoCourse(entry){
 const list=context?.videoCourses||[];
 if(!entry||!list.length)return null;
 const norm=s=>String(s||'').trim().toLowerCase().replace(/\s+/g,' ');
 const byId=list.find(v=>String(v.id)===String(entry.course_id)||String(v.id)===String(entry.video_course_id||''));
 if(byId)return byId;
 const names=[entry.info16?.name,entry.course_label,course(entry.course_id)].map(norm).filter(Boolean);
 const byTitle=list.find(v=>names.includes(norm(v.title)));
 if(byTitle)return byTitle;
 return null;
}
function isVideoEnrollment(entry){
 if(!entry)return false;
 if(matchVideoCourse(entry))return true;
 const meta=[entry.course_type,entry.mode_text,entry.study_mode,entry.info16?.type].join(' ').toLowerCase();
 return /video|วิดีโอ/.test(meta);
}
function openRoom(id){
 const view=String(id||'');const entry=context.enrollments.find(e=>String(e.id||e.course_id)===view);
 if(entry&&isVideoEnrollment(entry)){
   const vc=matchVideoCourse(entry);
   location.href='videos.html'+(vc?'?vc='+encodeURIComponent(vc.id):'');
   return;
 }
 if(!entry){
   show('ห้องเรียนของฉัน');
   for(const e of context.enrollments.filter(e=>['active','completed'].includes(e.status))){
     const vc=matchVideoCourse(e);
     content.append(act(course(e.course_id)+(vc?' (วิดีโอคอร์ส)':'')+'  →',()=>openRoom(e.id||e.course_id),'room-entry'));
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
 content.append(el('h3','ทบทวนบทเรียน'),act(demo?'ลองทำโจทย์':'📼 คลิปเรียนย้อนหลังของฉัน',()=>location.assign('videos.html?tab=replays')));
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
 const list=context.receipts||[];
 const wrap=el('div',null,'rc-wrap20');
 if(list.length){
   const totalPaid=list.reduce((s,r)=>s+Number(r.amount||0),0);
   const hero=el('div',null,'rc-hero20');
   const heroLeft=el('div');
   heroLeft.append(el('small','RECEIPTS & PAYMENTS'),el('strong','฿'+n(totalPaid)),el('span','ยอดชำระที่ออกใบเสร็จแล้วทั้งหมด'));
   const heroBadge=el('div',list.length+' ใบเสร็จ','rc-count20');
   hero.append(heroLeft,heroBadge);
   wrap.append(hero);
 }else{
   const empty=el('div',null,'rc-empty20');
   const ico=el('i',null,'fa-solid fa-receipt');ico.setAttribute('aria-hidden','true');
   empty.append(ico,el('strong','ยังไม่มีใบเสร็จในระบบ'),el('p','ใบเสร็จ PDF จะปรากฏที่นี่ทันทีเมื่อทีมงานยืนยันยอดชำระของคุณแล้ว'));
   wrap.append(empty);
 }
 for(const r of list){
   const card=el('article',null,'rc-card20');
   const top=el('div',null,'rc-top20');
   const num=el('span',null,'rc-no20');
   const ico=el('i',null,'fa-solid fa-file-invoice');ico.setAttribute('aria-hidden','true');
   num.append(ico,' '+(r.number||'ใบเสร็จ'));
   const ok=el('span','✓ ชำระแล้ว','rc-paid20');
   top.append(num,ok);

   const rawCourse=String(r.course||'คอร์สเรียน BioAre');
   const tutorMatch=rawCourse.match(/\(([^()]+)\)\s*$/);
   const courseTitle=tutorMatch?rawCourse.replace(/\s*\([^()]+\)\s*$/,'').trim():rawCourse;
   const tutorTag=tutorMatch?tutorMatch[1]:'';
   const title=el('h4',courseTitle,'rc-title20');
   const meta=el('div',null,'rc-meta20');
   if(tutorTag){
     const tSpan=el('span');const ti=el('i',null,'fa-solid fa-chalkboard-user');ti.setAttribute('aria-hidden','true');
     tSpan.append(ti,' '+tutorTag);meta.append(tSpan);
   }
   if(r.date||r.paid_at||r.created_at){
     const dVal=new Date(r.date||r.paid_at||r.created_at);
     if(Number.isFinite(+dVal)){
       const dSpan=el('span');const di=el('i',null,'fa-regular fa-calendar');di.setAttribute('aria-hidden','true');
       dSpan.append(di,' '+dVal.toLocaleDateString('th-TH',{timeZone:'Asia/Bangkok',day:'numeric',month:'short',year:'2-digit'}));
       meta.append(dSpan);
     }
   }

   const foot=el('div',null,'rc-foot20');
   const amtBox=el('div',null,'rc-amt20');
   amtBox.append(el('small','ยอดชำระสุทธิ'),el('b','฿'+n(r.amount)));
   const dl=el('button',null,'rc-dl20');dl.type='button';
   const setIdle=()=>{dl.replaceChildren();const di=el('i',null,'fa-solid fa-file-arrow-down');di.setAttribute('aria-hidden','true');dl.append(di,' โหลด PDF')};
   setIdle();
   dl.onclick=async()=>{
     dl.disabled=true;dl.textContent='กำลังสร้าง PDF…';
     try{await window.AreWarinReceipt.download(r.token);setIdle();}
     catch{dl.textContent='ลองอีกครั้ง';}
     finally{dl.disabled=false}
   };
   foot.append(amtBox,dl);
   card.append(top,title);
   if(meta.childElementCount)card.append(meta);
   card.append(foot);
   wrap.append(card);
 }
 if(!demo&&context.linked){
   const more=el('button',null,'rc-all20');more.type='button';
   const mi=el('i',null,'fa-solid fa-wallet');mi.setAttribute('aria-hidden','true');
   more.append(mi,' ดูประวัติการชำระเงินทั้งหมด →');
   more.onclick=()=>advanced('payments');
   wrap.append(more);
 }
 content.append(wrap);
}
function schedule(list,holList){
 rows=(list||[]).slice();
 if(Array.isArray(holList))holidays=holList.slice();
 $('scheduleCount').textContent=rows.length?'ตาราง ('+rows.length+')':'ตารางเรียน';
}
async function prepare(db,data){
 const out={...data};
 const [pRes,w,s,r,vcRes]=await Promise.all([
  db.rpc('bioare_pairs').then(x=>x,()=>({data:[]})),
  db.rpc('bioare_wallet').then(x=>x,()=>({data:null})),
  db.from('bioare_sheets').select('id,title,object_key,course_id').eq('published',true).order('created_at',{ascending:false}).then(x=>x,()=>({data:[],error:true})),
  db.rpc('bioare_receipts').then(x=>x,()=>({data:[]})),
  db.rpc('bioare_video_list27').then(x=>x,()=>({data:[]}))
 ]);
 const maps=Array.isArray(pRes?.data)?pRes.data:[];
 out.maps=maps;
 out.wallet=w?.data?.rules?w.data:null;
 out.sheets=Array.isArray(s?.data)?s.data:[];
 out.sheetError=!!s?.error;
 out.receipts=Array.isArray(r?.data)?r.data:[];
 out.videoCourses=Array.isArray(vcRes?.data)?vcRes.data.filter(v=>v.owned):[];
 // Run background syncs WITHOUT blocking login render! (PostgrestBuilder has .then, not .catch!)
 if(data?.student)Promise.resolve(db.rpc('bioare_my_alerts')).catch(()=>{});
 if(maps.length){
   db.auth.getSession().then(sess=>{
    const token=sess?.data?.session?.access_token;
    if(!token)return;
    fetch('/api/classphere',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({action:'sync'}),signal:AbortSignal.timeout(3000)}).catch(()=>{});
   }).catch(()=>{});
 }
 if(!maps.length)return out;
 const mapped=new Set(maps.map(x=>x.course)),sessions=(out.sessions||[]).filter(s=>!mapped.has(s.course_id)),keep=new Set(sessions.map(s=>s.id));
 out.sessions=sessions;out.attendance=(out.attendance||[]).filter(a=>keep.has(a.session_id));out.notifySchedule=[];
 for(const m of maps){
   const e=out.enrollments.find(x=>x.id===m.id),v=m.data;if(!e||!v)continue;
   e.hourly=v.hourly;e.hours_used=v.used;e.hours_total=v.purchased;e.hours_unlimited=v.hourly;e.hour_pool_id=null;
   e.lifetime=(v.attendance||[]).reduce((a,x)=>a+Number(x.hours),0);
   for(const x of v.attendance||[]){
     const id=m.id+'-'+x.id;
     sessions.push({id,title:x.topic,session_date:x.lesson_date,course_id:m.course,status:'completed',actual_start_at:x.check_in_at||x.starts_at,actual_end_at:x.check_out_at||x.ends_at,remote:true});
     out.attendance.push({status:x.status==='excused'?'leave':x.status,session_id:id,checked_in_at:x.check_in_at,checked_out_at:x.check_out_at,deducted_hours:x.hours});
   }
   if(e.status==='active')for(const x of v.slots||[])out.notifySchedule.push({...x,course_id:m.course,start_at:x.starts_at||x.start_at,end_at:x.ends_at||x.end_at,title:x.topic||x.title});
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
 // Upgrade "เข้าห้องเรียน →" buttons on video course cards to open the video player directly
 const cards=[...document.querySelectorAll('#mine article.my-class')];
 const activeItems=(ctx.enrollments||[]);
 cards.forEach((card,idx)=>{
   const e=activeItems[idx];
   if(!e||!isVideoEnrollment(e))return;
   const vc=matchVideoCourse(e);
   const url='videos.html'+(vc?'?vc='+encodeURIComponent(vc.id):'');
   const btn=card.querySelector('a.open-room');
   if(btn){
     btn.textContent='เข้าเรียนวิดีโอ →';
     btn.href=url;
     btn.onclick=null;
   }
 });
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
