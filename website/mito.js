(()=>{
  'use strict';
  const script=document.currentScript,root=new URL('../',script.src),area=script.dataset.area||'BioAre';
  const main=area==='หน้าแรก';
  const url=path=>new URL(path,root).href;
  const host=document.createElement('div');
  host.id='bioare-mito';document.body.append(host);
  const ui=host.attachShadow({mode:'open'});
  const style=document.createElement('link');style.rel='stylesheet';style.href=url('website/mito.css');
  ui.innerHTML=`<button id="bubble" aria-label="ถามน้อง Mito AI"><img alt=""><b>AI</b></button>
    <dialog aria-labelledby="name"><div class="shell">
    <header><img alt=""><div><strong id="name">น้อง Mito</strong><small>ผู้ช่วย AI ของ BioAre</small></div><button id="clear" title="ล้างบทสนทนา">ล้างแชต</button><button id="close" aria-label="ปิด">×</button></header>
    <section aria-live="polite" id="chat"></section>
    <div id="quick"></div>
    <form><input required maxlength="700" placeholder="ถามน้อง Mito ได้เลย…" aria-label="ข้อความถึงน้อง Mito" autocomplete="off"><button aria-label="ส่งข้อความ">↑</button></form>
    <footer>AI อาจตอบผิดได้ · ส่งข้อความให้ Gemini ประมวลผล<br>อย่าส่งรหัสผ่าน เบอร์โทร หรือข้อมูลส่วนตัว</footer></div></dialog>`;
  ui.prepend(style);
  const q=s=>ui.querySelector(s),dialog=q('dialog'),chat=q('#chat'),input=q('input'),form=q('form');
  ui.querySelectorAll('img').forEach(img=>img.src=url('website/assets/welcome.webp'));
  const links={
    calendar:['ดูตารางว่าง','index.html#calendar'],register:['สมัครเรียน','register/index.html'],courses:['สำรวจคอร์ส','index.html#courses'],
    student:['ไปห้องเรียน','register/index.html#dashboard'],quiz:['ลอง Bio Quiz','index.html#quiz'],planner:['แผนอ่านหนังสือ','index.html#planner'],
    contact:['ติดต่อทีมงาน','index.html#contact'],notify:['ตั้งค่า LINE','Notify/index.html'],form:['แบบประเมิน','Form/index.html']
  };
  const isApply=/สมัคร|สมาชิก/.test(area);
  const isStudy=/ห้องเรียน|ห้องสมุด/.test(area);
  const prompts=isApply?['ช่วยเลือกคอร์ส','สมัครเรียนยังไง','ดูเวลาว่าง']:isStudy?['ติวแบบใบ้ทีละขั้น','ออกโจทย์ชีวะ 1 ข้อ','วางแผนอ่านหนังสือ']:['แนะนำคอร์สให้หน่อย','ลองทำโจทย์','เรียนสดกี่โมง'];
  let history=[],busy=false;
  function say(text,who='model'){
    const row=document.createElement('div');row.className=who;row.textContent=text;chat.append(row);chat.scrollTop=chat.scrollHeight;return row;
  }
  function link(box,[label,path]){
    const a=document.createElement('a');a.href=url(path);a.textContent=label+' ↗';a.onclick=()=>dialog.close();box.append(a);
  }
  function reset(){
    chat.replaceChildren();history=[];
    say(isApply?'สวัสดีครับ ผมชื่อน้อง Mito บอกระดับชั้นกับเป้าหมายได้เลย ผมจะช่วยเลือกคอร์สและพาไปสมัครครับ':isStudy?'วันนี้อยากติวเรื่องอะไรครับ? ให้ผมใบ้ทีละขั้น ออกโจทย์ หรือช่วยจัดเวลาอ่านได้เลย':'สวัสดีครับ ผมน้อง Mito ถามเรื่องชีวะ เลือกคอร์ส หรือวางแผนอ่านหนังสือกับผมได้เลย');
  }
  function open(){
    if(!chat.childElementCount)reset();
    if(!dialog.open)dialog.showModal();
    chat.scrollTop=chat.scrollHeight;
  }
  q('#clear').onclick=reset;q('#close').onclick=()=>dialog.close();
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
  q('#bubble').onclick=open;
  if(area==='สมาชิก'){
    const inline=()=>{q('#bubble').hidden=document.body.classList.contains('signed')};
    new MutationObserver(inline).observe(document.body,{attributes:true,attributeFilter:['class']});
    inline();
  }
  if(area==='ห้องเรียน'){
    const adapt=()=>{q('#bubble').hidden=!!document.querySelector('.student-bridge,#os232FirstLayer')};
    new MutationObserver(adapt).observe(document.getElementById('app'),{childList:true,subtree:true});
    adapt();
  }
  if(main){
    q('#bubble').hidden=true;
    const buddy=document.querySelector('.buddy');
    buddy.removeAttribute('data-action');buddy.setAttribute('aria-label','ถามน้อง Mito AI');buddy.onclick=open;
    const ask=document.querySelector('#courses [data-action="finder"]');
    if(ask){ask.removeAttribute('data-action');ask.onclick=open}
  }
  for(const text of prompts){
    const b=document.createElement('button');b.textContent=text;
    b.onclick=()=>{input.value=text;form.requestSubmit()};q('#quick').append(b);
  }
  document.addEventListener('click',ev=>{if(ev.target.closest?.('[data-mito-open]'))open()});
  form.onsubmit=async e=>{
    e.preventDefault();
    const question=input.value.trim();
    if(!question||busy)return;
    if(/(?:\d[ -]?){9,}|\S+@\S+\.\S+|(?:password|รหัสผ่าน)\s*[:=]/i.test(question)){
      say('ช่วยลบข้อมูลส่วนตัวก่อนส่งข้อความนะครับ');return;
    }
    busy=true;form.querySelector('button').disabled=true;q('#clear').disabled=true;
    input.value='';say(question,'user');
    const wait=say('กำลังคิดคำตอบ…');
    try{
      if(location.protocol==='file:')throw Error();
      const cfg=window.AREWARIN_CONFIG;
      if(!cfg?.SUPABASE_URL||!cfg.SUPABASE_ANON_KEY)throw Error();
      const endpoint=new URL('/functions/v1/bioare-mito',cfg.SUPABASE_URL);
      const topic=main?location.hash.slice(1,48).replace(/[^a-z-]/gi,''):new URLSearchParams(location.search).get('title')||'';
      const res=await fetch(endpoint,{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json',apikey:cfg.SUPABASE_ANON_KEY},body:JSON.stringify({question,history,page:area,topic}),signal:AbortSignal.timeout(30000)});
      if(res.status===429){wait.textContent='ขณะนี้ถึงโควตาการใช้งานแล้ว ลองอีกครั้งภายหลังนะครับ';return}
      if(!res.ok)throw Error();
      const data=await res.json();
      if(!data.reply)throw Error();
      wait.textContent=data.reply;
      history.push({role:'user',text:question},{role:'model',text:data.reply});history=history.slice(-6);
      if(data.course?.id){
        const params=new URLSearchParams({course:data.course.id,title:data.course.title,source:'mito'});
        link(wait,['สมัคร '+data.course.title,'register/index.html?'+params]);
      }else if(Object.hasOwn(links,data.action))link(wait,links[data.action]);
    }catch{
      wait.textContent='ยังเชื่อมต่อ AI ไม่ได้ ลองอีกครั้งหรือเลือกทางลัดด้านล่างได้เลยครับ';
      for(const key of ['courses','calendar','register','contact'])link(wait,links[key]);
    }finally{
      busy=false;form.querySelector('button').disabled=false;q('#clear').disabled=false;
      chat.scrollTop=chat.scrollHeight;
    }
  };
})();
