import {createClient} from 'npm:@supabase/supabase-js@2';
import {announcementCard,linkCard,PORTAL_DEFAULT} from './flex.js';
import {lineIdentity} from './identity.js';
const env=(k:string)=>Deno.env.get(k)||'';
const db=createClient(env('SUPABASE_URL'),env('SUPABASE_SERVICE_ROLE_KEY'),{auth:{persistSession:false}});
const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, apikey, x-client-info, content-type','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store'};
const respond=(body:object,status=200)=>Response.json(body,{status,headers});
async function push(to:string,card:object,key:string){
  const res=await fetch('https://api.line.me/v2/bot/message/push',{
    method:'POST',headers:{Authorization:'Bearer '+env('LINE_CHANNEL_ACCESS_TOKEN'),'Content-Type':'application/json','X-Line-Retry-Key':key},
    body:JSON.stringify({to,messages:[card]}),signal:AbortSignal.timeout(9000)
  });
  return res.ok||res.status===409;
}
Deno.serve(async req=>{
  if(req.method==='OPTIONS')return new Response('ok',{headers});
  if(req.method!=='POST')return respond({error:'method'},405);
  try{
    const body=await req.json();
    if(body.action==='dispatch'){
      if(!env('BIOARE_CRON_SECRET')||req.headers.get('x-cron-secret')!==env('BIOARE_CRON_SECRET'))return respond({error:'forbidden'},403);
      await db.rpc('bioare_check_alerts');
      if(!env('LINE_CHANNEL_ACCESS_TOKEN'))return respond({error:'setup'},503);
      const {data,error}=await db.rpc('bioare_claim_line');
      if(error)throw error;
      const sent=await Promise.all(data.map(async (r:{notification_id:string,recipient:string,headline:string})=>{
        try{
          const card=announcementCard({title:r.headline,body:'มีอัปเดตใหม่ในห้องเรียนของคุณ เปิด BioAre เพื่อดูรายละเอียด',actionUrl:PORTAL_DEFAULT},PORTAL_DEFAULT);
          if(!await push(r.recipient,card,r.notification_id))return 0;
          const saved=await db.from('bioare_line_delivery').update({sent_at:new Date().toISOString()}).eq('notification_id',r.notification_id);
          return saved.error?0:1;
        }catch{return 0}
      }));
      return respond({processed:sent.length,sent:sent.filter(Boolean).length});
    }
    // Public LIFF entry. Only an existing verified link can exchange a LINE identity.
    if(body.action==='config')return respond({liffId:env('LINE_LIFF_ID')});
    if(body.action==='login'){
      const line=await lineIdentity(body.idToken);
      const lookup=await db.from('bioare_line_links').select('user_id').eq('line_uid',line.sub).maybeSingle();
      if(lookup.error)throw lookup.error;
      if(!lookup.data)return respond({needsLink:true});
      const uid=lookup.data.user_id;
      const staff=await db.from('profiles').select('role').eq('id',uid).maybeSingle();
      if(staff.error||(staff.data&&!['student','member'].includes(staff.data.role)))return respond({error:'staff'},403);
      const {data:{user},error}=await db.auth.admin.getUserById(uid);
      if(error||!user?.email||!user.email_confirmed_at)return respond({error:'account'},403);
      const result=await db.auth.admin.generateLink({type:'magiclink',email:user.email});
      if(result.error||result.data.user.id!==uid)throw Error();
      return respond({token_hash:result.data.properties.hashed_token});
    }
    const bearer=req.headers.get('Authorization')||'';
    if(!bearer.startsWith('Bearer '))return respond({error:'login'},401);
    const {data:{user},error}=await db.auth.getUser(bearer.slice(7));
    if(error||!user)return respond({error:'login'},401);
    const links=()=>db.from('bioare_line_links');
    if(body.action==='unlink'){
      const {error}=await links().delete().eq('user_id',user.id);
      if(error)throw error;
      return respond({linked:false});
    }
    const {data:link,error:lookup}=await links().select('linked_at').eq('user_id',user.id).maybeSingle();
    if(lookup)throw lookup;
    if(body.action==='status'||link)return respond({linked:!!link,liffId:env('LINE_CHANNEL_ACCESS_TOKEN')&&env('LINE_LOGIN_CHANNEL_ID')?env('LINE_LIFF_ID'):''});
    if(body.action!=='link'||!env('LINE_CHANNEL_ACCESS_TOKEN'))return respond({error:'setup'},400);
    const line=await lineIdentity(body.idToken);
    const saved=await links().insert({user_id:user.id,line_uid:line.sub});
    if(saved.error)return respond({error:'link_conflict'},409);
    const card=linkCard({full_name:user.user_metadata?.full_name||'สมาชิก BioAre'},PORTAL_DEFAULT);
    const delivered=await push(line.sub,card,crypto.randomUUID()).catch(()=>false);
    return respond({linked:true,delivered});
  }catch{return respond({error:'not_available'},400)}
});
