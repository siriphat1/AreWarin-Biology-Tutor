// Compile the shared Notify handler for the existing Vercel project.
const {readFileSync,writeFileSync,copyFileSync,mkdirSync}=require('node:fs');
const {join}=require('node:path');
module.exports=dest=>{
  const dir=join(__dirname,'../supabase/functions/bioare-notify');
  const read=file=>readFileSync(join(dir,file),'utf8');
  mkdirSync(join(dest,'api'),{recursive:true});
  copyFileSync(join(__dirname,'api/mito.js'),join(dest,'api/mito.js'));
  copyFileSync(join(__dirname,'api/cloud.js'),join(dest,'api/cloud.js'));
  copyFileSync(join(__dirname,'api/classphere.js'),join(dest,'api/classphere.js'));
  const env=`'use strict';
const {createClient}=require('@supabase/supabase-js');
const vars={...process.env,
  SUPABASE_URL:(process.env.BIOARE_SUPABASE_URL||process.env.SUPABASE_URL||'').replace(/\\/$/,''),
  SUPABASE_SERVICE_ROLE_KEY:process.env.BIOARE_SUPABASE_SERVICE_ROLE_KEY||process.env.SUPABASE_SECRET_KEY||process.env.SUPABASE_SERVICE_ROLE_KEY,
  LINE_LIFF_ID:process.env.LINE_LIFF_ID||'2012751475-thGKAhuL',
  BIOARE_CRON_SECRET:process.env.BIOARE_CRON_SECRET||process.env.CRON_SECRET
};
let handler;
const Deno={env:{get:name=>vars[name]},serve:fn=>{handler=fn}};
`;
  const source=read('flex.js').split('export {')[0]+read('identity.js').replace('export ','')+
    require('node:module').stripTypeScriptTypes(read('index.ts')).replace(/^import .*/gm,'').replace("const db=createClient(","const db=vars.SUPABASE_URL==='https://ihmiqtwclnqrezsnswfz.supabase.co'&&vars.SUPABASE_SERVICE_ROLE_KEY&&createClient(");
  const bridge=`
module.exports=async function(req,res){
  res.setHeader('Cache-Control','private, no-store');
  if(req.method!=='POST')return res.status(405).end();
  if(vars.SUPABASE_URL!=='https://ihmiqtwclnqrezsnswfz.supabase.co'||!vars.SUPABASE_SERVICE_ROLE_KEY)return res.status(503).json({error:'Check BioAre Supabase project'});
  const headers={'Content-Type':'application/json','Authorization':req.headers.authorization||'','x-cron-secret':req.headers['x-cron-secret']||''};
  const response=await handler(new Request('https://bioare.online/api/bioare-notify',{method:'POST',headers,body:JSON.stringify(req.body||{})}));
  res.status(response.status).json(await response.json());
};`;
  writeFileSync(join(dest,'api/bioare-notify.js'),env+source+bridge);
  writeFileSync(join(dest,'api/line-cron.js'),`const notify=require('./bioare-notify.js');
${readFileSync(join(__dirname,'refresh-notify.js'),'utf8')}
module.exports=async function(req,res){
  const secret=process.env.BIOARE_CRON_SECRET||process.env.CRON_SECRET;
  if(!secret||req.headers.authorization!=='Bearer '+secret)return res.status(403).end();
  try{await refreshNotify()}catch{console.warn('Notify sync skipped')}
  return notify({method:'POST',body:{action:'dispatch'},headers:{'x-cron-secret':secret}},res);
};`);
  writeFileSync(join(dest,'package.json'),JSON.stringify({
    name:'bioare',private:true,engines:{node:'>=22'},dependencies:{'@supabase/supabase-js':'^2.49.0'}
  },null,2));
  writeFileSync(join(dest,'vercel.json'),JSON.stringify({
    framework:null,outputDirectory:'public',regions:['sin1'],
    redirects:[['/manager.html','/manager/index.html'],['/student.html','/register/index.html?view=login'],['/admin','/manager/index.html'],['/teacher','/tutor-os/index.html']].map(([source,destination])=>({source,destination,permanent:false})),
    headers:[{source:'/api/(.*)',headers:[{key:'Cache-Control',value:'no-store'}]}]
  },null,2));
};
