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

  function renderCourses(list) {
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

    host.innerHTML = `<div class="t29-courses-grid">${list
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
    renderCourses(mine);
  }

  boot().catch(() => renderCourses([]));
})();
