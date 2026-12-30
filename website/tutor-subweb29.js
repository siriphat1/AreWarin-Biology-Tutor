/* ==========================================================================
   BioAre Ecosystem 29 — Live Tutor Course Loader for /team/* Subwebs
   Pulls real active Live & Video courses for this tutor from bioare_directory28()
   ========================================================================== */
(() => {
  const host = document.getElementById('tutorCourses29');
  if (!host) return;

  const aliases = (host.dataset.tutorNames || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const tutorLabel = host.dataset.tutorLabel || aliases[0] || 'ติวเตอร์';
  const esc = (v) =>
    String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function renderCourses(list, tutorRow) {
    if (!list.length) {
      host.innerHTML = `
        <div class="t29-fallback-banner">
          <div>
            <strong style="font-family:'Anuphan',sans-serif;font-size:1.05rem;color:var(--t-primary);display:block">เปิดรับสอนสดแบบเรียนเดี่ยวและกลุ่มย่อยกับ${esc(tutorLabel)}</strong>
            <p style="margin:4px 0 0;font-size:0.9rem;color:var(--t-ink-2)">สามารถเลือกวันและเวลาที่สะดวกในระบบสมัครเรียน หรือทักสอบถามตารางว่างผ่าน LINE OA ได้ทันทีครับ</p>
          </div>
          <div class="t29-actions" style="margin:0">
            <a class="t29-btn t29-btn--primary" href="../../register/index.html?return=enroll&source=main-website">สมัครเรียนกับ${esc(tutorLabel)} →</a>
            <a class="t29-btn t29-btn--line" href="https://lin.ee/JLiQSeC" target="_blank" rel="noopener">สอบถามตารางทาง LINE</a>
          </div>
        </div>
      `;
      return;
    }

    const cardsApi = window.BioCards30;
    const enriched = list.map((c) => ({
      ...c,
      teacher: c.teacher || tutorRow?.name || tutorLabel,
      teacher_full: tutorRow?.full || '',
      teacher_image: c.teacher_image || tutorRow?.image_url || '',
      slug: c.slug || tutorRow?.slug || ''
    }));

    if (cardsApi?.cover) {
      host.innerHTML = `<div class="tiles30">${enriched
        .map((c, idx) => {
          const link = new URL('../../register/index.html', location.href);
          link.searchParams.set('return', 'enroll');
          link.searchParams.set(c.kind === 'live' ? 'course' : 'vc', c.id);
          link.searchParams.set('title', c.title);
          const info = c.kind === 'live' ? 'เรียนสด' : Number(c.price || 0).toLocaleString('th-TH') + ' บาท';
          return `<article class="tile30">${cardsApi.cover(c, '../../')}<div class="tilefoot30"><span>${cardsApi.icon(c.kind)}${esc(info)}</span><div class="tilefootActions30"><button type="button" class="detailBtn30" data-t29-detail="${idx}">รายละเอียด</button><a href="${esc(link.href)}">สมัครเรียน ${cardsApi.icon('arrow')}</a></div></div></article>`;
        })
        .join('')}</div>`;
      host.querySelectorAll('[data-t29-detail]').forEach((btn) => {
        btn.onclick = () => {
          const c = enriched[Number(btn.dataset.t29Detail)];
          const link = new URL('../../register/index.html', location.href);
          link.searchParams.set('return', 'enroll');
          link.searchParams.set(c.kind === 'live' ? 'course' : 'vc', c.id);
          link.searchParams.set('title', c.title);
          cardsApi.openDetail?.(c, { enrollHref: link.href, root: '../../' });
        };
      });
      return;
    }

    host.innerHTML = `<div class="t29-courses-grid">${enriched
      .map((c) => {
        const link = new URL('../../register/index.html', location.href);
        link.searchParams.set('return', 'enroll');
        link.searchParams.set(c.kind === 'live' ? 'course' : 'vc', c.id);
        link.searchParams.set('title', c.title);

        const metaText =
          c.kind === 'video' && c.price
            ? `<strong>${Number(c.price).toLocaleString('th-TH')} บาท</strong>${c.days ? ` · ${c.days} วัน` : ''}`
            : '<span>เรียนสดออนไลน์ / กลุ่มย่อย</span>';

        return `
          <article class="t29-course-card">
            <div class="t29-course-tags">
              <span class="t29-pill ${c.kind === 'video' ? 'is-video' : ''}">${c.kind === 'video' ? 'วิดีโอคอร์ส' : 'เรียนสด'}</span>
              <span style="font-size:0.8rem;font-weight:600;color:var(--t-accent)">${esc(c.subject || 'ทั่วไป')}</span>
            </div>
            <h3>${esc(c.title)}</h3>
            ${c.about ? `<p>${esc(c.about)}</p>` : ''}
            <div class="t29-course-foot">
              <div style="font-size:0.84rem;color:var(--t-ink-2)">${metaText}</div>
              <a class="t29-course-link" href="${esc(link.href)}">สมัครคอร์สนี้ →</a>
            </div>
          </article>
        `;
      })
      .join('')}</div>`;
  }

  async function boot() {
    let data = Array.isArray(window.BIOARE_PREVIEW_DIRECTORY) ? window.BIOARE_PREVIEW_DIRECTORY : null;
    if (!data && window.AreWarinAPI?.sb) {
      const res = await window.AreWarinAPI.sb.rpc('bioare_directory28');
      if (!res.error && Array.isArray(res.data)) data = res.data;
    }
    const slug=location.pathname.split('/').filter(Boolean).find(x=>['tor','tong','emmy'].includes(x));
    const roster=await window.AreWarinAPI?.sb?.rpc('bioare_team_directory30');
    const row=roster?.data?.find?.(x=>x.slug===slug);
    if(row){
     for(const [key,value] of [['.t29-name',row.name],['.t29-fullname',row.full],['.t29-tagline',row.about]]){
      const node=document.querySelector(key);if(node&&value)node.textContent=value;
     }
     const tags=document.querySelector('.t29-subjects');
     if(tags&&row.subjects.length)tags.replaceChildren(...row.subjects.map(label=>Object.assign(document.createElement('span'),{textContent:label})));
    }
    const mine=(data||[]).filter(c=>row?c.tutor_id===row.id:c.slug?c.slug===slug:aliases.includes(c.teacher));
    renderCourses(mine, row);

    // Live weekly availability schedule for this tutor
    const tutorId = row?.id || mine[0]?.tutor_id || null;
    const tutorName = row?.name || tutorLabel;
    renderAvailabilitySection(tutorId, tutorName).catch(()=>{});
    return row || { name: tutorLabel };
  }

  async function renderAvailabilitySection(tutorId, tutorName){
    const coursesSec = host.closest('section');
    if(!coursesSec)return;
    let sec = document.getElementById('tutorAvail29');
    if(!sec){
      sec = document.createElement('section');
      sec.id = 'tutorAvail29';
      sec.className = 't29-section';
      coursesSec.after(sec);
    }
    const dayNames = ['','จันทร์','อังคาร','พุธ','พฤหัสบดี','ศุกร์','เสาร์','อาทิตย์'];
    const sb = window.AreWarinAPI?.sb;
    let tid = tutorId;
    if(!tid && sb){
      const tq = await sb.from('tutors').select('id,display_name').eq('active',true);
      const found = (tq.data||[]).find(t=>aliases.includes(t.display_name) || t.display_name===tutorName);
      tid = found?.id || null;
    }
    let rows = [];
    if(tid && sb){
      const res = await sb.rpc('get_public_schedule',{p_tutor_ids:[tid]});
      if(!res.error && Array.isArray(res.data)){
        rows = res.data.filter(r=>String(r.tutor_id)===String(tid) && r.status==='available' && Number(r.remaining_seats)>0 && r.start_time && r.end_time);
      }
    }
    const byDay = new Map();
    for(const r of rows){
      const w = Number(r.weekday);
      if(!byDay.has(w))byDay.set(w,new Set());
      byDay.get(w).add(String(r.start_time).slice(0,5)+' – '+String(r.end_time).slice(0,5));
    }
    const totalSlots = [...byDay.values()].reduce((s,set)=>s+set.size,0);
    const cardsHtml = [1,2,3,4,5,6,7].map(w=>{
      const slots = [...(byDay.get(w)||[])].sort();
      return `<article class="t29-day-card ${slots.length?'has-open':'is-off'}">
        <div class="t29-day-head"><strong>วัน${dayNames[w]}</strong><span>${slots.length?slots.length+' รอบว่าง':'ยังไม่มีรอบว่าง'}</span></div>
        <div class="t29-day-slots">${slots.length?slots.map(t=>`<span>${esc(t)} น.</span>`).join(''):'<small>สอบถามรอบเพิ่มทาง LINE ได้</small>'}</div>
      </article>`;
    }).join('');

    sec.innerHTML = `<div class="t29-wrap">
      <div class="t29-sec-head">
        <div>
          <span class="t29-kicker">Weekly Availability</span>
          <h2>ตารางเวลาว่างของ${esc(tutorName)}</h2>
        </div>
        <a class="t29-btn t29-btn--primary" href="../../register/index.html?return=enroll&amp;source=main-website">จองรอบเรียนกับ${esc(tutorName)} →</a>
      </div>
      ${totalSlots
        ? `<div class="t29-avail-grid">${cardsHtml}</div><p class="t29-avail-note">เวลาประเทศไทย · ตารางเปิดรับเรียนสดประจำสัปดาห์ (อัปเดตตรงจากระบบติวเตอร์)</p>`
        : `<div class="t29-fallback-banner"><div><strong style="font-family:'Anuphan',sans-serif;color:var(--t-primary)">ยังไม่ได้ระบุรอบว่างในตารางอัตโนมัติ</strong><p style="margin:4px 0 0;font-size:.9rem;color:var(--t-ink-2)">สามารถนัดวัน-เวลาเรียนสดกับ${esc(tutorName)}ได้โดยตรงทาง LINE OA หรือในหน้าสมัครเรียน</p></div><a class="t29-btn t29-btn--line" href="https://lin.ee/JLiQSeC" target="_blank" rel="noopener">ทักนัดเวลาทาง LINE ↗</a></div>`}
    </div>`;
  }

  function mountTutorCardButton(tutorRow) {
    const heroAct = document.querySelector('.em-actions, .em-hero-actions, .t29-hero .t29-actions');
    if (!heroAct || document.getElementById('openTutorCardSub30')) return;
    const isEmmy = heroAct.classList.contains('em-actions') || heroAct.classList.contains('em-hero-actions');
    const b = document.createElement('button');
    b.type = 'button';
    b.id = 'openTutorCardSub30';
    b.className = isEmmy ? 'em-btn em-btn--ghost' : 't29-btn t29-btn--ghost';
    b.textContent = '🪪 บัตรติวเตอร์';
    b.onclick = async () => {
      if (!window.BioTutorCard30) {
        if (!document.querySelector('link[href*="tutor-card30.css"]')) {
          const lk = document.createElement('link');
          lk.rel = 'stylesheet';
          lk.href = '../../website/tutor-card30.css?v=30.23';
          document.head.append(lk);
        }
        await new Promise((resolve) => {
          const sc = document.createElement('script');
          sc.src = '../../website/tutor-card30.js?v=30.23';
          sc.onload = resolve;
          sc.onerror = resolve;
          document.head.append(sc);
        });
      }
      window.BioTutorCard30?.open?.(tutorRow || { name: tutorLabel });
    };
    heroAct.append(b);
  }

  boot().then((row) => mountTutorCardButton(row || { name: tutorLabel })).catch(() => {
    renderCourses([]);
    mountTutorCardButton({ name: tutorLabel });
  });
})();
