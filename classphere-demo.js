(()=>{
const id=k=>document.getElementById(k);
const classes=[
 ['A-Level ชีววิทยา','เซลล์และการทำงานของเซลล์',24,1],
 ['NETSAT ชีววิทยา','การถ่ายทอดลักษณะทางพันธุกรรม',16,2],
 ['ชีวเคมีเบื้องต้น','โครงสร้างของโปรตีน',12,3],
 ['ตะลุยโจทย์ สอวน.','ฝึกวิเคราะห์โจทย์ชีววิทยา',18,4]
];
const base=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Bangkok'});
const start=Date.parse(base+'T17:00:00+07:00');
const when=t=>new Date(t).toLocaleString('th-TH',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Bangkok'});
function setup(enrolled){
 const learner={id:'demo-'+(enrolled?'002':'001'),user_metadata:{full_name:enrolled?'ธารา รักเรียน':'พิมพ์ดาว ใจดี',nickname:enrolled?'ธารา':'พิมพ์'}};
 return {rewards:[],logs:enrolled?[1,2,3,4].map(i=>({key:0,back:i,status:i===3?'late':'present'})):[],learner,regs:enrolled?[{key:0,hours:8,slot:0}]:[],notes:enrolled?[{id:1,title:'เตรียมตัวก่อนคาบถัดไป',body:'ทบทวนเรื่องเยื่อหุ้มเซลล์ แล้วลองทำโจทย์ในห้องเรียนก่อนเริ่มคาบ',created_at:new Date().toISOString(),is_read:false}]:[]};
}
const demo={hourly:setup(true),student:setup(true),fresh:setup(false),waiting:setup(false)};
let current='student',state=demo[current];
const lessons=()=>state.regs.map(e=>{
 const c=classes[e.key];const t=start+c[3]*86400000+e.slot*7200000;
 return {course_id:e.key+1,id:'demo-'+e.key,title:c[1],status:'scheduled',start_at:new Date(t).toISOString(),end_at:new Date(t+7200000).toISOString()};
}).sort((a,b)=>a.start_at.localeCompare(b.start_at));
function profile(){
 const sessions=state.logs.map((a,i)=>({id:i,status:'completed',session_date:new Date(start-a.back*86400000).toISOString().slice(0,10),start_time:'17:00',end_time:'19:00',course_id:a.key+1,title:classes[a.key][0]}));
 const attendance=state.logs.map((a,i)=>({session_id:i,status:a.status,checked_in_at:['present','late'].includes(a.status)?sessions[i].session_date+'T17:'+(a.status==='late'?'12':'00')+':00+07:00':null,deducted_hours:['present','late'].includes(a.status)?2:0}));
 const paid=current==='hourly'?1020+(state.regs.length-1)*1650:state.regs.length*1650,events=state.regs.length?[{label:'เริ่มเป็นนักเรียน',delta:20},{label:'คอร์สเรียน',delta:paid/10},...state.logs.map(a=>({label:classes[a.key][0],delta:a.status==='late'?5:a.status==='present'?10:0})),...state.rewards]:[];
 const wallet={rules:{unit:10,present:10,late:5,enabled:true},balance:events.reduce((s,x)=>s+x.delta,0),paid,events,rewards:[{title:'ชีททบทวนพิเศษ',cost:100},{title:'ชุดโจทย์ชีววิทยา',cost:50}]};
 const sheets=state.regs.map(e=>({course_id:e.key+1,title:classes[e.key][1],file:new Blob(['BioAre Classphere · ตัวอย่างชีทเรียน\n'+classes[e.key][1]+'\nหัวข้อทบทวนก่อนเข้าชั้นเรียน'],{type:'text/plain;charset=utf-8'})}));
 return {wallet,sheets,sessions,attendance,student:state.regs.length?{student_code:current==='student'?'DEMO-002':'DEMO-001'}:null,courses:classes.map((c,i)=>({id:i+1,title:c[0]})),v16_schedule:lessons(),notifications:state.notes,
 enrollments:state.regs.map(e=>({course_id:e.key+1,status:'active',hours_total:classes[e.key][2],hourly:current==="hourly"&&e.key===0,hours_unlimited:current==="hourly"&&e.key===0,lifetime:e.hours,hours_used:current==="hourly"&&e.key===0?e.hours-6:e.hours}))};
}
window.AreWarinAPI={sb:{auth:{
 getSession:async()=>({data:{session:{user:state.learner}}}),getUser:async()=>({data:{user:state.learner}}),
 updateUser:async({data})=>{Object.assign(state.learner.user_metadata,data);return {data:{user:state.learner}}},
 onAuthStateChange:()=>{}
},rpc:async name=>({data:name==='student_v11_bootstrap'?profile():name==='student_v19_schedule'?lessons():{}})}};
window.previewReady=()=>{
 id('logout').textContent='เริ่มใหม่';
 id('logout').onclick=()=>{demo.hourly=setup(true);demo.student=setup(true);demo.fresh=setup(false);demo.waiting=setup(false);switchTo('student')};
 const pop=id('demoPop'),content=id('demoContent');
 function show(title,markup){
   id('demoTitle').textContent=title;content.innerHTML=markup;
   if(!pop.open)pop.showModal();
 }
 function paint(){
   const data=profile();window.demoReward=line=>state.rewards.push(line);
   user=state.learner;
   dashboard(data,current==='waiting'?[{course:'A-Level ชีววิทยา'}]:false);
   id('enroll').href='#apply';
   id('moreCourse').href='#apply';
   id('demoCheck').hidden=!state.regs.length;
   id('resources').hidden=true;
   id('getApp').hidden=false;
   document.querySelector('[data-install]').onclick=()=>show('BioAre Classphere','<p>นี่เป็นปุ่มตัวอย่าง การติดตั้งแอปใช้งานได้เมื่อเปิดเว็บไซต์จริงผ่าน HTTPS เท่านั้น</p>');
   window.practiceDemo=k=>{id('campus').close();room(k-1)};
   if(!state.regs.length&&current!=='waiting')id('mine').querySelector('a').href='#apply';
   if(current==='waiting'){id('lessonName').textContent='ส่งใบสมัครแล้ว';id('lessonTime').textContent='รอตรวจสอบการชำระเงินก่อนเปิดคอร์ส';}
   id('lineState').textContent='ในโหมดทดลอง การแจ้งเตือนจะแสดงที่นี่เท่านั้น';
   id('cardType').textContent=(state.regs.length?'บัตรนักเรียน':'บัตรสมาชิก')+' · ตัวอย่าง';
   id('refresh').onclick=paint;
   id('readFilter').setAttribute('aria-pressed','false');
   id('applicationStatus').hidden=true;if(current==='waiting')id('account').hidden=true;else id('account').hidden=false;
 }
 function switchTo(key){
   current=key;state=demo[key];
   document.querySelectorAll('[data-sample]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.sample===current)));
   id('readFilter').setAttribute('aria-pressed','false');
   paint();window.scrollTo({top:0,behavior:'instant'});
 }
 document.querySelectorAll('[data-sample]').forEach(b=>b.onclick=()=>switchTo(b.dataset.sample));
 id('demoClose').onclick=()=>pop.close();
 id('demoCheck').onclick=()=>{
  show('จำลองครูลงเวลา','<p>คาบวันนี้ · 17:00 – 19:00 น. · เฉพาะเดโม</p><label>คอร์ส<select id="markCourse">'+state.regs.map(r=>'<option value="'+r.key+'">'+classes[r.key][0]+'</option>').join('')+'</select></label><label>เช็กชื่อ<select id="markStatus"><option value="present">มาเรียน</option><option value="late">มาสาย</option><option value="absent">ขาดเรียน</option><option value="leave">ลา</option></select></label><button class="primary" id="recordDemo">บันทึกเวลา</button><p role="status" id="demoWarning"></p>');
  id('recordDemo').onclick=()=>{
   const key=+id('markCourse').value,status=id('markStatus').value;
   if(state.logs.some(x=>!x.back))return id('demoWarning').textContent='บันทึกคาบนี้แล้ว กดเริ่มใหม่เพื่อทดลองอีกครั้ง';
   state.logs.unshift({key,status,back:0});
   if(['present','late'].includes(status))state.regs.find(x=>x.key===key).hours+=2;
   paint();pop.close();id('timeLog').scrollIntoView();
  };
 };
 function apply(){
   const options=classes.map((c,i)=>state.regs.some(e=>e.key===i)?'':'<option value="'+i+'">'+c[0]+'</option>').join('');
   if(!options)return show('เลือกครบทุกคอร์สแล้ว','<p>กดเริ่มใหม่เพื่อทดลองอีกครั้งได้เลย</p>');
   show('ทดลองสมัครเรียน','<p>เรียนสดกับพี่อาร์ · ไม่มีการเก็บเงินหรือส่งใบสมัครจริง</p><label>เลือกคอร์ส<select id="demoCourse">'+options+'</select></label><label>เลือกรอบเรียน<select id="demoTime"></select></label><p id="hoursPreview"></p><button class="primary" id="demoSubmit">ยืนยันการสมัครจำลอง →</button>');
   const picker=id('demoCourse');
   picker.onchange=()=>{
     const c=classes[Number(picker.value)];
     id('demoTime').replaceChildren(...[0,1].map(i=>new Option(when(start+c[3]*86400000+i*7200000)+' น.',i)));
     id('hoursPreview').textContent='รวม '+c[2]+' ชั่วโมง · ครั้งละ 2 ชั่วโมง';
   };picker.onchange();
   id('demoSubmit').onclick=()=>{
     const key=Number(picker.value),slot=Number(id('demoTime').value);
     if(current==='waiting')switchTo('fresh');state.regs.push({key,slot,hours:0});
     state.notes.unshift({id:state.notes.length+1,title:'เพิ่มคอร์สสำเร็จ',body:classes[key][0]+' · '+when(start+classes[key][3]*86400000+slot*7200000)+' น.',created_at:new Date().toISOString(),is_read:false});
     paint();show('เพิ่มคอร์สแล้ว','<p>'+classes[key][0]+' อยู่ในคอร์สของฉันแล้ว ลองเข้าห้องเรียนหรือเปิดกระดิ่งดูข้อความใหม่ได้เลย</p><button class="primary" id="demoDone">ดูคอร์สของฉัน</button>');
     id('demoDone').onclick=()=>{pop.close();id('dashboard').scrollIntoView()};
   };
 }
 function room(k){
   const c=classes[k],slot=lessons().find(e=>e.course_id===k+1);
   show(c[0],'<p>ครูพี่อาร์ · '+when(slot.start_at)+' น.</p><h3>'+c[1]+'</h3><button class="primary" id="practice">ลองทำโจทย์อุ่นเครื่อง</button>');
   id('practice').onclick=()=>{
     const q=[['เซลล์ใช้โครงสร้างใดควบคุมการผ่านเข้าออกของสาร','เยื่อหุ้มเซลล์','นิวเคลียส'],['หน่วยพื้นฐานที่ถ่ายทอดลักษณะทางพันธุกรรมคืออะไร','ยีน','ลิพิด'],['หน่วยย่อยของโปรตีนคืออะไร','กรดอะมิโน','กลูโคส'],['การแลกเปลี่ยนแก๊สในปอดเกิดที่ใด','ถุงลมปอด','หลอดลม']][k];
     show('โจทย์อุ่นเครื่อง','<p>'+q[0]+'</p><button class="choice" id="answer2">'+q[2]+'</button><button class="choice" id="answer1">'+q[1]+'</button><p id="result" role="status"></p>');
     id('answer1').onclick=()=>id('result').textContent='ถูกต้องครับ ✦ '+q[1];
     id('answer2').onclick=()=>id('result').textContent='เกือบแล้ว ลองอีกครั้งนะครับ';
   };
 }
 document.addEventListener('click',e=>{
   const a=e.target.closest('a');if(!a||e.defaultPrevented||a.download)return;
   const href=a.getAttribute('href');
   if(href?.startsWith('#room-')){e.preventDefault();return room(+href.slice(6))}
   if(['#timeLog','#account','#inbox','#mine','#dashboard','#intro'].includes(href))return;
   e.preventDefault();
   if(a.closest('#reminders,#calendarPick'))return show('ปฏิทินตัวอย่าง','<p>ในเว็บจริงสามารถเพิ่มคาบลง Google Calendar หรือบันทึกไฟล์ .ics ได้</p>');
   if(a.id==='enroll'||href==='#apply')return apply();
   if(href==='#schedule'||a.id==='classroom'){
     if(!state.regs.length)return apply();
     show('ห้องเรียนและตารางของฉัน',lessons().map(l=>'<button class="choice" data-room="'+(l.course_id-1)+'">'+classes[l.course_id-1][0]+'<br><small>'+when(l.start_at)+' น. · เข้าห้องเรียน →</small></button>').join(''));
     content.querySelectorAll('[data-room]').forEach(b=>b.onclick=()=>room(+b.dataset.room));
   }
 });
 switchTo('student');
};
})();