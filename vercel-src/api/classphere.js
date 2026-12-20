const {createClient}=require('@supabase/supabase-js');
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','no-store');
 const env=process.env,url=env.BIOARE_SUPABASE_URL||env.SUPABASE_URL,key=env.BIOARE_SUPABASE_SERVICE_ROLE_KEY||env.SUPABASE_SECRET_KEY||env.SUPABASE_SERVICE_ROLE_KEY;
 const token=req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
 if(!token||req.method!=='POST')return res.status(401).end();
 if(!env.BIOARE_EDGE_SECRET||!env.BIOARE_EDGE_URL||!key||url?.replace(/\/$/,'')!=='https://ihmiqtwclnqrezsnswfz.supabase.co')return res.status(503).end();
 try{
  const service=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:{user}}=await service.auth.getUser(token);
  if(!user)return res.status(401).end();
  const caller=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{headers:{Authorization:'Bearer '+token}}});
  const body=req.body||{},action=body.action;
  if(!['sync','search','syncOne','pair','unlink','save'].includes(action))return res.status(400).end();
  if(action!=='sync'){
   const manager=await caller.rpc('is_manager');
   if(manager.error||manager.data!==true)return res.status(403).end();
  }
  const edge=async args=>{
   const r=await fetch(env.BIOARE_EDGE_URL.replace(/\/$/,'')+'/classphere',{method:'POST',headers:{Authorization:'Bearer '+env.BIOARE_EDGE_SECRET,'Content-Type':'application/json'},body:JSON.stringify(args),signal:AbortSignal.timeout(12000)});
   const out=await r.json();if(!r.ok)throw Error(out.error||'เชื่อม Notify ไม่ได้');return out;
  };
  if(action==='search')return res.json(await edge({action,query:body.query}));
  if(action!=='sync'&&!body.id)return res.status(400).end();
  const pairs=await caller.rpc('bioare_pairs',{p_enrollment:action==='sync'?null:body.id});
  if(pairs.error||!pairs.data?.length)return res.status(404).end();
  for(const entry of pairs.data){
   if(action==='unlink'){
    const del=await service.from('bioare_notify_courses').delete().eq('enrollment_id',entry.id);
    if(del.error)throw Error('ยกเลิกการเชื่อมไม่ได้');continue;
   }
   const remote=action==='pair'?body.remote:entry.remote;
   if(!remote||typeof remote!=='string'||(action==='pair'&&entry.remote))return res.status(409).end();
   const snapshot=await edge({action:action==='save'?'save':'read',actor:user.id,remote,day:body.day,start:body.start,end:body.end,slot:body.slot,status:body.status,correct:body.correct===true,topic:body.topic});
   if(!Array.isArray(snapshot?.attendance))throw Error('ตรวจสอบข้อมูล Notify');
   const row={snapshot,synced_at:new Date().toISOString(),remote_name:snapshot.name};
   const store=service.from('bioare_notify_courses');
   const result=action==='pair'?await store.insert({...row,remote_id:remote,linked_by:user.id,enrollment_id:entry.id}):await store.update(row).eq('enrollment_id',entry.id).eq('remote_id',remote);
   if(result.error)throw Error('บันทึกการเชื่อมไม่ได้ โปรดตรวจว่าจับคู่ซ้ำหรือไม่');
  }
  return res.json({ok:true});
 }catch(e){return res.status(400).json({error:/^[ก-๙]/.test(e.message)?e.message:'ตรวจสอบการเชื่อมต่อ Notify และโหลดประวัติอีกครั้ง'})}
};