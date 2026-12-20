// Called only after the worker has authenticated the server-side request.
export async function notifyClass(db,org,input){
 if(!org)throw Error('ต้องกำหนด BIOARE_NOTIFY_ORG_ID');
 const run=(q,...args)=>db.prepare(q).bind(...args);
 const all=async(q,...args)=>(await run(q,...args).all()).results;
 const roster=`SELECT e.id,e.course_id,e.purchased_hours,s.full_name,s.student_code,c.name,c.default_hours FROM awt_enrollments e
 JOIN awt_students s ON s.id=e.student_id AND s.organization_id=e.organization_id
 JOIN awt_courses c ON c.id=e.course_id AND c.organization_id=e.organization_id WHERE e.organization_id=?`;
 if(input.action==='search'){
   const term=String(input.query||'').trim().slice(0,80);
   if(!term)return [];
   return all(roster+" AND (instr(s.full_name,?)>0 OR instr(s.student_code,?)>0) ORDER BY s.full_name LIMIT 30",org,term,term);
 }
 const id=input.remote;
 const en=await run(roster+' AND e.id=?',org,id).first();
 if(!en)throw Error('ไม่พบทะเบียน Notify');
 const permitted=` FROM awt_class_sessions c WHERE c.organization_id=? AND c.course_id=? AND c.status<>'cancelled'
 AND (EXISTS(SELECT 1 FROM awt_session_participants p WHERE p.organization_id=c.organization_id AND p.session_id=c.id AND p.enrollment_id=?)
 OR (coalesce(c.participants_locked,0)=0 AND NOT EXISTS(SELECT 1 FROM awt_session_participants p WHERE p.session_id=c.id AND p.organization_id=c.organization_id)
 AND ((c.group_id IS NULL AND c.session_type='group') OR EXISTS(SELECT 1 FROM awt_group_members g WHERE g.organization_id=c.organization_id AND g.group_id=c.group_id AND g.enrollment_id=?))))`;
 const args=[org,en.course_id,id,id];
 if(input.action==='save'){
   const {day,start,end,status,topic,slot}=input;
   if(!/^\d{4}-\d\d-\d\d$/.test(day)||![start,end].every(t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t))||!['present','late','absent','excused'].includes(status))throw Error('ข้อมูลเวลาไม่ครบ');
   const a=day+'T'+start+':00+07:00',b=day+'T'+end+':00+07:00';
   if(new Date(day+'T00:00:00Z').toISOString().slice(0,10)!==day)throw Error('วันที่ไม่ถูกต้อง');
   if(!(Date.parse(a)<Date.parse(b)&&Date.parse(b)<=Date.now()))throw Error('บันทึกได้เฉพาะคาบที่จบแล้ว');
   const present=['present','late'].includes(status);
   const hours=present?Math.round((Date.parse(b)-Date.parse(a))/36000)/100:0;
   const key=JSON.stringify([org,id,day,start]);
   const sid=slot||'bioare-'+Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key))),b=>b.toString(16).padStart(2,'0')).join(''),ops=[];
   if(slot){
     const found=await run('SELECT c.id'+permitted+" AND c.id=? AND date(c.starts_at,'+7 hours')=?",...args,slot,day).first();
     if(!found)throw Error('กรุณาตรวจสอบรอบเรียน');
   }else{
     ops.push(run("INSERT INTO awt_class_sessions(id,organization_id,course_id,topic,starts_at,ends_at,status,session_type,participants_locked) VALUES(?,?,?,?,?,?,'completed','individual',1)",sid,org,en.course_id,String(topic||en.name).slice(0,160),a,b),
      run("INSERT INTO awt_session_participants(id,organization_id,session_id,enrollment_id) VALUES(?,?,?,?)",crypto.randomUUID(),org,sid,id));
   }
   const old=await run("SELECT id,hours FROM awt_attendance WHERE enrollment_id=? AND session_id=? AND organization_id=?",id,sid,org).first();
   if(old&&!input.correct)throw Error('คาบนี้มีการลงเวลาแล้ว ให้เลือกแก้ไข');
   if(!old&&input.correct)throw Error('ไม่พบรายการที่จะแก้ไข');
   const aid=old?.id||crypto.randomUUID();
   const existing=await run(`SELECT 1 FROM awt_attendance v JOIN awt_class_sessions s ON s.id=v.session_id AND s.organization_id=v.organization_id
      WHERE v.organization_id=? AND v.enrollment_id=? AND v.session_id<>? AND s.status<>'cancelled' AND julianday(coalesce(v.check_in_at,s.starts_at))<julianday(?) AND julianday(coalesce(v.check_out_at,s.ends_at))>julianday(?) LIMIT 1`,org,id,sid,b,a).first();
   if(existing)throw Error('มีประวัติในช่วงเวลานี้แล้ว');
   const total=async()=>Number((await run('SELECT coalesce(sum(delta_hours),0) AS balance FROM awt_hour_transactions WHERE organization_id=? AND enrollment_id=?',org,id).first()).balance);
   if(Math.max(en.purchased_hours,en.default_hours)<9000&&hours>Number(en.purchased_hours)+await total()+Number(old?.hours||0)+.00001)throw Error('ชั่วโมงคงเหลือไม่พอ');
   const code=status==='late'?'present':status;
   ops.push(old?run('UPDATE awt_attendance SET status=?,hours=?,lesson_date=?,check_in_at=?,check_out_at=? WHERE id=? AND organization_id=?',code,hours,day,present?a:null,present?b:null,aid,org):
     run('INSERT INTO awt_attendance(id,organization_id,enrollment_id,session_id,status,hours,lesson_date,check_in_at,check_out_at,created_by) VALUES(?,?,?,?,?,?,?,?,?,?)',aid,org,id,sid,code,hours,day,present?a:null,present?b:null,input.actor));
   if(old)ops.push(run('DELETE FROM awt_hour_transactions WHERE organization_id=? AND attendance_id=? AND enrollment_id=?',org,aid,id));
   if(hours)ops.push(run('INSERT INTO awt_hour_transactions(id,organization_id,enrollment_id,delta_hours,reason,attendance_id,created_by) VALUES(?,?,?,?,?,?,?)',crypto.randomUUID(),org,id,-hours,(status==='late'?'มาสาย · ':'เข้าเรียน · ')+day,aid,input.actor));
   await db.batch(ops);
 }
 const attendance=await all(`SELECT v.session_id id,s.topic,s.starts_at,s.ends_at,coalesce(v.lesson_date,date(s.starts_at,'+7 hours')) lesson_date,
 v.check_in_at,v.check_out_at,v.hours,case when v.status='present' and (exists(select 1 from awt_hour_transactions h where h.organization_id=v.organization_id and h.attendance_id=v.id and h.reason like 'มาสาย · %') or julianday(v.check_in_at)>julianday(s.starts_at)+0.000001) then 'late' else v.status end status
 FROM awt_attendance v JOIN awt_class_sessions s ON v.session_id=s.id AND s.organization_id=v.organization_id
 WHERE v.enrollment_id=? AND v.organization_id=? AND s.course_id=? AND s.status<>'cancelled' ORDER BY s.starts_at DESC`,id,org,en.course_id);
 const slots=await all("SELECT c.id,c.topic,c.starts_at,c.ends_at,c.meeting_url,c.status"+permitted+" AND c.status IN ('scheduled','rescheduled','in_progress') AND NOT EXISTS(SELECT 1 FROM awt_attendance a WHERE a.session_id=c.id AND a.enrollment_id=? AND a.organization_id=c.organization_id) ORDER BY c.starts_at",...args,id);
 const tx=await run('SELECT coalesce(sum(delta_hours),0) AS balance FROM awt_hour_transactions WHERE organization_id=? AND enrollment_id=?',org,id).first();
 return {name:en.full_name+' · '+en.student_code+' · '+en.name,attendance,slots,hourly:Math.max(en.purchased_hours,en.default_hours)>=9000,purchased:en.purchased_hours,used:Math.round(-tx.balance*100)/100};
}
