(()=>{
 const packages=[
  ['hourly','รายชั่วโมง','COURSE_HOURLY',200,250,20],['pack10','10 ชั่วโมง','COURSE_10H',1650,2500,200],
  ['pack20','20 ชั่วโมง','COURSE_20H',3200,4500,500],['monthly','30 ชั่วโมง','COURSE_30H',4900,6500,700],['yearly','รายปี','COURSE_YEARLY',19900,25900,3000]
 ];
 const resolve=(code,base,custom,group=false)=>Math.max(0,Number(custom??base)-(group?packages.find(x=>x[0]===code)[5]:0));
 const base=(code,uni)=>packages.find(x=>x[0]===code)[uni?4:3];
 const rulesReady=value=>[true,'true','READY'].includes(value);
 const openToday=offer=>{
   const today=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Bangkok'});
   return offer.status==='open'&&offer.enrollment_open&&(!offer.starts_on||offer.starts_on<=today)&&(!offer.ends_on||offer.ends_on>=today);
 };
 const format=v=>v.toLocaleString('th-TH',{maximumFractionDigits:2});
 let priceData;
 function list(course,group=false){
   if(!priceData||!course)return [];
   const {prices,rules,config}=priceData;
   return packages.flatMap(([code,label,key])=>{
     const rule=rules.find(r=>r.course_id===course.id&&r.package_code===code);
     const amount=prices.find(r=>r.package_code===code&&r.tier===(course.is_university?'university':'standard'))?.amount;
     if(config[key]==='CLOSE'||rule?.enabled===false||amount==null)return [];
     const value=resolve(code,amount,rule?.custom_price,group);
     return Number.isFinite(value)?[{code,label,value}]:[];
   });
 }
 async function load(query){
   const [prices,config]=await Promise.all([query('course_prices?select=tier,package_code,amount&active=eq.true'),window.AreWarinAPI.getAppConfig()]);
   const rules=rulesReady(config.COURSE_RULES_READY)?await query('course_package_rules?select=course_id,package_code,enabled,custom_price'):[];
   priceData={prices,rules,config};
 }
 let focusCourse=()=>{};
 function guide(courses,offers,types={individual:true,group:true}){
   const section=document.getElementById('tuition'),scope=section.querySelector('.fee-scope');
   const ids=new Set(offers.filter(openToday).map(o=>o.course_id));
   const live=courses.filter(c=>c.active!==false&&c.tutors?.active!==false&&ids.has(c.id)&&list(c).length)
     .sort((a,b)=>Number(!!a.is_university)-Number(!!b.is_university)||a.name.localeCompare(b.name,'th'));
   const notice=section.querySelector('.fee-state');
   if(!live.length){notice.textContent='ขณะนี้ยังไม่มีรอบที่เปิดรับสมัคร';return}
   const buttons=section.querySelectorAll('.fee-mode button');
   const parts=section.querySelector('.fee-parts');
   const hourly=section.querySelector('.per-hour'),pack=section.querySelector('.per-course');
   const cta=section.querySelector('.fee-join');
   let group=!types.individual,selected=null;buttons.forEach((b,i)=>b.hidden=i?!types.group:!types.individual);
   const reset=scope.querySelector('button');
   function draw(){
     const buckets=new Map();
     for(const course of selected?[selected]:live){
       for(const r of list(course,group)){
         const item=buckets.get(r.code);
         if(!item)buckets.set(r.code,{...r,max:r.value});
         else {item.value=Math.min(item.value,r.value);item.max=Math.max(item.max,r.value)}
       }
     }
     const rates=packages.map(([code])=>buckets.get(code)).filter(Boolean);
     const rate=buckets.get('hourly'),bundles=rates.filter(r=>r.code!=='hourly');
     const varies=rates.some(r=>r.value!==r.max);
     scope.querySelector('strong').textContent=selected?selected.name:'เรียนสดออนไลน์';
     reset.hidden=!selected;
     buttons.forEach((b,i)=>b.setAttribute('aria-pressed',!!i===group));
     hourly.hidden=!rate;pack.hidden=!bundles.length;parts.classList.toggle('solo',!rate||!bundles.length);
     if(rate){
       hourly.querySelector('strong').textContent=format(rate.value);
       hourly.querySelector('h3').lastChild.textContent=rate.value===rate.max?'รายชั่วโมง':'รายชั่วโมง · เริ่มต้น';
     }
     const cards=pack.querySelector('.bundle-grid');
     cards.replaceChildren(...bundles.map(r=>{
       const tile=document.createElement('div'),title=document.createElement('div'),price=document.createElement('div');
       const unit=document.createElement('small'),note=document.createElement('small'),art=document.createElement('span');
       const hours={pack10:10,pack20:20,monthly:30}[r.code];
       tile.className='fee-tile '+r.code;
       art.className='fee-art';art.setAttribute('aria-hidden','true');
       if(hours){
         for(let i=0;i<hours/10;i++)art.append(document.createElement('i'));
       }else{
         art.innerHTML='<svg viewBox="0 0 32 32"><path d="M4 10l6.8 5.2L16 6l5.2 9.2L28 10l-3.4 14H7.4z"/><path d="M9 27h14"/></svg>';
       }
       title.className='tile-name';title.textContent=r.label+(r.value===r.max?'':' · เริ่มต้น');
       if(r.value!==r.max)art.hidden=true;
       price.className='tile-amount';price.textContent=format(r.value);unit.textContent='บาท';price.append(unit);
       note.textContent=hours?'เฉลี่ย '+format(r.value/hours)+' ฿/ชม.':'ไม่จำกัดชั่วโมง';
       tile.append(art,title,price,note);return tile;
     }));
     const params=new URLSearchParams({return:'enroll'});
     if(selected){params.set('course',selected.id);params.set('title',selected.name)}
     cta.href='./register/index.html?'+params;
     cta.firstChild.textContent=selected?'สมัครเรียนคอร์สนี้ ':'ดูคอร์สที่เปิดสอน ';
     section.querySelector('.fee-note').textContent=(group?'ราคาต่อคนสำหรับกลุ่มที่จัดเอง':'ราคาเรียนเดี่ยว')+' ก่อนใช้โปรโมชัน'+(varies?' · ราคาแตกต่างตามวิชา':'');
   }
   focusCourse=id=>{selected=live.find(c=>c.id===id)||null;draw()};
   reset.onclick=()=>focusCourse(null);
   buttons.forEach((btn,i)=>btn.onclick=()=>{group=!!i;draw()});
   notice.hidden=true;section.querySelector('.fee-content').hidden=false;draw();
 }
 window.BioPrices={guide,load,list,resolve,base,rulesReady,openToday,focusCourse:id=>focusCourse(id)};
})();
window.BioAdmissions=(()=>{
  const modes=config=>({
    individual:config.BIOARE_INDIVIDUAL!=='CLOSE',group:config.BIOARE_GROUP!=='CLOSE'
  });
  async function load(query){
    const [config,cats,rels]=await Promise.all([
      window.AreWarinAPI.getAppConfig(),
      query('subject_categories?select=id,active&active=eq.true'),
      query('course_categories?select=course_id,category_id')
    ]);
    const active=new Set(cats.map(c=>String(c.id))),map=new Map();
    for(const r of rels){
      const id=String(r.course_id);if(!map.has(id))map.set(id,[]);
      if(active.has(String(r.category_id)))map.get(id).push(r.category_id);
    }
    const types=modes(config);
    const accepts=c=>(types.individual||types.group)&&config[(c.course_type||c.type)==='exam'?'BIOARE_EXAM':'BIOARE_CONTENT']!=='CLOSE'&&
      (!map.size||!!map.get(String(c.id))?.length);
    return {config,types,map,accepts};
  }
  return {load,modes};
})();
