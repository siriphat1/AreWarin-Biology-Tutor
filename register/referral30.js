/* ==========================================================================
   BioAre 30.8 — Student Referral Hub (ชวนเพื่อนครบ 5 คน รับส่วนลด 40% คอร์สถัดไป)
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

  async function renderReferralCard() {
    if (!document.body.classList.contains('signed')) return;
    const db = window.AreWarinAPI?.sb;
    if (!db) return;

    const anchor = document.getElementById('resources') || document.getElementById('dashboard');
    if (!anchor) return;

    let sec = document.getElementById('referralHub30');
    if (!sec) {
      sec = document.createElement('section');
      sec.id = 'referralHub30';
      sec.className = 'ref30-card';
      anchor.before(sec);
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
        <div>
          <span class="ref30-kicker"><i class="fa-solid fa-sparkles"></i> BIOARE FRIEND REWARD · ชวนเพื่อนเรียน</span>
          <h2>ชวนเพื่อนครบ 5 คน รับส่วนลด 40% คอร์สถัดไป</h2>
          <p>แชร์รหัสเชิญให้น้องหรือเพื่อนกรอกตอนสมัครเรียน ครบ 5 คนเมื่อไหร่ รับโค้ดลด 40% สำหรับลงคอร์สถัดไปของนักเรียนเก่าทันที</p>
        </div>
        <img class="ref30-mito" src="../website/assets/welcome.webp" alt="น้อง Mito">
      </div>

      <div class="ref30-code-panel">
        <div>
          <span class="ref30-code-label">รหัสเชิญเพื่อนของคุณ</span>
          <strong class="ref30-code-val">${esc(st.code)}</strong>
        </div>
        <div class="ref30-code-btns">
          <button type="button" class="ref30-btn-primary" data-ref-copy="${esc(st.code)}"><i class="fa-regular fa-copy"></i> คัดลอกโค้ด</button>
          <button type="button" class="ref30-btn-soft" data-ref-copy="${esc(inviteUrl)}"><i class="fa-solid fa-link"></i> คัดลอกลิงก์ชวนเพื่อน</button>
        </div>
      </div>

      <div class="ref30-progress-wrap">
        <div class="ref30-progress-top">
          <strong>ความคืบหน้ารอบนี้: ${inCycle} / ${target} คน</strong>
          <span>${avail.length ? `มีสิทธิ์ส่วนลด 40% พร้อมใช้ ${avail.length} สิทธิ์ 🎉` : `ชวนเพิ่มอีก ${left} คน เพื่อรับส่วนลด 40%`}</span>
        </div>
        <div class="ref30-bar"><i style="width:${pct}%"></i></div>
        <div class="ref30-steps">${dotsHtml}</div>
      </div>

      ${rewardsHtml}
      ${friendsHtml}
    `;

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
        btn.innerHTML = '<i class="fa-solid fa-check"></i> คัดลอกแล้ว!';
        setTimeout(() => {
          btn.innerHTML = orig;
        }, 1800);
      });
    });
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
      }
    };
    new MutationObserver(check).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    window.addEventListener('load', () => setTimeout(check, 250));
    check();
  }

  watchSigned();
})();
