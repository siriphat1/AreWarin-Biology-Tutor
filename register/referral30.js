/* ==========================================================================
   BioAre 30.9 — Student Referral Hub + Share Card PNG Generator
   + Low-Hours Renewal Nudge (เตือนชั่วโมงเรียนใกล้หมด · ต่อคอร์สใน 2 คลิก)
   ========================================================================== */
(() => {
  'use strict';

  const esc = (v) =>
    String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Capture ?ref=BA-XXXXXX on arrival (even before signup/login) so enroll.html auto-fills it
  try {
    const qRef = new URLSearchParams(location.search).get('ref');
    if (qRef && /^[A-Za-z0-9_-]{4,24}$/.test(qRef.trim())) {
      localStorage.setItem('bioare_ref_link30', qRef.trim().toUpperCase());
    }
  } catch {}

  let mounted = false;

  function loadImg(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  async function renderShareCardPng(code, ownerName) {
    const W = 1080;
    const H = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // Soft BioAre pastel cloud background
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#f4efff');
    bg.addColorStop(0.52, '#ffffff');
    bg.addColorStop(1, '#eaf9f3');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Decorative soft luminous orbs
    const orb1 = ctx.createRadialGradient(930, 140, 20, 930, 140, 340);
    orb1.addColorStop(0, 'rgba(130, 92, 232, 0.22)');
    orb1.addColorStop(1, 'rgba(130, 92, 232, 0)');
    ctx.fillStyle = orb1;
    ctx.fillRect(0, 0, W, H);

    const orb2 = ctx.createRadialGradient(140, 1180, 20, 140, 1180, 360);
    orb2.addColorStop(0, 'rgba(18, 133, 109, 0.18)');
    orb2.addColorStop(1, 'rgba(18, 133, 109, 0)');
    ctx.fillStyle = orb2;
    ctx.fillRect(0, 0, W, H);

    // Main outer frosted card
    ctx.save();
    ctx.shadowColor = 'rgba(72, 50, 158, 0.16)';
    ctx.shadowBlur = 50;
    ctx.shadowOffsetY = 20;
    roundRectPath(ctx, 72, 84, W - 144, H - 168, 52);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();

    roundRectPath(ctx, 72, 84, W - 144, H - 168, 52);
    ctx.strokeStyle = '#e7dff9';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Load brand images
    const [logoImg, mitoImg] = await Promise.all([
      loadImg('../website/assets/mito.svg'),
      loadImg('../website/assets/welcome.webp')
    ]);

    // Top Brand Pill
    roundRectPath(ctx, 326, 138, 428, 66, 33);
    ctx.fillStyle = '#f4f0ff';
    ctx.fill();
    if (logoImg) ctx.drawImage(logoImg, 356, 150, 42, 42);
    ctx.fillStyle = '#5a3ec2';
    ctx.font = '700 28px "Anuphan", "IBM Plex Sans Thai", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('BioAre Academy', 414, 181);

    // Mito Hero Circle
    ctx.beginPath();
    ctx.arc(W / 2, 368, 126, 0, Math.PI * 2);
    const circleGrad = ctx.createLinearGradient(W / 2 - 120, 240, W / 2 + 120, 490);
    circleGrad.addColorStop(0, '#f3eeff');
    circleGrad.addColorStop(1, '#e8faf3');
    ctx.fillStyle = circleGrad;
    ctx.fill();
    ctx.strokeStyle = '#e3daf8';
    ctx.lineWidth = 4;
    ctx.stroke();
    if (mitoImg) ctx.drawImage(mitoImg, W / 2 - 96, 272, 192, 192);

    // Headline
    ctx.textAlign = 'center';
    ctx.fillStyle = '#261e47';
    ctx.font = '800 54px "Anuphan", "IBM Plex Sans Thai", sans-serif';
    ctx.fillText('มาเรียนด้วยกันที่ BioAre!', W / 2, 578);

    ctx.fillStyle = '#5d5480';
    ctx.font = '600 32px "IBM Plex Sans Thai", sans-serif';
    const inviterLine = ownerName ? `คำชวนพิเศษจาก ${ownerName}` : 'คำชวนพิเศษจากเพื่อน BioAre';
    ctx.fillText(inviterLine, W / 2, 634);

    // Invite Code Ticket Box
    const tx = 148;
    const ty = 696;
    const tw = W - 296;
    const th = 236;
    const ticketGrad = ctx.createLinearGradient(tx, ty, tx + tw, ty + th);
    ticketGrad.addColorStop(0, '#f6f2ff');
    ticketGrad.addColorStop(0.5, '#ffffff');
    ticketGrad.addColorStop(1, '#eef9f4');
    roundRectPath(ctx, tx, ty, tw, th, 36);
    ctx.fillStyle = ticketGrad;
    ctx.fill();
    ctx.strokeStyle = '#d8ccf8';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = '#716796';
    ctx.font = '700 28px "IBM Plex Sans Thai", sans-serif';
    ctx.fillText('กรอกรหัสเชิญเพื่อนนี้ตอนสมัครเรียน', W / 2, ty + 68);

    // Big Code Pill
    roundRectPath(ctx, W / 2 - 260, ty + 98, 520, 102, 26);
    const pillGrad = ctx.createLinearGradient(W / 2 - 260, ty + 98, W / 2 + 260, ty + 200);
    pillGrad.addColorStop(0, '#6a48d4');
    pillGrad.addColorStop(1, '#4f35b3');
    ctx.fillStyle = pillGrad;
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 56px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(code, W / 2, ty + 168);

    // Reward Note
    roundRectPath(ctx, 180, 976, W - 360, 118, 28);
    ctx.fillStyle = '#eefaf5';
    ctx.fill();
    ctx.strokeStyle = '#bfead8';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = '#0e7861';
    ctx.font = '700 29px "IBM Plex Sans Thai", sans-serif';
    ctx.fillText('🎁 ชวนเพื่อนครบ 5 คน รับส่วนลด 40% คอร์สถัดไป', W / 2, 1028);
    ctx.fillStyle = '#4c6560';
    ctx.font = '500 24px "IBM Plex Sans Thai", sans-serif';
    ctx.fillText('สมัครสมาชิก & กรอกรหัสได้ที่ bioare.online/register', W / 2, 1068);

    // Footer
    ctx.fillStyle = '#8d84ad';
    ctx.font = '600 24px "IBM Plex Sans Thai", sans-serif';
    ctx.fillText('bioare.online  ·  Powered by Corin Biosphere', W / 2, 1200);

    return canvas.toDataURL('image/png');
  }

  function openShareModal(code, ownerName) {
    let dlg = document.getElementById('refShareModal30');
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'refShareModal30';
      dlg.className = 'ref30-share-dlg';
      document.body.appendChild(dlg);
    }
    dlg.innerHTML = `
      <div class="ref30-sdlg-head">
        <div>
          <span class="ref30-kicker"><i class="fa-solid fa-image"></i> การ์ดชวนเพื่อนพร้อมแชร์</span>
          <h3>บันทึกลง IG Story หรือส่งเข้ากลุ่ม LINE ได้เลย</h3>
        </div>
        <button type="button" class="ref30-sdlg-x" id="refSdlgClose" aria-label="ปิด">×</button>
      </div>
      <div class="ref30-sdlg-preview">
        <img id="refSdlgImg" alt="การ์ดชวนเพื่อน BioAre">
        <span id="refSdlgLoading">กำลังสร้างการ์ดความละเอียดสูง…</span>
      </div>
      <div class="ref30-sdlg-actions">
        <a id="refSdlgDownload" class="ref30-btn-primary" download="BioAre-Invite-${esc(code)}.png"><i class="fa-solid fa-download"></i> บันทึกรูป PNG</a>
        <button type="button" class="ref30-btn-soft" id="refSdlgDone">ปิดหน้าต่าง</button>
      </div>
    `;
    dlg.showModal();
    const close = () => dlg.close();
    document.getElementById('refSdlgClose').onclick = close;
    document.getElementById('refSdlgDone').onclick = close;
    dlg.onclick = (e) => {
      if (e.target === dlg) close();
    };

    renderShareCardPng(code, ownerName).then((dataUrl) => {
      const img = document.getElementById('refSdlgImg');
      const dl = document.getElementById('refSdlgDownload');
      const ld = document.getElementById('refSdlgLoading');
      if (img) img.src = dataUrl;
      if (dl) dl.href = dataUrl;
      if (ld) ld.hidden = true;
    });
  }

  async function mountLowHoursNudge(db, availRewards) {
    const dash = document.getElementById('dashboard');
    if (!dash || !db) return;

    let rows = [];
    try {
      const [mine, boot] = await Promise.all([
        db.rpc('bioare_member_courses').then((r) => r.data, () => null),
        db.rpc('student_v11_bootstrap').then((r) => r.data, () => null)
      ]);
      const rawList = [...(mine?.enrollments || []), ...(boot?.enrollments || [])];
      const seen = new Set();
      for (const e of rawList) {
        if (!e || ['cancelled', 'rejected', 'inactive'].includes(e.status)) continue;
        const key = String(e.id || e.course_id || e.course_label || '');
        if (seen.has(key)) continue;
        seen.add(key);
        const remRaw =
          e.hours_remaining ??
          e.remaining_hours ??
          e.sessions_remaining ??
          (e.total_hours != null && e.used_hours != null ? Number(e.total_hours) - Number(e.used_hours) : null);
        if (remRaw === null || remRaw === undefined || remRaw === '') continue;
        const rem = Number(remRaw);
        if (Number.isFinite(rem) && rem <= 2 && rem >= 0) {
          rows.push({
            id: e.id || '',
            courseId: e.course_id || '',
            title: e.course_label || e.course_name || e.title || 'คอร์สเรียนปัจจุบัน',
            tutor: e.tutor_name || e.teacher || '',
            remaining: rem
          });
        }
      }
    } catch {}

    let box = document.getElementById('renewalNudge30');
    if (!rows.length) {
      if (box) box.hidden = true;
      return;
    }

    if (!box) {
      box = document.createElement('section');
      box.id = 'renewalNudge30';
      box.className = 'rn30-card';
      dash.prepend(box);
    }
    box.hidden = false;

    const first = rows[0];
    const rw = Array.isArray(availRewards) && availRewards.length ? availRewards[0] : null;
    const renewUrl = new URL('enroll.html', location.href);
    renewUrl.searchParams.set('source', 'bioare');
    renewUrl.searchParams.set('returning', '1');
    renewUrl.searchParams.set('action', 'renew');
    if (first.courseId) renewUrl.searchParams.set('course', first.courseId);
    if (rw?.code) renewUrl.searchParams.set('reward', rw.code);

    const remLabel = first.remaining <= 0 ? 'ชั่วโมงเรียนครบแล้ว' : `เหลืออีก ${first.remaining} ชั่วโมง`;

    box.innerHTML = `
      <div class="rn30-left">
        <div class="rn30-pills">
          <span class="rn30-pill warn"><i class="fa-solid fa-hourglass-half"></i> ${esc(remLabel)}</span>
          ${rw ? `<span class="rn30-pill gift"><i class="fa-solid fa-gift"></i> มีสิทธิ์ลด ${esc(rw.discount_percent || 40)}% (${esc(rw.code)})</span>` : ''}
        </div>
        <h3>ต่อคอร์ส “${esc(first.title)}” เพื่อเรียนต่อเนื่องไม่สะดุด</h3>
        <p>${first.tutor ? `กับ ${esc(first.tutor)} · ` : ''}${rw ? 'กดต่อคอร์สตอนนี้ ระบบจะใส่โค้ดส่วนลดเชิญเพื่อน 40% ให้อัตโนมัติเลยครับ' : 'ดึงข้อมูลเดิมและคอร์สปัจจุบันให้ครบ ต่อคอร์สเสร็จใน 2 คลิก'}</p>
      </div>
      <div class="rn30-actions">
        <a class="ref30-btn-primary" href="${renewUrl.href}">ต่อคอร์สเดิมใน 2 คลิก →</a>
      </div>
    `;
  }

  async function renderReferralCard() {
    if (!document.body.classList.contains('signed')) return;
    const db = window.AreWarinAPI?.sb;
    if (!db) return;

    const dash = document.getElementById('dashboard');
    const anchor = dash || document.getElementById('resources');
    if (!anchor) return;

    let sec = document.getElementById('referralHub30');
    if (!sec) {
      sec = document.createElement('section');
      sec.id = 'referralHub30';
      sec.className = 'ref30-card';
      if (dash) dash.prepend(sec);
      else anchor.before(sec);
    }

    let ownerName = '';
    try {
      const { data: uData } = await db.auth.getUser();
      const meta = uData?.user?.user_metadata || {};
      const myNameTxt = (document.getElementById('myName')?.textContent || '').replace(/^สวัสดี\s*|^ห้องเรียนของ\s*/i, '').trim();
      const holderTxt = (document.getElementById('holder')?.textContent || '').trim();
      const safeHolder = holderTxt && holderTxt !== 'น้องไมโท' ? holderTxt : '';
      ownerName = (meta.card_name || meta.full_name || safeHolder || myNameTxt || '').trim();
    } catch {}

    let st = null;
    try {
      const { data, error } = await db.rpc('bioare_referral_status30', { p_owner_name: ownerName || null });
      if (!error && data && data.code) st = data;
    } catch {}

    if (!st) {
      sec.hidden = true;
      await mountLowHoursNudge(db, []);
      return;
    }

    sec.hidden = false;
    const total = Number(st.total_invited || 0);
    const target = Number(st.target || 5);
    const avail = Array.isArray(st.available_rewards) ? st.available_rewards : [];
    const friends = Array.isArray(st.friends) ? st.friends : [];
    const inCycle = total > 0 && total % target === 0 && avail.length > 0 ? target : total % target;
    const pct = Math.min(100, Math.round((inCycle / target) * 100));
    const left = Math.max(0, target - inCycle);
    const inviteUrl = new URL('index.html?ref=' + encodeURIComponent(st.code), location.href).href;

    const dotsHtml = Array.from({ length: target }, (_, i) => {
      const done = i < inCycle;
      const isLast = i === target - 1;
      return `<div class="ref30-step ${done ? 'done' : ''} ${isLast ? 'gift' : ''}">
        <span>${done ? '<i class="fa-solid fa-check"></i>' : isLast ? '40%' : i + 1}</span>
        <small>${isLast ? 'ลด 40%' : 'คนที่ ' + (i + 1)}</small>
      </div>`;
    }).join('');

    const rewardsHtml = avail.length
      ? avail
          .map((rw) => {
            const enrollUrl = `enroll.html?source=bioare&returning=1&action=add&reward=${encodeURIComponent(rw.code)}`;
            return `<div class="ref30-reward-box">
              <div class="ref30-reward-badge"><i class="fa-solid fa-gift"></i> ปลดล็อกแล้ว · ส่วนลด ${esc(rw.discount_percent || 40)}% คอร์สถัดไป</div>
              <div class="ref30-reward-row">
                <div>
                  <span class="ref30-reward-lbl">โค้ดส่วนลดสำหรับนักเรียนเก่า</span>
                  <strong class="ref30-reward-code">${esc(rw.code)}</strong>
                </div>
                <div class="ref30-reward-actions">
                  <button type="button" class="ref30-btn-soft" data-ref-copy="${esc(rw.code)}"><i class="fa-regular fa-copy"></i> คัดลอก</button>
                  <a class="ref30-btn-primary" href="${enrollUrl}">ใช้ลด 40% คอร์สถัดไป →</a>
                </div>
              </div>
            </div>`;
          })
          .join('')
      : '';

    const friendsHtml = friends.length
      ? `<details class="ref30-friends">
          <summary><i class="fa-solid fa-user-group"></i> เพื่อนที่ใช้รหัสเชิญของคุณ (${friends.length} คน)</summary>
          <ul>${friends
            .slice(0, 12)
            .map((f) => `<li><span><i class="fa-solid fa-circle-check"></i> ${esc(f.name)}</span><small>ยืนยันแล้ว</small></li>`)
            .join('')}</ul>
        </details>`
      : '';

    sec.innerHTML = `
      <div class="ref30-head">
        <div class="ref30-head-copy">
          <span class="ref30-kicker"><i class="fa-solid fa-gift"></i> ชวนเพื่อนเรียน · ลด 40%</span>
          <h3 class="ref30-title">ชวนเพื่อนครบ 5 คน รับส่วนลด 40%</h3>
          <p class="ref30-sub">ส่งรหัสให้เพื่อนกรอกตอนสมัครเรียน ใช้ลดคอร์สถัดไปของนักเรียนเก่าได้ทันที</p>
        </div>
        <img class="ref30-mito" src="../website/assets/welcome.webp" alt="น้อง Mito">
      </div>

      <div class="ref30-ticket">
        <div class="ref30-ticket-code">
          <span class="ref30-code-label">รหัสเชิญเพื่อนของคุณ</span>
          <strong class="ref30-code-val">${esc(st.code)}</strong>
        </div>
        <div class="ref30-ticket-actions">
          <button type="button" class="ref30-btn-primary" data-ref-copy="${esc(st.code)}"><i class="fa-regular fa-copy"></i><span>คัดลอกโค้ด</span></button>
          <button type="button" class="ref30-btn-soft" data-ref-copy="${esc(inviteUrl)}"><i class="fa-solid fa-link"></i><span>แชร์ลิงก์</span></button>
          <button type="button" class="ref30-btn-soft" id="ref30SharePngBtn"><i class="fa-regular fa-image"></i><span>การ์ด PNG</span></button>
        </div>
      </div>

      <div class="ref30-progress-wrap">
        <div class="ref30-progress-top">
          <strong>ชวนแล้ว ${inCycle} / ${target} คน</strong>
          <span>${avail.length ? `พร้อมใช้ส่วนลด 40% (${avail.length} สิทธิ์) ✨` : `อีก ${left} คน รับส่วนลด 40%`}</span>
        </div>
        <div class="ref30-bar"><i style="width:${pct}%"></i></div>
        <div class="ref30-steps">${dotsHtml}</div>
      </div>

      ${rewardsHtml}
      ${friendsHtml}
    `;

    document.getElementById('ref30SharePngBtn')?.addEventListener('click', () => {
      openShareModal(st.code, st.owner_name || ownerName);
    });

    sec.querySelectorAll('[data-ref-copy]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const val = btn.dataset.refCopy || '';
        const orig = btn.innerHTML;
        try {
          await navigator.clipboard.writeText(val);
        } catch {
          const ta = document.createElement('textarea');
          ta.value = val;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          ta.remove();
        }
        btn.innerHTML = '<i class="fa-solid fa-check"></i><span>คัดลอกแล้ว</span>';
        setTimeout(() => {
          btn.innerHTML = orig;
        }, 1800);
      });
    });

    await mountLowHoursNudge(db, avail);
  }

  function watchSigned() {
    const check = () => {
      if (document.body.classList.contains('signed') && !mounted) {
        mounted = true;
        setTimeout(renderReferralCard, 120);
      } else if (!document.body.classList.contains('signed')) {
        mounted = false;
        const sec = document.getElementById('referralHub30');
        if (sec) sec.hidden = true;
        const rn = document.getElementById('renewalNudge30');
        if (rn) rn.hidden = true;
      }
    };
    new MutationObserver(check).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    window.addEventListener('load', () => setTimeout(check, 250));
    check();
  }

  watchSigned();
})();
