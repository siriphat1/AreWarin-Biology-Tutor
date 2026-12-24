(() => {
'use strict';
const cfg = window.BIOARE_CONFIG;
const $ = id => document.getElementById(id);
const all = selector => [...document.querySelectorAll(selector)];
const clean = s => (s || '').replace(/\s+/g, ' ').trim();
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const criteria = [
  ['clarity','ความชัดเจนของการอธิบาย'], ['content','เนื้อหามีประโยชน์'],
  ['delivery','รูปแบบการบรรยาย'], ['interaction','การมีส่วนร่วม'],
  ['usefulness','นำความรู้ไปใช้ได้'], ['overall','ความพึงพอใจโดยรวม']
];
const about = [
  ['school','โรงเรียน'], ['grade','ระดับชั้น'], ['nickname','ชื่อเล่น'],
  ['full_name','ชื่อ–นามสกุล'], ['topic','หัวข้อการบรรยาย']
];
const steps = all('aside li');
const form = $('feedback-form');
const review = $('review');
const consent = $('privacy-consent');
let step = 0, session = null, questions = [], version, busy = false, openCourses = [], openGroups = [], promoTimer = null, promoPromise = null;

function element(tag, text, className) {
  const el = document.createElement(tag);
  if (text != null) el.textContent = text;
  if (className) el.className = className;
  return el;
}

async function request(path, data) {
  const headers = {apikey: cfg.publishableKey, 'Content-Type': 'application/json'};
  const options = {headers};
  if (data) {
    headers.Prefer = 'return=minimal';
    options.method = 'POST';
    options.body = JSON.stringify(data);
  }
  const res = await fetch(cfg.url + '/rest/v1/' + path, options);
  if (!res.ok) throw new Error('HTTP ' + res.status);
  if (!data) return res.json();
}

function makeUUID() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const h = Array.from(bytes, x => x.toString(16).padStart(2, '0')).join('');
  return [h.slice(0,8), h.slice(8,12), h.slice(12,16), h.slice(16,20), h.slice(20)].join('-');
}

function renderRatings() {
  criteria.forEach(([key, label], i) => {
    const group = element('div', null, 'question');
    group.setAttribute('role', 'radiogroup');
    group.setAttribute('aria-required', 'true');
    group.setAttribute('aria-label', label);
    const scale = element('div', null, 'scale');
    for (let n = 1; n <= 5; n++) {
      const option = element('label');
      const radio = element('input');
      radio.type = 'radio';
      radio.name = key;
      radio.value = n;
      radio.setAttribute('aria-label', n + ' จาก 5');
      option.append(radio, element('span', n));
      scale.append(option);
    }
    group.append(element('span', (i+1) + '. ' + label + ' *'), scale);
    $('ratings').append(group);
  });
}

function renderQuestions() {
  const root = $('extra-questions');
  root.replaceChildren();
  if (!questions.length) return;
  const heading = element('h3', 'คำถามเพิ่มเติมจากพี่อาร์');
  heading.style.marginTop = '25px';
  root.append(heading);
  for (const q of questions) {
    const div = element('div', null, 'field');
    div.style.marginTop = '14px';
    const label = element('label', q.label + (q.required ? ' *' : ' (ไม่บังคับ)'), 'label');
    let input;
    if (q.kind === 'choice' || q.kind === 'scale') {
      input = element('select');
      const options = q.kind === 'scale' ? [1,2,3,4,5] : (Array.isArray(q.options) ? q.options : []);
      input.add(new Option('เลือกคำตอบ', ''));
      options.slice(0,20).forEach(value => input.add(new Option(value, value)));
    } else {
      input = element(q.kind === 'long' ? 'textarea' : 'input');
      input.maxLength = q.kind === 'long' ? 1200 : 250;
    }
    input.className = 'input';
    input.required = !!q.required;
    input.id = label.htmlFor = 'extra-' + q.id;
    div.append(label, input);
    root.append(div);
  }
}

function updateCounts() {
  const count = all('#ratings input:checked').length;
  $('rating-count').textContent = 'ให้คะแนนแล้ว ' + count + ' / ' + criteria.length + ' ข้อ';
  $('length').textContent = $('message_to_are').value.length.toLocaleString('en-US') + ' / 1,500';
  for (const button of all('[data-clear]')) {
    button.hidden = !form.elements[button.dataset.clear].value;
  }
}

function clearError() {
  $('form-alert').hidden = true;
  all('#feedback-form [aria-invalid]').forEach(el => el.removeAttribute('aria-invalid'));
}
function showStep(n) {
  step = n;
  steps.forEach((line, i) => {
    $('step-' + i).hidden = i !== n;
    line.classList.toggle('done', i < n);
    if (i === n) line.setAttribute('aria-current','step');
    else line.removeAttribute('aria-current');
  });
  $('step-count').textContent = 'ขั้นตอนที่ ' + (n+1) + ' จาก 3';
  $('progress-fill').style.width = (n+1)/3*100 + '%';
  $('next-btn').textContent = n === 2 ? 'ตรวจคำตอบ →' : 'ถัดไป →';
  $('back-btn').textContent = n === 0 ? '← หน้าต้อนรับ' : '← ย้อนกลับ';
  clearError();
  updateCounts();
  $('step-' + n).querySelector('h2').focus({preventScroll:true});
  window.scrollTo(0,0);
}

function invalid(input, message) {
  const group = input.closest('.question') || input;
  group.setAttribute('aria-invalid', 'true');
  const field = group.closest('.field');
  if (field) field.append($('form-alert'));
  else group.after($('form-alert'));
  $('form-alert').textContent = message;
  $('form-alert').hidden = false;
  input.focus({preventScroll:true});
  group.scrollIntoView({block:'center'});
  return false;
}
function checkStep() {
  if (step === 0) {
    if (!clean($('school').value)) return invalid($('school'), 'กรุณากรอกชื่อโรงเรียน');
    if (!$('grade').value) return invalid($('grade'), 'กรุณาเลือกระดับชั้น');
  } else if (step === 1) {
    for (const [key, label] of criteria) {
      const radios = form.elements[key];
      if (!radios.value) return invalid(radios[0], 'ยังไม่ได้ให้คะแนนหัวข้อ “' + label + '”');
    }
  } else {
    for (const q of questions) {
      const el = $('extra-' + q.id);
      if (q.required && !clean(el.value)) return invalid(el, 'กรุณาตอบคำถาม “' + q.label + '”');
    }
  }
  return true;
}

function answers() {
  const data = {session_id: session?.id || null, privacy_version: version, custom_answers: {}};
  for (const [key] of about) data[key] = clean($(key).value) || null;
  for (const [key] of criteria) data[key] = Number(form.elements[key].value);
  for (const key of ['pace', 'difficulty']) data[key] = form.elements[key].value || null;
  data.message_to_are = $('message_to_are').value.trim() || null;
  for (const q of questions) {
    const answer = $('extra-' + q.id).value.trim();
    if (answer) data.custom_answers[q.id] = answer;
  }
  return data;
}

function showReview() {
  const data = answers();
  const choiceText = key => document.querySelector('input[name="' + key + '"]:checked + span')?.textContent;
  const scores = criteria.map(([key]) => Number(data[key] || 0));
  const avg = scores.length ? (scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
  const avgStr = avg.toFixed(1);
  const fullStars = Math.round(avg);
  const moodText = avg >= 4.5 ? 'ประทับใจสุดๆ เลย 💜' : avg >= 3.8 ? 'ขอบคุณสำหรับคะแนนนะ ✦' : 'ขอบคุณทุกคำแนะนำจากใจเลยครับ 🧬';

  const makeHeader = (ico, title, stepIndex) => {
    const h = element('div', null, 'rv-sec-head');
    const left = element('div', null, 'rv-sec-title');
    left.append(element('span', ico, 'rv-sec-ico'), element('h3', title));
    const edit = element('button', '✏️ แก้ไข', 'rv-edit-btn');
    edit.type = 'button';
    edit.setAttribute('aria-label', 'แก้ไข' + title);
    edit.onclick = () => { review.close(); showStep(stepIndex); };
    h.append(left, edit);
    return h;
  };

  $('summary').replaceChildren();

  // Top Score Hero Pill
  const hero = element('div', null, 'rv-score-hero');
  const scoreBox = element('div', null, 'rv-score-num');
  scoreBox.append(element('b', avgStr), element('small', '/ 5.0'));
  const heroCopy = element('div', null, 'rv-score-copy');
  const starRow = element('div', null, 'rv-stars-big');
  for (let n = 1; n <= 5; n++) starRow.append(element('span', '★', n <= fullStars ? 'on' : ''));
  const schoolBadge = [formatSchoolTitle(data.school), data.grade].filter(Boolean).join(' · ');
  heroCopy.append(
    element('div', moodText, 'rv-mood'),
    starRow,
    schoolBadge ? element('div', schoolBadge, 'rv-school-meta') : element('div', '', '')
  );
  hero.append(scoreBox, heroCopy);
  $('summary').append(hero);

  // Card 1: About / Student Info
  const sec1 = element('section', null, 'rv-card');
  sec1.append(makeHeader('🎓', steps[0]?.textContent || 'ข้อมูลผู้ประเมิน', 0));
  const infoGrid = element('div', null, 'rv-info-grid');
  for (const [key, label] of about) {
    const val = data[key];
    const chip = element('div', null, 'rv-info-chip' + (key === 'school' || key === 'topic' ? ' wide' : ''));
    chip.append(element('small', label), element('b', val || 'ไม่ระบุ', val ? '' : 'muted'));
    infoGrid.append(chip);
  }
  sec1.append(infoGrid);
  $('summary').append(sec1);

  // Card 2: 6 Rating Criteria with Visual Stars
  const sec2 = element('section', null, 'rv-card');
  sec2.append(makeHeader('⭐', steps[1]?.textContent || 'คะแนนประเมิน', 1));
  const rateList = element('div', null, 'rv-rate-list');
  for (const [key, label] of criteria) {
    const sc = Number(data[key] || 0);
    const row = element('div', null, 'rv-rate-row');
    const right = element('div', null, 'rv-rate-right');
    const stars = element('span', null, 'rv-stars');
    stars.setAttribute('aria-hidden', 'true');
    for (let n = 1; n <= 5; n++) stars.append(element('i', '★', n <= sc ? 'on' : ''));
    const pill = element('span', sc + '/5', 'rv-score-pill ' + (sc >= 5 ? 'top' : sc >= 4 ? 'good' : 'mid'));
    right.append(stars, pill);
    row.append(element('span', label, 'rv-rate-label'), right);
    rateList.append(row);
  }
  sec2.append(rateList);
  $('summary').append(sec2);

  // Card 3: Pace, Difficulty, Heartfelt Message & Extra Questions
  const sec3 = element('section', null, 'rv-card');
  sec3.append(makeHeader('💬', steps[2]?.textContent || 'ความคิดเห็นเพิ่มเติม', 2));
  const tagsRow = element('div', null, 'rv-tag-grid');
  const paceChip = element('div', null, 'rv-info-chip');
  paceChip.append(element('small', 'ความเร็วในการสอน'), element('b', choiceText('pace') || 'ไม่ระบุ', choiceText('pace') ? '' : 'muted'));
  const diffChip = element('div', null, 'rv-info-chip');
  diffChip.append(element('small', 'ระดับความยากของเนื้อหา'), element('b', choiceText('difficulty') || 'ไม่ระบุ', choiceText('difficulty') ? '' : 'muted'));
  tagsRow.append(paceChip, diffChip);
  sec3.append(tagsRow);

  const msgBox = element('div', null, 'rv-quote-box');
  msgBox.append(
    element('small', '💌 ข้อความถึงพี่อาร์'),
    element('p', data.message_to_are ? '“' + data.message_to_are + '”' : 'ไม่ได้พิมพ์ข้อความเพิ่มเติม', data.message_to_are ? '' : 'muted')
  );
  sec3.append(msgBox);

  if (questions.length) {
    const extraWrap = element('div', null, 'rv-extra-list');
    for (const q of questions) {
      const ans = data.custom_answers[q.id];
      const qCard = element('div', null, 'rv-extra-item');
      qCard.append(element('small', q.label), element('b', ans || 'ไม่ระบุ', ans ? '' : 'muted'));
      extraWrap.append(qCard);
    }
    sec3.append(extraWrap);
  }
  $('summary').append(sec3);

  $('submit-error').hidden = true;
  review.showModal();
  $('summary').scrollTop = 0;
  $('review-title').focus();
}

async function submit() {
  if (busy || !review.open || consent.disabled || !consent.checked) return;
  const data = {...answers(), consented_at: new Date().toISOString(), submission_ref: makeUUID()};
  busy = true;
  const buttons = all('#review button');
  buttons.forEach(button => button.disabled = true);
  const label = $('confirm').firstChild;
  label.textContent = 'กำลังส่ง…';
  $('submit-error').hidden = true;
  try {
    await request('speaker_feedback', data);
    review.close();
    form.hidden = true;
    steps.forEach(line => { line.removeAttribute('aria-current'); line.classList.add('done'); });
    $('success').hidden = false;
    $('receipt').textContent = data.submission_ref;
    renderPromoCourses(data.grade || session?.grade || '', data.school || session?.school_name || '');
    $('success').querySelector('h2').focus();
    window.scrollTo(0,0);
  } catch {
    $('submit-error').textContent = 'ยังยืนยันการส่งไม่ได้ กรุณาตรวจสอบอินเทอร์เน็ตหรือสอบถามพี่อาร์ว่ารอบนี้ยังเปิดรับคำตอบอยู่ไหม';
    $('submit-error').hidden = false;
    $('submit-error').scrollIntoView({block:'nearest'});
  } finally {
    busy = false;
    buttons.forEach(button => button.disabled = false);
    label.textContent = 'ยืนยันส่งแบบประเมิน ';
  }
}

async function loadWall() {
  const data = await request('bioare_wall_items?select=excerpt,created_at&is_public=eq.true&order=created_at.desc&limit=12');
  if (!data?.length) return;
  $('public-wall').replaceChildren(...data.map(r => element('div', '“' + r.excerpt + '”', 'wall-quote')));
  $('wall-section').hidden = false;
}

async function loadPromoCourses() {
  try {
    const list = await request('courses?select=id,name,short_detail,target_text,image_url,active&active=eq.true&order=created_at.desc&limit=20');
    if (Array.isArray(list)) openCourses = list;
    // Also check open public group classes for top courses (best-effort, non-blocking)
    const bioFirst = openCourses.filter(c => /ชีว|bio|a-level|สอวน|netsat/i.test(c.name || '')).slice(0, 6);
    const grpResults = await Promise.all(
      bioFirst.map(c =>
        fetch(cfg.url + '/rest/v1/rpc/public_group_classes_for_course', {
          method: 'POST',
          headers: { apikey: cfg.publishableKey, Authorization: 'Bearer ' + cfg.publishableKey, 'Content-Type': 'application/json' },
          body: JSON.stringify({ p_course_id: c.id })
        })
          .then(r => (r.ok ? r.json() : []))
          .catch(() => [])
      )
    );
    const seen = new Set();
    openGroups = [];
    for (const arr of grpResults) {
      if (!Array.isArray(arr)) continue;
      for (const g of arr) {
        if (!g?.id || seen.has(g.id)) continue;
        if (g.status && g.status !== 'open') continue;
        seen.add(g.id);
        openGroups.push(g);
      }
    }
  } catch {}
}

function formatGroupSchedule(schedules) {
  if (!Array.isArray(schedules) || !schedules.length) return '';
  const days = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];
  const s = schedules[0];
  const d = days[Number(s?.weekday)] || '';
  const t = s?.start_time && s?.end_time ? s.start_time + '–' + s.end_time : '';
  return [d, t].filter(Boolean).join(' ');
}

function classifyCourse(c) {
  const name = c.name || '';
  if (/สอวน|posn|ijso|แข่งขัน|biocontest/i.test(name)) return { cat: 'posn', label: '🏆 สอวน. / แข่งขัน' };
  if (/a-level/i.test(name)) return { cat: 'bio', label: '🧬 A-Level ชีวะ' };
  if (/net-?sat/i.test(name)) return { cat: 'bio', label: '🎯 NET-SAT ชีวะ' };
  if (/ม\.ต้น|สอบเข้า\s*ม\.4/i.test(name)) return { cat: 'junior', label: '📘 ม.ต้น & สอบเข้า' };
  if (/เคมี|chem/i.test(name) && !/ชีวเคมี/i.test(name)) return { cat: 'chem', label: '⚗️ เคมี' };
  return { cat: 'bio', label: '🧬 ชีววิทยา' };
}

function renderPromoCourses(studentGrade, studentSchool, fromRetry) {
  const wrap = $('promo-courses');
  if (!wrap) return;
  if (promoTimer) { clearInterval(promoTimer); promoTimer = null; }
  if (!openCourses.length && !openGroups.length && promoPromise && !fromRetry) {
    promoPromise.finally(() => {
      if ((openCourses.length || openGroups.length) && !$('success').hidden) {
        renderPromoCourses(studentGrade, studentSchool, true);
      }
    });
    return;
  }

  const isJunior = /ป\.|ม\.1|ม\.2|ม\.3|ม\.ต้น/i.test(studentGrade || '');
  const schoolKey = clean(studentSchool || '').replace(/^(โรงเรียน|รร\.)\s*/, '');

  // Rank open groups: prioritize matching student's school first
  const rankedGroups = [...openGroups].sort((a, b) => {
    const mA = schoolKey && (a.name || '').includes(schoolKey) ? 1 : 0;
    const mB = schoolKey && (b.name || '').includes(schoolKey) ? 1 : 0;
    return mB - mA;
  });

  // Rank active courses by grade & biology relevance
  const scoredCourses = [...openCourses].sort((a, b) => {
    const score = (c) => {
      const t = (c.name || '') + ' ' + (c.target_text || '');
      let s = 0;
      if (/ชีว|bio/i.test(t)) s += 5;
      if (isJunior && /ม\.ต้น|ม\.4|ijso|วิทย์/i.test(t)) s += 6;
      if (!isJunior && /a-level|สอวน|posn|net-?sat/i.test(t)) s += 6;
      if (/a-level/i.test(t)) s += 2;
      return s;
    };
    return score(b) - score(a);
  });

  if (!rankedGroups.length && !scoredCourses.length) { wrap.hidden = true; return; }
  wrap.hidden = false;

  const countEl = wrap.querySelector('.promo-count');
  const totalOpen = openCourses.length + openGroups.length;
  if (countEl) countEl.textContent = 'เปิดรับสมัครอยู่ตอนนี้ · ' + totalOpen + ' คอร์ส';

  // 1. Featured Spotlight Banner for top open group class (if available)
  const spotSlot = wrap.querySelector('.promo-spotlight-slot');
  if (spotSlot) {
    spotSlot.replaceChildren();
    const topGroup = rankedGroups[0];
    if (topGroup) {
      const seats = Number(topGroup.remaining_seats ?? topGroup.seats_left ?? 0);
      const price = Number(topGroup.price_amount || 0);
      const sched = formatGroupSchedule(topGroup.schedules);
      const isSchoolMatch = Boolean(schoolKey && (topGroup.name || '').includes(schoolKey));

      const spot = document.createElement('a');
      spot.className = 'promo-spotlight';
      spot.href = '../register/enroll.html?group=' + encodeURIComponent(topGroup.group_code || topGroup.id);

      const main = element('div', null, 'promo-spot-main');
      const badgeTxt = isSchoolMatch
        ? '🔥 พิเศษสำหรับน้องๆ รร.นี้' + (seats > 0 ? ' · เหลือ ' + seats + ' ที่นั่ง' : '')
        : '🔥 คลาสกลุ่มเปิดรับสมัคร' + (seats > 0 ? ' · เหลือ ' + seats + ' ที่นั่ง' : '');
      main.append(
        element('span', badgeTxt, 'promo-spot-badge'),
        element('h4', topGroup.name || 'คลาสกลุ่ม BioAre', 'promo-spot-title')
      );

      const chips = element('div', null, 'promo-spot-chips');
      if (price > 0) {
        chips.append(element('span', '💰 ฿' + price.toLocaleString('th-TH') + (topGroup.included_hours ? ' / ' + topGroup.included_hours + ' ชม.' : ''), 'promo-spot-chip'));
      }
      if (topGroup.installment_enabled) chips.append(element('span', '✨ แบ่งชำระได้', 'promo-spot-chip'));
      if (sched) chips.append(element('span', '🗓 ' + sched, 'promo-spot-chip'));
      if (chips.childElementCount) main.append(chips);

      spot.append(main, element('span', 'จองที่นั่งเลย →', 'promo-spot-cta'));
      spotSlot.append(spot);
      spotSlot.hidden = false;
    } else {
      spotSlot.hidden = true;
    }
  }

  // 2. Build all carousel cards (additional open groups + all active courses)
  const allCards = [];
  for (const g of rankedGroups.slice(1, 5)) {
    const seats = Number(g.remaining_seats ?? g.seats_left ?? 0);
    const price = Number(g.price_amount || 0);
    const sched = formatGroupSchedule(g.schedules);
    allCards.push({
      kind: 'group',
      cat: 'bio',
      catLabel: price > 0 ? '฿' + price.toLocaleString('th-TH') + (g.installment_enabled ? ' · ผ่อนได้' : '') : '👥 คลาสกลุ่มสด',
      badge: seats > 0 ? '🔥 คลาสกลุ่ม · เหลือ ' + seats + ' ที่' : '🔥 คลาสกลุ่มเปิดรับ',
      title: g.name || 'คลาสกลุ่ม BioAre',
      desc: g.description || (price > 0 ? 'ค่าเรียน ' + price.toLocaleString('th-TH') + ' บาท' + (g.included_hours ? ' / ' + g.included_hours + ' ชม.' : '') : 'เรียนสดกลุ่มเล็กกับพี่อาร์'),
      target: sched ? '🗓 เรียนทุกวัน' + sched : '👥 เรียนสดกลุ่มเล็กกับพี่อาร์',
      img: g.image_url || '',
      fallback: '../website/assets/course.webp',
      href: '../register/enroll.html?group=' + encodeURIComponent(g.group_code || g.id),
      cta: 'จองที่นั่งคลาสกลุ่ม'
    });
  }

  scoredCourses.forEach((c, i) => {
    const info = classifyCourse(c);
    const fallback = '../website/assets/' + (/net-?sat/i.test(c.name) ? 'exam' : /เคมี|chem/i.test(c.name) ? 'dna' : /สอวน|posn|a-level/i.test(c.name) ? 'course' : 'books') + '.webp';
    const u = new URL('../register/enroll.html', location.href);
    u.searchParams.set('source', 'bioare');
    u.searchParams.set('course', c.id);
    u.searchParams.set('title', c.name || '');
    const isPick = i < 2;
    allCards.push({
      kind: isPick ? 'pick' : 'course',
      cat: info.cat,
      catLabel: info.label,
      badge: isPick ? (studentGrade ? '✨ แนะนำสำหรับ ' + clean(studentGrade) : '✨ คอร์สยอดนิยม') : '✦ เปิดรับสมัคร',
      title: c.name || 'คอร์สเรียน BioAre',
      desc: c.short_detail || 'เรียนสดเข้าใจง่าย พร้อมชีทสรุปและระบบติดตามเวลาเรียน',
      target: c.target_text ? '🎯 ' + clean(c.target_text) : '🎓 เรียนเดี่ยว / เรียนกลุ่ม',
      img: c.image_url || '',
      fallback,
      href: u.href,
      cta: 'ดูรายละเอียด & สมัคร'
    });
  });

  const tabsEl = wrap.querySelector('.promo-tabs');
  const track = wrap.querySelector('.promo-track');
  const dotsEl = wrap.querySelector('.promo-dots');
  if (!track) return;

  const tabDefs = [
    { key: 'all', label: 'ทั้งหมด (' + allCards.length + ')' },
    { key: 'bio', label: '🧬 ชีววิทยา' },
    { key: 'posn', label: '🏆 สอวน. / แข่งขัน' },
    { key: 'junior', label: '📘 ม.ต้น & สอบเข้า' },
    { key: 'chem', label: '⚗️ เคมี' }
  ].filter(t => t.key === 'all' || allCards.some(c => c.cat === t.key));

  let activeTab = 'all';
  let visibleCards = allCards;
  let paused = false;
  let rafId = 0;

  const syncDots = () => {
    if (!dotsEl || !dotsEl.children.length) return;
    const maxLeft = Math.max(1, track.scrollWidth - track.clientWidth);
    const ratio = Math.max(0, Math.min(1, track.scrollLeft / maxLeft));
    const idx = Math.round(ratio * (dotsEl.children.length - 1));
    [...dotsEl.children].forEach((d, i) => d.classList.toggle('active', i === idx));
  };

  const renderSlides = () => {
    visibleCards = activeTab === 'all' ? allCards : allCards.filter(c => c.cat === activeTab);
    track.replaceChildren();
    visibleCards.forEach((item, idx) => {
      const a = document.createElement('a');
      a.className = 'promo-slide tone-' + (idx % 3) + (item.kind === 'group' ? ' is-group' : item.kind === 'pick' ? ' is-pick' : '');
      a.href = item.href;

      const cover = element('div', null, 'promo-cover');
      const img = document.createElement('img');
      img.alt = '';
      img.loading = 'lazy';
      img.referrerPolicy = 'no-referrer';
      const useRemote = /^https:\/\//i.test(item.img);
      if (!useRemote) cover.classList.add('is-art');
      img.onerror = () => {
        img.onerror = null;
        cover.classList.add('is-art');
        img.src = item.fallback;
      };
      img.src = useRemote ? item.img : item.fallback;
      cover.append(img, element('span', item.badge, 'promo-badge'), element('span', item.catLabel, 'promo-cat'));

      const body = element('div', null, 'promo-body');
      const cta = element('span', null, 'promo-cta');
      cta.append(document.createTextNode(item.cta), element('i', '→'));
      body.append(
        element('strong', item.title),
        element('p', item.desc),
        element('span', item.target, 'promo-target'),
        cta
      );

      a.append(cover, body);
      track.append(a);
    });

    track.scrollTo({ left: 0, behavior: 'auto' });

    if (dotsEl) {
      dotsEl.replaceChildren();
      const dotCount = Math.min(visibleCards.length, 6);
      if (dotCount > 1) {
        for (let i = 0; i < dotCount; i++) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'promo-dot' + (i === 0 ? ' active' : '');
          b.setAttribute('aria-label', 'สไลด์ที่ ' + (i + 1));
          b.onclick = () => {
            const maxLeft = Math.max(0, track.scrollWidth - track.clientWidth);
            const targetLeft = dotCount > 1 ? (i / (dotCount - 1)) * maxLeft : 0;
            track.scrollTo({ left: targetLeft, behavior: 'smooth' });
          };
          dotsEl.append(b);
        }
        dotsEl.hidden = false;
      } else {
        dotsEl.hidden = true;
      }
    }
  };

  if (tabsEl) {
    tabsEl.replaceChildren();
    if (tabDefs.length > 2) {
      tabDefs.forEach(t => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'promo-tab' + (t.key === activeTab ? ' active' : '');
        btn.setAttribute('role', 'tab');
        btn.setAttribute('aria-selected', String(t.key === activeTab));
        btn.textContent = t.label;
        btn.onclick = () => {
          activeTab = t.key;
          [...tabsEl.children].forEach(el => {
            const on = el === btn;
            el.classList.toggle('active', on);
            el.setAttribute('aria-selected', String(on));
          });
          renderSlides();
        };
        tabsEl.append(btn);
      });
      tabsEl.hidden = false;
    } else {
      tabsEl.hidden = true;
    }
  }

  renderSlides();

  const stepScroll = (dir) => {
    const cardW = (track.firstElementChild?.getBoundingClientRect().width || 264) + 12;
    const maxLeft = track.scrollWidth - track.clientWidth - 6;
    if (maxLeft <= 0) return;
    if (dir > 0 && track.scrollLeft >= maxLeft) track.scrollTo({ left: 0, behavior: 'smooth' });
    else if (dir < 0 && track.scrollLeft <= 6) track.scrollTo({ left: maxLeft, behavior: 'smooth' });
    else track.scrollBy({ left: dir * cardW, behavior: 'smooth' });
  };

  track.onscroll = () => {
    if (rafId) return;
    rafId = requestAnimationFrame(() => { rafId = 0; syncDots(); });
  };

  const prevBtn = wrap.querySelector('.promo-prev');
  const nextBtn = wrap.querySelector('.promo-next');
  if (prevBtn) prevBtn.onclick = () => stepScroll(-1);
  if (nextBtn) nextBtn.onclick = () => stepScroll(1);

  track.onmouseenter = track.ontouchstart = track.onfocusin = () => { paused = true; };
  track.onmouseleave = track.ontouchend = track.onfocusout = () => { paused = false; };
  if (allCards.length > 1 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    promoTimer = setInterval(() => {
      if (!paused && !document.hidden && !wrap.hidden) stepScroll(1);
    }, 5000);
  }
}
function formatSchoolTitle(raw) {
  const name = clean(raw);
  if (!name) return '';
  if (/^(โรงเรียน|รร\.|วิทยาลัย|มหาวิทยาลัย|สถาบัน|ศูนย์|คณะ)/.test(name)) return name;
  return 'โรงเรียน' + name;
}

function showSchoolWelcomeSplash(item, schoolLabel) {
  if (!schoolLabel) return;
  document.getElementById('school-welcome-splash')?.remove();
  const overlay = document.createElement('div');
  overlay.id = 'school-welcome-splash';
  overlay.className = 'sw-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'ยินดีต้อนรับน้องๆ ' + schoolLabel);

  const card = document.createElement('div');
  card.className = 'sw-card';

  const cheer = document.createElement('div');
  cheer.className = 'sw-mito';
  cheer.setAttribute('aria-hidden', 'true');

  const kicker = element('div', '✦ BioAre · ยินดีต้อนรับสู่รอบบรรยายพิเศษ', 'sw-kicker');
  const h = document.createElement('h2');
  h.className = 'sw-heading';
  h.append(document.createTextNode('ยินดีต้อนรับน้องๆ'), document.createElement('br'), element('span', schoolLabel, 'sw-school'));

  const pills = document.createElement('div');
  pills.className = 'sw-pills';
  if (item.title && clean(item.title) !== clean(item.school_name)) pills.append(element('span', '✨ ' + clean(item.title), 'sw-pill'));
  if (item.grade) pills.append(element('span', '🎓 ' + clean(item.grade), 'sw-pill'));
  if (item.topic) pills.append(element('span', '🧬 ' + clean(item.topic), 'sw-pill'));
  if (item.starts_at && Number.isFinite(Date.parse(item.starts_at))) {
    const dt = new Date(item.starts_at).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit', timeZone: 'Asia/Bangkok' });
    pills.append(element('span', '📅 ' + dt, 'sw-pill'));
  }

  const sub = element('p', 'พี่อาร์ดีใจมากที่ได้มาเจอน้องๆ วันนี้ มาช่วยเล่าความประทับใจหลังฟังบรรยายกันหน่อยนะ (ใช้เวลาแค่ 2 นาทีเอง!)', 'sw-sub');

  const enterBtn = element('button', 'เริ่มทำแบบประเมินเลย →', 'primary sw-enter');
  enterBtn.type = 'button';
  const dismiss = () => {
    overlay.classList.add('is-leaving');
    setTimeout(() => overlay.remove(), 260);
  };
  enterBtn.onclick = dismiss;
  overlay.addEventListener('click', (ev) => { if (ev.target === overlay) dismiss(); });

  card.append(cheer, kicker, h);
  if (pills.childElementCount) card.append(pills);
  card.append(sub, enterBtn);
  overlay.append(card);
  document.body.append(overlay);
  requestAnimationFrame(() => enterBtn.focus({ preventScroll: true }));
}

function applySession(item) {
  session = item;
  const schoolLabel = formatSchoolTitle(item.school_name);
  $('session-banner').hidden = $('session-info').hidden = false;
  $('session-banner').textContent = $('session-info').textContent = [item.title, schoolLabel || item.school_name, item.grade].filter(Boolean).join(' · ');
  $('school').value = item.school_name;
  $('school').readOnly = true;
  $('school-hint').textContent = 'กำหนดจากรอบบรรยาย';
  if (item.grade) {
    const grade = $('grade');
    if (![...grade.options].some(o => o.value === item.grade)) grade.add(new Option(item.grade, item.grade));
    grade.value = item.grade;
    grade.disabled = true;
  }
  if (item.topic) {
    $('topic').value = item.topic;
    $('topic').readOnly = true;
  }
  if (schoolLabel) {
    document.title = 'ยินดีต้อนรับน้องๆ ' + schoolLabel + ' · BioAre';
    const heroH1 = document.querySelector('#welcome .hero h1');
    if (heroH1) {
      heroH1.replaceChildren(document.createTextNode('ยินดีต้อนรับน้องๆ'), document.createElement('br'), element('em', schoolLabel));
    }
    const heroP = document.querySelector('#welcome .hero p');
    if (heroP) {
      heroP.textContent = item.topic
        ? 'รอบบรรยายหัวข้อ “' + clean(item.topic) + '” · เล่าความประทับใจให้พี่อาร์ฟังหน่อยนะ'
        : 'พี่อาร์ดีใจมากที่ได้มาเจอน้องๆ ' + schoolLabel + ' วันนี้ · เล่าความประทับใจให้พี่อาร์ฟังหน่อยนะ';
    }
    const successH2 = document.querySelector('#success h2');
    if (successH2) successH2.textContent = 'ขอบคุณน้องๆ ' + schoolLabel + ' จากใจพี่อาร์';
    showSchoolWelcomeSplash(item, schoolLabel);
  }
}
async function loadPublic() {
  consent.disabled = $('start-btn').disabled = true;
  consent.checked = false;
  $('retry').hidden = true;
  $('welcome-status').textContent = '';
  $('privacy-text').textContent = 'กำลังโหลดประกาศความเป็นส่วนตัว…';
  $('privacy-ver').textContent = '';
  try {
    const id = new URLSearchParams(location.search).get('session');
    const [settings, schools, items, list] = await Promise.all([
      request('bioare_settings?select=key,value&key=in.(privacy_notice,privacy_version,wall_enabled)'),
      request('bioare_schools?select=canonical_name&active=eq.true&order=canonical_name.asc&limit=1000').catch(() => []),
      request('bioare_form_questions?select=id,label,kind,options,required,session_id,sort_order&active=eq.true&order=sort_order.asc&limit=100'),
      id && UUID_RE.test(id) ? request('bioare_sessions?select=id,title,school_name,grade,topic,starts_at,status&id=eq.' + id + '&status=eq.open&limit=1') : []
    ]);
    const config = Object.fromEntries(settings.map(item => [item.key,item.value]));
    if (!config.privacy_notice?.trim() || !config.privacy_version?.trim()) throw new Error('Missing privacy settings');
    version = config.privacy_version;
    $('privacy-ver').textContent = version;
    $('privacy-text').textContent = config.privacy_notice;
    if (id !== null && !list.length) {
      $('welcome-status').textContent = 'รอบบรรยายนี้ปิดรับคำตอบแล้ว หรือลิงก์ไม่ถูกต้อง';
      return;
    }
    if (list.length) applySession(list[0]);
    $('schools-list').replaceChildren(...schools.map(s => new Option(s.canonical_name, s.canonical_name)));
    if (!schools.length) $('school').placeholder = 'พิมพ์ชื่อโรงเรียน';
    if (!schools.length && !session) $('school-hint').textContent = 'กรอกชื่อโรงเรียนให้ครบถ้วน';
    questions = items.filter(q => !q.session_id || q.session_id === session?.id);
    renderQuestions();
    if (config.wall_enabled === true) loadWall().catch(() => {});
    promoPromise = loadPromoCourses().catch(() => {});
    consent.disabled = false;
  } catch (error) {
    console.warn('BioAre public config unavailable', error);
    $('privacy-text').textContent = 'โหลดข้อมูลแบบประเมินไม่สำเร็จ กรุณาลองใหม่หรือติดต่อผู้ดูแล';
    $('retry').hidden = false;
  }
}

$('retry').onclick = loadPublic;
consent.onchange = () => { $('start-btn').disabled = consent.disabled || !consent.checked; };
$('start-btn').onclick = () => {
  if (consent.disabled || !consent.checked) return;
  $('welcome').hidden = true;
  $('survey').hidden = false;
  showStep(0);
};
form.onsubmit = e => e.preventDefault();
form.oninput = () => { clearError(); updateCounts(); };
for (const button of all('[data-clear]')) {
  button.onclick = () => {
    const radios = form.elements[button.dataset.clear];
    for (const radio of radios) radio.checked = false;
    radios[0].focus();
    updateCounts();
  };
}
$('next-btn').onclick = () => {
  if (!checkStep()) return;
  if (step < 2) showStep(step + 1);
  else showReview();
};
$('back-btn').onclick = () => {
  if (step > 0) return showStep(step - 1);
  $('survey').hidden = true;
  $('welcome').hidden = false;
  $('start-btn').focus({preventScroll:true});
  window.scrollTo(0,0);
};
$('close-review').onclick = () => review.close();
review.oncancel = e => { if (busy) e.preventDefault(); };
$('confirm').onclick = submit;
$('again-btn').onclick = () => { location.href = './'; };
$('copy-receipt').onclick = async () => {
  try {
    await navigator.clipboard.writeText($('receipt').textContent);
    $('copy-receipt').textContent = 'คัดลอกแล้ว ✓';
  } catch { $('copy-receipt').textContent = 'เลือกคัดลอกรหัสด้านบน'; }
};
$('open-rights').onclick = () => $('rights-modal').showModal();
$('rights-close').onclick = () => $('rights-modal').close();
$('rights-form').onsubmit = async e => {
  e.preventDefault();
  const f = new FormData(e.target);
  const submission_ref = clean(f.get('submission_ref'));
  const box = $('rights-result');
  box.hidden = false;
  if (!UUID_RE.test(submission_ref)) {
    box.textContent = 'กรุณากรอกรหัสอ้างอิงให้ถูกต้อง';
    return;
  }
  const data = {submission_ref, request_type:f.get('request_type'),
    contact_email:clean(f.get('contact_email')) || null, details:clean(f.get('details')) || null};
  const submitButton = e.target.querySelector('button');
  submitButton.disabled = true;
  box.textContent = 'กำลังส่ง…';
  try {
    await request('bioare_privacy_requests', data);
    box.textContent = 'รับคำขอแล้ว ผู้ดูแลจะตรวจสอบความถูกต้องก่อนดำเนินการ';
    e.target.reset();
  } catch {
    box.textContent = 'ไม่สามารถส่งคำขอได้ กรุณาลองใหม่หรือติดต่ออีเมลผู้ดูแล';
  } finally { submitButton.disabled = false; }
};
renderRatings();
loadPublic();
})();
