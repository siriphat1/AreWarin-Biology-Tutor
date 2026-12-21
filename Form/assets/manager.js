(() => {
'use strict';
const cfg=window.BIOARE_CONFIG,$=id=>document.getElementById(id),$$=q=>[...document.querySelectorAll(q)];
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const canonKey=n=>String(n||'').normalize('NFC').toLocaleLowerCase('th').replace(/[\s\u200b.]+/gu,'').trim();
const date=x=>x?new Date(x).toLocaleString('th-TH',{dateStyle:'medium',timeStyle:'short'}):'—';
const nfmt=n=>new Intl.NumberFormat('th-TH').format(n);
const labels={clarity:'ความชัดเจน',content:'คุณภาพเนื้อหา',delivery:'รูปแบบการสอน',interaction:'การมีส่วนร่วม',usefulness:'ประโยชน์',overall:'ความพึงพอใจ'};
const paceLabels={too_slow:'ช้าไป',just_right:'พอดี',too_fast:'เร็วไป'};
const diffLabels={too_easy:'ง่ายไป',just_right:'พอดี',too_hard:'ยากไป'};
const pages={dashboard:['ภาพรวม','สรุปผลประเมินการบรรยาย'],sessions:['รอบบรรยาย','จัดการรอบและ QR Code'],schools:['จัดการชื่อโรงเรียน','Directory และรวมชื่อโรงเรียน'],responses:['ผลประเมิน','เรียกดูและส่งออกคำตอบ'],trash:['ถังขยะผลประเมิน','กู้คืนหรือลบถาวร พร้อมประวัติผู้ดำเนินการ'],insights:['Teaching Insights','วิเคราะห์แนวโน้มและ AI'],questions:['Form Builder','ปรับคำถามแบบประเมิน'],wall:['Feedback Wall','คัดเลือกข้อความหลังตรวจสอบ'],privacy:['PDPA & Data Rights','นโยบายและคำขอใช้สิทธิ'],reports:['Reports','รายงานสำหรับงานบรรยาย'],settings:['Settings','สถานะระบบ BioAre']};
const st={client:null,user:null,rows:[],trashed:[],audit:[],missingTables:new Set(),sessions:[],schools:[],aliases:[],questions:[],settings:[],wall:[],requests:[],view:'dashboard',subscribed:null,selectedSchools:new Set(),busy:false,truncated:false};
const avg=(a,fn)=>a.length?a.reduce((s,x)=>s+fn(x),0)/a.length:0;
const mean=r=>avg(Object.keys(labels),k=>Number(r[k]||0));
const rscore=rows=>avg(rows,mean);
const schoolName=name=>st.aliases.find(x=>x.alias_key===canonKey(name))?.canonical_name||name||'ไม่ระบุ';
const sessionName=id=>st.sessions.find(x=>x.id===id)?.title||'ไม่ได้ระบุรอบ';
const settings=k=>st.settings.find(x=>x.key===k)?.value;
const alert=(msg,isError=true)=>{const b=$('global-alert');b.hidden=false;b.className='notice'+(isError?' error':'');b.textContent=msg;};
const clearAlert=()=>{$('global-alert').hidden=true;};
function toast(msg){alert(msg,false);setTimeout(()=>{if($('global-alert').textContent===msg)clearAlert();},5000);}
function setView(view){if(!pages[view])return;st.view=view;Object.keys(pages).forEach(x=>{$('view-'+x).hidden=x!==view;});$$('.nav').forEach(b=>b.classList.toggle('active',b.dataset.view===view));$('view-title').textContent=pages[view][0];$('view-subtitle').textContent=pages[view][1];window.scrollTo({top:0,behavior:'smooth'});if(view==='insights')renderInsights();}
function makeOptions(el,arr,allText,allValue=''){const value=el.value;el.replaceChildren();let first=new Option(allText,allValue);el.append(first);arr.forEach(([val,label])=>el.append(new Option(label,val)));el.value=[...el.options].some(o=>o.value===value)?value:allValue;}
const sdate=v=>v?new Date(v).toISOString().slice(0,10):'';
async function getAllRows(table,{columns='*',sort='created_at',maxPages=40}={}){
 let rows=[];for(let i=0;i<maxPages;i++){const {data,error}=await st.client.from(table).select(columns).order(sort,{ascending:false}).range(i*500,(i+1)*500-1);if(error)throw new Error(`${table}: ${error.message}`);rows.push(...(data||[]));if((data||[]).length<500)return rows;}st.truncated=true;return rows;
}
async function getOptionalRows(table,options={}){
 try{return await getAllRows(table,options);}
 catch(e){if(/PGRST205|42P01|could not find the table|relation .* does not exist|schema cache/i.test(String(e.message||''))){st.missingTables.add(table);return [];}throw e;}
}
async function authStart(){
 if(self===top||location.protocol==='file:'){
   st.client=window.supabase.createClient(cfg.url,cfg.publishableKey,{auth:{autoRefreshToken:true,persistSession:true,detectSessionInUrl:false}});
   const {data:{session}}=await st.client.auth.getSession();
   if(session)await authorize(session.user);
   st.client.auth.onAuthStateChange((event)=>{if(event==='SIGNED_OUT'){st.user=null;$('admin-page').hidden=true;$('login-page').hidden=false}});
   return;
 }
 // Share the trusted, same-origin Manager client. No additional password or storage key.
 const api=parent.AreWarinAPI;
 if(!api?.sb||new URL(parent.AREWARIN_CONFIG.SUPABASE_URL).origin!==new URL(cfg.url).origin)throw Error('กรุณาเปิดผ่าน BioAre Manager บนเว็บไซต์หลัก');
 st.client=api.sb;
 const {data:{session}}=await st.client.auth.getSession();
 if(!session)throw Error('กรุณาเข้าสู่ระบบผ่าน BioAre Manager');
 await authorize(session.user);
 $('embedMsg').hidden=true;
}
async function authorize(user){const {data,error}=await st.client.from('speaker_feedback_admins').select('user_id').eq('user_id',user.id).maybeSingle();if(error||!data)throw new Error('บัญชีนี้ยังไม่มีสิทธิ์ดูแบบประเมิน กรุณาตรวจสิทธิ์ speaker_feedback_admins');
 st.user=user;$('account-email').textContent=user.email;$('current-user').textContent=user.email;$('project-url').textContent=cfg.url;$('login-page').hidden=true;$('admin-page').hidden=false;await loadAll();startLive();}
async function loadAll(){if(!st.user)return;$('sync-status').textContent='● กำลังซิงก์…';st.truncated=false;st.missingTables=new Set();
 try{
  const [rows,sessions,schools,aliases,questions,settingsData,wall,requests,audit]=await Promise.all([
   getAllRows('speaker_feedback'),getOptionalRows('bioare_sessions',{sort:'starts_at'}),getOptionalRows('bioare_schools'),getOptionalRows('bioare_school_aliases',{sort:'updated_at'}),getOptionalRows('bioare_form_questions'),getOptionalRows('bioare_settings',{sort:'key'}),getOptionalRows('bioare_wall_items'),getOptionalRows('bioare_privacy_requests'),getOptionalRows('bioare_feedback_delete_audit',{maxPages:5})]);
  Object.assign(st,{rows:rows.filter(r=>!r.deleted_at),trashed:rows.filter(r=>!!r.deleted_at),audit,sessions,schools,aliases,questions,settings:settingsData,wall,requests});populateFilters();renderAll();$('sync-status').textContent='● ล่าสุด '+new Date().toLocaleTimeString('th-TH',{hour:'2-digit',minute:'2-digit'});if(st.missingTables.size)alert('บางโมดูลยังไม่พร้อม (ยังไม่มีตาราง: '+[...st.missingTables].join(', ')+') แต่ส่วนผลประเมินและถังขยะยังสามารถใช้งานได้หากติดตั้ง core และ 05_feedback_trash.sql แล้ว');else clearAlert();if(st.truncated)alert('มีมากกว่า 20,000 รายการในบางตาราง รายงานอาจไม่ครอบคลุมทั้งหมด โปรดใช้การส่งออกผ่านเซิร์ฟเวอร์สำหรับข้อมูลขนาดใหญ่');
 }catch(e){console.error('BioAre load',e);$('sync-status').textContent='● โหลดไม่สำเร็จ';alert('ไม่สามารถโหลดข้อมูลได้: '+e.message+' กรุณาตรวจสอบว่าได้รัน database/install.sql แล้ว');}
}
function startLive(){if(st.subscribed){st.client.removeChannel(st.subscribed);st.subscribed=null;}
 // Polling works independently of Supabase replication; optional realtime speeds up updates.
 try{st.subscribed=st.client.channel('bioare_manager_new_feedback').on('postgres_changes',{event:'INSERT',schema:'public',table:'speaker_feedback'},()=>loadAll()).subscribe();}catch(e){console.warn('Realtime optional',e);}
}
setInterval(()=>{if(st.user&&!document.hidden&&!st.busy)loadAll();},45000);
$('login-form').onsubmit=async e=>{e.preventDefault();const box=$('login-error');box.hidden=true;try{const {data,error}=await st.client.auth.signInWithPassword({email:$('login-email').value.trim(),password:$('login-password').value});if(error)throw error;await authorize(data.user);}catch(e){box.hidden=false;box.textContent=e.message||'เข้าสู่ระบบไม่สำเร็จ';}};
$('logout-btn').onclick=async()=>{if(st.subscribed)st.client.removeChannel(st.subscribed);await st.client.auth.signOut();};
$('refresh-btn').onclick=loadAll;$('refresh-all').onclick=loadAll;
$('side-menu').onclick=e=>{const b=e.target.closest('[data-view]');if(b)setView(b.dataset.view);};
document.body.addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(b)setView(b.dataset.go);});
function populateFilters(){
 const ses=st.sessions.map(x=>[x.id,x.title+' · '+new Date(x.starts_at).toLocaleDateString('th-TH')]);
 const schools=[...new Set(st.rows.map(r=>schoolName(r.school)).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'th')).map(s=>[s,s]);
 const grades=[...new Set(st.rows.map(r=>r.grade).filter(Boolean))].sort().map(s=>[s,s]);
 makeOptions($('filter-session'),ses,'ทุกรอบบรรยาย');makeOptions($('response-session'),ses,'ทุกรอบ');makeOptions($('report-session'),ses,'ภาพรวมทุกงาน');makeOptions($('q-session'),ses,'ทุกรอบ');
 makeOptions($('filter-school'),schools,'ทุกโรงเรียน');makeOptions($('response-school'),schools,'ทุกโรงเรียน');makeOptions($('filter-grade'),grades,'ทุกระดับชั้น');
 const list=$('canonical-list');list.replaceChildren();[...new Set([...st.schools.map(s=>s.canonical_name),...schools.map(x=>x[0])])].forEach(n=>list.append(new Option('',n)));
}
function dashboardRows(){return st.rows.filter(r=>(!$('filter-session').value||r.session_id===$('filter-session').value)&&(!$('filter-school').value||schoolName(r.school)===$('filter-school').value)&&(!$('filter-grade').value||r.grade===$('filter-grade').value));}
function responseRows(){const query=$('response-search').value.toLocaleLowerCase('th'),session=$('response-session').value,school=$('response-school').value,from=$('response-from').value,to=$('response-to').value;
 return st.rows.filter(r=>(!session||r.session_id===session)&&(!school||schoolName(r.school)===school)&&(!from||sdate(r.created_at)>=from)&&(!to||sdate(r.created_at)<=to)&&(!query||[r.school,schoolName(r.school),r.grade,r.topic,r.message_to_are,r.nickname,r.full_name].some(x=>String(x||'').toLocaleLowerCase('th').includes(query))));}
function bar(label,count,denom,text){const pct=denom?Math.max(0,Math.min(100,count/denom*100)):0;return `<div class="barrow"><span title="${esc(label)}">${esc(label)}</span><div class="bar"><i style="width:${pct.toFixed(2)}%"></i></div><b>${esc(text??String(count))}</b></div>`;}
function renderDashboard(){const rows=dashboardRows();$('kpi-count').textContent=nfmt(rows.length);$('kpi-score').textContent=rows.length?rscore(rows).toFixed(2):'—';$('kpi-schools').textContent=nfmt(new Set(rows.map(r=>schoolName(r.school))).size);$('kpi-sessions').textContent=nfmt(new Set(rows.filter(r=>r.session_id).map(r=>r.session_id)).size);
 $('score-bars').innerHTML=rows.length?Object.entries(labels).map(([key,label])=>bar(label,avg(rows,r=>Number(r[key])),5,avg(rows,r=>Number(r[key])).toFixed(2))).join(''):'<div class="empty">ยังไม่มีคะแนนประเมิน</div>';
 const dist=(key,titles)=>rows.length?Object.entries(titles).map(([k,label])=>bar(label,rows.filter(r=>r[key]===k).length,rows.length,String(rows.filter(r=>r[key]===k).length))).join(''):'<div class="empty">ยังไม่มีข้อมูล</div>';
 $('pace-bars').innerHTML='<div class="mini-label">ความเร็วในการสอน</div>'+dist('pace',paceLabels);$('difficulty-bars').innerHTML='<div class="mini-label">ความยากของเนื้อหา</div>'+dist('difficulty',diffLabels);
 const schools=Object.groupBy(rows,r=>schoolName(r.school));const grouped=Object.entries(schools).sort((a,b)=>b[1].length-a[1].length).slice(0,8);
 $('school-bars').innerHTML=grouped.length?grouped.map(([name,items])=>bar(name,rscore(items),5,rscore(items).toFixed(2))).join(''):'<div class="empty">ยังไม่มีข้อมูล</div>';
 const sessions=st.sessions.filter(s=>rows.some(r=>r.session_id===s.id)).sort((a,b)=>new Date(a.starts_at)-new Date(b.starts_at)).slice(-10);$('session-trend').innerHTML=sessions.length?sessions.map(s=>{const subset=rows.filter(r=>r.session_id===s.id);return bar(s.title,rscore(subset),5,rscore(subset).toFixed(2));}).join(''):'<div class="empty">เริ่มสร้างรอบบรรยายเพื่อเปรียบเทียบคะแนน</div>';
 const msgs=rows.filter(r=>r.message_to_are).slice(0,4);$('dashboard-comments').innerHTML=msgs.length?msgs.map(r=>`<div class="feedback-card"><div class="comment">${esc(r.message_to_are)}</div><footer>${esc(schoolName(r.school))} · ${date(r.created_at)}</footer></div>`).join(''):'<div class="empty">ยังไม่มีข้อความถึงพี่อาร์</div>';
}
function renderAll(){renderDashboard();renderSessions();renderSchools();renderResponses();renderTrash();renderInsights();renderQuestions();renderWall();renderPrivacy();}
['filter-session','filter-school','filter-grade'].forEach(id=>$(id).addEventListener('change',()=>{renderDashboard();renderInsights();}));
['response-session','response-school','response-search','response-from','response-to'].forEach(id=>$(id).addEventListener('input',renderResponses));
function renderResponses(){const rows=responseRows();$('response-count').textContent=`แสดง ${nfmt(rows.length)} จาก ${nfmt(st.rows.length)} รายการ · คะแนนเต็ม 5`;$('response-table').innerHTML=rows.length?rows.slice(0,700).map(r=>`<tr><td>${date(r.created_at)}</td><td><strong>${esc(schoolName(r.school))}</strong>${schoolName(r.school)!==r.school?`<div class="help">เดิม: ${esc(r.school)}</div>`:''}</td><td>${esc(r.grade)}</td><td>${esc(sessionName(r.session_id))}</td><td><strong>${mean(r).toFixed(2)}</strong></td><td>${esc(paceLabels[r.pace]||'—')} / ${esc(diffLabels[r.difficulty]||'—')}</td><td style="min-width:180px;max-width:280px;overflow-wrap:anywhere">${esc(r.message_to_are||'—')}</td><td><button type="button" class="btn small danger" data-trash-id="${esc(r.id)}" aria-label="ย้ายผลประเมินไปถังขยะ">ย้ายไปถังขยะ</button></td></tr>`).join(''):'<tr><td colspan="8" class="empty">ไม่มีผลประเมินตรงกับเงื่อนไข</td></tr>';
 if(rows.length>700)$('response-count').textContent+=' (ตารางแสดง 700 รายการแรก ส่งออก CSV เพื่อดูทั้งหมด)';}
/* Feedback Trash: authenticated, server-authorized reversible deletion. */
function renderTrash(){
 $('trash-count').textContent=nfmt(st.trashed.length);
 $('trash-summary').textContent=`ในถังขยะ ${nfmt(st.trashed.length)} รายการ`;
 $('trash-table').innerHTML=st.trashed.length?st.trashed.slice(0,500).map(r=>`<tr>
 <td>${date(r.deleted_at)}</td><td>${date(r.created_at)}</td>
 <td><strong>${esc(schoolName(r.school))}</strong><div class="help">${esc(r.grade||'—')}</div></td>
 <td>${esc(sessionName(r.session_id))}</td>
 <td>${esc(r.deleted_reason||'ไม่ได้ระบุ')}</td>
 <td><div class="toolbar"><button type="button" class="btn small" data-restore-id="${esc(r.id)}">↶ กู้คืน</button><button type="button" class="btn small danger" data-purge-id="${esc(r.id)}">ลบถาวร</button></div></td></tr>`).join(''):'<tr><td colspan="6" class="empty">ไม่มีผลประเมินในถังขยะ</td></tr>';
 const actions={trash:'ย้ายเข้าถังขยะ',restore:'กู้คืน',purge:'ลบถาวร'};
 $('trash-audit').innerHTML=st.audit.length?st.audit.slice(0,30).map(a=>`<div class="item-card" style="padding:11px 13px;margin-top:7px"><span><strong>${esc(actions[a.action]||a.action)}</strong><span class="help"> · ${date(a.created_at)}</span><div class="help mono">รหัส ${esc(a.feedback_id)}</div>${a.reason?`<div class="help">เหตุผล: ${esc(a.reason)}</div>`:''}</span><span class="pill" title="รหัสผู้ดูแล">${esc((a.performed_by||'').slice(0,8))}…</span></div>`).join(''):'<div class="empty">ยังไม่มีประวัติการลบหรือกู้คืน</div>';
}
async function trashAction(functionName,id,reason){
 if(st.busy)return;st.busy=true;
 try{
  const args={p_feedback_id:id};if(reason!==undefined)args.p_reason=reason;
  const {error}=await st.client.rpc(functionName,args);
  if(error)throw error;
  await loadAll();
  toast(functionName==='bioare_trash_feedback'?'ย้ายผลประเมินไปถังขยะแล้ว':functionName==='bioare_restore_feedback'?'กู้คืนผลประเมินแล้ว':'ลบถาวรสำเร็จ');
 }catch(e){alert('ไม่สามารถดำเนินการได้: '+e.message+' (ตรวจสอบว่าได้รัน database/05_feedback_trash.sql แล้ว)');}
 finally{st.busy=false;}
}
$('response-table').onclick=async e=>{
 const b=e.target.closest('[data-trash-id]');if(!b)return;
 const r=st.rows.find(x=>x.id===b.dataset.trashId);if(!r)return;
 const reason=prompt('ระบุเหตุผลที่ย้ายคำตอบนี้เข้าถังขยะ (ไม่บังคับ)', 'คำตอบซ้ำ');
 if(reason===null)return;
 if(!confirm(`ย้ายผลประเมินจาก ${r.school} ไปถังขยะ? ข้อมูลจะไม่ถูกนำไปคำนวณ แต่กู้คืนได้`))return;
 await trashAction('bioare_trash_feedback',r.id,reason.trim().slice(0,400));
};
$('trash-table').onclick=async e=>{
 const restore=e.target.closest('[data-restore-id]'),purge=e.target.closest('[data-purge-id]');
 if(restore){const r=st.trashed.find(x=>x.id===restore.dataset.restoreId);if(r&&confirm('กู้คืนคำตอบนี้กลับสู่รายงานและ Dashboard?'))await trashAction('bioare_restore_feedback',r.id);}
 if(purge){const r=st.trashed.find(x=>x.id===purge.dataset.purgeId);if(!r)return;
  const word=prompt(`ลบคำตอบจาก ${r.school} ถาวรและไม่สามารถกู้คืนได้\nพิมพ์ DELETE เพื่อยืนยัน`);
  if(word!=='DELETE')return;
  if(!confirm('ยืนยันลบถาวรอีกครั้ง? การดำเนินการนี้ย้อนกลับไม่ได้'))return;
  await trashAction('bioare_purge_feedback',r.id);
 }
};
$('trash-refresh').onclick=loadAll;
function exportCSV(rows){const cols=[['created_at','วันที่ส่ง'],['submission_ref','รหัสอ้างอิง'],['school','ชื่อโรงเรียนเดิม'],['canonical_school','โรงเรียนมาตรฐาน'],['grade','ระดับชั้น'],['nickname','ชื่อเล่น'],['full_name','ชื่อ–นามสกุล'],['topic','หัวข้อ'],['session','รอบบรรยาย'],...Object.entries(labels),['pace','ความเร็ว'],['difficulty','ความยาก'],['message_to_are','ข้อความ'],['custom_answers','คำถามเพิ่มเติม']];
 const cell=x=>'"'+String(x??'').replace(/^[=+@\-\t\r]/,'\'$&').replace(/"/g,'""')+'"';const lines=[cols.map(c=>cell(c[1])).join(',')];for(const r of rows){lines.push(cols.map(([k])=>cell(k==='canonical_school'?schoolName(r.school):k==='session'?sessionName(r.session_id):k==='custom_answers'?JSON.stringify(r.custom_answers||{}):k==='pace'?paceLabels[r.pace]:k==='difficulty'?diffLabels[r.difficulty]:r[k])).join(','));}
 const url=URL.createObjectURL(new Blob(['\ufeff'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='bioare-feedback-'+new Date().toISOString().slice(0,10)+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast(`ส่งออก ${nfmt(rows.length)} รายการ`);}
$('export-csv').onclick=()=>exportCSV(responseRows());$('download-report-csv').onclick=()=>exportCSV(st.rows.filter(r=>!$('report-session').value||r.session_id===$('report-session').value));
/* 1 + 2. Lecture sessions and QR */
function renderSessions(){const counts=Object.groupBy(st.rows.filter(r=>r.session_id),r=>r.session_id);$('sessions-list').innerHTML=st.sessions.length?st.sessions.map(s=>{
 const status=s.status==='open'?'<span class="chip">● เปิดรับ</span>':s.status==='closed'?'<span class="chip gray">ปิดแล้ว</span>':'<span class="chip gray">ฉบับร่าง</span>';
 return `<div class="item-card"><div><div class="row"><strong>${esc(s.title)}</strong>${status}</div><p>${esc(s.school_name)} · ${esc(s.grade||'หลายระดับชั้น')} · ${date(s.starts_at)} · ${nfmt((counts[s.id]||[]).length)} คำตอบ</p></div><div class="toolbar"><button class="btn small" data-session-qr="${s.id}">▦ QR Code</button><button class="btn small" data-session-edit="${s.id}">แก้ไข</button><button class="btn small" data-session-switch="${s.id}">${s.status==='open'?'ปิดรับ': 'เปิดรับ'}</button></div></div>`;
 }).join(''):'<div class="card empty">ยังไม่ได้สร้างรอบบรรยาย กด “เพิ่มรอบบรรยาย” เพื่อเริ่มต้น</div>';
}
const localDateTime=d=>{const dt=new Date(d);return new Date(dt.getTime()-dt.getTimezoneOffset()*60000).toISOString().slice(0,16);};
function sessionForm(s){$('session-id').value=s?.id||'';$('modal-title').textContent=s?'แก้ไขรอบบรรยาย':'สร้างรอบบรรยาย';$('sess-title').value=s?.title||'';$('sess-school').value=s?.school_name||'';$('sess-grade').value=s?.grade||'';$('sess-date').value=localDateTime(s?.starts_at||new Date());$('sess-topic').value=s?.topic||'';$('sess-status').value=s?.status||'draft';$('form-modal').hidden=false;}
$('session-add').onclick=()=>sessionForm(null);$('modal-close').onclick=()=>{$('form-modal').hidden=true;};
$('sessions-list').onclick=async e=>{const edit=e.target.closest('[data-session-edit]'),switcher=e.target.closest('[data-session-switch]'),qr=e.target.closest('[data-session-qr]');if(edit){sessionForm(st.sessions.find(s=>s.id===edit.dataset.sessionEdit));return;}
 if(qr){showQR(st.sessions.find(s=>s.id===qr.dataset.sessionQr));return;}
 if(switcher){const s=st.sessions.find(s=>s.id===switcher.dataset.sessionSwitch);if(!s)return;try{const status=s.status==='open'?'closed':'open';const {error}=await st.client.from('bioare_sessions').update({status,updated_at:new Date().toISOString()}).eq('id',s.id);if(error)throw error;await loadAll();toast(status==='open'?'เปิดรับแบบประเมินแล้ว':'ปิดรับแบบประเมินแล้ว');}catch(ex){alert(ex.message);}}
};
$('session-form').onsubmit=async e=>{e.preventDefault();if(st.busy)return;const name=$('sess-school').value.trim(),title=$('sess-title').value.trim();if(!name||!title)return;st.busy=true;
 try{
  let known=st.schools.find(s=>s.canonical_name===name);if(!known){const {data,error}=await st.client.from('bioare_schools').insert({canonical_name:name}).select('id').single();if(error)throw error;known=data;}
  const item={title,school_id:known.id,school_name:name,grade:$('sess-grade').value||null,topic:$('sess-topic').value.trim()||null,starts_at:new Date($('sess-date').value).toISOString(),status:$('sess-status').value,updated_at:new Date().toISOString()};
  const id=$('session-id').value;const query=id?st.client.from('bioare_sessions').update(item).eq('id',id):st.client.from('bioare_sessions').insert(item);const {error}=await query;if(error)throw error;$('form-modal').hidden=true;await loadAll();toast('บันทึกรอบบรรยายสำเร็จ');
 }catch(ex){alert('บันทึกไม่ได้: '+ex.message);}finally{st.busy=false;}
};
function showQR(s){if(!s)return;const link=new URL('./?session='+encodeURIComponent(s.id),location.href).href;$('qr-modal').hidden=false;$('qr-session-name').textContent=s.title+' · '+s.school_name;$('qr-link').value=link;$('qrcode').replaceChildren();if(window.QRCode){new QRCode($('qrcode'),{text:link,width:230,height:230,colorDark:'#392f61',colorLight:'#fff',correctLevel:QRCode.CorrectLevel.M});}else{$('qrcode').textContent='ไม่สามารถโหลดไลบรารี QR Code ได้ กรุณาคัดลอกลิงก์ด้านล่าง';}}
$('qr-close').onclick=()=>{$('qr-modal').hidden=true;};$('qr-copy').onclick=async()=>{try{await navigator.clipboard.writeText($('qr-link').value);toast('คัดลอกลิงก์แล้ว');}catch{prompt('คัดลอกลิงก์นี้',$('qr-link').value);}};
$('qr-download').onclick=()=>{const canvas=$('qrcode').querySelector('canvas'),img=$('qrcode').querySelector('img');const src=canvas?.toDataURL('image/png')||img?.src;if(!src){alert('ไม่พบรูป QR กรุณาคัดลอกลิงก์แทน');return;}const a=document.createElement('a');a.download='bioare-session-qr.png';a.href=src;a.click();};
/* 3. School directory and reversible school merge */
function rawSchoolEntries(){const map=new Map();st.rows.forEach(r=>{const k=canonKey(r.school);if(!k)return;if(!map.has(k))map.set(k,{key:k,name:r.school,count:0});map.get(k).count++;});return [...map.values()].sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name,'th'));}
function levenshtein(a,b){const prev=Array.from({length:b.length+1},(_,i)=>i);for(let i=0;i<a.length;i++){let last=i;prev[0]=i+1;for(let j=0;j<b.length;j++){const old=prev[j+1];prev[j+1]=Math.min(prev[j+1]+1,prev[j]+1,last+(a[i]===b[j]?0:1));last=old;}}return prev[b.length];}
function renderSchools(){const entries=rawSchoolEntries();$('school-directory').innerHTML=st.schools.length?st.schools.slice(0,250).map(s=>`<div class="item-card" style="padding:10px 12px;margin-top:7px"><strong style="font-size:12px">${esc(s.canonical_name)}</strong><button class="btn small" data-school-toggle="${s.id}" data-school-active="${s.active}">${s.active?'ซ่อน':'แสดง'}</button></div>`).join(''):'<p class="hint">ยังไม่มีชื่อโรงเรียนในฐานข้อมูล</p>';
 const q=$('school-search').value.toLocaleLowerCase('th');$('school-alias-list').innerHTML=entries.filter(x=>!q||x.name.toLocaleLowerCase('th').includes(q)).map(x=>`<label class="item-card" style="padding:9px 12px;margin-top:5px;cursor:pointer"><span class="row"><input type="checkbox" data-school-key="${esc(x.key)}" ${st.selectedSchools.has(x.key)?'checked':''}><span><strong style="font-size:12px">${esc(x.name)}</strong><small class="help">${esc(schoolName(x.name))!==esc(x.name)?'รวมเป็น: '+esc(schoolName(x.name)):'ยังไม่ได้รวม'}</small></span></span><span class="pill">${x.count} คำตอบ</span></label>`).join('')||'<p class="hint">ไม่พบชื่อโรงเรียน</p>';
 const groups=Object.groupBy(entries,e=>schoolName(e.name));$('school-groups').innerHTML=Object.entries(groups).sort((a,b)=>b[1].reduce((n,x)=>n+x.count,0)-a[1].reduce((n,x)=>n+x.count,0)).slice(0,100).map(([name,items])=>`<div class="item-card" style="margin-top:9px"><div><strong>${esc(name)}</strong><p>${items.map(e=>esc(e.name)).join(' · ')}</p></div><span class="pill">${items.reduce((n,x)=>n+x.count,0)} คน</span></div>`).join('')||'<p class="hint">ยังไม่มีข้อมูลโรงเรียน</p>';
 const suggestions=[];for(let i=0;i<Math.min(entries.length,150);i++)for(let j=i+1;j<Math.min(entries.length,150);j++){const a=entries[i],b=entries[j];if(schoolName(a.name)===schoolName(b.name))continue;const sa=canonKey(a.name).replace(/^(โรงเรียน|รร|วิทยาลัย)/u,''),sb=canonKey(b.name).replace(/^(โรงเรียน|รร|วิทยาลัย)/u,'');if(sa.length>=5&&sb.length>=5&&Math.abs(sa.length-sb.length)<=3&&levenshtein(sa,sb)<=3)suggestions.push([a,b]);}
 $('school-similar').innerHTML=suggestions.slice(0,6).map(([a,b])=>`<div class="item-card" style="padding:10px;margin-top:7px"><span class="help">${esc(a.name)} ≈ ${esc(b.name)}</span><button class="btn small" data-pair1="${esc(a.key)}" data-pair2="${esc(b.key)}">เลือกคู่นี้</button></div>`).join('')||'<p class="help">ยังไม่พบชื่อใกล้เคียงที่ต้องตรวจสอบ</p>';
}
$('school-add-form').onsubmit=async e=>{e.preventDefault();const name=$('school-new-name').value.trim();if(!name)return;const {error}=await st.client.from('bioare_schools').insert({canonical_name:name});if(error){alert(error.message);return;}$('school-new-name').value='';await loadAll();toast('เพิ่มชื่อโรงเรียนมาตรฐานแล้ว');};
$('school-directory').onclick=async e=>{const b=e.target.closest('[data-school-toggle]');if(!b)return;const {error}=await st.client.from('bioare_schools').update({active:b.dataset.schoolActive!=='true'}).eq('id',b.dataset.schoolToggle);if(error)alert(error.message);else await loadAll();};
$('school-search').oninput=renderSchools;
$('school-alias-list').onchange=e=>{const c=e.target.closest('[data-school-key]');if(!c)return;if(c.checked)st.selectedSchools.add(c.dataset.schoolKey);else st.selectedSchools.delete(c.dataset.schoolKey);};
$('school-similar').onclick=e=>{const b=e.target.closest('[data-pair1]');if(!b)return;st.selectedSchools=new Set([b.dataset.pair1,b.dataset.pair2]);const r=rawSchoolEntries().find(x=>x.key===b.dataset.pair1);$('canonical-target').value=r?.name||'';renderSchools();};
async function mergeSchools(undo){const rows=rawSchoolEntries().filter(e=>st.selectedSchools.has(e.key));const canonical=$('canonical-target').value.trim();if(!rows.length)return alert('กรุณาเลือกชื่อโรงเรียนที่จะจัดการ');if(!undo&&(!canonical||canonical.length>120))return alert('กรุณาระบุชื่อโรงเรียนมาตรฐาน');
 if(undo&&!rows.some(e=>st.aliases.some(a=>a.alias_key===e.key)))return alert('ไม่มีรายการรวมชื่อในกลุ่มที่เลือก');if(!confirm(undo?`ยกเลิกการรวม ${rows.length} ชื่อ?`:`ยืนยันรวม ${rows.length} ชื่อเป็น “${canonical}”?`))return;
 try{for(const e of rows){const {error}=undo?await st.client.from('bioare_school_aliases').delete().eq('alias_key',e.key):await st.client.from('bioare_school_aliases').upsert({alias_key:e.key,alias_name:e.name,canonical_name:canonical,updated_by:st.user.id,updated_at:new Date().toISOString()},{onConflict:'alias_key'});if(error)throw error;}st.selectedSchools.clear();$('canonical-target').value='';await loadAll();toast(undo?'ยกเลิกการรวมชื่อแล้ว':'รวมชื่อโรงเรียนและอัปเดต Dashboard แล้ว');}catch(ex){alert(ex.message);}
}
$('school-merge').onclick=()=>mergeSchools(false);$('school-unmerge').onclick=()=>mergeSchools(true);
/* 5 + 6. Analytics and AI: send only aggregate counts to AI, never raw student messages */
function themeCounts(rows){const themes={'เร็วไป':['เร็ว','ไวไป','ตามไม่ทัน','สปีด'],'เนื้อหายาก':['ยาก','งง','ไม่เข้าใจ','ซับซ้อน'],'สนุก/มีส่วนร่วม':['สนุก','ชอบ','ตลก','เกม','กิจกรรม'],'อยากได้ตัวอย่าง':['ตัวอย่าง','โจทย์','แบบฝึก','ข้อสอบ'],'ชื่นชมการสอน':['ดีมาก','สอนดี','ขอบคุณ','เข้าใจง่าย'],'ช้าไป':['ช้า','เนิบ']};const counts={};for(const [theme,words] of Object.entries(themes))counts[theme]=rows.filter(r=>words.some(w=>String(r.message_to_are||'').includes(w))).length;return counts;}
function aggregate(rows){return {number_of_responses:rows.length,average_score:rows.length?Number(rscore(rows).toFixed(3)):null,criteria:Object.fromEntries(Object.keys(labels).map(k=>[k,rows.length?Number(avg(rows,r=>Number(r[k])).toFixed(3)):null])),pace:Object.fromEntries(Object.keys(paceLabels).map(k=>[k,rows.filter(r=>r.pace===k).length])),difficulty:Object.fromEntries(Object.keys(diffLabels).map(k=>[k,rows.filter(r=>r.difficulty===k).length])),theme_counts:themeCounts(rows)};}
function renderInsights(){const rows=dashboardRows(),agg=aggregate(rows);$('insight-local').innerHTML=rows.length?`<div class="kpis" style="grid-template-columns:1fr 1fr"><div class="kpi"><label>คะแนนรวม</label><strong>${agg.average_score.toFixed(2)}</strong></div><div class="kpi"><label>ผู้ตอบ</label><strong>${nfmt(rows.length)}</strong></div></div><h3 style="margin-top:23px">ประเด็นที่พบในความคิดเห็น</h3>${Object.entries(agg.theme_counts).map(([k,v])=>bar(k,v,Math.max(rows.length,1),String(v))).join('')}<p class="help">จำนวนหัวข้อได้จากการตรวจคำสำคัญ และ 1 ข้อความอาจเข้าหลายหัวข้อ</p>`:'<div class="empty">ยังไม่มีข้อมูลให้วิเคราะห์</div>';}
$('run-ai').onclick=async()=>{const agg=aggregate(dashboardRows());if(!agg.number_of_responses)return alert('ยังไม่มีข้อมูลสำหรับ AI');$('run-ai').disabled=true;$('ai-output').textContent='AI กำลังวิเคราะห์สถิติที่ไม่ระบุตัวตน…';
 try{const {data,error}=await st.client.functions.invoke('bioare-insights',{body:agg});if(error)throw error;$('ai-output').textContent=String(data?.summary||'ไม่พบผลสรุป');}catch(e){$('ai-output').textContent='ไม่สามารถเรียก AI ได้ โปรด Deploy bioare-insights Edge Function และตั้ง OPENAI_API_KEY ใน Supabase Secrets ก่อน';console.error(e);}finally{$('run-ai').disabled=false;}
};
/* 10. Form Builder */
function renderQuestions(){$('question-list').innerHTML=st.questions.length?st.questions.map(q=>`<div class="item-card" style="margin-top:9px"><div><strong>${esc(q.label)}</strong><p>${esc(q.kind)} · ${q.session_id?esc(sessionName(q.session_id)):'ทุกงาน'} · ${q.required?'บังคับตอบ':'ไม่บังคับ'} · ${q.active?'กำลังแสดง':'ปิดอยู่'}</p></div><button class="btn small" data-question-id="${q.id}" data-active="${q.active}">${q.active?'ปิดคำถาม':'เปิดคำถาม'}</button></div>`).join(''):'<div class="empty">ยังไม่มีคำถามเพิ่มเติม</div>';}
$('question-form').onsubmit=async e=>{e.preventDefault();const label=$('q-label').value.trim(),kind=$('q-kind').value;let options=[];if(kind==='choice'){options=$('q-options').value.split(',').map(x=>x.trim()).filter(Boolean).slice(0,20);if(options.length<2)return alert('คำถามแบบเลือกตอบต้องมีอย่างน้อย 2 ตัวเลือก');}
 const obj={label,kind,options,session_id:$('q-session').value||null,required:$('q-required').checked,active:true};const {error}=await st.client.from('bioare_form_questions').insert(obj);if(error){alert(error.message);return;}$('question-form').reset();await loadAll();toast('เพิ่มคำถามและเผยแพร่ในฟอร์มแล้ว');};
$('question-list').onclick=async e=>{const b=e.target.closest('[data-question-id]');if(!b)return;const {error}=await st.client.from('bioare_form_questions').update({active:b.dataset.active!=='true'}).eq('id',b.dataset.questionId);if(error)alert(error.message);else{await loadAll();toast('อัปเดตสถานะคำถามแล้ว');}};
/* 8. Manually curated feedback wall */
$('wall-school-filter').onchange=renderWall;
function renderWall(){$('wall-enabled').checked=settings('wall_enabled')===true;const published=new Set(st.wall.map(w=>w.feedback_id));const schoolFilter=$('wall-school-filter'),prior=schoolFilter.value;const schools=Array.from(new Set(st.rows.filter(r=>r.message_to_are).map(r=>schoolName(r.school)))).sort((a,b)=>a.localeCompare(b,'th'));schoolFilter.replaceChildren(new Option('ทุกโรงเรียน',''),...schools.map(x=>new Option(x,x)));schoolFilter.value=schools.includes(prior)?prior:'';$('wall-candidates').innerHTML=st.rows.filter(r=>r.message_to_are&&!published.has(r.id)&&(!schoolFilter.value||schoolName(r.school)===schoolFilter.value)).map(r=>`<div class="feedback-card"><div class="comment">${esc(r.message_to_are)}</div><footer>${esc(schoolName(r.school))} · ${date(r.created_at)}</footer><button class="btn small" style="margin-top:10px" data-curate="${r.id}">คัดข้อความนี้ →</button></div>`).join('')||'<div class="empty">ไม่มีข้อความใหม่ให้คัดเลือก</div>';
 $('wall-published').innerHTML=st.wall.map(r=>`<div class="feedback-card"><div class="comment">${esc(r.excerpt)}</div><p class="hint">${esc(r.public_school||"ยังไม่แสดงชื่อโรงเรียนบนเว็บหลัก")}</p><div class="row"><button class="btn small" data-wall-school="${esc(r.id)}">${r.public_school?"หยุดแสดงบนเว็บหลัก":"แสดงบนเว็บหลัก"}</button><span class="pill">${r.is_public?'เผยแพร่แล้ว':'ซ่อนอยู่'}</span><button class="btn small" data-wall-switch="${r.id}">${r.is_public?'ซ่อน':'เผยแพร่'}</button><button class="btn small danger" data-wall-delete="${r.id}">นำออก</button></div></div>`).join('')||'<div class="empty">ยังไม่มีข้อความที่คัดเลือก</div>';}
$('wall-enabled').onchange=async e=>{const value=e.target.checked;if(value&&!confirm('ยืนยันเปิดแสดง Feedback Wall สาธารณะ? จะแสดงเฉพาะข้อความที่ตรวจสอบและกดเผยแพร่ไว้')){e.target.checked=false;return;}const {error}=await st.client.from('bioare_settings').update({value,updated_at:new Date().toISOString()}).eq('key','wall_enabled');if(error)alert(error.message);await loadAll();};
$('wall-candidates').onclick=e=>{const b=e.target.closest('[data-curate]');if(!b)return;const r=st.rows.find(x=>x.id===b.dataset.curate);if(!r)return;$('wall-feedback-id').value=r.id;$('wall-share-school').checked=false;$('wall-share-title').textContent='อนุญาตให้แสดงข้อความนี้บนเว็บหลักพร้อมชื่อ '+schoolName(r.school);$('wall-edit-text').value=r.message_to_are.slice(0,450);$('wall-modal').hidden=false;};
$('wall-close').onclick=()=>{$('wall-modal').hidden=true;};
$('wall-confirm').onclick=async()=>{const id=$('wall-feedback-id').value,excerpt=$('wall-edit-text').value.trim();if(excerpt.length<2)return alert('กรุณาระบุข้อความอย่างน้อย 2 ตัวอักษร');if(!confirm('ตรวจแล้วว่าข้อความไม่มีชื่อ เบอร์โทร หรือข้อมูลส่วนบุคคล และต้องการเผยแพร่ใช่หรือไม่?'))return;
 const payload={feedback_id:id,excerpt,is_public:true};
 if($('wall-share-school').checked){const value=schoolName(st.rows.find(x=>x.id===id)?.school);if(!value||value==='ไม่ระบุ')return alert('กรุณาตรวจชื่อโรงเรียน');payload.public_school=value}
 const {error}=await st.client.from('bioare_wall_items').insert(payload);if(error){alert(error.message);return;}$('wall-modal').hidden=true;await loadAll();toast('บันทึกข้อความที่ผ่านการตรวจแล้ว');};
$('wall-published').onclick=async e=>{
 const share=e.target.closest('[data-wall-school]');
 if(share){
   const old=st.wall.find(x=>x.id===share.dataset.wallSchool);if(!old)return;
   const source=st.rows.find(x=>x.id===old.feedback_id);
   const school=old.public_school?null:schoolName(source?.school);
   if(school&&(!source||school==='ไม่ระบุ'))return alert('ไม่พบชื่อโรงเรียนที่อนุญาต');
   if(!confirm(school?'ตรวจแล้วว่ามีสิทธิ์เผยแพร่ข้อความพร้อมชื่อ '+school+' บนเว็บไซต์โดยไม่มีข้อมูลส่วนตัวใช่ไหม?':'หยุดแสดงข้อความนี้บนเว็บหลักและหน้ารีวิวใช่ไหม?'))return;
   const {error}=await st.client.from('bioare_wall_items').update({public_school:school}).eq('id',old.id).select('id').single();
   if(error)return alert('บันทึกไม่ได้ ตรวจสิทธิ์และการติดตั้ง 02_SCHOOL_WALL.sql');
   await loadAll();return;
 }
 const sw=e.target.closest('[data-wall-switch]'),del=e.target.closest('[data-wall-delete]');const id=sw?.dataset.wallSwitch||del?.dataset.wallDelete;if(!id)return;const old=st.wall.find(w=>w.id===id);if(del&&!confirm('นำข้อความนี้ออกจาก Feedback Wall?'))return;const req=del?st.client.from('bioare_wall_items').delete().eq('id',id):st.client.from('bioare_wall_items').update({is_public:!old.is_public}).eq('id',id);const {error}=await req;if(error)alert(error.message);else await loadAll();};
/* 9. Privacy policy, subject rights and retention controls */
function renderPrivacy(){$('privacy-notice').value=String(settings('privacy_notice')||'');$('privacy-version').value=String(settings('privacy_version')||'');$('retention-days').value=Number(settings('retention_days')||365);$('privacy-requests').innerHTML=st.requests.length?st.requests.map(r=>{
 const matching=[...st.rows,...st.trashed].filter(x=>x.submission_ref===r.submission_ref);
 return `<div class="feedback-card"><strong>${esc(r.request_type)} · ${esc(r.status)}</strong><div class="help mono">${esc(r.submission_ref)}</div><p class="hint">${date(r.created_at)} · ${esc(r.contact_email||'ไม่ระบุอีเมล')}</p><p>${esc(r.details||'')}</p><div class="help">พบคำตอบที่มีรหัสนี้ ${matching.length} รายการ (ต้องยืนยันตัวบุคคลก่อนดำเนินการ)</div><div class="row" style="margin-top:12px"><button class="btn small" data-req-status="${r.id}" data-status="reviewing">กำลังตรวจสอบ</button><button class="btn small" data-req-status="${r.id}" data-status="resolved">ดำเนินการแล้ว</button>${r.request_type==='delete'&&matching.length?`<button class="btn danger small" data-delete-ref="${r.submission_ref}">ลบคำตอบตามรหัส</button>`:''}</div></div>`;
 }).join(''):'<div class="empty">ยังไม่มีคำขอ</div>';}
$('save-privacy').onclick=async()=>{const days=Number($('retention-days').value),notice=$('privacy-notice').value.trim(),v=$('privacy-version').value.trim();if(!Number.isInteger(days)||days<30||days>3650)return alert('ระยะเวลาเก็บข้อมูลต้องอยู่ระหว่าง 30–3650 วัน');if(notice.length<50||!v)return alert('โปรดระบุประกาศ PDPA และรหัสเวอร์ชัน');
 try{for(const [key,value] of Object.entries({privacy_notice:notice,privacy_version:v,retention_days:days})){const {error}=await st.client.from('bioare_settings').update({value,updated_at:new Date().toISOString()}).eq('key',key);if(error)throw error;}await loadAll();toast('บันทึกนโยบายความเป็นส่วนตัวแล้ว');}catch(e){alert(e.message);}
};
$('privacy-requests').onclick=async e=>{const b=e.target.closest('[data-req-status]'),del=e.target.closest('[data-delete-ref]');if(b){const {error}=await st.client.from('bioare_privacy_requests').update({status:b.dataset.status}).eq('id',b.dataset.reqStatus);if(error)alert(error.message);else await loadAll();}
 if(del){const ref=del.dataset.deleteRef;if(!confirm('สำคัญ: ตรวจสอบผู้ร้องขอแล้วหรือไม่? การลบถาวรตามรหัสนี้ไม่สามารถย้อนกลับได้'))return;if(!confirm('ยืนยันอีกครั้งว่าจะลบคำตอบและ Feedback Wall ที่เกี่ยวข้องโดยถาวร'))return;
  const {error}=await st.client.from('speaker_feedback').delete().eq('submission_ref',ref);if(error){alert('ลบไม่สำเร็จ: '+error.message);return;}await loadAll();toast('ลบข้อมูลตามรหัสแล้ว โปรดเปลี่ยนสถานะคำขอเป็นดำเนินการแล้ว');}
};
$('purge-expired').onclick=async()=>{const days=Number(settings('retention_days')||365);if(!confirm('จะลบข้อมูลคำตอบที่เก่ากว่า '+days+' วันอย่างถาวร ยืนยันหรือไม่?'))return;if(!confirm('ยืนยันการลบครั้งสุดท้าย ข้อมูลจะกู้คืนไม่ได้หากไม่มีสำรอง'))return;const {data,error}=await st.client.rpc('bioare_purge_expired');if(error){alert(error.message);return;}await loadAll();toast('ลบข้อมูลที่หมดอายุจำนวน '+Number(data||0)+' รายการแล้ว');};
/* 7. Browser print-to-PDF report — no third-party transmission */
function generateReport(){const sessionId=$('report-session').value,rows=st.rows.filter(r=>!sessionId||r.session_id===sessionId),title=sessionId?sessionName(sessionId):'ภาพรวมผลประเมินทั้งหมด';if(!rows.length)return alert('ไม่มีข้อมูลสำหรับสร้างรายงาน');const meanVal=rscore(rows);const total=rows.length;
 const dist=(key,dict)=>Object.entries(dict).map(([v,label])=>`<tr><td>${esc(label)}</td><td>${rows.filter(r=>r[key]===v).length}</td><td>${(rows.filter(r=>r[key]===v).length*100/total).toFixed(1)}%</td></tr>`).join('');
 const schoolCounts=Object.entries(Object.groupBy(rows,r=>schoolName(r.school))).sort((a,b)=>b[1].length-a[1].length);
 $('report-print').innerHTML=`<article class="report"><div class="report-header"><div class="eyebrow">BIOARE / SPEAKER FEEDBACK</div><h1>รายงานผลการบรรยาย</h1><h2>${esc(title)}</h2><p>จัดทำ ${esc(date(new Date()))} · จำนวนผู้ประเมิน ${total} คน · คะแนนเฉลี่ย ${meanVal.toFixed(2)} / 5</p></div><h3>คะแนนประเมิน 6 ด้าน</h3><table><thead><tr><th>หัวข้อ</th><th>คะแนนเฉลี่ย (เต็ม 5)</th></tr></thead><tbody>${Object.entries(labels).map(([k,l])=>`<tr><td>${esc(l)}</td><td>${avg(rows,r=>Number(r[k])).toFixed(2)}</td></tr>`).join('')}</tbody></table><h3>ความเร็วในการสอน</h3><table><thead><tr><th>คำตอบ</th><th>จำนวน</th><th>สัดส่วน</th></tr></thead><tbody>${dist('pace',paceLabels)}</tbody></table><h3>ความยากของเนื้อหา</h3><table><thead><tr><th>คำตอบ</th><th>จำนวน</th><th>สัดส่วน</th></tr></thead><tbody>${dist('difficulty',diffLabels)}</tbody></table><h3>จำแนกตามโรงเรียน</h3><table><thead><tr><th>โรงเรียน</th><th>ผู้ตอบ</th><th>คะแนนเฉลี่ย</th></tr></thead><tbody>${schoolCounts.map(([name,group])=>`<tr><td>${esc(name)}</td><td>${group.length}</td><td>${rscore(group).toFixed(2)}</td></tr>`).join('')}</tbody></table><h3>ข้อสังเกต</h3><p>ผลประเมินนี้เป็นความคิดเห็นจากผู้ตอบแบบสำรวจ ไม่ใช่หลักฐานยืนยันผลลัพธ์การเรียนรู้หรือข้อมูลตัวแทนของผู้เรียนทั้งหมด</p><div class="footnote">BioAre · รายงานแบบไม่ระบุชื่อผู้เรียน · ใช้เพื่อปรับปรุงการบรรยาย</div></article>`;
 window.print();}
$('generate-report').onclick=generateReport;
window.addEventListener('afterprint',()=>{$('report-print').innerHTML='';});
/* Modal UX */
['form-modal','qr-modal','wall-modal'].forEach(id=>$(id).addEventListener('click',e=>{if(e.target===$(id))$(id).hidden=true;}));
document.addEventListener('keydown',e=>{if(e.key==='Escape')$$('.modal').forEach(m=>m.hidden=true);});
// If signed out, leave the login page visible. Supabase auth state is verified on load.
authStart().catch(e=>{
 if(document.documentElement.classList.contains('embedded')){$('embedMsg').textContent=e.message;return}
 $('login-error').hidden=false;$('login-error').textContent=e.message;
});
})();
