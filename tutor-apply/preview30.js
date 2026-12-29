(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const esc = v => String(v ?? '').replace(/[&<>'"]/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
  }[c]));

  const LEVEL_MAP = {
    primary: { th: 'ประถมศึกษา', en: 'Primary' },
    junior: { th: 'มัธยมต้น', en: 'Lower Secondary' },
    senior: { th: 'มัธยมปลาย', en: 'Upper Secondary' },
    university: { th: 'มหาวิทยาลัย', en: 'University' }
  };

  const TIER_MAP = {
    bachelor_studying: { th: 'กำลังศึกษา ป.ตรี', en: 'Undergraduate' },
    bachelor_graduate: { th: 'ปริญญาตรี', en: "Bachelor's Degree" },
    master: { th: 'ปริญญาโท', en: "Master's Degree" },
    doctorate: { th: 'ปริญญาเอก (Ph.D.)', en: 'Doctorate (Ph.D.)' }
  };

  const DAY_LIST = [
    { key: 'mon', th: 'จันทร์', shortTh: 'จ.', en: 'Mon' },
    { key: 'tue', th: 'อังคาร', shortTh: 'อ.', en: 'Tue' },
    { key: 'wed', th: 'พุธ', shortTh: 'พ.', en: 'Wed' },
    { key: 'thu', th: 'พฤหัส', shortTh: 'พฤ.', en: 'Thu' },
    { key: 'fri', th: 'ศุกร์', shortTh: 'ศ.', en: 'Fri' },
    { key: 'sat', th: 'เสาร์', shortTh: 'ส.', en: 'Sat' },
    { key: 'sun', th: 'อาทิตย์', shortTh: 'อา.', en: 'Sun' }
  ];

  const SAMPLE_DATA = {
    th: {
      firstName: 'ธนภัทร',
      lastName: 'วัฒนกุล',
      nickname: 'ภูมิ',
      occupation: 'นักศึกษาปริญญาโท ชีววิทยา · จุฬาลงกรณ์มหาวิทยาลัย',
      tier: 'master',
      intro: 'เน้นปูพื้นฐานให้เข้าใจภาพรวมด้วยแผนภาพ เชื่อมโยงเนื้อหาข้ามบทและฝึกวิเคราะห์ข้อสอบ A-Level / สอวน. แบบเป็นระบบ เพื่อให้ผู้เรียนต่อยอดได้ด้วยตัวเอง',
      teachingStyle: 'อธิบายทีละขั้นด้วย Mind Map + ตะลุยโจทย์แยกประเด็น พร้อมสรุปชีททบทวนหลังเรียนทุกครั้ง',
      achievements: 'ผู้แทนศูนย์ สอวน. ชีววิทยา · เกรดเฉลี่ย 3.92 · ประสบการณ์ติวตัวต่อตัวและกลุ่มย่อยกว่า 3 ปี',
      subjects: ['ชีววิทยา', 'วิทยาศาสตร์', 'Biology (International)'],
      levels: ['มัธยมต้น', 'มัธยมปลาย'],
      modes: ['Online', 'Onsite'],
      experienceYears: '3',
      location: 'กรุงเทพฯ / ออนไลน์ทั่วประเทศ',
      education: [
        { institution: 'จุฬาลงกรณ์มหาวิทยาลัย', degree: 'วท.ม.', major: 'ชีววิทยา', year: 'กำลังศึกษา' },
        { institution: 'มหาวิทยาลัยขอนแก่น', degree: 'วท.บ. (เกียรตินิยมอันดับ 1)', major: 'ชีววิทยา', year: '2567' }
      ],
      work: [
        { organization: 'โครงการติวเข้ม A-Level & สอวน.', role: 'ผู้สอนชีววิทยา', period: '2565–ปัจจุบัน', subject: 'ชีววิทยา ม.ปลาย' }
      ],
      availability: {
        mon: { start: '18:00', end: '21:00' },
        wed: { start: '18:00', end: '21:00' },
        sat: { start: '09:00', end: '16:00' },
        sun: { start: '10:00', end: '15:00' }
      }
    },
    en: {
      firstName: 'Thanaphat',
      lastName: 'Wattanakul',
      nickname: 'Poom',
      occupation: 'M.Sc. Candidate in Biology · Chulalongkorn University',
      tier: 'master',
      intro: 'Concept-first visual teaching that connects chapters together and builds confident problem-solving for A-Level, IGCSE, and Olympiad exams.',
      teachingStyle: 'Step-by-step concept diagrams, past-paper analysis, and personalized summary notes after every lesson.',
      achievements: 'Biology Olympiad finalist · GPA 3.92 · 3+ years of private and small-group tutoring experience',
      subjects: ['Biology', 'General Science', 'Biology (International)'],
      levels: ['Lower Secondary', 'Upper Secondary'],
      modes: ['Online', 'Onsite'],
      experienceYears: '3',
      location: 'Bangkok / Online worldwide',
      education: [
        { institution: 'Chulalongkorn University', degree: 'M.Sc.', major: 'Biology', year: 'In progress' },
        { institution: 'Khon Kaen University', degree: 'B.Sc. (1st Class Honors)', major: 'Biology', year: '2024' }
      ],
      work: [
        { organization: 'A-Level & Olympiad Prep Program', role: 'Biology Tutor', period: '2022–Present', subject: 'Upper Secondary Biology' }
      ],
      availability: {
        mon: { start: '18:00', end: '21:00' },
        wed: { start: '18:00', end: '21:00' },
        sat: { start: '09:00', end: '16:00' },
        sun: { start: '10:00', end: '15:00' }
      }
    }
  };

  let photoObjectUrl = '';
  let lastPhotoFile = null;
  const stateByMount = new Map();

  function getLang() {
    return document.documentElement.lang === 'en' ? 'en' : 'th';
  }

  function L(th, en) {
    return getLang() === 'en' ? en : th;
  }

  function getPhotoUrl() {
    const file = $('profilePhoto')?.files?.[0] || null;
    if (file !== lastPhotoFile) {
      if (photoObjectUrl) {
        try { URL.revokeObjectURL(photoObjectUrl); } catch {}
        photoObjectUrl = '';
      }
      lastPhotoFile = file;
      if (file) {
        try { photoObjectUrl = URL.createObjectURL(file); } catch {}
      }
    }
    return photoObjectUrl;
  }

  function formatDisplayName(nick, firstName, lang) {
    const clean = String(nick || firstName || '').trim();
    if (!clean) return lang === 'en' ? 'Tutor Name' : 'พี่ติวเตอร์';
    if (/^(พี่|ครู|อ\.|ดร\.|Dr\.|Mr\.|Ms\.|Prof\.)/i.test(clean)) return clean;
    if (lang === 'th' && /[\u0E00-\u0E7F]/.test(clean)) return 'พี่' + clean;
    return clean;
  }

  function initialsOf(displayName, fullName) {
    const s = String(displayName || fullName || 'B').replace(/^(พี่|ครู|Dr\.\s*)/i, '').trim();
    return (s.slice(0, 2) || 'BA').toUpperCase();
  }

  function readLiveFormData() {
    const lang = getLang();
    const firstName = String($('firstName')?.value || '').trim();
    const lastName = String($('lastName')?.value || '').trim();
    const nickname = String($('nickname')?.value || '').trim();
    const occupation = String($('currentOccupation')?.value || '').trim();
    const intro = String($('intro')?.value || '').trim();
    const tier = String($('educationTier')?.value || '').trim();
    const achievements = String($('achievements')?.value || '').trim();
    const teachingStyle = String($('teachingStyle')?.value || '').trim();
    const experienceYears = String($('experienceYears')?.value || '').trim();
    const location = String($('preferredLocation')?.value || '').trim();

    const subjects = [...document.querySelectorAll('input[name="subjects"]:checked')].map(el => {
      const span = el.closest('label')?.querySelector('span');
      return (span?.textContent || el.value || '').trim();
    }).filter(Boolean);

    const levels = [...document.querySelectorAll('input[name="levels"]:checked')].map(el => {
      return LEVEL_MAP[el.value]?.[lang] || el.value;
    }).filter(Boolean);

    const modes = [...document.querySelectorAll('input[name="modes"]:checked')].map(el => {
      return el.value === 'online' ? 'Online' : el.value === 'onsite' ? 'Onsite' : el.value;
    }).filter(Boolean);

    const education = [...document.querySelectorAll('[data-row="education"]')].map(r => ({
      institution: r.querySelector('.edu-institution')?.value.trim() || '',
      degree: r.querySelector('.edu-degree')?.value.trim() || '',
      major: r.querySelector('.edu-major')?.value.trim() || '',
      year: r.querySelector('.edu-year')?.value.trim() || ''
    })).filter(x => x.institution || x.degree || x.major);

    const work = [...document.querySelectorAll('[data-row="work"]')].map(r => ({
      organization: r.querySelector('.work-org')?.value.trim() || '',
      role: r.querySelector('.work-role')?.value.trim() || '',
      period: r.querySelector('.work-period')?.value.trim() || '',
      subject: r.querySelector('.work-subject')?.value.trim() || ''
    })).filter(x => x.organization || x.role);

    const availability = {};
    document.querySelectorAll('#availabilityGrid .day-card').forEach(c => {
      if (c.querySelector('.day-toggle')?.checked) {
        availability[c.dataset.day] = {
          start: c.querySelector('.day-start')?.value || '09:00',
          end: c.querySelector('.day-end')?.value || '18:00'
        };
      }
    });

    const photo = getPhotoUrl();
    const hasUserInput = Boolean(
      firstName || lastName || nickname || intro || subjects.length ||
      education.length || Object.keys(availability).length || photo
    );

    return {
      hasUserInput,
      firstName, lastName, nickname, occupation, intro, tier,
      achievements, teachingStyle, experienceYears, location,
      subjects, levels, modes, education, work, availability, photo
    };
  }

  function resolvePreviewModel(forceSample) {
    const lang = getLang();
    const sample = SAMPLE_DATA[lang];
    const live = readLiveFormData();
    const useSample = forceSample || !live.hasUserInput;

    const firstName = useSample ? sample.firstName : (live.firstName || sample.firstName);
    const lastName = useSample ? sample.lastName : (live.lastName || (live.firstName ? '' : sample.lastName));
    const nickname = useSample ? sample.nickname : (live.nickname || live.firstName || sample.nickname);
    const displayName = formatDisplayName(nickname, firstName, lang);
    const fullName = [firstName, lastName].filter(Boolean).join(' ').trim();
    const tierKey = useSample ? sample.tier : (live.tier || '');
    const tierLabel = TIER_MAP[tierKey]?.[lang] || '';
    const occupation = useSample ? sample.occupation : (live.occupation || tierLabel || sample.occupation);
    const subjects = (useSample || !live.subjects.length) ? sample.subjects : live.subjects;
    const levels = (useSample || !live.levels.length) ? sample.levels : live.levels;
    const modes = (useSample || !live.modes.length) ? sample.modes : live.modes;
    const intro = useSample ? sample.intro : (live.intro || live.teachingStyle || sample.intro);
    const teachingStyle = useSample ? sample.teachingStyle : (live.teachingStyle || sample.teachingStyle);
    const achievements = useSample ? sample.achievements : (live.achievements || '');
    const education = (useSample || !live.education.length) ? sample.education : live.education;
    const work = useSample ? sample.work : live.work;
    const availability = (useSample || !Object.keys(live.availability).length) ? sample.availability : live.availability;
    const photo = useSample ? '' : live.photo;
    const slug = (nickname || firstName || 'tutor').toLowerCase().replace(/[^a-z0-9]+/g, '') || 'new-tutor';

    return {
      isSample: useSample,
      live,
      displayName,
      fullName,
      occupation,
      tierLabel,
      subjects,
      levels,
      modes,
      intro,
      teachingStyle,
      achievements,
      education,
      work,
      availability,
      photo,
      slug,
      experienceYears: useSample ? sample.experienceYears : live.experienceYears,
      location: useSample ? sample.location : live.location
    };
  }

  function renderAvatarHtml(model, cls) {
    if (model.photo) {
      return `<div class="${cls}"><img src="${esc(model.photo)}" alt="${esc(model.displayName)}"></div>`;
    }
    return `<div class="${cls}" aria-hidden="true">${esc(initialsOf(model.displayName, model.fullName))}</div>`;
  }

  function renderHomepageCardView(model) {
    const lang = getLang();
    const availDays = DAY_LIST.filter(d => model.availability[d.key]);
    const availSummary = availDays.length
      ? `${L('สะดวก', 'Available')} ${availDays.map(d => lang === 'en' ? d.en : d.shortTh).join(' · ')}`
      : L('ยังไม่ได้เลือกวันว่าง', 'No days selected yet');

    const checklist = [
      { ok: Boolean(model.live.nickname || model.live.firstName), label: L('ชื่อเล่น & ชื่อ-นามสกุล (Step 01)', 'Nickname & full name (Step 01)') },
      { ok: Boolean(model.live.intro || model.live.teachingStyle), label: L('คำแนะนำตัว / สไตล์การสอน (Step 01 / 03)', 'Short bio / teaching style (Step 01 / 03)') },
      { ok: model.live.subjects.length > 0, label: L('วิชาที่เปิดสอนอย่างน้อย 1 วิชา (Step 03)', 'At least 1 subject selected (Step 03)') },
      { ok: Object.keys(model.live.availability).length > 0, label: L('ตารางวัน-เวลาว่างประจำสัปดาห์ (Step 03)', 'Weekly availability schedule (Step 03)') },
      { ok: Boolean(model.live.photo), label: L('รูปโปรไฟล์ติวเตอร์ (Step 04 · ไม่บังคับ)', 'Tutor profile photo (Step 04 · optional)') }
    ];

    return `
      <div class="t30-home-canvas">
        <div class="t30-home-head">
          <div>
            <div class="t30-prev-kicker">BIOARE.ONLINE · #TUTORS</div>
            <h4>${L('ทีมผู้สอน BioAre Academy', 'Meet BioAre Academy Tutors')}</h4>
          </div>
          <span class="t30-card-badge"><i class="fas fa-sparkles"></i> ${L('แสดงบนหน้าแรกทันทีเมื่ออนุมัติ', 'Published on homepage after approval')}</span>
        </div>

        <div class="t30-home-grid">
          <article class="t30-tutor-card">
            <div class="t30-tutor-card-banner">
              ${renderAvatarHtml(model, 't30-avatar-lg')}
              <div style="min-width:0">
                <span class="t30-card-badge"><i class="fas fa-graduation-cap"></i> BioAre Faculty</span>
                <div class="t30-card-name">${esc(model.displayName)}</div>
                <div class="t30-card-fullname">${esc(model.fullName)}</div>
              </div>
            </div>
            <div class="t30-tutor-card-body">
              <div class="t30-pill-row">
                ${model.subjects.slice(0, 4).map(s => `<span class="t30-subj-pill">${esc(s)}</span>`).join('')}
                ${model.modes.map(m => `<span class="t30-meta-pill">${esc(m)}</span>`).join('')}
              </div>
              <p class="t30-card-bio">${esc(model.intro)}</p>
              <div class="t30-card-foot">
                <span class="t30-card-avail-mini"><i class="far fa-calendar-check" style="color:#6745cc;margin-right:4px"></i>${esc(availSummary)}</span>
                <button type="button" class="t30-card-cta" data-prev-switch="profile">${L(`รู้จัก ${model.displayName}`, `View ${model.displayName}`)} ↗</button>
              </div>
            </div>
          </article>

          <div class="t30-checklist-box">
            <div>
              <h5><i class="fas fa-wand-magic-sparkles" style="color:#6745cc;margin-right:6px"></i>${L('ความพร้อมของโปรไฟล์ที่จะเผยแพร่', 'Publish Readiness Checklist')}</h5>
              <div class="t30-check-items">
                ${checklist.map(item => `
                  <div class="t30-check-item ${item.ok ? 'ok' : ''}">
                    <i class="${item.ok ? 'fas fa-circle-check' : 'far fa-circle'}"></i>
                    <span>${esc(item.label)}</span>
                  </div>
                `).join('')}
              </div>
            </div>
            <div style="font-size:11px;color:#867fa0;line-height:1.6;padding-top:8px;border-top:1px solid #f1ecfe">
              <i class="fas fa-shield-halved" style="color:#6745cc;margin-right:5px"></i>
              ${L('ข้อมูลส่วนตัว เช่น เลขบัตรประชาชน บัญชีธนาคาร และเอกสารแนบ จะไม่ถูกแสดงบนหน้าเว็บสาธารณะเด็ดขาด', 'Private data such as ID/Passport, bank details, and attached documents are never displayed publicly.')}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderProfilePageView(model) {
    const lang = getLang();
    const eduItems = model.education.map(e => {
      const title = [e.degree, e.major].filter(Boolean).join(' · ') || e.institution;
      const sub = [e.institution, e.year].filter(Boolean).join(' · ');
      return `<div class="t30-prof-list-item"><strong>${esc(title)}</strong><span>${esc(sub)}</span></div>`;
    }).join('');

    const workItems = model.work.map(w => {
      const title = [w.role, w.organization].filter(Boolean).join(' — ');
      const sub = [w.subject, w.period].filter(Boolean).join(' · ');
      return `<div class="t30-prof-list-item"><strong>${esc(title)}</strong>${sub ? `<span>${esc(sub)}</span>` : ''}</div>`;
    }).join('');

    const achLines = String(model.achievements || '').split(/\n+/).map(s => s.trim()).filter(Boolean);

    return `
      <div class="t30-prof-canvas">
        <div class="t30-prof-nav">
          <div class="t30-prof-brand">
            <img src="../website/assets/mito.svg" alt="BioAre">
            <span>BioAre</span>
          </div>
          <div class="t30-prof-nav-links">
            <span>${L('หน้าแรก', 'Home')}</span>
            <span>${L('คอร์สตามวิชา', 'Courses')}</span>
            <span>${L('ทีมติวเตอร์', 'Tutors')}</span>
            <b class="t30-prof-nav-cta">${L('สมัครเรียน →', 'Enroll →')}</b>
          </div>
        </div>

        <div class="t30-prof-body">
          <div class="t30-prof-hero">
            <div style="min-width:0">
              <div class="t30-prev-kicker">BIOARE FACULTY ECOSYSTEM</div>
              <div style="font-size:24px;font-weight:700;color:#1f1836;line-height:1.2;margin-top:4px">${esc(model.displayName)}</div>
              <div style="font-size:12.5px;color:#5c5574;margin-top:3px">${esc(model.fullName)}${model.occupation ? ` · ${esc(model.occupation)}` : ''}</div>
              <div class="t30-pill-row" style="margin-top:10px">
                ${model.subjects.map(s => `<span class="t30-subj-pill">${esc(s)}</span>`).join('')}
                ${model.levels.map(lv => `<span class="t30-meta-pill">${esc(lv)}</span>`).join('')}
              </div>
              <p style="font-size:12.5px;line-height:1.68;color:#5c5574;margin:12px 0 14px">${esc(model.intro)}</p>
              <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">
                <span class="t30-card-cta" style="cursor:default">${L(`สมัครเรียนกับ ${model.displayName} →`, `Book a class with ${model.displayName} →`)}</span>
                ${model.modes.length ? `<span style="font-size:11px;color:#867fa0"><i class="fas fa-chalkboard-user" style="color:#6745cc;margin-right:4px"></i>${esc(model.modes.join(' · '))}${model.location ? ` (${esc(model.location)})` : ''}</span>` : ''}
              </div>
            </div>
            ${renderAvatarHtml(model, 't30-prof-portrait')}
          </div>

          <div class="t30-prof-bento">
            <div class="t30-prof-card">
              <h5><i class="fas fa-graduation-cap"></i>${L('ประวัติการศึกษาและประสบการณ์', 'Education & Experience')}</h5>
              <div class="t30-prof-list">
                ${eduItems || `<div style="color:#867fa0">${L('กรอกประวัติการศึกษาใน Step 02 เพื่อแสดงที่นี่', 'Add education entries in Step 02 to display here.')}</div>`}
                ${workItems}
              </div>
            </div>

            <div class="t30-prof-card">
              <h5><i class="fas fa-award"></i>${L('สไตล์การสอนและผลงาน', 'Teaching Style & Highlights')}</h5>
              <div class="t30-prof-list">
                <div class="t30-prof-list-item">
                  <strong>${L('แนวทางการสอน', 'Teaching approach')}</strong>
                  <span>${esc(model.teachingStyle)}</span>
                </div>
                ${achLines.length
                  ? achLines.map(line => `<div class="t30-prof-list-item"><span>${esc(line)}</span></div>`).join('')
                  : (model.experienceYears ? `<div class="t30-prof-list-item"><strong>${L('ประสบการณ์สอน', 'Teaching experience')}</strong><span>${esc(model.experienceYears)} ${L('ปี', 'years')}</span></div>` : '')
                }
              </div>
            </div>
          </div>

          <div class="t30-prof-card">
            <h5><i class="far fa-calendar-check"></i>${L(`ตารางวันว่างประจำสัปดาห์ของ ${model.displayName}`, `${model.displayName}'s Weekly Availability`)}</h5>
            <div class="t30-avail-grid">
              ${DAY_LIST.map(d => {
                const slot = model.availability[d.key];
                const dayLabel = lang === 'en' ? d.en : d.th;
                return `
                  <div class="t30-avail-day ${slot ? 'on' : ''}">
                    <b>${esc(dayLabel)}</b>
                    <span>${slot ? `${esc(slot.start)}–${esc(slot.end)}` : L('งดรับ', 'Off')}</span>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderMount(mountId, opts = {}) {
    const host = $(mountId);
    if (!host) return;
    const prevState = stateByMount.get(mountId) || { tab: opts.defaultTab || 'card', forceSample: !!opts.defaultSample };
    stateByMount.set(mountId, prevState);

    const model = resolvePreviewModel(prevState.forceSample);
    const urlText = prevState.tab === 'card'
      ? 'https://bioare.online/#tutors'
      : `https://bioare.online/team/profile.html?t=${model.slug}`;

    const badgeText = model.isSample
      ? L('โหมดตัวอย่าง (Sample)', 'Sample Preview')
      : L('ข้อมูลจริงจากฟอร์มของคุณ', 'Live from your form');

    const titleText = opts.compact
      ? L('ตัวอย่างหน้าเว็บของคุณเมื่อได้รับอนุมัติและเผยแพร่', 'Your Live Preview Once Approved & Published')
      : L('ตัวอย่างหน้าเว็บเมื่อเผยแพร่บน BioAre', 'Live Publish Preview on BioAre');

    const subText = model.isSample
      ? L('ลองสลับดูทั้งแบบการ์ดหน้าแรกและหน้าโปรไฟล์เต็ม — เมื่อคุณกรอกใบสมัคร ตัวอย่างจะอัปเดตตามข้อมูลจริงทันที', 'Switch between the homepage card and full profile page — updates automatically as you fill the form.')
      : L('ตรวจสอบหน้าตาการ์ดบนหน้าแรก หน้าโปรไฟล์ และตารางวันว่างของคุณก่อนส่งใบสมัคร', 'Review how your homepage card, profile page, and weekly availability appear to students.');

    host.innerHTML = `
      <div class="t30-prev-shell">
        <div class="t30-prev-top">
          <div class="t30-prev-title-wrap">
            <div class="t30-prev-mito-badge">
              <img src="../website/assets/welcome.webp" alt="Mito" onerror="this.src='../website/assets/mito.svg'">
            </div>
            <div style="min-width:0">
              <div class="t30-prev-kicker">PUBLISH PREVIEW · BIOARE 30.5</div>
              <div class="t30-prev-heading">${esc(titleText)}</div>
              <div class="t30-prev-sub">${esc(subText)}</div>
            </div>
          </div>

          <div class="t30-prev-controls">
            <div class="t30-prev-tabs" role="tablist">
              <button type="button" class="t30-prev-tab ${prevState.tab === 'card' ? 'active' : ''}" data-prev-tab="card">
                <i class="fas fa-id-badge"></i> ${L('การ์ดหน้าแรก', 'Homepage Card')}
              </button>
              <button type="button" class="t30-prev-tab ${prevState.tab === 'profile' ? 'active' : ''}" data-prev-tab="profile">
                <i class="fas fa-user-graduate"></i> ${L('หน้าโปรไฟล์ + ตารางว่าง', 'Profile + Schedule')}
              </button>
            </div>
            ${model.live.hasUserInput ? `
              <button type="button" class="t30-prev-mode-btn" data-prev-toggle-sample>
                ${prevState.forceSample ? L('ดูข้อมูลที่ฉันกรอก', 'Show my input') : L('ดูตัวอย่างเต็ม', 'View sample')}
              </button>
            ` : ''}
            ${opts.closable ? `<button type="button" class="t30-modal-close" data-prev-close aria-label="Close"><i class="fas fa-xmark"></i></button>` : ''}
          </div>
        </div>

        <div class="t30-prev-stage">
          <div class="t30-prev-browser">
            <div class="t30-prev-bar">
              <div class="t30-prev-dots"><span></span><span></span><span></span></div>
              <div class="t30-prev-url">${esc(urlText)}</div>
              <span class="t30-prev-live-pill ${model.isSample ? 'is-sample' : ''}">
                <span class="t30-prev-live-dot"></span>${esc(badgeText)}
              </span>
            </div>
            ${prevState.tab === 'card' ? renderHomepageCardView(model) : renderProfilePageView(model)}
          </div>
        </div>
      </div>
    `;

    host.querySelectorAll('[data-prev-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        prevState.tab = btn.dataset.prevTab;
        renderMount(mountId, opts);
      });
    });

    host.querySelectorAll('[data-prev-switch]').forEach(btn => {
      btn.addEventListener('click', () => {
        prevState.tab = btn.dataset.prevSwitch;
        renderMount(mountId, opts);
      });
    });

    host.querySelector('[data-prev-toggle-sample]')?.addEventListener('click', () => {
      prevState.forceSample = !prevState.forceSample;
      renderMount(mountId, opts);
    });

    host.querySelector('[data-prev-close]')?.addEventListener('click', closeModal);
  }

  function refreshAll() {
    renderMount('welcomePreviewMount', { defaultTab: 'card' });
    renderMount('step5PreviewMount', { defaultTab: 'profile', compact: true });
    if ($('publishPreviewModal')?.classList.contains('open')) {
      renderMount('modalPreviewMount', { defaultTab: 'card', closable: true });
    }
  }

  let debounceTimer;
  function refreshSoon() {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(refreshAll, 120);
  }

  function openModal(tab) {
    const modal = $('publishPreviewModal');
    if (!modal) return;
    if (tab) {
      const st = stateByMount.get('modalPreviewMount') || { tab, forceSample: false };
      st.tab = tab;
      stateByMount.set('modalPreviewMount', st);
    }
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
    renderMount('modalPreviewMount', { defaultTab: tab || 'card', closable: true });
  }

  function closeModal() {
    const modal = $('publishPreviewModal');
    if (!modal) return;
    modal.classList.remove('open');
    document.body.style.overflow = '';
  }

  function init() {
    $('btnHeaderPreview')?.addEventListener('click', () => openModal('card'));
    $('btnSidebarPreview')?.addEventListener('click', () => openModal('profile'));
    $('btnWelcomeOpenPreview')?.addEventListener('click', () => openModal('profile'));

    const modal = $('publishPreviewModal');
    modal?.addEventListener('click', e => {
      if (e.target === modal) closeModal();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && modal?.classList.contains('open')) closeModal();
    });

    const form = $('applicationForm');
    if (form) {
      form.addEventListener('input', refreshSoon);
      form.addEventListener('change', refreshSoon);
      form.addEventListener('click', e => {
        if (e.target.closest('.remove-btn, #addEducation, #addWork')) refreshSoon();
      });
    }

    $('langTh')?.addEventListener('click', () => setTimeout(refreshAll, 60));
    $('langEn')?.addEventListener('click', () => setTimeout(refreshAll, 60));
    $('btnNext')?.addEventListener('click', () => setTimeout(refreshAll, 80));
    $('btnAcceptTutorPolicy')?.addEventListener('click', () => setTimeout(refreshAll, 80));

    // Initial render after app.js finishes restoring draft & loading subjects
    setTimeout(refreshAll, 150);
    setTimeout(refreshAll, 650);
  }

  window.BioAreApplyPreview30 = { openModal, closeModal, refresh: refreshAll };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
