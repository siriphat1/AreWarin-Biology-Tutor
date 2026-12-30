/* ==========================================================================
   BioAre Student Course Validity Tracker (v30.25)
   Displays Course Cover + Circular Tutor Face Avatar + Remaining Days & Expiry
   for both Live Courses and Video Courses inside the Student Classroom.
   ========================================================================== */
(() => {
  'use strict';

  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtThai = (iso) => {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit', timeZone: 'Asia/Bangkok' });
    } catch { return ''; }
  };

  const slugOf = (name = '') => {
    const s = String(name || '');
    if (/พี่ต่อ|กิตติศักดิ์/.test(s)) return 'tor';
    if (/พี่เอมมี่|พี่เอ็มมี่|กีรติยาพร/.test(s)) return 'emmy';
    if (/พี่ต้อง|ปราการ/.test(s)) return 'tong';
    if (/พี่อาร์|อาวริน|สุธาวริน/.test(s)) return 'ar';
    return '';
  };

  const resolveDriveOrUrl = (raw) => {
    const s = String(raw || '').trim();
    if (!s) return '';
    if (s.startsWith('/website/')) return '..' + s;
    if (s.startsWith('website/')) return '../' + s;
    const m = s.match(/\/file\/d\/([a-zA-Z0-9_-]{10,})/) || s.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
    if (m && /drive\.google/i.test(s)) return 'https://lh3.googleusercontent.com/d/' + m[1];
    if (/^https?:\/\//i.test(s)) return s;
    return '';
  };

  const resolveMedia = (c) => {
    const sl = slugOf(c.teacher);
    const fbCover = sl && sl !== 'ar' ? `../website/subjects/${sl}.webp` : '../website/assets/course.webp';
    const fbAvatar = sl === 'ar' ? '../website/assets/ar-profile.webp' : sl ? `../website/portraits/${sl}.webp` : '../website/assets/mito.svg';
    const coverSrc = resolveDriveOrUrl(c.cover) || fbCover;
    const avSrc = resolveDriveOrUrl(c.teacherImage) || fbAvatar;
    return { coverSrc, fbCover, avSrc, fbAvatar, isFallbackCover: coverSrc === fbCover };
  };

  function injectStyle() {
    if (document.getElementById('cv30Style')) return;
    const s = document.createElement('style');
    s.id = 'cv30Style';
    s.textContent = `
      .cv30-box{margin:14px 0 18px;padding:16px 18px;border-radius:22px;background:#ffffff;border:1px solid #e6dff7;box-shadow:0 10px 28px -20px rgba(48,34,110,.22);font-family:'Anuphan','IBM Plex Sans Thai',sans-serif}
      .cv30-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:12px}
      .cv30-head h3{margin:0;font-size:15.5px;font-weight:800;color:#231b42;display:flex;align-items:center;gap:7px}
      .cv30-head small{font-size:12px;color:#6c638c}
      .cv30-list{display:grid;gap:10px}
      .cv30-item{display:flex;align-items:center;gap:13px;padding:12px 14px;border-radius:18px;background:#faf9ff;border:1px solid #ece6fa;transition:border-color .15s,background .15s}
      .cv30-item.is-link{cursor:pointer;text-decoration:none;color:inherit}
      .cv30-item.is-link:hover{border-color:#c8b8f5;background:#f5f1ff}
      .cv30-item.is-warn{background:#fffdf5;border-color:#fde68a}
      .cv30-item.is-exp{background:#fff5f6;border-color:#fecdd3}
      .cv30-thumb{position:relative;width:72px;height:58px;flex:none}
      .cv30-cover{width:100%;height:100%;border-radius:14px;overflow:hidden;border:1px solid #e5ddf8;background:linear-gradient(135deg,#f3efff,#e8f7f2);display:block}
      .cv30-cover img{width:100%;height:100%;object-fit:cover;display:block}
      .cv30-cover img.is-art{object-fit:contain;padding:4px}
      .cv30-av{position:absolute;right:-6px;bottom:-6px;width:30px;height:30px;border-radius:50%;overflow:hidden;border:2.5px solid #ffffff;box-shadow:0 4px 10px -2px rgba(38,24,96,.34);background:#ede8ff;display:block}
      .cv30-av img{width:100%;height:100%;object-fit:cover;object-position:50% 18%;display:block}
      .cv30-body{min-width:0;flex:1;display:grid;gap:4px}
      .cv30-top{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
      .cv30-top strong{font-size:14.5px;color:#1f1838;line-height:1.3}
      .cv30-sub{font-size:12px;color:#665e88;line-height:1.4}
      .cv30-pill{flex:none;display:inline-flex;align-items:center;gap:4px;padding:4px 11px;border-radius:999px;font-size:11.5px;font-weight:800;background:#ecfdf5;color:#047857;border:1px solid #a7f3d0;white-space:nowrap}
      .cv30-pill.is-warn{background:#fffbeb;color:#b45309;border-color:#fde68a}
      .cv30-pill.is-exp{background:#fff1f2;color:#be123c;border-color:#fecdd3}
      .cv30-pill.is-inf{background:#f3efff;color:#5538b8;border-color:#dcd2fa}
      .cv30-bar{width:100%;height:6px;border-radius:999px;background:#ece6fa;overflow:hidden;margin-top:3px}
      .cv30-bar i{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg,#10b981,#6450c8)}
      .cv30-item.is-warn .cv30-bar i{background:linear-gradient(90deg,#f59e0b,#ea580c)}
      .cv30-item.is-exp .cv30-bar i{background:#e11d48}
      @media(max-width:480px){
        .cv30-item{padding:11px 11px;gap:11px}
        .cv30-thumb{width:64px;height:52px}
        .cv30-av{width:26px;height:26px;right:-5px;bottom:-5px}
      }
    `;
    document.head.append(s);
  }

  async function renderValidity() {
    const sb = window.AreWarinAPI?.sb;
    if (!sb) return;
    const host = document.getElementById('memberDashboard') || document.getElementById('dashboard') || document.querySelector('.member-dashboard, #clubPanel, main');
    if (!host) return;
    let sess;
    try { sess = (await sb.auth.getSession())?.data?.session; } catch { return; }
    if (!sess) return;

    const { data, error } = await sb.rpc('bioare_my_course_validity30');
    if (error || !Array.isArray(data) || !data.length) return;

    injectStyle();
    let box = document.getElementById('bioCourseValidity30');
    if (!box) {
      box = document.createElement('section');
      box.id = 'bioCourseValidity30';
      box.className = 'cv30-box';
      const anchor = document.getElementById('clubPanel') || document.getElementById('enrollBody') || host.firstElementChild;
      if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(box, anchor);
      else host.prepend(box);
    }

    box.innerHTML = `
      <div class="cv30-head">
        <h3>⏳ อายุคอร์สเรียนคงเหลือของฉัน (${data.length} คอร์ส)</h3>
        <small>นับจากวันที่ลงทะเบียนเรียน</small>
      </div>
      <div class="cv30-list">
        ${data.map((c) => {
          const inf = !c.expiresAt || Number(c.validityDays || 0) <= 0;
          const daysLeft = inf ? null : Number(c.daysLeft ?? 0);
          const expired = !inf && (c.expired || daysLeft <= 0);
          const warn = !inf && !expired && daysLeft <= 14;
          const total = Math.max(1, Number(c.validityDays || 180));
          const pct = inf ? 100 : expired ? 0 : Math.max(4, Math.min(100, Math.round((daysLeft / total) * 100)));
          const m = resolveMedia(c);
          const badge = inf
            ? '<span class="cv30-pill is-inf">∞ ไม่จำกัดอายุ</span>'
            : expired
              ? '<span class="cv30-pill is-exp">หมดอายุแล้ว</span>'
              : `<span class="cv30-pill ${warn ? 'is-warn' : ''}">⏳ เหลือ ${daysLeft} วัน</span>`;
          const sub = `${c.kind === 'video' ? '🎬 วิดีโอคอร์ส' : '🎓 คอร์สสด'} · ${esc(c.teacher || 'BioAre')}`
            + (c.startedAt ? ` · เริ่ม ${fmtThai(c.startedAt)}` : '')
            + (inf ? ' · เรียนได้ไม่จำกัดวัน' : ` · อายุ ${total} วัน · หมดอายุ ${fmtThai(c.expiresAt)}`);
          const tag = c.kind === 'video' && c.courseId ? 'a' : 'article';
          const hrefAttr = tag === 'a' ? ` href="videos.html?vc=${encodeURIComponent(c.courseId)}"` : '';
          return `
            <${tag}${hrefAttr} class="cv30-item ${tag === 'a' ? 'is-link' : ''} ${expired ? 'is-exp' : warn ? 'is-warn' : ''}">
              <div class="cv30-thumb">
                <span class="cv30-cover">
                  <img class="${m.isFallbackCover ? 'is-art' : ''}" src="${esc(m.coverSrc)}" alt="${esc(c.title)}" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='${esc(m.fbCover)}';this.classList.add('is-art')" />
                </span>
                <span class="cv30-av" title="${esc(c.teacher || 'BioAre')}">
                  <img src="${esc(m.avSrc)}" alt="${esc(c.teacher || 'ผู้สอน')}" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='${esc(m.fbAvatar)}'" />
                </span>
              </div>
              <div class="cv30-body">
                <div class="cv30-top">
                  <strong>${esc(c.title)}</strong>
                  ${badge}
                </div>
                <div class="cv30-sub">${sub}</div>
                <div class="cv30-bar"><i style="width:${pct}%"></i></div>
              </div>
            </${tag}>
          `;
        }).join('')}
      </div>
    `;
  }

  window.BioCourseValidity30 = { refresh: renderValidity };
  const boot = () => setTimeout(renderValidity, 700);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
