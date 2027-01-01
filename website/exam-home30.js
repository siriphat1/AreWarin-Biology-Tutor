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

  const formatPlusMilestone = (n) => {
    const v = Math.max(0, Math.floor(Number(n) || 0));
    if (v >= 1000) return `${(Math.floor(v / 100) * 100).toLocaleString('th-TH')}+`;
    if (v >= 100) return `${(Math.floor(v / 50) * 50).toLocaleString('th-TH')}+`;
    if (v >= 20) return `${(Math.floor(v / 10) * 10).toLocaleString('th-TH')}+`;
    return `${v.toLocaleString('th-TH')}`;
  };

  const computeYearRange = (exams, apiYears) => {
    const yrs = new Set();
    if (Array.isArray(apiYears)) {
      apiYears.forEach((y) => {
        const n = Number(String(y).trim());
        if (n >= 2500 && n <= 2699) yrs.add(n);
      });
    }
    (exams || []).forEach((ex) => {
      if (Array.isArray(ex.years)) {
        ex.years.forEach((y) => {
          const n = Number(String(y).trim());
          if (n >= 2500 && n <= 2699) yrs.add(n);
        });
      }
      const matches = String(ex.year_summary || ex.exam_year || '').match(/(?:25|26)\d{2}/g);
      if (matches) matches.forEach((m) => yrs.add(Number(m)));
    });
    const list = [...yrs].sort((a, b) => a - b);
    if (!list.length) return { min: null, max: null, span: 0, label: '' };
    const min = list[0];
    const max = list[list.length - 1];
    return {
      min,
      max,
      span: max - min + 1,
      label: min === max ? `ปี ${max}` : `ปี ${min} – ${max}`
    };
  };

  async function init() {
    try {
      const res = await fetch(apiBase() + '/api/exam/catalog');
      if (!res.ok) return;
      const data = await res.json();
      const exams = Array.isArray(data?.exams) ? data.exams : [];
      if (!exams.length) return;

      const totalQ = exams.reduce((sum, x) => sum + Number(x.question_count || 0), 0);
      const plusLabel = formatPlusMilestone(totalQ);
      const yrRange = computeYearRange(exams, data?.available_years);
      const cats = [...new Set(exams.map((x) => x.exam_type).filter(Boolean))];
      const ordered = [...exams].sort((a, b) =>
        Number(b.is_popular ? 1 : 0) - Number(a.is_popular ? 1 : 0) ||
        Number(b.is_new ? 1 : 0) - Number(a.is_new ? 1 : 0) ||
        String(a.title || '').localeCompare(String(b.title || ''), 'th', { numeric: true })
      );
      const featured = ordered.slice(0, 3);

      const cardsHtml = featured
        .map((ex) => {
          const isMemberOnly = ex.access_mode === 'member_only';
          const badge = isMemberOnly
            ? '<span class="exh30-pill is-mem">🔒 เฉพาะสมาชิก</span>'
            : `<span class="exh30-pill is-free">🎁 ทดลองฟรี ${ex.preview_limit || 5} ข้อ</span>`;
          const av = avatarFor(ex.tutor_name, ex.subject, ex.tutor_image);
          const yrShow = ex.year_summary || ex.exam_year || '';
          const tag = [ex.exam_type, yrShow].filter(Boolean).join(' · ') || ex.subject || 'BioAre Exam';
          const rawCov = String(ex.cover_url || '').trim();
          const covSrc = /^https:\/\//i.test(rawCov) ? rawCov : '';
          const flags = [];
          if (ex.is_new) flags.push('<span class="exh30-flag is-new">✦ NEW</span>');
          if (ex.is_popular) flags.push('<span class="exh30-flag is-pop">🔥 ยอดนิยม</span>');
          const flagsHtml = flags.length ? `<div class="exh30-cflags">${flags.join('')}</div>` : '';
          const hits = Number(ex.total_hits || (Number(ex.attempt_count || 0) + Number(ex.view_count || 0)));
          const covHtml = covSrc
            ? `<div class="exh30-ccover"><img src="${esc(covSrc)}" alt="${esc(ex.title)}" loading="lazy" referrerpolicy="no-referrer" onerror="const m=this.src.match(/\\/d\\/([a-zA-Z0-9_-]+)/);if(m&&!this.dataset.fb){this.dataset.fb='1';this.src='https://drive.google.com/thumbnail?id='+m[1]+'&sz=w1000';return}this.parentElement.remove()" />${flagsHtml}</div>`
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
                  ${hits > 0 ? `<span>👥 ${hits.toLocaleString('th-TH')} ครั้ง</span>` : ''}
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
          <div class="exh30-hero">
            <div class="exh30-hero-left">
              <div class="exh30-copy">
                <span class="exh30-eyebrow">✦ BIOARE EXAM STUDIO <span class="exh30-new">NEW</span></span>
                <h2>คลังข้อสอบออนไลน์ จับเวลาเหมือนสนามจริง</h2>
                <p>รวบรวมข้อสอบจริง ${esc(cats.length ? cats.join(' · ') : 'A-Level · สอวน. · NETSAT')} พร้อมตรวจคะแนนอัตโนมัติ เฉลยละเอียดครบทุกตัวเลือก และวิเคราะห์จุดอ่อนรายบท</p>
              </div>
              <div class="exh30-actions">
                <a class="exh30-btn" href="./exam/index.html?tab=custom">🎲 สุ่มฝึกโจทย์</a>
                <a class="exh30-btn is-primary" href="./exam/index.html">🚀 เข้าห้องสอบ →</a>
              </div>
            </div>
            <a class="exh30-banner" href="./exam/index.html" aria-label="เข้าสู่คลังข้อสอบ BioAre">
              <img src="website/assets/exam-studio-banner.jpg" alt="คลังข้อสอบ BioAre รวมโจทย์ชีววิทยา ม.ปลาย และ A-Level" loading="lazy" />
            </a>
          </div>

          <div class="exh30-metrics" aria-label="สถิติคลังข้อสอบ BioAre">
            <div class="exh30-metric is-accent">
              <span class="exh30-m-kicker">📝 คลังข้อสอบจริง</span>
              <strong class="exh30-m-val">มากกว่า ${esc(plusLabel)} ข้อ</strong>
              <small>อัปเดตจริง ${totalQ.toLocaleString('th-TH')} ข้อ · ${exams.length.toLocaleString('th-TH')} ชุดพร้อมสอบ</small>
            </div>
            <div class="exh30-metric">
              <span class="exh30-m-kicker">📅 ครอบคลุมย้อนหลัง</span>
              <strong class="exh30-m-val">${yrRange.min && yrRange.max && yrRange.min !== yrRange.max ? `ตั้งแต่ปี ${yrRange.min} – ${yrRange.max}` : yrRange.label || 'อัปเดตล่าสุด'}</strong>
              <small>${yrRange.span > 1 ? `รวมข้อสอบ ${yrRange.span} ปีซ้อน · อัปเดตอัตโนมัติ` : 'คัดแนวข้อสอบตรง สสวท. ล่าสุด'}</small>
            </div>
            <div class="exh30-metric">
              <span class="exh30-m-kicker">🎯 โหมดฝึกครบทุกแนว</span>
              <strong class="exh30-m-val">จับเวลา · เฉลยทีละข้อ</strong>
              <small>สุ่มคละเรื่อง · เลือกบท / ปี พ.ศ. &amp; จำนวนข้อเองได้</small>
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
