'use strict';
(()=>{
  const reel=$('.school-reel'),port=$('.school-window'),pause=$('#schoolPause');
  let data=window.bioareSiteDefaults, paused=reduced.matches, onscreen=false, hovered=false;
  let frame,position=0,last=0,hold=0,period=0;
  function move(now){
    frame=null;
    if(!period||paused||!onscreen||hovered||document.hidden)return;
    if(now>hold){
      position=(position+Math.min(55,now-(last||now))*.032)%period;
      port.scrollLeft=position;
    }
    last=now;
    frame=requestAnimationFrame(move);
  }
  function start(){
    cancelAnimationFrame(frame);
    last=0;
    pause.textContent=paused?'▶':'Ⅱ';
    pause.setAttribute('aria-label',paused?'เริ่มเลื่อน':'หยุดเลื่อน');
    frame=requestAnimationFrame(move);
  }
  function measure(){
    const first=reel.firstElementChild;
    const width=first?.offsetWidth||0;
    period=width>port.clientWidth?width:0;
    $('.rail-nav').hidden=!period;
    if(first?.nextElementSibling)first.nextElementSibling.hidden=!period;
    position=port.scrollLeft=0;
    start();
  }
  function schools(names){
    $('#schools').hidden=!names.length;
    const strip=document.createElement('ul');
    for(const name of names){
      const li=document.createElement('li');
      li.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 27V12l12-7 12 7v15M1 27h30M10 27V16h12v11M16 16v11M16 5V1h7v3h-7M7 15v3m18-3v3"/></svg>';
      li.append(name);strip.append(li);
    }
    const clone=strip.cloneNode(true);
    clone.setAttribute('aria-hidden','true');
    reel.replaceChildren(strip,clone);
    measure();
  }
  function step(dir){
    if(!period)return;
    const stops=Array.from(reel.firstElementChild.children,n=>n.offsetLeft);
    const value=port.scrollLeft%period;
    const target=dir>0?stops.find(x=>x>value+3)??0:stops.reverse().find(x=>x<value-3)??stops[0];
    position=target;
    port.scrollTo({left:target,behavior:reduced.matches?'instant':'smooth'});
    hold=performance.now()+3200;
  }
  $('.rail-nav button:first-child').onclick=()=>step(-1);
  $('.rail-nav button:last-child').onclick=()=>step(1);
  pause.onclick=()=>{paused=!paused;start()};
  port.addEventListener('keydown',e=>{
    if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}
  });
  port.onpointerenter=()=>{hovered=true;start()};
  port.onpointerleave=()=>{hovered=false;start()};
  port.onpointerdown=()=>{hold=performance.now()+4000};
  port.onscroll=()=>{if(paused||hovered||performance.now()<hold)position=port.scrollLeft};
  document.addEventListener('visibilitychange',start);
  reduced.addEventListener('change',()=>{paused=reduced.matches;start()});
  new IntersectionObserver(([e])=>{onscreen=e.isIntersecting;start()}).observe(port);
  new ResizeObserver(measure).observe(port);
  document.fonts.ready.then(measure);
  const titles={privacy:'นโยบายความเป็นส่วนตัว',refund:'นโยบายการคืนเงิน',about:'เกี่ยวกับ BioAre'};
  $$('[data-topic]').forEach(b=>b.onclick=()=>{
    modal('BioAre',titles[b.dataset.topic],'<div class="mito-paper"></div><a class="primary paper-contact" href="#contact">ติดต่อทีมงาน BioAre →</a>');
    if(b.dataset.topic==='refund'){
      const notice=document.createElement('strong');notice.textContent='เมื่อเริ่มคอร์สแล้ว ไม่คืนเงินทุกกรณี แต่สามารถโอนสิทธิ์ได้';
      notice.style.cssText='display:block;background:#f1eaff;border-radius:18px;padding:16px;color:#4b2f86;line-height:1.65;margin-bottom:16px';
      $('.mito-paper').append(notice);
    }
    for(const line of String(data[b.dataset.topic]||'').split(/\n+/).filter(Boolean)){
      const p=document.createElement('p'),match=line.match(/^\s*•\s*(.+?)\s*(คืน\s*\d+%)\s*$/);
      if(match){p.className='refund-row';p.textContent=match[1];const pct=document.createElement('b');pct.textContent=match[2];p.append(pct)}
      else p.textContent=line;
      $('.mito-paper').append(p);
    }
  });
  function renderSite(settings){
    data={...window.bioareSiteDefaults,...settings};
    const copyright=document.querySelector('.foot-base span');
    if(copyright)copyright.textContent='© '+new Date().getFullYear()+' BioAre';
    window.BioGifts.render(document.getElementById('gifts'),Array.isArray(data.gifts)?data.gifts.filter(g=>g.place!=='member'):[]);
    window.MitoNews.render(document.getElementById('mitoNews'),data);
    schools(data.schools);
    const copy=data.copy||{};
    function set(node,key){
      if(node&&typeof copy[key]==='string'&&copy[key].trim())node.textContent=copy[key];
    }
    const headline=$('#welcome h1'),title=$('.hero .copy h2');
    if(headline&&copy.welcomeTitle)headline.firstChild.textContent=copy.welcomeTitle;
    if(title&&copy.heroTitle)title.firstChild.textContent=copy.heroTitle;
    if(copy.welcomeText&&headline){
      const text=headline.nextElementSibling;
      text.replaceChildren();
      String(copy.welcomeText).split('\n').forEach((s,i)=>{if(i)text.append(document.createElement('br'));text.append(s)});
    }
    set(title?.querySelector('em'),'heroAccent');
    set(title?.nextElementSibling,'heroText');
    set($('#courses h2 + p'),'courseNote');
    const tutor=$('#teachers .ar-bio');
    if(tutor){
      set(tutor.querySelector('small'),'role');set(tutor.querySelector('strong'),'fullName');
      const facts=tutor.querySelectorAll('.ar-facts b,.ar-facts span');
      ['degree','school','experience','award'].forEach((key,i)=>set(facts[i],key));
      const video=tutor.querySelector('.ar-links a[target="_blank"]');
      if(video&&/^https:\/\//i.test(copy.video))video.href=copy.video;
    }
    for(const key of ['why','journey','schools','faq']){
      const section=$('#'+key);
      if(section){const hide=data.sections?.[key]===false||(key==='schools'&&!data.schools.length);section.hidden=hide;section.style.display=hide?'none':''}
    }
    $$('#faq [data-extra]').forEach(el=>el.remove());
    if(Array.isArray(data.faqExtra))for(const pair of data.faqExtra){
      if(!pair?.q||!pair.a)continue;
      const details=document.createElement('details'),summary=document.createElement('summary'),answer=document.createElement('p');
      details.dataset.extra='true';summary.textContent=pair.q;answer.textContent=pair.a;
      details.append(summary,answer);$('#faqList').append(details);
    }

    document.dispatchEvent(new CustomEvent('bio-course-links',{detail:data.courseLinks}));
    for(const key of ['institution','address','phone','email']){
      const el=$('#'+key);
      (el.querySelector('b')||el).textContent=data[key]||'';
      el.hidden=!data[key];
    }
    $('#address').parentElement.hidden=!data.address;
    $('#phone').href='tel:'+data.phone.replace(/[^+0-9]/g,'');
    $('#email').href='mailto:'+data.email;
    for(const key of ['line','facebook','registry']){
      const el=$('#'+key);
      el.hidden=!/^https:\/\//i.test(data[key]);
      if(!el.hidden)el.href=data[key];
    }
    $$('#why article').forEach((el,i)=>{
      $('h3',el).textContent=data.benefits[i][0];
      $('p',el).textContent=data.benefits[i][1];
    });
    for(const key of ['welcome','home']){
      if(!Array.isArray(data[key])||!data[key].length)continue;
      const posters=data[key].filter(x=>/^https:\/\//i.test(x.image)&&x.alt&&x.active!==false)
        .map(x=>({image:x.image,alt:x.alt,href:'#courses',button:'ดูคอร์สเรียน'}));
      $(key==='welcome'?'#welcome':'.hero').dispatchEvent(new CustomEvent('bio-posters',{detail:posters.concat(content[key])}));
    }
  }
  renderSite({});
  const cfg=window.AREWARIN_CONFIG;
  if(window.parent!==window&&new URLSearchParams(location.search).get('studioPreview')==='1'){
    window.addEventListener('message',event=>{
      if(event.origin!==location.origin||event.source!==window.parent||event.data?.type!=='bioare-draft'||!event.data.content)return;
      renderSite(event.data.content);
      const section=document.getElementById(event.data.focus);
      if(section&&!section.hidden)requestAnimationFrame(()=>section.scrollIntoView({block:'start',behavior:'instant'}));
    });
  }else if(cfg?.SUPABASE_URL)fetch(cfg.SUPABASE_URL+'/rest/v1/bioare_site?select=content&id=eq.1',{cache:'no-store',headers:{apikey:cfg.SUPABASE_ANON_KEY},signal:AbortSignal.timeout(6000)})
    .then(r=>r.ok?r.json():[]).then(rows=>{if(rows?.[0]?.content)renderSite(rows[0].content)}).catch(()=>{});
})();
