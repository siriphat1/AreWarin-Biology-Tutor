/* BioAre 19.2 — Unified Single-App Manager Controller
 * Merges Student 360° + Legacy Intake + Members/Carry17 + Student Services into ONE Student Hub,
 * merges Finance Aging + Payment Verification into ONE Finance Hub,
 * and embeds Operations Center action strip right inside Dashboard — zero separate websites needed!
 */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const nav = (sec) => document.querySelector(`.nav[data-section="${sec}"]`)?.click();
  const money = (v) =>
    new Intl.NumberFormat('th-TH', { style: 'currency', currency: 'THB', maximumFractionDigits: 0 }).format(Number(v || 0));

  const STUDENT_HUB_TABS = [
    { key: 'student360', label: 'Student 360° & ฐานนักเรียน', icon: 'fa-address-card' },
    { key: 'legacyintake', label: 'นักเรียนเก่าที่กรอกเข้ามา', icon: 'fa-user-check', badgeId: 'legacyIntakeNavBadge' },
    { key: 'members', label: 'บัญชีสมาชิก & ยกยอดคอร์ส', icon: 'fa-id-badge' },
    { key: 'studentservices', label: 'คำขอจากนักเรียน', icon: 'fa-user-gear', badgeId: 'v24ServiceBadge' }
  ];

  function renderStudentHubBars() {
    for (const tab of STUDENT_HUB_TABS) {
      const sec = $('section-' + tab.key);
      if (!sec) continue;
      let bar = sec.querySelector('.bio-hub-tabs[data-hub="students"]');
      if (!bar) {
        bar = document.createElement('div');
        bar.className = 'bio-hub-tabs';
        bar.dataset.hub = 'students';
        sec.prepend(bar);
      }
      bar.replaceChildren();
      for (const item of STUDENT_HUB_TABS) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'bio-hub-tab' + (item.key === tab.key ? ' active' : '');
        b.innerHTML = `<i class="fas ${item.icon}"></i><span>${item.label}</span>`;
        if (item.badgeId) {
          const srcBadge = $(item.badgeId);
          const count = Number(srcBadge?.textContent || 0);
          if (count > 0) {
            const em = document.createElement('span');
            em.className = 'bio-hub-badge';
            em.textContent = String(count);
            b.append(em);
          }
        }
        b.onclick = () => nav(item.key);
        bar.append(b);
      }
    }

    // Replace external "../legacy-students/index.html" button inside section-legacyintake with internal Student 360° switch
    const legacySec = $('section-legacyintake');
    if (legacySec) {
      legacySec.querySelectorAll('a[href="../legacy-students/index.html"]').forEach((a) => {
        a.href = '#student360';
        a.onclick = (e) => {
          e.preventDefault();
          nav('student360');
        };
      });
    }
  }

  function renderFinanceHubSummary(aging = {}) {
    const sec = $('section-payments');
    if (!sec) return;
    let host = $('bioUnifiedFinanceStrip');
    if (!host) {
      host = document.createElement('div');
      host.id = 'bioUnifiedFinanceStrip';
      const head = sec.querySelector('.page-head');
      if (head) head.after(host);
      else sec.prepend(host);
    }
    host.innerHTML = `
      <div class="bio-unified-strip">
        <button type="button" class="bio-unified-kpi emerald" data-fin-go="payments">
          <span class="ico"><i class="fas fa-circle-check"></i></span>
          <div><small>รับชำระ 30 วันล่าสุด</small><b>${money(aging.paid_30d)}</b></div>
        </button>
        <button type="button" class="bio-unified-kpi amber" data-fin-go="payments">
          <span class="ico"><i class="fas fa-hourglass-half"></i></span>
          <div><small>ค้างชำระ 1–7 วัน (${aging.pending_count || 0} รายการ)</small><b>${money(aging.current)}</b></div>
        </button>
        <button type="button" class="bio-unified-kpi rose" data-fin-go="payments">
          <span class="ico"><i class="fas fa-bell"></i></span>
          <div><small>ค้างชำระ 8–30 วัน</small><b>${money(aging.d8_30)}</b></div>
        </button>
        <button type="button" class="bio-unified-kpi rose" data-fin-go="payments">
          <span class="ico"><i class="fas fa-triangle-exclamation"></i></span>
          <div><small>ค้างเกิน 30 วัน</small><b>${money(aging.over30)}</b></div>
        </button>
      </div>
      <div class="bio-fin-quickbar">
        <div style="font-size:13px;font-weight:700;color:#4a3586">💰 ศูนย์การเงินรวมในที่เดียว — ตรวจสลิป ดูยอดค้าง ตั้งราคา โปรโมชั่น และใบเสร็จได้ทันที</div>
        <div class="links">
          <button type="button" data-fin-go="enrollments">📋 ใบสมัคร &amp; เปิดคอร์ส</button>
          <button type="button" data-fin-go="prices">🏷 ราคาคอร์ส</button>
          <button type="button" data-fin-go="promotions">🎟 โปรโมชั่น</button>
          <button type="button" data-fin-go="receipt">🧾 ตั้งค่าใบเสร็จ</button>
        </div>
      </div>`;
    host.querySelectorAll('[data-fin-go]').forEach((b) => (b.onclick = () => nav(b.dataset.finGo)));
  }

  function renderDashboardOpsStrip(action = {}, studentsCount = 0) {
    const dash = $('section-dashboard');
    if (!dash) return;
    let strip = $('bioDashboardOpsStrip');
    if (!strip) {
      strip = document.createElement('div');
      strip.id = 'bioDashboardOpsStrip';
      const anchor = dash.querySelector('.bd-desk') || dash.firstElementChild;
      if (anchor) anchor.after(strip);
      else dash.prepend(strip);
    }
    const legacyPending = Number($('legacyIntakeNavBadge')?.textContent || 0);
    strip.innerHTML = `
      <div class="bio-unified-strip" style="margin-top:16px">
        <button type="button" class="bio-unified-kpi sky" data-ops-go="student360">
          <span class="ico"><i class="fas fa-user-graduate"></i></span>
          <div><small>นักเรียนทั้งหมด (360°)</small><b>${studentsCount || action.active_students || 0} คน</b></div>
        </button>
        <button type="button" class="bio-unified-kpi amber" data-ops-go="legacyintake">
          <span class="ico"><i class="fas fa-user-check"></i></span>
          <div><small>นักเรียนเก่ารอตรวจ</small><b>${legacyPending} คน</b></div>
        </button>
        <button type="button" class="bio-unified-kpi emerald" data-ops-go="classtime">
          <span class="ico"><i class="fas fa-hourglass-half"></i></span>
          <div><small>ใกล้หมดชั่วโมงเรียน</small><b>${action.low_hours || 0} คน</b></div>
        </button>
        <button type="button" class="bio-unified-kpi rose" data-ops-go="v17control">
          <span class="ico"><i class="fas fa-bolt"></i></span>
          <div><small>ขอเลื่อน / Ticket / การบ้าน</small><b>${(action.pending_reschedules || 0) + (action.open_tickets || 0) + (action.homework_to_grade || 0)} รายการ</b></div>
        </button>
        <button type="button" class="bio-unified-kpi" id="bioOpsHolidayBtn" style="background:linear-gradient(135deg,#e4f8fa,#f0fcfe);border-color:#b7e5ec">
          <span class="ico" style="background:#136578;color:#fff"><i class="fas fa-calendar-xmark"></i></span>
          <div><small style="color:#136578">วันหยุด &amp; แจ้ง LINE</small><b style="color:#136578">ตั้งประกาศวันหยุด →</b></div>
        </button>
      </div>`;
    strip.querySelectorAll('[data-ops-go]').forEach((b) => (b.onclick = () => nav(b.dataset.opsGo)));
    const hBtn = strip.querySelector('#bioOpsHolidayBtn');
    if (hBtn) hBtn.onclick = () => window.openHolidayStudio?.();
  }

  function refreshAll(detail = {}) {
    renderStudentHubBars();
    const st = detail.action ? detail : window.BioV17?.getState?.() || {};
    renderFinanceHubSummary(st.aging || {});
    renderDashboardOpsStrip(st.action || {}, detail.studentsCount || st.students?.length || 0);
  }

  function boot() {
    refreshAll();
    window.addEventListener('bioare-v17-updated', (e) => refreshAll(e.detail || {}));
    // Keep student hub badges synchronized when legacy intake or services badges update
    for (const id of ['legacyIntakeNavBadge', 'v24ServiceBadge']) {
      const node = $(id);
      if (node) new MutationObserver(() => renderStudentHubBars()).observe(node, { childList: true, attributes: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
