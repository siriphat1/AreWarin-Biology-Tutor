(()=>{
  'use strict';
  const byId=id=>document.getElementById(id);
  const client=window.AreWarinAPI?.sb;
  const editor=byId('studioFields'),status=byId('studioNotice');
  const save=byId('studioSave');
  let draft,revision=null,changed=false,pane='tour',loading=false;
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
  function change(){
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
  function paint(){
    if(!draft)return;
    editor.replaceChildren();
    document.querySelectorAll('[data-pane]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.pane===pane)));
    if(pane==='tour'){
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
      for(const key of ['welcome','home']){
        editor.append(node('h2',key==='welcome'?'แบนเนอร์หน้า Welcome':'แบนเนอร์หน้า Home'));
        draft[key].forEach((slide,i)=>{
          const row=node('div',undefined,'studio-row');
          field('URL รูปภาพ HTTPS',slide,'image','url',row);
          field('คำอธิบายภาพ',slide,'alt','text',row);
          row.append(action('ลบ',()=>{draft[key].splice(i,1);paint();change()}));editor.append(row);
        });
        editor.append(action('+ เพิ่มภาพ',()=>{draft[key].push({image:'',alt:''});paint();change()}));
      }
    }else{
      editor.append(node('h2','จับคู่ภาพปกและลิงก์สมัครเรียน'),node('p','อัปโหลดภาพในเมนูคอร์ส จากนั้นเลือกคอร์สต้นทางด้านล่าง หากไม่ได้จับคู่จะใช้ชื่อวิชาและผู้สอนที่ตรงกัน'));
      const courses=window.state?.courses||[],tutors=window.state?.tutors||[];
      const normalized=s=>String(s).toLowerCase().replace(/[\s.\-–]/g,'');
      for(const p of window.bioAreContent.programs){
        const tutor=window.bioAreContent.teachers.find(t=>t.active&&t.id===p.teacher);
        if(!tutor)continue;
        for(const name of [p.course,p.practice].filter(Boolean)){
          const row=node('div',undefined,'studio-row cover-row');
          const holder=node('label',name);
          const select=node('select'),pic=node('img');
          const options=courses.filter(c=>c.active!==false&&tutors.find(t=>t.id===c.tutor_id&&t.active!==false&&normalized(t.display_name)===normalized(tutor.name)));
          select.add(new Option('อัตโนมัติ · '+tutor.name,''));
          options.forEach(c=>select.add(new Option(c.name,c.id)));
          const selected=draft.courseLinks[name];
          if(selected&&!options.some(c=>c.id===selected))select.add(new Option('คอร์สที่เลือกไว้ไม่เปิดแสดง',selected));
          select.value=selected||'';
          const preview=()=>{
            const source=options.find(c=>select.value?c.id===select.value:normalized(name)===normalized(c.name));
            pic.alt='ตัวอย่างภาพ '+name;
            pic.onerror=()=>{pic.onerror=null;pic.src='../website/assets/course.webp'};
            pic.src=source?.image_url||'../website/assets/course.webp';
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
    if(d.schools.some(s=>!s.trim())||new Set(d.schools.map(s=>s.trim())).size!==d.schools.length)return 'ตรวจสอบชื่อโรงเรียนที่ว่างหรือซ้ำกัน';
    if([d.institution,d.about,d.refund,d.privacy,...d.benefits.flat()].some(s=>!s.trim()))return 'กรอกชื่อสถาบัน จุดเด่น และนโยบายให้ครบ';
    if(d.email&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email))return 'ตรวจสอบอีเมล';
    if(d.phone&&!/^[0-9+() -]{7,22}$/.test(d.phone))return 'ตรวจสอบเบอร์โทรศัพท์';
    const https=s=>{try{return new URL(s).protocol==='https:'}catch{return false}};
    if([d.line,d.facebook,d.registry].some(s=>s&&!https(s)))return 'ใส่ลิงก์ HTTPS สำหรับข้อมูลติดต่อ';
    if([...d.welcome,...d.home].some(item=>!item.alt.trim()||!https(item.image)))return 'ใส่ลิงก์ HTTPS และคำอธิบายภาพให้ครบ';
  };
  async function load(){
    if(loading||changed&&!confirm('โหลดข้อมูลล่าสุดแทนที่สิ่งที่ยังไม่ได้บันทึกหรือไม่?'))return;
    loading=true;save.disabled=true;status.textContent='กำลังโหลดข้อมูล…';
    let remote={};
    revision=null;
    try{
      const {data,error}=await client.from('bioare_site').select('content,revision').eq('id',1).single();
      if(error||!data)throw Error();
      remote=data.content;revision=data.revision;
      status.textContent='ข้อมูลที่เผยแพร่ · รุ่น '+revision;
    }catch{
      status.textContent='ยังอ่านการตั้งค่าออนไลน์ไม่ได้ ใช้ค่าเริ่มต้นจากไฟล์ ตรวจการเชื่อมต่อและ BIOARE_STUDIO.sql ก่อนเผยแพร่';
    }
    draft=structuredClone({...window.bioareSiteDefaults,...remote});
    changed=loading=false;paint();
  }
  save.onclick=async()=>{
    const msg=invalid();
    if(msg){status.textContent=msg;status.scrollIntoView({block:'center'});return}
    if(revision===null||loading||!changed)return;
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
    }catch{if(ticket===seq)label.textContent='อ่านบัญชีไม่ได้ โปรดตรวจสิทธิ์ Manager และการติดตั้ง BIOARE_STUDIO.sql'}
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
