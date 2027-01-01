/* BioAre Homepage Exam Studio Showcase v30.61 */
(() => {
  'use strict';
  const host = document.getElementById('examStudioHome');
  if (!host) return;

  const esc = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const apiBase = () =>
    (window.BIOARE_CONFIG?.EXAM_API_URL || 'https://bioare-exam-api.arewarin-biology.workers.dev').replace(/\/+$/, '');

  const avatarFor = (tutorName, subject, rawImg) => {
    const raw = String(rawImg || '').trim();
    if (raw && /^https:\/\//i.test(raw) && !/pic\.in\.th/i.test(raw)) {
      const m = raw.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
      return m ? `https://drive.google.com/thumbnail?id=${m[1]}&sz=w200` : raw;
    }
    const hay = `${tutorName || ''} ${subject || ''}`.toLowerCase();
    if (/พี่ต้อง|ปราการ|เคมี/.test(hay)) return 'website/portraits/tong.webp';
    if (/พี่ต่อ|กิตติศักดิ์|ฟิสิกส์|คณิต|ดาราศาสตร์/.test(hay)) return 'website/portraits/tor.webp';
    if (/พี่เอ[็็]?มมี่|กีรติยาพร|วิทย์/.test(hay)) return 'website/portraits/emmy.webp';
    return 'website/assets/ar-profile.webp';
  };

  async function init() {
    try {
      const res = await fetch(apiBase() + '/api/exam/catalog');
      if (!res.ok) return;
      const data = await res.json();
      const exams = Array.isArray(data?.exams) ? data.exams : [];
      if (!exams.length) return;

      const totalQ = exams.reduce((sum, x) => sum + Number(x.question_count || 0), 0);
      const featured = exams.slice(0, 3);

      const cardsHtml = featured
        .map((ex) => {
          const isMemberOnly = ex.access_mode === 'member_only';
          const badge = isMemberOnly
            ? '<span class="exh30-pill is-mem">🔒 เฉพาะสมาชิก</span>'
            : `<span class="exh30-pill is-free">🎁 ทดลองฟรี ${ex.preview_limit || 5} ข้อ</span>`;
          const av = avatarFor(ex.tutor_name, ex.subject, ex.tutor_image);
          const tag = [ex.exam_type, ex.exam_year].filter(Boolean).join(' ') || ex.subject || 'BioAre Exam';
          const rawCov = String(ex.cover_url || '').trim();
          const covSrc = /^https:\/\//i.test(rawCov) ? rawCov : '';
          const covHtml = covSrc
            ? `<div class="exh30-ccover"><img src="${esc(covSrc)}" alt="${esc(ex.title)}" loading="lazy" referrerpolicy="no-referrer" onerror="const m=this.src.match(/\\/d\\/([a-zA-Z0-9_-]+)/);if(m&&!this.dataset.fb){this.dataset.fb='1';this.src='https://drive.google.com/thumbnail?id='+m[1]+'&sz=w1000';return}this.parentElement.remove()" /></div>`
            : '';
          return `
            <a class="exh30-card" href="./exam/index.html?exam=${encodeURIComponent(ex.id)}">
              ${covHtml}
              <div class="exh30-ctop">
                <span class="exh30-pill">${esc(tag)}</span>
                ${badge}
              </div>
              <div>
                <h3 class="exh30-ctitle">${esc(ex.title)}</h3>
                <div class="exh30-cmeta">
                  <span>📘 ${esc(ex.subject || 'ชีววิทยา')}</span>
                  <span>📝 ${Number(ex.question_count || 0)} ข้อ</span>
                  <span>⏱ ${Number(ex.duration_minutes || 60)} นาที</span>
                </div>
              </div>
              <div class="exh30-cfoot">
                <div class="exh30-tutor">
                  <img src="${esc(av)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='website/assets/ar-profile.webp'" />
                  <span>${esc(ex.tutor_name || 'ครูพี่อาร์')}</span>
                </div>
                <span class="exh30-go">เริ่มทำข้อสอบ →</span>
              </div>
            </a>`;
        })
        .join('');

      host.innerHTML = `
        <div class="exh30-shell">
          <div class="exh30-head">
            <div class="exh30-copy">
              <span class="exh30-eyebrow">✦ BIOARE EXAM STUDIO <span class="exh30-new">NEW</span></span>
              <h2>คลังข้อสอบออนไลน์ จับเวลาเหมือนสนามจริง</h2>
              <p>ฝึกทำข้อสอบ A-Level · สอวน. · NETSAT พร้อมตรวจคะแนนอัตโนมัติ เฉลยละเอียดครบทุกตัวเลือก และวิเคราะห์จุดอ่อนรายบท</p>
              <div class="exh30-stats">
                <span class="exh30-stat">📚 ${exams.length} ชุดข้อสอบ</span>
                <span class="exh30-stat">📝 ${totalQ.toLocaleString('th-TH')} ข้อในคลัง</span>
                <span class="exh30-stat">🎲 สุ่มคละเรื่อง &amp; เลือกจำนวนข้อเองได้</span>
              </div>
            </div>
            <div class="exh30-actions">
              <a class="exh30-btn" href="./exam/index.html?tab=custom">🎲 สุ่มฝึกโจทย์</a>
              <a class="exh30-btn is-primary" href="./exam/index.html">🚀 เข้าห้องสอบ →</a>
            </div>
          </div>
          <div class="exh30-grid">${cardsHtml}</div>
        </div>
      `;
      host.hidden = false;
    } catch {}
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
