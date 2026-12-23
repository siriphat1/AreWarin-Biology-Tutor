/* BioAre 19.2 — Unified Single-App Manager Controller
 * Merges Student 360° + Legacy Intake + Members/Carry17 + Student Services into ONE Student Hub,
 * merges Finance Aging + Payment Verification into ONE Finance Hub,
 * and embeds Operations Center action strip right inside Dashboard — zero separate websites needed!
 */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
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

  const DAY_TH = { 1: 'จ.', 2: 'อ.', 3: 'พ.', 4: 'พฤ.', 5: 'ศ.', 6: 'ส.', 7: 'อา.' };
  const WEBHOOK_URL = 'https://ihmiqtwclnqrezsnswfz.supabase.co/functions/v1/bioare-notify';

  async function renderLineGroupsPanel() {
    const gc = $('section-groupclasses');
    const db = window.AreWarinAPI?.sb;
    if (!gc || !db) return;
    let host = $('bioLineGroupBotPanel');
    if (!host) {
      host = document.createElement('div');
      host.id = 'bioLineGroupBotPanel';
      host.style.cssText = 'margin:0 0 16px;background:#fff;border:1.5px solid #dbe8ff;border-radius:20px;padding:16px 18px;box-shadow:0 8px 22px rgba(45,86,196,.06)';
      const head = gc.querySelector('.page-head') || gc.firstElementChild;
      if (head) head.after(host);
      else gc.prepend(host);
    }

    const { data, error } = await db.rpc('bioare_manager_line_groups20');
    const groups = Array.isArray(data?.groups) ? data.groups : Array.isArray(data) ? data : [];
    const classes = Array.isArray(data?.classes) ? data.classes : [];

    const clsLabel = (c) => {
      const sch = Array.isArray(c.schedules) && c.schedules.length
        ? ' · ' + c.schedules.map((s) => `${DAY_TH[s.weekday] || ''} ${s.start_time}`).join(', ')
        : '';
      return `${c.name}${c.group_code ? ` (${c.group_code})` : ''}${sch}`;
    };

    host.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:10px">
        <div>
          <b style="font-size:15px;color:#273469">🤖 บอทกลุ่ม LINE — แจ้งเตือนคลาสกลุ่มก่อนเริ่มเรียน 30 นาทีอัตโนมัติ</b>
          <div style="font-size:12px;color:#5a658f;margin-top:2px">เชิญบอท LINE OA เข้ากลุ่มเรียน (หรือพิมพ์ <code>เช็กกลุ่ม</code> ในกลุ่ม) → กลุ่มจะขึ้นด้านล่างอัตโนมัติ → ผูกกับคลาสกลุ่มได้เลย (งดส่งอัตโนมัติในวันหยุด)</div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" id="bioCopyWebhookBtn" style="border:1px solid #c7d7fc;background:#eef4ff;color:#2d56c4;border-radius:10px;padding:6px 11px;font-weight:700;font-size:12px;cursor:pointer">📋 คัดลอก Webhook URL</button>
          <button type="button" id="bioReloadLineGroups" style="border:1px solid #dcd2f8;background:#f7f4ff;color:#5535b0;border-radius:10px;padding:6px 11px;font-weight:700;font-size:12px;cursor:pointer">↻ รีเฟรชกลุ่ม LINE</button>
        </div>
      </div>
      ${
        error
          ? `<div style="font-size:12.5px;color:#746897">รัน <b>BIOARE_19.sql รุ่น 20.4</b> และ Deploy <b>bioare-notify</b> + ตั้ง <code>LINE_CHANNEL_SECRET</code> ใน Supabase เพื่อเปิดใช้บอทกลุ่ม LINE</div>`
          : groups.length
          ? `<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:12.5px">
              <thead><tr style="text-align:left;border-bottom:1px solid #e6eeff;color:#5a658f"><th style="padding:7px">กลุ่ม LINE</th><th style="padding:7px">ผูกกับคลาสกลุ่ม</th><th style="padding:7px">แจ้งเตือน 30 นาที</th><th style="padding:7px">จัดการ</th></tr></thead>
              <tbody>${groups
                .map((g) => {
                  const left = Boolean(g.left_at);
                  const opts = ['<option value="">— ยังไม่ผูกคลาส —</option>']
                    .concat(
                      classes.map(
                        (c) => `<option value="${esc(c.id)}" ${g.group_class_id === c.id ? 'selected' : ''}>${esc(clsLabel(c))}</option>`
                      )
                    )
                    .join('');
                  return `<tr data-lg-row="${esc(g.line_group_id)}" style="border-bottom:1px solid #f1f5ff;${left ? 'opacity:.55' : ''}">
                    <td style="padding:8px 7px"><b>${esc(g.group_name)}</b><div style="font-size:11px;color:#6c779e">${left ? 'บอทออกจากกลุ่มแล้ว' : g.source_type === 'room' ? 'ห้องแชตกลุ่ม' : 'กลุ่ม LINE ✓'}</div></td>
                    <td style="padding:8px 7px;min-width:220px"><select data-lg-class style="width:100%;padding:6px 9px;border-radius:9px;border:1px solid #d5dff7;background:#fbfdff;font-size:12px">${opts}</select></td>
                    <td style="padding:8px 7px"><label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;font-weight:700;color:#273469"><input type="checkbox" data-lg-on ${g.notify_enabled && !left ? 'checked' : ''} ${left ? 'disabled' : ''}> เปิดเตือน</label></td>
                    <td style="padding:8px 7px;white-space:nowrap">
                      <button type="button" data-lg-save="${esc(g.line_group_id)}" ${left ? 'disabled' : ''} style="border:0;background:#2d56c4;color:#fff;border-radius:8px;padding:5px 10px;font-size:11.5px;font-weight:700;cursor:pointer;margin-right:4px">💾 บันทึก</button>
                      <button type="button" data-lg-test="${esc(g.line_group_id)}" ${left ? 'disabled' : ''} style="border:1px solid #bbf7d0;background:#ecfdf5;color:#047857;border-radius:8px;padding:5px 10px;font-size:11.5px;font-weight:700;cursor:pointer">🧪 ทดสอบส่ง</button>
                    </td>
                  </tr>`;
                })
                .join('')}</tbody></table></div>`
          : `<div style="font-size:12.5px;color:#5a658f;background:#f5f8ff;border:1px dashed #c7d7fc;border-radius:12px;padding:10px 12px">ยังไม่พบกลุ่ม LINE ที่เชิญบอทเข้า — เปิด <b>Allow bot to join group chats</b> ใน LINE OA Manager, ตั้ง Webhook URL เป็น <code>${WEBHOOK_URL}</code> แล้วเชิญบอทเข้ากลุ่มเรียนได้เลยครับ</div>`
      }
      <div id="bioLineGroupStatus" role="status" style="margin-top:8px;font-size:12px;font-weight:700;color:#2d56c4"></div>
    `;

    host.querySelector('#bioReloadLineGroups').onclick = renderLineGroupsPanel;
    host.querySelector('#bioCopyWebhookBtn').onclick = async (ev) => {
      const b = ev.currentTarget;
      try {
        await navigator.clipboard.writeText(WEBHOOK_URL);
        b.textContent = '✓ คัดลอก Webhook แล้ว!';
        setTimeout(() => (b.textContent = '📋 คัดลอก Webhook URL'), 1800);
      } catch {
        prompt('Webhook URL สำหรับ LINE Developers:', WEBHOOK_URL);
      }
    };

    const statusEl = host.querySelector('#bioLineGroupStatus');
    host.querySelectorAll('[data-lg-save]').forEach((b) => {
      b.onclick = async () => {
        const gid = b.dataset.lgSave;
        const tr = b.closest('tr');
        const classId = tr.querySelector('[data-lg-class]')?.value || null;
        const on = Boolean(tr.querySelector('[data-lg-on]')?.checked);
        b.disabled = true;
        statusEl.textContent = 'กำลังบันทึกการผูกกลุ่ม LINE…';
        try {
          const { error: e } = await db.rpc('bioare_bind_line_group20', {
            p_line_group_id: gid,
            p_group_class_id: classId,
            p_notify_enabled: on
          });
          if (e) throw e;
          statusEl.style.color = '#097361';
          statusEl.textContent = '✓ บันทึกการผูกกลุ่ม LINE เรียบร้อยแล้ว! ระบบจะแจ้งเตือนก่อนเริ่มเรียน 30 นาทีอัตโนมัติ';
          await renderLineGroupsPanel();
        } catch (err) {
          statusEl.style.color = '#b91c1c';
          statusEl.textContent = 'บันทึกไม่สำเร็จ: ' + (err?.message || 'ลองใหม่อีกครั้ง');
          b.disabled = false;
        }
      };
    });

    host.querySelectorAll('[data-lg-test]').forEach((b) => {
      b.onclick = async () => {
        const gid = b.dataset.lgTest;
        const tr = b.closest('tr');
        const classId = tr.querySelector('[data-lg-class]')?.value || '';
        const cls = classes.find((c) => c.id === classId);
        const sch = cls?.schedules?.[0];
        b.disabled = true;
        statusEl.style.color = '#2d56c4';
        statusEl.textContent = 'กำลังส่งการ์ดทดสอบเตือนก่อนเรียน 30 นาทีเข้ากลุ่ม LINE…';
        try {
          const { data: res, error: err } = await db.functions.invoke('bioare-notify', {
            body: {
              action: 'test-group-push',
              lineGroupId: gid,
              className: cls?.name || 'คลาสกลุ่ม BioAre (ทดสอบ)',
              tutorName: cls?.tutor_name || 'พี่อาร์',
              mode: cls?.mode || 'online',
              location: cls?.location || '',
              startTime: sch?.start_time || '19:00',
              endTime: sch?.end_time || '21:00'
            }
          });
          if (err) {
            let m = err.message;
            try { const j = await err.context?.clone?.().json(); if (j?.message) m = j.message; } catch {}
            throw new Error(m);
          }
          if (!res?.ok) throw new Error(res?.message || res?.error || 'ส่งไม่สำเร็จ');
          statusEl.style.color = '#097361';
          statusEl.textContent = '✓ ส่งการ์ดเตือนคลาสกลุ่มทดสอบเข้ากลุ่ม LINE เรียบร้อยแล้ว!';
        } catch (err) {
          statusEl.style.color = '#b91c1c';
          statusEl.textContent = 'ส่งไม่สำเร็จ: ' + (err?.message || 'ตรวจการตั้งค่าบอท LINE');
        } finally {
          b.disabled = false;
        }
      };
    });
  }

  async function renderInstallmentsPanel() {
    const paySec = $('section-payments');
    const db = window.AreWarinAPI?.sb;
    if (!paySec || !db) return;
    let host = $('bioInstallmentsHub');
    if (!host) {
      host = document.createElement('div');
      host.id = 'bioInstallmentsHub';
      host.style.cssText = 'margin:14px 0 18px;background:#fff;border:1.5px solid #e4dbfa;border-radius:20px;padding:16px 18px;box-shadow:0 8px 22px rgba(72,50,136,.05)';
      const finHost = $('bioUnifiedFinanceStrip');
      if (finHost) finHost.after(host);
      else paySec.prepend(host);
    }
    const { data, error } = await db.rpc('bioare_manager_installments20');
    if (error || !Array.isArray(data)) {
      host.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><b style="color:#4a3586">📋 รายการแบ่งชำระคลาสกลุ่ม (2 งวด)</b></div><div style="font-size:12.5px;color:#746897;margin-top:6px">รัน BIOARE_19.sql รุ่น 20.4 เพื่อเปิดระบบติดตามและตรวจสลิปงวดที่ 2 อัตโนมัติ</div>`;
      return;
    }
    const pending2 = data.filter((x) => x.second_status === 'pending').length;
    const unpaid2 = data.filter((x) => ['unpaid', 'rejected'].includes(x.second_status)).length;
    host.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px">
        <div>
          <b style="font-size:15px;color:#2e2054">📋 แผนแบ่งชำระคลาสกลุ่ม (2 งวด · กำหนด % ตามคลาส)</b>
          <div style="font-size:12px;color:#6b5e94">ทั้งหมด ${data.length} รายการ · รอตรวจสลิปงวด 2: <b style="color:#b34633">${pending2}</b> · รอน้องโอนงวด 2: <b>${unpaid2}</b></div>
        </div>
        <div style="display:flex;gap:8px">
          <button type="button" id="bioReloadInst2" style="border:1px solid #dcd2f8;background:#f7f4ff;color:#5535b0;border-radius:10px;padding:6px 12px;font-weight:700;font-size:12px;cursor:pointer">↻ รีเฟรช</button>
        </div>
      </div>
      ${
        data.length
          ? `<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:12.5px">
              <thead><tr style="text-align:left;border-bottom:1px solid #ede7fb;color:#6b5e94"><th style="padding:7px">นักเรียน / คลาส</th><th style="padding:7px">งวด 1</th><th style="padding:7px">งวด 2</th><th style="padding:7px">กำหนดชำระงวด 2</th><th style="padding:7px">จัดการงวด 2</th></tr></thead>
              <tbody>${data
                .map((r) => {
                  const p1 = Math.max(1, Math.min(99, Math.round(Number(r.first_pct || 60))));
                  const p2 = 100 - p1;
                  const s2Label =
                    r.second_status === 'paid'
                      ? `<span style="color:#097361;font-weight:800">✓ ชำระครบ (${money(r.second_amount)})</span>`
                      : r.second_status === 'pending'
                      ? `<span style="color:#b45309;font-weight:800">⏳ แนบสลิปแล้ว (${p2}% · ${money(r.second_amount)})</span>`
                      : r.second_status === 'rejected'
                      ? `<span style="color:#b91c1c;font-weight:800">✕ สลิปไม่ผ่าน (${money(r.second_amount)})</span>`
                      : `<span style="color:#6b5e94">รอโอน ${p2}% (${money(r.second_amount)})</span>`;
                  return `<tr style="border-bottom:1px solid #f4effd">
                    <td style="padding:8px 7px"><b>${esc(r.fullname)}</b>${r.nickname ? ` (${esc(r.nickname)})` : ''}<div style="font-size:11px;color:#6b5e94">${esc(r.course_name)} · ${esc(r.receipt_no || '')}</div></td>
                    <td style="padding:8px 7px">${r.first_status === 'paid' ? `<b style="color:#097361">✓ ${p1}% (${money(r.first_amount)})</b>` : `<span>รอตรวจงวด 1 (${money(r.first_amount)})</span>`}</td>
                    <td style="padding:8px 7px">${s2Label}</td>
                    <td style="padding:8px 7px;white-space:nowrap;font-weight:700">${esc(r.second_due_date || '—')}</td>
                    <td style="padding:8px 7px;white-space:nowrap">
                      ${r.second_slip_path ? `<button type="button" data-inst-slip="${esc(r.second_slip_path)}" style="border:1px solid #dcd2f8;background:#fff;border-radius:8px;padding:4px 9px;font-size:11.5px;font-weight:700;cursor:pointer;margin-right:4px">ดูสลิป</button>` : ''}
                      ${r.second_status !== 'paid' ? `<button type="button" data-inst-remind="${esc(r.id)}" data-inst-who="${esc(r.fullname)}" style="border:1px solid #fde68a;background:#fffbeb;color:#b45309;border-radius:8px;padding:4px 9px;font-size:11.5px;font-weight:700;cursor:pointer;margin-right:4px" title="ส่งการ์ดแจ้งยอด + QR พร้อมเพย์เข้า LINE">🔔 เตือน LINE + QR</button>` : ''}
                      ${r.second_status !== 'paid' ? `<button type="button" data-inst-ok="${esc(r.id)}" data-inst-amt="${esc(r.second_amount)}" style="border:0;background:#097361;color:#fff;border-radius:8px;padding:5px 10px;font-size:11.5px;font-weight:700;cursor:pointer;margin-right:4px">✓ ยืนยันงวด 2</button>` : ''}
                      ${r.second_status === 'pending' ? `<button type="button" data-inst-no="${esc(r.id)}" style="border:1px solid #fecaca;background:#fef2f2;color:#b91c1c;border-radius:8px;padding:4px 9px;font-size:11.5px;font-weight:700;cursor:pointer">ปฏิเสธ</button>` : ''}
                    </td>
                  </tr>`;
                })
                .join('')}</tbody></table></div>`
          : '<div style="font-size:12.5px;color:#746897">ยังไม่มีรายการแบ่งชำระ 2 งวด</div>'
      }`;

    host.querySelector('#bioReloadInst2').onclick = renderInstallmentsPanel;
    host.querySelectorAll('[data-inst-slip]').forEach((b) => {
      b.onclick = async () => {
        const { data: s } = await db.storage.from('payment-slips').createSignedUrl(b.dataset.instSlip, 300);
        if (s?.signedUrl) window.open(s.signedUrl, '_blank', 'noopener');
        else alert('เปิดรูปสลิปไม่ได้');
      };
    });
    host.querySelectorAll('[data-inst-remind]').forEach((b) => {
      b.onclick = async () => {
        const who = b.dataset.instWho || 'นักเรียน';
        if (!confirm(`ส่งการ์ดแจ้งเตือนผ่อนงวดที่ 2 พร้อม QR พร้อมเพย์เข้า LINE ของ ${who} ทันทีหรือไม่?`)) return;
        const oldTxt = b.textContent;
        b.disabled = true;
        b.textContent = 'กำลังส่ง…';
        try {
          const { data: res, error: err } = await db.functions.invoke('bioare-notify', {
            body: { action: 'manual-pay-remind', kind: 'inst2', targetId: b.dataset.instRemind }
          });
          if (err) throw err;
          if (!res?.ok) throw new Error(res?.message || 'ส่งไม่สำเร็จ');
          if (window.Swal?.fire) Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: res.message || 'ส่งการ์ดเตือนเข้า LINE แล้ว ✓', showConfirmButton: false, timer: 3200 });
          else alert(res.message || 'ส่งการ์ดเตือนเข้า LINE แล้ว ✓');
        } catch (e) {
          if (window.Swal?.fire) Swal.fire('ส่งเตือนไม่สำเร็จ', e?.message || 'กรุณาตรวจสอบว่า deploy bioare-notify รุ่นล่าสุดแล้ว', 'warning');
          else alert(e?.message || 'ส่งเตือนไม่สำเร็จ');
        } finally {
          b.disabled = false;
          b.textContent = oldTxt;
        }
      };
    });
    host.querySelectorAll('[data-inst-ok]').forEach((b) => {
      b.onclick = async () => {
        if (!confirm(`ยืนยันรับชำระงวดที่ 2 (${money(b.dataset.instAmt)}) ครบ 100% และแจ้งเตือนเข้า LINE นักเรียนหรือไม่?`)) return;
        b.disabled = true;
        const { error: err } = await db.rpc('bioare_verify_installment2_20', { p_installment_id: b.dataset.instOk, p_action: 'approve' });
        if (err) { alert(err.message); b.disabled = false; }
        else {
          let lineMsg = '';
          try {
            const { data: dRes } = await db.functions?.invoke('bioare-notify', { body: { action: 'dispatch-now' } });
            if (dRes?.ok && dRes.sent > 0) lineMsg = ` · ส่ง LINE แล้ว ${dRes.sent} ข้อความ`;
          } catch {}
          if (window.Swal?.fire) Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: '✓ ยืนยันงวดที่ 2 ครบ 100% แล้ว' + lineMsg, showConfirmButton: false, timer: 3000 });
          renderInstallmentsPanel();
          try { window.__AWV26_PAYMENT_MANAGER_REFRESH__?.(); } catch {}
          try { window.loadAll?.(); } catch {}
        }
      };
    });
    host.querySelectorAll('[data-inst-no]').forEach((b) => {
      b.onclick = async () => {
        const reason = prompt('ระบุเหตุผลที่ปฏิเสธสลิปงวดที่ 2:', 'ยอดไม่ตรงหรือไม่ชัดเจน กรุณาแนบใหม่');
        if (!reason) return;
        b.disabled = true;
        const { error: err } = await db.rpc('bioare_verify_installment2_20', { p_installment_id: b.dataset.instNo, p_action: 'reject', p_reason: reason });
        if (err) { alert(err.message); b.disabled = false; }
        else {
          let lineMsg = '';
          try {
            const { data: dRes } = await db.functions?.invoke('bioare-notify', { body: { action: 'dispatch-now' } });
            if (dRes?.ok && dRes.sent > 0) lineMsg = ` · ส่ง LINE แล้ว ${dRes.sent} ข้อความ`;
          } catch {}
          if (window.Swal?.fire) Swal.fire({ toast: true, position: 'top-end', icon: 'info', title: 'ส่งแจ้งผลให้แก้ไขสลิปแล้ว' + lineMsg, showConfirmButton: false, timer: 2800 });
          renderInstallmentsPanel();
          try { window.__AWV26_PAYMENT_MANAGER_REFRESH__?.(); } catch {}
        }
      };
    });
  }

  function refreshAll(detail = {}) {
    renderStudentHubBars();
    renderLineGroupsPanel();
    const st = detail.action ? detail : window.BioV17?.getState?.() || {};
    renderFinanceHubSummary(st.aging || {});
    renderDashboardOpsStrip(st.action || {}, detail.studentsCount || st.students?.length || 0);
    renderInstallmentsPanel();
  }

  function boot() {
    refreshAll();
    window.addEventListener('bioare-v17-updated', (e) => refreshAll(e.detail || {}));
    document.querySelector('.nav[data-section="groupclasses"]')?.addEventListener('click', () => renderLineGroupsPanel());
    document.querySelector('.nav[data-section="payments"]')?.addEventListener('click', () => renderInstallmentsPanel());
    // Keep student hub badges synchronized when legacy intake or services badges update
    for (const id of ['legacyIntakeNavBadge', 'v24ServiceBadge']) {
      const node = $(id);
      if (node) new MutationObserver(() => renderStudentHubBars()).observe(node, { childList: true, attributes: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
