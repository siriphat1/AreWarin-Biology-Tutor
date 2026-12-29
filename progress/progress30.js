/* ==========================================================================
   BioAre 30.9 — Parent Progress Report Viewer + PNG Exporter
   ========================================================================== */
(() => {
  'use strict';

  const esc = (v) =>
    String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const $ = (id) => document.getElementById(id);

  function loadImg(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function wrapLines(ctx, text, maxW) {
    const words = String(text || '').trim().split(/\s+/);
    const lines = [];
    let cur = '';
    for (const w of words) {
      const test = cur ? cur + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && cur) {
        lines.push(cur);
        cur = w;
      } else {
        cur = test;
      }
    }
    if (cur) lines.push(cur);
    return lines.slice(0, 3);
  }

  async function downloadProgressPng(rep) {
    const W = 1080;
    const H = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#f4efff');
    bg.addColorStop(0.55, '#ffffff');
    bg.addColorStop(1, '#eaf9f3');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.shadowColor = 'rgba(68, 52, 138, 0.14)';
    ctx.shadowBlur = 46;
    ctx.shadowOffsetY = 18;
    roundRect(ctx, 64, 68, W - 128, H - 136, 48);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();
    roundRect(ctx, 64, 68, W - 128, H - 136, 48);
    ctx.strokeStyle = '#e7dff9';
    ctx.lineWidth = 3;
    ctx.stroke();

    const [logoImg, mitoImg] = await Promise.all([
      loadImg('../website/assets/mito.svg'),
      loadImg('../website/assets/welcome.webp')
    ]);

    // Header
    if (logoImg) ctx.drawImage(logoImg, 114, 116, 48, 48);
    ctx.fillStyle = '#262041';
    ctx.font = '800 34px "Anuphan", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('BioAre Academy', 176, 152);

    roundRect(ctx, 692, 114, 274, 52, 26);
    ctx.fillStyle = '#f2edff';
    ctx.fill();
    ctx.fillStyle = '#563cc0';
    ctx.font = '700 22px "IBM Plex Sans Thai", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PROGRESS REPORT', 829, 148);

    // Student Hero Banner
    const heroGrad = ctx.createLinearGradient(114, 200, 966, 396);
    heroGrad.addColorStop(0, '#f4efff');
    heroGrad.addColorStop(0.6, '#ffffff');
    heroGrad.addColorStop(1, '#eaf9f3');
    roundRect(ctx, 114, 200, 852, 196, 32);
    ctx.fillStyle = heroGrad;
    ctx.fill();
    ctx.strokeStyle = '#e4dcf8';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    if (mitoImg) ctx.drawImage(mitoImg, 804, 232, 128, 128);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#6450c8';
    ctx.font = '700 22px "IBM Plex Sans Thai", sans-serif';
    ctx.fillText(rep.period_label || 'รายงานความคืบหน้าประจำเดือน', 148, 250);
    ctx.fillStyle = '#262041';
    ctx.font = '800 44px "Anuphan", sans-serif';
    ctx.fillText(rep.student_name || '-', 148, 308);
    ctx.fillStyle = '#5b537a';
    ctx.font = '600 26px "IBM Plex Sans Thai", sans-serif';
    ctx.fillText(`${rep.course_name} · ${rep.tutor_name}`, 148, 356);

    // 3 Metrics
    const metrics = [
      ['เรียนไปแล้ว', `${rep.hours_completed ?? 0} ชม.`, '#262041'],
      ['คงเหลือ', `${rep.hours_remaining ?? 0} ชม.`, Number(rep.hours_remaining) <= 2 ? '#b45309' : '#12856d'],
      ['การเข้าเรียน', rep.attendance_rate != null ? `${rep.attendance_rate}%` : 'สม่ำเสมอ', '#563cc0']
    ];
    metrics.forEach(([lbl, val, col], idx) => {
      const mx = 114 + idx * 292;
      roundRect(ctx, mx, 426, 268, 134, 26);
      ctx.fillStyle = '#faf9ff';
      ctx.fill();
      ctx.strokeStyle = '#eae4f7';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#847ca3';
      ctx.font = '600 22px "IBM Plex Sans Thai", sans-serif';
      ctx.fillText(lbl, mx + 134, 474);
      ctx.fillStyle = col;
      ctx.font = '800 38px "Anuphan", sans-serif';
      ctx.fillText(val, mx + 134, 530);
    });

    // Content Blocks
    const blocks = [
      ['หัวข้อที่เรียนล่าสุด', rep.recent_topic],
      ['จุดเด่นและพัฒนาการ', rep.strengths],
      ['แผนการเรียนถัดไป', rep.next_plan],
      ['ความเห็นจากติวเตอร์', rep.tutor_note]
    ].filter(([, v]) => String(v || '').trim());

    let y = 594;
    blocks.forEach(([title, body]) => {
      ctx.font = '500 25px "IBM Plex Sans Thai", sans-serif';
      const lines = wrapLines(ctx, body, 780);
      const bh = 68 + lines.length * 36;
      if (y + bh > 1170) return;
      roundRect(ctx, 114, y, 852, bh, 24);
      ctx.fillStyle = '#faf9ff';
      ctx.fill();
      ctx.strokeStyle = '#ebe5f8';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.textAlign = 'left';
      ctx.fillStyle = '#563cc0';
      ctx.font = '700 23px "IBM Plex Sans Thai", sans-serif';
      ctx.fillText(title, 146, y + 40);
      ctx.fillStyle = '#262041';
      ctx.font = '500 25px "IBM Plex Sans Thai", sans-serif';
      lines.forEach((ln, li) => ctx.fillText(ln, 146, y + 80 + li * 36));
      y += bh + 18;
    });

    // Footer
    ctx.textAlign = 'center';
    ctx.fillStyle = '#847ca3';
    ctx.font = '600 22px "IBM Plex Sans Thai", sans-serif';
    ctx.fillText(`Ref: ${rep.token}  ·  BioAre Academy  ·  Powered by Corin Biosphere`, W / 2, 1236);

    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `BioAre-Progress-${rep.token}.png`;
    a.click();
  }

  async function boot() {
    const token = new URLSearchParams(location.search).get('t') || '';
    const state = $('pr30State');
    const card = $('pr30Card');

    if (!token) {
      state.textContent = 'ไม่พบรหัสการ์ดรายงานผลการเรียน กรุณาเปิดจากลิงก์ที่ติวเตอร์ส่งให้ครับ';
      return;
    }

    const db = window.AreWarinAPI?.sb;
    if (!db) {
      state.textContent = 'ไม่สามารถเชื่อมต่อระบบได้ กรุณาลองรีเฟรชหน้าเว็บอีกครั้ง';
      return;
    }

    try {
      const { data, error } = await db.rpc('bioare_progress_report_get30', { p_token: token });
      if (error || !data?.found) {
        state.textContent = data?.message || 'ไม่พบรายงานผลการเรียนนี้ หรือลิงก์อาจไม่ถูกต้อง';
        return;
      }

      state.hidden = true;
      card.hidden = false;

      $('prStudentName').textContent = data.student_name || '-';
      $('prCourseTutor').textContent = `${data.course_name || '-'} · ${data.tutor_name || 'ทีมผู้สอน BioAre'}`;
      $('prPeriod').textContent = data.period_label || 'รายงานความคืบหน้าประจำเดือน';
      $('prCompleted').textContent = `${data.hours_completed ?? 0} ชม.`;
      $('prRemaining').textContent = `${data.hours_remaining ?? 0} ชม.`;
      if (Number(data.hours_remaining) <= 2) $('prRemBox')?.classList.add('is-low');
      $('prAttend').textContent = data.attendance_rate != null ? `${data.attendance_rate}%` : 'สม่ำเสมอ';

      const secs = [
        ['fa-book-open', 'หัวข้อที่เรียนล่าสุด', data.recent_topic, false],
        ['fa-star', 'จุดเด่นและพัฒนาการของน้อง', data.strengths, false],
        ['fa-route', 'แผนการเรียนถัดไป', data.next_plan, false],
        ['fa-comment-dots', `ข้อความจาก ${data.tutor_name || 'ติวเตอร์'}`, data.tutor_note, true]
      ].filter(([, , val]) => String(val || '').trim());

      $('prSections').innerHTML = secs
        .map(
          ([ic, title, val, isNote]) => `
          <div class="pr30-sec ${isNote ? 'is-note' : ''}">
            <div class="pr30-sec-title"><i class="fa-solid ${ic}"></i><span>${esc(title)}</span></div>
            <p>${esc(val)}</p>
          </div>`
        )
        .join('');

      const dt = data.created_at ? new Date(data.created_at).toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
      $('prDate').textContent = dt ? `ออกรายงานเมื่อ ${dt}` : '';
      $('prRef').textContent = `REF · ${data.token}`;

      $('prDownloadBtn')?.addEventListener('click', () => downloadProgressPng(data));
    } catch {
      state.textContent = 'โหลดรายงานผลการเรียนไม่สำเร็จ กรุณาลองใหม่อีกครั้ง';
    }
  }

  window.addEventListener('DOMContentLoaded', () => setTimeout(boot, 60));
})();
