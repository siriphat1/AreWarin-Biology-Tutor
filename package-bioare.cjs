// Run from the source repository, never from the public directory.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const root=__dirname;
const out=path.join(root,'..','BioAre-Release-'+new Date().toISOString().slice(0,19).replace(/\D/g,''));
const app=path.join(out,'VERCEL'),web=path.join(app,'public');
fs.mkdirSync(out);fs.mkdirSync(web,{recursive:true});
const pages=new Set(['AreWarin','Form','Notify','finance','js','legacy-register','legacy-students','library','manager','parent','register','reviews','student','templates','tutor-apply','tutor-os','website']);
const publicFiles=new Set(['index.html','config.js','supabase-bridge.js','theme-v15.5.css']);
const copy=(src,dest)=>{
  fs.mkdirSync(path.dirname(dest),{recursive:true});
  fs.copyFileSync(path.join(root,src),dest,fs.constants.COPYFILE_EXCL);
};
let count=0;
for(const pathName of fs.readdirSync(root,{recursive:true})){
  const name=pathName.split(path.sep).join('/');
  if(!fs.lstatSync(path.join(root,name)).isFile())continue;
  if(!publicFiles.has(name)){
    if(!pages.has(name.split('/')[0]))continue;
    if(!/\.(?:html|js|css|svg|jpg|webp|png|woff2|ttf|webmanifest|xlsx)$|(?:OFL|LICENSE)\.txt$/i.test(name))continue;
    if(/(?:^|\/)(?:supabase\/|database\/|node_modules\/|\.git|\.env|.*\.before-|project-[a-z]+\.svg)|^website\/assets\/.*\.png$/i.test(name))continue;
  }
  if(/\.(js|html)$/i.test(name)&&/sb_secret_[a-zA-Z0-9_-]{12,}|BEGIN PRIVATE KEY|sk_live_[a-zA-Z0-9]{12,}/.test(fs.readFileSync(path.join(root,name),'utf8')))throw Error('Inspect '+name);
  copy(name,path.join(web,name));count++;
}
for(const file of ['index.html','Form/index.html','Form/manager.html','Notify/index.html','Notify/calendar.js','register/supabase.min.js','AreWarin/index.html','AreWarin/work/project.html','register/index.html','student/index.html','manager/index.html','config.js']){
  if(!fs.existsSync(path.join(web,file)))throw Error('Missing '+file);
}
for(const [index,file] of ['BIOARE_MEMBERSHIP.sql','BIOARE_STUDIO.sql','BIOARE_NOTIFY.sql','BIOARE_MITO.sql'].entries())copy('supabase/'+file,path.join(out,'SQL','0'+(index+1)+'_'+file));
copy('Form/database/install.sql',path.join(out,'SQL','05_FORM_IF_MISSING.sql'));
copy('supabase/BIOARE_CLASSPHERE.sql',path.join(out,'SQL','06_BIOARE_CLASSPHERE.sql'));
copy('supabase/BIOARE_CHECK.sql',path.join(out,'SQL','00_CHECK.sql'));
copy('supabase/BIOARE_UNIFIED.sql',path.join(out,'SQL','07_BIOARE_UNIFIED.sql'));
copy('supabase/08_STANDARD_HOURLY.sql',path.join(out,'SQL','08_STANDARD_HOURLY.sql'));
copy('PRICES-TH.txt',path.join(out,'PRICES-TH.txt'));
for(const name of ['get-receipt','bioare-notify','create-enrollment']){
 for(const file of fs.readdirSync('supabase/functions/'+name).filter(x=>/\.(ts|js)$/.test(x)))copy('supabase/functions/'+name+'/'+file,path.join(out,'SUPABASE','functions',name,file));
}
for(const file of ['notify-class.mjs','bioare.sql','worker.mjs','wrangler.jsonc','with-r2.jsonc'])copy('cloudflare/'+file,path.join(out,'CLOUDFLARE',file));
copy('VERCEL-TH.md',path.join(out,'README-TH.md'));
require('./vercel-src/adapter.cjs')(app);
const previous=path.join(root,'..','BioAre-Release-20261220074601','GITHUB-PAGES');
const patch=fs.readdirSync(web,{recursive:true}).filter(rel=>{
 const src=path.join(web,rel),old=path.join(previous,rel);
 return fs.statSync(src).isFile()&&(!fs.existsSync(old)||!fs.readFileSync(old).equals(fs.readFileSync(src)));
});
for(const rel of patch){
 if(!fs.existsSync(path.join(web,rel)))throw Error('Missing Classphere dependency '+rel);
 copy(rel,path.join(out,'UPDATE-CLASSPHERE',rel));
}
const version7=path.join(root,'..','BioAre-Release-20261220125733','GITHUB-PAGES');
for(const rel of fs.readdirSync(web,{recursive:true})){
 const src=path.join(web,rel),old=path.join(version7,rel);
 if(fs.statSync(src).isFile()&&(!fs.existsSync(old)||!fs.readFileSync(old).equals(fs.readFileSync(src))))copy(rel,path.join(out,'UPDATE-PRICES',rel));
}
const version8=path.join(root,'..','BioAre-Release-20261220130708','GITHUB-PAGES');
for(const rel of fs.readdirSync(web,{recursive:true})){
 const src=path.join(web,rel),old=path.join(version8,rel);
 if(fs.statSync(src).isFile()&&(!fs.existsSync(old)||!fs.readFileSync(old).equals(fs.readFileSync(src))))copy(rel,path.join(out,'UPDATE-COURSES',rel));
}
copy('CLASSPHERE-TH.txt',path.join(out,'CLASSPHERE-TH.txt'));
const pagesRoot=path.join(out,'GITHUB-PAGES');
fs.cpSync(web,pagesRoot,{recursive:true,errorOnExist:true,force:false});
copy('CNAME',path.join(pagesRoot,'CNAME'));
fs.writeFileSync(path.join(pagesRoot,'.nojekyll'),'');
execFileSync('tar',['-a','-cf',path.join(out,'BioAre-GitHub-Pages.zip'),'-C',pagesRoot,'.']);
fs.writeFileSync(path.join(out,'START-GITHUB-TH.txt'),[
  'เว็บไซต์ bioare.online บน GitHub Pages',
  'ใช้ไฟล์และโฟลเดอร์ทั้งหมดภายใน GITHUB-PAGES วางทับที่ระดับเดียวกับ index.html เดิม รักษา CNAME และ .nojekyll ไว้',
  'เมื่อใช้ GitHub Desktop ให้วางทับในโฟลเดอร์ของ repository ที่เผยแพร่เว็บ แล้ว Commit และ Push ไป branch ที่ใช้สำหรับ Pages',
  'อย่าอัปโหลดโฟลเดอร์ SQL, CLOUDFLARE หรือ VERCEL ไปในเว็บ GitHub Pages ตรวจ SQL 06 และ 07 ตาม CLASSPHERE-TH.txt สำหรับระบบลงเวลา',
  'หลัง deploy เปิด https://bioare.online/manager/index.html?section=feedback หรือ https://bioare.online/Form/manager.html?v=feedback-20261220-2',
  'แบบประเมินสำหรับผู้เรียน https://bioare.online/Form/index.html',
  'ชุดนี้เป็นเว็บ static ส่วน API สำหรับ Gemini และ LINE ใช้ชุด VERCEL เมื่อพร้อมย้ายโฮสต์ ตาม README-TH.md'
].join('\r\n'));
execFileSync('tar',['-a','-cf',path.join(out,'BioAre-Vercel.zip'),'-C',app,'.']);
console.log(out,count,'web files, zip',fs.statSync(path.join(out,'BioAre-Vercel.zip')).size);

// GitHub web upload: preserve relative paths and keep the two manager modules together.
const batches=['01-Manager-Form','02-Website','03-Extras'];
const urgent=new Set(['Form','manager','js','register','Notify','config.js','supabase-bridge.js','theme-v15.5.css','templates']);
const stage=path.join(out,'GITHUB-SPLIT');
const originals=fs.readdirSync(pagesRoot,{recursive:true}).filter(f=>fs.statSync(path.join(pagesRoot,f)).isFile());
const counts=[0,0,0];
for(const rel of originals){
  let index=urgent.has(rel.split(path.sep)[0])?0:1;
  if(counts[index]>=85)index=2;
  if(++counts[index]>99)throw Error('Review GitHub upload groups before publishing');
  const dest=path.join(stage,batches[index],rel);
  fs.mkdirSync(path.dirname(dest),{recursive:true});
  fs.copyFileSync(path.join(pagesRoot,rel),dest,fs.constants.COPYFILE_EXCL);
}
const checked=new Set();
for(const name of batches){
  const dir=path.join(stage,name);
  for(const rel of fs.readdirSync(dir,{recursive:true})){
    const f=path.join(dir,rel);
    if(!fs.statSync(f).isFile())continue;
    if(checked.has(rel)||!fs.readFileSync(f).equals(fs.readFileSync(path.join(pagesRoot,rel))))throw Error('Duplicate or changed '+rel);
    checked.add(rel);
  }
}
if(checked.size!==originals.length)throw Error('Incomplete upload');
console.log('Verified',counts,checked.size);
fs.writeFileSync(path.join(out,'GITHUB-SPLIT-TH.txt'),[
  'อัปโหลดจากหน้าแรกของ Repository บน GitHub ใน branch ที่ใช้เผยแพร่เว็บ',
  ...batches.map((name,i)=>'รอบที่ '+(i+1)+' เปิด GITHUB-SPLIT/'+name+' ('+counts[i]+' ไฟล์) เลือกทุกอย่างข้างใน ลากไปที่ Add file → Upload files แล้วกด Commit changes'),
  'เริ่มแต่ละรอบที่ระดับเดียวกับ index.html เดิม อย่าลากโฟลเดอร์ 01, 02 หรือ 03 ทับลงไป และไม่ต้องอัปโหลด ZIP',
  'ตรวจหลังอัปโหลด https://bioare.online/Form/manager.html?v=feedback-20261220-2'
].join('\r\n'));
