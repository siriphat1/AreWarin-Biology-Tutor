(() => {
  'use strict';
  const by = (id) => document.getElementById(id);
  const demo = window.BioDemo || null;
  const model = () => demo || window.state;
  const el = (tag, cls = '', text = '') => {
    const n = document.createElement(tag);
    n.className = cls;
    if (text !== null) n.textContent = text;
    return n;
  };
  const paths = {
    web: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M3 12h18M12 3q-8 9 0 18 8-9 0-18Z',
    dashboard: 'M3 4h7v9H3zM14 4h7v5h-7zM3 17h7v4H3zM14 13h7v8h-7z',
    'file-invoice': 'M5 21V3h14v18l-3.5-2-3.5 2-3.5-2zM9 8h6M9 12h4',
    'circle-check': 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M8 12l3 3 5-6',
    link: 'M10 14l4-4M8 11l-3 3a4 4 0 0 0 6 6l3-3M16 13l3-3a4 4 0 0 0-6-6l-3 3',
    clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6v6l4 2',
    check: 'M4 12l5 5L20 6',
    xmark: 'M6 6l12 12M18 6 6 18',
    'graduation-cap': 'M2 9l10-5 10 5-10 5zM6 11v6q6 5 12 0v-6M22 9v7',
    book: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
    user: 'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 6 0 0 1 16 0z',
    phone: 'M4 3h5l1 5-3 2a14 14 0 0 0 7 7l2-3 5 1v5C12 24 0 12 4 3Z',
    mail: 'M3 5h18v14H3zM3 6l9 7 9-7',
    wallet: 'M20 9V6H5a2 2 0 0 1 0-4h12v4M3 4v14q0 2 2 2h15v-4M21 10h-5a3 3 0 1 0 0 6h5z',
    edit: 'M4 16 16 4q2-2 4 0t0 4L8 20l-5 1zM14 6l4 4',
    plus: 'M12 4v16M4 12h16',
    refresh: 'M20 10a8 8 0 1 0-1 7M20 4v6h-6',
    power: 'M12 3v9M7 6a8 8 0 1 0 10 0',
    details: 'M15 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0M14 15l7 6',
    calendar: 'M4 5h16v16H4zM8 3v5M16 3v5M4 11h16M8 15h3M15 15h1',
    star: 'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
    chart: 'M4 4v16h17M9 15v-3M14 15V6M19 15V9',
    arrow: 'M4 12h16m-6-6 6 6-6 6',
    image: 'M3 4h18v16H3zM3 17l6-6 4 4 3-3 5 5M15 8h1'
  };
  const icon = (name) => {
    const n = el('i', 'bd-icon');
    n.setAttribute('aria-hidden', 'true');
    n.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="' +
      (paths[name] || paths.book) +
      '"/></svg>';
    return n;
  };
  function identity(e) {
    const box = el('div', 'bd-identity'),
      who = el('div');
    who.append(el('strong', '', e.fullname), el('small', '', e.receipt_no || 'ใบสมัครใหม่'));
    box.append(el('span', 'bd-initial', Array.from(e.fullname || 'B')[0]), who, badge(e));
    return box;
  }
  function line(name, title, value) {
    const row = el('div', 'bd-field'),
      copy = el('div');
    copy.append(el('small', '', title), el('strong', '', value));
    row.append(icon(name), copy);
    return row;
  }
  function summary(e, full) {
    const box = el('div', 'bd-summary');
    for (const [ico, key, value] of [
      ['book', 'คอร์สเรียน', e.course_text],
      ['user', 'ผู้สอน', e.tutor_text],
      ['clock', 'เวลาเรียน', e.time_text],
      ['phone', 'เบอร์โทร', e.phone],
      ['mail', 'อีเมล', full && e.email],
      ['graduation-cap', 'โรงเรียน / ชั้น', full && [e.school, e.grade].filter(Boolean).join(' · ')]
    ])
      if (value) box.append(line(ico, key, value));
    dialog.append(identity(e), box);
    if (full) dialog.append(line('wallet', 'ยอดตามใบสมัคร', e.amount_quoted == null ? 'รอตรวจสอบ' : money(e.amount_quoted)));
  }
  const button = (name, fn, cls = 'bd-secondary', ico) => {
    const b = el('button', cls, name);
    b.type = 'button';
    b.onclick = fn;
    ico =
      ico ||
      {
        รายละเอียด: 'details',
        เปิดคอร์ส: 'check',
        เชื่อมคอร์ส: 'link',
        ดูสลิป: 'image',
        ใบเสร็จ: 'file-invoice',
        ไม่ผ่าน: 'xmark',
        ตรวจยอดและอนุมัติ: 'check',
        ตัวเลือกเพิ่มเติม: 'plus',
        อนุมัติและเปิดคอร์สทันที: 'check',
        ยืนยันเปิดคอร์สและเชื่อมข้อมูล: 'check',
        ยืนยันไม่อนุมัติ: 'xmark'
      }[name];
    if (ico) b.prepend(icon(ico));
    return b;
  };
  const money = (x) => Number(x || 0).toLocaleString('th-TH', { maximumFractionDigits: 2 }) + ' บาท';
  const fmtDueDate = (iso) => {
    if (!iso) return '';
    try { return new Date(String(iso).slice(0, 10) + 'T12:00:00Z').toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit', timeZone: 'UTC' }); }
    catch { return String(iso); }
  };
  const payment = (e) =>
    model().payments.find((x) => x.enrollment_id === e.id && ['pending', 'paid'].includes(x.status)) ||
    model().payments.find((x) => x.enrollment_id === e.id);
  let v26InstReqs = new Map(),
    v26LateReqs = new Map();
  function planInfo(e, p) {
    const raw = (e && typeof e.raw_payload === 'object' && e.raw_payload) || {};
    const modeStr = String(e?.mode_text || '');
    const eid = String(e?.id || '');
    const v26Inst = v26InstReqs.get(eid) || null;
    const v26Late = v26LateReqs.get(eid) || null;
    const total = Number(raw.totalAmount ?? v26Inst?.amount_quoted ?? v26Late?.amount_quoted ?? e?.amount_quoted ?? 0);
    const isInst =
      Boolean(v26Inst) ||
      raw.paymentPlanMode === 'installment' ||
      raw.installmentRequested === true ||
      raw.registrationPath === 'bio_group' ||
      /แบ่งชำระ/.test(modeStr);
    if (isInst) {
      const count = Number(v26Inst?.requested_installment_count || raw.installmentCount || 2);
      const firstAmt = v26Inst
        ? Number(v26Inst.first_payment_amount || p?.amount_submitted || Math.round((total / count) * 100) / 100)
        : Number(raw.firstAmount ?? (p?.amount_submitted != null && Number(p.amount_submitted) < total ? p.amount_submitted : 0) ?? 0);
      const pctMatch = modeStr.match(/(\d+(?:\.\d+)?)\s*%/);
      const firstPct = Number(
        raw.installmentFirstPct ||
          (pctMatch ? Number(pctMatch[1]) : total > 0 && firstAmt > 0 ? Math.round((firstAmt / total) * 100) : Math.round(100 / count))
      );
      const calcFirst = firstAmt > 0 ? firstAmt : Math.round((total * firstPct) / 100);
      const secondAmt = Number(raw.secondAmount ?? Math.max(0, Math.round((total - calcFirst) * 100) / 100));
      const dueDate = raw.secondDueDate || raw.installmentSecondDueDate || '';
      return { type: 'installment', engine: v26Inst ? 'v26' : 'group20', v26Req: v26Inst, total, firstPct, firstAmt: calcFirst, secondAmt, dueDate, count };
    }
    const isLate = Boolean(v26Late) || raw.paymentPlanMode === 'late' || raw.paymentDeferred === true || /ชำระล่าช้า/.test(modeStr);
    if (isLate) {
      return { type: 'late', engine: v26Late ? 'v26' : 'legacy', v26Req: v26Late, total, expectedDate: v26Late?.expected_payment_date || raw.expectedPaymentDate || '' };
    }
    return { type: 'full', engine: 'full', v26Req: null, total };
  }
  const pending = (e) => e.status === 'pending_payment_verification';
  const booked = (e) => e.status === 'confirmed';
  const needsOpen = (e) => booked(e) && links[e.id] === 'review';
  const isOpenedOnly = (e) => booked(e) && links[e.id] === 'opened';

  let links = {},
    filter = 'all',
    query = '',
    page = 0,
    busy = false,
    epoch = 0;
  const go = (k) => {
    if (demo) return demo.go(k);
    const target = document.querySelector('.nav[data-section="' + k + '"]');
    if (!target) return;
    target.click();
    window.scrollTo({ top: 0, behavior: 'instant' });
  };
  const jump = (k) => {
    filter = k;
    page = 0;
    query = '';
    if (by('deskSearch')) by('deskSearch').value = '';
    go('enrollments');
    render();
  };

  const dialog = el('dialog', 'bd-dialog');
  dialog.setAttribute('aria-label', 'จัดการใบสมัคร');
  document.body.append(dialog);
  dialog.oncancel = (e) => {
    if (busy) e.preventDefault();
  };
  function open(title) {
    dialog.setAttribute('aria-label', title);
    dialog.replaceChildren();
    const top = el('div', 'bd-between');
    const close = button('', () => { if (!busy) dialog.close(); }, 'bd-close', 'xmark');
    close.setAttribute('aria-label', 'ปิด');
    top.append(el('h2', '', title), close);
    dialog.append(top);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }
  function message(title, body, ...actions) {
    open(title);
    dialog.append(el('p', 'bd-muted', body));
    for (const a of actions.filter(Boolean)) dialog.append(a);
    dialog.append(button('ปิด', () => dialog.close(), 'bd-secondary bd-full'));
  }
  function badge(e) {
    const b = el('span', 'bd-tag');
    if (pending(e)) {
      b.textContent = 'รอตรวจยอด';
      b.classList.add('wait');
    } else if (booked(e)) {
      if (links[e.id] === 'linked') {
        b.textContent = 'เปิดคอร์สแล้ว ✓';
        b.classList.add('ok');
      } else if (links[e.id] === 'opened') {
        b.textContent = 'เปิดคอร์สแล้ว · พร้อมสอน';
        b.classList.add('ok');
      } else if (links[e.id] === 'review') {
        b.textContent = 'รอเปิดคอร์ส';
        b.classList.add('wait');
      } else {
        b.textContent = 'ยืนยันแล้ว';
      }
    } else {
      b.textContent = e.status === 'rejected' ? 'ไม่ผ่าน' : 'ยกเลิก';
      b.classList.add('muted');
    }
    return b;
  }

  async function review(e, mode) {
    const p = payment(e),
      plan = planInfo(e, p),
      repair = mode === 'repair' || mode === 'link',
      reject = mode === 'reject',
      approve = mode === 'approve';
    open(
      repair
        ? 'เปิดคอร์ส / เชื่อมข้อมูลนักเรียน'
        : reject
        ? 'ไม่อนุมัติใบสมัคร'
        : plan.type === 'installment'
        ? 'อนุมัติงวดที่ 1 (แบ่งชำระ) และเปิดคอร์ส'
        : plan.type === 'late'
        ? 'อนุมัติรายการขอชำระล่าช้า'
        : 'อนุมัติและเปิดคอร์ส'
    );
    summary(e, false);

    // Clear Payment Plan Banner (Installment / Late) so admin NEVER guesses why slip differs from full price
    if (plan.type === 'installment') {
      const b = el('div', 'bd-plan-banner inst');
      b.innerHTML =
        `<div class="bd-pb-head"><b>◫ รายการนี้เป็นการแบ่งชำระ ${plan.count} งวด (งวดแรก ${plan.firstPct}%)</b><span>${plan.engine === 'v26' ? 'แผนผ่อน V26 · 0%' : 'คลาสกลุ่ม 2 งวด · 0%'}</span></div>` +
        `<div class="bd-pb-grid">` +
        `<div><small>ราคาเต็มคอร์ส</small><b>${money(plan.total)}</b></div>` +
        `<div class="hl"><small>ต้องชำระงวดที่ 1 (${plan.firstPct}%)</small><b>${money(plan.firstAmt)}</b></div>` +
        `<div><small>${plan.count > 2 ? `คงเหลืออีก ${plan.count - 1} งวด` : 'งวดที่ 2 คงเหลือ'}</small><b>${money(plan.secondAmt)}</b>${plan.dueDate ? `<em>นัด ${fmtDueDate(plan.dueDate)}</em>` : ''}</div>` +
        `</div>` +
        `<div class="bd-pb-note">✓ กดอนุมัติที่นี่ครั้งเดียว = ยืนยันงวดที่ 1 + เปิดคอร์สเรียน + สร้างรายการค้างงวดถัดไปขึ้นหน้าสมาชิกนักเรียน + ส่งแจ้งเตือนเข้า LINE อัตโนมัติ</div>`;
      dialog.append(b);
    } else if (plan.type === 'late') {
      const b = el('div', 'bd-plan-banner late');
      b.innerHTML =
        `<div class="bd-pb-head"><b>🕒 รายการนี้ขอชำระล่าช้า (ยังไม่มีการโอนเงิน)</b>${plan.expectedDate ? `<span>นัดชำระ ${fmtDueDate(plan.expectedDate)}</span>` : ''}</div>` +
        `<div class="bd-pb-note">ยอดเต็ม ${money(plan.total)} — ${plan.v26Req ? 'เมื่อกดยืนยัน ระบบจะเปิดเป็นรายการค้างชำระในหน้า "การชำระเงิน" และแจ้งขึ้นหน้านักเรียน (ยังไม่ลงรับเงินจนกว่าน้องจะแนบสลิป)' : 'สามารถติดตามยอดค้างและตรวจสลิปภายหลังได้ในหน้า "การชำระเงิน"'}</div>`;
      dialog.append(b);
    }

    // Slip & editable amount box for approval (hidden for V26 unpaid late payment so admin never marks unpaid as paid)
    const amountInput = el('input', 'bd-input');
    if (approve && !(plan.type === 'late' && plan.v26Req)) {
      const payBox = el('div', 'bd-pay-card');
      const expectedNow = plan.type === 'installment' ? plan.firstAmt : (e.amount_quoted ?? 0);
      const suggested = plan.type === 'installment' && plan.v26Req ? plan.firstAmt : (p?.amount_submitted != null ? Number(p.amount_submitted) : expectedNow);
      const topRow = el('div', 'bd-between');
      topRow.append(
        el(
          'span',
          '',
          plan.type === 'installment'
            ? `🏦 โอนเงิน · งวดที่ 1 (${plan.firstPct}%)`
            : plan.type === 'late'
            ? '🕒 ชำระล่าช้า (รอโอนภายหลัง)'
            : p
            ? p.payment_method === 'cash'
              ? '💵 เงินสด'
              : '🏦 โอนเงิน / พร้อมเพย์'
            : '💳 ยอดตามใบสมัคร'
        ),
        el('strong', '', money(suggested))
      );
      payBox.append(topRow);
      if (plan.type === 'installment') {
        if (Math.abs(suggested - plan.firstAmt) <= 1) {
          payBox.append(el('p', 'bd-ok-note', `✓ ยอดที่ส่ง (${money(suggested)}) ตรงกับยอดงวดที่ 1 (${plan.firstPct}%) พอดี`));
        } else {
          payBox.append(el('p', 'bd-warn-note', `หมายเหตุ: ยอดที่ส่ง (${money(suggested)}) ต่างจากยอดงวดที่ 1 ที่คำนวณไว้ (${money(plan.firstAmt)}) — ตรวจสลิปแล้วปรับยอดรับจริงด้านล่างได้`));
        }
      } else if (plan.type === 'full' && e.amount_quoted != null && p?.amount_submitted != null && Math.abs(Number(p.amount_submitted) - Number(e.amount_quoted)) > 0.01) {
        payBox.append(el('p', 'bd-warn-note', `หมายเหตุ: ยอดที่ส่ง (${money(p.amount_submitted)}) ต่างจากยอดใบสมัคร (${money(e.amount_quoted)}) — ตรวจสลิปแล้วปรับยอดรับจริงด้านล่างได้`));
      }
      const amtLbl = el('label', 'bd-label', plan.type === 'installment' ? `ยอดที่รับชำระจริง · งวดที่ 1 (บาท)` : 'ยอดที่รับชำระจริง (บาท)');
      amountInput.type = 'number';
      amountInput.required = true;
      amountInput.min = Number(e.amount_quoted)>0 ? '0.01' : '0';
      if (plan.type === 'installment' && plan.v26Req) {
        // The V26 RPC takes the original installment amount, not an editable value.
        amountInput.readOnly = true;
        amtLbl.textContent = 'ยอดตามคำขอผ่อนงวดแรก (ตรวจให้ตรงกับสลิป)';
      }
      amountInput.step = '0.01';
      amountInput.value = String(suggested);
      amtLbl.append(amountInput);
      payBox.append(amtLbl);

      if (p?.slip_path && !demo) {
        const slipWrap = el('div', 'bd-slip-wrap');
        slipWrap.textContent = 'กำลังโหลดภาพสลิป…';
        payBox.append(slipWrap);
        window.AreWarinAPI.sb.storage
          .from('payment-slips')
          .createSignedUrl(p.slip_path, 300)
          .then(({ data }) => {
            if (!slipWrap.isConnected) return;
            if (data?.signedUrl) {
              slipWrap.replaceChildren();
              const img = document.createElement('img');
              img.src = data.signedUrl;
              img.alt = 'สลิปโอนเงิน';
              img.className = 'bd-slip-thumb';
              const a = el('a', 'bd-secondary bd-full', 'เปิดดูสลิปขนาดเต็ม ↗');
              a.href = data.signedUrl;
              a.target = '_blank';
              a.rel = 'noopener noreferrer';
              slipWrap.append(img, a);
            } else {
              slipWrap.textContent = 'เปิดรูปสลิปไม่ได้ กรุณาตรวจยอดจากแอปธนาคาร';
            }
          });
      }
      dialog.append(payBox);
    }

    // Student & Member Account selector (loaded via bioare_enrollment_diagnose19 — never leaves admin guessing!)
    const studentSelect = el('select', 'bd-input');
    const userSelect = el('select', 'bd-input');
    const diagBox = el('div', 'bd-diag-box');
    let diagnosing = !reject && !demo;
    if (!reject && !demo) {
      diagBox.innerHTML = '<small class="bd-muted">กำลังตรวจทะเบียนนักเรียนและบัญชีสมาชิกที่ตรงกัน…</small>';
      dialog.append(diagBox);
      window.AreWarinAPI.sb
        .rpc('bioare_enrollment_diagnose19', { p_eid: e.id })
        .then(({ data, error }) => {
          if (!diagBox.isConnected) return;
          if (error || !data) {
            diagBox.innerHTML = '<small class="bd-muted">ตรวจทะเบียนอัตโนมัติไม่ได้ กรุณาตรวจชื่อและเลขใบสมัครก่อนทำรายการ</small>';
            return;
          }
          diagBox.replaceChildren();
          const stLabel = el('label', 'bd-label', '① ทะเบียนนักเรียน (ใช้ลงเวลาเรียนและตัดชั่วโมง)');
          studentSelect.replaceChildren();
          if (data.linked_student) {
            studentSelect.add(
              new Option(
                `✓ ใช้ทะเบียนเดิมที่เชื่อมไว้แล้ว: ${data.linked_student.display_name} (${data.linked_student.student_code || 'มีทะเบียน'})`,
                data.linked_student.id
              )
            );
          } else {
            studentSelect.add(new Option(`✨ สร้างทะเบียนนักเรียนใหม่: ${e.fullname}`, ''));
          }
          for (const cs of data.candidate_students || []) {
            if (data.linked_student && cs.id === data.linked_student.id) continue;
            studentSelect.add(
              new Option(
                `👤 นักเรียนเดิม: ${cs.display_name}${cs.student_code ? ' · ' + cs.student_code : ''} (${cs.match_reason})`,
                cs.id
              )
            );
          }
          // Pre-select matched existing student if exact phone match OR matched via member account
          if (!data.linked_student && data.candidate_students?.length === 1) {
            studentSelect.value = data.candidate_students[0].id;
          } else if (!data.linked_student && data.candidate_students?.length > 1) {
            const exactAcc = data.candidate_students.find((cs) => /บัญชี|เบอร์โทรตรงกัน/.test(cs.match_reason || ''));
            if (exactAcc) studentSelect.value = exactAcc.id;
          }
          stLabel.append(studentSelect);

          const uLabel = el('label', 'bd-label', '② บัญชีสมาชิกเข้าเว็บ / LINE (ไม่บังคับ — เปิดคอร์สได้ทันที)');
          userSelect.replaceChildren();
          if (data.linked_account) {
            userSelect.add(
              new Option(
                `✓ เชื่อมบัญชีแล้ว: ${data.linked_account.name}${data.linked_account.line_linked ? ' (LINE ✓)' : ''}`,
                data.linked_account.user_id
              )
            );
          } else {
            userSelect.add(new Option('ใช้บัญชีที่ระบบตรวจพบจากใบสมัคร ถ้าไม่พบจะเปิดเฉพาะคอร์ส', ''));
          }
          for (const cu of data.candidate_users || []) {
            if (data.linked_account && cu.user_id === data.linked_account.user_id) continue;
            const flags = [
              cu.match_reason,
              cu.line_linked ? 'LINE ✓' : '',
              cu.is_staff ? 'บัญชีทีมงาน' : '',
              cu.linked_student_id && cu.linked_student_id !== data.linked_student?.id ? 'ผูกกับคนอื่นอยู่' : ''
            ]
              .filter(Boolean)
              .join(' · ');
            const opt = new Option(`${cu.name} (${flags})`, cu.user_id);
            opt.disabled = !!cu.is_staff;
            opt.dataset.student = cu.linked_student_id || '';
            if(!cu.is_staff && !data.linked_account && cu.linked_student_id && cu.linked_student_id===studentSelect.value)opt.selected=true;
            userSelect.add(opt);
          }
          uLabel.append(userSelect);

          const tip = el(
            'p',
            'bd-ok-note',
            data.linked_courses > 0
              ? `✓ เปิดคอร์สในระบบลงเวลาแล้ว (${data.linked_courses} รายการ)${data.linked_account ? ' และเชื่อมบัญชีเว็บแล้ว' : ' · สามารถลงเวลาเรียนให้ได้ทันที'}`
              : 'เมื่อกดยืนยัน ระบบจะสร้าง/อัปเดตทะเบียนและเปิดคอร์สให้พร้อมลงเวลาเรียนทันที ไม่ติดล็อกเรื่องบัญชีสมาชิก'
          );
          diagBox.append(tip, stLabel, uLabel);
        })
        .catch(() => {
          if (diagBox.isConnected) diagBox.textContent = 'ตรวจทะเบียนอัตโนมัติไม่ได้ กรุณาตรวจชื่อและเลขใบสมัคร';
        }).finally(()=>{
          diagnosing=false;
          send.disabled=busy;
          if(send.lastChild?.nodeType===3)send.lastChild.textContent=btnText;
        });
    }

    const reasonInput = el('input', 'bd-input');
    if (reject) {
      const label = el('label', 'bd-label', 'เหตุผลที่ไม่อนุมัติ');
      reasonInput.type = 'text';
      reasonInput.placeholder = 'เช่น ยอดไม่ตรงกับใบสมัคร หรือสลิปไม่ชัดเจน';
      reasonInput.value = 'ยังยืนยันข้อมูลการชำระเงินไม่ได้ กรุณาติดต่อทีมงาน';
      reasonInput.required = true;
      label.append(reasonInput);
      dialog.append(label);
    }

    const err = el('p', 'bd-error');
    err.setAttribute('role', 'alert');

    const btnText = repair
      ? 'ยืนยันเปิดคอร์สและเชื่อมข้อมูล'
      : reject
      ? 'ยืนยันไม่อนุมัติ'
      : plan.type === 'installment'
      ? `อนุมัติงวดที่ 1 (${money(plan.firstAmt)}) และเปิดคอร์สทันที`
      : plan.type === 'late' && plan.v26Req
      ? 'เปิดรายการค้างชำระ (ยังไม่ลงรับเงิน)'
      : 'อนุมัติและเปิดคอร์สทันที';
    const send = button(
      btnText,
      async () => {
        if (busy || diagnosing) return;
        if(approve && amountInput.isConnected && !amountInput.reportValidity())return;
        if(approve && plan.type==='installment' && plan.v26Req && !(Number(amountInput.value)>0)){
          err.textContent='ไม่พบยอดงวดแรก กรุณาตรวจคำขอแบ่งชำระก่อนอนุมัติ';return;
        }
        const bound=userSelect.selectedOptions[0]?.dataset.student;
        if(bound && bound!==studentSelect.value){
          err.textContent='บัญชีนี้ผูกทะเบียนอื่นอยู่ กรุณาตรวจทะเบียนนักเรียนและบัญชีให้ตรงกัน';return;
        }
        if (reject && (!reasonInput.reportValidity() || !reasonInput.value.trim())) return;
        busy = true;
        err.textContent = '';
        send.disabled = true;
        const verifiedAmt = approve ? Number(amountInput.value || 0) : null;
        try {
          let data;
          if (demo) {
            const res = demo.review({
              p_eid: e.id,
              p_action: mode,
              p_amount: verifiedAmt,
              p_email: null,
              p_reason: reject ? reasonInput.value.trim() : null
            });
            if (res.error) throw res.error;
            data = res.data;
          } else if (plan.type === 'installment' && plan.v26Req && (approve || reject)) {
            // Unified V26.3 Installment: create V26 installment schedule (nguat 2/3) + ensure course opened & member linked!
            const v26Res = await window.AreWarinAPI.sb.rpc('manager_v263_review_first_installment', {
              p_request_id: plan.v26Req.id,
              p_approved: approve,
              p_note: reject ? reasonInput.value.trim() : ''
            });
            if (v26Res.error) throw v26Res.error;
            if (approve) {
              const linkRes = await window.AreWarinAPI.sb.rpc('bioare_confirm_enrollment19', {
                p_eid: e.id,
                p_action: 'link',
                p_amount: null,
                p_reason: null,
                p_student_id: studentSelect.value || null,
                p_user_id: userSelect.value || null
              });
              if(linkRes.error || !linkRes.data?.link || linkRes.data.ok===false){
                message('รับงวดแรกแล้ว · ยังยืนยันการเปิดคอร์สไม่ได้',linkRes.error?.message || 'กรุณาตรวจทะเบียนอีกครั้ง ไม่ต้องรับยอดซ้ำ',
                  button('ตรวจการเชื่อมคอร์ส',()=>review(e,'repair'),'bd-primary bd-full'));
                return;
              }
              data=linkRes.data;
            } else {
              await Promise.resolve(window.AreWarinAPI.sb.rpc('bioare_confirm_enrollment19', {
                p_eid: e.id,
                p_action: 'reject',
                p_reason: reasonInput.value.trim()
              })).catch(() => {});
              data = { ok: true, link: 'rejected' };
            }
          } else if (plan.type === 'late' && plan.v26Req && (approve || reject)) {
            // Unified V26.2 Late Payment: convert to unpaid tuition order WITHOUT marking payment as paid,
            // AND immediately open course + link member account so it never stays stuck at "รอทีมงานเปิดคอร์ส"!
            if (approve) {
              const lRes = await window.AreWarinAPI.sb.rpc('manager_v261_convert_registration_payment_request', {
                p_request_id: plan.v26Req.id,
                p_installment_count: null,
                p_due_dates: [],
                p_note: ''
              });
              if (lRes.error) throw lRes.error;
              const linkLate = await Promise.resolve(window.AreWarinAPI.sb.rpc('bioare_confirm_enrollment19', {
                p_eid: e.id,
                p_action: 'link',
                p_amount: null,
                p_reason: null,
                p_student_id: studentSelect.value || null,
                p_user_id: userSelect.value || null
              })).catch(() => ({ data: null }));
              data = linkLate?.data?.ok
                ? { ...linkLate.data, late_opened: true }
                : { ok: true, link: 'opened', late_opened: true, student_name: e.fullname };
            } else {
              const dRes = await window.AreWarinAPI.sb.rpc('manager_v261_decline_registration_payment_request', {
                p_request_id: plan.v26Req.id,
                p_note: reasonInput.value.trim()
              });
              if (dRes.error) throw dRes.error;
              await Promise.resolve(window.AreWarinAPI.sb.rpc('bioare_confirm_enrollment19', {
                p_eid: e.id,
                p_action: 'reject',
                p_reason: reasonInput.value.trim()
              })).catch(() => {});
              data = { ok: true, link: 'rejected' };
            }
          } else {
            // Try upgraded 19.2 RPC first (handles Full Payment + Group Class 2-Installment + Repair/Link)
            const primary = await window.AreWarinAPI.sb.rpc('bioare_confirm_enrollment19', {
              p_eid: e.id,
              p_action: repair ? 'link' : mode,
              p_amount: verifiedAmt,
              p_reason: reject ? reasonInput.value.trim() : null,
              p_student_id: studentSelect.value || null,
              p_user_id: userSelect.value || null
            });
            if (primary.error?.code === 'PGRST202') {
              const fb = await window.AreWarinAPI.sb.rpc('bioare_review_payment', {
                p_eid: e.id,
                p_action: mode,
                p_amount: verifiedAmt,
                p_email: null,
                p_reason: reject ? reasonInput.value.trim() : null
              });
              if (fb.error) throw fb.error;
              data = fb.data;
            } else if (primary.error) {
              throw primary.error;
            } else {
              data = primary.data;
            }
          }

          if(!data || data.ok===false)throw new Error(data?.message||'ยังยืนยันผลไม่ได้ กรุณาตรวจสถานะก่อนทำซ้ำ');
          if (!reject) links[e.id] = data.link === 'linked' ? 'linked' : data.link === 'opened' ? 'opened' : 'review';
          // Push confirmation card directly to this student's LINE + drain any queued alerts & report exact delivery result!
          let lineSummary = '';
          if (!reject && !demo && ['linked','opened'].includes(data.link) && window.AreWarinAPI?.sb?.functions?.invoke) {
            try {
              const directRes = await window.AreWarinAPI.sb.functions.invoke('bioare-notify', {
                body: { action: 'push-enrollment-confirm', enrollmentId: e.id }
              });
              const d = directRes?.data;
              if (!directRes?.error && d?.delivered) {
                lineSummary = `📲 ${d.message || 'ส่งการ์ดยืนยันเข้า LINE นักเรียนสำเร็จแล้ว ✓'}`;
              } else if (!directRes?.error && d?.status === 'already_sent') {
                lineSummary = `✓ เคยส่งการ์ดยืนยันเข้า LINE ของน้องคนนี้ไปแล้ว`;
              } else if (!directRes?.error && d?.status === 'not_linked') {
                lineSummary = `ℹ️ เปิดคอร์สและส่งเข้ากล่องข่าวเว็บแล้ว (ยังส่ง LINE ไม่ได้เพราะน้องยังไม่ได้เชื่อม LINE OA)`;
              } else if (!directRes?.error && d?.message && d.error !== 'rpc_missing') {
                lineSummary = `⚠️ เปิดคอร์สแล้ว แต่ส่ง LINE ไม่สำเร็จ: ${d.message}`;
              } else {
                // Fallback to dispatch-now if SQL v21.1 not yet run
                const { data: dRes, error: dErr } = await window.AreWarinAPI.sb.functions.invoke('bioare-notify', { body: { action: 'dispatch-now' } });
                if (!dErr && dRes?.ok) {
                  lineSummary = dRes.sent > 0
                    ? `📲 ส่งแจ้งเตือนเข้า LINE สำเร็จแล้ว ${dRes.sent} ข้อความ`
                    : dRes.errors?.length
                    ? `⚠️ ส่ง LINE ไม่สำเร็จ: ${dRes.errors[0]}`
                    : 'ℹ️ บันทึกแจ้งเตือนเข้ากล่องข่าวแล้ว (หากน้องยังไม่เชื่อม LINE ให้กดเชื่อมที่ bioare.online/Notify)';
                }
              }
              // Quietly drain any remaining queued alerts (e.g. course card)
              window.AreWarinAPI.sb.functions.invoke('bioare-notify', { body: { action: 'dispatch-now' } }).catch(() => {});
            } catch (le) {
              console.warn('[BioAre LINE dispatch err]', le);
            }
          }
          if (!demo) {
            try { window.__AWV26_PAYMENT_MANAGER_REFRESH__?.(); } catch {}
          }
          if (reject) {
            message('บันทึกไม่อนุมัติแล้ว', 'ใบสมัครถูกเปลี่ยนสถานะเป็นไม่ผ่าน และคืนรอบเวลาเรียนที่จองไว้เรียบร้อย');
          } else if (data?.late_opened) {
            message(
              'เปิดรายการค้างชำระแล้ว ✓',
              [`${e.fullname} · ${e.course_text || 'คอร์สเรียน'}`, `สร้างแผนค้างชำระยอด ${money(plan.total)} แล้ว (ยังไม่ลงรับเงิน)`, lineSummary].filter(Boolean).join('\n'),
              button('💳 ดูในหน้าการชำระเงิน →', () => { dialog.close(); go('payments'); }, 'bd-primary bd-full', 'wallet')
            );
          } else if (data?.link === 'linked' || data?.link === 'opened' || (!data?.link && data?.ok)) {
            const detailMsg = [
              `${data.student_name || e.fullname} · ${e.course_text || 'คอร์สเรียน'}`,
              plan.type === 'installment'
                ? `✓ ยืนยันงวดที่ 1 (${money(verifiedAmt || plan.firstAmt)}) และเปิดคอร์สแล้ว · คงเหลือ ${money(plan.secondAmt)}${plan.dueDate ? ' (นัด ' + fmtDueDate(plan.dueDate) + ')' : ''}`
                : data.account_note || (data.link === 'linked' ? 'เชื่อมบัญชีสมาชิกและเปิดคอร์สเรียบร้อย นักเรียนดูคอร์สในหน้าสมาชิกได้ทันที' : 'เปิดคอร์สเรียบร้อยแล้ว สามารถลงเวลาเรียนให้ได้ทันที'),
              lineSummary
            ].filter(Boolean).join('\n');
            const actions = [];
            if (plan.type === 'installment' && !demo) {
              actions.push(button('💳 ดูสถานะผ่อนงวดที่ 2 →', () => { dialog.close(); go('payments'); }, 'bd-secondary bd-full', 'wallet'));
            }
            if (data.student_id && window.BioClassTime?.openStudent) {
              actions.push(
                button(
                  '⏱ ไปลงเวลาเรียนให้คนนี้ →',
                  () => {
                    dialog.close();
                    window.BioClassTime.openStudent(data.student_id);
                  },
                  'bd-primary bd-full',
                  'clock'
                )
              );
            }
            if (demo) {
              actions.push(
                button(
                  'ดูหน้าของนักเรียน',
                  () => {
                    dialog.close();
                    demo.student = e.id;
                    go('student');
                  },
                  'bd-primary bd-full',
                  'graduation-cap'
                )
              );
            }
            message('เปิดคอร์สเรียบร้อยแล้ว ✓', detailMsg, ...actions);
          } else {
            message(
              'บันทึกแล้ว · ต้องติดตั้ง SQL 19.2',
              'ระบบเดิมยังหาบัญชีสมาชิกไม่พบ แนะนำให้รัน BIOARE_19.sql รุ่น 19.2 ใน Supabase เพื่อเปิดคอร์สได้ทันทีโดยไม่ติดล็อกบัญชี',
              button('ลองอีกครั้ง', () => review(e, 'repair'), 'bd-primary bd-full')
            );
          }

          if (!demo) {
            try {
              await loadAll();
            } catch {}
          }
          update();
        } catch (ex) {
          err.textContent = ex?.message || 'ยังยืนยันผลไม่ได้ กรุณารีเฟรชแล้วลองอีกครั้ง';
        } finally {
          busy = false;
          send.disabled = false;
        }
      },
      (reject ? 'bd-danger' : 'bd-primary') + ' bd-full'
    );
    if(diagnosing){
      send.disabled=true;
      if(send.lastChild?.nodeType===3)send.lastChild.textContent='กำลังตรวจทะเบียน…';
    }
    dialog.append(err, send);
  }

  function openRevokeDialog(e) {
    open('ยกเลิกการเปิดคอร์ส / จัดการใบสมัคร');
    summary(e, false);
    const note = el('p', 'bd-muted', 'ระบบจะปิด/ลบคอร์สที่เปิดจากใบสมัครนี้ คืนที่นั่งคลาสกลุ่ม และยกเลิกรายการผ่อนชำระที่เกี่ยวข้องให้อัตโนมัติ');
    const reasonWrap = el('label', 'bd-field', null);
    reasonWrap.style.display = 'grid';
    reasonWrap.style.gap = '6px';
    const reasonInput = el('input', '', null);
    reasonInput.type = 'text';
    reasonInput.placeholder = 'เหตุผล (เช่น กดอนุมัติผิด / บัญชีทดสอบ / น้องยกเลิก)';
    reasonInput.style.cssText = 'width:100%;padding:10px 12px;border:1px solid #dcd4f5;border-radius:12px;font:inherit';
    reasonWrap.append(el('small', '', 'เหตุผล (บันทึกใน Audit Log)'), reasonInput);
    const err = el('p', 'bd-error', '');
    const run = async (mode) => {
      if (mode === 'delete_test' && !confirm(`ยืนยัน "ลบใบสมัครถาวร" ของ ${e.fullname} ? (ใช้กับข้อมูลทดสอบ)`)) return;
      if (mode !== 'delete_test' && !confirm(`ยืนยันยกเลิกการเปิดคอร์สของ ${e.fullname}?`)) return;
      busy = true;
      err.textContent = '';
      try {
        const res = await window.AreWarinAPI.sb.rpc('bioare_mgr_enrollment_revoke20', {
          p_enrollment_id: e.id,
          p_mode: mode,
          p_reason: reasonInput.value.trim() || null
        });
        if (res.error) throw res.error;
        delete links[e.id];
        message(
          mode === 'delete_test' ? 'ลบใบสมัครทดสอบแล้ว ✓' : mode === 'reopen_pending' ? 'ถอยกลับเป็นรอตรวจแล้ว ✓' : 'ยกเลิกการเปิดคอร์สแล้ว ✓',
          `ดำเนินการกับรายการของ ${e.fullname} เรียบร้อย (ลบคอร์สที่เปิด ${res.data?.removed_courses || 0} รายการ)`
        );
        try { await loadAll(); } catch {}
        update();
      } catch (ex) {
        err.textContent = ex?.message || 'ดำเนินการไม่สำเร็จ (ตรวจว่าได้รัน BIOARE_20_5_BACKOFFICE.sql แล้ว)';
      } finally {
        busy = false;
      }
    };
    const acts = el('div', 'bd-actions');
    if (booked(e)) {
      acts.append(button('ถอยกลับไปเป็นรอตรวจ', () => run('reopen_pending'), 'bd-secondary', 'refresh'));
      acts.append(button('ยกเลิกเปิดคอร์ส & ยกเลิกใบสมัคร', () => run('cancel'), 'bd-danger', 'xmark'));
    }
    acts.append(button('🗑 ลบใบสมัครนี้ถาวร (ข้อมูลทดสอบ)', () => run('delete_test'), 'bd-danger'));
    dialog.append(note, reasonWrap, err, acts);
  }

  function details(e) {
    open('รายละเอียดใบสมัคร');
    const p = payment(e);
    summary(e, true);
    const actions = el('div', 'bd-actions');
    if (!demo && p?.slip_path) actions.append(button('ดูสลิป', () => { dialog.close(); window.viewSlip(p.id); }));
    if (booked(e) && !demo && e.receipt_token) actions.append(button('ใบเสร็จ', () => window.receiptPdf(e.receipt_token)));
    if (pending(e)) {
      if (p?.status === 'pending') actions.append(button('ไม่ผ่าน', () => review(e, 'reject'), 'bd-danger'));
      actions.append(button('ตรวจยอดและอนุมัติ', () => review(e, 'approve'), 'bd-primary'));
    }
    if (booked(e) && links[e.id] !== 'linked') {
      actions.append(button(needsOpen(e) ? 'เปิดคอร์ส' : 'เชื่อมบัญชี', () => review(e, 'repair'), needsOpen(e) ? 'bd-primary' : 'bd-secondary'));
    }
    if (!demo && booked(e)) {
      actions.append(
        button('📲 ส่งการ์ดยืนยันเข้า LINE', async () => {
          const btn = actions.querySelector('.bd-line-resend');
          if (btn) { btn.disabled = true; btn.textContent = 'กำลังส่ง LINE…'; }
          try {
            const { data: res, error } = await window.AreWarinAPI.sb.functions.invoke('bioare-notify', {
              body: { action: 'push-enrollment-confirm', enrollmentId: e.id, force: true }
            });
            if (error) throw error;
            message(
              res?.delivered ? 'ส่งการ์ดยืนยันเข้า LINE แล้ว ✓' : 'ส่ง LINE ไม่สำเร็จ',
              res?.message || 'ตรวจสอบว่า deploy bioare-notify และรัน BIOARE_21_0_PRO_FEATURES.sql แล้ว'
            );
          } catch (ex) {
            message('ส่ง LINE ไม่สำเร็จ', ex?.message || 'กรุณาตรวจสอบการเชื่อมต่อและลองใหม่');
          }
        }, 'bd-secondary bd-line-resend')
      );
      actions.append(button('↩️ ยกเลิกการเปิดคอร์ส', () => openRevokeDialog(e), 'bd-danger'));
    } else if (!demo && !pending(e)) {
      actions.append(button('🗑 ลบใบสมัครทดสอบ', () => openRevokeDialog(e), 'bd-danger'));
    }
    if (!demo) actions.append(button('ตัวเลือกเพิ่มเติม', () => { dialog.close(); window.legacyEnrollment(e.id); }, 'bd-secondary'));
    if (demo && links[e.id] === 'linked')
      actions.append(button('ดูหน้าของนักเรียน', () => { dialog.close(); demo.student = e.id; go('student'); }, 'bd-primary', 'graduation-cap'));
    dialog.append(actions);
  }

  function card(e) {
    const p = payment(e);
    const plan = planInfo(e, p);
    const row = el('article', 'bd-row');
    const person = el('div', 'bd-person'),
      text = el('div');
    text.append(el('strong', '', e.fullname), el('small', '', (e.receipt_no || 'ใบสมัครใหม่') + (e.phone ? ' · ' + e.phone : '')));
    person.append(el('span', 'bd-initial', Array.from(e.fullname || 'B')[0]), text);
    const course = el('div', 'bd-course');
    course.append(el('strong', '', e.course_text || 'คอร์สเรียน'), el('small', '', e.time_text || e.tutor_text || 'เรียนสด'));
    const cost = el('div', 'bd-cost');
    if (plan.type === 'installment') {
      const mainAmt = el('strong', '', `งวด 1: ${money(plan.firstAmt)}`);
      mainAmt.style.color = '#5e35c4';
      const subAmt = el('small', '', `เต็ม ${money(plan.total)} · งวด 2: ${money(plan.secondAmt)}`);
      subAmt.style.marginTop = '0';
      const planTag = el('span', 'bd-tag inst', `◫ แบ่งชำระ ${plan.count} งวด (${plan.firstPct}%)`);
      const tagsWrap = el('div', 'bd-cost-tags');
      tagsWrap.append(planTag, badge(e));
      cost.append(mainAmt, subAmt, tagsWrap);
    } else if (plan.type === 'late') {
      const tagsWrap = el('div', 'bd-cost-tags');
      tagsWrap.append(el('span', 'bd-tag late', '🕒 ชำระล่าช้า'), badge(e));
      cost.append(el('strong', '', money(e.amount_quoted)), tagsWrap);
    } else {
      cost.append(el('strong', '', money(e.amount_quoted)), badge(e));
    }
    const act = el('div', 'bd-actions');
    act.append(button('รายละเอียด', () => details(e)));
    if (pending(e)) act.append(button(plan.type === 'installment' ? 'อนุมัติงวด 1' : plan.type === 'late' && plan.v26Req ? 'เปิดค้างชำระ' : 'อนุมัติ', () => review(e, 'approve'), 'bd-primary', 'check'));
    else if (needsOpen(e)) act.append(button('เปิดคอร์ส', () => review(e, 'repair'), 'bd-primary', 'check'));
    else if (isOpenedOnly(e)) act.append(button('เชื่อมบัญชี', () => review(e, 'repair'), 'bd-secondary', 'link'));
    if (!demo && booked(e)) {
      const resendBtn = button('📲 ส่ง LINE', async () => {
        resendBtn.disabled = true;
        const orig = resendBtn.textContent;
        resendBtn.textContent = 'กำลังส่ง…';
        try {
          const { data: res, error } = await window.AreWarinAPI.sb.functions.invoke('bioare-notify', {
            body: { action: 'push-enrollment-confirm', enrollmentId: e.id, force: true }
          });
          if (error) throw error;
          message(
            res?.delivered ? 'ส่งการ์ดยืนยันเข้า LINE แล้ว ✓' : 'ส่ง LINE ไม่สำเร็จ',
            res?.message || 'ตรวจสอบว่า deploy bioare-notify และรัน BIOARE_21_0_PRO_FEATURES.sql แล้ว'
          );
        } catch (ex) {
          message('ส่ง LINE ไม่สำเร็จ', ex?.message || 'กรุณาตรวจสอบการเชื่อมต่อและลองใหม่');
        } finally {
          resendBtn.disabled = false;
          resendBtn.textContent = orig;
        }
      }, 'bd-secondary');
      resendBtn.title = 'ส่ง/ส่งซ้ำการ์ดยืนยันการสมัครเข้า LINE ของนักเรียนคนนี้ทันที';
      act.append(resendBtn);
    }
    row.append(person, course, cost, act);
    return row;
  }

  function list(target, rows, blank) {
    target.replaceChildren(...rows.map(card));
    if (!rows.length) {
      const box = el('div', 'bd-blank', blank);
      box.prepend(icon('circle-check'));
      target.append(box);
    }
  }

  function render() {
    const rows = model()?.enrollments || [],
      waiting = rows.filter(pending),
      active = rows.filter(booked),
      repair = active.filter(needsOpen);
    if (by('bdWaiting')) by('bdWaiting').textContent = waiting.length;
    if (by('bdActive')) by('bdActive').textContent = active.length;
    if (by('bdRepair')) by('bdRepair').textContent = repair.length;
    if (by('bdQueue')) list(by('bdQueue'), [...waiting, ...repair].slice(0, 5), 'ไม่มีใบสมัครรอตรวจในขณะนี้');
    const filtered = ({ all: rows, pending: waiting, active, repair })[filter].filter((e) =>
      [e.fullname, e.nickname, e.phone, e.receipt_no, e.course_text].join(' ').toLowerCase().includes(query)
    );
    const pages = Math.max(1, Math.ceil(filtered.length / 8));
    page = Math.min(page, pages - 1);
    if (by('bdList')) list(by('bdList'), filtered.slice(page * 8, page * 8 + 8), 'ไม่พบใบสมัครในตัวกรองนี้');
    if (by('bdPage')) by('bdPage').textContent = page + 1 + ' / ' + pages;
    if (by('bdBack')) by('bdBack').disabled = page === 0;
    if (by('bdMore')) by('bdMore').disabled = page >= pages - 1;
    if (by('bdPager')) by('bdPager').hidden = pages <= 1;
    document.querySelectorAll('[data-bd-filter]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.bdFilter === filter));
  }

  async function update() {
    const current = ++epoch;
    render();
    if (demo) return;
    try {
      const ids = model().enrollments.filter(booked).map((e) => e.id);
      const [linkRes, v26Res] = await Promise.all([
        ids.length ? window.AreWarinAPI.sb.rpc('bioare_desk_links', { p_ids: ids }) : Promise.resolve({ data: {}, error: null }),
        window.AreWarinAPI.sb.rpc('manager_v263_registration_payment_requests').then((r) => r, () => ({ data: null, error: null }))
      ]);
      if (current !== epoch) return;
      if (v26Res?.data) {
        v26InstReqs = new Map((v26Res.data.installment_requests || []).map((r) => [String(r.core_enrollment_id), r]));
        v26LateReqs = new Map((v26Res.data.late_requests || []).map((r) => [String(r.core_enrollment_id), r]));
      }
      if (ids.length) {
        if (linkRes.error || !linkRes.data) throw Error();
        links = linkRes.data;
      }
      if (by('bdWarning')) by('bdWarning').hidden = true;
      render();
    } catch {
      if (by('bdWarning')) by('bdWarning').hidden = false;
    }
  }

  function setup() {
    const desk = el('div', 'bd-desk');
    desk.innerHTML =
      '<header class="bd-head"><small>BIOARE MANAGER · ALL-IN-ONE</small><h1>งานวันนี้</h1><p></p></header><div class="bd-kpis"></div><div class="bd-panel"><div class="bd-between"><h2>รอดำเนินการ</h2><button type="button" id="bdAll">ดูใบสมัครทั้งหมด →</button></div><div id="bdQueue"></div><p id="bdWarning" hidden>ยังตรวจสถานะคอร์สไม่ได้ ตรวจการติดตั้ง BIOARE_19.sql</p></div>';
    desk.querySelector('p').textContent = new Date().toLocaleDateString('th-TH', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'Asia/Bangkok'
    });
    for (const [id, name, ico, action] of [
      ['bdWaiting', 'รอตรวจยอด', 'file-invoice', 'pending'],
      ['bdActive', 'ยืนยันแล้ว', 'circle-check', 'active'],
      ['bdRepair', 'รอเปิดคอร์ส', 'link', 'repair'],
      ['bdTime', 'ลงเวลา / Meet', 'clock', 'time']
    ]) {
      const b = button('', () => (action === 'time' ? go('classtime') : jump(action)), 'bd-kpi', ico);
      const d = el('div');
      d.append(el('small', '', name), el('b', '', action === 'time' ? 'ลงเวลา →' : '0'));
      d.lastChild.id = id;
      b.append(d);
      desk.querySelector('.bd-kpis').append(b);
    }
    desk
      .querySelector('.bd-head')
      .append(
        button('📥 นำเข้า Google Meet', () => (window.BioClassTime ? window.BioClassTime.openMeet() : go('classtime')), 'bd-secondary', 'clock'),
        button('🧪 ทดสอบ LINE', () => (window.BioClassTime ? window.BioClassTime.openTestLine() : go('notify')), 'bd-secondary', 'star'),
        button('ควบคุมเว็บไซต์', () => go('bioare'), 'bd-secondary web-control', 'web')
      );
    by('section-dashboard').prepend(desk);

    const area = el('div', 'bd-desk');
    area.innerHTML =
      '<div class="bd-flow-strip">' +
        '<div class="bd-fs-step active"><span>1</span><div><b>รับใบสมัคร &amp; ตรวจแผนการเงิน</b><small>เต็มจำนวน / แบ่งชำระ / ชำระล่าช้า</small></div></div>' +
        '<div class="bd-fs-arrow">→</div>' +
        '<div class="bd-fs-step active"><span>2</span><div><b>อนุมัติปุ่มเดียวจบที่นี่</b><small>เปิดคอร์ส + แจ้ง LINE อัตโนมัติ</small></div></div>' +
        '<div class="bd-fs-arrow">→</div>' +
        '<button type="button" class="bd-fs-step link" data-flow-go="payments"><span>3</span><div><b>ติดตามงวด 2 / ยอดค้าง ↗</b><small>ตรวจสลิปงวดถัดไป &amp; รายรับ</small></div></button>' +
        '<div class="bd-fs-arrow">→</div>' +
        '<button type="button" class="bd-fs-step link" data-flow-go="classtime"><span>4</span><div><b>ลงเวลาเรียน &amp; ดูแลน้อง ↗</b><small>หักชั่วโมง + เตือนต่อคอร์ส</small></div></button>' +
      '</div>' +
      '<div class="bd-panel"><div class="bd-between"><h2>ใบสมัครเรียน &amp; เปิดคอร์ส</h2><div style="display:flex;gap:8px;flex-wrap:wrap"><button id="bdBackfillLine" type="button" style="border:1px solid #d8b4fe;background:#f5f3ff;color:#5b21b6;border-radius:12px;padding:7px 12px;font:700 12.5px/1.2 inherit;cursor:pointer">📲 ส่ง LINE ยืนยันย้อนหลัง</button><button id="bdRefresh" type="button">รีเฟรช ↻</button></div></div><input id="deskSearch" class="bd-input" type="search" placeholder="ค้นหาชื่อ เบอร์โทร วิชา หรือเลขใบสมัคร" aria-label="ค้นหาใบสมัคร"><div class="bd-filters"></div><div id="bdList"></div><div id="bdPager" hidden><button id="bdBack">‹ ก่อนหน้า</button><span id="bdPage"></span><button id="bdMore">ถัดไป ›</button></div></div>';
    area.querySelectorAll('[data-flow-go]').forEach((b) => (b.onclick = () => go(b.dataset.flowGo)));
    by('section-enrollments').prepend(area);
    for (const [key, name] of [
      ['all', 'ทั้งหมด'],
      ['pending', 'รอตรวจยอด'],
      ['active', 'ยืนยันแล้ว'],
      ['repair', 'รอเปิดคอร์ส']
    ]) {
      const b = button(name, () => { filter = key; page = 0; render(); }, 'bd-filter');
      b.dataset.bdFilter = key;
      area.querySelector('.bd-filters').append(b);
    }
    by('bdAll').onclick = () => jump('all');
    by('bdRefresh').onclick = async () => { if (!demo) await loadAll(); update(); };
    if (by('bdBackfillLine')) {
      by('bdBackfillLine').onclick = async () => {
        if (demo) return;
        open('📲 ส่งการ์ดยืนยันเข้า LINE ย้อนหลัง');
        const infoBox = el('div', 'bd-muted', 'กำลังตรวจสอบรายชื่อนักเรียนที่ยืนยันใบสมัครแล้ว…');
        dialog.append(infoBox);
        try {
          const { data: preview, error } = await window.AreWarinAPI.sb.functions.invoke('bioare-notify', {
            body: { action: 'backfill-confirm-push', dryRun: true, days: 90 }
          });
          if (error) throw error;
          if (!preview?.ok) throw new Error(preview?.message || 'ตรวจสอบไม่สำเร็จ');
          infoBox.remove();

          const readyList = Array.isArray(preview.ready) ? preview.ready : [];
          const unlinkedList = Array.isArray(preview.unlinked) ? preview.unlinked : [];
          // Support both new backend alreadySent array and current backend fallback (derived from loaded confirmed enrollments)
          let alreadySentList = Array.isArray(preview.alreadySent) ? preview.alreadySent : [];
          if (!alreadySentList.length && Number(preview.alreadySentCount || 0) > 0) {
            const readyIds = new Set(readyList.map((x) => String(x.enrollment_id)));
            const unlinkedKeys = new Set(
              unlinkedList.map((x) => `${String(x.student_name || '').trim()}|${String(x.course_name || '').trim()}`)
            );
            const cutoff = Date.now() - 90 * 86400000;
            alreadySentList = (model()?.enrollments || [])
              .filter((en) => booked(en) && (!en.created_at || Date.parse(en.created_at) >= cutoff))
              .filter((en) => !readyIds.has(String(en.id)))
              .filter((en) => {
                const nm = String(en.fullname || '').trim();
                const cs = String(en.course_text || 'คอร์สเรียน BioAre').trim();
                return !unlinkedKeys.has(`${nm}|${cs}`) && !unlinkedList.some((u) => String(u.student_name || '').trim() === nm && (!u.course_name || String(u.course_name).trim() === cs));
              })
              .map((en) => {
                const p = payment(en);
                const pl = planInfo(en, p);
                return {
                  enrollment_id: en.id,
                  student_name: en.fullname || 'นักเรียน',
                  course_name: en.course_text || 'คอร์สเรียน BioAre',
                  receipt_no: en.receipt_no || '',
                  card_type: pl.type === 'installment' ? 'ยืนยันงวด 1 (แบ่งชำระ)' : Number(p?.verified_amount || p?.amount_submitted || 0) > 0 ? 'ยืนยันยอด / ใบเสร็จ PDF' : 'เปิดคอร์สเรียนแล้ว'
                };
              });
          }

          const stat = el('div', 'bd-plan-banner inst');
          stat.innerHTML =
            `<div class="bd-pb-head"><b>สรุปรายการยืนยันแล้ว (90 วันล่าสุด · ทั้งหมด ${preview.totalConfirmed} รายการ)</b></div>` +
            `<div class="bd-pb-grid">` +
            `<div class="hl"><small>ยังไม่เคยส่ง</small><b>${preview.readyCount} คน</b></div>` +
            `<div><small>เคยส่งแล้ว (ส่งซ้ำได้)</small><b>${preview.alreadySentCount} คน</b></div>` +
            `<div><small>ยังไม่เชื่อม LINE OA</small><b>${preview.unlinkedCount} คน</b></div>` +
            `</div>`;
          dialog.append(stat);

          const statusOut = el('div', '');
          statusOut.style.cssText = 'font-size:12.5px;margin:8px 0;white-space:pre-line;line-height:1.5';

          const sendOneForce = async (item, btnEl) => {
            if (btnEl) { btnEl.disabled = true; btnEl.textContent = 'กำลังส่ง…'; }
            try {
              const { data: res, error: sErr } = await window.AreWarinAPI.sb.functions.invoke('bioare-notify', {
                body: { action: 'push-enrollment-confirm', enrollmentId: item.enrollment_id, force: true }
              });
              if (sErr) throw sErr;
              const ok = Boolean(res?.delivered);
              if (btnEl) {
                btnEl.textContent = ok ? 'ส่งแล้ว ✓' : 'ลองใหม่';
                btnEl.disabled = false;
              }
              return { ok, message: res?.message || (ok ? `ส่งให้ ${item.student_name} แล้ว ✓` : `ส่งให้ ${item.student_name} ไม่สำเร็จ`) };
            } catch (ex) {
              if (btnEl) { btnEl.textContent = 'ลองใหม่'; btnEl.disabled = false; }
              return { ok: false, message: `${item.student_name}: ${ex?.message || 'ส่งไม่สำเร็จ'}` };
            }
          };

          const checkboxes = [];
          const buildSelectableList = (titleText, items, defaultChecked, bgColor, borderColor, badgeColor) => {
            if (!items.length) return;
            const headRow = el('div', '');
            headRow.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin:10px 0 6px;font-size:12.5px;font-weight:700;color:#3b2768';
            headRow.append(el('span', '', titleText));
            const toggleAll = el('button', '', defaultChecked ? 'ยกเลิกเลือกกลุ่มนี้' : 'เลือกทั้งหมดในกลุ่มนี้');
            toggleAll.type = 'button';
            toggleAll.style.cssText = 'border:none;background:none;color:#6d28d9;font:700 12px/1 inherit;cursor:pointer;padding:2px 4px';
            headRow.append(toggleAll);
            dialog.append(headRow);

            const groupChecks = [];
            const listBox = el('div', '');
            listBox.style.cssText = 'max-height:200px;overflow:auto;display:grid;gap:6px;margin-bottom:8px';
            for (const item of items) {
              const row = el('div', '');
              row.style.cssText = `padding:8px 10px;border-radius:10px;background:${bgColor};border:1px solid ${borderColor};font-size:12.5px;display:flex;justify-content:space-between;gap:8px;align-items:center`;
              const left = el('label', '');
              left.style.cssText = 'display:flex;align-items:center;gap:8px;cursor:pointer;flex:1;min-width:0';
              const cb = el('input', '');
              cb.type = 'checkbox';
              cb.checked = defaultChecked;
              cb.onchange = () => refreshBulkLabel();
              groupChecks.push(cb);
              checkboxes.push({ cb, item });
              const infoSpan = el('span', '');
              infoSpan.style.cssText = 'min-width:0;overflow-wrap:anywhere';
              infoSpan.append(
                el('b', '', item.student_name || 'นักเรียน'),
                document.createTextNode(' · ' + (item.course_name || 'คอร์สเรียน'))
              );
              left.append(cb, infoSpan);

              const rightWrap = el('div', '');
              rightWrap.style.cssText = 'display:flex;align-items:center;gap:6px;flex-shrink:0';
              const tag = el('span', '', item.card_type || 'ยืนยันคอร์ส');
              tag.style.cssText = `color:${badgeColor};font-weight:700;font-size:11.5px;white-space:nowrap`;
              const oneBtn = el('button', '', 'ส่งซ้ำ');
              oneBtn.type = 'button';
              oneBtn.style.cssText = 'border:1px solid #d8b4fe;background:#fff;color:#5b21b6;border-radius:8px;padding:4px 8px;font:700 11.5px/1.1 inherit;cursor:pointer;white-space:nowrap';
              oneBtn.onclick = async () => {
                const r = await sendOneForce(item, oneBtn);
                statusOut.style.color = r.ok ? '#097361' : '#b91c1c';
                statusOut.textContent = (r.ok ? '✅ ' : '❌ ') + r.message;
              };
              rightWrap.append(tag, oneBtn);
              row.append(left, rightWrap);
              listBox.append(row);
            }
            toggleAll.onclick = () => {
              const allChecked = groupChecks.every((c) => c.checked);
              groupChecks.forEach((c) => (c.checked = !allChecked));
              toggleAll.textContent = allChecked ? 'เลือกทั้งหมดในกลุ่มนี้' : 'ยกเลิกเลือกกลุ่มนี้';
              refreshBulkLabel();
            };
            dialog.append(listBox);
          };

          let bulkBtn = null;
          const refreshBulkLabel = () => {
            if (!bulkBtn) return;
            const n = checkboxes.filter((x) => x.cb.checked).length;
            bulkBtn.disabled = n === 0;
            bulkBtn.textContent = n > 0
              ? (readyList.length > 0 ? `🚀 ส่งการ์ดยืนยันเข้า LINE ตามที่เลือก (${n} คน)` : `🔁 ส่งการ์ดยืนยันซ้ำเข้า LINE (${n} คน)`)
              : 'กรุณาติ๊กเลือกรายชื่อที่จะส่ง';
          };

          buildSelectableList(`🟣 พร้อมส่งทันที · ยังไม่เคยส่ง (${readyList.length} คน)`, readyList, true, '#f8f5ff', '#e4dbfa', '#6d28d9');
          buildSelectableList(
            `🔁 เคยส่งแล้ว · ติ๊กเพื่อส่งซ้ำเข้า LINE ใหม่ (${alreadySentList.length} คน)`,
            alreadySentList,
            readyList.length === 0,
            '#f8fafc',
            '#e2e8f0',
            '#475569'
          );

          if (!readyList.length && !alreadySentList.length) {
            dialog.append(el('p', 'bd-ok-note', 'ยังไม่มีรายการยืนยันที่เชื่อม LINE OA ในช่วง 90 วันล่าสุด'));
          }

          if (unlinkedList.length) {
            const ul = el('details', '');
            ul.open = !readyList.length && !alreadySentList.length;
            ul.style.cssText = 'margin:8px 0;font-size:12px;color:#64748b';
            const sum = el('summary', '', `ดูรายชื่อที่ยังไม่เชื่อม LINE (${unlinkedList.length} คน)`);
            sum.style.cssText = 'cursor:pointer;font-weight:700';
            const wrap = el('div', '');
            wrap.style.cssText = 'margin-top:6px;display:grid;gap:4px';
            for (const x of unlinkedList) {
              const d = el('div', '');
              d.append(document.createTextNode('• '), el('b', '', x.student_name || 'นักเรียน'), document.createTextNode(` (${x.course_name || 'คอร์สเรียน'}) — ${x.reason || 'ยังไม่เชื่อม LINE'}`));
              wrap.append(d);
            }
            ul.append(sum, wrap);
            dialog.append(ul);
          }

          dialog.append(statusOut);

          if (checkboxes.length > 0) {
            bulkBtn = button(
              '',
              async () => {
                const selected = checkboxes.filter((x) => x.cb.checked).map((x) => x.item);
                if (!selected.length) return;
                bulkBtn.disabled = true;
                const lines = [];
                let sentCount = 0;
                let failCount = 0;
                for (let i = 0; i < selected.length; i++) {
                  bulkBtn.textContent = `กำลังส่งเข้า LINE (${i + 1}/${selected.length})…`;
                  const r = await sendOneForce(selected[i], null);
                  if (r.ok) sentCount++;
                  else failCount++;
                  lines.push(`${r.ok ? '✅' : '❌'} ${r.message}`);
                  statusOut.style.color = failCount ? '#b45309' : '#097361';
                  statusOut.textContent = [`กำลังส่ง… สำเร็จ ${sentCount} · ไม่สำเร็จ ${failCount}`, ...lines].join('\n');
                }
                statusOut.style.color = failCount ? '#b45309' : '#097361';
                statusOut.textContent = [`✓ เสร็จสิ้น: ส่งสำเร็จ ${sentCount} คน${failCount ? ` · ส่งไม่สำเร็จ ${failCount} คน` : ''}`, ...lines].join('\n');
                bulkBtn.disabled = false;
                bulkBtn.textContent = `🔁 ส่งซ้ำอีกครั้ง (${selected.length} คน)`;
              },
              'bd-primary bd-full',
              'check'
            );
            refreshBulkLabel();
            dialog.append(bulkBtn);
          }
          dialog.append(button('ปิด', () => dialog.close(), 'bd-secondary bd-full'));
        } catch (ex) {
          infoBox.className = 'bd-error';
          infoBox.textContent = ex?.message || 'ตรวจสอบไม่สำเร็จ (กรุณา deploy bioare-notify และรัน BIOARE_21_0_PRO_FEATURES.sql ก่อน)';
          dialog.append(button('ปิด', () => dialog.close(), 'bd-secondary bd-full'));
        }
      };
    }
    by('deskSearch').oninput = (e) => { page = 0; query = e.target.value.trim().toLowerCase(); render(); };
    by('bdBack').onclick = () => { page = Math.max(0, page - 1); render(); };
    by('bdMore').onclick = () => { page++; render(); };
    if (!demo) {
      const table = by('enrollmentRows')?.closest('.card');
      if (table) {
        const full = el('details', 'bd-extra');
        table.before(full);
        full.append(el('summary', '', 'ตารางฉบับเต็มและเครื่องมือเดิม'), table);
      }
      new MutationObserver(update).observe(by('enrollmentRows'), { childList: true });
      window.legacyEnrollment = window.viewEnrollment;
      window.viewEnrollment = (id) => {
        const e = model().enrollments.find((x) => x.id === id);
        if (e) details(e);
      };
      window.verifyPayment = (id, ok) => {
        const p = model().payments.find((x) => x.id === id),
          e = model().enrollments.find((x) => x.id === p?.enrollment_id);
        if (e) review(e, ok ? 'approve' : 'reject');
      };
    } else links = demo.links;
    update();
  }
  window.BioDesk = { render, review, go, icon, button, el, line, money, open, dialog };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup);
  else setup();
})();

(() => {
  'use strict';
  const demo = window.BioDemo,
    { go, button, el, line, money, open, dialog } = window.BioDesk;
  const get = (id) => document.getElementById(id),
    root = get('section-courses'),
    state = demo || window.state;
  if (!root) return;
  const panel = el('div', 'bd-desk');
  const heads = el('div', 'bd-between'),
    actions = el('div', 'bd-actions'),
    board = el('div', 'bd-catalog'),
    tools = el('div', 'bd-tools'),
    filter = el('div', 'bd-filters'),
    search = el('input', 'bd-input'),
    note = el('p', 'bd-muted');
  const old = root.querySelector(':scope > .grid');
  let mode = 'all',
    legacy;
  if (old) {
    root.querySelector('.page-head')?.remove();
    legacy = el('details', 'bd-extra');
    old.before(legacy);
    legacy.append(el('summary', '', 'แก้ไขรายละเอียด หมวดวิชา และโครงสร้างบทเรียน'), old);
    new MutationObserver(() => {
      draw();
      window.AWCoursePackageManager?.reload();
    }).observe(get('courseList'), { childList: true });
    window.addEventListener('bio-price-change', draw);
  }
  function editor(course) {
    if (!demo) {
      legacy.open = true;
      if (course) window.editCourse(course.id);
      else get('courseReset').click();
      requestAnimationFrame(() => {
        get('courseForm').scrollIntoView({ block: 'start' });
        get('courseName').focus({ preventScroll: true });
      });
      return;
    }
    open(course ? 'แก้ไขคอร์ส' : 'เพิ่มคอร์ส');
    const form = el('form', 'bd-course-form');
    dialog.append(form);
    for (const [name, label] of [
      ['name', 'ชื่อคอร์ส'],
      ['short_detail', 'รายละเอียดสั้น'],
      ['target_text', 'เหมาะกับใคร'],
      ['tutor', 'ผู้สอน'],
      ['syllabus', 'โครงสร้างบทเรียน']
    ]) {
      const input = el(name === 'syllabus' ? 'textarea' : 'input', 'bd-input'),
        wrap = el('label', '', label);
      input.name = name;
      input.value = course?.[name] || (name === 'tutor' ? 'ครูพี่อาร์' : '');
      input.required = ['name', 'tutor'].includes(name);
      input.oninput = () => input.setCustomValidity(input.required && !input.value.trim() ? 'กรุณากรอกข้อมูล' : '');
      wrap.append(input);
      form.append(wrap);
    }
    const file = el('input', 'bd-input'),
      cover = el('label', '', 'ภาพปกคอร์ส'),
      check = el('input'),
      lbl = el('label', '', ' เปิดรับสมัคร');
    file.type = 'file';
    file.accept = 'image/jpeg,image/png,image/webp';
    cover.append(file);
    check.type = 'checkbox';
    check.checked = course?.active ?? true;
    lbl.prepend(check);
    const save = button('บันทึกคอร์ส', null, 'bd-primary bd-full', 'check');
    save.type = 'submit';
    form.append(cover, lbl, save);
    form.onsubmit = (ev) => {
      ev.preventDefault();
      const row = course || { id: String(state.courses.length + 1), packages: demo.base.map((p) => ({ ...p })) };
      for (const [key, value] of new FormData(form)) row[key] = value.trim();
      row.active = check.checked;
      if (file.files[0]) row.image_url = URL.createObjectURL(file.files[0]);
      if (!course) state.courses.unshift(row);
      mode = 'all';
      search.value = '';
      dialog.close();
      draw();
      note.textContent = 'บันทึกคอร์สจำลองแล้ว';
    };
  }
  function pricing(c) {
    if (!demo) return window.AWCoursePackageManager?.prices(c.id);
    open('แพ็กเกจและราคา');
    dialog.append(line('book', 'คอร์สเรียน', c.name));
    const form = el('form', 'bd-course-form');
    dialog.append(form);
    const controls = c.packages.map((p) => {
      const row = el('div', 'bd-package'),
        label = el('label', '', p.label),
        check = el('input'),
        price = el('input', 'bd-input');
      check.type = 'checkbox';
      check.checked = p.enabled;
      label.prepend(check);
      price.type = 'number';
      price.min = 0;
      price.step = '.01';
      price.required = true;
      price.value = p.amount;
      price.setAttribute('aria-label', 'ราคา ' + p.label);
      row.append(label, price, el('span', '', 'บาท'));
      form.append(row);
      return { check, price };
    });
    form.append(el('p', 'bd-muted', 'เลือกแพ็กเกจที่เปิดรับ ราคาใหม่ใช้กับใบสมัครใหม่เท่านั้น'));
    const save = button('บันทึกราคา', null, 'bd-primary bd-full', 'check');
    save.type = 'submit';
    form.append(save);
    form.onsubmit = (ev) => {
      ev.preventDefault();
      controls.forEach(({ check, price }, i) => Object.assign(c.packages[i], { enabled: check.checked, amount: Number(price.value) }));
      dialog.close();
      draw();
      note.textContent = 'บันทึกราคาจำลองแล้ว';
    };
  }
  function toggle(c) {
    const active = !c.active,
      title = active ? 'เปิดรับสมัคร' : 'ปิดรับสมัคร';
    open(title);
    dialog.append(
      line('book', 'คอร์สเรียน', c.name),
      el('p', 'bd-muted', active ? 'ตรวจราคาและแพ็กเกจให้ครบก่อนเปิดรับนักเรียน' : 'นักเรียนที่ลงเรียนแล้วจะยังมีประวัติคอร์สเดิม')
    );
    const err = el('p', 'bd-error');
    const submit = button(
      'ยืนยัน' + title,
      async () => {
        submit.disabled = true;
        err.textContent = '';
        try {
          if (!demo) {
            const { data, error } = await window.AreWarinAPI.sb
              .from('courses')
              .update({ active, updated_at: new Date().toISOString() })
              .eq('id', c.id)
              .eq('active', c.active)
              .select('id,active')
              .single();
            if (error || data?.active !== active) throw error || Error('ตรวจสอบสิทธิ์หรือรีเฟรชข้อมูลคอร์ส');
          }
          c.active = active;
          if (!demo && get('courseId').value === c.id) get('courseActive').checked = active;
          if (submit.isConnected) dialog.close();
          draw();
          note.textContent = title + 'แล้ว · ' + c.name;
          if (!demo) {
            renderCourses();
            await window.AWCoursePackageManager.reload();
          }
        } catch (e) {
          err.textContent = e.message;
          submit.disabled = false;
        }
      },
      active ? 'bd-primary bd-full' : 'bd-danger bd-full',
      'power'
    );
    dialog.append(err, submit);
  }
  function tutor(c) {
    return c.tutor || state.tutors?.find((t) => t.id === c.tutor_id)?.display_name || 'ยังไม่ระบุผู้สอน';
  }
  function draw() {
    const courses = state.courses || [],
      q = search.value.trim().toLowerCase();
    board.replaceChildren();
    for (const b of filter.children) {
      const v = b.dataset.mode;
      b.setAttribute('aria-pressed', mode === v);
      b.textContent =
        ({ all: 'ทั้งหมด', open: 'เปิดรับ', closed: 'ปิดรับ' })[v] +
        ' ' +
        courses.filter((c) => v === 'all' || !!c.active === (v === 'open')).length;
    }
    for (const [i, c] of courses.entries()) {
      if ((mode !== 'all' && !!c.active !== (mode === 'open')) || !(c.name + ' ' + tutor(c)).toLowerCase().includes(q)) continue;
      const card = el('article', 'bd-course-card'),
        head = el('div', 'bd-cover'),
        img = el('div', 'bd-art'),
        info = el('div');
      img.style.setProperty('--art', ['0 0', '100% 0', '0 100%', '100% 100%'][i % 4]);
      if (c.image_url) {
        const pic = el('img');
        pic.alt = '';
        pic.onerror = () => pic.remove();
        pic.src = c.image_url;
        img.append(pic);
      }
      info.append(el('span', 'bd-tag' + (c.active ? '' : ' muted'), c.active ? 'เปิดรับสมัคร' : 'ปิดรับสมัคร'), el('h2', '', c.name), el('p', 'bd-muted', tutor(c)));
      head.append(img, info);
      card.append(head);
      if (c.short_detail) card.append(el('p', 'bd-muted', c.short_detail));
      const packs = el('div', 'bd-offers'),
        api = window.AWCoursePackageManager;
      const rows = demo ? c.packages : api?.summary(c);
      if (rows)
        for (const p of rows.filter((p) => p.enabled)) {
          const val = el('div');
          val.append(el('small', '', p.label), el('strong', '', p.amount == null ? 'ยังไม่ตั้งราคา' : money(p.amount)));
          packs.append(val);
        }
      if (!packs.childElementCount) packs.append(el('span', 'bd-muted', rows ? 'ยังไม่เปิดแพ็กเกจ' : 'ยังโหลดราคาไม่ได้'));
      const bar = el('div', 'bd-actions');
      bar.append(
        button('แก้ไข', () => editor(c), 'bd-secondary', 'edit'),
        button('แพ็กเกจ / ราคา', () => pricing(c), 'bd-primary', 'wallet'),
        button(c.active ? 'ปิดรับ' : 'เปิดรับ', () => toggle(c), c.active ? 'bd-danger' : 'bd-secondary', 'power')
      );
      card.append(packs, bar);
      board.append(card);
    }
    if (!board.children.length) board.append(el('p', 'bd-blank', 'ไม่พบคอร์ส ลองเปลี่ยนคำค้นหาหรือตัวกรอง'));
  }
  heads.append(el('h2', '', 'จัดการคอร์ส'), actions);
  actions.append(button('เพิ่มคอร์ส', () => editor(null), 'bd-primary', 'plus'));
  if (!demo) actions.prepend(button('ราคากลาง', () => go('prices'), 'bd-secondary', 'wallet'));
  search.type = 'search';
  search.placeholder = 'ค้นหาคอร์สหรือชื่อผู้สอน';
  search.setAttribute('aria-label', search.placeholder);
  search.oninput = draw;
  for (const v of ['all', 'open', 'closed']) {
    const b = button('', () => { mode = v; draw(); }, 'bd-filter');
    b.dataset.mode = v;
    filter.append(b);
  }
  tools.append(search, filter);
  note.setAttribute('role', 'status');
  panel.append(heads, tools, note, board);
  root.prepend(panel);
  draw();
})();

(() => {
  const root = document.querySelector('#section-courses .bd-catalog')?.parentElement;
  if (!root || !window.AreWarinAPI?.sb) return;
  const pane = document.createElement('details');
  pane.className = 'course-switches';
  pane.innerHTML =
    '<summary><i class="fa-solid fa-sliders"></i> เปิด–ปิดรับสมัคร <small>หมวดวิชาและรูปแบบเรียน</small></summary><div class="rules15"><div></div><p>ปิดแล้วจะไม่รับใบสมัครใหม่ผ่านหน้าเว็บ คอร์สที่เรียนอยู่ยังใช้ได้ตามเดิม</p><button type="button" class="bd-primary">บันทึกการเปิดรับ</button> <button type="button" class="bd-secondary">จัดการหมวดวิชา</button> <button type="button" class="bd-secondary">แพ็กเกจกลาง</button><p role="status"></p></div>';
  root.querySelector('.bd-between').after(pane);
  const list = pane.querySelector('.rules15>div'),
    status = pane.querySelector('[role=status]'),
    [save, cats, packages] = pane.querySelectorAll('button');
  const db = window.AreWarinAPI.sb;
  const groups = [
    ['BIOARE_CONTENT', 'เรียนเนื้อหา'],
    ['BIOARE_EXAM', 'ตะลุยโจทย์ / สอบ'],
    ['BIOARE_INDIVIDUAL', 'เรียนเดี่ยว'],
    ['BIOARE_GROUP', 'เรียนกลุ่ม']
  ];
  const inputs = groups.map(([key, text]) => {
    const lab = document.createElement('label'),
      i = document.createElement('input');
    i.type = 'checkbox';
    i.dataset.key = key;
    lab.append(i, text);
    list.append(lab);
    return i;
  });
  pane.ontoggle = async () => {
    if (!pane.open) return;
    save.disabled = true;
    status.textContent = 'กำลังตรวจการเปิดรับ…';
    try {
      const conf = await window.AreWarinAPI.getAppConfig();
      for (const input of inputs) input.checked = conf[input.dataset.key] !== 'CLOSE';
      status.textContent = '';
      save.disabled = false;
    } catch {
      status.textContent = 'โหลดการตั้งค่าไม่ได้ กรุณาปิดแล้วเปิดแผงอีกครั้ง';
    }
  };
  const go = (id) => {
    const target = document.getElementById(id);
    if (!target) return;
    document.querySelector('.nav[data-section="' + target.closest('.section').id.slice(8) + '"]')?.click();
    requestAnimationFrame(() => target.scrollIntoView({ block: 'center' }));
  };
  cats.onclick = () => go('categoryList');
  packages.onclick = () => go('systemSettings');
  save.onclick = async () => {
    if (
      ((!inputs[0].checked && !inputs[1].checked) || (!inputs[2].checked && !inputs[3].checked)) &&
      !confirm('จะปิดรับสมัครทุกคอร์สบนหน้าเว็บ ยืนยันหรือไม่')
    )
      return;
    save.disabled = true;
    try {
      const rows = inputs.map((i) => ({ key: i.dataset.key, value: i.checked ? 'OPEN' : 'CLOSE', updated_at: new Date().toISOString() }));
      const { data, error } = await db.from('app_settings').upsert(rows, { onConflict: 'key' }).select('key');
      if (error || data?.length !== rows.length) throw Error();
      status.textContent = 'บันทึกแล้ว · เปิดหน้าสมัครใหม่เพื่อดูผล';
    } catch {
      status.textContent = 'บันทึกไม่ได้ กรุณาตรวจสิทธิ์ผู้จัดการและลองอีกครั้ง';
    } finally {
      save.disabled = false;
    }
  };
})();
