(()=>{
'use strict';
const course='วิทยากรติวชีววิทยา';
const name=s=>String(s||'').trim().replace(/\s+/g,' ');
const key=s=>name(s).normalize('NFKC').toLowerCase().replace(/^(โรงเรียน|ร\.ร\.|รร\.)\s*/,'').replace(/\s/g,'');
function randomize(rows){
 const a=rows.slice();
 for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a;
}
function mix(rows,previous){
 const groups=new Map();
 for(const row of rows){
   const school=key(row.school);
   if(!groups.has(school))groups.set(school,[]);
   groups.get(school).push(row);
 }
 let queues=Array.from(groups.values(),randomize);
 const result=[];
 while(queues.length){
   queues=randomize(queues);
   const last=result.at(-1)||previous;
   if(queues.length>1&&last&&key(queues[0].at(-1).school)===key(last.school))[queues[0],queues[1]]=[queues[1],queues[0]];
   if(queues.length===1){
     if(!result.length&&previous===queues[0].at(-1)&&queues[0].length>1)queues[0].unshift(queues[0].pop());
     while(queues[0].length)result.push(queues[0].pop());
     break;
   }
   for(const q of queues)result.push(q.pop());
   queues=queues.filter(q=>q.length);
 }
 return result;
}
async function pages(path){
 const cfg=window.AREWARIN_CONFIG,list=[],size=250;
 const signal=AbortSignal.timeout(14000);
 for(;;){
  const response=await fetch(cfg.SUPABASE_URL+'/rest/v1/'+path+'&limit='+size+'&offset='+list.length,{headers:{apikey:cfg.SUPABASE_ANON_KEY},signal,cache:'no-store'});
  if(!response.ok)throw Error('review source');
  const values=await response.json();
  if(!Array.isArray(values))throw Error('review response');
  list.push(...values);
  if(values.length<size)break;
 }
 return list;
}
async function load(){
 const [main,wall]=await Promise.allSettled([
  pages('reviews?select=student_name,school,course_name,review_text,rating,image_url,featured&active=eq.true&order=id.asc'),
  pages('rpc/bioare_public_school_reviews?select=school,review_text')
 ]);
 if(main.status==='rejected'&&!wall.value?.length)throw Error('reviews unavailable');
 const seen=new Set(),names=new Map(),all=[];
 for(const r of [...(main.value||[]),...(wall.value||[]).map(r=>({...r,student_name:'ผู้เข้าร่วมการบรรยาย',course_name:course,visit:true}))]){
   if(!r.review_text?.trim())continue;
   const id=key(r.school),fingerprint=id+'|'+r.review_text.trim().replace(/\s+/g,' ');
   if(seen.has(fingerprint))continue;
   seen.add(fingerprint);
   if(!names.has(id))names.set(id,name(r.school));
   all.push({...r,course_name:name(r.course_name),school:names.get(id)});
 }
 return mix(all);
}
window.BioVoices={load,mix};
})();