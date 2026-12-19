'use strict';
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const dialog = $('dialog');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const twoDigits = n => String(n).padStart(2, '0');

const content = window.bioAreContent;
const teachers = content.teachers.filter(t => t.active).sort((a,b) => Number(!!b.featured) - Number(!!a.featured));
if (!teachers.some(t => t.id === 'ar')) $('.photo-slide').remove();

// Full-image posters can use a separate mobile crop. Keep the original decks as a fallback.
function insertPosters(deck, posters, isWelcome) {
  const stage = $('.stage',deck);
  for (const poster of [...posters].reverse()) {
    if ((!poster.image && !poster.video) || !poster.alt || poster.active === false) continue;
    const slide = document.createElement('article');
    slide.className = 'slide poster';
    const link = document.createElement('a');
    link.href = isWelcome ? '#home' : (poster.href || '#courses');
    const picture = document.createElement('picture');
    if (poster.mobile) {
      const mobile = document.createElement('source');
      mobile.media = '(max-width: 700px)';
      mobile.srcset = poster.mobile;
      picture.append(mobile);
    }
    const img = new Image();
    img.alt = poster.alt;
    img.onerror = () => {
      if ($('source',picture)) $('source',picture).remove();
      else { img.onerror = null; img.src = 'website/assets/sky.webp'; }
    };
    img.src = poster.image || 'website/assets/sky.webp';
    picture.append(img);
    if (poster.video) {
      const video = document.createElement('video');
      video.muted = video.loop = video.playsInline = true;
      video.preload = 'none';
      video.poster = img.src;
      video.src = poster.video;
      video.setAttribute('aria-label',poster.alt);
      video.onerror = () => video.replaceWith(picture);
      link.append(video);
    } else link.append(picture);
    if (isWelcome || poster.button) {
      const cta = document.createElement('span');
      cta.className = 'primary';
      cta.textContent = (isWelcome ? 'เข้าสู่เว็บไซต์' : poster.button) + ' →';
      link.append(cta);
    }
    slide.append(link);
    stage.prepend(slide);
  }
}
insertPosters($('#welcome'),content.welcome,true);
insertPosters($('.hero'),content.home,false);

// Keep the welcome and course decks independent. An offscreen deck never advances.
function setupCarousel(deck, interval) {
  let slides = $$('.slide', deck);
  const controls = $('.controls', deck);
  controls.append($('#controls').content.cloneNode(true));
  const toggle = $('.toggle', controls);
  $('.total', controls).textContent = twoDigits(slides.length);
  let current = 0, visible = false, paused = reduced.matches, timer;
  function schedule() {
    clearTimeout(timer);
    const usingLink = $('.slide:focus-within', deck);
    $$('video',deck).forEach(v => {
      if (visible && !paused && !document.hidden && !dialog.open && v.closest('.active')) v.play().catch(()=>{});
      else v.pause();
    });
    if (visible && !paused && !document.hidden && !usingLink && !dialog.open) {
      timer = setTimeout(() => show(current + 1), interval);
    }
  }
  function show(index) {
    current = (index + slides.length) % slides.length;
    slides.forEach((s, i) => {
      s.classList.toggle('active', i === current);
      s.inert = i !== current;
    });
    $('.number', controls).textContent = twoDigits(current + 1);
    $('.track i', controls).style.width = 100 * (current + 1) / slides.length + '%';
    controls.setAttribute('aria-label', 'ภาพที่ ' + (current + 1) + ' จาก ' + slides.length);
    schedule();
  }
  function setPause(state) {
    paused = state;
    toggle.setAttribute('aria-label', paused ? 'เล่นสไลด์' : 'หยุดสไลด์');
    $('use', toggle).setAttribute('href', paused ? '#play' : '#pause');
    deck.classList.toggle('paused', paused);
    schedule();
  }
  $('.prev', controls).onclick = () => show(current - 1);
  $('.next', controls).onclick = () => show(current + 1);
  toggle.onclick = () => setPause(!paused);
  deck.addEventListener('keydown', e => {
    if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
    if (e.target.closest('.slide')) toggle.focus({preventScroll:true});
    show(current + (e.key === 'ArrowRight' ? 1 : -1));
  });
  let touch;
  deck.addEventListener('touchstart', e => {
    touch = e.touches.length === 1 ? e.touches[0] : null;
    clearTimeout(timer);
  }, {passive:true});
  deck.addEventListener('touchend', e => {
    const end = e.changedTouches[0];
    if (touch) {
      const dx = end.clientX - touch.clientX;
      if (Math.abs(dx) > Math.max(50, Math.abs(end.clientY - touch.clientY) * 1.4)) {
        show(current + (dx < 0 ? 1 : -1));
      }
    }
    touch = null;
    schedule();
  });
  deck.addEventListener('touchcancel', schedule);
  deck.addEventListener('focusin', schedule);
  deck.addEventListener('focusout', () => queueMicrotask(schedule));
  reduced.addEventListener('change', e => setPause(e.matches));
  document.addEventListener('bio-motion',e => setPause(!e.detail));
  document.addEventListener('visibilitychange', schedule);
  new MutationObserver(schedule).observe(dialog, {attributes:true, attributeFilter:['open']});
  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .42;
    schedule();
  }, {threshold:[0,.42]}).observe(deck);
  deck.addEventListener('bio-posters',event=>{
    $$('.slide.poster',deck).forEach(el=>el.remove());
    insertPosters(deck,event.detail,deck.id==='welcome');
    slides=$$('.slide',deck);
    $('.total',controls).textContent=twoDigits(slides.length);
    show(0);
  });
  setPause(paused);
  show(0);
  return slide => show(slide ? slides.indexOf(slide) : 0);
}
const resetWelcome = setupCarousel($('#welcome'), 7000);
const resetHero = setupCarousel($('.hero'), 8500);

const navbar = $('#navbar'), burger = $('#burger'), shelf = $('#shelf');
function menu(open) {
  $('#links').classList.toggle('open', open);
  burger.setAttribute('aria-expanded', open);
  $('use', burger).setAttribute('href', open ? '#close' : '#menu');
  if (!open) library(false);
}
function library(open) {
  $('#submenu').hidden = !open;
  shelf.setAttribute('aria-expanded', open);
}
burger.onclick = () => menu(burger.getAttribute('aria-expanded') !== 'true');
shelf.onclick = () => library($('#submenu').hidden);
document.addEventListener('click', e => {
  if (!navbar.contains(e.target) || e.target.closest('a')) menu(false);
  else if (!e.target.closest('.library')) library(false);
});
document.addEventListener('focusin', e => {
  if (!navbar.contains(e.target)) menu(false);
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (!$('#submenu').hidden) { library(false); shelf.focus(); }
  else if ($('#links').classList.contains('open')) { menu(false); burger.focus(); }
});
function syncNav() {
  const top = !document.body.classList.contains('home') && scrollY < 24;
  navbar.inert = top;
  if (top) menu(false);
  $('.buddy').hidden = scrollY < $('#welcome').offsetHeight * .75;
}
addEventListener('scroll', syncNav, {passive:true});
addEventListener('resize', () => { menu(false); syncNav(); });
syncNav();

// A welcome CTA always lands at the top of Home, with a relevant next action.
const heroIntro = $('.hero .slide:not(.poster) .copy');
const originalIntro = heroIntro.innerHTML;
let intent;
$('#welcome').addEventListener('click', e => {
  const link = e.target.closest('a[href="#home"]');
  if (link) intent = link.dataset.intent;
});
function route() {
  const hash = location.hash;
  const home = hash !== '' && hash !== '#welcome';
  document.body.classList.toggle('home', home);
  if (hash === '#home' || hash === '#main') {
    heroIntro.innerHTML = originalIntro;
    if (intent === 'quiz' || intent === 'courses') {
      const quiz = intent === 'quiz';
      $('.eyebrow',heroIntro).textContent = quiz ? '✦  Bio Quiz' : '✦  BioAre Courses';
      $('h2',heroIntro).innerHTML = quiz ? 'ชวนคิด<br><em>วันละข้อ</em>' : 'คอร์สเรียน<br><em>กับครูพี่อาร์</em>';
      $('p',heroIntro).textContent = quiz ? 'ฝึกชีวะกับไมโท พร้อมคำใบ้และเฉลย' : 'ทบทวนเนื้อหาและฝึกโจทย์ให้ตรงสนามสอบ';
      const link = document.createElement('a');
      link.className = 'primary';
      link.href = quiz ? '#quiz' : '#courses';
      link.textContent = quiz ? 'เริ่มทำโจทย์ →' : 'ดูคอร์สเรียน →';
      $('.primary',heroIntro).replaceWith(link);
      resetHero(heroIntro.closest('.slide'));
    } else resetHero();
    intent = undefined;
    $('#home').focus({preventScroll:true});
    window.scrollTo({top:0,behavior:'instant'});
  } else if (!home) {
    resetWelcome();
    window.scrollTo({top:0,behavior:'instant'});
  } else if (document.getElementById(hash.slice(1))) {
    document.getElementById(hash.slice(1)).scrollIntoView();
  }
  syncNav();
}
addEventListener('hashchange',route);
route();

const programs = content.programs.filter(p => teachers.some(t => t.id === p.teacher));
const levels = [...new Set(programs.flatMap(p => [p.level,p.extraLevel]).filter(Boolean))];
const teacherName = program => teachers.find(t => t.id === program.teacher).name;
const matchesLevel = (p,level) => p.level === level || p.extraLevel === level;
function catalog(filter, teacherId) {
  $$('#filters button').forEach(b => b.setAttribute('aria-pressed', b.textContent === filter));
  $('#catalog').replaceChildren();
  for (const practice of [false,true]) {
    for (const p of programs) {
      if (practice && !p.practice) continue;
      if (teacherId ? p.teacher !== teacherId : (filter === 'แนะนำ' ? practice : !matchesLevel(p,filter))) continue;
      const card = document.createElement('button');
      card.className = 'card';
      card.dataset.variant = practice ? 'practice' : 'lesson';
      card.innerHTML = '<small></small><h3></h3><p></p><span class="tag"></span>';
      $('small',card).textContent = p.extraLevel ? 'ม.3–5' : p.level;
      $('h3',card).textContent = practice ? p.practice : p.course;
      $('p',card).textContent = practice ? p.practiceDescription : p.description;
      $('.tag',card).textContent = teacherName(p);
      card.onclick = () => courseInfo(p,practice);
      $('#catalog').append(card);
    }
  }
}
for (const label of ['แนะนำ', ...levels]) {
  const button = document.createElement('button');
  button.textContent = label;
  button.onclick = () => catalog(label);
  $('#filters').append(button);
}
catalog('แนะนำ');
$('#team').hidden = !teachers.length;
for (const t of teachers) {
  const card = document.createElement('article');
  card.className = 'card teacher' + (t.featured ? ' lead' : '');
  card.innerHTML = '<span class="initial"></span><div><small></small><h2></h2><strong></strong><p></p></div>';
  $('.initial',card).textContent = t.name.replace(/^พี่/,'').replace(/^[เแโใไ]/,'').slice(0,1);
  $('small',card).textContent = t.role || t.subject;
  $('h2',card).textContent = 'ครู'+t.name;
  $('strong',card).textContent = t.fullName || '';
  $('p',card).textContent = t.bio;
  if (t.introduction) {
    const intro = document.createElement('p');
    intro.textContent = t.introduction;
    $('div',card).append(intro);
  }
  if (t.featured) {
    const link = document.createElement('a');
    link.className = 'primary';
    link.href = '#courses';
    link.textContent = 'ดูคอร์สของ'+t.name+' →';
    link.onclick = () => catalog(t.name,t.id);
    $('div',card).append(link);
  }
  const portrait = new Image();
  portrait.alt = t.name;
  portrait.referrerPolicy = 'no-referrer';
  portrait.onload = () => {
    if (t.featured) {
      const frame = document.createElement('div');
      frame.className = 'portrait';
      frame.append(portrait);
      $('.initial',card).replaceWith(frame);
    } else $('.initial',card).replaceWith(portrait);
  };
  portrait.src = t.photo;
  $('#teachers').append(card);
}

// Only local, fixed copy is used in the dialogs.
function modal(label, title, body) {
  $('.dialogBody').innerHTML = '<small>'+label+'</small><h2 id="dialogTitle" tabindex="-1">'+title+'</h2>'+body;
  if (!dialog.open) dialog.showModal();
  $('#dialogTitle').focus({preventScroll:true});
  dialog.scrollTop = 0;
}
$('.dismiss').onclick = () => dialog.close();
dialog.addEventListener('click', e => {
  if (e.target === dialog || e.target.closest('a')) dialog.close();
});
function courseInfo(p, practice, recommendation = '') {
  const level = p.extraLevel ? 'ม.3–5' : p.level;
  const tutor = teacherName(p);
  const name = practice ? p.practice : p.course;
  const description = practice ? p.practiceDescription : p.description;
  const source=catalogSources.get(name);
  const courseId=source?.id||courseLinks[name];
  modal(level+' · '+tutor, name, '<p>'+description+'</p>' +
    (recommendation ? '<p>'+recommendation+'</p>' : '') +
    '<p>เลือก '+tutor+' และชื่อคอร์สนี้ในหน้าสมัครเรียน เพื่อตรวจสอบรอบที่เปิดและค่าเรียน</p>' +
    '<a class="primary" href="./register/index.html?source=main-website&amp;title='+encodeURIComponent(source?.name||name)+(courseId?'&amp;course='+encodeURIComponent(courseId):'')+'">ไปหน้าสมัครเรียน →</a>' +
    (recommendation ? '<button class="link" data-action="finder">เลือกใหม่</button>' : ''));
}
function help() {
  modal('BioAre','ให้ไมโทช่วยอะไรดี?',
    '<img src="website/assets/welcome.webp" alt=""><button class="choice" data-action="finder">ช่วยเลือกคอร์สเรียน</button>'+
    '<a class="choice" href="#journey">อยากเริ่มเรียนจากศูนย์</a><a class="choice" href="#faq">วิธีสมัครเรียน</a>'+
    '<a class="choice" href="./library/index.html?section=sheets">หาชีทสรุป</a>'+
    '<a class="choice" target="_blank" rel="noopener" href="https://lin.ee/JLiQSeC">ติดต่อทีมงานทาง LINE</a>');
}
function finder(answers = []) {
  if (!programs.length) return modal('BioAre','สอบถามคอร์สเรียน','<a class="choice" target="_blank" rel="noopener" href="https://lin.ee/JLiQSeC">ติดต่อทีมงานทาง LINE</a>');
  const [level, goal, experience] = answers;
  const available = programs.filter(p => matchesLevel(p, levels[level]));
  const questions = ['ตอนนี้เรียนระดับไหน?', 'เป้าหมายของเราคืออะไร?', 'อยากเริ่มเรียนแบบไหน?'];
  if (answers.length === 3) {
    const program = available[goal];
    const intensive = experience === 2 && !!program.practice;
    const tips = ['เริ่มจากสรุปคำศัพท์สำคัญและวาดแผนภาพก่อนทำโจทย์ในแต่ละบท',
      'ลองทำโจทย์สั้น ๆ ก่อนเรียน แล้วเน้นทบทวนบทที่ยังไม่มั่นใจ',
      'ลองฝึกจับเวลาและจดสาเหตุที่พลาดหลังทำโจทย์แต่ละชุด'];
    return courseInfo(program, intensive, 'เป้าหมายของเรา · '+program.goal+'<br>'+tips[experience]);
  }
  const options = [levels,available.map(p => p.goal),['เริ่มจากพื้นฐาน','ทบทวนบทที่ยังไม่แม่น','เข้าใจแล้ว อยากฝึกโจทย์']][answers.length];
  modal('ไมโทช่วยเลือก · '+(answers.length+1)+' / 3', questions[answers.length],
    options.map(item => '<button class="choice">'+item+'</button>').join('')+
    (answers.length ? '<button class="link prevStep">ย้อนกลับ</button>' : ''));
  $$('.choice',dialog).forEach((b,i) => b.onclick = () => finder([...answers,i]));
  if (answers.length) $('.prevStep').onclick = () => finder(answers.slice(0,-1));
}
document.addEventListener('click', e => {
  const action = e.target.closest('[data-action]')?.dataset.action;
  if (action === 'finder') finder();
  if (action === 'help') help();
});

const steps = [
  ['ปูพื้นฐาน','เริ่มจากคำที่เจอบ่อย เช่น เซลล์ เนื้อเยื่อ และอวัยวะ แล้วลองอธิบายความหมายด้วยคำของตัวเอง','ค้นหาคอร์สเริ่มต้น','finder'],
  ['เชื่อมโยง','ใช้ภาพและแผนผังเชื่อมสิ่งที่เรียน เช่น จากโครงสร้างของปอดไปสู่การแลกเปลี่ยนแก๊ส','เปิดตำรา','./library/index.html?section=books'],
  ['ฝึกโจทย์','ฝึกแยกคำสำคัญในโจทย์ อธิบายเหตุผลก่อนเลือกคำตอบ แล้วตรวจคำอธิบาย','ลองทำ Bio Quiz','#quiz'],
  ['เตรียมสอบ','เลือกสนามสอบที่สนใจ วางแผนย้อนจากวันสอบ แล้วฝึกทำข้อสอบเก่าแบบจับเวลา','ไปคลังข้อสอบ','./library/index.html?section=exams']
];
steps.forEach(([label,desc,cta,target],i) => {
  const step = document.createElement('button');
  step.innerHTML = '<span>0'+(i+1)+'</span>'+label;
  step.onclick = () => {
    $$('#steps button').forEach(b => b.setAttribute('aria-pressed', b === step));
    $('#stepInfo').innerHTML = '<p>'+desc+'</p>'+(target === 'finder'
      ? '<button class="link" data-action="finder">'+cta+' →</button>'
      : '<a class="link" href="'+target+'">'+cta+' →</a>');
  };
  $('#steps').append(step);
});
$('#steps button').click();

// One rotating question per local calendar day. Only save a completion date.
const questions = [
  ['ออร์แกเนลล์ใดสร้าง ATP ส่วนใหญ่ในเซลล์สัตว์ที่ใช้ออกซิเจน?', ['ไรโบโซม','ไมโทคอนเดรีย','กอลจิบอดี','ไลโซโซม'], 1, 'ที่เยื่อชั้นในของไมโทคอนเดรียมีเอนไซม์ ATP synthase ทำหน้าที่สร้าง ATP', 'ลองนึกถึงชื่อน้องไมโทดูนะ'],
  ['โครงสร้างใดทำหน้าที่สังเคราะห์โปรตีน?', ['ไรโบโซม','แวคิวโอล','ผนังเซลล์','เซนทริโอล'], 0, 'ไรโบโซมอ่านรหัสบน mRNA แล้วเชื่อมกรดอะมิโนเป็นสาย', 'มองหาโครงสร้างที่พบได้ทั้งในแบคทีเรียและเซลล์สัตว์'],
  ['เบสใดจับคู่กับอะดีนีน (A) ใน DNA สายคู่?', ['ยูราซิล','กวานีน','ไทมีน','ไซโทซีน'], 2, 'ใน DNA เบส A จับคู่กับ T ส่วนเบส G จับคู่กับ C', 'ยูราซิลพบใน RNA แทนไทมีน'],
  ['พืชลำเลียงน้ำจากรากขึ้นสู่ใบผ่านเนื้อเยื่อใด?', ['โฟลเอ็ม','ไซเล็ม','เอพิเดอร์มิส','คอร์ก'], 1, 'ไซเล็มลำเลียงน้ำและแร่ธาตุ ส่วนโฟลเอ็มลำเลียงน้ำตาล', 'มองหาเนื้อเยื่อลำเลียงที่เป็นส่วนหลักของเนื้อไม้'],
  ['เซลล์ใดลำเลียงออกซิเจนในเลือดของคนเป็นหลัก?', ['เซลล์ประสาท','เกล็ดเลือด','เม็ดเลือดขาว','เม็ดเลือดแดง'], 3, 'ฮีโมโกลบินในเม็ดเลือดแดงจับกับออกซิเจนและขนส่งไปยังเนื้อเยื่อ', 'สีของฮีโมโกลบินเป็นคำใบ้'],
  ['การสังเคราะห์ด้วยแสงในใบพืชเกิดที่ใด?', ['นิวเคลียส','ไรโบโซม','คลอโรพลาสต์','ไลโซโซม'], 2, 'คลอโรพลาสต์มีคลอโรฟิลล์สำหรับดูดกลืนพลังงานแสง', 'ออร์แกเนลล์นี้มีรงควัตถุที่ทำให้ใบไม้มีสีเขียว'],
  ['อวัยวะใดของคนเป็นบริเวณหลักในการดูดซึมสารอาหาร?', ['ลำไส้เล็ก','หลอดอาหาร','กระเพาะอาหาร','ลำไส้ใหญ่'], 0, 'วิลลัสและไมโครวิลลัสในลำไส้เล็กช่วยเพิ่มพื้นที่ผิวในการดูดซึม', 'ผนังด้านในมีส่วนยื่นคล้ายนิ้วมือเรียกว่าวิลลัส']
];
const now = new Date();
const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000;
const [question, options, key, reason, hint] = questions[today % questions.length];
$('#question').textContent = question;
function answer(index) {
  const buttons = $$('#answers button');
  if (index !== key) {
    buttons[index].classList.add('retry');
    $('#feedback').textContent = 'ลองอีกครั้งนะ · ' + hint;
    return;
  }
  buttons.forEach(b => { b.disabled = true; b.classList.remove('retry'); });
  buttons[key].classList.add('correct');
  $('#feedback').innerHTML = '<strong>✦ เก่งมาก ตอบถูกแล้ว!</strong> ' + reason;
  $('.quiz').classList.add('won');
  try { BioPrefs.set('quiz-day',String(today)); } catch {}
}
options.forEach((label,i) => {
  const b = document.createElement('button');
  b.textContent = 'ABCD'[i] + '. ' + label;
  b.onclick = () => answer(i);
  $('#answers').append(b);
});
try { if (BioPrefs.get('quiz-day') === String(today)) answer(key); } catch {}

// Show only published reviews. Keep the link to Review Center available offline.
async function loadReviews() {
  const { SUPABASE_URL: url, SUPABASE_ANON_KEY: apikey } = window.AREWARIN_CONFIG || {};
  if (!url || !apikey) return;
  try {
    const response = await fetch(url + '/rest/v1/reviews?select=review_text,course_name&active=eq.true&order=featured.desc,sort_order.asc,created_at.desc&limit=100',
      { headers:{apikey}, signal: AbortSignal.timeout(7000) });
    if (!response.ok) return;
    const reviews = (await response.json()).filter(item => item.review_text);
    if (!reviews.length) return;
    const filter = $('#reviewCourse');
    $('#courseLabel').hidden = false;
    filter.add(new Option('ทุกคอร์ส',''));
    for (const name of new Set(reviews.map(r=>r.course_name).filter(Boolean))) filter.add(new Option(name,name));
    let index=0, results=reviews;
    const pager=$('#reviewPager');
    const quotes=$('#quotes');
    const full=$('#readQuote');
    function display(offset=0){
      index=(index+offset+results.length)%results.length;
      const current=results[index];
      quotes.replaceChildren();
      const paragraph=document.createElement('p');
      const course=document.createElement('small');
      paragraph.textContent=current.review_text;
      course.textContent=current.course_name||'นักเรียน BioAre';
      quotes.append(paragraph,course);
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches && !document.body.classList.contains('still')){
        quotes.animate([{opacity:.25,transform:'translateX(8px)'},{opacity:1,transform:'none'}],{duration:260});
      }
      pager.hidden=results.length<2;
      $('span',pager).textContent=twoDigits(index+1)+' / '+twoDigits(results.length);
      full.hidden=paragraph.scrollHeight<=paragraph.clientHeight+1;
      full.onclick=()=>{
        modal('BioAre','เสียงจากรุ่นพี่','<p class="full-review"></p><small class="review-tag"></small>');
        $('.full-review').textContent=current.review_text;
        $('.review-tag').textContent=course.textContent;
      };
    }
    filter.onchange=()=>{
      results=reviews.filter(r=>!filter.value||r.course_name===filter.value);
      index=0;display();
      $('.story-actions a').href='./reviews/index.html'+(filter.value?'?course='+encodeURIComponent(filter.value):'');
    };
    $('button:first-child',pager).onclick=()=>display(-1);
    $('button:last-child',pager).onclick=()=>display(1);
    let start;
    const note=$('.voice-note');
    note.addEventListener('touchstart',e=>{start=e.touches[0]},{passive:true});
    note.addEventListener('touchend',e=>{
      if(!start||results.length<2)return;
      const dx=e.changedTouches[0].clientX-start.clientX;
      const dy=e.changedTouches[0].clientY-start.clientY;
      if(Math.abs(dx)>55 && Math.abs(dx)>2*Math.abs(dy)) display(dx<0?1:-1);
      start=null;
    });
    display();
    new ResizeObserver(()=>{
      const p=$('p',quotes);
      full.hidden=p.scrollHeight<=p.clientHeight+1;
    }).observe(quotes);
  } catch { /* The review summary is optional. */ }
}
loadReviews();
