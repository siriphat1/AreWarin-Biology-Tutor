(()=>{
 const $=s=>document.getElementById(s),db=window.AreWarinAPI.sb,c=$('csCourse');
 const txt=(parent,label)=>{const p=document.createElement('p');p.textContent=label;parent.append(p);return p};
 const btn=(parent,label,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>attempt(b,fn);parent.append(b);return b};
 async function attempt(b,f){b.disabled=true;try{await f()}catch(e){alert(e.message||'เปิดข้อมูลไม่ได้ ตรวจสอบ SQL 07 และการเชื่อมต่อ')}finally{b.disabled=false}}
 const resolve=async result=>{const r=await result;if(r.error)throw r.error;return r.data};
 const rpc=(key,args)=>resolve(db.rpc(key,args));
 function bind(id,fn){$(id).onsubmit=e=>{e.preventDefault();attempt(e.submitter||$(id).querySelector('button'),fn)}}
 async function sheets(){
  const id=c.value,box=$('csSheets');box.replaceChildren();if(!id)return;
  const rows=await resolve(db.from('bioare_sheets').select('*').eq('course_id',id).order('created_at',{ascending:false}));
  if(c.value!==id)return;
  if(!rows.length)txt(box,'ยังไม่มีไฟล์สำหรับคอร์สนี้');
  for(const r of rows){
    const p=txt(box,r.title+' · '+(r.published?'เผยแพร่':'ซ่อน'));
    btn(p,r.published?'ซ่อน':'เผยแพร่',async()=>{await resolve(db.from('bioare_sheets').update({published:!r.published}).eq('id',r.id));await sheets()});
  }
 }
 c.onchange=()=>{sheets().catch(e=>$('csFileMsg').textContent=e.message)};
 bind('csUpload',async()=>{
   const f=$('csFile').files[0],title=$('csTitle').value.trim(),course_id=c.value;
   if(!course_id||!title||!f||f.size>15728640||await f.slice(0,5).text()!=='%PDF-')throw Error('เลือกคอร์ส ระบุชื่อ และใช้ PDF ขนาดไม่เกิน 15 MB');
   const bucket=db.storage.from('bioare-sheets'),key=course_id+'/'+crypto.randomUUID()+'.pdf';
   await resolve(bucket.upload(key,f,{contentType:'application/pdf',upsert:false}));
   try{await resolve(db.from('bioare_sheets').insert({course_id,title,object_key:key}))}catch(e){await bucket.remove([key]);throw e}
   $('csUpload').reset();$('csFileMsg').textContent='เผยแพร่ชีทแล้ว';await sheets();
 });
 bind('csSend',async()=>{
  if(c.value&&confirm('ส่งประกาศถึงนักเรียนทุกคนที่กำลังเรียน '+c.selectedOptions[0].text+'?')){
    $('csSendMsg').textContent='ส่งถึงนักเรียน '+await rpc('bioare_broadcast',{p_course:c.value,p_title:$('csSubject').value.trim(),p_text:$('csBody').value.trim()})+' คน';$('csSend').reset();
  }
 });
 async function settings(id,table){
   const form=$(id),keys=[...form.elements].filter(x=>x.name);
   const value=await resolve(db.from(table).select('*').eq('id',1).single());
   for(const k of keys)k[k.type==='checkbox'?'checked':'value']=value[k.name];
   bind(id,async()=>{
     if(id==='csCoin'&&!confirm('อัตราใหม่มีผลกับประวัติเดิมและยอดคงเหลือทั้งหมด ยืนยันหรือไม่?'))return;
     await resolve(db.from(table).update(Object.fromEntries(keys.map(k=>[k.name,k.type==='checkbox'?k.checked:+k.value]))).eq('id',1));
     alert('บันทึกแล้ว');
   });
 }
 async function rewards(){
  const box=$('csGifts'),queue=$('csQueue');box.replaceChildren();queue.replaceChildren();
  for(const x of await resolve(db.from('bioare_rewards').select('*').order('cost'))){
   const p=txt(box,x.title+' · '+x.cost+' เหรียญ');
   btn(p,x.active?'ปิดแลก':'เปิดแลก',async()=>{await resolve(db.from('bioare_rewards').update({active:!x.active}).eq('id',x.id));rewards()});
  }
  const q=await resolve(db.from('bioare_wallet_events').select('id,delta,label,os_students(display_name,student_code)').eq('state','requested'));
  if(!q.length)txt(queue,'ไม่มีคำขอรอดำเนินการ');
  for(const x of q){
   const p=txt(queue,[x.os_students?.display_name,x.os_students?.student_code,x.label,-x.delta+' เหรียญ'].join(' · '));
   for(const [state,label] of [['fulfilled','ส่งมอบแล้ว'],['cancelled','คืนเหรียญ']])btn(p,label,async()=>{
     if(confirm(label+' ให้ '+x.os_students?.display_name+'?')){await rpc('bioare_wallet_action',{p_action:state,p_id:x.id});await rewards()}
   });
  }
 }
 bind('csNew',async()=>{await resolve(db.from('bioare_rewards').insert({title:$('csGift').value.trim(),cost:+$('csCost').value}));$('csNew').reset();await rewards()});
 document.querySelector('.nav[data-section="campus"]').addEventListener('click',async()=>{
   try{
    c.replaceChildren(...(await resolve(db.from('courses').select('id,name').order('name'))).map(x=>new Option(x.name,x.id)));
    await Promise.all([sheets(),settings('csRules','bioare_alert_config'),settings('csCoin','bioare_rates'),rewards()]);
   }catch{$('csFileMsg').textContent='โหลดข้อมูลไม่สำเร็จ ตรวจสอบสิทธิ์และ SQL 07'}
 });
 const api=async args=>{
   const session=(await db.auth.getSession()).data.session;
   const r=await fetch('/api/classphere',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.access_token},body:JSON.stringify(args)});
   const data=await r.json().catch(()=>null);if(!r.ok||!data)throw Error(data?.error||'ตรวจการตั้งค่า Notify บน Vercel และ Cloudflare');return data;
 };
 let current;
 const dt=(d,opt)=>new Date(d).toLocaleString('sv-SE',{timeZone:'Asia/Bangkok',...opt});
 const day=d=>dt(d,{year:'numeric',month:'2-digit',day:'2-digit'}),time=d=>dt(d,{hour:'2-digit',minute:'2-digit'});
 async function enrich(row,date){
   const panel=$('ctPair');current=row;panel.replaceChildren();
   const arr=await rpc('bioare_pairs',{p_enrollment:row.id});if(current!==row)return;
   let pair=arr?.[0];
   if(!pair)throw Error('ไม่พบสิทธิ์ลงเวลา');
   const rate=await resolve(db.from('bioare_rates').select('*').eq('id',1).single());if(current!==row)return;
   row.rate=rate;
   if(pair.remote){
     row.remote=true;
     try{await api({action:'syncOne',id:row.id});pair=(await rpc('bioare_pairs',{p_enrollment:row.id}))[0]}catch{txt(panel,'โหลด Notify ไม่สำเร็จ · ตรวจสอบก่อนบันทึก')}
     if(current!==row)return;
     const v=pair.data;
     txt(panel,'Notify · '+pair.name);
     row.hourly=v.hourly;row.unlimited=v.hourly;row.remaining=v.purchased-v.used;
     if(v.hourly)txt(panel,'รายชั่วโมง · รอชำระ '+v.used+' ชม.');
     row.saved=v.attendance.filter(x=>x.lesson_date===date).map(x=>({...x,start:time(x.check_in_at||x.starts_at),end:time(x.check_out_at||x.ends_at),title:'แก้ไข · '+x.topic,correct:true,status:x.status==='excused'?'leave':x.status}));
     row.slots=v.slots.filter(s=>day(s.starts_at)===date).map(x=>({id:x.id,start:time(x.starts_at),end:time(x.ends_at),title:x.topic})).concat(row.saved);
     btn(panel,'ยกเลิกการเชื่อม',async()=>{if(confirm('กลับไปใช้ประวัติท้องถิ่นของคอร์สนี้?')){await api({action:'unlink',id:row.id});$('ctDay').dispatchEvent(new Event('change'))}});
   }else{
     txt(panel,'บันทึกเข้าห้องเรียน BioAre');
     if(window.AREWARIN_CONFIG?.USE_NOTIFY_D1===true)btn(panel,'ค้นหาทะเบียน Notify',async()=>{
       const query=prompt('ชื่อหรือรหัสนักเรียนใน Notify',row.code||row.name);if(!query)return;
       const matches=await api({action:'search',query});
       if(current!==row)return;
       if(!matches.length)txt(panel,'ไม่พบทะเบียนที่ตรงกัน');
       for(const m of matches){
        const label=m.full_name+' · '+m.student_code+' · '+m.name;
        btn(panel,label,async()=>{if(confirm('เชื่อม '+row.name+' · '+row.course+' กับ '+label+' และใช้เวลาเรียนจาก Notify แทนประวัติเดิม?')){
          await api({action:'pair',id:row.id,remote:m.id});$('ctDay').dispatchEvent(new Event('change'))
        }});
       }
     });
   }
   btn(panel,'ดูหรือปรับเหรียญ',async()=>{
     const sid=await rpc('bioare_student_for_course',{p_id:row.id}),w=await rpc('bioare_wallet',{p_student:sid});
     const delta=Number(prompt(row.name+' · '+w.balance+' เหรียญ\nระบุจำนวนบวกหรือลบ เช่น 2 สำหรับ Quiz หรือ 5 สำหรับการบ้าน'));
     if(!Number.isInteger(delta)||!delta)return;const reason=prompt('ระบุเหตุผล');if(!reason?.trim())return;
     if(confirm('ปรับ '+delta+' เหรียญให้ '+row.name+'?')){await rpc('bioare_wallet_action',{p_id:sid,p_action:'adjust',p_label:reason,p_delta:delta,p_ref:crypto.randomUUID()});alert('บันทึกแล้ว')}
   });
 }
 window.ClubManager={enrich,api};
})();