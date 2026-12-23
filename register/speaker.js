(()=>{
const $=k=>document.getElementById(k),f=$('talk'),v=f.elements,parts=[...f.querySelectorAll('fieldset')];
let page=0,sending=false,payload;
v.day.min=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Bangkok'});
function draw(){
 parts.forEach((p,i)=>{p.hidden=p.disabled=i!==page});
 document.querySelectorAll('li').forEach((b,i)=>b.classList.toggle('here',page===i));
 $('prev').hidden=!page;$('problem').textContent='';$('next').textContent=['ถัดไป →','ตรวจทาน →','ส่งคำเชิญ →'][page];
 if(page===2){
   payload={};$('review').replaceChildren();
   for(const field of f.querySelectorAll('input,textarea,select')){
     const value=field.type==='checkbox'?field.checked:field.value.trim();payload[field.name]=value;
     const title=document.createElement('dt'),detail=document.createElement('dd');title.textContent=field.parentNode.firstChild.textContent.trim()||'ขอใบเสนอราคา';detail.textContent=typeof value==='boolean'?(value?'ต้องการ':'ไม่ต้องการ'):value||'—';$('review').append(title,detail);
   }
   payload.datetime=payload.day+' · '+payload.start+' – '+payload.end+' น. (ไทย)';payload.location=payload.mode+' · '+payload.location;
 }
}
$('prev').onclick=()=>{if(!sending){page--;draw();$('request').scrollIntoView()}};
f.onsubmit=async e=>{
 e.preventDefault();if(sending)return;
 if(page===0&&(v.end.value<=v.start.value||Date.parse(v.day.value+'T'+v.start.value+':00+07:00')<=Date.now()))return $('problem').textContent='เลือกเวลาเริ่มในอนาคตและเวลาสิ้นสุดหลังเริ่มกิจกรรม';
 for(const i of parts[page].querySelectorAll('[required]'))if(!i.value.trim()){i.focus();return $('problem').textContent='กรอกข้อมูลให้ครบก่อนดำเนินการ'}
 if(page===1&&!/^\d{9,12}$/.test(v.phone.value.replace(/\D/g,'')))return $('problem').textContent='กรุณาตรวจสอบเบอร์โทรศัพท์';
 if(page<2){page++;draw();$('request').scrollIntoView();return}
 sending=$('next').disabled=$('prev').disabled=true;
 try{
   let result=null;
   const sb=window.AreWarinAPI?.sb;
   if(sb?.functions?.invoke){
     const r1=await sb.functions.invoke('create-speaker-request',{body:payload}).catch(()=>({error:true}));
     if(!r1.error&&r1.data?.success)result=r1.data;
     else{
       const r2=await sb.functions.invoke('create-enrollment',{body:{...payload,action:'speaker_request'}}).catch(()=>({error:true}));
       if(!r2.error&&r2.data?.success)result=r2.data;
     }
   }
   if(!result?.success&&window.AreWarinAPI?.submitSpeakerRequest){
     result=await window.AreWarinAPI.submitSpeakerRequest(payload);
   }
   if(!result?.success)throw Error();
   $('request').hidden=true;$('received').hidden=false;$('received').scrollIntoView();
 }catch{$('problem').textContent='ยังยืนยันการรับคำขอไม่ได้ โปรดติดต่อ 080-508-5157 เพื่อตรวจสอบก่อนส่งอีกครั้ง'}
 finally{sending=$('next').disabled=$('prev').disabled=false}
};draw();
})();
