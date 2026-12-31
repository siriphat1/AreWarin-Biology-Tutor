(()=>{
'use strict';
const $=s=>document.querySelector(s), esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const client=()=>window.AreWarinAPI?.sb,studio=$('#studio28'),app=$('#app');
const hub=document.createElement('dialog');hub.className='ba28';document.body.append(hub);
const paths=['M3 5h18v12H3zM8 21h8M12 17v4','M3 5h18v14H3zM10 9l5 3-5 3z','M12 2 2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5','M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2','M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2M9 12h6M9 16h4','M15 20v-2a6 6 0 0 0-12 0v2M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M17 4q6 3 0 6M17 14q4 1 4 6','M4 5h16v16H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4'];
const icon=i=>'<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[i]+'"/></svg>';
const labels={live:'คอร์สสด',video:'วิดีโอคอร์ส',bundles:'แพครวม',replays:'เรียนย้อนหลัง',exams:'ข้อสอบ & DB',teachers:'ติวเตอร์',events:'ตารางเรียน'},keys=Object.keys(labels);
let state,tab='live',busy=false,term='',filter='',editing=null;
const find=id=>state.teachers.find(t=>t.id===id),name=id=>esc(find(id)?.name||'ไม่ระบุครู');
const btn=(label,act,id='',cls='')=>'<button type="button" class="'+cls+'" data-do="'+act+'" data-id="'+esc(id)+'">'+label+'</button>';
const option=(key,label,current)=>'<option value="'+esc(key)+'" '+(current===key?'selected':'')+'>'+esc(label)+'</option>';
const teacherSelect=(id,any=false)=>'<select aria-label="ติวเตอร์" name="tutor" required>'+(any?option('','ครูทุกคน',id):option('','เลือกติวเตอร์',id))+state.teachers.filter(t=>any||t.active||t.id===id).map(t=>option(t.id,t.name,id)).join('')+'</select>';
const badge=(v,a='เปิดรับสมัคร',b='ปิดรับสมัคร')=>'<small class="'+(v?'on':'')+'">'+(v?a:b)+'</small>';
function card(row){
 const {id,title,active,tutor}=row;
 const edit=btn('แก้ไข','edit',id);
 let line='',note='',actions='',mark='',pic=icon(keys.indexOf(tab));
 if(tab==='teachers'){
  const slug={'พี่ต่อ':'tor','พี่ต้อง':'tong','พี่เอมมี่':'emmy'}[row.name];
  if(row.name==='พี่อาร์')pic='<img alt="" src="../website/assets/ar-profile.webp">';
  if(row.name==='พี่เอ็มมี่')pic='<img alt="ศูนย์ผู้สอน" src="../website/portraits/emmy.webp">';if(slug)pic='<img alt="" src="../website/portraits/'+slug+'.webp">';
  line=esc(row.name)+' · '+esc(row.full);
  note=esc(row.subjects.join(' · '))+'<br>'+[...state.live,...state.video].filter(c=>c.tutor===id).length+' คอร์ส'+(state.manager?' · '+esc(row.email||'ยังไม่ผูกอีเมล'):'');
  mark=badge(active,'เปิดโปรไฟล์','พักโปรไฟล์');
  actions=btn('🪪 บัตรติวเตอร์','tutor_card',id)+edit+(state.manager?(row.email?btn('ตั้งรหัสผ่าน','setpass',id)+btn(row.enabled?'พักสิทธิ์ Studio':'เปิดสิทธิ์ Studio','permission',id):btn('เชื่อมบัญชี','link',id)+btn('สร้างบัญชีครู','invite',id,'primary')):'');
 }else if(tab==='events'){
  line=esc(title)+' · '+esc(row.name);
  const fmt=(date,options)=>new Date(date).toLocaleString('th-TH',{timeZone:'Asia/Bangkok',...options});
  note=name(tutor)+' · '+fmt(row.start,{dateStyle:'medium',timeStyle:'short'})+' – '+fmt(row.end,{timeStyle:'short'})+' น.';
  mark=badge(true,'นัดแล้ว');
 }else{
  line=esc(title);mark=badge(active,'เปิดรับสมัคร',tab==='live'?'ปิดรับสมัคร':'ยังไม่เผยแพร่');
  if(tab==='live'){
   const appr=row.approval||'approved';
   const fmtTxt={individual:'เรียนเดี่ยว',group:'เรียนกลุ่ม',both:'เดี่ยว & กลุ่ม'}[row.studyFormat||'both']||'เดี่ยว & กลุ่ม';
   mark=badge(appr==='approved'&&active,appr==='pending'?'รออนุมัติ':appr==='rejected'?'ไม่ผ่านอนุมัติ':'เปิดรับสมัคร',appr==='pending'?'รออนุมัติจาก Manager':appr==='rejected'?'ไม่ผ่านอนุมัติ':'ปิดรับสมัคร');
   note=name(tutor)+' · '+esc(row.subject||'ทั่วไป')+' · '+fmtTxt+' · '+state.roster.filter(x=>x.courseId===id).length+' รายการเรียน';
   actions=(state.manager&&appr==='pending'?btn('✓ อนุมัติเปิดรับ','approve_live',id,'primary')+btn('ไม่อนุมัติ','reject_live',id):'')+btn('ดูตัวอย่าง','preview',id)+edit+(state.manager||appr==='approved'?btn(active?'ปิดรับ':'เปิดรับ','toggle_course',id):'')+btn('🗑️ ลบ','delete_course',id);
  }
  else{note=name(tutor)+' · '+esc(row.subject||'ทั่วไป')+' · '+row.clips.length+' บทเรียน · '+Number(row.price).toLocaleString('th-TH')+' บาท / อายุ '+row.days+' วัน';actions=btn('ดูตัวอย่าง','preview',id)+edit+btn(active?'ปิดรับ':'เปิดรับ','toggle_course',id)+btn('🗑️ ลบ','delete_course',id)+btn('บทเรียน','lessons',id,'primary')}
 }
 return '<article><div class="symbol">'+pic+'</div><div class="grow"><strong>'+line+'</strong>'+mark+'<p>'+note+'</p></div><div class="buttons">'+actions+'</div></article>';
}
function rows(){
 const data=state[tab].filter(x=>(!filter||filter===(tab==='teachers'?x.id:x.tutor))&&[x.name,x.title,x.full,x.subject,x.subjects,x.email,find(x.tutor)?.name].join(' ').toLowerCase().includes(term.trim().toLowerCase()));
 hub.querySelector('.items').innerHTML=data.map(card).join('')||'<p class="empty">'+(term||filter?'ไม่พบรายการที่ค้นหา':'ยังไม่มีรายการในหมวดนี้')+'</p>';
}
function shell(body){
 hub.innerHTML='<header><div><b>BioAre</b> &nbsp; / &nbsp; '+(state?.manager?'Manager':'Tutor Studio')+'</div><div class="buttons">'+(studio?btn('ออกจากระบบ','logout'):btn('กลับ Manager ×','close'))+'</div></header><main>'+body+'<p role="status"></p></main>';
 hub.scrollTop=0;
}
function status(msg){hub.querySelector('[role=status]').textContent=msg}
function home(message=''){
 editing=null;
 const add=state.manager||tab!=='teachers';
 const isNew30=iso=>{const ms=Date.parse(String(iso||'2026-12-31')+'T00:00:00+07:00');const age=Date.now()-ms;return Number.isFinite(ms)&&age>=-86400000&&age<=30*86400000};
 const newPill=isNew30('2026-12-31')?' <em style="display:inline-flex;align-items:center;padding:1px 6px;border-radius:999px;background:linear-gradient(135deg,#f43f5e,#e11d48);color:#fff;font:800 9.5px/1.2 Anuphan,sans-serif;font-style:normal;margin-left:4px;vertical-align:middle">NEW</em>':'';
 const menus=keys.map((k,i)=>btn(icon(i)+(k==='teachers'&&!state.manager?'โปรไฟล์':labels[k])+(['replays','bundles','exams'].includes(k)?newPill:' <span>'+(state[k]?.length||0)+'</span>'),'tab',k,k===tab?'chosen':'')).join('');
 if(tab==='replays'||tab==='bundles'||tab==='exams'){
  const mountId=tab==='bundles'?'t28BundlesMount':tab==='exams'?'t28ExamsMount':'t28ReplaysMount';
  shell('<div class="hero"><div><em>TEACHING SPACE</em><h2>'+(state.manager?'จัดการการสอน':'สวัสดี '+name(state.self))+'</h2></div><img src="../website/assets/welcome.webp" alt=""></div><nav>'+menus+'</nav><div id="'+mountId+'"></div>'+
   (state.manager&&!studio?'<footer><a href="../tutor-studio/" target="_blank" rel="noopener">ทางเข้าสำหรับติวเตอร์ ↗</a>'+btn('คัดลอกลิงก์ครู','copy')+btn('รีเฟรช','refresh')+'</footer>':'<footer>'+btn('รีเฟรช','refresh')+'</footer>'));
  if(tab==='bundles')window.BioBundles30?.mount?.(hub.querySelector('#'+mountId));
  else if(tab==='exams')window.BioExamAdmin30?.mount?.(hub.querySelector('#'+mountId));
  else window.BioReplays30?.mount?.(hub.querySelector('#'+mountId));
  status(message);
  return;
 }
 shell('<div class="hero"><div><em>TEACHING SPACE</em><h2>'+(state.manager?'จัดการการสอน':'สวัสดี '+name(state.self))+'</h2></div><img src="../website/assets/welcome.webp" alt=""></div><nav>'+menus+'</nav>'+
 '<div class="bar"><h3>'+(tab==='teachers'&&!state.manager?'โปรไฟล์ของฉัน':labels[tab])+'</h3>'+(add?btn('＋ '+({live:'เพิ่มคอร์สสด',video:'เพิ่มวิดีโอคอร์ส',teachers:'เพิ่มติวเตอร์',events:'นัดคาบเรียน'})[tab],'new','','primary'):'')+'</div>'+
 '<div class="tools"><input aria-label="ค้นหา" type="search" placeholder="ค้นหาชื่อครู คอร์ส หรือผู้เรียน" value="'+esc(term)+'">'+(state.manager&&tab!=='teachers'?teacherSelect(filter,true):'')+'</div><div class="items"></div>'+
 (state.manager&&!studio?'<footer><a href="../tutor-studio/" target="_blank" rel="noopener">ทางเข้าสำหรับติวเตอร์ ↗</a>'+btn('คัดลอกลิงก์ครู','copy')+btn('รีเฟรช','refresh')+'</footer>':'<footer>'+btn('รีเฟรช','refresh')+'</footer>'));
 rows();status(message);
 hub.querySelector('[type=search]').oninput=e=>{term=e.target.value;rows()};
 const select=hub.querySelector('select');if(select)select.onchange=e=>{filter=e.target.value;rows()};
}
function lessons(id){
 const v=state.video.find(x=>x.id===id);
 const sheetMap=new Map((v.chapterSheets||[]).map(cs=>[String(cs.chapter||'').trim(),cs]));
 const groups=new Map();
 (v.clips||[]).forEach(l=>{const ch=String(l.chapter||'บทเรียนทั่วไป').trim();if(!groups.has(ch))groups.set(ch,[]);groups.get(ch).push(l)});
 (v.chapterSheets||[]).forEach(cs=>{const ch=String(cs.chapter||'').trim();if(ch&&!groups.has(ch))groups.set(ch,[])});
 const grouped=[...groups.entries()].map(([chap,items],gIdx)=>{
  const cs=sheetMap.get(chap);
  const subRows=items.map((l,sIdx)=>'<article style="margin-left:14px"><div class="symbol">'+(gIdx+1)+'.'+(sIdx+1)+'</div><div class="grow"><strong>'+esc(l.title)+'</strong><p>'+(l.hasVideo===false?'⏳ รออัปโหลดคลิป':Math.floor(l.duration/60)+':'+String(l.duration%60).padStart(2,'0'))+(l.free?' · ดูฟรี':'')+(l.sheet?' · 📎 ชีทตอน':'')+'</p></div>'+btn('แก้ไข','clip',id+'/'+l.id)+'</article>').join('');
  return '<div style="margin:12px 0;padding:12px;border:1px solid #e2e8f0;border-radius:16px;background:#f8fafc"><div class="bar" style="margin:0 0 8px"><div><strong>บทที่ '+(gIdx+1)+' · '+esc(chap)+'</strong><small style="display:block;color:#64748b">'+items.length+' บทเรียนย่อย'+(cs?' · 📎 '+esc(cs.title||'มีชีทประจำบทแล้ว'):'')+'</small></div><div class="buttons"><button type="button" data-do="chapter_sheet" data-id="'+esc(id)+'" data-chapter="'+esc(chap)+'">'+(cs?'📎 แก้ไขชีทประจำบท ✓':'📎 ชีทประจำบท')+'</button><button type="button" class="primary" data-do="clip_in_chapter" data-id="'+esc(id)+'" data-chapter="'+esc(chap)+'">＋ บทเรียนย่อย</button></div></div>'+subRows+'</div>';
 }).join('');
 shell(btn('‹ วิดีโอคอร์ส','back')+'<div class="bar"><h3>'+esc(v.title)+'</h3>'+btn('＋ เพิ่มบท / บทเรียนย่อย','clip',id,'primary')+'</div><p>จัดกลุ่มเป็นบทหลัก → บทเรียนย่อย พร้อมแนบชีท PDF หรือ Google Drive ประจำบทได้เลย</p>'+grouped+btn('แก้ไขคอร์ส','edit',id));
}
function form(op,row={},lesson){
 editing={op,row,lesson};
 const teacher=['profile','teacher'].includes(op);
 const item=op==='clip'?lesson||{}:row;
 const field=(k,label,type='text',attr='',value=item[k])=>'<label>'+label+'<input name="'+k+'" type="'+type+'" '+attr+' value="'+esc(value)+'"></label>';
 const check=(key,title,yes=item[key])=>'<label class="tick"><input type="checkbox" name="'+key+'" '+(yes?'checked':'')+'>'+title+'</label>';
 let html='';
 if(op==='event'){
  let roster=state.roster.filter(x=>x.tutor&&(!filter||x.tutor===filter));
  if(!roster.length)return status('ยังไม่มีนักเรียนที่มีคอร์สสดและครูในรายการนี้');
  const todayBkk=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Bangkok'});
  const defWd=(()=>{const d=new Date(todayBkk+'T12:00:00+07:00').getDay();return d===0?7:d})();
  html='<label>นักเรียนและคอร์สที่ลงเรียน<select required name="id">'+option('','เลือกรายการ')+roster.map(x=>option(x.id,x.name+' · '+x.course+' · '+find(x.tutor)?.name+' · '+x.id.slice(-6))).join('')+'</select></label>'+
   field('title','หัวข้อคาบเรียน','text','required')+
   '<label>รูปแบบการนัดหมาย<select name="eventMode"><option value="weekly" selected>🔁 นัดหลายวันประจำสัปดาห์</option><option value="custom">🗓️ เลือกหลายวัน / แยกเวลาเอง</option><option value="single">📅 นัดครั้งเดียว (1 วัน)</option></select></label>'+
   '<div id="t28EvWeekly" style="padding:12px;border:1px solid #e2e8f0;border-radius:14px;background:#f8fafc;display:grid;gap:10px">'+
   '<div><small style="font-weight:700;color:#475569;display:block;margin-bottom:6px">เลือกวันเรียนในสัปดาห์ (เลือกได้หลายวัน)</small><div style="display:flex;flex-wrap:wrap;gap:6px">'+[[1,'จ'],[2,'อ'],[3,'พ'],[4,'พฤ'],[5,'ศ'],[6,'ส'],[7,'อา']].map(([d,lb])=>'<label style="display:inline-flex;align-items:center;gap:5px;padding:6px 10px;border:1px solid #cbd5e1;border-radius:10px;background:#fff;cursor:pointer;margin:0"><input type="checkbox" name="eventWeekdays" value="'+d+'" '+(d===defWd?'checked':'')+' style="width:auto;margin:0"><span>'+lb+'</span></label>').join('')+'</div></div>'+
   '<div class="pair">'+field('startDay','เริ่มตั้งแต่วันที่','date','min="'+todayBkk+'"',todayBkk)+field('weeks','จำนวนสัปดาห์ (1–24)','number','min="1" max="24"',4)+'</div>'+
   '<div class="pair">'+field('weeklyStart','เริ่ม','time','','18:00')+field('weeklyEnd','สิ้นสุด','time','','19:30')+'</div>'+
   '<div id="t28EvPreview" style="font-size:12.5px;color:#475569"></div></div>'+
   '<div id="t28EvCustom" hidden style="padding:12px;border:1px solid #e2e8f0;border-radius:14px;background:#f8fafc;display:grid;gap:8px"><div id="t28EvRows" style="display:grid;gap:6px"></div><button type="button" id="t28EvAddRow">＋ เพิ่มวันเรียนอีกวัน</button></div>'+
   '<div id="t28EvSingle" hidden>'+field('day','วันที่เรียน (เวลาไทย)','date','min="'+todayBkk+'"',todayBkk)+'<div class="pair">'+field('start','เริ่ม','time','','18:00')+field('end','สิ้นสุด','time','','19:30')+'</div></div>';
 }else if(op==='invite'){
  html='<p>'+esc(row.name)+' · กรอกรหัสผ่านเพื่อสร้างบัญชีให้ครูใช้งานได้ทันที หรือเว้นว่างเพื่อส่งลิงก์ทางอีเมล</p>'+field('email','อีเมลครู','email','required')+field('password','รหัสผ่านครู (อย่างน้อย 8 ตัว · เว้นว่างเพื่อส่งเมลเชิญ)','password','minlength="8" autocomplete="new-password"','');
 }else if(op==='link'){
  html='<p>'+esc(row.name)+' · ใช้อีเมลบัญชีครูเดิม (ห้ามใช้บัญชีนักเรียน) สามารถตั้งรหัสผ่านใหม่ให้ครูพร้อมเชื่อมบัญชีได้ทันที</p>'+field('email','อีเมลครู','email','required')+field('password','ตั้ง/รีเซ็ตรหัสผ่านให้ครู (อย่างน้อย 8 ตัว · เว้นว่างเพื่อใช้รหัสเดิม)','password','minlength="8" autocomplete="new-password"','');
 }else if(op==='chapter_sheet'){
  const curCs=(row.chapterSheets||[]).find(cs=>String(cs.chapter||'').trim()===String(lesson?.chapter||'').trim())||null;
  html='<p>คอร์ส <b>'+esc(row.title)+'</b> · แนบชีท PDF หรือลิงก์ Google Drive ประจำบทนี้</p>'+field('chapter','ชื่อบทหลัก','text','required readonly',lesson?.chapter||'')+field('sheetTitle','ชื่อชีท (ไม่บังคับ)','text','maxlength="160" placeholder="เช่น เอกสารประกอบบทที่ 1"',curCs?.title||'')+field('sheetUrl','ลิงก์ชีท (Google Drive / PDF https://)','url','placeholder="https://drive.google.com/file/d/.../view"',curCs?.isUrl?curCs.path:'')+field('sheet','หรืออัปโหลดไฟล์ชีทประจำบท (.pdf)','file','accept=".pdf"','')+(curCs?check('remove','ลบชีทประจำบทนี้ออก',false):'');
 }else if(op==='setpass'){
  html='<p>'+esc(row.name)+' · ตั้งหรือเปลี่ยนรหัสผ่านใหม่สำหรับบัญชี <b>'+esc(row.email)+'</b> เพื่อให้ครูเข้า Tutor Studio ได้ทันที</p>'+field('email','อีเมลบัญชีครู','email','required readonly',row.email)+field('password','รหัสผ่านใหม่ (อย่างน้อย 8 ตัวอักษร)','password','required minlength="8" autocomplete="new-password"','');
 }else{
  if(!teacher&&op!=='clip')html+=!state.manager?'<p>ผู้สอน · '+name(row.tutor||state.self)+'</p>':'<label>ผู้สอน'+teacherSelect(row.tutor||filter)+'</label>';
  html+=field('title',teacher?'ชื่อแสดงผล':op==='clip'?'ชื่อบทเรียน':'ชื่อคอร์ส','text','required maxlength="180"',teacher?item.name:item.title);
  if(op==='live'||op==='video')html+=field('subject','วิชาที่แสดงบนหน้าหลัก','text','required list="subjects28" maxlength="90"')+'<datalist id="subjects28">'+[...new Set([...state.teachers.flatMap(t=>t.subjects),...state.live.map(c=>c.subject),...state.video.map(c=>c.subject)])].filter(Boolean).map(s=>option(s,s)).join('')+'</datalist>'+field('cover','ลิงก์ภาพปกคอร์ส (รองรับลิงก์แชร์ Google Drive หรือ URL รูปภาพ https://)','url','placeholder="https://drive.google.com/file/d/.../view"','')+'<div class="coverPreview30" id="coverPreview30" hidden><img alt="ตัวอย่างภาพปก"></div>'+field('target','เหมาะสำหรับ / ระดับชั้น (เช่น ม.4–ม.6 · เตรียมสอบ A-Level)','text','maxlength="180"');
  if(teacher)html+=field('full','ชื่อและนามสกุล')+(state.manager?field('subjects','วิชาที่สอน (คั่นด้วยจุลภาค ,)','text','',item.subjects?.join(', ')):'')+field('imageUrl','ลิงก์ภาพโปรไฟล์ครู (รองรับลิงก์แชร์ Google Drive หรือ https://)','url','placeholder="https://drive.google.com/file/d/.../view"',item.imageUrl||'')+'<label>ประวัติการศึกษา (ขึ้นบรรทัดใหม่ต่อ 1 รายการ)<textarea name="education" placeholder="เช่น ปริญญาเอก สาขาเคมี จุฬาลงกรณ์มหาวิทยาลัย">'+esc((item.education||[]).join('\n'))+'</textarea></label><label>ผลงาน / จุดเด่นการสอน (ขึ้นบรรทัดใหม่ต่อ 1 รายการ)<textarea name="awards" placeholder="เช่น หลักสูตรนานาชาติ IGCSE / A-Level">'+esc((item.awards||[]).join('\n'))+'</textarea></label>';
  if(op!=='clip')html+='<label>'+(op==='live'||op==='video'?'คำอธิบายสั้น (แสดงบนการ์ดคอร์ส)':'รายละเอียด')+'<textarea name="about">'+esc(row.about)+'</textarea></label>';
  if(op==='live'||op==='video')html+='<label>รายละเอียดคอร์สฉบับเต็ม<textarea name="fullDesc" placeholder="อธิบายแนวทางการสอน จุดเด่น สิ่งที่นักเรียนจะได้รับ...">'+esc(row.fullDesc)+'</textarea></label><label>หัวข้อ / โครงสร้างเนื้อหาที่เรียน (ขึ้นบรรทัดใหม่ต่อ 1 หัวข้อ)<textarea name="syllabus" placeholder="บทที่ 1 ...&#10;บทที่ 2 ...">'+esc(row.syllabus)+'</textarea></label>';
  if(op==='live'){
   const curFmt=item.studyFormat||'both';
   html+='<div class="pair"><label>รูปแบบการเรียน<select name="studyFormat">'+option('both','เรียนเดี่ยวและกลุ่ม',curFmt)+option('individual','เรียนเดี่ยว',curFmt)+option('group','เรียนกลุ่ม',curFmt)+'</select></label><label>ประเภทเนื้อหา<select name="type">'+option('content','เนื้อหา',item.type)+option('exam','ตะลุยโจทย์',item.type)+'</select></label></div>'+check('university','ระดับมหาวิทยาลัย')+(state.manager?check('active','เปิดรับสมัคร'):'<p>คอร์สสดที่ครูสร้างจะส่งให้เจ้าของสถาบัน (Manager) อนุมัติก่อนเปิดรับสมัคร</p>');
  }
  if(op==='video')html+='<div class="pair">'+field('price','ราคา (บาท)','number','min="0.01" step="0.01" required')+field('days','สิทธิ์เรียน (วัน)','number','min="1" max="3650" required',item.days||180)+'</div>'+(row.id?check('active','เปิดรับสมัคร'):'<p>บันทึกร่างก่อน แล้วเพิ่มวิดีโอเพื่อเปิดรับสมัคร</p>');
  if(op==='clip'){
   const chapList=[...new Set([...(row.clips||[]).map(x=>x.chapter),...(row.chapterSheets||[]).map(x=>x.chapter)].filter(Boolean))];
   html+=field('chapter','ชื่อบทหลัก (เลือกบทเดิมเพื่อเพิ่มบทเรียนย่อย หรือพิมพ์บทใหม่)','text','required list="ch28List" placeholder="เช่น บทที่ 1"',lesson?.chapter||'')+'<datalist id="ch28List">'+chapList.map(ch=>option(ch,ch)).join('')+'</datalist>'+field('videoUrl','ลิงก์วิดีโอ (ไม่บังคับ · เว้นว่างได้ถ้ายังไม่มีคลิป / YouTube, Drive, Cloudflare)','url','placeholder="https://youtu.be/... หรือเว้นว่างเพื่อสร้างบทย่อยไว้ก่อน"',item.videoUrl||'')+field('path',lesson?.id?'หรืออัปโหลดไฟล์วิดีโอแทนที่ (เว้นว่างเพื่อใช้เดิม/ลิงก์ด้านบน)':'หรืออัปโหลดไฟล์วิดีโอ (.mp4 / .webm · ไม่บังคับ)','file','accept=".mp4,.webm"','')+field('duration','ความยาวคลิป (วินาที · ตรวจจับอัตโนมัติ / ใส่ 0 ถ้ายังไม่มีคลิป)','number','min="0" placeholder="0 (ตรวจจับอัตโนมัติ)"',item.duration??0)+field('sheetUrl','ลิงก์ชีทเฉพาะบทเรียนย่อย (ไม่บังคับ · Google Drive / https://)','url','placeholder="https://drive.google.com/file/d/.../view"',item.sheetUrl||'')+field('sheet','หรืออัปโหลดชีทเฉพาะตอน (.pdf · ไม่บังคับ)','file','accept=".pdf"','')+check('free','เปิดให้สมาชิกดูเป็นตัวอย่าง');
  }
 }
 shell(btn('‹ ย้อนกลับ','cancel')+'<div class="editHead30"><em>BIOARE &nbsp; / &nbsp; MANAGER</em><img alt="" src="../website/assets/books.webp"><h3>'+({clip:'บทเรียนย่อย',chapter_sheet:'ชีทประจำบท',profile:'แก้ไขโปรไฟล์',teacher:'เพิ่มติวเตอร์',invite:'สร้างบัญชีครู',link:'เชื่อมบัญชีติวเตอร์',setpass:'ตั้งรหัสผ่านครู',event:'นัดคาบเรียนสด',live:'คอร์สสด',video:'วิดีโอคอร์ส'})[op]+'</h3></div><form>'+html+'<div class="buttons" style="margin-top:8px"><button class="primary" type="submit">บันทึก'+(op==='video'&&!row.id?'และเพิ่มบทเรียน':'')+'</button>'+((op==='live'||op==='video')?'<button type="button" id="previewDetail30">👁 ดูตัวอย่างหน้ารายละเอียด</button>':'')+'</div></form>');
 const prevBtn=hub.querySelector('#previewDetail30');
 if(prevBtn){
  prevBtn.onclick=()=>{
   const f=hub.querySelector('form'),fd=new FormData(f);
   const tid=String(fd.get('tutor')||row.tutor||state.self||'');
   const tObj=find(tid);
   window.BioCards30?.openDetail?.({
    kind:op,
    title:String(fd.get('title')||row.title||'ชื่อคอร์ส').trim(),
    subject:String(fd.get('subject')||row.subject||'BioAre').trim(),
    teacher:tObj?.name||'BioAre',
    teacher_full:tObj?.full||'',
    teacher_image:tObj?.imageUrl||'',
    tutor_id:tid,
    cover:String(fd.get('cover')||'').trim(),
    target:String(fd.get('target')||'').trim(),
    about:String(fd.get('about')||'').trim(),
    full_desc:String(fd.get('fullDesc')||'').trim(),
    syllabus:String(fd.get('syllabus')||'').trim(),
    study_format:String(fd.get('studyFormat')||'both'),
    price:Number(fd.get('price')||row.price||0),
    days:Number(fd.get('days')||row.days||0),
    clipsCount:(row.clips||[]).length
   },{root:'../',preview:true});
  };
 }
 const coverInp=hub.querySelector('form input[name=cover]'),coverBox=hub.querySelector('#coverPreview30');
 if(coverInp&&coverBox){
  coverInp.value=row.cover||'';
  const showPreview=()=>{
   const src=window.BioCards30?.resolveCover?window.BioCards30.resolveCover(coverInp.value):coverInp.value.trim();
   coverBox.hidden=!src;
   if(src)coverBox.querySelector('img').src=src;
  };
  coverInp.addEventListener('input',showPreview);showPreview();
 }
 if(op==='clip') window.BioVideoDuration30?.attach?.(hub.querySelector('form'));
 if(op==='event'){
  const f=hub.querySelector('form'),modeSel=f.querySelector('select[name=eventMode]');
  const boxes={weekly:f.querySelector('#t28EvWeekly'),custom:f.querySelector('#t28EvCustom'),single:f.querySelector('#t28EvSingle')};
  const rowsEl=f.querySelector('#t28EvRows'),prevEl=f.querySelector('#t28EvPreview');
  const todayBkk=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Bangkok'});
  const addDays=(iso,n)=>{const d=new Date(iso+'T12:00:00+07:00');d.setDate(d.getDate()+n);return d.toLocaleDateString('sv-SE',{timeZone:'Asia/Bangkok'})};
  const addRow=(dv,st='18:00',en='19:30')=>{
   const r=document.createElement('div');r.style.cssText='display:grid;grid-template-columns:1.3fr 1fr 1fr auto;gap:6px;align-items:center';
   r.innerHTML='<input type="date" class="ev-d" min="'+todayBkk+'" value="'+esc(dv)+'"><input type="time" class="ev-s" value="'+esc(st)+'"><input type="time" class="ev-e" value="'+esc(en)+'"><button type="button" class="ev-x">×</button>';
   r.querySelector('.ev-x').onclick=()=>{if(rowsEl.children.length>1)r.remove()};
   rowsEl.appendChild(r);
  };
  addRow(addDays(todayBkk,1));addRow(addDays(todayBkk,3));
  f.querySelector('#t28EvAddRow').onclick=()=>{const l=rowsEl.lastElementChild;addRow(addDays(l?.querySelector('.ev-d')?.value||todayBkk,2),l?.querySelector('.ev-s')?.value||'18:00',l?.querySelector('.ev-e')?.value||'19:30')};
  const buildWeekly=()=>{
   const sd=f.querySelector('input[name=startDay]')?.value||todayBkk,w=Math.max(1,Math.min(24,Number(f.querySelector('input[name=weeks]')?.value||4)));
   const st=f.querySelector('input[name=weeklyStart]')?.value||'',en=f.querySelector('input[name=weeklyEnd]')?.value||'';
   const set=new Set([...f.querySelectorAll('input[name=eventWeekdays]:checked')].map(x=>Number(x.value)));
   if(!set.size||!sd)return [];
   const out=[],nowMs=Date.now();
   for(let i=0;i<w*7&&out.length<60;i++){
    const iso=addDays(sd,i),jd=new Date(iso+'T12:00:00+07:00').getDay(),wd=jd===0?7:jd;
    if(!set.has(wd))continue;
    if(en&&new Date(iso+'T'+en+':00+07:00').getTime()<=nowMs)continue;
    out.push({day:iso,start:st,end:en});
   }
   return out;
  };
  const refreshPrev=()=>{
   const list=buildWeekly();
   prevEl.textContent=list.length?'จะสร้างทั้งหมด '+list.length+' คาบ ('+list.slice(0,5).map(x=>x.day).join(', ')+(list.length>5?' …':'')+')':'เลือกวันในสัปดาห์อย่างน้อย 1 วัน';
  };
  const syncMode=()=>{const m=modeSel.value;Object.entries(boxes).forEach(([k,el])=>{if(el)el.hidden=k!==m});if(m==='weekly')refreshPrev()};
  modeSel.onchange=syncMode;boxes.weekly.addEventListener('change',refreshPrev);boxes.weekly.addEventListener('input',refreshPrev);
  f._buildWeekly=buildWeekly;syncMode();
 }
 const selector=hub.querySelector('form select[name=tutor]');
 if(selector){
  const info=document.createElement('div');info.className='teachInfo30';selector.closest('label').after(info);
  function updateTeacher(){
   const t=find(selector.value);info.hidden=!t;if(!t)return;
   const slug=window.BioCards30?.slug(t.name);
   const ph=window.BioCards30?.resolveTutorPhoto?window.BioCards30.resolveTutorPhoto(t.imageUrl,slug,'../'):{src:slug==='ar'?'../website/assets/ar-profile.webp':slug?'../website/portraits/'+slug+'.webp':'../website/assets/mito.svg',fallback:'../website/assets/mito.svg'};
   info.innerHTML='<img alt="" src="'+esc(ph.src)+'" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src=\''+esc(ph.fallback)+'\'"><div><b>'+esc(t.name)+'</b><br>'+esc(t.subjects.join(' · ')||t.full)+'</div>';
   const choices=hub.querySelector('#subjects28');
   if(choices)choices.innerHTML=t.subjects.map(s=>option(s,s)).join('');
  }
  selector.addEventListener('change',updateTeacher);updateTeacher()
 }
}
async function rpc(p){
 const {data,error}=await client().rpc('bioare_manage28',{p});
 if(error)throw Error(/PGRST202|42883/.test(error.code)?'ยังไม่ได้ติดตั้งส่วนเชื่อมต่อ Manager ในฐานข้อมูลนี้':error.code==='23505'?'ชื่อหรือบัญชีนี้ถูกใช้แล้ว':error.message);
 return data;
}
async function save(f){
 const {op,row,lesson}=editing,fd=new FormData(f),p={op};
 for(const [key,value] of fd)if(typeof value==='string')p[key]=value.trim();
 for(const input of f.querySelectorAll('[type=checkbox]'))p[input.name]=input.checked;
 if(row.id)p.id=row.id;
 if(p.subjects!==undefined)p.subjects=p.subjects.split(',').map(x=>x.trim()).filter(Boolean);
 if(p.education!==undefined)p.education=p.education.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 if(p.awards!==undefined)p.awards=p.awards.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 if(op==='invite'){
  if(!confirm('สร้างบัญชี '+row.name+' ด้วย '+p.email+(p.password?' พร้อมตั้งรหัสผ่านให้ทันที?':' และส่งคำเชิญทางอีเมล?')))return;
  const {data,error}=await client().functions.invoke('invite-tutor28',{body:{mode:'invite',tutor:row.id,email:p.email,password:p.password||''}});
  if(error){let msg=error.message;try{msg=(await error.context.json()).message||msg}catch{}throw Error(msg)}
  await refresh();status(data.message);return;
 }
 if(op==='link'||op==='setpass'){
  if(op==='setpass'||p.password){
   const emailVal=op==='setpass'?row.email:p.email;
   const {data,error}=await client().functions.invoke('invite-tutor28',{body:{mode:'link',tutor:row.id,email:emailVal,password:p.password}});
   if(error){let msg=error.message;try{msg=(await error.context.json()).message||msg}catch{}throw Error(msg)}
   await refresh();status(data.message);return;
  }
  p.tutor=row.id;delete p.id;delete p.password;
 }
 if(['live','video'].includes(op))p.tutor=(state.manager&&p.tutor)?p.tutor:(row.tutor||state.self);
 if(op==='event'){
  const mode=p.eventMode||'single';
  let sessions=[];
  if(mode==='weekly'){sessions=typeof f._buildWeekly==='function'?f._buildWeekly():[];if(!sessions.length)throw Error('กรุณาเลือกวันในสัปดาห์อย่างน้อย 1 คาบ')}
  else if(mode==='custom'){sessions=[...f.querySelectorAll('#t28EvRows>div')].map(r=>({day:(r.querySelector('.ev-d')?.value||'').trim(),start:(r.querySelector('.ev-s')?.value||'').trim(),end:(r.querySelector('.ev-e')?.value||'').trim()})).filter(x=>x.day||x.start||x.end);if(!sessions.length)throw Error('กรุณากรอกวันและเวลาอย่างน้อย 1 คาบ')}
  else{if(!p.day||!p.start||!p.end)throw Error('กรุณากรอกวันที่และเวลาเรียนให้ครบ');sessions=[{day:p.day,start:p.start,end:p.end}]}
  const seen=new Set(),uniq=[];
  for(const s of sessions){
   if(!s.day||!s.start||!s.end)throw Error('กรุณากรอกวันและเวลาให้ครบทุกแถว');
   if(s.start>=s.end)throw Error('เวลาสิ้นสุดต้องมากกว่าเวลาเริ่ม ('+s.day+')');
   const k=s.day+'|'+s.start+'|'+s.end;if(!seen.has(k)){seen.add(k);uniq.push(s)}
  }
  let created=0,skipped=[];
  for(let i=0;i<uniq.length;i++){
   const s=uniq[i];
   if(uniq.length>1)status('กำลังบันทึกคาบเรียน '+(i+1)+'/'+uniq.length+' ('+s.day+')…');
   try{await rpc({op:'event',id:p.id,title:p.title,day:s.day,start:s.start,end:s.end});created++}
   catch(err){skipped.push(s.day+' ('+(err?.message||'ไม่สำเร็จ')+')')}
  }
  if(!created)throw Error(skipped[0]||'ไม่สามารถนัดคาบเรียนได้');
  editing=null;term='';filter='';
  if(!studio&&typeof window.loadAll==='function')Promise.resolve(window.loadAll()).catch(()=>{});
  await refresh();
  status(skipped.length?'นัดคาบเรียนสำเร็จ '+created+' คาบ (ข้าม '+skipped.length+' คาบ: '+skipped.slice(0,2).join(', ')+')':'นัดคาบเรียนสำเร็จ '+created+' คาบเรียบร้อยแล้ว');
  return;
 }
 if(op==='chapter_sheet'){
  p.tutor=row.tutor||state.self;
  const sheetUrl=p.sheetUrl||'';delete p.sheetUrl;
  const pdfFile=fd.get('sheet');
  if(!p.remove){
   if(pdfFile?.size){
    const ext=pdfFile.name.split('.').pop().toLowerCase();
    if(ext!=='pdf')throw Error('รองรับเฉพาะไฟล์ชีท .pdf');
    const path=p.tutor+'/'+crypto.randomUUID()+'.pdf';
    status('กำลังอัปโหลด '+pdfFile.name);
    const {error}=await client().storage.from('bioare-course27').upload(path,pdfFile,{upsert:false});
    if(error)throw Error(error.message);
    p.sheet=path;
   }else if(sheetUrl)p.sheet=sheetUrl;
   else throw Error('กรุณาอัปโหลดไฟล์ PDF หรือวางลิงก์ชีท (https://)');
  }
  await rpc(p);editing=null;await refresh();lessons(row.id);
  status(p.remove?'ลบชีทประจำบทแล้ว':'บันทึกชีทประจำบทแล้ว');return;
 }
 if(op==='clip')p.tutor=row.tutor||p.tutor||state.self;
 if(op==='clip'){
  if(lesson?.id)p.clip=lesson.id;
  const videoUrl=p.videoUrl||'',sheetUrl=p.sheetUrl||'';delete p.videoUrl;delete p.sheetUrl;
  const videoFile=fd.get('path'),sheetFile=fd.get('sheet');
  if(videoUrl&&(!videoFile||!videoFile.size))p.path=videoUrl;
  if(!p.duration)p.duration='0';
  if(sheetUrl&&(!sheetFile||!sheetFile.size))p.sheet=sheetUrl;
  for(const key of ['path','sheet']){
   const file=fd.get(key);if(!file?.size)continue;
   const ext=file.name.split('.').pop().toLowerCase();
   if(!(key==='path'?['mp4','webm']:['pdf']).includes(ext))throw Error('รองรับวิดีโอ MP4, WebM และชีท PDF');
   const path=p.tutor+'/'+crypto.randomUUID()+'.'+ext;
   status('กำลังอัปโหลด '+file.name);
   const {error}=await client().storage.from('bioare-course27').upload(path,file,{upsert:false});
   if(error)throw Error(error.message);
   p[key]=path;
  }
 }
 const result=await rpc(p);editing=null;term='';filter='';
 if(!studio&&['profile','teacher','live','event'].includes(op)&&typeof window.loadAll==='function')Promise.resolve(window.loadAll()).catch(()=>{});
 await refresh();
 if(op==='clip'||(op==='video'&&!row.id))lessons(op==='clip'?row.id:result.id);
 status(op==='live'&&!state.manager?'ส่งคอร์สสดแล้ว · รอ Manager อนุมัติเปิดรับสมัคร':'บันทึกแล้ว');
}
async function refresh(){state=await rpc({op:'list'});home()}
async function open(k,create=false){
 tab=keys.includes(k)?k:'live';term='';filter='';
 if(!hub.open)hub.showModal();
 shell('<p>กำลังโหลดข้อมูล…</p>');
 try{await refresh();if(create&&state.manager)form(tab==="teachers"?"teacher":tab==="events"?"event":tab)}catch(e){shell(btn('ลองอีกครั้ง','refresh'));status(e.message)}
}
async function run(fn){
 if(busy)return;busy=true;hub.setAttribute('aria-busy','true');
 try{await fn()}catch(e){status(e.message)}finally{busy=false;hub.removeAttribute('aria-busy')}
}
hub.onsubmit=e=>{e.preventDefault();run(()=>save(e.target))};
hub.oncancel=e=>{if(studio||busy)e.preventDefault()};
hub.onclick=e=>{
 const b=e.target.closest('[data-do]');if(!b)return;
 const {do:act,id}=b.dataset;
 run(async()=>{
  if(act==='close')return hub.close();
  if(act==='logout'){await client().auth.signOut();location.reload();return}
  if(act==='refresh')return refresh();
  if(act==='copy'){await navigator.clipboard.writeText(new URL('../tutor-studio/',location.href).href);return status('คัดลอกลิงก์แล้ว')}
  if(act==='tab'){tab=id;term='';filter='';return home()}
  if(act==='cancel'&&['clip','chapter_sheet'].includes(editing?.op))return lessons(editing.row.id);
  if(act==='back'||act==='cancel')return home();
  const row=state[tab].find(x=>x.id===id);
  if(act==='tutor_card'&&row){
   return window.BioTutorCard30?.open?.(row);
  }
  if(act==='preview'&&row){
   const tObj=find(row.tutor);
   return window.BioCards30?.openDetail?.({
    kind:tab,
    title:row.title,subject:row.subject,teacher:tObj?.name||'BioAre',teacher_full:tObj?.full||'',teacher_image:tObj?.imageUrl||'',
    tutor_id:row.tutor,cover:row.cover,target:row.target,about:row.about,full_desc:row.fullDesc,syllabus:row.syllabus,
    study_format:row.studyFormat,price:row.price,days:row.days,clipsCount:(row.clips||[]).length,totalSeconds:(row.clips||[]).reduce((s,x)=>s+Number(x.duration||0),0)
   },{root:'../',preview:true});
  }
  if(act==='lessons')return lessons(id);
  if(act==='chapter_sheet'){const course=state.video.find(x=>x.id===id);return form('chapter_sheet',course,{chapter:b.dataset.chapter||''})}
  if(act==='clip_in_chapter'){const course=state.video.find(x=>x.id===id);return form('clip',course,{chapter:b.dataset.chapter||''})}
  if(act==='clip'){const [v,c]=id.split('/'),course=state.video.find(x=>x.id===v);return form('clip',course,course.clips.find(x=>x.id===c))}
  if(act==='permission'){
   if(!confirm((row.enabled?'พัก':'เปิด')+'สิทธิ์ Tutor Studio ของ '+row.name+'?'))return;
   await rpc({op:'permission',tutor:id,enabled:!row.enabled});return refresh();
  }
  if(act==='toggle_course'&&row){
   const nextOn=!row.active;
   if(!confirm((nextOn?'เปิดรับสมัคร':'ปิดรับสมัคร')+'คอร์ส "'+row.title+'"?'))return;
   await rpc({op:'toggle_course',kind:tab,id,active:nextOn});
   if(!studio&&typeof window.loadAll==='function')Promise.resolve(window.loadAll()).catch(()=>{});
   await refresh();return status(nextOn?'เปิดรับสมัครแล้ว':'ปิดรับสมัครแล้ว');
  }
  if(act==='delete_course'&&row){
   if(!confirm('ลบคอร์ส "'+row.title+'" ออกจากระบบถาวร?\n(หากมีนักเรียนลงทะเบียนแล้ว ระบบจะป้องกันและแนะนำให้ปิดรับแทน)'))return;
   await rpc({op:'delete_course',kind:tab,id});
   if(!studio&&typeof window.loadAll==='function')Promise.resolve(window.loadAll()).catch(()=>{});
   await refresh();return status('ลบคอร์สเรียบร้อยแล้ว');
  }
  if(act==='approve_live'||act==='reject_live'){
   const ok=act==='approve_live';
   if(!confirm(ok?'อนุมัติและเปิดรับสมัครคอร์ส "'+row.title+'" ทันที?':'ไม่อนุมัติคอร์ส "'+row.title+'"?'))return;
   await rpc({op:'approve_live',id,decision:ok?'approve':'reject'});await refresh();return status(ok?'อนุมัติเปิดรับสมัครคอร์สสดแล้ว':'ปฏิเสธคอร์สสดแล้ว');
  }
  form(['link','invite','setpass'].includes(act)?act:tab==='teachers'?(row?'profile':'teacher'):tab==='events'?'event':tab,row);
 });
};
if(studio){
 const msg=studio.querySelector('p');
 studio.onsubmit=async e=>{
  e.preventDefault();msg.textContent='กำลังตรวจสอบสิทธิ์…';
  try{
   const {error}=await client().auth.signInWithPassword(Object.fromEntries(new FormData(studio)));
   if(error)throw error;
   msg.textContent='';await open('video');
  }catch(err){msg.textContent=err.message}
 };
 client()?.auth.getSession().then(async({data})=>{
  if(!data.session)return;
  if(new URLSearchParams(location.search).get('setup')!=='1')return open('video');
  const {data:permission,error:check}=await client().rpc('bioare_manage28',{p:{op:'list'}});
  if(check||!permission?.self||permission.manager)return open('video');
  studio.innerHTML='<em>BIOARE · TUTOR STUDIO</em><h2>ตั้งรหัสผ่านครู</h2><label>รหัสผ่านใหม่ (อย่างน้อย 12 ตัว)<input type="password" autocomplete="new-password" name="password" minlength="12" required></label><button class="primary">บันทึกและเข้าสู่ระบบ</button><p role="status"></p>';
  studio.onsubmit=async e=>{
   e.preventDefault();const {error}=await client().auth.updateUser({password:studio.elements.password.value});
   if(error){studio.querySelector('p').textContent=error.message;return}
   history.replaceState({},'',location.pathname);location.reload();
  };
 });
}else if(app){
 document.addEventListener('click',e=>{const b=e.target.closest('[data-teach28]');if(b&&!app.classList.contains('hidden'))open(b.dataset.teach28,b.hasAttribute("data-new30"))});
 const params30=new URLSearchParams(location.search);let auto=['teaching','classtime'].includes(params30.get('section'));
 function sync(){
  if(app.classList.contains('hidden')){hub.close();state=null}
  else if(auto){auto=false;if(params30.get('section')==='classtime'){setTimeout(()=>{if(!app.classList.contains('hidden'))document.querySelector('button.nav[data-section=classtime]')?.click()},350);return}open(params30.get('tab')||'live',params30.get('new')==='1')}
 }
 new MutationObserver(sync).observe(app,{attributes:true,attributeFilter:['class']});sync();
}
})();