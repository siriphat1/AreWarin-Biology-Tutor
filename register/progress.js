(()=>{
 const $=id=>document.getElementById(id);
 const make=(tag,cls,label='')=>{const el=document.createElement(tag);el.className=cls;el.textContent=label;return el};
 const num=n=>Number(n||0).toLocaleString('th-TH',{maximumFractionDigits:2});
 const label={present:'มาเรียน',late:'มาสาย',leave:'ลา',absent:'ขาดเรียน',pending:'รอลงเวลา'};
 const bangkok={timeZone:'Asia/Bangkok'};
 const day=d=>new Date(d).toLocaleDateString('th-TH',{...bangkok,day:'numeric',month:'short',year:'2-digit'});
 const time=d=>new Date(d).toLocaleTimeString('th-TH',{...bangkok,hour:'2-digit',minute:'2-digit'});
 function logs(data){
   const sessions=new Map((data?.sessions||[]).map(s=>[s.id,s]));
   const rows=[],rules=data?.wallet?.rules;
   for(const a of data?.attendance||[]){
     const s=sessions.get(a.session_id);
     if(!s||s.status==='cancelled')continue;
     const attended=['present','late'].includes(a.status)&&s.status==='completed';
     const reward=attended&&rules?Number(a.status==='late'?rules.late:rules.present)||0:0;
     const course=data.courses?.find(c=>c.id===s.course_id)?.title;
     const start=s.actual_start_at?time(s.actual_start_at):s.start_time?.slice(0,5);
     const end=s.actual_end_at?time(s.actual_end_at):s.end_time?.slice(0,5);
     rows.push({s,a,attended,reward,course,start,end});
   }
   rows.sort((x,y)=>String(y.s.session_date+' '+y.start).localeCompare(String(x.s.session_date+' '+x.start)));
   const more=$('allTimes'),box=$('visits'),summary=$('visitSummary'),pick=$('visitFilter');
   const icon=c=>{const el=make('i','fa-solid fa-'+c);el.setAttribute('aria-hidden','true');return el};
   const done=rows.filter(r=>r.attended),total=done.reduce((v,r)=>v+Number(r.a.deducted_hours||0),0),earned=done.reduce((v,r)=>v+r.reward,0);
   summary.replaceChildren();summary.hidden=!rows.length;
   const clock=make('span','dial'),main=make('div','log-total'),coins=make('button','log-coins');
   clock.append(icon('clock'));
   main.append(make('span','','เข้าเรียน '+num(done.length)+' คาบ'),make('strong','',num(total)+' ชม.'));
   const coin=make('b','',rules?'+'+num(earned):'—');coin.prepend(make('span','token','★'));
   coins.append(make('span','','เหรียญจากการเรียน'),coin);
   coins.onclick=()=>$('walletButton').click();coins.setAttribute('aria-label','ดูเหรียญจากการเรียนใน Mito Wallet');
   summary.append(clock,main,coins);
   const select=$('courseFilter'),status=$('statusFilter');
   select.replaceChildren(new Option('ทุกคอร์ส',''));
   for(const [id,title] of new Map(rows.map(r=>[r.s.course_id,r.course||r.s.title])))select.add(new Option(title,id));
   select.hidden=select.options.length<3;status.value='';
   let full=false;
   more.hidden=rows.length<2;
   function display(){
     box.replaceChildren();pick.hidden=!full;
     more.textContent=full?'ย่อรายการ':'ดูทั้งหมด';more.setAttribute('aria-expanded',full);
     const view=full?rows.filter(r=>(!select.value||String(r.s.course_id)===select.value)&&(!status.value||r.a.status===status.value)):rows.slice(0,3);
     if(!view.length)box.append(make('p','no-data',rows.length?'ไม่มีคาบที่ตรงกับตัวกรอง':'เมื่อครูลงเวลาแล้ว ประวัติการเข้าเรียนจะปรากฏที่นี่'));
     const nowMs=Date.now();
     let freshTimeCount=0;
     for(const r of rows){
       const ts=Date.parse(r.a.updated_at||r.a.created_at||r.s.actual_start_at||r.s.session_date||'');
       if(Number.isFinite(ts)&&nowMs-ts<=48*3600000)freshTimeCount++;
     }
     const timeDock=document.querySelector('#dock16 button[data-go="timeLog"]');
     if(timeDock){
       timeDock.classList.toggle('has-new-dot',freshTimeCount>0);
       if(freshTimeCount>0)timeDock.dataset.newLabel='ใหม่'; else delete timeDock.dataset.newLabel;
     }
     for(const {s,a,reward,course,start,end} of view){
       const row=make('details','entry'),head=make('summary',''),date=make('time','entry-day'),copy=make('div','entry-copy'),right=make('div','entry-side');
       const d=new Date(s.session_date||s.actual_start_at);
       const recTs=Date.parse(a.updated_at||a.created_at||s.actual_start_at||s.session_date||'');
       const isRecent=Number.isFinite(recTs)&&nowMs-recTs<=48*3600000;
       date.append(make('b','',d.toLocaleDateString('th-TH',{...bangkok,day:'numeric'})),make('span','',d.toLocaleDateString('th-TH',{...bangkok,month:'short'})));
       const titleEl=make('strong','',course||s.title||'คาบเรียนสด');
       if(isRecent){titleEl.append(' ',make('span','bio-new-badge','ใหม่'));row.classList.add('is-fresh-entry')}
       copy.append(titleEl,make('span','entry-time',[start&&start+(end?' – '+end:''),num(a.deducted_hours)+' ชม.'].filter(Boolean).join('  ·  ')));
       const tag=make('b','attendance-tag',label[a.status]||'รอยืนยัน');
       tag.prepend(icon(({present:'check',late:'clock',absent:'xmark',leave:'moon'})[a.status]||'hourglass-half'));
       right.append(tag);
       if(reward){const bonus=make('span','bonus','+'+num(reward));bonus.prepend(icon('star'));right.append(bonus)}
       row.dataset.attendance=a.status;
       head.append(date,copy,right);row.append(head);
       const detail=make('div','entry-note');
       if(s.title&&course&&s.title!==course)detail.append(make('b','',s.title));
       detail.append(make('span','',day(d)+' · เวลาไทย'+(s.remote?' · Notify':'')));
       if(a.checked_in_at||a.checked_out_at)detail.append(make('span','',[a.checked_in_at&&'เข้าเรียน '+time(a.checked_in_at),a.checked_out_at&&'ออก '+time(a.checked_out_at)].filter(Boolean).join('  /  ')+' น.'));
       detail.append(make('span','',s.status==='open'?'รอครูปิดคาบ':'บันทึกการใช้เวลา '+num(a.deducted_hours)+' ชม.'));
       row.append(detail);box.append(row);
     }
   }
   select.onchange=status.onchange=display;
   more.onclick=()=>{full=!full;display()};display();
 }
 function applicationCard(request){
   const confirmed=request.status==='confirmed',row=make('article','en-request');
   row.dataset.stage=confirmed?'verified':'sent';
   const ico=name=>{const i=make('i','fa-solid fa-'+name);i.setAttribute('aria-hidden','true');return i};
   const head=make('header','en-ref'),badge=make('span','en-state',confirmed?'ยืนยันใบสมัครแล้ว':request.status==='pending_payment_verification'?'รอตรวจชำระเงิน':'ได้รับใบสมัครแล้ว');
   badge.prepend(ico(confirmed?'circle-check':'clock'));head.append(badge);
   if(request.number){
     const copy=make('button','en-copy',request.number);copy.type='button';copy.append(ico('copy'));
     copy.title='คัดลอกเลขใบสมัคร';copy.setAttribute('aria-label',copy.title+' '+request.number);
     copy.onclick=async()=>{
       try{await navigator.clipboard.writeText(String(request.number));copy.textContent='คัดลอกแล้ว';setTimeout(()=>{copy.textContent=request.number;copy.append(ico('copy'))},1600)}
       catch{const range=document.createRange();range.selectNodeContents(copy);getSelection().removeAllRanges();getSelection().addRange(range)}
     };head.append(copy);
   }
   row.append(head);
   const courses=make('div','en-subjects');
   const names=String(request.course||'ใบสมัครเรียน').split(/(?<=\))\s*,\s*|\r?\n/).map(x=>x.trim()).filter(Boolean);
   for(const name of names){
     const item=make('div','en-subject'),txt=make('div','en-caption');
     const m=name.match(/^(.+?)\s*\(((?:พี่|ครู|อาจารย์|อ\.|Teacher\s)[^()]+)\)$/i);
     const title=m?.[1]?.trim()||name;
     const art=make('img','en-picture');art.alt='';art.loading='lazy';
     const topic=/netsat/i.test(title)?'exam':/สอวน|posn/i.test(title)?'course':/เคมี|chem/i.test(title)?'dna':'books';
     art.src='../website/assets/'+topic+'.webp';art.dataset.topic=topic;
     txt.append(make('h3','',title));
     if(m){const tutor=make('span','en-by',m[2]);tutor.prepend(ico('chalkboard-user'));txt.append(tutor)}
     item.append(art,txt);courses.append(item);
   }
   row.append(courses);
   const trail=make('ol','en-timeline');trail.setAttribute('aria-label','ขั้นตอนการสมัคร');
   ['ส่งใบสมัคร','ยืนยัน','เข้าห้องเรียน'].forEach((name,i)=>{
     const done=i===0||i===1&&confirmed,step=make('li',done?'passed':'',name);
     if(i===(confirmed?2:1))step.setAttribute('aria-current','step');
     step.prepend(ico(done?'check':i===2?'book-open':'clock'));trail.append(step);
   });
   const detail=make('details','en-status'),summary=make('summary','',confirmed?'รอทีมงานเปิดคอร์ส':'กำลังตรวจใบสมัคร');
   summary.prepend(ico('circle-info'));summary.append(ico('chevron-down'));
   detail.append(summary,make('p','',confirmed?'ทีมงานกำลังเปิดคอร์สให้ในระบบ เมื่อเรียบร้อยแล้วจะมีปุ่มเข้าห้องเรียน ไม่ต้องสมัครหรือชำระซ้ำ':'เมื่อทีมงานตรวจสอบการชำระเงินแล้ว สถานะจะเปลี่ยนที่นี่ ไม่ต้องส่งใบสมัครซ้ำ'));
   if(request.submitted&&Number.isFinite(Date.parse(request.submitted)))detail.append(make('small','','ส่งใบสมัครเมื่อ '+day(request.submitted)));
   const help=make('a','','ติดต่อทีมงาน');help.href='https://lin.ee/JLiQSeC';help.target='_blank';help.rel='noopener noreferrer';help.append(ico('arrow-up-right-from-square'));detail.append(help);
   row.append(trail,detail);return row;
 }
 function courses(data,items,pending){
   const box=$('mine');box.replaceChildren();
   if(pending){
     for(const request of Array.isArray(pending)?pending:[{}]){
       box.append(applicationCard(request));
     }
     if(!items.length){
       $('lessonName').textContent=pending[0]?.status==='confirmed'?'ยืนยันใบสมัครแล้ว':'ส่งใบสมัครแล้ว';
       $('lessonTime').textContent=pending[0]?.status==='confirmed'?'กำลังเปิดคอร์สในระบบ ไม่ต้องสมัครหรือชำระซ้ำ':'เมื่อยืนยันการชำระเงินแล้ว ดูคอร์สและตารางเรียนได้ที่นี่';
     }
   }
   if(!items.length&&!pending){
     const empty=make('div','no-course'),copy=make('div','');
     const art=make('img','');art.src='../website/assets/books.webp';art.alt='';
     copy.append(make('b','','เริ่มคอร์สแรกกับพี่อาร์'),make('p','','เมื่อยืนยันการสมัครแล้ว คอร์สและชั่วโมงเรียนจะอยู่ที่นี่'));
     const action=make('a','open-room','เลือกคอร์ส →');action.href=$('enroll').href;
     copy.append(action);empty.append(art,copy);box.append(empty);
   }
   for(const e of items){
     const c=data.courses?.find(c=>c.id===e.course_id)||{};
     const courseTitle=e.info16?.name||e.course_label||c.title||'คอร์สของฉัน';
     const card=make('article','my-class'),top=make('div','course-top'),text=make('div','course-copy');
     const art=make('img','cover');art.alt='';art.referrerPolicy='no-referrer';
     const fallback='../website/assets/'+(/NETSAT/i.test(c.title)?'exam':/เคมี/.test(c.title)?'dna':'welcome')+'.webp';
     art.onerror=()=>{art.onerror=null;art.src=fallback};
     art.src=/^https:\/\//i.test(c.cover_url)?c.cover_url:fallback;
     const stateEl=make('span','state',({active:'กำลังเรียน',completed:'เรียนจบแล้ว',paused:'พักการเรียน',pending:'รอตรวจสอบ',pending_payment_verification:'รอตรวจสอบ'})[e.status]||'กำลังดำเนินการ');
     const cTs=Date.parse(e.enrolled_at||e.created_at||'');
     if(Number.isFinite(cTs)&&Date.now()-cTs<=7*86400000){stateEl.append(' ',make('span','bio-new-badge','ใหม่'))}
     text.append(stateEl,make('h3','',courseTitle));
     top.append(art,text);card.append(top);
     const used=Number(e.hours_used||0),total=Number(e.hours_total||0);
     if(total>0&&!e.hours_unlimited&&!e.hourly){
       const remaining=Math.max(0,total-used),meter=make('div','bio-balance');
       meter.style.setProperty('--left',Math.min(100,remaining/total*100)+'%');
       const face=make('div','');face.append(make('b','',num(remaining)),make('small','','ชม. คงเหลือ'));meter.append(face);
       meter.setAttribute('aria-hidden','true');top.append(meter);
     }
     const info=make('div','hour-pair');
     info.append(make('span','','เรียนแล้ว '+num(used)+(total&&!e.hours_unlimited?' / '+num(total):'')+' ชม.'),make('b','',e.hours_unlimited?'ไม่จำกัดชั่วโมง':e.hours_total==null?'':'เหลือ '+num(Math.max(total-used,0))+' ชม.'));
     if(e.hourly){info.firstChild.textContent='เรียนสะสม '+num(e.lifetime)+' ชม.';info.lastChild.textContent='รอชำระ '+num(used)+' ชม.'}
     card.append(info);
     if(!e.hours_unlimited&&total>0){
       const bar=make('progress','');bar.max=total;bar.value=used;bar.setAttribute('aria-label','ชั่วโมงที่เรียนแล้ว');card.append(bar);
     }
     if(e.hour_pool_id&&items.filter(x=>x.hour_pool_id===e.hour_pool_id).length>1)card.append(make('small','pool-note','ใช้ชั่วโมงร่วมกับคอร์สในแพ็กเดียวกัน'));
     const foot=make('div','course-actions'),log=make('a','','ดูเวลาเรียน');log.href='#timeLog';foot.append(log);
     // Direct Returning-Student Renewal link (auto-opens returning flow with editable grade)
     const renewUrl=new URL('enroll.html',location.href);
     renewUrl.searchParams.set('source','bioare');
     renewUrl.searchParams.set('returning','1');
     renewUrl.searchParams.set('action','renew');
     if(e.course_id)renewUrl.searchParams.set('course',e.course_id);
     renewUrl.searchParams.set('title',courseTitle);
     const renew=make('a','renew-course19','ต่อคอร์สนี้');
     renew.href=renewUrl.href;
     foot.append(renew);
     if(['active','completed'].includes(e.status)){
       const enter=make('a','open-room','เข้าห้องเรียน →');enter.href='#class';enter.onclick=ev=>{ev.preventDefault();Campus.openRoom(e.id||e.course_id)};foot.append(enter);
     }
     card.append(foot);window.Hub16?.card(e,card,art,courseTitle);box.append(card);
   }
 }
 window.renderClub=(data,items,pending)=>{
   for(const id of ['hello','resources','getApp','timeLog'])$(id).hidden=false;
   $('moreCourse').href=$('enroll').href;
   $('showCard').onclick=()=>{
     $('intro').classList.toggle('expanded');
     $('showCard').setAttribute('aria-expanded',$('intro').classList.contains('expanded'));
     if($('intro').classList.contains('expanded'))$('intro').scrollIntoView({block:'nearest'});
   };
   courses(data,items,pending);logs(data);
 };
})();
