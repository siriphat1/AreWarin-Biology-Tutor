const {createClient}=require('@supabase/supabase-js');
const env=process.env;
const url=(env.BIOARE_SUPABASE_URL||env.SUPABASE_URL||'').replace(/\/$/,'');
const key=env.BIOARE_SUPABASE_SERVICE_ROLE_KEY||env.SUPABASE_SECRET_KEY||env.SUPABASE_SERVICE_ROLE_KEY;
module.exports=async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  if(!env.BIOARE_EDGE_SECRET||!env.BIOARE_EDGE_URL)return res.json({enabled:false,r2:false});
  if(!key||url!=='https://ihmiqtwclnqrezsnswfz.supabase.co')return res.status(503).end();
  try{
    const db=createClient(url,key,{auth:{autoRefreshToken:false,persistSession:false}});
    const token=req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
    if(!token)return res.status(401).end();
    const who=await db.auth.getUser(token);
    if(!who.data.user)return res.status(401).end();
    const profile=await db.from('profiles').select('role').eq('id',who.data.user.id).maybeSingle();
    if(!['admin','manager'].includes(profile.data?.role))return res.status(403).end();
    const headers={Authorization:'Bearer '+env.BIOARE_EDGE_SECRET};
    const upload=req.method==='POST';
    const base=new URL(env.BIOARE_EDGE_URL);
    if(base.protocol!=='https:')return res.status(503).end();
    if(upload){
      if(env.BIOARE_R2!=='1')return res.status(409).end();
      const b=req.body;
      if(!Buffer.isBuffer(b)||b.length>3400000)return res.status(413).end();
      const type=b.toString('hex',0,3)==='ffd8ff'?'image/jpeg':b.toString('hex',0,8)==='89504e470d0a1a0a'?'image/png':b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP'?'image/webp':'';
      if(!type)return res.status(415).end();
      headers['Content-Type']=type;
    }else if(req.method!=='GET')return res.status(405).end();
    const result=await fetch(new URL(upload?'/upload':'/status',base),{method:'POST',headers,body:upload?req.body:undefined,signal:AbortSignal.timeout(12000),redirect:'error'});
    if(!result.ok)throw Error();
    const data=await result.json();
    if(upload){
      if(new URL(data.url).origin!==base.origin)throw Error();
      return res.json({url:data.url});
    }
    return res.json({enabled:true,used:data.used,r2:data.r2&&env.BIOARE_R2==='1'});
  }catch{return res.status(503).json({error:'Cloudflare unavailable'})}
};
