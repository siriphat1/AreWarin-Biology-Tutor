(()=>{
 const node=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
 const input=(text,type='text')=>Object.assign(node('input'),{type,placeholder:text});
 const button=(text,onclick)=>Object.assign(node('button',text),{type:'button',onclick});
 const types={'application/pdf':'pdf','image/png':'png','image/jpeg':'jpg','image/webp':'webp'};
 function mount(host,db,demo){
  const panel=node('details'),form=node('div'),result=node('p'),items=node('div'),targets=node('div');
  panel.className='gift-desk';form.className='web-slide';result.role='status';
  panel.append(node('summary','แจกเฉพาะคอร์สหรือรายคน'),node('p','แสดงหลังเข้าสู่ระบบเท่านั้น บันทึกแยกจากหน้าเว็บไซต์ สำหรับลิงก์ภายนอกให้ตั้งสิทธิ์ที่ต้นทางด้วย'),form,items);
  host.append(panel);
  const title=input('ชื่อของแจก'),url=input('ลิงก์ HTTPS','url'),image=input('ลิงก์รูปปก HTTPS (ถ้ามี)','url'),file=input('','file');
  file.accept=Object.keys(types).join(',');title.maxLength=100;
  const kind=node('select'),mode=node('select'),code=input('รหัสบนบัตรสมาชิก'),selected=new Map();
  for(const [k,t] of [['file','ไฟล์ดาวน์โหลด'],['folder','โฟลเดอร์'],['link','ลิงก์']])kind.add(new Option(t,k));
  mode.add(new Option('เลือกคอร์ส','courses'));mode.add(new Option('เลือกรายคน','users'));
  const fileLabel=node('label','แนบไฟล์ส่วนตัวแทนลิงก์ (PDF หรือรูปภาพ ไม่เกิน 15 MB)');fileLabel.append(file);
  kind.onchange=()=>{fileLabel.hidden=kind.value!=='file';file.value='';url.disabled=false};
  file.onchange=()=>{url.disabled=!!file.files[0]};
  const list=node('div'),picked=node('div');
  function draw(){
   selected.clear();picked.replaceChildren();list.replaceChildren();result.textContent='';
   if(mode.value==='courses'){
    const courses=demo?.courses||window.state?.courses||[];
    for(const c of courses){
      const label=node('label'),tick=input('','checkbox');
      tick.onchange=()=>tick.checked?selected.set(c.id,c.name):selected.delete(c.id);
      label.append(tick,node('span',c.name));list.append(label);
    }
    if(!courses.length)list.append(node('p','ยังไม่มีรายวิชาที่เลือกได้'));
   }else{
    if(demo)code.value='BA-DEMO-005';
    const find=button('ค้นสมาชิก',async()=>{
     find.disabled=true;
     try{
      const key=code.value.trim();
      const {data,error}=await (demo?window.AreWarinAPI.sb:db).rpc('bioare_lookup17',{p_code:key});
      if(error||!data?.uid)throw Error();
      if(code.value.trim()!==key||mode.value!=='users')return;
      if(!selected.has(data.uid)){
       const tag=button(data.name+' · '+key+' ×',()=>{selected.delete(data.uid);tag.remove()});
       selected.set(data.uid,data.name);picked.append(tag);
      }
      result.textContent='ตรวจชื่อก่อนแจก กดชื่อเพื่อนำออก';code.value='';
     }catch{result.textContent='ไม่พบบัญชีที่ยืนยันแล้ว ตรวจรหัสอีกครั้ง'}finally{find.disabled=false}
    });
    list.append(code,find,picked);
   }
  }
  mode.onchange=draw;targets.append(mode,list);draw();
  async function load(){
   let rows=demo?.personal||[];
   if(!demo){
    const {data,error}=await db.from('bioare_gifts19').select('id,title,users,courses,active').order('created_at',{ascending:false});
    if(error){items.textContent='ตรวจสิทธิ์ Manager และการติดตั้ง SQL 19 ก่อนแจกแบบจำกัดสิทธิ์';return}
    rows=data;
   }
   items.replaceChildren();
   for(const row of rows.filter(r=>r.active)){
    const line=node('div');
    line.append(node('strong',row.title+' · '+(row.users.length?row.users.length+' คน':row.courses.length+' คอร์ส')),button('หยุดแจก',async ev=>{
     if(!confirm('หยุดแจก '+row.title+' หรือไม่?'))return;
     ev.currentTarget.disabled=true;
     if(demo)row.active=false;
     else{
       const {error}=await db.from('bioare_gifts19').update({active:false}).eq('id',row.id).select('id').single();
       if(error){result.textContent='หยุดแจกไม่ได้ กรุณาลองใหม่';await load();return}
     }
     await load();
    }));items.append(line);
   }
  }
  panel.ontoggle=()=>{if(panel.open)load()};
  const submit=button(demo?'ทดลองแจก':'ยืนยันแจกทันที',async()=>{
   const f=file.files[0],ext=f&&types[f.type];
   if(!title.value.trim()||!selected.size||!f&&!BioGifts.safe(url.value)||image.value&&!BioGifts.safe(image.value)){result.textContent='กรอกชื่อ เลือกผู้รับ และใส่ลิงก์ HTTPS หรือไฟล์ให้ครบ';return}
   if(f&&(!ext||!f.size||f.size>15*1024*1024)){result.textContent='เลือก PDF หรือรูปไม่เกิน 15 MB';return}
   if(!confirm('แจก '+title.value.trim()+' ให้ '+[...selected.values()].join(', ')+' ใช่ไหม?'))return;
   form.inert=true;result.textContent='กำลังบันทึก…';
   const gift={id:crypto.randomUUID(),title:title.value.trim(),kind:kind.value,url:f?null:url.value.trim(),image:image.value.trim(),courses:[],users:[],active:true};
   gift[mode.value]=[...selected.keys()];
   try{
    if(f){
     if(ext==='pdf'){if(!(await f.slice(0,5).text()).startsWith('%PDF-'))throw Error()}
     else{const bitmap=await createImageBitmap(f);bitmap.close()}
     if(demo)gift.url=URL.createObjectURL(f);
     else{
      gift.object_key=gift.id+'/gift.'+ext;
      const {error}=await db.storage.from('bioare-private-gifts').upload(gift.object_key,f,{contentType:f.type,upsert:false});
      if(error)throw error;
     }
    }
    if(demo)(demo.personal??=[]).push(gift);
    else{const {error}=await db.from('bioare_gifts19').insert(gift);if(error)throw error}
    title.value=url.value=image.value=file.value='';url.disabled=false;draw();result.textContent=demo?'แจกในตัวอย่างแล้ว':'แจกเรียบร้อยแล้ว';await load();
   }catch{result.textContent='ยังแจกไม่สำเร็จ ตรวจไฟล์ สิทธิ์และการติดตั้ง SQL 19'}finally{form.inert=false}
  });
  form.append(title,kind,url,fileLabel,image,targets,submit,result);
  list.className='gift-targets';
 }
 window.GiftDesk={mount};
})();
