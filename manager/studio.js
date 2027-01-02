(()=>{
  'use strict';
  const byId=id=>document.getElementById(id);
  const client=window.AreWarinAPI?.sb;
  const editor=byId('studioFields'),status=byId('studioNotice');
  const save=byId('studioSave');
  let draft,revision=null,changed=false,pane='intro',loading=false;
  const node=(tag,text,cls)=>{
    const el=document.createElement(tag);
    if(text!==undefined)el.textContent=text;
    if(cls)el.className=cls;
    return el;
  };
  const action=(label,handler)=>{
    const el=node('button',label);
    el.type='button';
    el.onclick=handler;
    return el;
  };
  const demo=window.BioDemo;
  const giftsTab=action('ของแจก',()=>{});
  giftsTab.dataset.pane='gifts';
  const newsTab=action('ข่าว Instagram',()=>{});
  newsTab.dataset.pane='mitoNews';
  byId('studioTabs').append(giftsTab,newsTab);
  const holidayTab=action('วันหยุด',()=>{});
  holidayTab.dataset.pane='holidays';
  const atmosTab=action('บรรยากาศการสอน',()=>{});
  atmosTab.dataset.pane='atmosphere';
  const bannersBtn=byId('studioTabs').querySelector('[data-pane="banners"]');
  if(bannersBtn)bannersBtn.after(atmosTab);else byId('studioTabs').append(atmosTab);
  byId('studioTabs').append(holidayTab);
  const sampleDays=[];
  function holidayEditor(){
    const today=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Bangkok'});
    const format=d=>new Date(d+'T12:00:00+07:00').toLocaleDateString('th-TH',{dateStyle:'medium',timeZone:'Asia/Bangkok'});
    const fields=node('div',undefined,'web-slide'),list=node('div'),feedback=node('p');
    feedback.role='status';
    const field=(label,tag='input',type='text')=>{
      const l=node('label',label),f=node(tag);if(tag==='input')f.type=type;l.append(f);fields.append(l);return f;
    };
    const name=field('ชื่อวันหยุด'),start=field('วันเริ่มหยุด','input','date'),end=field('วันสุดท้าย (เว้นว่างถ้าหยุดวันเดียว)','input','date');
    const lead=field('แจ้งนักเรียนเวลา 08.00 น. ตามเวลาไทย','select'),note=field('ข้อความถึงนักเรียน','textarea');
    name.placeholder='เช่น วันหยุดปีใหม่';name.maxLength=75;name.required=true;start.required=true;
    start.min=end.min=today;start.onchange=()=>{end.min=start.value||today;if(end.value<start.value)end.value=''};
    for(const days of [0,1,3,7,14])lead.add(new Option(days?'ล่วงหน้า '+days+' วัน':'เช้าวันหยุด',days));
    lead.value='1';note.maxLength=180;note.placeholder='เช่น กลับมาเรียนตามปกติวันจันทร์ พักผ่อนให้เต็มที่นะ';
    const preview=byId('webSample'),panel=node('div');
    panel.style.cssText='border-radius:22px;overflow:hidden;background:white;color:#25324a;box-shadow:0 8px 24px #2e455612;max-width:340px;margin:auto';
    const art=node('img');art.src=window.holidayArt20||'../Notify/mito19/holiday.jpg';art.alt='น้องไมโทแจ้งวันหยุด';art.style.width='100%';
    const copy=node('div');copy.style.cssText='display:grid;gap:12px;padding:0 18px 18px;overflow-wrap:anywhere';
    panel.append(art,copy);preview.replaceChildren(panel);
    const dates=(a,b)=>a?format(a)+(b&&b!==a?' – '+format(b):''):'เลือกวันที่หยุด';
    function draw(){
      const range=node('strong',dates(start.value,end.value));
      range.style.cssText='background:#e5f8fa;color:#12697b;padding:15px;border-radius:14px';
      copy.replaceChildren(node('h3',name.value.trim()||'วันหยุดของ BioAre'),range,node('p',note.value.trim()||'งดเรียนในช่วงนี้'));
    }
    fields.oninput=draw;draw();
    const reload=async()=>{
      const {data,error}=demo?{data:sampleDays}:await client.from('bioare_holidays20').select('*').eq('active',true).gte('ends',today).order('starts');
      list.replaceChildren();
      if(error){list.append(node('p','โหลดวันหยุดไม่ได้ ตรวจสิทธิ์ Manager และ BIOARE_20.sql'));return}
      if(!data.length)list.append(node('p','ยังไม่มีวันหยุดที่กำลังจะถึง'));
      for(const h of data){
        const row=node('div',undefined,'web-slide');
        const cancel=action('ยกเลิกประกาศ',async()=>{
          if(!confirm('หยุดการแจ้งเตือนรายการนี้หรือไม่? ข้อความที่ส่งถึงนักเรียนแล้วจะยังอยู่ใน LINE'))return;
          cancel.disabled=true;
          if(demo)sampleDays.splice(sampleDays.indexOf(h),1);
          else{
            const {error}=await client.from('bioare_holidays20').update({active:false}).eq('id',h.id).select('id').single();
            if(error){feedback.textContent='ยกเลิกไม่ได้ กรุณาลองอีกครั้ง';cancel.disabled=false;return}
          }
          feedback.textContent='ยกเลิกประกาศแล้ว';await reload();
        });
        row.append(node('strong',h.title),node('p',dates(h.starts,h.ends)+' · '+(h.lead_days?'เตือนล่วงหน้า '+h.lead_days+' วัน':'เตือนเช้าวันหยุด')),node('p',h.note),cancel);list.append(row);
      }
    };
    const add=action(demo?'ทดลองตั้งวันหยุด':'บันทึกและตั้งเวลาแจ้งเตือน',async()=>{
      name.value=name.value.trim();
      if(![name,start,end,note].every(x=>x.reportValidity()))return;
      const leadVal=Math.max(0,Math.min(365,parseInt(lead.value,10)||0));
      const h={title:name.value,starts:start.value,ends:end.value||start.value,note:note.value.trim(),lead_days:leadVal};
      if(!demo&&!confirm('แจ้งนักเรียนทุกคนเรื่อง '+h.title+' ตามเวลาที่ตั้งไว้หรือไม่? หากถึงเวลาแล้ว ระบบจะส่งในรอบถัดไป'))return;
      add.disabled=true;
      try{
        if(demo)sampleDays.push(h);
        else{
          const {error}=await client.from('bioare_holidays20').insert(h);
          if(error)throw error;
        }
        feedback.textContent=demo?'บันทึกในเดโมแล้ว ไม่มีการส่งจริง':'บันทึกวันหยุดแล้ว';
        name.value=start.value=end.value=note.value='';end.min=today;draw();await reload();
      }catch(e){feedback.textContent=e.code==='23505'?'มีวันหยุดนี้แล้ว':'บันทึกไม่ได้ ตรวจการเชื่อมต่อและสิทธิ์ Manager'}finally{add.disabled=false}
    });
    fields.append(add,feedback);
    editor.append(node('h2','วันหยุดและการแจ้งเตือน'),node('p','แจ้งครั้งเดียวในกล่องข่าวนักเรียนทุกคน และทาง LINE สำหรับผู้เปิดรับ ถ้าเลยเวลาแล้วจะส่งในรอบถัดไป ตารางเรียนและชั่วโมงเรียนยังคงเดิม'),fields,node('h2','วันหยุดที่ตั้งไว้'),list);
    reload();
  }
  const defaults={
    welcomeTitle:'ชีวะเข้าใจง่าย',welcomeText:'เรียนชีววิทยาให้เข้าใจตั้งแต่พื้นฐาน\nจนพร้อมลุยทุกสนามสอบกับครูพี่อาร์',
    heroTitle:'คอร์สไหน',heroAccent:'เหมาะกับเรา?',heroText:'ตอบ 3 คำถาม ให้น้องไมโทช่วยเลือกคอร์ส',
    courseNote:'เรียนสด ถามตอบกับพี่อาร์ได้ทุกคาบ',
    role:'✦  เจ้าของ BioAre และผู้สอนหลัก',fullName:'สุธาวริน ศิริภัทราณิชา',
    degree:'ชีววิทยา · เกียรตินิยมอันดับ 1',school:'มหาวิทยาลัยอุบลราชธานี · ทุนเรียนดีตลอดหลักสูตร',
    experience:'วิทยากรและพี่เลี้ยงค่าย สอวน.',award:'เหรียญทองทักษะวิทยาศาสตร์ระดับประเทศ',
    video:'https://www.youtube.com/watch?v=n7OmFntD-Ss'
  };
  const copyFields={intro:[['Welcome · หัวเรื่อง','welcomeTitle',26],['คำแนะนำหน้า Welcome','welcomeText',112],['Home · หัวเรื่องบรรทัดแรก','heroTitle',22],['บรรทัดที่เน้นสี','heroAccent',22],['คำอธิบายหน้า Home','heroText',76],['ข้อความใต้หัวข้อคอร์สแนะนำ','courseNote',100]],
   tutor:[['ตำแหน่ง','role',70],['ชื่อและนามสกุล','fullName',85],['วุฒิการศึกษา','degree',80],['สถาบันและทุน','school',120],['ประสบการณ์','experience',95],['ผลงาน','award',100],['ลิงก์วิดีโอแนะนำตัว','video',500]]};
  const sections={why:'ทำไมต้อง BioAre',journey:'เส้นทางการเรียน',schools:'แถบรายชื่อโรงเรียน',faq:'คำถามที่พบบ่อย'};
  let savedDemo=null;
  const safeURL=url=>{try{return new URL(url).protocol==='https:'}catch{return false}};
  const extractDriveId=raw=>{
    const s=String(raw||'').trim();if(!s)return '';
    const m1=s.match(/\/file\/d\/([a-zA-Z0-9_-]{10,})/);if(m1)return m1[1];
    const m2=s.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);if(m2&&/drive\.google|docs\.google|googleusercontent/i.test(s))return m2[1];
    const m3=s.match(/lh3\.googleusercontent\.com\/d\/([a-zA-Z0-9_-]{10,})/);if(m3)return m3[1];
    if(/^[a-zA-Z0-9_-]{18,}$/.test(s)&&!s.includes('.'))return s;
    return '';
  };
  const resolveAtmosUrl=raw=>{
    const s=String(raw||'').trim();if(!s)return {src:'',fallback:'',id:''};
    const id=extractDriveId(s);
    if(id)return {src:'https://lh3.googleusercontent.com/d/'+id,fallback:'https://drive.google.com/thumbnail?id='+id+'&sz=w1200',id};
    if(safeURL(s)||/^website\//i.test(s))return {src:s,fallback:'',id:''};
    return {src:'',fallback:'',id:''};
  };
  const normalizeAtmosList=raw=>{
    const src=Array.isArray(raw)?raw:(window.bioareActivityPhotos||[]);
    return src.map(item=>typeof item==='string'?{url:item,caption:'',active:true}:{url:String(item?.url||item?.image||item?.id||'').trim(),caption:String(item?.caption||item?.alt||'').trim(),active:item?.active!==false});
  };
  const visual=(root,slide,title,text,key)=>{
    const frame=node('div',undefined,'web-visual'),img=node('img'),copy=node('div');
    img.alt=slide?.alt||'';img.referrerPolicy='no-referrer';
    if(slide&&safeURL(slide.image)){img.src=slide.image;frame.classList.add('has-image')}
    else{frame.classList.add(key);copy.append(node('small',key==='welcome'?'WELCOME':'HOME'),node('strong',title),node('p',text));frame.append(copy)}
    if(img.src){img.onerror=()=>frame.replaceChildren(node('p','ยังเปิดรูปจากลิงก์นี้ไม่ได้'));frame.append(img)}
    root.append(frame);
  };
  function sample(root=byId('webSample'),all=false,d=draft){
    if(!d)return;
    root.replaceChildren();
    const show=key=>all||pane===key;
    if(show('mitoNews')){
      const news=node('div',undefined,'mito-news');
      window.MitoNews.render(news,d,false);root.append(news);
      if(!all&&news.hidden)root.append(node('p','วางลิงก์โพสต์หรือ Reel เพื่อดูตัวอย่าง'));
      if(d.igAuto)root.append(node('p','เปิดดึงโพสต์ #BioAreNews เมื่อเชื่อม Instagram แล้ว'));
    }
    if(show('gifts')){
      const group=node('div',undefined,'bio-gifts');
      window.BioGifts.render(group,d.gifts);
      root.append(group);
      if(!all&&group.hidden)root.append(node('p','ยังไม่มีของแจกที่เปิดแสดงและมีลิงก์ดาวน์โหลด'));
    }
    if(show('intro')||show('banners')){
      for(const key of ['welcome','home']){
        const first=key==='welcome';
        if(show('banners'))for(const slide of d[key].filter(s=>s.active!==false&&safeURL(s.image)))visual(root,slide);
        visual(root,null,first?d.copy.welcomeTitle+' ไปกับ BioAre':d.copy.heroTitle+' '+d.copy.heroAccent,first?d.copy.welcomeText:d.copy.heroText,key);
      }
    }
    const block=(title,body)=>{
      const card=node('div',undefined,'web-mini');card.append(node('strong',title),node('p',body));root.append(card);
    };
    if(show('atmosphere')){
      const items=(d.activityPhotos||[]).filter(x=>x.active!==false&&resolveAtmosUrl(x.url).src);
      const wrap=node('div');
      wrap.style.cssText='display:grid;gap:8px';
      wrap.append(node('strong','บรรยากาศการสอน ('+(items.length+(d.keepDefaultCover!==false?1:0))+' ภาพ)'));
      const grid=node('div');
      grid.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px';
      const previews=[...(d.keepDefaultCover!==false?[{src:'../website/assets/teacher-ar.jpg',fallback:'',caption:'ภาพปกเริ่มต้น'}]:[]),...items.map(x=>{const r=resolveAtmosUrl(x.url);return {src:r.src.startsWith('website/')?'../'+r.src:r.src,fallback:r.fallback,caption:x.caption}})];
      previews.slice(0,8).forEach(p=>{
        const fig=node('div');fig.style.cssText='border-radius:12px;overflow:hidden;border:1px solid #e2e8f0;background:#f8fafc;aspect-ratio:4/3;position:relative';
        const im=node('img');im.referrerPolicy='no-referrer';im.alt=p.caption||'บรรยากาศการสอน';im.style.cssText='width:100%;height:100%;object-fit:cover;display:block';
        im.onerror=()=>{if(p.fallback&&im.dataset.fb!=='1'){im.dataset.fb='1';im.src=p.fallback}else{fig.replaceChildren(node('p','โหลดรูปไม่ได้'))}};
        im.src=p.src;fig.append(im);grid.append(fig);
      });
      if(!previews.length)wrap.append(node('p','ยังไม่มีภาพที่เปิดแสดง'));
      else wrap.append(grid);
      root.append(wrap);
    }
    if(show('tutor')){block(d.copy.role,d.copy.fullName);block(d.copy.degree,d.copy.school);block(d.copy.experience,d.copy.award)}
    if(show('covers')){block('คอร์สแนะนำ',d.copy.courseNote);for(const [name,id] of Object.entries(d.courseLinks)){const c=(demo||window.state)?.courses?.find(c=>c.id===id);block(name,c?c.name:'ตรวจสอบคอร์สต้นทาง')}}
    if(show('why')&&(!all||d.sections.why!==false))d.benefits.forEach(pair=>block(...pair));
    if(show('tour')&&(!all||d.sections.schools!==false))block('โรงเรียนที่เคยเชิญไปบรรยาย',d.schools.join('   •   ')||'ยังไม่มีรายชื่อ');
    if(show('faq')&&(!all||d.sections.faq!==false)){if(!d.faqExtra.length)block('คำถามที่พบบ่อย','ใช้คำถามหลักของเว็บไซต์ 4 ข้อ');d.faqExtra.forEach(pair=>block(pair.q,pair.a))}
    if(show('contact'))block(d.institution,[d.address,d.phone,d.email,d.line,d.facebook].filter(Boolean).join('\n'));
    if(show('policy')){block('เกี่ยวกับเรา',d.about);block('นโยบายการคืนเงิน',d.refund);block('นโยบายความเป็นส่วนตัว',d.privacy)}
  }
  function preview(published=false){
    const d=published?savedDemo:draft;if(!d||loading)return;
    const msg=published?'':invalid();if(msg){status.textContent=msg;status.scrollIntoView({block:'center'});return}
    const modal=node('dialog',undefined,'web-modal'),head=node('div'),body=node('div');
    const close=action('ปิด',()=>modal.close());
    head.append(node('strong',published?'ฉบับเผยแพร่จำลอง':'ตัวอย่างฉบับร่าง'),close);modal.append(head,body);
    document.body.append(modal);modal.onclose=()=>modal.remove();modal.showModal();
    if(demo||location.protocol==='file:'){body.className='web-offline';sample(body,true,d);return}
    const frame=node('iframe');frame.title='ตัวอย่างเว็บไซต์ BioAre';
    const focus=({intro:'welcome',banners:'welcome',atmosphere:'activities',covers:'courses',gifts:'gifts',mitoNews:'mitoNews',tutor:'team',tour:'schools',why:'why',faq:'faq',contact:'contact',policy:'contact'})[pane]||'home';
    frame.src='../index.html?studioPreview=1#'+focus;
    frame.onload=()=>frame.contentWindow.postMessage({type:'bioare-draft',content:d,focus},location.origin);
    body.append(frame);
  }
  function drawCopy(){
    editor.append(node('h2',pane==='intro'?'ข้อความบนหน้าแรก':'โปรไฟล์ครูพี่อาร์'));
    for(const [label,key,max] of copyFields[pane]){
      const input=field(label,draft.copy,key,key==='video'?'url':key==='welcomeText'?'textarea':'text');
      input.maxLength=max;
    }
    if(pane==='intro'){
      editor.append(node('h2','ส่วนที่แสดงบนหน้าแรก'));
      for(const [id,name] of Object.entries(sections)){
        const label=node('label',name,'web-switch'),toggle=node('input');toggle.type='checkbox';toggle.checked=draft.sections[id]!==false;
        toggle.onchange=()=>{draft.sections[id]=toggle.checked;change()};label.append(toggle);editor.append(label);
      }
    }
  }
  function bannerEditor(){
    for(const key of ['welcome','home']){
      editor.append(node('h2',key==='welcome'?'แบนเนอร์หน้า Welcome':'แบนเนอร์หน้า Home'));
      draft[key].forEach((slide,i)=>{
        const row=node('div',undefined,'studio-row web-slide');
        const url=field('ลิงก์รูปภาพ HTTPS',slide,'image','url',row);
        field('คำอธิบายภาพ',slide,'alt','text',row);
        const group=node('div',undefined,'web-buttons');
        const up=action('เลื่อนขึ้น',()=>{draft[key].splice(i,1);draft[key].splice(i-1,0,slide);change();paint()});
        up.disabled=i===0;
        group.append(up,action(slide.active===false?'เปิดแสดง':'ซ่อน',()=>{slide.active=slide.active===false;change();paint()}),action('ลบ',()=>{draft[key].splice(i,1);change();paint()}));
        if(!demo){
          const file=node('input');file.type='file';file.accept='image/jpeg,image/png,image/webp';file.hidden=true;
          const pick=action('อัปโหลดรูป',()=>file.click());
          file.onchange=async()=>{
            const f=file.files[0];if(!f||loading)return;
            if(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>3400000){status.textContent='ใช้ไฟล์ JPG, PNG หรือ WebP ไม่เกิน 3.4 MB';return}
            const source=draft;
            loading=true;save.disabled=true;editor.inert=true;status.textContent='กำลังอัปโหลดรูปไปยังพื้นที่สาธารณะ…';
            try{
              const result=await window.uploadPublic('site-assets',f,'banners');
              if(!safeURL(result))throw Error('ไม่พบลิงก์รูปภาพ');
              if(source===draft){url.value=slide.image=result;change()}
            }catch{status.textContent='อัปโหลดไม่สำเร็จ ตรวจสิทธิ์ถัง site-assets หรือใช้ลิงก์ HTTPS แทน'}
            finally{loading=false;editor.inert=false;save.disabled=!changed||revision===null;file.value=''}
          };
          group.prepend(file,pick);
        }
        row.append(group);editor.append(row);
      });
      editor.append(action('+ เพิ่มภาพ '+(key==='home'?'Home':'Welcome'),()=>{draft[key].push({image:'',alt:''});paint();change()}));
    }
    editor.append(node('p','ภาพที่เปิดไว้จะขึ้นก่อนสไลด์ประจำเว็บ การอัปโหลดเก็บภาพในพื้นที่สาธารณะทันที ปุ่มลบจะนำออกจากรายการแสดงผลเท่านั้น'));
  }
  function atmosphereEditor(){
    editor.append(
      node('h2','ภาพบรรยากาศการสอน (หน้าแรก)'),
      node('p','วางลิงก์ภาพจาก Google Drive เต็มๆ (เช่น https://drive.google.com/file/d/.../view), รหัสไฟล์ Drive หรือลิงก์รูปภาพ https:// ได้เลย · หากใช้ Google Drive ต้องเปิดแชร์เป็น "ทุกคนที่มีลิงก์ดูได้"')
    );
    const keepLbl=node('label','แสดงภาพปกเริ่มต้น (ครูพี่อาร์กับนักเรียน) เป็นภาพแรกของอัลบั้ม','web-switch');
    const keepChk=node('input');keepChk.type='checkbox';keepChk.checked=draft.keepDefaultCover!==false;
    keepChk.onchange=()=>{draft.keepDefaultCover=keepChk.checked;change()};
    keepLbl.append(keepChk);editor.append(keepLbl);

    const bulkBox=node('div',undefined,'web-slide');
    const bulkLbl=node('label','เพิ่มทีเดียวหลายลิงก์ (วาง 1 ลิงก์ต่อ 1 บรรทัด)');
    const bulkTa=node('textarea');bulkTa.rows=3;bulkTa.placeholder='https://drive.google.com/file/d/xxxx/view\nhttps://drive.google.com/file/d/yyyy/view';
    bulkLbl.append(bulkTa);
    const bulkMsg=node('p');bulkMsg.role='status';bulkMsg.style.margin='4px 0 0';
    const bulkBtn=action('＋ เพิ่มจากลิงก์ทั้งหมด',()=>{
      const lines=bulkTa.value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
      if(!lines.length){bulkMsg.textContent='กรุณาวางลิงก์อย่างน้อย 1 บรรทัด';return}
      let added=0,bad=0;
      for(const line of lines){
        if(resolveAtmosUrl(line).src){draft.activityPhotos.push({url:line,caption:'',active:true});added++}
        else bad++;
      }
      bulkTa.value='';
      if(added){change();paint()}
      else bulkMsg.textContent='ไม่พบลิงก์ที่ถูกต้อง ('+bad+' บรรทัด) — ใช้ลิงก์ Google Drive หรือ https://';
    });
    bulkBox.append(bulkLbl,bulkBtn,bulkMsg);editor.append(bulkBox);

    if(!draft.activityPhotos.length)editor.append(node('p','ยังไม่มีภาพในอัลบั้ม กด "+ เพิ่มภาพบรรยากาศการสอน" หรือวางลิงก์ด้านบนได้เลย'));
    draft.activityPhotos.forEach((item,i)=>{
      const row=node('div',undefined,'studio-row web-slide');
      const head=node('div');head.style.cssText='display:flex;gap:12px;align-items:flex-start;flex-wrap:wrap';
      const thumbWrap=node('div');thumbWrap.style.cssText='width:108px;height:78px;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0;background:#f8fafc;flex:none;display:grid;place-items:center;font-size:11px;color:#64748b;text-align:center;padding:4px';
      const renderThumb=()=>{
        const r=resolveAtmosUrl(item.url);
        if(!r.src){thumbWrap.replaceChildren(node('span','รอใส่ลิงก์ภาพ'));return}
        const im=node('img');im.referrerPolicy='no-referrer';im.alt='';im.style.cssText='width:100%;height:100%;object-fit:cover;display:block;border-radius:10px';
        im.onerror=()=>{if(r.fallback&&im.dataset.fb!=='1'){im.dataset.fb='1';im.src=r.fallback}else{thumbWrap.replaceChildren(node('span','เปิดรูปไม่ได้ (ตรวจสิทธิ์แชร์ Drive)'))}};
        im.src=r.src.startsWith('website/')?'../'+r.src:r.src;
        thumbWrap.replaceChildren(im);
      };
      renderThumb();
      const fieldsCol=node('div');fieldsCol.style.cssText='flex:1;min-width:210px;display:grid;gap:6px';
      const urlInp=field('ลิงก์ภาพที่ '+(i+1)+' (Google Drive / HTTPS)',item,'url','text',fieldsCol);
      urlInp.placeholder='https://drive.google.com/file/d/.../view หรือ https://...';
      urlInp.oninput=()=>{item.url=urlInp.value.trim();renderThumb();change()};
      const capInp=field('คำอธิบายภาพ (ไม่บังคับ)',item,'caption','text',fieldsCol);
      capInp.maxLength=120;capInp.placeholder='เช่น บรรยากาศคลาสสด A-Level ชีววิทยา';
      head.append(thumbWrap,fieldsCol);row.append(head);

      const group=node('div',undefined,'web-buttons');
      const up=action('↑ เลื่อนขึ้น',()=>{draft.activityPhotos.splice(i,1);draft.activityPhotos.splice(i-1,0,item);change();paint()});
      up.disabled=i===0;
      const dn=action('↓ เลื่อนลง',()=>{draft.activityPhotos.splice(i,1);draft.activityPhotos.splice(i+1,0,item);change();paint()});
      dn.disabled=i===draft.activityPhotos.length-1;
      group.append(up,dn,action(item.active===false?'เปิดแสดง':'ซ่อน',()=>{item.active=item.active===false;change();paint()}),action('ลบ',()=>{draft.activityPhotos.splice(i,1);change();paint()}));
      if(!demo){
        const file=node('input');file.type='file';file.accept='image/jpeg,image/png,image/webp';file.hidden=true;
        const pick=action('อัปโหลดรูป',()=>file.click());
        file.onchange=async()=>{
          const f=file.files[0];if(!f||loading)return;
          if(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>4200000){status.textContent='ใช้ไฟล์ JPG, PNG หรือ WebP ไม่เกิน 4 MB';return}
          const source=draft;
          loading=true;save.disabled=true;editor.inert=true;status.textContent='กำลังอัปโหลดภาพบรรยากาศการสอน…';
          try{
            const result=await window.uploadPublic('site-assets',f,'atmosphere');
            if(!safeURL(result))throw Error('ไม่พบลิงก์รูปภาพ');
            if(source===draft){urlInp.value=item.url=result;renderThumb();change()}
          }catch{status.textContent='อัปโหลดไม่สำเร็จ แนะนำวางลิงก์ Google Drive หรือลิงก์รูป HTTPS แทน'}
          finally{loading=false;editor.inert=false;save.disabled=!changed||revision===null;file.value=''}
        };
        group.prepend(file,pick);
      }
      row.append(group);editor.append(row);
    });
    editor.append(action('＋ เพิ่มภาพบรรยากาศการสอน',()=>{draft.activityPhotos.push({url:'',caption:'',active:true});paint();change();editor.querySelector('.web-slide:last-of-type input[type=text]')?.focus()}));
  }
  function change(){
    sample();
    changed=true;
    save.disabled=revision===null||loading;
    status.textContent=revision===null?'แก้ไขในเครื่องเท่านั้น ดาวน์โหลดไฟล์ตั้งค่าเพื่อนำไปใช้':'มีการแก้ไขที่ยังไม่ได้เผยแพร่';
  }
  function field(label,target,key,type='text',root=editor){
    const box=node('label',label);
    const el=node(type==='textarea'?'textarea':'input');
    if(type!=='textarea')el.type=type;
    el.value=target[key]||'';
    el.oninput=()=>{target[key]=el.value;change()};
    box.append(el);root.append(box);
    return el;
  }
  function attachGift(box,gift,key,fieldInput){
    const file=node('input'),cover=key==='image',result=node('p');
    const formats={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'};
    if(!cover)formats['application/pdf']='pdf';
    file.type='file';file.accept=Object.keys(formats).join(',');file.hidden=true;result.role='status';
    const pick=action(cover?'เลือกรูปปกจากเครื่อง':'เลือกไฟล์ PDF หรือรูปภาพ',()=>file.click());
    file.onchange=async()=>{
      const f=file.files[0];file.value='';if(!f||loading)return;
      const ext=formats[f.type],max=cover?4:15;
      if(!ext||!f.size||f.size>max*1024*1024){result.textContent='ตรวจประเภทไฟล์และขนาดไม่เกิน '+max+' MB';return}
      const source=draft;
      loading=true;save.disabled=true;editor.inert=true;result.textContent='กำลังเตรียมไฟล์…';
      try{
        if(ext==='pdf'){
          if(!(await f.slice(0,5).text()).startsWith('%PDF-'))throw Error();
        }else{
          const bitmap=await createImageBitmap(f);bitmap.close();
        }
        const url=demo?URL.createObjectURL(f):await window.uploadPublic('site-assets',new File([f],'gift.'+ext,{type:f.type}),'gifts');
        if(!window.BioGifts.safe(url))throw Error();
        if(source!==draft)return;
        fieldInput.value=gift[key]=url;
        if(!cover&&!gift.title.trim())box.querySelector('input[type=text]').value=gift.title=f.name.replace(/\.[^.]+$/,'').slice(0,100);
        result.textContent=demo?'ไฟล์ทดลองในเครื่อง · '+f.name:'อัปโหลดแล้ว · '+f.name;
        change();
      }catch{result.textContent='อ่านหรืออัปโหลดไฟล์ไม่ได้ ตรวจชนิดไฟล์และสิทธิ์ site-assets หรือใส่ลิงก์แทน'}
      finally{loading=false;editor.inert=false;save.disabled=!changed||revision===null}
    };
    box.append(pick,file,result);
  }
  function paint(){
    if(!draft)return;
    editor.replaceChildren();sample();
    document.querySelectorAll('[data-pane]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.pane===pane)));
    save.hidden=pane==='holidays';
    if(pane==='holidays'){holidayEditor();return}
    if(copyFields[pane])drawCopy();
    else if(pane==='mitoNews'){
      editor.append(node('h2','น้องไมโทชวนอ่าน'),node('p','ปักหมุดข่าวจากโพสต์หรือ Reel สาธารณะบนหน้าแรก ลิงก์รูปปกใช้ภาพที่เปิดดูได้โดยไม่ต้องล็อกอิน'));
      const toggle=node('label','แสดงโพสต์ #BioAreNews อัตโนมัติ','web-switch'),box=node('input');
      box.type='checkbox';box.checked=draft.igAuto===true;
      box.onchange=()=>{draft.igAuto=box.checked;change()};toggle.append(box);
      const result=node('p');result.role='status';
      const check=action('ตรวจการเชื่อมต่อ Instagram',async()=>{
        if(demo){result.textContent='โหมดทดลองใช้การปักหมุดเองเท่านั้น';return}
        check.disabled=true;result.textContent='กำลังตรวจสอบ…';
        try{
          const posts=await window.MitoNews.latest();
          result.textContent=posts.length?'พบ '+posts.length+' โพสต์ล่าสุดที่ติด #BioAreNews':'เชื่อมแล้ว แต่ยังไม่พบ #BioAreNews ใน 25 โพสต์ล่าสุด';
          if(posts.length&&pane==='mitoNews')window.MitoNews.render(byId('webSample').querySelector('.mito-news'),{...draft,igAuto:true});
        }catch{result.textContent='ยังดึงโพสต์ไม่ได้ ตรวจฟังก์ชัน bioare-instagram และสิทธิ์บัญชี ห้ามวางโทเคนในหน้านี้'}
        finally{check.disabled=false}
      });
      editor.append(toggle,node('p','แสดงได้ 3 ข่าวล่าสุดจาก 25 โพสต์ ต้องเชื่อมบัญชีที่เซิร์ฟเวอร์ก่อน ปิดสวิตช์เพื่อแสดงเฉพาะข่าวปักหมุด'),check,result);
      draft.igPosts.forEach((post,i)=>{
        const group=node('div',undefined,'web-slide');
        field('ลิงก์ Instagram '+(i+1),post,'url','url',group).placeholder='https://www.instagram.com/p/…/';
        field('พาดหัวข่าว',post,'title','text',group).maxLength=140;
        field('ลิงก์รูปปก HTTPS (ถ้ามี)',post,'image','url',group);
        group.append(action(post.active?'ซ่อนโพสต์':'เปิดแสดง',()=>{post.active=!post.active;paint();change()}),
          action('ลบโพสต์',()=>{draft.igPosts.splice(i,1);paint();change()}));
        editor.append(group);
      });
      editor.append(action('+ ปักหมุดโพสต์',()=>{draft.igPosts.push({url:'',title:'',image:'',active:true});paint();change()}));
    }
    else if(pane==='gifts'){
      window.GiftDesk.mount(editor,client,demo);
      editor.append(node('h2','แจกทุกคน'),node('p','เลือกตำแหน่งแสดงได้ ใช้เฉพาะไฟล์สาธารณะ แม้ซ่อนรายการแล้วลิงก์ยังอยู่ในข้อมูลเว็บไซต์'));
      editor.append(node('p',demo?'เลือก PDF หรือรูปเพื่อทดลองบนเครื่อง ไฟล์จะหายเมื่อรีเฟรช':'ไฟล์แจกไม่เกิน 15 MB รูปปกไม่เกิน 4 MB เมื่อเลือก ไฟล์จะอัปโหลดสู่พื้นที่สาธารณะทันที ลบรายการที่นี่จะไม่ลบไฟล์ต้นฉบับ'));
      draft.gifts.forEach((gift,i)=>{
        const box=node('div',undefined,'web-slide');
        field('ชื่อของแจก '+(i+1),gift,'title','text',box).maxLength=100;
        for(const [key,options] of [['kind',{file:'ไฟล์ดาวน์โหลด',folder:'โฟลเดอร์',link:'ลิงก์'}],['place',{both:'เว็บและหน้าสมาชิก',home:'หน้าเว็บหลัก',member:'หน้าสมาชิก'}]]){
          const select=node('select');
          for(const [v,label] of Object.entries(options))select.add(new Option(label,v));
          select.value=gift[key]||Object.keys(options)[0];select.onchange=()=>{gift[key]=select.value;paint();change()};
          box.append(select);
        }
        const url=field(gift.kind==='folder'?'ลิงก์โฟลเดอร์ HTTPS':'ลิงก์ HTTPS',gift,'url','url',box);
        if(!gift.kind||gift.kind==='file')attachGift(box,gift,'url',url);
        attachGift(box,gift,'image',field('ลิงก์ภาพตัวอย่าง HTTPS (ถ้ามี)',gift,'image','url',box));
        box.append(action(gift.active?'ซ่อนรายการ':'เปิดแสดง',()=>{gift.active=!gift.active;paint();change()}),
          action('ลบรายการ',()=>{draft.gifts.splice(i,1);paint();change()}));
        editor.append(box);
      });
      editor.append(action('+ เพิ่มของแจก',()=>{draft.gifts.push({title:'',url:'',image:'',active:true});paint();change();editor.querySelector('.web-slide:last-of-type input')?.focus()}));
    }
    else if(pane==='faq'){
      editor.append(node('h2','คำถามเพิ่มเติม'),node('p','เพิ่มต่อจากคำถามหลัก 4 ข้อ โดยยังเก็บลิงก์แนะนำการใช้งานเดิมไว้'));
      draft.faqExtra.forEach((item,i)=>{
        const box=node('div',undefined,'web-slide');
        field('คำถามที่ '+(i+1),item,'q','text',box);
        field('คำตอบ',item,'a','textarea',box);
        box.append(action('ลบคำถาม',()=>{draft.faqExtra.splice(i,1);paint();change()}));editor.append(box);
      });
      editor.append(action('+ เพิ่มคำถาม',()=>{draft.faqExtra.push({q:'',a:''});paint();change()}));
    }else if(pane==='tour'){
      editor.append(node('h2','โรงเรียนที่เคยเชิญไปบรรยาย'),node('p','เพิ่มชื่อและจัดลำดับตามที่ต้องการให้แสดงบนแถบเลื่อน'));
      draft.schools.forEach((name,i)=>{
        const row=node('div',undefined,'studio-row');
        const label=field('โรงเรียน '+(i+1),draft.schools,i,'text',row);
        label.maxLength=140;
        for(const [text,offset] of [['↑',-1],['↓',1]]){
          const b=action(text,()=>{const j=i+offset;[draft.schools[i],draft.schools[j]]=[draft.schools[j],draft.schools[i]];change();paint()});
          b.disabled=draft.schools[i+offset]===undefined;
          b.setAttribute('aria-label',text==='↑'?'เลื่อนขึ้น':'เลื่อนลง');
          row.append(b);
        }
        row.append(action('ลบ',()=>{draft.schools.splice(i,1);change();paint()}));
        editor.append(row);
      });
      editor.append(action('+ เพิ่มโรงเรียน',()=>{draft.schools.push('');change();paint();Array.from(editor.querySelectorAll('input')).pop().focus()}));
    }else if(pane==='contact'){
      editor.append(node('h2','ข้อมูลสถาบันและช่องทางติดต่อ'));
      for(const [title,key,type] of [['ชื่อสถาบัน','institution'],['ที่อยู่','address','textarea'],['โทรศัพท์','phone','tel'],['อีเมล','email','email'],['LINE','line','url'],['Facebook','facebook','url'],['ตรวจสอบทะเบียนพาณิชย์','registry','url']])field(title,draft,key,type);
    }else if(pane==='why'){
      editor.append(node('h2','ทำไมต้อง BioAre?'));
      draft.benefits.forEach((pair,i)=>{field('หัวข้อที่ '+(i+1),pair,0);field('รายละเอียด',pair,1,'textarea')});
    }else if(pane==='policy'){
      editor.append(node('h2','ข้อความที่แสดงในส่วนท้ายเว็บ'),node('p','ตรวจให้ตรงกับข้อตกลงในเมนูนโยบายการสมัครก่อนเผยแพร่'));
      for(const [name,key] of [['เกี่ยวกับเรา','about'],['นโยบายการคืนเงิน','refund'],['นโยบายความเป็นส่วนตัว','privacy']])field(name,draft,key,'textarea');
    }else if(pane==='banners'){
      bannerEditor();
    }else if(pane==='atmosphere'){
      atmosphereEditor();
    }else{
      editor.append(node('h2','จับคู่ภาพปกและลิงก์สมัครเรียน'),node('p','อัปโหลดภาพในเมนูคอร์ส จากนั้นเลือกคอร์สต้นทางด้านล่าง หากไม่ได้จับคู่จะใช้ชื่อวิชาและผู้สอนที่ตรงกัน'));
      const courses=demo?.courses||window.state?.courses||[],tutors=window.state?.tutors||[];
      const normalized=s=>String(s).toLowerCase().replace(/[\s.\-–]/g,'');
      for(const p of window.bioAreContent.programs){
        const tutor=window.bioAreContent.teachers.find(t=>t.active&&t.id===p.teacher);
        if(!tutor)continue;
        for(const name of [p.course,p.practice].filter(Boolean)){
          const row=node('div',undefined,'studio-row cover-row');
          const holder=node('label',name);
          const select=node('select'),pic=node('img');
          const options=courses.filter(c=>c.active!==false&&(demo||tutors.find(t=>t.id===c.tutor_id&&t.active!==false&&normalized(t.display_name).replace(/^ครู/,'')===normalized(tutor.name).replace(/^ครู/,''))));
          select.add(new Option('อัตโนมัติ · '+tutor.name,''));
          options.forEach(c=>select.add(new Option(c.name,c.id)));
          const selected=draft.courseLinks[name];
          if(selected&&!options.some(c=>c.id===selected))select.add(new Option('คอร์สที่เลือกไว้ไม่เปิดแสดง',selected));
          select.value=selected||'';
          const preview=()=>{
            const source=options.find(c=>select.value?c.id===select.value:normalized(name)===normalized(c.name));
            pic.alt='ตัวอย่างภาพ '+name;
            pic.onerror=()=>{pic.onerror=null;pic.src='../website/assets/course.webp'};
            if(demo&&!source?.image_url)pic.hidden=true;else{pic.hidden=false;pic.src=source?.image_url||'../website/assets/course.webp'}
          };
          select.onchange=()=>{
            if(select.value)draft.courseLinks[name]=select.value;else delete draft.courseLinks[name];
            preview();change();
          };
          preview();holder.append(select);row.append(pic,holder);editor.append(row);
        }
      }
    }
  }
  const invalid=()=>{
    const d=draft;
    if(!d)return 'กรุณาโหลดข้อมูลก่อน';
    if(d.igPosts.some(p=>!window.MitoNews.permalink(p.url)||p.image&&!window.BioGifts.safe(p.image)))return 'ตรวจลิงก์โพสต์หรือ Reel บน Instagram และรูปปก HTTPS';
    if(d.gifts.some(g=>!g.title.trim()||!window.BioGifts.safe(g.url)||g.image&&!window.BioGifts.safe(g.image)))return 'กรอกชื่อของแจกและตรวจลิงก์ดาวน์โหลดกับรูปภาพให้เป็น HTTPS';
    if(Object.keys(defaults).some(k=>!String(d.copy[k]||'').trim())||!safeURL(d.copy.video))return 'กรอกข้อความหน้าแรก ข้อมูลผู้สอน และลิงก์วิดีโอ HTTPS ให้ครบ';
    if(d.faqExtra.some(x=>!x.q.trim()||!x.a.trim()))return 'กรอกคำถามและคำตอบให้ครบ';
    if(d.schools.some(s=>!s.trim())||new Set(d.schools.map(s=>s.trim())).size!==d.schools.length)return 'ตรวจสอบชื่อโรงเรียนที่ว่างหรือซ้ำกัน';
    if([d.institution,d.about,d.refund,d.privacy,...d.benefits.flat()].some(s=>!s.trim()))return 'กรอกชื่อสถาบัน จุดเด่น และนโยบายให้ครบ';
    if(d.email&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email))return 'ตรวจสอบอีเมล';
    if(d.phone&&!/^[0-9+() -]{7,22}$/.test(d.phone))return 'ตรวจสอบเบอร์โทรศัพท์';
    const https=s=>{try{return new URL(s).protocol==='https:'}catch{return false}};
    if([d.line,d.facebook,d.registry].some(s=>s&&!https(s)))return 'ใส่ลิงก์ HTTPS สำหรับข้อมูลติดต่อ';
    if([...d.welcome,...d.home].some(item=>!item.alt.trim()||!https(item.image)))return 'ใส่ลิงก์ HTTPS และคำอธิบายภาพให้ครบ';
    if((d.activityPhotos||[]).some(item=>item.active!==false&&!resolveAtmosUrl(item.url).src))return 'ตรวจสอบลิงก์ภาพบรรยากาศการสอนให้เป็นลิงก์ Google Drive หรือ HTTPS ที่ถูกต้อง (หรือลบรายการว่างออก)';
  };
  async function load(){
    if(loading||changed&&!confirm('โหลดข้อมูลล่าสุดแทนที่สิ่งที่ยังไม่ได้บันทึกหรือไม่?'))return;
    loading=true;save.disabled=true;editor.inert=true;status.textContent='กำลังโหลดข้อมูล…';
    let remote={};
    revision=null;
    try{
      const {data,error}=demo?{data:{content:savedDemo||{},revision:demo.revision||0}}:await client.from('bioare_site').select('content,revision').eq('id',1).single();
      if(error||!data)throw Error();
      remote=data.content;revision=data.revision;
      status.textContent=(demo?'โหมดทดลอง · ข้อมูลในหน้านี้เท่านั้น · รุ่น ':'ข้อมูลที่เผยแพร่ · รุ่น ')+revision;
    }catch{
      status.textContent='ยังอ่านการตั้งค่าออนไลน์ไม่ได้ ใช้ค่าเริ่มต้นจากไฟล์ ตรวจการเชื่อมต่อและ 02_MANAGER.sql ก่อนเผยแพร่';
    }
    const base=window.bioareSiteDefaults;
    draft=structuredClone({...base,...remote,copy:{...defaults,...base.copy,...remote.copy},sections:{...base.sections,...remote.sections},faqExtra:remote.faqExtra||base.faqExtra||[]});
    if(!Array.isArray(draft.gifts))draft.gifts=[];
    if(!Array.isArray(draft.igPosts))draft.igPosts=[];
    draft.activityPhotos=normalizeAtmosList(remote.activityPhotos);
    if(draft.keepDefaultCover===undefined)draft.keepDefaultCover=true;
    if(demo&&!savedDemo){
      draft.courseLinks=Object.fromEntries(window.bioAreContent.programs.slice(0,4).map((p,i)=>[p.course,demo.courses[i]?.id]));
      savedDemo=structuredClone(draft);
    }
    editor.inert=false;
    changed=loading=false;paint();
  }
  save.onclick=async()=>{
    const msg=invalid();
    if(msg){status.textContent=msg;status.scrollIntoView({block:'center'});return}
    if(revision===null||loading||!changed)return;
    if(demo){
      savedDemo=structuredClone(draft);demo.revision=++revision;changed=false;save.disabled=true;
      demo.gifts=savedDemo.gifts;
      status.textContent='บันทึกฉบับทดลองแล้ว · รุ่น '+revision+' · เว็บไซต์จริงยังเหมือนเดิม';status.scrollIntoView({block:'center'});return;
    }
    if(!confirm('เผยแพร่การเปลี่ยนแปลงทั้งหมดบนหน้าเว็บไซต์ BioAre ตอนนี้หรือไม่?'))return;
    loading=true;save.disabled=true;editor.inert=true;
    try{
      const {data,error}=await client.from('bioare_site').update({content:draft,revision:revision+1}).eq('id',1).eq('revision',revision).select('revision').single();
      if(error||!data)throw Error();
      revision=data.revision;changed=false;status.textContent='เผยแพร่แล้ว · รุ่น '+revision+' เปิดหน้าเว็บใหม่เพื่อดูผล';
    }catch{
      status.textContent='บันทึกไม่ได้ ข้อมูลอาจเปลี่ยนไปหรือไม่มีสิทธิ์ โปรดเก็บไฟล์ตั้งค่าก่อนโหลดข้อมูลใหม่';
    }finally{loading=false;editor.inert=false;save.disabled=!changed;status.scrollIntoView({block:'center'})}
  };
  byId('studioExport').onclick=()=>{
    const msg=invalid();if(msg){status.textContent=msg;return}
    const el=document.createElement('a');
    el.href=URL.createObjectURL(new Blob(['window.bioareSiteDefaults = ',JSON.stringify(draft,null,2),';\nwindow.bioareActivityPhotos = ',JSON.stringify(window.bioareActivityPhotos||[]),';'],{type:'text/javascript'}));
    el.download='site-data.js';el.click();setTimeout(()=>URL.revokeObjectURL(el.href),1200);
    status.textContent='ไฟล์สำหรับแทน website/site-data.js เฉพาะค่าเริ่มต้น ข้อมูลออนไลน์ที่เผยแพร่แล้วจะมีผลก่อน';
  };
  byId('studioReload').onclick=load;
  document.querySelectorAll('[data-pane]').forEach(b=>b.onclick=()=>{pane=b.dataset.pane;paint()});
  byId('webPreview').onclick=()=>preview();
  window.openSiteEditor=()=>draft?paint():load();
  window.openHolidayStudio=()=>{
    pane='holidays';
    document.querySelector('.nav[data-section="bioare"]')?.click();
    if(draft)paint();else load();
    window.scrollTo(0,0);
  };
  const decorate=()=>{
    const icons={intro:'web',banners:'image',atmosphere:'image',covers:'book',gifts:'star',mitoNews:'image',tutor:'user',why:'star',tour:'graduation-cap',faq:'file-invoice',contact:'phone',policy:'check'};
    icons.holidays='calendar';
    document.querySelectorAll('[data-pane]').forEach(el=>el.prepend(window.BioDesk.icon(icons[el.dataset.pane])));
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',decorate);else decorate();
  if(demo){
    byId('studioSave').textContent='เผยแพร่จำลอง';
    byId('studioExport').hidden=true;
    const anchor=byId('section-bioare').querySelector('.web-head a');
    anchor.replaceWith(action('ดูฉบับที่บันทึก',()=>preview(true)));
    byId('studioEditor').querySelector('.web-related').remove();
    return;
  }
  window.addEventListener('beforeunload',e=>{if(changed){e.preventDefault();e.returnValue=''}});
  document.querySelectorAll('[data-route]').forEach(b=>b.onclick=()=>{
    if(b.hasAttribute('data-cover-link'))pane='covers';
    document.querySelector('.nav[data-section="'+b.dataset.route+'"]')?.click();
    window.scrollTo(0,0);
  });
  document.querySelector('.nav[data-section="bioare"]').addEventListener('click',()=>draft?paint():load());
  window.addEventListener('arewarin-manager-loaded',()=>{if(draft&&pane==='covers')paint()});
  let page=0,seq=0,debounce;
  async function authStatus(){
    const cfg=window.AREWARIN_CONFIG;
    const output=byId('authState');
    try{
      const res=await fetch(cfg.SUPABASE_URL+'/auth/v1/settings',{headers:{apikey:cfg.SUPABASE_ANON_KEY},signal:AbortSignal.timeout(7000)});
      const state=await res.json();
      if(!res.ok||typeof state.mailer_autoconfirm!=='boolean')throw Error();
      output.textContent=state.disable_signup?'ปิดรับสมาชิก':state.mailer_autoconfirm?'สมาชิกใหม่เข้าใช้ได้ทันทีหลังสมัคร':'Supabase ยังต้องการการยืนยันอีเมลสำหรับสมาชิกใหม่';
      const url=new URL(cfg.SUPABASE_URL);
      if(url.hostname.endsWith('.supabase.co')){
        const a=node('a','เปิดการตั้งค่า Supabase ↗');
        a.href='https://supabase.com/dashboard/project/'+url.hostname.split('.')[0]+'/auth/providers';
        a.target='_blank';a.rel='noopener';output.append(' · ',a);
      }
    }catch{output.textContent='ตรวจสอบการตั้งค่าอีเมลไม่ได้'}
  }
  async function members(){
    authStatus();
    const ticket=++seq, label=byId('memberCount'), list=byId('memberList');
    list.replaceChildren();label.textContent='กำลังโหลดสมาชิก…';
    byId('memberPrev').disabled=byId('memberNext').disabled=true;
    try{
      const {data,error}=await client.rpc('bioare_manager_members',{p_search:byId('memberFilter').value.trim(),p_page:page});
      if(ticket!==seq)return;
      if(error||!Array.isArray(data))throw Error();
      label.textContent=data.length?'หน้า '+(page+1)+' · แสดง '+Math.min(25,data.length)+' บัญชี':'ไม่พบสมาชิก';
      for(const r of data.slice(0,25)){
        const row=node('div',undefined,'studio-member');
        row.append(node('strong',r.display_name||'สมาชิก'),node('span',r.email),node('span',r.student_code||'—'),node('b',r.linked?'เชื่อมบัตรแล้ว':r.pending?'รอตรวจใบสมัคร':'ยังไม่เชื่อมบัตร'));
        list.append(row);
      }
      byId('memberPrev').disabled=page===0;byId('memberNext').disabled=data.length<=25;
    }catch{if(ticket===seq)label.textContent='อ่านบัญชีไม่ได้ โปรดตรวจสิทธิ์ Manager และการติดตั้ง 02_MANAGER.sql'}
  }
  document.querySelector('.nav[data-section="members"]').addEventListener('click',members);
  byId('memberFilter').oninput=()=>{clearTimeout(debounce);page=0;debounce=setTimeout(members,280)};
  byId('memberPrev').onclick=()=>{page--;members()};
  byId('memberNext').onclick=()=>{page++;members()};
  byId('memberReload').onclick=members;
  const img=document.querySelector('#courseSample img');
  let previewUrl;
  function previewCourse(){
    if(previewUrl)URL.revokeObjectURL(previewUrl);
    const file=byId('courseImage').files[0];
    previewUrl=file?URL.createObjectURL(file):null;
    const src=previewUrl||byId('courseImageUrl').value.trim();
    img.hidden=true;
    img.onload=()=>{img.hidden=false};
    img.onerror=()=>{img.hidden=true};
    if(src)img.src=src;else img.removeAttribute('src');
  }
  byId('courseImage').addEventListener('change',previewCourse);
  byId('courseImageUrl').addEventListener('change',previewCourse);
  byId('courseForm').addEventListener('reset',()=>setTimeout(previewCourse));
  const edit=window.editCourse;
  if(edit)window.editCourse=(...args)=>{const ret=edit(...args);previewCourse();return ret};
  byId('loginPassword').addEventListener('keydown',e=>{if(e.key==='Enter')byId('btnLogin').click()});
  client?.auth?.onAuthStateChange((event)=>{
    if(event!=='SIGNED_OUT')return;
    seq++;byId('memberList').replaceChildren();byId('memberFilter').value='';
    draft=null;editor.replaceChildren();revision=null;changed=false;
  });
})();
