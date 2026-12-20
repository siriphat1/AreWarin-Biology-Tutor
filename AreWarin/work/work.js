/* Work Gallery & Case Study Controller V16 */
(() => {
  'use strict';
  const data = window.WORK_DATA;
  if (!data) return;
  const $ = q => document.querySelector(q);
  const $$ = q => [...document.querySelectorAll(q)];

  const COPY = {
    th: {
      evidenceRail:'ข้อมูลประกอบและภาพกิจกรรม',evidenceHeading:'บันทึก<em>เบื้องหลัง</em>',mediaAwaiting:'รอเพิ่มรูปผ่าน Manager',mediaLabel:'ช่องแนบภาพ / หลักฐาน',
      status_ongoing:'กำลังดำเนินงาน',status_completed:'ประสบการณ์',status_contribution:'ผลงานร่วม',
      skip:'ข้ามไปยังเนื้อหาหลัก',navHome:'Main',navFolio:'Folio',navContact:'Contact',
      heroEyebrow:'ผลงานและกระบวนการคิด',heroLine1:'ผลงานที่',heroLine2:'มีความหมาย',heroDesc:'สำรวจสิ่งที่เกิดขึ้นตรงจุดเชื่อมต่อระหว่างวิทยาศาสตร์ การเรียนรู้ และเทคโนโลยี',
      resultsLabel:'รายการ',backTop:'กลับขึ้นด้านบน ↑',backToWork:'กลับไปดูผลงานทั้งหมด',
      factField:'สาขา',factRole:'บทบาท / ขอบเขต',factStatus:'สถานะ',factYear:'ปี',contextLabel:'จากโจทย์สู่แนวทาง',
      processLabel:'ขั้นตอนการทำงาน',caseProcessHeading:'จากแนวคิด<em>สู่การลงมือ</em>',
      nextProjectLabel:'NEXT PROJECT',viewAllProjects:'ดูผลงานทั้งหมด',
      cat_all:'ทั้งหมด',cat_research:'Research',cat_digital:'Digital',cat_education:'Education',cat_systems:'Systems',openCase:'เปิดดูรายละเอียดโครงการ',
      genomeJump:'ทดลองประกอบแผนที่จีโนม ↘',genomeOverline:'3D INTERACTIVE ATLAS',genomeTitle:'แผนที่จีโนมที่<em>เคลื่อนไหว</em>',
      genomeIntro:'เลื่อนเพื่อดูชิ้นส่วนยีนค่อย ๆ ประกอบเป็นแผนที่จีโนมคลอโรพลาสต์ จากนั้นเลือกกลุ่มยีนหรือค้นหาชื่อยีนเพื่อสำรวจหน้าที่',
      genomeStageTitle:'Chloroplast genome',genomeAssembledLabel:'GENE SEGMENTS',genomeCenterInstruction:'เลื่อนเพื่อประกอบชิ้นส่วนยีน',
      genomeLegendTitle:'เลือกกลุ่มยีน',genomeReset:'แสดงทั้งหมด ↺',genomeDisclaimer:'แผนภาพเชิงแนวคิดสำหรับสื่อสารโครงสร้างคลอโรพลาสต์เท่านั้น',
      genomeGoBack:'กลับไปภาพรวม ↑',genomeCaseAction:'ดูรายละเอียดโครงการ ↗',
      category_research:'RESEARCH / GENOMICS',category_digital:'DIGITAL / WEB',category_education:'EDUCATION / DESIGN',category_systems:'SYSTEMS / TOOLS',
      draft_inprogress:'กำลังพัฒนา',draft_concept:'CONCEPT'
    },
    en: {
      evidenceRail:'DOCUMENTATION & CREDITS',evidenceHeading:'The work, <em>documented.</em>',mediaAwaiting:'PHOTO TO BE ADDED IN MANAGER',mediaLabel:'MEDIA / EVIDENCE SLOT',
      status_ongoing:'ONGOING',status_completed:'EXPERIENCE',status_contribution:'CONTRIBUTION',
      skip:'Skip to main content',navHome:'Main',navFolio:'Folio',navContact:'Contact',
      heroEyebrow:'PROJECTS & EXPLORATIONS',heroLine1:'Selected',heroLine2:'work.',heroDesc:'Exploring the intersections of science, learning and technology through thoughtful projects and ideas.',
      resultsLabel:'PROJECTS',backTop:'BACK TO TOP ↑',backToWork:'Back to all work',
      factField:'Discipline',factRole:'Role / scope',factStatus:'Status',factYear:'Year',contextLabel:'THE STARTING POINT',
      processLabel:'HOW IT COMES TOGETHER',caseProcessHeading:'Think, <em>then build.</em>',
      nextProjectLabel:'NEXT PROJECT',viewAllProjects:'VIEW ALL PROJECTS',
      cat_all:'All work',cat_research:'Research',cat_digital:'Digital',cat_education:'Education',cat_systems:'Systems',openCase:'View case study',
      genomeJump:'EXPLORE 3D GENOME ATLAS ↘',genomeOverline:'3D INTERACTIVE ATLAS',genomeTitle:'A genome in <em>motion.</em>',
      genomeIntro:'Scroll to assemble a circular chloroplast genome schematic, filter gene groups, or search any gene name.',
      genomeStageTitle:'Chloroplast genome',genomeAssembledLabel:'GENE SEGMENTS',genomeCenterInstruction:'Scroll to assemble gene segments',
      genomeLegendTitle:'EXPLORE GENE GROUPS',genomeReset:'SHOW ALL ↺',genomeDisclaimer:'Educational schematic only. Gene positions are not actual annotation coordinates.',
      genomeGoBack:'BACK TO TOP ↑',genomeCaseAction:'VIEW RESEARCH CASE STUDY ↗',
      category_research:'RESEARCH / GENOMICS',category_digital:'DIGITAL / WEB',category_education:'EDUCATION / DESIGN',category_systems:'SYSTEMS / TOOLS',
      draft_inprogress:'IN PROGRESS',draft_concept:'CONCEPT'
    }
  };

  const ASSET = {
    genome:'assets/genome.webp',
    lab:'assets/lab.webp',
    learning:'assets/learning.webp',
    systems:'assets/systems.webp',
    speaking:'assets/speaking.webp',
    tutoring:'../../website/assets/course.webp',
    book:'../../website/assets/books.webp',
    field:'assets/field.webp'
  };

  const BADGE_CLASS = {
    research: '',
    digital: 'v16-badge--digital',
    systems: 'v16-badge--systems',
    education: 'v16-badge--edu'
  };

  function getStorage() { try { return localStorage.getItem('portfolio_lang'); } catch { return null; } }
  function setStorage(v) { try { localStorage.setItem('portfolio_lang', v); } catch {} }

  let lang = (new URLSearchParams(location.search).get('lang') || getStorage()) === 'en' ? 'en' : 'th';
  let category = 'all';
  const page = document.body.dataset.page;
  let current = null;
  let scheduled = false;

  function node(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function fillText(selector, value) {
    const el = $(selector);
    if (el) el.textContent = value;
  }

  function applyCopy() {
    document.documentElement.lang = lang;
    const dict = COPY[lang];
    $$('[data-t]').forEach(el => { if (dict[el.dataset.t] !== undefined) el.textContent = dict[el.dataset.t]; });
    $$('[data-t-html]').forEach(el => { if (dict[el.dataset.tHtml] !== undefined) el.innerHTML = dict[el.dataset.tHtml]; });
    $$('[data-th][data-en]').forEach(el => { el.textContent = el.dataset[lang]; });
    fillText('#languageLabel', lang === 'th' ? 'EN' : 'TH');
    $('#languageToggle')?.setAttribute('aria-label', lang === 'th' ? 'Switch to English' : 'เปลี่ยนภาษาเป็นไทย');
  }

  function setLanguage(v) {
    lang = v === 'en' ? 'en' : 'th';
    setStorage(lang);
    applyCopy();
    if (page === 'index') {
      renderFilters();
      renderGallery();
      document.title = lang === 'th' ? 'ผลงาน — สุธาวริน ศิริภัทราณิชา' : 'Selected Work — Suthawarin Siriphattharanicha';
    } else {
      renderCase();
    }
    document.dispatchEvent(new CustomEvent('portfolio:language', { detail: { lang } }));
  }

  function renderFilters() {
    const wrap = $('#filters');
    if (!wrap) return;
    wrap.replaceChildren();
    for (const cat of data.categories) {
      const count = cat === 'all' ? data.projects.length : data.projects.filter(p => p.category === cat).length;
      const button = node('button', `filter-button${cat === category ? ' is-active' : ''}`, COPY[lang][`cat_${cat}`]);
      button.type = 'button';
      button.dataset.category = cat;
      button.setAttribute('aria-pressed', cat === category ? 'true' : 'false');
      button.append(node('span', 'category-count', `(${String(count).padStart(2, '0')})`));
      button.addEventListener('click', () => {
        category = cat;
        renderFilters();
        renderGallery();
        const status = $('#statusMessage');
        if (status) status.textContent = lang === 'th' ? `แสดง ${count} โครงการ` : `Showing ${count} projects`;
      });
      wrap.append(button);
    }
  }

  function renderGallery() {
    const grid = $('#projectGrid');
    if (!grid) return;
    grid.replaceChildren();
    const selected = data.projects.filter(p => category === 'all' || p.category === category);
    fillText('#resultsCount', String(selected.length).padStart(2, '0'));

    for (const p of selected) {
      const copy = p[lang];
      const a = node('a', 'v16-card reveal');
      a.href = `project.html?slug=${encodeURIComponent(p.slug)}`;
      a.setAttribute('aria-label', `${COPY[lang].openCase}: ${copy.title}`);

      const media = node('div', 'v16-card-media');
      const img = document.createElement('img');
      img.src = ASSET[p.art] || ASSET.genome;
      img.alt = copy.title;
      img.loading = 'lazy';
      img.decoding = 'async';
      media.append(img);

      const body = node('div', 'v16-card-body');
      const meta = node('div', 'v16-card-meta');
      const badge = node('span', `v16-badge ${BADGE_CLASS[p.category] || ''}`.trim(), COPY[lang][`category_${p.category}`]);
      const year = node('span', 'v16-card-year', p[lang === 'th' ? 'yearTh' : 'yearEn'] || p.year);
      meta.append(badge, year);

      const h3 = node('h3', '', copy.title);
      const desc = node('p', '', copy.short);

      const foot = node('div', 'v16-card-foot');
      foot.append(node('span', '', COPY[lang].openCase), node('span', '', '↗'));

      body.append(meta, h3, desc, foot);
      a.append(media, body);
      grid.append(a);
    }
  }

  function renderCase() {
    if (!current) return;
    const p = current;
    const copy = p[lang];
    document.title = `${copy.title} — Suthawarin / Work`;
    const meta = $('meta[name="description"]');
    if (meta) meta.content = copy.short;

    fillText('#caseNumber', p.number);
    fillText('#caseCategory', p.slug==='sakaerat'?'RESEARCH / ECOLOGY':COPY[lang][`category_${p.category}`]);
    const catEl = $('#caseCategory');
    if (catEl) catEl.className = `v16-badge ${BADGE_CLASS[p.category] || ''}`.trim();
    const yr = p[lang === 'th' ? 'yearTh' : 'yearEn'] || p.year;
    fillText('#caseYear', yr);
    fillText('#caseTitle', copy.title);
    fillText('#caseSubtitle', copy.subtitle);
    fillText('#caseShort', copy.short);
    fillText('#caseDiscipline', copy.discipline);
    fillText('#caseRole', copy.role);
    fillText('#caseStatus', copy.status);
    fillText('#caseFactYear', yr);
    fillText('#caseChallengeTitle', copy.challengeTitle);
    fillText('#caseChallengeText', copy.challenge);
    fillText('#caseOutcomeTitle', copy.outcomeTitle);
    fillText('#caseOutcomeText', copy.outcome);
    fillText('#caseNote', copy.note);
    fillText('#caseArtIndex', `${p.number} — ${yr}`);
    fillText('#caseBannerLabel', p.slug === 'cpgenome' ? 'CHLOROPLAST GENOME' : `${copy.title.toUpperCase()} / OUTCOME`);
    fillText('#caseVisualRail', p.slug === 'cpgenome' ? '05 / CHLOROPLAST GENOME' : '05 / PROJECT VISUAL');

    const cover = $('#caseCover');
    if (cover) { cover.src = ASSET[p.art] || ASSET.genome; cover.alt = copy.title; }
    const detail = $('#caseDetailCover');
    if (detail) { detail.src = ASSET[p.art] || ASSET.genome; detail.alt = copy.title; }

    const tagWrap = $('#caseTags');
    if (tagWrap) tagWrap.replaceChildren(...p.tags.map(tag => node('span', '', tag)));
    const methods = $('#caseMethods');
    if (methods) methods.replaceChildren(...copy.methods.map(m => node('span', '', m)));

    const steps = $('#caseSteps');
    if (steps) {
      steps.replaceChildren();
      for (const [num, title, description] of copy.approach) {
        const card = node('div', 'process-card reveal');
        card.append(node('span', 'process-num', num), node('h3', '', title), node('p', '', description));
        steps.append(card);
      }
    }

    const genomeActive = p.slug === 'cpgenome';
    const genomeSection = $('#genome-explorer');
    const genomeLink = $('#caseExploreLink');
    if (genomeSection) genomeSection.hidden = !genomeActive;
    if (genomeLink) {
      if (genomeActive) {
        genomeLink.hidden = false;
        genomeLink.innerHTML = `<a class="v16-btn-primary" href="#genome-explorer">${COPY[lang].genomeJump}</a>`;
      } else if (p.liveUrl) {
        genomeLink.hidden = false;
        const label = lang === 'th' ? 'เยี่ยมชมเว็บไซต์จริง theaclab.in.th ↗' : 'Visit Live Site · theaclab.in.th ↗';
        genomeLink.innerHTML = `<a class="v16-btn-primary" href="${p.liveUrl}" target="_blank" rel="noopener noreferrer">${label}</a>`;
      } else {
        genomeLink.hidden = true;
      }
    }

    const archive = $('#caseEvidence');
    const detailBlocks = $('#caseHighlights');
    const mediaGrid = $('#caseMediaGrid');
    if (archive && detailBlocks && mediaGrid) {
      const blocks = Array.isArray(p.highlights) ? p.highlights : [];
      const slots = [];
      archive.hidden = !blocks.length && !slots.length;
      detailBlocks.replaceChildren();
      for (const block of blocks) {
        const section = node('section', 'case-highlight-block reveal');
        section.append(node('h3', '', block[lang]));
        const ul = node('ul', 'case-highlight-list');
        for (const item of block.items) ul.append(node('li', '', item));
        section.append(ul);
        detailBlocks.append(section);
      }
      mediaGrid.replaceChildren();
      for (const id of slots) {
        const slot = node('div', 'case-media-placeholder reveal');
        slot.dataset.mediaSlot = id;
        slot.dataset.project = p.slug;
        const slotName = ({
          book_cover:{th:'ภาพปกหนังสือ 360 Concept in Biology',en:'360 Concept in Biology — book cover'},
          book_credits:{th:'หน้าระบุผู้ร่วมตรวจทาน',en:'Academic review credits'},
          speaker_event:{th:'ภาพกิจกรรมวิทยากร',en:'Invited speaker photograph'},
          lecture_gallery:{th:'ภาพการบรรยาย / โปสเตอร์กิจกรรม',en:'Lecture gallery / poster'},
          tutoring_photo:{th:'ภาพการสอน AreWarin Tutor',en:'Tutoring session photo'},
          fieldwork_photo:{th:'ภาพการศึกษาภาคสนาม',en:'Research fieldwork image'}
        })[id]?.[lang] || id;
        slot.append(
          node('span', 'placeholder-symbol', '+'),
          node('span', 'placeholder-kicker', COPY[lang].mediaLabel),
          node('strong', '', slotName),
          node('span', 'placeholder-hint', COPY[lang].mediaAwaiting)
        );
        mediaGrid.append(slot);
      }
    }

    const index = data.projects.findIndex(x => x.slug === p.slug);
    const next = data.projects[(index + 1) % data.projects.length];
    const nextLink = $('#nextProjectLink');
    if (nextLink) nextLink.href = `project.html?slug=${encodeURIComponent(next.slug)}`;
    fillText('#nextProjectName', next[lang].title);
  }

  function setScroll() {
    const scroll = window.scrollY;
    $('#workHeader')?.classList.toggle('scrolled', scroll > 40);
    const total = document.documentElement.scrollHeight - innerHeight;
    const bar = $('#readingProgress');
    if (bar) bar.style.transform = `scaleX(${total > 0 ? Math.min(1, Math.max(0, scroll / total)) : 0})`;
  }

  function setup() {
    if (page === 'project') {
      const params = new URLSearchParams(location.search);
      const slug = params.get('slug') || params.get('project');
      current = data.projects.find(p => p.slug === slug);
      if (!current) { location.replace('../index.html#work'); return; }
    } else if (page === 'index') {
      const query = new URLSearchParams(location.search).get('project');
      if (query && data.projects.some(p => p.slug === query)) {
        location.replace(`project.html?slug=${encodeURIComponent(query)}`);
        return;
      }
    }
    fillText('#year', String(new Date().getFullYear()));
    $('#languageToggle')?.addEventListener('click', () => setLanguage(lang === 'th' ? 'en' : 'th'));
    setLanguage(lang);
    if (page === 'project' && current?.slug === 'cpgenome' && location.hash === '#genome-explorer') {
      requestAnimationFrame(() => setTimeout(() => $('#genome-explorer')?.scrollIntoView({ behavior: 'instant', block: 'start' }), 75));
    }
    setScroll();
    addEventListener('scroll', () => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => { setScroll(); scheduled = false; });
    }, { passive: true });
    addEventListener('resize', setScroll, { passive: true });
  }

  setup();
})();
