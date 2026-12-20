async function refreshNotify(){
  const {createClient}=require('@supabase/supabase-js');
  const env=process.env,url=(env.BIOARE_SUPABASE_URL||env.SUPABASE_URL||'').replace(/\/$/,'');
  const service=env.BIOARE_SUPABASE_SERVICE_ROLE_KEY||env.SUPABASE_SECRET_KEY||env.SUPABASE_SERVICE_ROLE_KEY;
  if(!env.BIOARE_EDGE_URL||!env.BIOARE_EDGE_SECRET||!service||url!=='https://ihmiqtwclnqrezsnswfz.supabase.co')return;
  const db=createClient(url,service,{auth:{persistSession:false}});
  const {data,error}=await db.from('bioare_notify_courses').select('enrollment_id,remote_id,synced_at').order('synced_at',{ascending:true,nullsFirst:true}).limit(40);
  if(error)throw Error('No Notify map');
  const queue=data.slice(),deadline=Date.now()+12000;
  const run=async()=>{
    while(queue.length&&Date.now()<deadline){
      const row=queue.shift();
      try{
        const r=await fetch(env.BIOARE_EDGE_URL.replace(/\/$/,'')+'/classphere',{method:'POST',headers:{Authorization:'Bearer '+env.BIOARE_EDGE_SECRET,'Content-Type':'application/json'},body:JSON.stringify({action:'read',remote:row.remote_id}),signal:AbortSignal.timeout(5000)});
        if(!r.ok)throw Error();
        const snapshot=await r.json();
        if(!Array.isArray(snapshot.attendance)||!Array.isArray(snapshot.slots))throw Error();
        let q=db.from('bioare_notify_courses').update({snapshot,remote_name:snapshot.name,synced_at:new Date().toISOString()}).eq('enrollment_id',row.enrollment_id).eq('remote_id',row.remote_id);
        const result=await (row.synced_at?q.eq('synced_at',row.synced_at):q.is('synced_at',null));
        if(result.error)throw Error();
      }catch{console.warn('Notify snapshot not updated')}
    }
  };
  await Promise.all(Array.from({length:4},run));
}
