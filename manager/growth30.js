/* ==========================================================================
   BioAre 30.9 — Manager & Tutor Growth Hub
   - Manager: Referral & 40% Voucher Admin + Trial Bookings + Parent Progress Cards
   - Tutor Studio: Own Trial Bookings + Parent Progress Card Creator
   ========================================================================== */
(() => {
  'use strict';

  const esc = (v) =>
    String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const isTutorStudio = Boolean(window.BIOARE_TUTOR_STUDIO_MODE);
  const getDb = () => window.AreWarinAPI?.sb || window.sb || window.supabaseClient || null;

  let dlg = null;
  let activeTab = isTutorStudio ? 'trials' : 'referrals';
  let triggerBtn = null;

  const progressUrl = (token) => new URL('../progress/index.html?t=' + encodeURIComponent(token), location.href).href;

  function ensureDialog() {
    if (dlg) return dlg;
    dlg = document.createElement('dialog');
    dlg.id = 'bioareGrowthHub30';
    dlg.className = 'gr30-dlg';
    dlg.innerHTML = `
      <div class="gr30-shell">
        <div class="gr30-head">
          <div class="gr30-head-left">
            <img src="../website/assets/welcome.webp" alt="น้อง Mito">
            <div>
              <h2>${isTutorStudio ? 'คิวทดลองเรียน & การ์ดรายงานผลผู้ปกครอง' : 'BioAre Growth Hub · เชิญเพื่อน / ทดลองเรียน / การ์ดผู้ปกครอง'}</h2>
              <small>${isTutorStudio ? 'จัดการคิวทดลองเรียนของคุณ และออกการ์ดรายงานผลการเรียนส่งผู้ปกครอง' : 'ติดตามยอดเชิญเพื่อนลด 40%, อนุมัติคิวทดลองเรียน 15 นาที และสร้างการ์ดรายงานผลผู้ปกครอง'}</small>
            </div>
          </div>
          <button type="button" class="gr30-close" id="gr30CloseBtn" aria-label="ปิด">×</button>
        </div>
        <div class="gr30-tabs" id="gr30Tabs"></div>
        <div class="gr30-body" id="gr30Body"><div class="gr30-empty">กำลังโหลดข้อมูล…</div></div>
      </div>
    `;
    document.body.appendChild(dlg);
    dlg.querySelector('#gr30CloseBtn').onclick = () => dlg.close();
    dlg.onclick = (e) => {
      if (e.target === dlg) dlg.close();
    };
    return dlg;
  }

  function renderTabs() {
    const tabs = isTutorStudio
      ? [
          ['trials', '🗓️ คิวทดลองเรียนของฉัน'],
          ['progress', '📊 การ์ดรายงานผลผู้ปกครอง']
        ]
      : [
          ['referrals', '🎁 เชิญเพื่อน & โค้ดลด 40%'],
          ['trials', '🗓️ คิวทดลองเรียน / ปรึกษา 15 นาที'],
          ['progress', '📊 การ์ดรายงานผลผู้ปกครอง']
        ];
    const bar = dlg.querySelector('#gr30Tabs');
    bar.innerHTML = tabs
      .map(([id, label]) => `<button type="button" class="gr30-tab ${activeTab === id ? 'active' : ''}" data-gr-tab="${id}">${label}</button>`)
      .join('');
    bar.querySelectorAll('[data-gr-tab]').forEach((b) => {
      b.onclick = () => {
        activeTab = b.dataset.grTab;
        renderTabs();
        loadActiveTab();
      };
    });
  }

  async function copyText(txt, btn) {
    const orig = btn?.textContent;
    try {
      await navigator.clipboard.writeText(txt);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = txt;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    if (btn) {
      btn.textContent = '✓ คัดลอกแล้ว';
      setTimeout(() => (btn.textContent = orig), 1600);
    }
  }

  async function loadReferralsTab(body, db) {
    const { data, error } = await db.rpc('bioare_referral_admin30', { p: { op: 'list' } });
    if (error || !data) {
      body.innerHTML = `<div class="gr30-empty">โหลดข้อมูลเชิญเพื่อนไม่ได้ (${esc(error?.message || 'กรุณารัน PATCH-30.8 และ PATCH-30.9 ใน Supabase')})</div>`;
      return;
    }
    const s = data.summary || {};
    const leaders = Array.isArray(data.leaders) ? data.leaders : [];
    const referrals = Array.isArray(data.referrals) ? data.referrals : [];
    const rewards = Array.isArray(data.rewards) ? data.rewards : [];

    body.innerHTML = `
      <div class="gr30-kpis">
        <div class="gr30-kpi"><span>ผู้มีรหัสเชิญทั้งหมด</span><strong>${s.total_codes ?? 0}</strong></div>
        <div class="gr30-kpi"><span>เพื่อนที่ถูกเชิญสำเร็จ</span><strong>${s.total_referrals ?? 0}</strong></div>
        <div class="gr30-kpi"><span>โค้ด 40% พร้อมใช้งาน</span><strong style="color:#12856d">${s.available_rewards ?? 0}</strong></div>
        <div class="gr30-kpi"><span>โค้ด 40% ที่ใช้แล้ว</span><strong style="color:#6450c8">${s.redeemed_rewards ?? 0}</strong></div>
      </div>

      <section class="gr30-panel">
        <h3><span>🏆 อันดับนักเรียนที่ชวนเพื่อน</span><small style="font-size:12px;color:#847ca3">ครบ 5 คน = ออกโค้ดลด 40% อัตโนมัติ</small></h3>
        <div class="gr30-list">
          ${leaders.length
            ? leaders
                .map(
                  (l) => `
              <div class="gr30-row">
                <div class="gr30-row-main">
                  <strong>${esc(l.owner_name)} <span class="gr30-code">${esc(l.code)}</span></strong>
                  <small>ชวนแล้ว <b>${l.invited_count} / 5 คน</b> · โค้ด 40% พร้อมใช้: ${l.available_rewards} · ใช้แล้ว: ${l.redeemed_rewards}</small>
                </div>
                <div class="gr30-btns">
                  <button type="button" class="gr30-btn primary" data-grant-rw="${esc(l.user_id)}">+ ออกสิทธิ์ลด 40%</button>
                </div>
              </div>`
                )
                .join('')
            : '<div class="gr30-empty">ยังไม่มีนักเรียนสร้างรหัสเชิญในระบบ</div>'}
        </div>
      </section>

      <section class="gr30-panel">
        <h3><span>🎟️ โค้ดส่วนลด 40% ทั้งหมด (${rewards.length})</span></h3>
        <div class="gr30-list">
          ${rewards.length
            ? rewards
                .map(
                  (rw) => `
              <div class="gr30-row">
                <div class="gr30-row-main">
                  <strong><span class="gr30-code">${esc(rw.reward_code)}</span> · ลด ${rw.discount_percent}% (${esc(rw.owner_name)})</strong>
                  <small>รอบที่ ${rw.cycle_number} · สถานะ: <span class="gr30-pill ${rw.status === 'available' ? 'ok' : 'muted'}">${rw.status === 'available' ? 'พร้อมใช้' : 'ใช้แล้ว / ปิดสิทธิ์'}</span></small>
                </div>
                <div class="gr30-btns">
                  ${rw.status === 'available'
                    ? `<button type="button" class="gr30-btn danger" data-rw-op="revoke_reward" data-rw-id="${esc(rw.id)}">ปิดสิทธิ์</button>`
                    : `<button type="button" class="gr30-btn mint" data-rw-op="reset_reward" data-rw-id="${esc(rw.id)}">เปิดใช้ใหม่</button>`}
                </div>
              </div>`
                )
                .join('')
            : '<div class="gr30-empty">ยังไม่มีโค้ดส่วนลด 40% ที่ถูกปลดล็อก</div>'}
        </div>
      </section>

      <section class="gr30-panel">
        <h3><span>👥 ประวัติการกรอกรหัสเชิญล่าสุด (${referrals.length})</span></h3>
        <div class="gr30-list">
          ${referrals.length
            ? referrals
                .map(
                  (r) => `
              <div class="gr30-row">
                <div class="gr30-row-main">
                  <strong>${esc(r.referee_name)} ← ใช้รหัส <span class="gr30-code">${esc(r.code_used)}</span> ของ ${esc(r.referrer_name)}</strong>
                  <small>สถานะ: <span class="gr30-pill ${r.status === 'cancelled' ? 'err' : 'ok'}">${r.status === 'cancelled' ? 'ยกเลิกแล้ว' : 'นับสิทธิ์แล้ว'}</span></small>
                </div>
                <div class="gr30-btns">
                  ${r.status === 'cancelled'
                    ? `<button type="button" class="gr30-btn mint" data-ref-op="restore_referral" data-ref-id="${esc(r.id)}">กู้คืนสิทธิ์</button>`
                    : `<button type="button" class="gr30-btn danger" data-ref-op="cancel_referral" data-ref-id="${esc(r.id)}">ยกเลิกสิทธิ์</button>`}
                </div>
              </div>`
                )
                .join('')
            : '<div class="gr30-empty">ยังไม่มีประวัติการใช้รหัสเชิญ</div>'}
        </div>
      </section>
    `;

    body.querySelectorAll('[data-grant-rw]').forEach((b) => {
      b.onclick = async () => {
        b.disabled = true;
        await db.rpc('bioare_referral_admin30', { p: { op: 'grant_reward', user_id: b.dataset.grantRw } });
        loadActiveTab();
      };
    });
    body.querySelectorAll('[data-rw-op]').forEach((b) => {
      b.onclick = async () => {
        b.disabled = true;
        await db.rpc('bioare_referral_admin30', { p: { op: b.dataset.rwOp, id: b.dataset.rwId } });
        loadActiveTab();
      };
    });
    body.querySelectorAll('[data-ref-op]').forEach((b) => {
      b.onclick = async () => {
        b.disabled = true;
        await db.rpc('bioare_referral_admin30', { p: { op: b.dataset.refOp, id: b.dataset.refId } });
        loadActiveTab();
      };
    });
  }

  async function loadTrialsTab(body, db) {
    const { data, error } = await db.rpc('bioare_trial_list30');
    if (error) {
      body.innerHTML = `<div class="gr30-empty">โหลดคิวทดลองเรียนไม่ได้ (${esc(error.message)})</div>`;
      return;
    }
    const rows = Array.isArray(data) ? data : [];
    const statusMap = {
      pending: ['warn', 'รอยืนยันคิว'],
      confirmed: ['ok', 'ยืนยันแล้ว'],
      completed: ['muted', 'เสร็จสิ้น'],
      cancelled: ['err', 'ยกเลิก']
    };

    body.innerHTML = `
      <section class="gr30-panel">
        <h3>
          <span>🗓️ คิวทดลองเรียน & ปรึกษาแผนการเรียน 15 นาที (${rows.length})</span>
          <a class="gr30-btn" href="../trial/index.html" target="_blank" rel="noopener">เปิดหน้าจอง ↗</a>
        </h3>
        <div class="gr30-list">
          ${rows.length
            ? rows
                .map((r) => {
                  const [cls, txt] = statusMap[r.status] || ['muted', r.status];
                  return `
              <div class="gr30-row">
                <div class="gr30-row-main">
                  <strong>
                    <span class="gr30-code">${esc(r.booking_code)}</span>
                    ${esc(r.student_name)}${r.nickname ? ` (${esc(r.nickname)})` : ''}
                    <span class="gr30-pill ${cls}">${txt}</span>
                  </strong>
                  <small>
                    ${r.booking_type === 'trial' ? '🎓 ทดลองเรียน 20 นาที' : '💬 ปรึกษา 15 นาที'} · ติวเตอร์: <b>${esc(r.tutor_name)}</b> (${esc(r.subject)})<br>
                    📅 ${esc(r.preferred_day)} · ${esc(r.preferred_time)} · 📞 ${esc(r.phone)}${r.grade ? ` · ${esc(r.grade)}` : ''}${r.goal_note ? `<br>เป้าหมาย: ${esc(r.goal_note)}` : ''}
                  </small>
                </div>
                <div class="gr30-btns">
                  ${r.status === 'pending' ? `<button type="button" class="gr30-btn mint" data-tr-st="confirmed" data-tr-id="${esc(r.id)}">ยืนยันคิว</button>` : ''}
                  ${r.status === 'confirmed' ? `<button type="button" class="gr30-btn primary" data-tr-st="completed" data-tr-id="${esc(r.id)}">เสร็จสิ้น</button>` : ''}
                  ${r.status !== 'cancelled' && r.status !== 'completed' ? `<button type="button" class="gr30-btn danger" data-tr-st="cancelled" data-tr-id="${esc(r.id)}">ยกเลิก</button>` : ''}
                </div>
              </div>`;
                })
                .join('')
            : '<div class="gr30-empty">ยังไม่มีรายการจองทดลองเรียนหรือปรึกษา 15 นาที</div>'}
        </div>
      </section>
    `;

    body.querySelectorAll('[data-tr-st]').forEach((b) => {
      b.onclick = async () => {
        b.disabled = true;
        await db.rpc('bioare_trial_update30', { p: { id: b.dataset.trId, status: b.dataset.trSt } });
        loadActiveTab();
      };
    });
  }

  async function loadProgressTab(body, db) {
    const { data } = await db.rpc('bioare_progress_reports_list30', { p_limit: 25 }).then((r) => r, () => ({ data: [] }));
    const rows = Array.isArray(data) ? data : [];
    const thisMonth = new Date().toLocaleDateString('th-TH', { month: 'long', year: 'numeric' });

    body.innerHTML = `
      <section class="gr30-panel">
        <h3><span>📊 สร้างการ์ดรายงานผลการเรียนส่งผู้ปกครอง</span></h3>
        <form id="gr30ProgForm" class="gr30-form">
          <label>ชื่อนักเรียน *<input name="student_name" required placeholder="เช่น น้องมายด์ · ม.5"></label>
          <label>คอร์สเรียน *<input name="course_name" required placeholder="เช่น ชีววิทยา ม.ปลาย"></label>
          <label>ชื่อผู้สอน<input name="tutor_name" placeholder="เว้นว่างเพื่อใช้ชื่อผู้สอนปัจจุบัน"></label>
          <label>รอบรายงาน<input name="period_label" value="${esc(thisMonth)}"></label>
          <label>เรียนไปแล้ว (ชั่วโมง)<input name="hours_completed" type="number" step="0.5" min="0" value="12"></label>
          <label>ชั่วโมงคงเหลือ<input name="hours_remaining" type="number" step="0.5" min="0" value="2"></label>
          <label>การเข้าเรียน (%)<input name="attendance_rate" type="number" min="0" max="100" value="100"></label>
          <label>หัวข้อที่เรียนล่าสุด<input name="recent_topic" placeholder="เช่น พันธุศาสตร์และการถ่ายทอดลักษณะ"></label>
          <label class="full">จุดเด่นและพัฒนาการของน้อง<input name="strengths" placeholder="เช่น ทำโจทย์วิเคราะห์เร็วขึ้น เข้าใจแผนภาพได้ดีมาก"></label>
          <label class="full">แผนการเรียนถัดไป<input name="next_plan" placeholder="เช่น ตะลุยข้อสอบ A-Level ย้อนหลัง 5 พ.ศ."></label>
          <label class="full">ข้อความถึงผู้ปกครอง<textarea name="tutor_note" placeholder="เช่น น้องตั้งใจเรียนและถามคำถามดีมากครับ แนะนำต่อคอร์สตะลุยโจทย์ได้เลย"></textarea></label>
          <div class="full" style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
            <button type="submit" class="gr30-btn primary" style="padding:10px 18px;font-size:13.5px">สร้างการ์ดรายงานผลผู้ปกครอง →</button>
            <span id="gr30ProgMsg" style="font-size:12.5px;color:#c5335c;font-weight:650"></span>
          </div>
        </form>
        <div id="gr30ProgCreated" hidden></div>
      </section>

      <section class="gr30-panel">
        <h3><span>🗂️ การ์ดรายงานผลที่ออกล่าสุด (${rows.length})</span></h3>
        <div class="gr30-list">
          ${rows.length
            ? rows
                .map((r) => {
                  const link = progressUrl(r.token);
                  return `
              <div class="gr30-row">
                <div class="gr30-row-main">
                  <strong>${esc(r.student_name)} · ${esc(r.course_name)} <span class="gr30-code">${esc(r.token)}</span></strong>
                  <small>${esc(r.tutor_name)} · ${esc(r.period_label || '')} · เรียนแล้ว ${r.hours_completed} ชม. / เหลือ ${r.hours_remaining} ชม.</small>
                </div>
                <div class="gr30-btns">
                  <button type="button" class="gr30-btn" data-copy-pr="${esc(link)}">คัดลอกลิงก์</button>
                  <a class="gr30-btn primary" href="${esc(link)}" target="_blank" rel="noopener">เปิดการ์ด ↗</a>
                </div>
              </div>`;
                })
                .join('')
            : '<div class="gr30-empty">ยังไม่มีการ์ดรายงานผลที่สร้างไว้</div>'}
        </div>
      </section>
    `;

    body.querySelectorAll('[data-copy-pr]').forEach((b) => {
      b.onclick = () => copyText(b.dataset.copyPr, b);
    });

    const form = body.querySelector('#gr30ProgForm');
    form?.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const msg = body.querySelector('#gr30ProgMsg');
      const out = body.querySelector('#gr30ProgCreated');
      msg.textContent = '';
      const fd = new FormData(form);
      const payload = Object.fromEntries(fd.entries());
      try {
        const { data: res, error } = await db.rpc('bioare_progress_report_create30', { p: payload });
        if (error || !res?.ok) throw Error(error?.message || 'สร้างการ์ดไม่สำเร็จ');
        const link = progressUrl(res.token);
        out.hidden = false;
        out.className = 'gr30-result-link';
        out.innerHTML = `
          <div><strong>✓ สร้างการ์ดสำเร็จ (${esc(res.token)})</strong> · ส่งลิงก์นี้ให้ผู้ปกครองหรือกดเปิดเพื่อโหลดเป็นรูป PNG ได้เลย</div>
          <div class="gr30-btns">
            <button type="button" class="gr30-btn mint" id="gr30CopyNewPr">คัดลอกลิงก์ส่ง LINE</button>
            <a class="gr30-btn primary" href="${esc(link)}" target="_blank" rel="noopener">เปิดดู & โหลด PNG ↗</a>
          </div>
        `;
        body.querySelector('#gr30CopyNewPr').onclick = (e) => copyText(link, e.currentTarget);
      } catch (err) {
        msg.textContent = err?.message || 'สร้างการ์ดไม่สำเร็จ';
      }
    });
  }

  async function loadActiveTab() {
    const body = dlg.querySelector('#gr30Body');
    const db = getDb();
    if (!db) {
      body.innerHTML = '<div class="gr30-empty">กรุณาเข้าสู่ระบบก่อนใช้งานครับ</div>';
      return;
    }
    body.innerHTML = '<div class="gr30-empty">กำลังโหลดข้อมูล…</div>';
    if (activeTab === 'referrals' && !isTutorStudio) return loadReferralsTab(body, db);
    if (activeTab === 'trials') return loadTrialsTab(body, db);
    return loadProgressTab(body, db);
  }

  function openHub(tab) {
    if (tab) activeTab = tab;
    ensureDialog();
    renderTabs();
    if (!dlg.open) dlg.showModal();
    loadActiveTab();
  }

  function mountButton() {
    if (triggerBtn && triggerBtn.isConnected) return;
    if (isTutorStudio) {
      // If Tutor Studio uses the clean 1-row topbar menu, bind the menu item directly!
      const menuItem = document.getElementById('s29MenuGrowthBtn');
      if (menuItem) {
        triggerBtn = menuItem;
        menuItem.onclick = () => {
          const pop = document.getElementById('s29MenuPop');
          if (pop) pop.hidden = true;
          openHub('trials');
        };
        return;
      }
      const actions = document.querySelector('.s29-topbar-actions');
      if (!actions) return;
      triggerBtn = document.createElement('button');
      triggerBtn.type = 'button';
      triggerBtn.id = 'gr30OpenBtn';
      triggerBtn.className = 'gr30-trigger';
      triggerBtn.innerHTML = '📊 รายงานผู้ปกครอง &amp; คิวทดลอง';
      triggerBtn.onclick = () => openHub('trials');
      actions.prepend(triggerBtn);
    } else {
      // Manager: place neatly right next to "คอร์สและครู" button or topbar actions
      const courseBtn = Array.from(document.querySelectorAll('header button, .topbar button, nav button, button')).find((b) =>
        /คอร์สและครู/.test(b.textContent || '')
      );
      const targetParent = courseBtn?.parentElement || document.querySelector('header, .topbar');
      if (!targetParent) return;
      triggerBtn = document.createElement('button');
      triggerBtn.type = 'button';
      triggerBtn.id = 'gr30OpenBtn';
      triggerBtn.className = 'gr30-trigger';
      triggerBtn.innerHTML = '🎁 เชิญเพื่อน &amp; คิวทดลอง';
      triggerBtn.onclick = () => openHub('referrals');
      if (courseBtn) courseBtn.before(triggerBtn);
      else targetParent.appendChild(triggerBtn);
    }
  }

  window.BioGrowth30 = { open: openHub };
  window.addEventListener('DOMContentLoaded', () => {
    setTimeout(mountButton, 400);
    setTimeout(mountButton, 1500);
  });
})();
