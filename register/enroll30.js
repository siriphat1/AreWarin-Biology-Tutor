/* ==========================================================================
   BioAre Enrollment 30.6 — Interactive UX Upgrade
   - Mito Category Hero + Tutor Avatar Stacks
   - Clean Tutor Cards & Calm Profile Modal
   - Unified Main-Site Course Cards + Course Detail Modal (with Tutor Photo)
   - Conversational Typewriter Step 4 Wizard (Member Auto-Pull + Dream Faculty)
   - Visual Cart & Summary Cards (Course Cover + Circular Tutor Avatar)
   - Thermal Receipt Printer Slide-Down Animation on #successView
   ========================================================================== */
(() => {
  'use strict';

  const esc = (v) =>
    String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const $ = (id) => document.getElementById(id);
  const st = () => (typeof window.__BIO_ENROLL_STATE === 'function' ? window.__BIO_ENROLL_STATE() : {});

  function slugForTutor(name) {
    if (window.BioCards30?.slug) return window.BioCards30.slug(name);
    const n = String(name || '');
    if (/พี่อาร์|สุธาวริน/.test(n)) return 'ar';
    if (/พี่ต่อ/.test(n)) return 'tor';
    if (/พี่ต้อง/.test(n)) return 'tong';
    if (/พี่เอมมี่|พี่เอ็มมี่/.test(n)) return 'emmy';
    return '';
  }

  function resolveTutorPhoto(name, rawImg) {
    const sl = slugForTutor(name);
    if (window.BioCards30?.resolveTutorPhoto) {
      return window.BioCards30.resolveTutorPhoto(rawImg, sl, '../');
    }
    const local = sl === 'ar' ? '../website/assets/ar-profile.webp' : sl ? `../website/portraits/${sl}.webp` : '../website/assets/mito.svg';
    return { src: local, fallback: '../website/assets/mito.svg' };
  }

  function resolveCourseCover(course, tutorName) {
    const sl = slugForTutor(tutorName);
    const fallback = sl === 'ar' ? '../website/assets/course.webp' : sl ? `../website/subjects/${sl}.webp` : '../website/assets/course.webp';
    const raw = String(course?.img || course?.cover || '').trim();
    if (raw && /^https:\/\//i.test(raw) && !/pic\.in\.th/i.test(raw)) {
      const url = window.BioCards30?.resolveCover ? window.BioCards30.resolveCover(raw) : raw;
      return { src: url || fallback, fallback, isArt: false };
    }
    return { src: fallback, fallback: '../website/assets/course.webp', isArt: true };
  }

  function resolveStudentAvatar() {
    const mc = st().memberCheckout || window.memberCheckout;
    let stored = '';
    try {
      if (mc?.user?.id) stored = localStorage.getItem('bioare_avatar30_' + mc.user.id) || '';
    } catch {}
    const raw =
      mc?.profile?.avatar_url ||
      mc?.user?.user_metadata?.avatar_url ||
      mc?.user?.user_metadata?.picture ||
      stored ||
      '';
    const resolved = raw && window.BioCards30?.resolveCover ? window.BioCards30.resolveCover(raw) : raw;
    if (resolved && /^https:\/\//i.test(resolved) && !/pic\.in\.th/i.test(resolved)) {
      return { src: resolved, isReal: true };
    }
    return { src: '../website/assets/welcome.webp', isReal: false };
  }

  const FULL_NAME_MAP = {
    ar: 'สุธาวริน ศิริภัทราณิชา',
    tor: 'กิตติศักดิ์ จันทะวัตร์',
    emmy: 'กีรติยาพร ศิริภัทราณิชา',
    tong: 'ปราการ บุญใส'
  };

  function getTutorFullName(tName, prof) {
    const rawReal = String(prof?.realName || prof?.fullName || '').trim();
    const sl = slugForTutor(tName);
    if (rawReal && rawReal !== tName && /\s/.test(rawReal)) return rawReal;
    return FULL_NAME_MAP[sl] || (rawReal && rawReal !== tName ? rawReal : 'ทีมผู้สอน BioAre Academy');
  }

  function readSignupPrefill() {
    try {
      return JSON.parse(localStorage.getItem('bioare_signup_prefill30') || '{}') || {};
    } catch {
      return {};
    }
  }

  function syncNameToMemberSystem(fullName, nickname) {
    const fn = String(fullName || '').trim();
    const nn = String(nickname || '').trim().replace(/^น้อง\s*/, '');
    if (!fn && !nn) return;
    try {
      const prev = readSignupPrefill();
      localStorage.setItem(
        'bioare_signup_prefill30',
        JSON.stringify({ ...prev, ...(fn ? { full_name: fn } : {}), ...(nn ? { nickname: nn } : {}), ts: Date.now() })
      );
    } catch {}
    const sb = window.AreWarinAPI?.sb;
    const mc = st().memberCheckout || window.memberCheckout;
    if (mc?.user) {
      mc.user.user_metadata = {
        ...(mc.user.user_metadata || {}),
        ...(fn ? { full_name: fn, card_name: fn } : {}),
        ...(nn ? { nickname: nn } : {})
      };
    }
    if (mc?.profile) {
      if (fn) mc.profile.display_name = fn;
      if (nn) mc.profile.nickname = nn;
    }
    if (!sb) return;
    (async () => {
      try {
        const patch = {};
        if (fn) {
          patch.full_name = fn;
          patch.card_name = fn;
        }
        if (nn) patch.nickname = nn;
        if (Object.keys(patch).length) await sb.auth.updateUser({ data: patch });
      } catch {}
      if (mc?.profile?.id && nn) {
        try {
          await sb.rpc('bioare_update_student_profile19', { p_nickname: nn });
        } catch {}
      }
    })();
  }

  function buildVisualCartCard(item, idx, removable) {
    const S = st();
    const list = (S.coursesByTutor || {})[item.tutor] || [];
    const course = list.find((c) => c.name === item.course) || {};
    const prof = (S.tutorProfiles || {})[item.tutor] || {};
    const cov = resolveCourseCover(course, item.tutor);
    const av = resolveTutorPhoto(item.tutor, prof.img);
    const targetTag = course.target ? `<span><i class="fas fa-bullseye" style="color:#6450c8;margin-right:3px"></i>${esc(course.target)}</span>` : '';
    return `
      <article class="en30-cart-card">
        <div class="en30-cart-visual">
          <img class="en30-cart-cover ${cov.isArt ? 'is-art' : ''}" src="${esc(cov.src)}" alt="" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='${esc(cov.fallback)}';this.classList.add('is-art')">
          <span class="en30-cart-tutor-av"><img src="${esc(av.src)}" alt="${esc(item.tutor)}" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='${esc(av.fallback)}'"></span>
        </div>
        <div class="en30-cart-copy">
          <div class="en30-cart-title">${esc(item.course)}</div>
          <div class="en30-cart-meta">
            <b>${esc(item.tutor)}</b>
            ${targetTag}
            ${item.isUni ? '<span style="color:#6450c8;font-weight:700">· มหาวิทยาลัย</span>' : ''}
          </div>
        </div>
        ${removable ? `<button type="button" class="en30-cart-remove" onclick="removeCourseFromCart(${idx})" aria-label="ลบคอร์ส"><i class="fas fa-trash-alt text-xs"></i></button>` : `<span style="font-size:11.5px;font-weight:700;color:#6450c8;background:#f3efff;padding:4px 9px;border-radius:999px">${String(idx + 1).padStart(2, '0')}</span>`}
      </article>
    `;
  }

  /* ---------------- 0. First-Entry Mito Welcome Screen (Before Policy #step2) ---------------- */
  let welcomeShown = false;
  let globalTypeTimer = null;

  function runTypeText(el, text, onDone, speed = 30) {
    const full = String(text || '');
    const chars = Array.from(full);
    let doneFired = false;
    const finish = () => {
      if (doneFired) return;
      doneFired = true;
      if (el) {
        clearInterval(el.__en30TypeTimer);
        clearTimeout(el.__en30DoneTimer);
        clearTimeout(el.__en30FailTimer);
        el.__en30TypeTimer = null;
        el.__en30DoneTimer = null;
        el.__en30FailTimer = null;
        const sp = el.querySelector('.en30-t');
        if (sp) sp.textContent = full;
        else el.textContent = full;
        el.querySelector('.en30-caret')?.remove();
      }
      try {
        onDone?.();
      } catch {}
    };
    if (!el || !chars.length) {
      finish();
      return;
    }
    clearInterval(el.__en30TypeTimer);
    clearTimeout(el.__en30DoneTimer);
    clearTimeout(el.__en30FailTimer);
    el.innerHTML = '<span class="en30-t"></span><span class="en30-caret" aria-hidden="true"></span>';
    const span = el.querySelector('.en30-t');
    let i = 0;
    el.__en30TypeTimer = setInterval(() => {
      i++;
      if (span) span.textContent = chars.slice(0, i).join('');
      if (i >= chars.length) {
        clearInterval(el.__en30TypeTimer);
        el.__en30TypeTimer = null;
        el.__en30DoneTimer = setTimeout(finish, 120);
      }
    }, speed);
    // Hard failsafe so mobile WebViews (LINE/iOS) can never freeze mid-typing
    el.__en30FailTimer = setTimeout(finish, Math.max(900, chars.length * speed + 500));
  }

  function showWelcomeBeforePolicy() {
    const step2 = $('step2');
    if (!step2 || welcomeShown) return;
    welcomeShown = true;

    let view = $('en30WelcomeView');
    if (!view) {
      view = document.createElement('div');
      view.id = 'en30WelcomeView';
      view.className = 'en30-welcome-wrap';
      step2.prepend(view);
    }

    const mc = st().memberCheckout || window.memberCheckout;
    const rawNick =
      mc?.profile?.nickname ||
      mc?.user?.user_metadata?.nickname ||
      (mc?.profile?.display_name || mc?.user?.user_metadata?.full_name || '')
        .replace(/^(นาย|นางสาว|น\.ส\.|ด\.ช\.|ด\.ญ\.|น้อง)\s*/i, '')
        .split(/\s+/)[0] ||
      '';
    const greetText = rawNick
      ? `สวัสดีครับ${formatNong(rawNick)} ยินดีต้อนรับสู่ BioAre นะครับ ✨ พร้อมเริ่มเลือกคอร์สเรียนด้วยกันหรือยัง?`
      : 'สวัสดีครับ ยินดีต้อนรับสู่ BioAre Academy นะครับ ✨ น้องไมโทพร้อมพาไปเลือกคอร์สที่ใช่แล้ว!';

    view.innerHTML = `
      <div class="en30-welcome-stage">
        <img src="../website/assets/welcome.webp" alt="น้อง Mito BioAre">
      </div>
      <div class="en30-mito-brand"><img src="../website/assets/mito.svg" alt=""> BioAre Academy · ยินดีต้อนรับ</div>
      <h2 class="en30-greet-title" id="en30WelcomeType" style="max-width:520px"></h2>
      <p class="en30-wiz-sub" style="max-width:460px">ขั้นตอนง่ายๆ เพียง 3 ขั้น น้องไมโทจะคอยแนะนำไปทีละขั้นอย่างสบายใจครับ</p>
      <div class="en30-welcome-steps is-waiting" id="en30WelcomeSteps">
        <div class="en30-welcome-step"><b>1</b><span>อ่านข้อตกลง<br>การเรียน</span></div>
        <div class="en30-welcome-step"><b>2</b><span>เลือกวิชาและ<br>ติวเตอร์ที่ใช่</span></div>
        <div class="en30-welcome-step"><b>3</b><span>นัดเวลาเรียน<br>และยืนยัน</span></div>
      </div>
      <div class="en30-fade-box is-waiting" id="en30WelcomeCtaWrap" style="margin-top:8px;display:flex;flex-direction:column;align-items:center;gap:10px">
        <button type="button" class="en30-btn-primary" id="en30WelcomeStartBtn" style="padding:13px 28px;font-size:15px">
          เริ่มกันเลย · ไปหน้าข้อตกลง <i class="fas fa-arrow-right"></i>
        </button>
        <a href="../trial/index.html" style="font-size:13px;font-weight:700;color:#6450c8;text-decoration:none;padding:6px 12px;border-radius:999px;background:#f4f0ff;border:1px solid #e4dcf9">
          <i class="fas fa-comments mr-1"></i> ยังไม่แน่ใจ? จองปรึกษา / ทดลองเรียนฟรี 15 นาที →
        </a>
      </div>
    `;

    step2.classList.add('en30-welcome-active');
    $('en30WelcomeStartBtn')?.addEventListener('click', () => {
      step2.classList.remove('en30-welcome-active');
      view.remove();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    runTypeText($('en30WelcomeType'), greetText, () => {
      $('en30WelcomeSteps')?.classList.remove('is-waiting');
      setTimeout(() => $('en30WelcomeCtaWrap')?.classList.remove('is-waiting'), 120);
    }, 28);
  }

  /* ---------------- 0.5 Conversational Typewriter for #stepCourse27 ("อยากเรียนแบบไหน?") ---------------- */
  function animateCourse27Chooser() {
    const panel = $('stepCourse27');
    if (!panel || panel.dataset.stage !== 'choose') return;
    const head = panel.querySelector('.vc-head');
    const modes = panel.querySelector('.vc-modes');
    if (!head || !modes) return;
    if (!head.classList.contains('en30-vc-mito-head')) {
      head.classList.add('en30-vc-mito-head');
      const img = document.createElement('img');
      img.src = '../website/assets/welcome.webp';
      img.alt = 'น้อง Mito';
      const wrap = document.createElement('div');
      wrap.style.minWidth = '0';
      while (head.firstChild) wrap.appendChild(head.firstChild);
      head.append(img, wrap);
    }
    const h2 = head.querySelector('h2');
    modes.classList.add('en30-fade-box', 'is-waiting');
    runTypeText(h2, 'วันนี้น้องอยากเรียนแบบไหนดีครับ? ✨', () => {
      modes.classList.remove('is-waiting');
    }, 30);
  }

  /* ---------------- 1. Upgrade #stepCategory (Mito Hero + Typewriter + Tutor Avatar Stacks) ---------------- */
  function upgradeCategoryHero(animateNow = false) {
    const hero = document.querySelector('#stepCategory .onb3-hero, #stepCategory .en30-mito-banner');
    if (!hero) return;
    if (!hero.dataset.en30Upgraded) {
      hero.dataset.en30Upgraded = '1';
      hero.className = 'en30-mito-banner';
      hero.innerHTML = `
        <div class="en30-mito-avatar"><img src="../website/assets/welcome.webp" alt="น้อง Mito BioAre"></div>
        <div style="min-width:0;flex:1">
          <div class="en30-mito-brand"><img src="../website/assets/mito.svg" alt=""> BioAre Academy · น้อง Mito ชวนคุย</div>
          <h2 id="en30CatTypeHead">อยากเรียนวิชาอะไรมากที่สุดครับ? ✨</h2>
          <p>เลือกหมวดวิชาที่สนใจ น้อง Mito จะพาไปดูติวเตอร์และคอร์สที่เปิดสอนทันที</p>
        </div>
      `;
    }
    if (animateNow) {
      const grid = $('categoryGrid');
      const intro = document.querySelector('#stepCategory .onb3-category-intro');
      grid?.classList.add('en30-fade-box', 'is-waiting');
      intro?.classList.add('en30-fade-box', 'is-waiting');
      runTypeText($('en30CatTypeHead'), 'อยากเรียนวิชาอะไรมากที่สุดครับ? ✨', () => {
        intro?.classList.remove('is-waiting');
        setTimeout(() => grid?.classList.remove('is-waiting'), 90);
      }, 28);
    }
  }

  function installCategoryOverride() {
    window.renderCategories = function () {
      upgradeCategoryHero();
      const container = $('categoryGrid');
      if (!container) return;

      const S = st();
      const profiles = S.tutorProfiles || {};
      const cats = S.categories || [];
      const availableCategories = new Set();
      Object.values(profiles).forEach((t) => (t.categories || []).forEach((c) => availableCategories.add(c)));
      const filteredCategories = cats.filter((c) => c.active !== false && availableCategories.has(c.id));

      if (!filteredCategories.length) {
        container.innerHTML = '<div class="onb3-empty"><i class="fas fa-box-open mr-1"></i> ยังไม่พบหมวดวิชาที่เปิดสอนในขณะนี้</div>';
        return;
      }

      const catTheme = (cat) => {
        const hay = `${cat.id || ''} ${cat.name || ''} ${cat.desc || ''}`.toLowerCase();
        if (/ปฏิบัติการ|lab|วิทย|science|sci\b/.test(hay) && !/ชีววิทยา(?!.*ปฏิบัติการ)/.test(hay))
          return { icon: 'fas fa-microscope', bg: '#eefaf6', line: '#cdeee3', accent: '#12856d', art: '../website/subjects/emmy.webp', en: cat.desc || 'Science & Practical Biology' };
        if (/ชีวเคมี|biochem/.test(hay))
          return { icon: 'fas fa-vial', bg: '#f4f0ff', line: '#dfd6fb', accent: '#6450c8', art: '../website/assets/dna.webp', en: cat.desc || 'Biochemistry' };
        if (/ชีววิทยา|bio/.test(hay))
          return { icon: 'fas fa-dna', bg: '#f4f0ff', line: '#dfd6fb', accent: '#6450c8', art: '../website/assets/course.webp', en: cat.desc || 'Biology' };
        if (/เคมี|chem/.test(hay))
          return { icon: 'fas fa-flask', bg: '#fff5f7', line: '#fadce4', accent: '#be3a68', art: '../website/subjects/tong.webp', en: cat.desc || 'Chemistry' };
        if (/คณิต|math/.test(hay))
          return { icon: 'fas fa-calculator', bg: '#f0f5ff', line: '#d4e2fc', accent: '#3b5ccc', art: '../website/subjects/tor.webp', en: cat.desc || 'Mathematics' };
        if (/ฟิสิกส์|physics/.test(hay))
          return { icon: 'fas fa-atom', bg: '#eef6ff', line: '#cfe4fc', accent: '#2563eb', art: '../website/subjects/tor.webp', en: cat.desc || 'Physics' };
        if (/ดาราศาสตร์|astro/.test(hay))
          return { icon: 'fas fa-moon', bg: '#f3f1ff', line: '#dcd6fc', accent: '#5b3ec4', art: '../website/subjects/tor.webp', en: cat.desc || 'Astronomy' };
        if (/อังกฤษ|english/.test(hay))
          return { icon: 'fas fa-language', bg: '#f0f9ff', line: '#cde9fb', accent: '#0284c7', art: '../website/assets/books.webp', en: cat.desc || 'English' };
        return { icon: cat.icon || 'fas fa-book-open', bg: '#f6f3ff', line: '#e5dff7', accent: '#6450c8', art: '../website/assets/books.webp', en: cat.desc || 'BioAre Subject' };
      };

      container.innerHTML = filteredCategories
        .map((cat) => {
          const tutorEntries = Object.entries(profiles).filter(([, t]) => (t.categories || []).includes(cat.id) && (typeof window.isTutorOpen === 'function' ? window.isTutorOpen(t) : t.active !== false));
          let courseCount = 0;
          tutorEntries.forEach(([key]) => {
            courseCount += ((S.coursesByTutor || {})[key] || []).length;
          });
          const avHtml = tutorEntries
            .slice(0, 4)
            .map(([key, t]) => {
              const ph = resolveTutorPhoto(t.name || key, t.img);
              return `<span class="en30-av-mini" title="${esc(t.name || key)}"><img src="${esc(ph.src)}" alt="${esc(t.name || key)}" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='${esc(ph.fallback)}'"></span>`;
            })
            .join('');
          const namesText = tutorEntries.map(([k, t]) => t.name || k).join(' · ') || 'ทีมติวเตอร์ BioAre';
          const th = catTheme(cat);
          return `
            <button type="button" class="en30-cat-card" style="--cat-bg:${th.bg};--cat-line:${th.line};--cat-accent:${th.accent}" onclick="selectCategory('${esc(cat.id)}')">
              <div class="en30-cat-main">
                <div class="en30-cat-left">
                  <div class="en30-cat-icon"><i class="${esc(th.icon)}"></i></div>
                  <div style="min-width:0">
                    <div class="en30-cat-title">${esc(cat.name)}</div>
                    <div class="en30-cat-sub">${esc(th.en)}</div>
                  </div>
                </div>
                <div class="en30-cat-art"><img src="${esc(th.art)}" alt="" loading="lazy"></div>
              </div>
              <div class="en30-cat-tutors">
                <div class="en30-avatar-stack">
                  <div class="en30-av-group">${avHtml}</div>
                  <span class="en30-av-names">${esc(namesText)}</span>
                </div>
                <div class="en30-cat-right-pills">
                  <span class="en30-cat-badge">${courseCount} คอร์ส</span>
                  <span class="en30-cat-go"><i class="fas fa-arrow-right"></i></span>
                </div>
              </div>
            </button>
          `;
        })
        .join('');
    };
  }

  /* ---------------- 2. Upgrade #stepTutor (Clean Portrait Cards + Calm Profile Modal) ---------------- */
  function installTutorOverrides() {
    window.renderTutors = function () {
      const container = $('tutorGridContainer');
      if (!container) return;

      const S = st();
      const profiles = S.tutorProfiles || {};
      const selCat = S.selectedCategory;
      const selLvl = S.selectedLevel || 'all';
      const filtered = Object.entries(profiles).filter(([, p]) => {
        const catMatch = (p.categories || []).includes(selCat);
        const lvlMatch = selLvl === 'all' || (p.levels || []).includes(selLvl);
        return catMatch && lvlMatch;
      });

      const countEl = $('tutorResultCount');
      if (countEl) countEl.textContent = filtered.length + ' คน';

      if (!filtered.length) {
        container.innerHTML =
          '<div class="tv4-empty" style="grid-column:1/-1"><div class="tv4-empty-icon"><i class="fas fa-user-slash"></i></div><strong>ยังไม่พบติวเตอร์ในระดับชั้นนี้</strong><span>ลองเปลี่ยนระดับชั้น หรือกลับไปเลือกหมวดวิชาอื่น</span></div>';
        return;
      }

      container.innerHTML = filtered
        .map(([key, t]) => {
          const ph = resolveTutorPhoto(t.name || key, t.img);
          const lvlLabels = typeof window.getTutorLevelLabels === 'function' ? window.getTutorLevelLabels(t) : [];
          const tagsHtml = lvlLabels.slice(0, 3).map((l) => `<span>${esc(l.name)}</span>`).join('');
          const cCount = ((S.coursesByTutor || {})[key] || []).length;
          const open = typeof window.isTutorOpen === 'function' ? window.isTutorOpen(t) : t.active !== false;
          const safeKey = key.replace(/'/g, "\\'");
          return `
            <article class="en30-tutor-card">
              <div class="en30-tutor-media">
                <span class="en30-tutor-status ${open ? '' : 'closed'}">${open ? 'เปิดรับสมัคร' : 'ปิดรับชั่วคราว'}</span>
                <img src="${esc(ph.src)}" alt="${esc(t.name || key)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='${esc(ph.fallback)}'">
                <span class="en30-tutor-count">${cCount} คอร์ส</span>
              </div>
              <div class="en30-tutor-body">
                <div>
                  <h3 class="en30-tutor-name">${esc(t.name || key)}</h3>
                  ${t.realName ? `<p class="en30-tutor-real">${esc(t.realName)}</p>` : ''}
                </div>
                <p class="en30-tutor-role">${esc(t.role || (t.edu && t.edu[0]) || 'ทีมติวเตอร์ BioAre Academy')}</p>
                ${tagsHtml ? `<div class="en30-tutor-tags">${tagsHtml}</div>` : ''}
                <div class="en30-tutor-actions">
                  <button type="button" class="en30-btn-soft" onclick="showTutorProfile('${safeKey}')"><i class="fas fa-user mr-1"></i> โปรไฟล์</button>
                  <button type="button" class="en30-btn-primary" ${open ? `onclick="selectTutor('${safeKey}')"` : 'disabled'}>${open ? 'เลือกติวเตอร์ <i class="fas fa-arrow-right"></i>' : 'ยังไม่เปิดรับ'}</button>
                </div>
              </div>
            </article>
          `;
        })
        .join('');
    };

    window.showTutorProfile = function (tutorName) {
      const S = st();
      const t = (S.tutorProfiles || {})[tutorName];
      if (!t) return;
      const ph = resolveTutorPhoto(t.name || tutorName, t.img);
      const courseList = (S.coursesByTutor || {})[tutorName] || [];
      const lvlLabels = typeof window.getTutorLevelLabels === 'function' ? window.getTutorLevelLabels(t) : [];
      const open = typeof window.isTutorOpen === 'function' ? window.isTutorOpen(t) : t.active !== false;
      const safeKey = tutorName.replace(/'/g, "\\'");

      const eduHtml = (t.edu || []).length
        ? t.edu.map((e) => `<li><i class="fas fa-graduation-cap" style="color:#6450c8;margin-top:3px"></i><span>${esc(e)}</span></li>`).join('')
        : '<li><span>ทีมผู้สอน BioAre Academy</span></li>';

      const awardHtml = (t.awards || []).length
        ? `<section class="en30-prof-sec"><h4><i class="fas fa-award"></i> ผลงานและประสบการณ์</h4><ul>${t.awards
            .map((a) => `<li><i class="fas fa-star" style="color:#f59e0b;margin-top:3px"></i><span>${esc(a)}</span></li>`)
            .join('')}</ul></section>`
        : '';

      const coursesHtml = courseList.length
        ? courseList.slice(0, 6).map((c) => `<span style="padding:5px 11px;border-radius:999px;background:#ffffff;border:1px solid #e5dff6;font-size:12px;font-weight:600;color:#4f3ab0">${esc(c.name)}</span>`).join('')
        : '<span style="font-size:12.5px;color:#837ba3">เปิดรับสอนสดแบบเดี่ยวและกลุ่มย่อย</span>';

      window.Swal.fire({
        title: '',
        html: `
          <div class="en30-prof-head">
            <div class="en30-prof-photo"><img src="${esc(ph.src)}" alt="${esc(t.name || tutorName)}" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='${esc(ph.fallback)}'"></div>
            <div style="min-width:0">
              <span style="font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#6450c8">BioAre Faculty</span>
              <h3 style="margin:3px 0 0;font-family:Anuphan,sans-serif;font-size:22px;font-weight:700;color:#262041">${esc(t.name || tutorName)}</h3>
              ${t.realName ? `<p style="margin:2px 0 0;font-size:13px;color:#585175">${esc(t.realName)}</p>` : ''}
              <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px">
                ${lvlLabels.map((l) => `<span style="padding:3px 10px;border-radius:999px;background:#ffffff;border:1px solid #e5dff6;font-size:11.5px;font-weight:600;color:#4f3ab0">${esc(l.name)}</span>`).join('')}
                <span style="padding:3px 10px;border-radius:999px;background:#e9f9f3;font-size:11.5px;font-weight:700;color:#12856d">${courseList.length} คอร์ส</span>
              </div>
            </div>
          </div>
          <div class="en30-prof-body">
            <section class="en30-prof-sec"><h4><i class="fas fa-graduation-cap"></i> ประวัติการศึกษา</h4><ul>${eduHtml}</ul></section>
            ${awardHtml}
            <section class="en30-prof-sec"><h4><i class="fas fa-book-open"></i> คอร์สที่เปิดสอน</h4><div style="display:flex;flex-wrap:wrap;gap:6px">${coursesHtml}</div></section>
            <button type="button" class="en30-btn-primary" style="width:100%;padding:13px 18px;font-size:14.5px" ${open ? `onclick="Swal.close();selectTutor('${safeKey}')"` : 'disabled'}>${open ? 'เลือกติวเตอร์คนนี้เพื่อดูคอร์ส <i class="fas fa-arrow-right"></i>' : 'ปิดรับสมัครชั่วคราว'}</button>
          </div>
        `,
        showCloseButton: true,
        showConfirmButton: false,
        customClass: { popup: 'en30-prof-popup' }
      });
    };
  }

  /* ---------------- 3. Upgrade #stepCourseCart (Unified Main-Site Cards + Detail Modal + Visual Cart) ---------------- */
  function installCourseOverrides() {
    window.showCourseDetails = function (tutor, index) {
      const S = st();
      const list = (S.coursesByTutor || {})[tutor] || [];
      const c = list[index];
      if (!c) return;
      const prof = (S.tutorProfiles || {})[tutor] || {};
      const selCatObj = (S.categories || []).find((x) => x.id === S.selectedCategory);
      if (window.BioCards30?.openDetail) {
        window.BioCards30.openDetail(
          {
            kind: 'live',
            title: c.name,
            subject: selCatObj?.name || c.subject || 'BioAre',
            teacher: prof.name || tutor,
            teacher_full: prof.realName || '',
            teacher_image: prof.img || '',
            tutor_id: c.tutorId || prof.id || '',
            cover: c.img || '',
            target: c.target || (c.isUni ? 'ระดับมหาวิทยาลัย' : ''),
            about: c.detail || '',
            full_desc: c.fullDesc || c.detail || '',
            syllabus: Array.isArray(c.syllabus) ? c.syllabus.join('\n') : (c.syllabus || ''),
            study_format: 'both'
          },
          { root: '../', preview: true }
        );
        // Enhance the modal footer button to directly toggle selection!
        const dlg = document.querySelector('dialog.detail30');
        const btn = dlg?.querySelector('.d30-cta');
        if (btn) {
          const syncBtn = () => {
            const cart = st().courseCart || [];
            const inCart = cart.some((x) => x.course === c.name && x.tutor === tutor);
            btn.textContent = inCart ? '✓ เลือกคอร์สนี้แล้ว (กดเพื่อนำออก)' : '＋ เลือกคอร์สนี้';
            btn.style.background = inCart ? '#12856d' : '';
          };
          syncBtn();
          btn.onclick = () => {
            const cur = st();
            const cart = cur.courseCart || [];
            const idx = cart.findIndex((x) => x.course === c.name && x.tutor === tutor);
            if (idx === -1) {
              if (cur.selectedStudyType === 'group' && cur.groupRegistrationMode === 'existing' && cart.length >= 1) {
                window.Swal?.fire('เลือกได้ครั้งละ 1 คอร์ส', 'สำหรับ “เลือกกลุ่มที่มีอยู่” กรุณาเลือกคอร์สหลัก 1 คอร์สครับ', 'info');
                return;
              }
              cart.push({
                tutor,
                tutorId: c.tutorId || prof.id || null,
                course: c.name,
                courseId: c.id || null,
                offeringId: c.offeringId || null,
                isUni: !!c.isUni
              });
            } else {
              cart.splice(idx, 1);
            }
            window.resetGroupClassChoice?.();
            window.renderCourseCartList?.();
            window.renderCartItems?.();
            syncBtn();
          };
        }
      }
    };

    window.renderCourseCartList = function () {
      const container = $('cartCourseListContainer');
      if (!container) return;
      const S = st();
      const tutor = S.selectedTutor;
      const prof = (S.tutorProfiles || {})[tutor] || {};
      const selCatObj = (S.categories || []).find((x) => x.id === S.selectedCategory);
      const allCourses = (S.coursesByTutor || {})[tutor] || [];
      const filterType = S.courseCatalogFilter || 'all';
      const q = String(S.courseCatalogSearch || '').trim().toLowerCase();
      const cart = S.courseCart || [];

      const filtered = allCourses.filter((c) => {
        if (filterType !== 'all' && c.type !== filterType) return false;
        if (!q) return true;
        return [c.name, c.detail, c.fullDesc, c.target, tutor].join(' ').toLowerCase().includes(q);
      });

      const countEl = $('courseResultCount');
      if (countEl) countEl.textContent = filtered.length + ' คอร์ส';

      if (!filtered.length) {
        container.innerHTML =
          '<div class="col-span-full py-10 text-center bg-white border border-dashed border-slate-200 rounded-[1.5rem]"><p class="font-bold text-slate-600 text-sm">ไม่พบคอร์สที่ค้นหา</p><p class="text-xs text-slate-400 mt-1">ลองเปลี่ยนคำค้นหาหรือตัวกรองดูนะครับ</p></div>';
        return;
      }

      const safeTutor = String(tutor || '').replace(/'/g, "\\'");
      container.innerHTML = filtered
        .map((c) => {
          const index = allCourses.indexOf(c);
          const inCart = cart.some((x) => x.course === c.name && x.tutor === tutor);
          const cardHtml = window.BioCards30?.cover
            ? window.BioCards30.cover(
                {
                  kind: 'live',
                  title: c.name,
                  subject: selCatObj?.name || (c.type === 'exam' ? 'ตะลุยโจทย์' : 'เนื้อหาเข้มข้น'),
                  teacher: prof.name || tutor,
                  teacher_image: prof.img || '',
                  tutor_id: c.tutorId || prof.id || '',
                  cover: c.img || '',
                  target: c.target || '',
                  about: c.detail || '',
                  study_format: S.selectedStudyType === 'group' ? 'group' : 'individual'
                },
                '../'
              )
            : '';

          return `
            <article class="en30-course-tile ${inCart ? 'is-picked' : ''}">
              ${cardHtml}
              <div class="tilefoot30">
                <button type="button" class="detailBtn30" onclick="showCourseDetails('${safeTutor}', ${index})">รายละเอียด</button>
                <button type="button" class="en30-pick-btn ${inCart ? 'is-picked' : ''}" data-en30-pick="${index}">
                  <i class="fas ${inCart ? 'fa-check' : 'fa-plus'}"></i> ${inCart ? 'เลือกแล้ว' : 'เลือกคอร์ส'}
                </button>
              </div>
            </article>
          `;
        })
        .join('');

      // Prevent clicking tutor link inside enrollment card from navigating away mid-checkout (show profile modal instead!)
      container.querySelectorAll('.tutor30').forEach((a) => {
        a.addEventListener('click', (e) => {
          e.preventDefault();
          window.showTutorProfile?.(tutor);
        });
      });

      container.querySelectorAll('[data-en30-pick]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const c = allCourses[Number(btn.dataset.en30Pick)];
          if (!c) return;
          const curCart = st().courseCart || [];
          const fakeCb = { checked: !curCart.some((x) => x.course === c.name && x.tutor === tutor) };
          window.toggleCourseInCart?.(c.name, !!c.isUni, fakeCb);
          window.renderCourseCartList();
        });
      });
    };

    window.renderCartItems = function () {
      const container = $('cartItemsContainer');
      const count = $('courseCartCount');
      const cart = st().courseCart || [];
      if (count) count.textContent = cart.length;
      if (!container) return;
      if (!cart.length) {
        container.innerHTML =
          '<div class="cv3-empty"><i class="fas fa-basket-shopping block text-lg text-violet-300 mb-1.5"></i>ยังไม่ได้เลือกคอร์ส<br><span class="text-xs">เลือกได้มากกว่า 1 คอร์ส และเพิ่มติวเตอร์ท่านอื่นได้</span></div>';
        return;
      }
      container.innerHTML = cart.map((item, idx) => buildVisualCartCard(item, idx, true)).join('');
    };

    const origOldCourses = window.renderOldSelectedCourses;
    window.renderOldSelectedCourses = function () {
      if (typeof origOldCourses === 'function') origOldCourses();
      const box = $('oldSelectedCourses');
      const cart = st().courseCart || [];
      if (box && cart.length) {
        box.innerHTML = cart.map((item, idx) => buildVisualCartCard(item, idx, false)).join('');
      }
    };

    const origFinalSummary = window.updateFinalCartSummary;
    window.updateFinalCartSummary = function () {
      if (typeof origFinalSummary === 'function') origFinalSummary();
      const list = $('finalCartSummaryList');
      const cart = st().courseCart || [];
      if (list && cart.length) {
        list.innerHTML = cart.map((item, idx) => buildVisualCartCard(item, idx, false)).join('');
      }
    };

    // Upgrade "สรุปวิชาที่เลือก" confirmation popup with Course Cover + Circular Tutor Avatar + Tutor Name
    window.validateStepCourseCart = function () {
      const S = st();
      const cart = S.courseCart || [];
      if (!cart.length) {
        window.Swal?.fire({
          icon: 'warning',
          title: 'ยังไม่ได้เลือกคอร์สเรียน',
          text: 'กรุณาเลือกวิชาที่ต้องการเรียนอย่างน้อย 1 วิชา ก่อนกดไปต่อนะครับ',
          confirmButtonColor: '#6450c8'
        });
        return;
      }

      const itemsHtml = cart
        .map((item, i) => {
          const list = (S.coursesByTutor || {})[item.tutor] || [];
          const course = list.find((c) => c.name === item.course) || {};
          const prof = (S.tutorProfiles || {})[item.tutor] || {};
          const cov = resolveCourseCover(course, item.tutor);
          const av = resolveTutorPhoto(item.tutor, prof.img);
          const fullT = getTutorFullName(item.tutor, prof);
          const targetChip = course.target ? `<span class="en30-swal-tag">${esc(course.target)}</span>` : '';
          return `
            <div class="en30-swal-item">
              <div class="en30-swal-thumb">
                <img class="en30-swal-cover ${cov.isArt ? 'is-art' : ''}" src="${esc(cov.src)}" alt="" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='${esc(cov.fallback)}';this.classList.add('is-art')">
                <span class="en30-swal-av"><img src="${esc(av.src)}" alt="${esc(item.tutor)}" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='${esc(av.fallback)}'"></span>
              </div>
              <div class="en30-swal-copy">
                <strong>${esc(item.course)}</strong>
                <div class="en30-swal-tutor">
                  <b>${esc(item.tutor)}</b>
                  <span>· ${esc(fullT)}</span>
                </div>
                ${targetChip}
              </div>
              <span class="en30-swal-idx">${String(i + 1).padStart(2, '0')}</span>
            </div>
          `;
        })
        .join('');

      window.Swal?.fire({
        html: `
          <div class="en30-swal-head">
            <img src="../website/assets/welcome.webp" alt="น้อง Mito">
            <div>
              <span class="en30-swal-kicker">BIOARE COURSE SUMMARY</span>
              <h3>สรุปวิชาที่เลือก (${cart.length} คอร์ส)</h3>
            </div>
          </div>
          <div class="en30-swal-list">${itemsHtml}</div>
          <div class="en30-swal-note">
            <i class="fas fa-sparkles"></i>
            <span><strong>หมายเหตุ:</strong> ในขั้นตอนถัดไป น้องสามารถเลือกได้ว่าจะ <u>หารชั่วโมงเรียนรวมกัน</u> หรือ <u>แยกซื้อแพ็กเกจเต็มสำหรับแต่ละวิชา</u></span>
          </div>
        `,
        showCancelButton: true,
        confirmButtonText: 'ยืนยันและไปต่อ →',
        cancelButtonText: 'เลือกวิชาเพิ่มอีก',
        confirmButtonColor: '#6450c8',
        cancelButtonColor: '#9088ad',
        customClass: {
          popup: 'en30-swal-cart',
          confirmButton: 'en30-swal-btn-ok',
          cancelButton: 'en30-swal-btn-cancel'
        }
      }).then((result) => {
        if (result.isConfirmed) window.proceedToModeTime?.();
        else if (result.dismiss === window.Swal?.DismissReason?.cancel) window.showStep?.('stepCategory');
      });
    };
  }

  /* ---------------- 4. Conversational Typewriter Wizard for BOTH #step4 & #stepOldInfo ---------------- */
  let wizStage = 0;
  let wizFullFormMode = false;
  let wizTypeTimer = null;
  let wizUseOtherNick = false;
  let wizEditFullName = false;
  let wizShowRefInput = false;
  let wizRefCode = '';
  let wizRefOwner = '';
  let wizRefMsg = '';
  let wizRefErr = false;
  let wizRefClaimed = false;
  let wizMode = 'new'; // 'new' (#step4) | 'old' (#stepOldInfo)

  // Capture ?ref=BA-XXXXXX from URL or localStorage from signup/referral link
  try {
    const qRef = new URLSearchParams(location.search).get('ref');
    if (qRef && /^[A-Za-z0-9_-]{4,24}$/.test(qRef.trim())) {
      localStorage.setItem('bioare_ref_link30', qRef.trim().toUpperCase());
    }
    const savedRef = localStorage.getItem('bioare_ref_link30') || '';
    if (savedRef) {
      wizRefCode = savedRef.trim().toUpperCase();
      wizShowRefInput = true;
    }
  } catch {}

  const PROVINCE_QUICK = ['กรุงเทพมหานคร', 'ขอนแก่น', 'นครราชสีมา', 'อุบลราชธานี', 'เชียงใหม่', 'ชลบุรี'];
  const GRADE_OPTS = ['ม.1', 'ม.2', 'ม.3', 'ม.4', 'ม.5', 'ม.6', 'มหาวิทยาลัย'];
  const DREAM_QUICK = ['คณะแพทยศาสตร์', 'คณะทันตแพทยศาสตร์', 'คณะเภสัชศาสตร์', 'คณะสัตวแพทยศาสตร์', 'คณะวิทยาศาสตร์', 'คณะวิศวกรรมศาสตร์', 'ยังไม่แน่ใจ'];

  function wizIds(mode) {
    if (mode === 'old') {
      return {
        stepId: 'stepOldInfo',
        containerSel: '#stepOldInfo .renew-shell',
        wizElId: 'en30OldInfoWizard',
        backToWizId: 'en30BackToWizOld',
        fullname: 'oldFullname',
        nickname: 'oldNickname',
        phone: 'oldPhone',
        line: 'oldLineId',
        email: 'oldEmail',
        school: 'oldSchool',
        grade: 'oldGrade',
        province: 'oldProvince',
        faculty: 'oldFaculty',
        dream: 'oldDreamFaculty'
      };
    }
    return {
      stepId: 'step4',
      containerSel: '#step4 .piv4-body',
      wizElId: 'en30Step4Wizard',
      backToWizId: 'en30BackToWizNew',
      title: 'studentTitle',
      fullname: 'fullname',
      nickname: 'nickname',
      phone: 'studentPhone',
      line: 'studentLineId',
      email: 'email',
      school: 'school',
      grade: 'gradeLevel',
      province: 'province',
      faculty: 'faculty',
      dream: 'dreamFaculty',
      parentTitle: 'parentTitle',
      parentName: 'parentName',
      parentRel: 'parentRelation',
      parentPhone: 'parentPhone'
    };
  }

  function getKnownNickname(ids) {
    const cur = ($(ids.nickname)?.value || '').trim();
    if (cur) return cur;
    const mc = st().memberCheckout || window.memberCheckout;
    const pre = readSignupPrefill();
    const saved = (mc?.profile?.nickname || mc?.user?.user_metadata?.nickname || pre.nickname || '').trim();
    if (saved) return saved;
    const full = ($(ids.fullname)?.value || mc?.profile?.display_name || mc?.user?.user_metadata?.full_name || pre.full_name || '').trim();
    const firstWord = full.replace(/^(นาย|นางสาว|น\.ส\.|ด\.ช\.|ด\.ญ\.|น้อง)\s*/i, '').split(/\s+/)[0] || '';
    return firstWord;
  }

  function formatNong(nick) {
    const clean = String(nick || '').trim().replace(/^น้อง\s*/, '');
    return clean ? 'น้อง' + clean : 'น้อง';
  }

  function playTypewriter(el, text, onDone) {
    runTypeText(el, text, onDone, 30);
  }

  function mountStep4Wizard(mode = wizMode) {
    wizMode = mode === 'old' ? 'old' : 'new';
    const ids = wizIds(wizMode);
    const stepEl = $(ids.stepId);
    const body = document.querySelector(ids.containerSel);
    if (!stepEl || !body) return;

    let wiz = $(ids.wizElId);
    if (!wiz) {
      wiz = document.createElement('div');
      wiz.id = ids.wizElId;
      wiz.className = 'en30-wiz';
      body.prepend(wiz);
    }

    // Pull student metadata if empty (also check signup prefill cache)
    const mc = st().memberCheckout || window.memberCheckout;
    const prof = mc?.profile || {};
    const meta = mc?.user?.user_metadata || {};
    const pre = readSignupPrefill();
    if ($(ids.fullname) && !$(ids.fullname).value && (meta.card_name || meta.full_name || prof.display_name || pre.full_name)) {
      $(ids.fullname).value = meta.card_name || meta.full_name || prof.display_name || pre.full_name;
    }
    if ($(ids.nickname) && !$(ids.nickname).value && (prof.nickname || meta.nickname || pre.nickname)) {
      $(ids.nickname).value = prof.nickname || meta.nickname || pre.nickname;
    }
    if ($(ids.province) && !$(ids.province).value && (prof.province || meta.province)) {
      $(ids.province).value = prof.province || meta.province;
    }
    if ($(ids.line) && !$(ids.line).value && (prof.line_id || meta.line_id)) {
      $(ids.line).value = prof.line_id || meta.line_id;
    }

    stepEl.classList.toggle('en30-wiz-active', !wizFullFormMode);
    wiz.hidden = wizFullFormMode;
    if (wizFullFormMode) {
      let backBtn = $(ids.backToWizId);
      if (!backBtn) {
        backBtn = document.createElement('button');
        backBtn.id = ids.backToWizId;
        backBtn.type = 'button';
        backBtn.className = 'en30-btn-soft';
        backBtn.style.marginBottom = '14px';
        backBtn.textContent = '✨ กลับไปโหมดกรอกทีละขั้นกับน้อง Mito';
        backBtn.onclick = () => {
          wizFullFormMode = false;
          mountStep4Wizard(wizMode);
        };
        body.prepend(backBtn);
      }
      backBtn.hidden = false;
      return;
    }
    if ($(ids.backToWizId)) $(ids.backToWizId).hidden = true;

    const av = resolveStudentAvatar();
    const knownNick = getKnownNickname(ids);
    const curTitle = ids.title ? $(ids.title)?.value || '' : '';
    const curFull = $(ids.fullname)?.value || '';
    const curNick = ($(ids.nickname)?.value || knownNick || '').replace(/^น้อง\s*/, '');
    const curProv = $(ids.province)?.value || '';
    const curGrade = $(ids.grade)?.value || '';
    const curSchool = $(ids.school)?.value || '';
    const curPhone = $(ids.phone)?.value || '';
    const curEmail = $(ids.email)?.value || '';
    const emailReadOnly = !!$(ids.email)?.readOnly;
    const curLine = $(ids.line)?.value || '';
    const curDream = $(ids.dream)?.value || '';
    const curFac = $(ids.faculty)?.value || '';
    const curPTitle = ids.parentTitle ? $(ids.parentTitle)?.value || '' : '';
    const curPName = ids.parentName ? $(ids.parentName)?.value || '' : '';
    const curPRel = ids.parentRel ? $(ids.parentRel)?.value || '' : '';
    const curPPhone = ids.parentPhone ? $(ids.parentPhone)?.value || '' : '';
    const curOldStudy = document.querySelector('input[name="oldStudyType"]:checked')?.value || 'individual';
    const curOldGroupSz = $('oldGroupSize')?.value || '2';
    const cart = st().courseCart || [];

    const dots = [0, 1, 2, 3, 4, 5, 6, 7]
      .map((i) => `<span class="en30-wiz-dot ${i < wizStage ? 'done' : i === wizStage ? 'active' : ''}"></span>`)
      .join('');

    const knownFull = (curFull || meta.card_name || meta.full_name || prof.display_name || pre.full_name || '').trim();
    const showNameConfirm = Boolean(knownFull) && !wizEditFullName;
    const hideNextOnConfirm =
      (wizStage === 0 && knownNick && !wizUseOtherNick) ||
      (wizStage === 1 && (!wizShowRefInput || wizRefClaimed)) ||
      (wizStage === 2 && showNameConfirm);

    const stagePrompts = [
      knownNick ? `อยากให้พี่เรียกเราว่า “${formatNong(knownNick)}” มั้ยครับ?` : 'อยากให้พี่เรียกเราว่า น้องอะไรดีครับ?',
      `${formatNong(curNick)} มีรหัสเชิญจากเพื่อนมั้ยครับ? 🎁`,
      showNameConfirm
        ? `สวัสดีครับ${formatNong(curNick)} ✨ ชื่อ–นามสกุลนี้ถูกต้องมั้ยครับ?`
        : `สวัสดีครับ${formatNong(curNick)} ยินดีต้อนรับสู่ BioAre นะครับ ✨ ขอทราบชื่อ–นามสกุลจริงหน่อยนะ`,
      `ตอนนี้${formatNong(curNick)}อาศัยอยู่ที่จังหวัดไหนครับ?`,
      `ตอนนี้${formatNong(curNick)}เรียนอยู่ชั้นไหน และโรงเรียนอะไรครับ?`,
      `ขอช่องทางติดต่อของ${formatNong(curNick)} ไว้ส่งลิงก์ห้องเรียนนะครับ`,
      `${formatNong(curNick)}ใฝ่ฝันอยากเข้าคณะไหนครับ? 🎯`,
      wizMode === 'old'
        ? `ขั้นตอนสุดท้ายแล้วครับ เลือกรูปแบบการเรียนและตรวจคอร์สของ${formatNong(curNick)}ได้เลย ✨`
        : `ขั้นตอนสุดท้ายแล้วครับ ขอข้อมูลผู้ปกครองของ${formatNong(curNick)}นะครับ`
    ];

    const stage6Html =
      wizMode === 'old'
        ? `
        <div class="en30-type-box">
          <div class="en30-type-mito"><img src="../website/assets/welcome.webp" alt=""></div>
          <div>
            <h3 class="en30-greet-title" data-wiz-type="7"></h3>
            <p class="en30-wiz-sub">เลือกรูปแบบเรียนเดี่ยวหรือเรียนกลุ่ม แล้วไปเลือกแพ็กเกจกับตารางเวลาได้เลย</p>
          </div>
        </div>
        <div class="en30-wiz-card is-waiting" data-wiz-card="7">
          <div class="en30-wiz-field">
            <label>รูปแบบการเรียน</label>
            <div class="en30-choice-row">
              <button type="button" class="en30-pill-choice ${curOldStudy === 'individual' ? 'active' : ''}" data-w-oldstudy="individual"><i class="fas fa-user mr-1"></i> เรียนเดี่ยว (1 คน)</button>
              <button type="button" class="en30-pill-choice ${curOldStudy === 'group' ? 'active' : ''}" data-w-oldstudy="group"><i class="fas fa-users mr-1"></i> เรียนกลุ่ม (2 คนขึ้นไป)</button>
            </div>
          </div>
          <div id="en30OldGrpWrap" ${curOldStudy === 'group' ? '' : 'hidden'}>
            <div class="en30-wiz-field">
              <label>จำนวนผู้เรียนในกลุ่ม</label>
              <input id="wOldGroupSize" type="number" min="2" max="20" value="${esc(curOldGroupSz)}">
            </div>
          </div>
          <div class="en30-wiz-field">
            <label>คอร์สที่เลือกในรอบนี้ (${cart.length} คอร์ส)</label>
            <div class="en30-sum-cards">${cart.map((it, idx) => buildVisualCartCard(it, idx, false)).join('')}</div>
          </div>
        </div>
      `
        : `
        <div class="en30-type-box">
          <div class="en30-type-mito"><img src="../website/assets/welcome.webp" alt=""></div>
          <div>
            <h3 class="en30-greet-title" data-wiz-type="7"></h3>
            <p class="en30-wiz-sub">ผู้ติดต่อสำรองสำหรับยืนยันการสมัครและดูแลความปลอดภัยของผู้เรียน</p>
          </div>
        </div>
        <div class="en30-wiz-card is-waiting" data-wiz-card="7">
          <div class="en30-wiz-input-row">
            <div class="en30-wiz-field">
              <label>คำนำหน้าผู้ปกครอง *</label>
              <select id="wParentTitle">
                <option value="">เลือกคำนำหน้า</option>
                ${['นาย', 'นาง', 'น.ส.'].map((v) => `<option value="${v}" ${curPTitle === v ? 'selected' : ''}>${v}</option>`).join('')}
              </select>
            </div>
            <div class="en30-wiz-field">
              <label>ความสัมพันธ์ *</label>
              <select id="wParentRel">
                <option value="">เลือกความสัมพันธ์</option>
                ${['บิดา', 'มารดา', 'ผู้ปกครอง', 'ญาติ', 'อื่นๆ'].map((v) => `<option value="${v}" ${curPRel === v ? 'selected' : ''}>${v}</option>`).join('')}
              </select>
            </div>
            <div class="en30-wiz-field">
              <label>ชื่อ–นามสกุลผู้ปกครอง *</label>
              <input id="wParentName" type="text" value="${esc(curPName)}" placeholder="ชื่อ–นามสกุลผู้ปกครอง">
            </div>
            <div class="en30-wiz-field">
              <label>เบอร์โทรผู้ปกครอง (10 หลัก) *</label>
              <input id="wParentPhone" type="tel" maxlength="12" value="${esc(curPPhone)}" placeholder="08x-xxx-xxxx">
            </div>
          </div>
          <div id="en30GroupFriendsMount"></div>
        </div>
      `;

    wiz.innerHTML = `
      <div class="en30-wiz-top">
        <div class="en30-wiz-who">
          <div class="en30-student-av"><img src="${esc(av.src)}" alt="โปรไฟล์นักเรียน" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='../website/assets/welcome.webp'"></div>
          <div>
            <div style="font-size:11.5px;font-weight:700;color:#6450c8;letter-spacing:.08em;text-transform:uppercase">STEP ${wizStage + 1} / 8 · STUDENT PROFILE</div>
            <div style="font-family:Anuphan,sans-serif;font-size:15.5px;font-weight:700;color:#262041">${curFull ? esc(curFull) : 'ข้อมูลผู้สมัครเรียน'}</div>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
          <div class="en30-wiz-dots" aria-hidden="true">${dots}</div>
          <button type="button" class="en30-wiz-toggle-all" data-wiz-full>ดูฟอร์มทั้งหมด</button>
        </div>
      </div>

      <!-- Stage 0: Nickname ONLY (confirm or choose another) -->
      <div class="en30-wiz-stage ${wizStage === 0 ? 'active' : ''}" data-ws="0">
        <div class="en30-type-box">
          <div class="en30-type-mito"><img src="../website/assets/welcome.webp" alt=""></div>
          <div>
            <h3 class="en30-greet-title" data-wiz-type="0"></h3>
            <p class="en30-wiz-sub">${av.isReal || curFull ? 'ดึงข้อมูลจากบัญชีสมาชิกของคุณมาให้แล้ว เลือกยืนยันหรือพิมพ์ชื่อเล่นใหม่ได้เลย' : 'บอกชื่อเล่นที่อยากให้พี่ๆ ติวเตอร์เรียกกันก่อนเลยครับ'}</p>
          </div>
        </div>
        <div class="en30-wiz-card is-waiting" data-wiz-card="0">
          ${knownNick ? `
            <div class="en30-choice-row">
              <button type="button" class="en30-pill-choice ${!wizUseOtherNick ? 'active' : ''}" data-wiz-keep>ใช่เลย เรียกว่า “${esc(formatNong(knownNick))}” →</button>
              <button type="button" class="en30-pill-choice ${wizUseOtherNick ? 'active' : ''}" data-wiz-other>ขอใช้ชื่ออื่น</button>
            </div>
          ` : ''}
          <div data-wiz-nickwrap ${knownNick && !wizUseOtherNick ? 'hidden' : ''}>
            <div class="en30-wiz-field">
              <label>อยากให้พี่เรียกเราว่า “น้อง…”</label>
              <input data-wf="nick" type="text" value="${esc(curNick)}" placeholder="กรอกชื่อเล่น เช่น อาร์, พาย, บีม">
            </div>
          </div>
        </div>
      </div>

      <!-- Stage 1: Friend Referral Code (ชวนเพื่อนครบ 5 คน รับส่วนลด 40% คอร์สถัดไป) -->
      <div class="en30-wiz-stage ${wizStage === 1 ? 'active' : ''}" data-ws="1">
        <div class="en30-type-box">
          <div class="en30-type-mito"><img src="../website/assets/welcome.webp" alt=""></div>
          <div>
            <h3 class="en30-greet-title" data-wiz-type="1"></h3>
            <p class="en30-wiz-sub">เพื่อนที่ชวนครบ 5 คน จะได้รับส่วนลด 40% สำหรับลงคอร์สถัดไปของนักเรียนเก่าทันทีครับ</p>
          </div>
        </div>
        <div class="en30-wiz-card is-waiting" data-wiz-card="1">
          ${wizRefClaimed ? `
            <div class="en30-ref-claimed">
              <i class="fas fa-circle-check"></i>
              <div>
                <strong>บันทึกรหัสเชิญ ${esc(wizRefCode)} เรียบร้อยแล้ว!</strong>
                <span>${wizRefOwner ? `ขอบคุณแทน ${esc(wizRefOwner)} ด้วยนะครับ 🎉` : 'นับสิทธิ์ชวนเพื่อนให้เรียบร้อยแล้ว 🎉'}</span>
              </div>
            </div>
            <div class="en30-choice-row" style="margin-top:12px">
              <button type="button" class="en30-pill-choice active" data-wiz-ref-skip>ไปต่อเลย →</button>
            </div>
          ` : !wizShowRefInput ? `
            <div class="en30-choice-row">
              <button type="button" class="en30-pill-choice active" data-wiz-ref-skip>ไม่มีรหัสเชิญ · ข้ามขั้นนี้ →</button>
              <button type="button" class="en30-pill-choice" data-wiz-ref-have><i class="fas fa-gift mr-1"></i> มีรหัสเชิญจากเพื่อน</button>
            </div>
          ` : `
            <div class="en30-wiz-field">
              <label>กรอกรหัสเชิญจากเพื่อน (เช่น BA-XXXXXX)</label>
              <div class="en30-ref-input-row">
                <input data-wf="refcode" type="text" maxlength="24" value="${esc(wizRefCode)}" placeholder="เช่น BA-7K9M2P" style="text-transform:uppercase;font-family:monospace;font-weight:700;letter-spacing:.06em">
                <button type="button" class="en30-btn-soft" data-wiz-ref-check>ตรวจสอบรหัส</button>
              </div>
              <div class="en30-ref-status ${wizRefErr ? 'is-err' : wizRefOwner ? 'is-ok' : ''}" id="en30RefStatus">${esc(wizRefMsg)}</div>
            </div>
            <div style="margin-top:8px">
              <button type="button" class="en30-wiz-toggle-all" data-wiz-ref-skip>ไม่มีรหัสเชิญ · ข้ามขั้นนี้ไปก่อน</button>
            </div>
          `}
        </div>
      </div>

      <!-- Stage 2: Welcome Greeting + Confirm/Edit Full Name (Synced with BioAre Member System) -->
      <div class="en30-wiz-stage ${wizStage === 2 ? 'active' : ''}" data-ws="2">
        <div class="en30-type-box">
          <div class="en30-type-mito"><img src="../website/assets/welcome.webp" alt=""></div>
          <div>
            <h3 class="en30-greet-title" data-wiz-type="2"></h3>
            <p class="en30-wiz-sub">${showNameConfirm ? 'ดึงมาจากบัญชีสมาชิก BioAre แล้ว หากแก้ไข ระบบจะอัปเดตเชื่อมกับบัญชีให้ทันทีครับ' : 'ใช้ชื่อ–นามสกุลนี้ในทะเบียนเรียน บัตรนักเรียน และใบเสร็จรับเงินของ BioAre'}</p>
          </div>
        </div>
        <div class="en30-wiz-card is-waiting" data-wiz-card="2">
          ${showNameConfirm ? `
            <div class="en30-name-confirm-card">
              <div class="en30-name-confirm-label">ชื่อ–นามสกุลในระบบสมาชิก</div>
              <div class="en30-name-confirm-val">${curTitle ? esc(curTitle) + ' ' : ''}${esc(knownFull)}</div>
            </div>
            ${ids.title && !curTitle ? `
              <div class="en30-wiz-field" style="margin-top:12px">
                <label>เลือกคำนำหน้าชื่อนักเรียน *</label>
                <div class="en30-choice-row">
                  ${['ด.ช.', 'ด.ญ.', 'นาย', 'น.ส.'].map((v) => `<button type="button" class="en30-pill-choice ${curTitle === v ? 'active' : ''}" data-w-title="${v}">${v}</button>`).join('')}
                </div>
              </div>
            ` : ''}
            <div class="en30-choice-row" style="margin-top:12px">
              <button type="button" class="en30-pill-choice active" data-wiz-confirm-full><i class="fas fa-check mr-1"></i> ชื่อ–นามสกุลนี้ถูกต้อง →</button>
              <button type="button" class="en30-pill-choice" data-wiz-edit-full><i class="fas fa-pen mr-1"></i> แก้ไขชื่อ–นามสกุล</button>
            </div>
          ` : `
            <div class="en30-wiz-input-row">
              ${ids.title ? `
                <div class="en30-wiz-field">
                  <label>คำนำหน้า *</label>
                  <select data-wf="title">
                    <option value="">เลือกคำนำหน้า</option>
                    ${['ด.ช.', 'ด.ญ.', 'นาย', 'น.ส.'].map((v) => `<option value="${v}" ${curTitle === v ? 'selected' : ''}>${v}</option>`).join('')}
                  </select>
                </div>
              ` : ''}
              <div class="en30-wiz-field ${ids.title ? '' : 'full'}">
                <label>ชื่อ–นามสกุลจริง * <span style="font-weight:500;color:#837ba3">(ลิงก์อัปเดตกับระบบสมาชิกทันที)</span></label>
                <input data-wf="full" type="text" value="${esc(curFull || knownFull)}" placeholder="ชื่อ–นามสกุล (ภาษาไทย)">
              </div>
            </div>
          `}
        </div>
      </div>

      <!-- Stage 3: Province -->
      <div class="en30-wiz-stage ${wizStage === 3 ? 'active' : ''}" data-ws="3">
        <div class="en30-type-box">
          <div class="en30-type-mito"><img src="../website/assets/welcome.webp" alt=""></div>
          <div>
            <h3 class="en30-greet-title" data-wiz-type="3"></h3>
            <p class="en30-wiz-sub">แตะเลือกจังหวัดด้านล่างหรือพิมพ์ชื่อจังหวัดได้เลย</p>
          </div>
        </div>
        <div class="en30-wiz-card is-waiting" data-wiz-card="3">
          <div class="en30-wiz-field">
            <label>จังหวัดที่อาศัย ${wizMode === 'new' ? '*' : ''}</label>
            <input data-wf="prov" list="provinces" value="${esc(curProv)}" placeholder="พิมพ์หรือเลือกจังหวัด">
          </div>
          <div class="en30-quick-chips">
            ${PROVINCE_QUICK.map((p) => `<button type="button" class="en30-quick-chip ${curProv === p ? 'active' : ''}" data-w-prov="${esc(p)}">${esc(p)}</button>`).join('')}
          </div>
        </div>
      </div>

      <!-- Stage 4: Grade Level & School -->
      <div class="en30-wiz-stage ${wizStage === 4 ? 'active' : ''}" data-ws="4">
        <div class="en30-type-box">
          <div class="en30-type-mito"><img src="../website/assets/welcome.webp" alt=""></div>
          <div>
            <h3 class="en30-greet-title" data-wiz-type="4"></h3>
            <p class="en30-wiz-sub">ช่วยให้ติวเตอร์เตรียมเนื้อหาและระดับโจทย์ให้พอดีกับน้องที่สุด</p>
          </div>
        </div>
        <div class="en30-wiz-card is-waiting" data-wiz-card="4">
          <div class="en30-wiz-field">
            <label>ระดับชั้น</label>
            <div class="en30-choice-row">
              ${GRADE_OPTS.map((g) => `<button type="button" class="en30-pill-choice ${curGrade === g ? 'active' : ''}" data-w-grade="${esc(g)}">${esc(g)}</button>`).join('')}
            </div>
          </div>
          <div class="en30-wiz-field">
            <label>โรงเรียน / มหาวิทยาลัย ${wizMode === 'new' ? '*' : ''}</label>
            <input data-wf="school" type="text" value="${esc(curSchool)}" placeholder="ชื่อโรงเรียนหรือสถาบันการศึกษา">
          </div>
        </div>
      </div>

      <!-- Stage 5: Phone, Email, LINE ID -->
      <div class="en30-wiz-stage ${wizStage === 5 ? 'active' : ''}" data-ws="5">
        <div class="en30-type-box">
          <div class="en30-type-mito"><img src="../website/assets/welcome.webp" alt=""></div>
          <div>
            <h3 class="en30-greet-title" data-wiz-type="5"></h3>
            <p class="en30-wiz-sub">ใช้ส่งลิงก์ห้องเรียน ชีทประกอบการเรียน และแจ้งเตือนเวลาเรียน</p>
          </div>
        </div>
        <div class="en30-wiz-card is-waiting" data-wiz-card="5">
          <div class="en30-wiz-input-row">
            <div class="en30-wiz-field">
              <label>เบอร์โทรนักเรียน (10 หลัก) *</label>
              <input data-wf="phone" type="tel" maxlength="12" value="${esc(curPhone)}" placeholder="08x-xxx-xxxx">
            </div>
            <div class="en30-wiz-field">
              <label>LINE ID <span style="font-weight:500;color:#837ba3">(ไม่บังคับ · เชื่อม LINE อยู่แล้ว)</span></label>
              <input data-wf="line" type="text" value="${esc(curLine)}" placeholder="เว้นว่างได้หากล็อกอินด้วย LINE แล้ว">
            </div>
            <div class="en30-wiz-field full">
              <label>อีเมล ${wizMode === 'new' ? '*' : ''}</label>
              <input data-wf="email" type="email" value="${esc(curEmail)}" ${emailReadOnly ? 'readonly style="opacity:.78"' : ''} placeholder="name@example.com">
            </div>
          </div>
        </div>
      </div>

      <!-- Stage 6: Dream Faculty (Linked to Member System) -->
      <div class="en30-wiz-stage ${wizStage === 6 ? 'active' : ''}" data-ws="6">
        <div class="en30-type-box">
          <div class="en30-type-mito"><img src="../website/assets/welcome.webp" alt=""></div>
          <div>
            <h3 class="en30-greet-title" data-wiz-type="6"></h3>
            <p class="en30-wiz-sub">เป้าหมายนี้จะเชื่อมกับหน้าสมาชิก BioAre ให้อัตโนมัติ เพื่อให้พี่ๆ และน้อง Mito ช่วยวางแผนให้ตรงเป้า</p>
          </div>
        </div>
        <div class="en30-wiz-card is-waiting" data-wiz-card="6">
          <div class="en30-quick-chips">
            ${DREAM_QUICK.map((d) => `<button type="button" class="en30-quick-chip ${curDream === d ? 'active' : ''}" data-w-dream="${esc(d)}">${esc(d)}</button>`).join('')}
          </div>
          <div class="en30-wiz-input-row">
            <div class="en30-wiz-field">
              <label>คณะที่ใฝ่ฝัน (ไม่บังคับ)</label>
              <input data-wf="dream" type="text" maxlength="100" value="${esc(curDream)}" placeholder="เช่น คณะแพทยศาสตร์ มข.">
            </div>
            <div class="en30-wiz-field">
              <label>คณะ / สาขาที่เรียนอยู่ (ถ้าอยู่มหาวิทยาลัย)</label>
              <input data-wf="fac" type="text" value="${esc(curFac)}" placeholder="เว้นว่างได้ถ้าอยู่ระดับมัธยม">
            </div>
          </div>
        </div>
      </div>

      <!-- Stage 7: Parent Info (New) OR Study Type & Course Review (Member) -->
      <div class="en30-wiz-stage ${wizStage === 7 ? 'active' : ''}" data-ws="7">
        ${stage6Html}
      </div>

      <div class="en30-wiz-nav">
        <button type="button" class="en30-btn-soft" data-wiz-back><i class="fas fa-arrow-left mr-1"></i> ${wizStage === 0 ? 'กลับไปแก้คอร์ส' : 'ย้อนกลับ'}</button>
        <button type="button" class="en30-btn-primary" data-wiz-next ${hideNextOnConfirm ? 'hidden' : ''}>${wizStage === 7 ? 'เลือกแพ็กเกจและเวลาเรียน' : 'ถัดไป'} <i class="fas fa-arrow-right"></i></button>
      </div>
    `;

    const q = (sel) => wiz.querySelector(sel);

    function syncWizardToHidden() {
      const setVal = (srcEl, dstId) => {
        if (!dstId) return;
        const d = $(dstId);
        if (srcEl && d) {
          d.value = srcEl.value;
          d.dispatchEvent(new Event('input', { bubbles: true }));
          d.dispatchEvent(new Event('change', { bubbles: true }));
        }
      };
      const nickInput = q('[data-wf="nick"]');
      if (nickInput && (!q('[data-wiz-nickwrap]')?.hidden || !$(ids.nickname)?.value)) {
        setVal(nickInput, ids.nickname);
      } else if (knownNick && !wizUseOtherNick && $(ids.nickname)) {
        $(ids.nickname).value = knownNick.replace(/^น้อง\s*/, '');
      }
      if (ids.title) setVal(q('[data-wf="title"]'), ids.title);
      setVal(q('[data-wf="full"]'), ids.fullname);
      setVal(q('[data-wf="prov"]'), ids.province);
      setVal(q('[data-wf="school"]'), ids.school);
      setVal(q('[data-wf="phone"]'), ids.phone);
      setVal(q('[data-wf="line"]'), ids.line);
      if (!emailReadOnly) setVal(q('[data-wf="email"]'), ids.email);
      setVal(q('[data-wf="dream"]'), ids.dream);
      setVal(q('[data-wf="fac"]'), ids.faculty);
      if (wizMode === 'new') {
        setVal($('wParentTitle'), ids.parentTitle);
        setVal($('wParentRel'), ids.parentRel);
        setVal($('wParentName'), ids.parentName);
        setVal($('wParentPhone'), ids.parentPhone);
      } else {
        const gs = $('wOldGroupSize');
        if (gs && $('oldGroupSize')) {
          $('oldGroupSize').value = gs.value;
          window.syncOldStudyType?.();
        }
      }
    }

    q('[data-wiz-full]')?.addEventListener('click', () => {
      syncWizardToHidden();
      wizFullFormMode = true;
      mountStep4Wizard(wizMode);
    });

    q('[data-wiz-keep]')?.addEventListener('click', () => {
      wizUseOtherNick = false;
      const clean = knownNick.replace(/^น้อง\s*/, '');
      if ($(ids.nickname)) $(ids.nickname).value = clean;
      if (q('[data-wf="nick"]')) q('[data-wf="nick"]').value = clean;
      syncNameToMemberSystem($(ids.fullname)?.value || knownFull, clean);
      wizStage = 1;
      mountStep4Wizard(wizMode);
    });

    q('[data-wiz-other]')?.addEventListener('click', () => {
      wizUseOtherNick = true;
      q('[data-wiz-other]')?.classList.add('active');
      q('[data-wiz-keep]')?.classList.remove('active');
      const nextBtn = q('[data-wiz-next]');
      if (nextBtn) nextBtn.hidden = false;
      const wrap = q('[data-wiz-nickwrap]');
      if (wrap) {
        wrap.hidden = false;
        q('[data-wf="nick"]')?.focus();
      }
    });

    wiz.querySelectorAll('[data-w-title]').forEach((b) => {
      b.addEventListener('click', () => {
        if (ids.title && $(ids.title)) $(ids.title).value = b.dataset.wTitle;
        wiz.querySelectorAll('[data-w-title]').forEach((x) => x.classList.toggle('active', x === b));
      });
    });

    q('[data-wiz-ref-have]')?.addEventListener('click', () => {
      wizShowRefInput = true;
      mountStep4Wizard(wizMode);
      setTimeout(() => wiz.querySelector('[data-wf="refcode"]')?.focus(), 80);
    });

    q('[data-wiz-ref-skip]')?.addEventListener('click', () => {
      wizStage = 2;
      mountStep4Wizard(wizMode);
    });

    const validateRefCodeNow = async () => {
      const inp = q('[data-wf="refcode"]');
      const code = String(inp?.value || '').trim().toUpperCase();
      wizRefCode = code;
      const stEl = $('en30RefStatus');
      if (!code) {
        wizRefErr = true;
        wizRefOwner = '';
        wizRefMsg = 'กรุณากรอกรหัสเชิญจากเพื่อนก่อนกดตรวจสอบครับ';
        if (stEl) { stEl.className = 'en30-ref-status is-err'; stEl.textContent = wizRefMsg; }
        return null;
      }
      const sb = window.AreWarinAPI?.sb;
      if (!sb) return null;
      if (stEl) { stEl.className = 'en30-ref-status'; stEl.textContent = 'กำลังตรวจสอบรหัสเชิญ…'; }
      try {
        const { data, error } = await sb.rpc('bioare_validate_referral30', { p_code: code });
        if (error || !data?.valid) {
          wizRefErr = true;
          wizRefOwner = '';
          wizRefMsg = data?.message || 'ไม่พบรหัสเชิญนี้ในระบบ กรุณาตรวจสอบอีกครั้ง';
          if (stEl) { stEl.className = 'en30-ref-status is-err'; stEl.textContent = wizRefMsg; }
          return null;
        }
        wizRefErr = false;
        wizRefOwner = data.owner_name || 'เพื่อน BioAre';
        wizRefCode = data.code || code;
        wizRefMsg = `✓ พบรหัสเชิญของ ${wizRefOwner} แล้ว! กด “ถัดไป” เพื่อยืนยันสิทธิ์ให้เพื่อนเลยครับ`;
        if (inp) inp.value = wizRefCode;
        if (stEl) { stEl.className = 'en30-ref-status is-ok'; stEl.textContent = wizRefMsg; }
        return data;
      } catch {
        wizRefErr = true;
        wizRefMsg = 'ตรวจสอบรหัสไม่สำเร็จ ลองอีกครั้งหรือกดข้ามก่อนได้ครับ';
        if (stEl) { stEl.className = 'en30-ref-status is-err'; stEl.textContent = wizRefMsg; }
        return null;
      }
    };

    q('[data-wiz-ref-check]')?.addEventListener('click', validateRefCodeNow);

    q('[data-wiz-confirm-full]')?.addEventListener('click', () => {
      if (ids.title && !$(ids.title)?.value) {
        return window.Swal?.fire({ icon: 'info', title: 'เลือกคำนำหน้าอีกนิดนะครับ', text: 'กรุณาแตะเลือกคำนำหน้าชื่อนักเรียนก่อนกดไปต่อครับ', confirmButtonColor: '#6450c8' });
      }
      if ($(ids.fullname) && !$(ids.fullname).value.trim()) $(ids.fullname).value = knownFull;
      syncNameToMemberSystem($(ids.fullname)?.value || knownFull, $(ids.nickname)?.value || curNick);
      wizStage = 3;
      mountStep4Wizard(wizMode);
    });

    q('[data-wiz-edit-full]')?.addEventListener('click', () => {
      wizEditFullName = true;
      mountStep4Wizard(wizMode);
      setTimeout(() => wiz.querySelector('[data-wf="full"]')?.focus(), 80);
    });

    wiz.querySelectorAll('[data-w-prov]').forEach((b) => {
      b.addEventListener('click', () => {
        if (q('[data-wf="prov"]')) q('[data-wf="prov"]').value = b.dataset.wProv;
        if ($(ids.province)) $(ids.province).value = b.dataset.wProv;
        wiz.querySelectorAll('[data-w-prov]').forEach((x) => x.classList.toggle('active', x === b));
      });
    });

    wiz.querySelectorAll('[data-w-grade]').forEach((b) => {
      b.addEventListener('click', () => {
        const gEl = $(ids.grade);
        if (gEl) {
          if (gEl.tagName === 'SELECT' && ![...gEl.options].some((o) => o.value === b.dataset.wGrade)) {
            const o = document.createElement('option');
            o.value = b.dataset.wGrade;
            o.textContent = b.dataset.wGrade;
            gEl.append(o);
          }
          gEl.value = b.dataset.wGrade;
        }
        wiz.querySelectorAll('[data-w-grade]').forEach((x) => x.classList.toggle('active', x === b));
      });
    });

    wiz.querySelectorAll('[data-w-dream]').forEach((b) => {
      b.addEventListener('click', () => {
        if (q('[data-wf="dream"]')) q('[data-wf="dream"]').value = b.dataset.wDream;
        if ($(ids.dream)) $(ids.dream).value = b.dataset.wDream;
        wiz.querySelectorAll('[data-w-dream]').forEach((x) => x.classList.toggle('active', x === b));
      });
    });

    wiz.querySelectorAll('[data-w-oldstudy]').forEach((b) => {
      b.addEventListener('click', () => {
        const v = b.dataset.wOldstudy;
        const radio = document.querySelector(`input[name="oldStudyType"][value="${v}"]`);
        if (radio) {
          radio.checked = true;
          window.syncOldStudyType?.();
        }
        wiz.querySelectorAll('[data-w-oldstudy]').forEach((x) => x.classList.toggle('active', x === b));
        if ($('en30OldGrpWrap')) $('en30OldGrpWrap').hidden = v !== 'group';
      });
    });

    [q('[data-wf="phone"]'), $('wParentPhone')].forEach((el) => {
      el?.addEventListener('input', (e) => {
        if (typeof window.formatPhone === 'function') window.formatPhone(e.target);
      });
    });

    q('[data-wiz-back]')?.addEventListener('click', () => {
      syncWizardToHidden();
      if (wizStage === 0) {
        if (wizMode === 'old' && typeof window.editOldCourses === 'function') window.editOldCourses();
        else window.showStep?.('stepCourseCart');
      } else {
        wizStage--;
        mountStep4Wizard(wizMode);
      }
    });

    q('[data-wiz-next]')?.addEventListener('click', async () => {
      syncWizardToHidden();
      const warn = (msg) => window.Swal?.fire({ icon: 'info', title: 'กรอกอีกนิดนะครับ', text: msg, confirmButtonColor: '#6450c8' });
      if (wizStage === 0) {
        if (!$(ids.nickname)?.value.trim()) return warn('กรุณาระบุชื่อเล่นที่อยากให้พี่เรียกครับ');
        syncNameToMemberSystem($(ids.fullname)?.value || knownFull, $(ids.nickname)?.value);
        wizStage = 1;
        return mountStep4Wizard(wizMode);
      }
      if (wizStage === 1) {
        const inp = q('[data-wf="refcode"]');
        const rawCode = String(inp?.value || wizRefCode || '').trim().toUpperCase();
        if (!rawCode) {
          wizStage = 2;
          return mountStep4Wizard(wizMode);
        }
        const ok = await validateRefCodeNow();
        if (!ok) return;
        try {
          const sb = window.AreWarinAPI?.sb;
          const refName = ($(ids.fullname)?.value || knownFull || $(ids.nickname)?.value || '').trim();
          const { data: cl } = await sb.rpc('bioare_claim_referral30', { p_code: ok.code || rawCode, p_referee_name: refName || null });
          if (cl?.ok) {
            wizRefClaimed = true;
            wizRefCode = cl.code || ok.code || rawCode;
            wizRefOwner = cl.owner_name || ok.owner_name || wizRefOwner;
            try { localStorage.removeItem('bioare_ref_link30'); } catch {}
          }
        } catch {}
        wizStage = 2;
        return mountStep4Wizard(wizMode);
      }
      if (wizStage === 2) {
        if (ids.title && !$(ids.title)?.value) return warn('กรุณาเลือกคำนำหน้าชื่อนักเรียนครับ');
        if (!$(ids.fullname)?.value.trim()) return warn('กรุณากรอกชื่อ–นามสกุลจริงครับ');
        syncNameToMemberSystem($(ids.fullname)?.value, $(ids.nickname)?.value);
        wizStage = 3;
        return mountStep4Wizard(wizMode);
      }
      if (wizStage === 3) {
        if (wizMode === 'new' && !$(ids.province)?.value.trim()) return warn('กรุณาเลือกหรือพิมพ์จังหวัดที่อาศัยครับ');
        wizStage = 4;
        return mountStep4Wizard(wizMode);
      }
      if (wizStage === 4) {
        if (wizMode === 'new' && !$(ids.school)?.value.trim()) return warn('กรุณากรอกชื่อโรงเรียนหรือสถาบันการศึกษาครับ');
        wizStage = 5;
        return mountStep4Wizard(wizMode);
      }
      if (wizStage === 5) {
        const phDigits = String($(ids.phone)?.value || '').replace(/\D/g, '');
        if (phDigits.length !== 10) return warn('กรุณากรอกเบอร์โทรนักเรียนให้ครบ 10 หลักครับ');
        if (wizMode === 'new' && (!$(ids.email)?.value.trim() || !$(ids.email)?.checkValidity())) return warn('กรุณาตรวจสอบรูปแบบอีเมลให้ถูกต้องครับ');
        wizStage = 6;
        return mountStep4Wizard(wizMode);
      }
      if (wizStage === 6) {
        wizStage = 7;
        return mountStep4Wizard(wizMode);
      }
      if (wizStage === 7) {
        if (wizMode === 'new') {
          if (!$(ids.parentTitle)?.value) return warn('กรุณาเลือกคำนำหน้าผู้ปกครองครับ');
          if (!$(ids.parentRel)?.value) return warn('กรุณาเลือกความสัมพันธ์ของผู้ปกครองครับ');
          if (!$(ids.parentName)?.value.trim()) return warn('กรุณากรอกชื่อ–นามสกุลผู้ปกครองครับ');
          const pDigits = String($(ids.parentPhone)?.value || '').replace(/\D/g, '');
          if (pDigits.length !== 10) return warn('กรุณากรอกเบอร์โทรผู้ปกครองให้ครบ 10 หลักครับ');
          window.validateStep4?.();
        } else {
          window.validateOldInfo?.();
        }
      }
    });

    if (wizMode === 'new' && wizStage === 7) {
      const addWrap = $('additionalStudentsContainer');
      const mount = $('en30GroupFriendsMount');
      if (addWrap && mount && addWrap.children.length > 0) {
        mount.appendChild(addWrap);
      }
    }

    // Play Typewriter Effect on EVERY SINGLE STAGE (0..6), then smoothly reveal that stage's card!
    const typeEl = q(`[data-wiz-type="${wizStage}"]`);
    const cardEl = q(`[data-wiz-card="${wizStage}"]`);
    if (typeEl) {
      playTypewriter(typeEl, stagePrompts[wizStage] || '', () => {
        cardEl?.classList.remove('is-waiting');
      });
    } else {
      cardEl?.classList.remove('is-waiting');
    }
  }

  /* ---------------- 4.5 Guided Progressive #step5 (Package Diff -> Auto-scroll Online/Onsite -> Auto-scroll Schedule) ---------------- */
  let step5PkgPicked = false;
  let step5FormatPicked = ''; // '' | 'online' | 'onsite'

  const PKG_DIFF_POINTS = {
    modeOption_yearly: {
      tag: 'คุ้มที่สุด · เฉลี่ย/ชม. ถูกสุด',
      bullets: ['เรียนยาวต่อเนื่อง 1 ปีเต็ม วางแผนครบทุกบท + ตะลุยโจทย์', 'เลื่อนรอบเรียนยืดหยุ่นได้ เหมาะกับน้องเตรียมสอบระยะยาว']
    },
    modeOption_monthly: {
      tag: 'ยอดนิยม · ครอบคลุม 1 เทอม',
      bullets: ['ปูพื้นฐานแน่น + ฝึกทำข้อสอบจริงจบครบในแพ็กเดียว', 'คุ้มค่ากว่าซื้อแยกชั่วโมง เหมาะเตรียมสอบกลางภาค–ปลายภาค']
    },
    modeOption_20: {
      tag: 'สมดุล · กระชับตรงประเด็น',
      bullets: ['เน้นเนื้อหาหลักและจุดออกสอบสำคัญ ไม่ยืดเยื้อ', 'เหมาะสำหรับเก็บคะแนนรายเทอมหรือปรับพื้นฐานกลางเทอม']
    },
    modeOption_10: {
      tag: 'เร่งด่วน · เก็บจุดอ่อนไว',
      bullets: ['โฟกัสเฉพาะบทที่ไม่ถนัด หรือโค้งสุดท้ายก่อนสอบ', 'จัดตารางเรียนจบไว ปรับหัวข้อตามที่น้องต้องการได้']
    },
    modeOption_hourly: {
      tag: 'ยืดหยุ่น · กำหนด ชม. เองได้',
      bullets: ['เลือกจำนวนชั่วโมงได้อิสระ ตั้งแต่ 1 ชั่วโมงขึ้นไป', 'เหมาะสำหรับทดลองเรียน ติวการบ้าน หรือถามเฉพาะหัวข้อ']
    }
  };

  function getActiveStudentNick() {
    const mc = st().memberCheckout || window.memberCheckout;
    const raw =
      $('nickname')?.value ||
      $('oldNickname')?.value ||
      mc?.profile?.nickname ||
      mc?.user?.user_metadata?.nickname ||
      readSignupPrefill().nickname ||
      '';
    return String(raw).trim().replace(/^น้อง\s*/, '');
  }

  function enrichPackageCardsDiff() {
    Object.entries(PKG_DIFF_POINTS).forEach(([id, info]) => {
      const label = $(id);
      const card = label?.querySelector('.pkgv6-card');
      if (!card || card.dataset.en30DiffReady) return;
      card.dataset.en30DiffReady = '1';
      const diffEl = document.createElement('div');
      diffEl.className = 'en30-pkg-diff';
      diffEl.innerHTML = `
        <span class="en30-pkg-diff-tag">${esc(info.tag)}</span>
        <ul>${info.bullets.map((b) => `<li><i class="fas fa-check"></i><span>${esc(b)}</span></li>`).join('')}</ul>
      `;
      const unit = card.querySelector('.pkgv6-unit');
      if (unit) unit.after(diffEl);
      else card.appendChild(diffEl);
    });
  }

  function mountStep5GuidedFlow() {
    const step5 = $('step5');
    const pkgGrid = $('standardPackageGrid');
    const schedPanel = $('standardSchedulePanel');
    if (!step5 || !pkgGrid || !schedPanel) return;

    // Group class mode skips standard package/schedule flow
    const isGroupClass = pkgGrid.classList.contains('hidden');
    if (isGroupClass) return;

    step5.classList.add('en30-step5-upgraded');
    enrichPackageCardsDiff();

    const nick = getActiveStudentNick();
    const nong = nick ? formatNong(nick) : 'น้อง';

    // 1. Top Mito Typewriter Banner for #step5
    let hero = $('en30Step5Hero');
    if (!hero) {
      hero = document.createElement('div');
      hero.id = 'en30Step5Hero';
      hero.className = 'en30-s5-hero';
      pkgGrid.before(hero);
    }
    hero.innerHTML = `
      <div class="en30-type-mito"><img src="../website/assets/welcome.webp" alt="น้อง Mito"></div>
      <div style="min-width:0;flex:1">
        <div class="en30-mito-brand"><img src="../website/assets/mito.svg" alt=""> ขั้นตอนที่ 4 · แพ็กเกจและตารางเรียน</div>
        <h2 class="en30-greet-title" id="en30S5TypeHead"></h2>
        <p class="en30-wiz-sub">เลือกแพ็กเกจที่ใช่ด้านล่างก่อน แล้วระบบจะเลื่อนไปเลือกออนไลน์/ออนไซต์ และตารางเวลาให้อัตโนมัติครับ</p>
      </div>
    `;

    // 2. Online vs Onsite Progressive Card (#en30Step5FormatBox) placed right between Package Picker and Schedule
    let fmtBox = $('en30Step5FormatBox');
    if (!fmtBox) {
      fmtBox = document.createElement('section');
      fmtBox.id = 'en30Step5FormatBox';
      fmtBox.className = 'en30-s5-stage en30-fade-box';
      schedPanel.before(fmtBox);
    }

    const onsiteOpt = $('modeOption_onsite');
    const onsiteAvailable = Boolean(onsiteOpt && !onsiteOpt.classList.contains('hidden') && onsiteOpt.style.display !== 'none');

    fmtBox.innerHTML = `
      <div class="en30-s5-stage-head">
        <div class="en30-type-mito sm"><img src="../website/assets/welcome.webp" alt=""></div>
        <div>
          <span class="en30-s5-badge">STEP 2 · รูปแบบการเรียน</span>
          <h3 class="en30-greet-title sm" id="en30S5FmtType"></h3>
        </div>
      </div>
      <div class="en30-s5-format-grid ${onsiteAvailable ? '' : 'is-single'}">
        <button type="button" class="en30-fmt-card ${step5FormatPicked === 'online' ? 'active' : ''}" data-s5-fmt="online">
          <div class="en30-fmt-top">
            <span class="en30-fmt-icon online"><i class="fas fa-laptop"></i></span>
            <span class="en30-fmt-pill mint">ฟรีค่าเดินทาง · ยอดนิยม</span>
          </div>
          <strong>เรียนออนไลน์ (Live Online)</strong>
          <p>เรียนสดผ่าน Google Meet จากที่บ้าน โต้ตอบถาม–ตอบกับติวเตอร์ได้ทันที พร้อมแชร์ชีทและหน้าจอคมชัด</p>
          <span class="en30-fmt-cta">เลือกเรียนออนไลน์และไปเลือกตารางเวลา →</span>
        </button>
        ${onsiteAvailable ? `
        <button type="button" class="en30-fmt-card ${step5FormatPicked === 'onsite' ? 'active' : ''}" data-s5-fmt="onsite">
          <div class="en30-fmt-top">
            <span class="en30-fmt-icon onsite"><i class="fas fa-location-dot"></i></span>
            <span class="en30-fmt-pill warm">+150 บ. เหมาจ่าย</span>
          </div>
          <strong>เรียน Onsite (ขอนแก่น)</strong>
          <p>พบติวเตอร์โดยตรงในเขตขอนแก่น ดูแลการทำโจทย์และอธิบายจุดสำคัญแบบใกล้ชิด</p>
          <span class="en30-fmt-cta">เลือกเรียน Onsite และไปเลือกตารางเวลา →</span>
        </button>
        ` : ''}
      </div>
    `;

    // 3. Upgrade Schedule Panel Header with Mito Typewriter Prompt
    let schedIntro = $('en30S5SchedHead');
    if (!schedIntro) {
      schedIntro = document.createElement('div');
      schedIntro.id = 'en30S5SchedHead';
      schedIntro.className = 'en30-s5-stage-head';
      schedIntro.style.marginBottom = '14px';
      schedPanel.prepend(schedIntro);
    }
    schedIntro.innerHTML = `
      <div class="en30-type-mito sm"><img src="../website/assets/welcome.webp" alt=""></div>
      <div>
        <span class="en30-s5-badge">STEP 3 · เลือกวันและเวลาเรียน</span>
        <h3 class="en30-greet-title sm" id="en30S5SchedType"></h3>
      </div>
    `;

    // Progressive visibility reset when entering #step5 — NOTHING pre-selected by default so kids tap cleanly!
    step5PkgPicked = false;
    step5FormatPicked = '';
    step5.querySelectorAll('input[name="studyMode"]').forEach((r) => {
      r.checked = false;
    });
    const hourlySec = $('hourlyInputSection');
    if (hourlySec) hourlySec.classList.add('hidden');
    const pkgSection = pkgGrid.querySelector('.package-picker-v6');
    pkgSection?.classList.add('en30-fade-box', 'is-waiting');
    fmtBox.classList.add('en30-s5-collapsed');
    schedPanel.classList.add('en30-s5-collapsed');

    // Reset visual active check on package cards until tapped OR keep current synced
    const revealFormatStage = () => {
      step5PkgPicked = true;
      fmtBox.classList.remove('en30-s5-collapsed', 'is-waiting');
      setTimeout(() => {
        try {
          fmtBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } catch {}
        runTypeText($('en30S5FmtType'), `${nong}สะดวกเรียนแบบออนไลน์ หรือ ออนไซต์ดีครับ?`, null, 26);
      }, 90);
    };

    const revealScheduleStage = (mode) => {
      step5FormatPicked = mode;
      const onsiteCb = $('onsiteCheck');
      if (onsiteCb) {
        onsiteCb.checked = mode === 'onsite';
        window.calcPriceNew?.();
      }
      fmtBox.querySelectorAll('[data-s5-fmt]').forEach((b) => b.classList.toggle('active', b.dataset.s5Fmt === mode));
      schedPanel.classList.remove('en30-s5-collapsed');
      setTimeout(() => {
        try {
          schedPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } catch {}
        runTypeText($('en30S5SchedType'), `เลือกวันและรอบเวลาที่${nong}สะดวกเรียนได้เลยครับ 🗓️`, null, 25);
      }, 100);
    };

    // Bind format choice clicks
    fmtBox.querySelectorAll('[data-s5-fmt]').forEach((btn) => {
      btn.addEventListener('click', () => revealScheduleStage(btn.dataset.s5Fmt));
    });

    // Bind package label clicks (only attach once per label)
    step5.querySelectorAll('.pkgv6-label').forEach((lbl) => {
      if (lbl.dataset.en30Bound) return;
      lbl.dataset.en30Bound = '1';
      lbl.addEventListener('click', () => {
        setTimeout(() => {
          const inp = lbl.querySelector('input[name="studyMode"]');
          if (inp && !inp.disabled) {
            inp.checked = true;
            window.selectMode?.(inp.value);
            // Re-query current fmtBox in case re-mounted
            const fb = $('en30Step5FormatBox');
            if (fb && fb.classList.contains('en30-s5-collapsed')) {
              revealFormatStage();
            } else if (fb) {
              try {
                fb.scrollIntoView({ behavior: 'smooth', block: 'center' });
              } catch {}
            }
          }
        }, 40);
      });
    });

    // Upgrade bottom submit button label cleanly
    const submitStep5Btn = step5.querySelector('button[onclick="validateStep5()"]');
    if (submitStep5Btn) {
      submitStep5Btn.classList.add('en30-s5-next-btn');
      submitStep5Btn.innerHTML = 'สรุปรายการสมัครเรียน <i class="fas fa-arrow-right ml-1"></i>';
    }

    // Play Step 5 Typewriter intro, then smoothly fade in Package Picker!
    runTypeText($('en30S5TypeHead'), `มาเลือกรูปแบบแพ็กเกจและเวลาเรียนกันครับ${nong} ✨`, () => {
      pkgSection?.classList.remove('is-waiting');
    }, 26);
  }

  /* ---------------- 5. Upgrade #step6 Final Summary Visual Cards (Typewriter + Complete Profile) ---------------- */
  function collectFullStudentSummary() {
    const mc = st().memberCheckout || window.memberCheckout;
    const isOld = (st().studentType || window.studentType) === 'old' || wizMode === 'old';
    const val = (id) => String($(id)?.value || '').trim();
    const title = isOld ? '' : val('studentTitle');
    const fullname = (isOld ? val('oldFullname') : val('fullname')) || mc?.profile?.display_name || mc?.user?.user_metadata?.full_name || '-';
    const nickname = (isOld ? val('oldNickname') : val('nickname')) || mc?.profile?.nickname || mc?.user?.user_metadata?.nickname || '';
    const phone = (isOld ? val('oldPhone') : val('studentPhone')) || mc?.profile?.phone || '-';
    const email = (isOld ? val('oldEmail') : val('email')) || mc?.user?.email || '-';
    const lineId = (isOld ? val('oldLineId') : val('studentLineId')) || '';
    const grade = (isOld ? val('oldGrade') : val('gradeLevel')) || mc?.profile?.grade || '-';
    const school = (isOld ? val('oldSchool') : val('school')) || mc?.profile?.school || '-';
    const province = (isOld ? val('oldProvince') : val('province')) || mc?.profile?.province || '-';
    const dream = (isOld ? val('oldDreamFaculty') : val('dreamFaculty')) || '';
    const faculty = (isOld ? val('oldFaculty') : val('faculty')) || '';
    const parentTitle = isOld ? '' : val('parentTitle');
    const parentName = isOld ? '' : val('parentName');
    const parentRel = isOld ? '' : val('parentRelation');
    const parentPhone = isOld ? '' : val('parentPhone');
    const onsite = Boolean($('onsiteCheck')?.checked);
    return {
      isOld,
      fullDisplay: [title, fullname].filter(Boolean).join(' '),
      nickname,
      phone,
      email,
      lineId,
      grade,
      school,
      province,
      dream,
      faculty,
      parentFull: [parentTitle, parentName].filter(Boolean).join(' '),
      parentRel,
      parentPhone,
      onsite,
      refCode: wizRefClaimed ? wizRefCode : ''
    };
  }

  function installSummaryOverride() {
    const origSummary = window.renderSummary;
    window.renderSummary = function () {
      const vc = window.BioCourse27?.current || null;
      const prevVideoTime = vc ? ($('sumTime')?.textContent || '').trim() : '';
      const prevVideoMode = vc ? ($('sumMode')?.textContent || '').trim() : '';
      if (typeof origSummary === 'function') origSummary();
      if (vc) {
        if ($('sumTime')) $('sumTime').textContent = prevVideoTime || 'เรียนได้ทุกเวลา';
        if ($('sumMode')) $('sumMode').textContent = prevVideoMode || `วิดีโอคอร์ส · ${vc.days || 90} วัน`;
      }
      const S = st();
      const cart = S.courseCart || [];
      const step6 = $('step6');
      if (step6) step6.classList.add('en30-step6-upgraded');

      const sumCourse = $('sumCourse');
      if (sumCourse && cart.length) {
        // Keep #sumCourse holding pure clean text so receipt & submission code never scrapes extra card newlines/numbers!
        sumCourse.textContent = cart.map((c) => `${c.course} (${c.tutor})`).join(', ');
        sumCourse.style.display = 'none';
        let vis = $('en30SumCoursesVisual');
        if (!vis) {
          vis = document.createElement('div');
          vis.id = 'en30SumCoursesVisual';
          vis.className = 'en30-sum-cards';
          sumCourse.after(vis);
        }
        vis.innerHTML = cart.map((item, i) => buildVisualCartCard(item, i, false)).join('');
      }

      const sumTutor = $('sumTutor');
      if (sumTutor && cart.length) {
        const uniq = [...new Set(cart.map((c) => c.tutor))];
        sumTutor.textContent = uniq.join(', ');
        sumTutor.style.display = 'none';
        let visT = $('en30SumTutorVisual');
        if (!visT) {
          visT = document.createElement('div');
          visT.id = 'en30SumTutorVisual';
          sumTutor.after(visT);
        }
        visT.innerHTML = `<div class="en30-sum-tutor-list">${uniq
          .map((tName) => {
            const prof = (S.tutorProfiles || {})[tName] || {};
            const ph = resolveTutorPhoto(tName, prof.img);
            const fullSub = getTutorFullName(tName, prof);
            return `<div class="en30-sum-tutor-pill"><img src="${esc(ph.src)}" alt="${esc(tName)}" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='${esc(ph.fallback)}'"><div><strong>${esc(tName)}</strong><small>${esc(fullSub)}</small></div></div>`;
          })
          .join('')}</div>`;
      }

      const sumName = $('sumName');
      const info = collectFullStudentSummary();
      const av = resolveStudentAvatar();
      if (sumName) {
        const text = info.fullDisplay || (sumName.dataset.rawName || sumName.textContent || '').trim();
        sumName.dataset.rawName = text;
        sumName.innerHTML = `<span class="en30-sum-student"><img src="${esc(av.src)}" alt="" style="width:40px;height:40px;border-radius:50%;object-fit:cover;border:2px solid #fff;box-shadow:0 4px 10px rgba(68,52,138,.2)" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='../website/assets/welcome.webp'"><div><strong style="display:block;font-family:Anuphan,sans-serif;font-size:15px;color:#262041">${esc(text)}</strong><small style="display:block;font-size:12px;color:#6c638c">${info.nickname ? esc(formatNong(info.nickname)) + ' · ' : ''}${info.isOld ? 'นักเรียนเก่า BioAre' : 'นักเรียนใหม่ BioAre'}</small></div></span>`;
      }

      // Mount full student profile details Bento Card inside #step6
      if (step6) {
        const grid = step6.querySelector('.grid.grid-cols-1');
        let s6Hero = $('en30Step6Hero');
        if (!s6Hero && grid) {
          s6Hero = document.createElement('div');
          s6Hero.id = 'en30Step6Hero';
          s6Hero.className = 'en30-s5-hero';
          s6Hero.innerHTML = `
            <div class="en30-type-mito"><img src="../website/assets/welcome.webp" alt="น้อง Mito"></div>
            <div style="min-width:0;flex:1">
              <div class="en30-mito-brand"><img src="../website/assets/mito.svg" alt=""> ขั้นตอนที่ 5 · ตรวจสอบข้อมูลและสรุปรายการ</div>
              <h2 class="en30-greet-title" id="en30S6TypeHead"></h2>
              <p class="en30-wiz-sub">เช็กชื่อ–นามสกุล ข้อมูลติดต่อ คอร์สเรียน และตารางเวลาให้ครบถ้วนก่อนกดชำระเงินนะครับ</p>
            </div>
          `;
          grid.before(s6Hero);
        }

        let profCard = $('en30Step6FullProfile');
        if (!profCard && grid) {
          profCard = document.createElement('div');
          profCard.id = 'en30Step6FullProfile';
          profCard.className = 'en30-s6-profile-card col-span-1 md:col-span-2';
          grid.prepend(profCard);
        }
        if (profCard) {
          const rows = [
            ['ชื่อ–นามสกุล', info.fullDisplay || '-'],
            ['ชื่อเล่น', info.nickname ? formatNong(info.nickname) : '-'],
            ['เบอร์โทรศัพท์', info.phone || '-'],
            ['อีเมล', info.email || '-'],
            ['LINE ID', info.lineId || 'เชื่อมต่อผ่าน LINE แล้ว'],
            ['ระดับชั้น', info.grade || '-'],
            ['โรงเรียน / สถาบัน', info.school || '-'],
            ['จังหวัด', info.province || '-'],
            ['รูปแบบการเรียน', info.onsite ? 'Onsite (ขอนแก่น · +150 บ.)' : 'ออนไลน์ (Live Online · Google Meet)']
          ];
          if (info.dream) rows.push(['คณะที่ใฝ่ฝัน', info.dream]);
          if (info.faculty) rows.push(['คณะ / สาขาที่เรียนอยู่', info.faculty]);
          if (info.parentFull) rows.push(['ผู้ปกครอง', `${info.parentFull}${info.parentRel ? ` (${info.parentRel})` : ''}${info.parentPhone ? ` · ${info.parentPhone}` : ''}`]);
          if (info.refCode) rows.push(['รหัสเชิญเพื่อน', `${info.refCode}${wizRefOwner ? ` (ของ ${wizRefOwner})` : ''}`]);

          profCard.innerHTML = `
            <div class="en30-s6-prof-head">
              <div class="en30-s6-prof-who">
                <img src="${esc(av.src)}" alt="โปรไฟล์นักเรียน" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='../website/assets/welcome.webp'">
                <div>
                  <span class="en30-s6-kicker"><i class="fas fa-id-card mr-1"></i> ข้อมูลผู้สมัครเรียนครบถ้วน</span>
                  <h3>${esc(info.fullDisplay || 'ผู้สมัครเรียน BioAre')}</h3>
                  <small>${info.nickname ? esc(formatNong(info.nickname)) + ' · ' : ''}${info.isOld ? 'บัญชีสมาชิกนักเรียนเก่า' : 'ผู้สมัครเรียนใหม่'}</small>
                </div>
              </div>
              <button type="button" class="en30-s6-edit-btn" id="en30S6EditProfile"><i class="fas fa-pen mr-1"></i> แก้ไขข้อมูล</button>
            </div>
            <div class="en30-s6-kv-grid">
              ${rows.map(([k, v]) => `<div class="en30-s6-kv"><span>${esc(k)}</span><strong>${esc(v)}</strong></div>`).join('')}
            </div>
          `;
          $('en30S6EditProfile')?.addEventListener('click', () => {
            window.showStep?.(info.isOld ? 'stepOldInfo' : 'step4');
          });
        }
      }
    };
  }

  function animateStep6Summary() {
    const step6 = $('step6');
    const grid = step6?.querySelector('.grid.grid-cols-1');
    const nick = getActiveStudentNick();
    const nong = nick ? formatNong(nick) : 'น้อง';
    const revealGrid = () => grid?.classList.remove('is-waiting');
    if (grid) {
      grid.classList.add('en30-fade-box', 'is-waiting');
      // Reveal summary cards swiftly & deterministically so Step 6 can NEVER hang on mobile
      setTimeout(revealGrid, 160);
    }
    runTypeText($('en30S6TypeHead'), `เรียบร้อยแล้วครับ${nong} ✨ ตรวจสอบข้อมูลและรายการสมัครก่อนชำระเงินนะ`, revealGrid, 20);
  }

  /* ---------------- 6. Upgrade #successView Thermal Printer Receipt (Right on Top + Official Logo) ---------------- */
  function upgradeSuccessPrinter() {
    const view = $('successView');
    const receipt = $('receiptBoxPrint');
    if (!view || !receipt || view.dataset.en30PrinterReady) return;
    view.dataset.en30PrinterReady = '1';
    view.classList.add('en30-success-upgraded');

    // Remove the bulky top heading block so the Printer + Official Receipt sit cleanly right at the top!
    const headerBlock = view.querySelector('.text-center.mb-8');
    if (headerBlock) headerBlock.style.display = 'none';

    // Upgrade receipt interior with official BioAre logo header + full professional line items
    const recTop = receipt.querySelector('.text-center.border-b-2');
    if (recTop) {
      const oldIcon = recTop.querySelector('i.fa-receipt');
      if (oldIcon) {
        const brandHead = document.createElement('div');
        brandHead.className = 'en30-rec-logo-head';
        brandHead.innerHTML = `<img src="../website/assets/mito.svg" alt="BioAre"><div><strong>BioAre Academy</strong><span>Official Enrollment Receipt</span></div>`;
        oldIcon.replaceWith(brandHead);
      }
      const refBadge = document.createElement('span');
      refBadge.id = 'en30RecRef';
      refBadge.className = 'en30-rec-ref';
      refBadge.textContent = 'REF · BIOARE';
      recTop.appendChild(refBadge);
    }

    const rowsBox = receipt.querySelector('.space-y-3');
    if (rowsBox) {
      const totalRow = rowsBox.querySelector('.border-t-2');
      const extraRows = [
        ['ติวเตอร์:', 'en30RecTutor'],
        ['แพ็กเกจ:', 'en30RecMode'],
        ['ช่องทางชำระ:', 'en30RecPay']
      ];
      extraRows.forEach(([lbl, id]) => {
        const div = document.createElement('div');
        div.className = 'en30-rec-row';
        div.innerHTML = `<span>${lbl}</span><span id="${id}">-</span>`;
        if (totalRow) rowsBox.insertBefore(div, totalRow);
        else rowsBox.appendChild(div);
      });
    }

    // Add subtle Powered by Corin Biosphere micro-footer inside the receipt
    const badgeFooter = receipt.querySelector('.mt-6.text-center');
    if (badgeFooter && !receipt.querySelector('.en30-rec-powered')) {
      const pow = document.createElement('div');
      pow.className = 'en30-rec-powered';
      pow.textContent = 'BioAre Official Confirmation · Powered by Corin Biosphere';
      badgeFooter.appendChild(pow);
    }

    // Compact 1-line status pill right above printer
    const topStatus = document.createElement('div');
    topStatus.className = 'en30-rec-top-status no-print';
    topStatus.id = 'en30TopSyncPill';
    topStatus.innerHTML = '<i class="fas fa-circle-check"></i><span>ได้รับใบสมัครเรียบร้อยแล้ว · กำลังพิมพ์ใบยืนยัน</span>';

    // Wrap receipt inside thermal printer slot right at the top of #successView
    const printer = document.createElement('div');
    printer.className = 'en30-printer-wrap';
    printer.innerHTML = `
      <div class="en30-printer-head no-print" aria-hidden="true">
        <div class="en30-printer-slot"></div>
        <span class="en30-printer-led"></span>
      </div>
      <div class="en30-printer-viewport" id="en30PrinterViewport"></div>
    `;
    view.prepend(printer);
    view.prepend(topStatus);
    printer.querySelector('#en30PrinterViewport').appendChild(receipt);

    const sanitizeReceipt = () => {
      const S = st();
      const cart = S.courseCart || [];
      const rItem = $('receiptItem');
      if (rItem && cart.length) {
        rItem.textContent = cart.map((c) => c.course).join(', ');
      } else if (rItem) {
        rItem.textContent = rItem.textContent.replace(/\s+/g, ' ').trim();
      }
      const rTutor = $('en30RecTutor');
      if (rTutor) {
        const tutors = [...new Set(cart.map((c) => c.tutor))].filter(Boolean);
        rTutor.textContent = tutors.join(', ') || $('sumTutor')?.textContent?.trim() || '-';
      }
      const rMode = $('en30RecMode');
      if (rMode) {
        rMode.textContent = $('sumMode')?.textContent?.trim() || '-';
      }
      const rPay = $('en30RecPay');
      if (rPay) {
        const plan = window.awv261PaymentPlanMode || 'full';
        const pm = document.querySelector('input[name="payMethod"]:checked')?.value || 'transfer';
        rPay.textContent =
          plan === 'late'
            ? 'ชำระล่าช้า (ตามวันที่ระบุ)'
            : plan === 'installment'
            ? 'แบ่งชำระ 0% (งวดแรก PromptPay)'
            : pm === 'cash'
            ? 'ชำระเงินสด'
            : 'โอน / สแกน PromptPay (ธ.กรุงไทย)';
      }
      const rRef = $('en30RecRef');
      if (rRef) {
        const code = 'BA-' + Date.now().toString(36).toUpperCase().slice(-6);
        if (rRef.textContent === 'REF · BIOARE') rRef.textContent = 'REF · ' + code;
      }
      const rTime = $('receiptTime');
      if (rTime && !rTime.textContent.trim()) {
        const sumT = $('sumTime')?.textContent?.trim();
        if (sumT) rTime.textContent = sumT;
      }
      const rName = $('receiptName');
      if (rName) rName.textContent = rName.textContent.replace(/\s+/g, ' ').trim();
      const syncTxt = $('syncStatus')?.textContent?.trim();
      const pillSpan = $('en30TopSyncPill')?.querySelector('span');
      if (pillSpan && syncTxt) pillSpan.textContent = syncTxt;
    };

    // Also mirror live #syncStatus updates into the compact top pill
    const syncEl = $('syncStatus');
    if (syncEl) {
      new MutationObserver(() => {
        const t = syncEl.textContent?.trim();
        const pillSpan = $('en30TopSyncPill')?.querySelector('span');
        if (pillSpan && t) pillSpan.textContent = t;
      }).observe(syncEl, { childList: true, characterData: true, subtree: true });
    }

    const triggerFeed = () => {
      sanitizeReceipt();
      const vp = $('en30PrinterViewport');
      if (!vp) return;
      vp.classList.remove('is-printing');
      setTimeout(() => {
        try {
          printer.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } catch {}
        sanitizeReceipt();
        void vp.offsetWidth;
        vp.classList.add('is-printing');
      }, 150);
    };

    const obs = new MutationObserver(() => {
      if (!view.classList.contains('hidden')) triggerFeed();
    });
    obs.observe(view, { attributes: true, attributeFilter: ['class'] });
  }

  /* ---------------- 6.5 Step 7 Returning Student 40% Referral Reward Banner ---------------- */
  async function mountStep7ReferralReward() {
    const sb = window.AreWarinAPI?.sb;
    const discInput = $('discountCode');
    if (!sb || !discInput) return;

    const anchor = discInput.closest('.bg-white, .rounded-2xl, .mb-6') || discInput.parentElement;
    if (!anchor) return;

    let box = $('en30Step7RefReward');
    if (!box) {
      box = document.createElement('div');
      box.id = 'en30Step7RefReward';
      box.className = 'en30-step7-reward';
      box.hidden = true;
      anchor.before(box);
    }

    try {
      const { data, error } = await sb.rpc('bioare_referral_status30', { p_owner_name: null });
      const avail = !error && Array.isArray(data?.available_rewards) ? data.available_rewards : [];
      if (!avail.length) {
        box.hidden = true;
        return;
      }
      const rw = avail[0];
      box.hidden = false;
      box.innerHTML = `
        <div class="en30-s7r-left">
          <span class="en30-s7r-pill"><i class="fas fa-gift"></i> สิทธิ์ชวนเพื่อนครบ 5 คน</span>
          <strong>ส่วนลด ${esc(rw.discount_percent || 40)}% สำหรับคอร์สถัดไป (นักเรียนเก่า)</strong>
          <small>โค้ดของคุณ: <code>${esc(rw.code)}</code> · ลดทันที ${esc(rw.discount_percent || 40)}% จากราคาคอร์ส</small>
        </div>
        <button type="button" class="en30-btn-primary" id="en30ApplyRef40Btn">ใช้ส่วนลด ${esc(rw.discount_percent || 40)}% ทันที →</button>
      `;
      const applyNow = () => {
        discInput.value = rw.code;
        window.checkDiscount?.();
      };
      $('en30ApplyRef40Btn')?.addEventListener('click', applyNow);

      // Auto-apply if user clicked "ใช้ลด 40% คอร์สถัดไป →" from Member Dashboard (?reward=REF40-...)
      const qRw = new URLSearchParams(location.search).get('reward');
      if (qRw && qRw.trim().toUpperCase() === rw.code && !discInput.value) {
        setTimeout(applyNow, 120);
      }
    } catch {
      box.hidden = true;
    }
  }

  /* ---------------- 7. Hook showStep & Boot ---------------- */
  function boot() {
    installCategoryOverride();
    installTutorOverrides();
    installCourseOverrides();
    installSummaryOverride();
    upgradeSuccessPrinter();

    const origShowStep = window.showStep;
    if (typeof origShowStep === 'function' && !origShowStep.__en30Hooked) {
      const wrapped = function (stepId) {
        const res = origShowStep.apply(this, arguments);
        if (stepId === 'step2') setTimeout(showWelcomeBeforePolicy, 30);
        if (stepId === 'stepCourse27') setTimeout(animateCourse27Chooser, 30);
        if (stepId === 'stepCategory') setTimeout(() => upgradeCategoryHero(true), 30);
        if (stepId === 'step4') {
          wizStage = 0;
          wizUseOtherNick = false;
          wizEditFullName = false;
          setTimeout(() => mountStep4Wizard('new'), 30);
        }
        if (stepId === 'stepOldInfo') {
          wizStage = 0;
          wizUseOtherNick = false;
          wizEditFullName = false;
          setTimeout(() => mountStep4Wizard('old'), 30);
        }
        if (stepId === 'step5') {
          setTimeout(() => {
            window.updateFinalCartSummary?.();
            mountStep5GuidedFlow();
          }, 40);
        }
        if (stepId === 'step6') {
          setTimeout(() => {
            window.renderSummary?.();
            animateStep6Summary();
          }, 40);
        }
        if (stepId === 'step7') setTimeout(mountStep7ReferralReward, 60);
        return res;
      };
      wrapped.__en30Hooked = true;
      window.showStep = wrapped;
    }

    // Re-render category hero if already on stepCategory
    upgradeCategoryHero();
    window.BioEnroll30 = { mountStep4Wizard, upgradeSuccessPrinter };
  }

  // Run synchronously since enroll30.js is loaded at the bottom of <body> after inline scripts
  boot();
})();
