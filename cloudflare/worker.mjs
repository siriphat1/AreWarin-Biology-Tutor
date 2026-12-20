import {notifyClass} from './notify-class.mjs';
// Standalone service on the same D1 binding. No change to the original Notify Worker.
const reply=(obj,status=200)=>Response.json(obj,{status,headers:{'Cache-Control':'no-store'}});
export default {
  async fetch(request,env){
    const u=new URL(request.url);
    if(request.method==='GET'&&/^\/images\/[\da-f-]{36}\.(jpg|png|webp)$/.test(u.pathname)&&env.MEDIA){
      const file=await env.MEDIA.get(u.pathname.slice(1));
      if(!file)return new Response(null,{status:404});
      const headers=new Headers({'Cache-Control':'public,max-age=31536000,immutable','X-Content-Type-Options':'nosniff'});
      file.writeHttpMetadata(headers);
      headers.set('etag',file.httpEtag);
      return new Response(file.body,{headers});
    }
    if(!env.BIOARE_EDGE_SECRET||request.method!=='POST'||request.headers.get('authorization')!=='Bearer '+env.BIOARE_EDGE_SECRET)return reply({error:'denied'},403);
    if(u.pathname==='/classphere'){
      try{return reply(await notifyClass(env.DB,env.BIOARE_NOTIFY_ORG_ID,await request.json()))}
      catch(e){return reply({error:/^[ก-๙]/.test(e.message)?e.message:'ตรวจสอบ D1 และการตั้งค่า Notify'},400)}
    }
    if(u.pathname==='/upload'){
      if(!env.MEDIA)return reply({error:'no R2'},503);
      const type=request.headers.get('content-type'),ext={'image/png':'png','image/jpeg':'jpg','image/webp':'webp'}[type];
      if(!ext||Number(request.headers.get('content-length'))>3400000)return reply({error:'image'},400);
      const bytes=await request.arrayBuffer();
      if(!bytes.byteLength||bytes.byteLength>3400000)return reply({error:'size'},400);
      const key='images/'+crypto.randomUUID()+'.'+ext;
      await env.MEDIA.put(key,bytes,{httpMetadata:{contentType:type}});
      return reply({url:u.origin+'/'+key});
    }
    const now=Math.floor(Date.now()/1000);
    const day='d'+Math.floor((now+25200)/86400);
    if(u.pathname==='/status'){
      const row=await env.DB.prepare('SELECT uses FROM bioare_mito_meter WHERE id=?').bind(day).first();
      return reply({used:row?.uses||0,r2:!!env.MEDIA});
    }
    if(u.pathname!=='/allow')return reply({},404);
    const {bucket,limit}=await request.json();
    if(!/^[a-f0-9]{64}$/.test(bucket)||!Number.isInteger(limit)||limit<1||limit>10000)return reply({},400);
    const meter=(id,cap,life)=>env.DB.prepare(
      'INSERT INTO bioare_mito_meter(id,uses,expires) VALUES (?,1,?) ON CONFLICT(id) DO UPDATE SET uses=uses+1 WHERE uses<? RETURNING uses'
    ).bind(id,now+life,cap).first();
    if(!await meter(bucket,8,120))return reply({ok:false});
    return reply({ok:!!await meter(day,limit,172800)});
  },
  async scheduled(_event,env){
    await env.DB.prepare('DELETE FROM bioare_mito_meter WHERE expires < ?').bind(Math.floor(Date.now()/1000)).run();
  }
};
