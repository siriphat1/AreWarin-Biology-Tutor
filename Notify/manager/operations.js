(() => {
  const get = (id) => document.getElementById(id),
    db = window.AreWarinAPI?.sb;
  const frame = get('feedbackFrame'),
    stats = get('notifyStats'),
    toggle = get('toggleDispatch'),
    status = get('notifyStatus');
  let enabled = false,
    ai = false;

  async function cloud(file) {
    if (location.protocol === 'file:') return { enabled: false };
    const { data } = await db.auth.getSession();
    if (!data.session) throw Error('กรุณาเข้าสู่ระบบ');
    const response = await fetch('/api/cloud', {
      method: file ? 'POST' : 'GET',
      headers: { Authorization: 'Bearer ' + data.session.access_token, ...(file ? { 'Content-Type': 'application/octet-stream' } : {}) },
      body: file
    });
    if (response.status === 404 && !file) return { enabled: false };
    if (!response.ok) throw Error('เชื่อม Cloudflare ไม่ได้ กรุณาตรวจการตั้งค่า');
    return response.json();
  }

  window.bioareUploadMedia = async (file) => {
    const st = await cloud();
    if (!st.r2) return null;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 3400000)
      throw Error('รูปสำหรับ R2 ต้องเป็น JPG, PNG หรือ WebP ขนาดไม่เกิน 3.4 MB');
    const { url } = await cloud(file);
    if (!url) throw Error('บันทึกรูปไม่ได้');
    return url;
  };

  async function aiState(p_enabled = null, p_limit = null) {
    get('saveBudget').disabled = get('switchMito').disabled = true;
    try {
      const { data, error } = await db.rpc('bioare_mito_admin', { p_enabled, p_limit });
      if (error || !data) throw Error();
      ai = data.enabled;
      get('cloudState').textContent = 'น้อง Mito · Gemini ผ่าน Supabase Edge Functions';
      get('mitoUsage').textContent = (ai ? 'เปิดใช้งาน' : 'ปิดอยู่') + ' · วันนี้ใช้ ' + data.used + ' / ' + data.limit + ' คำขอ';
      get('mitoBudget').value = data.limit;
      get('switchMito').textContent = ai ? 'พักน้อง Mito' : 'เปิดน้อง Mito';
      get('saveBudget').disabled = get('switchMito').disabled = false;
    } catch {
      get('mitoUsage').textContent = 'ตรวจสิทธิ์และการติดตั้ง 07_GEMINI.sql';
    }
  }

  get('geminiProbe').onclick = async () => {
    const button = get('geminiProbe'),
      output = get('geminiResult');
    button.disabled = true;
    output.textContent = 'กำลังทดสอบคำตอบจาก Gemini…';
    try {
      const { data, error } = await db.functions.invoke('bioare-mito', { body: { action: 'diagnostics' } });
      if (error || typeof data?.ok !== 'boolean') {
        const http = error?.context?.status;
        output.textContent =
          http === 401 || http === 403
            ? 'กรุณาเข้าสู่ระบบใหม่ด้วยบัญชี Manager'
            : http === 404
            ? 'ไม่พบ Edge Function bioare-mito'
            : 'ติดต่อ bioare-mito ไม่สำเร็จ ตรวจ Logs ของฟังก์ชันใน Supabase';
        return;
      }
      const reasons = {
        missing_key: 'ยังไม่มี GEMINI_API_KEY ใน Supabase Secrets',
        invalid_key: 'Google ไม่รับคีย์นี้ ให้เปลี่ยน GEMINI_API_KEY ใน Supabase Secrets',
        model: 'ตรวจชื่อโมเดลใน MITO_MODEL หรือ SERINE_AI_MODEL',
        quota: 'ถึงโควตาของ Google ตรวจการใช้งานใน AI Studio ก่อนทดสอบอีกครั้ง',
        access: 'ตรวจสิทธิ์ของคีย์และโมเดลที่ Google AI Studio',
        request: 'Google ไม่รับรูปแบบคำขอ ตรวจเวอร์ชันฟังก์ชันและโมเดล',
        location: 'Google ไม่รองรับพื้นที่ของคำขอนี้ ตรวจพื้นที่ที่รองรับ',
        billing: 'ตรวจการเรียกเก็บเงินของโปรเจกต์ Google AI Studio',
        limit: 'ระบบพักอยู่หรือถึงเพดานคำขอ ตรวจสวิตช์และโควตา BioAre',
        database: 'ตรวจการติดตั้ง 07_GEMINI.sql',
        provider: 'Google ตอบข้อผิดพลาด ลองอีกครั้งหลังจากรอสักครู่',
        busy: 'Gemini ไม่พร้อมให้บริการชั่วคราว รอประมาณหนึ่งนาทีแล้วลองอีกครั้ง',
        network: 'Supabase เชื่อมต่อ Google ไม่สำเร็จ ตรวจ Edge Function Logs',
        timeout: 'Gemini ใช้เวลาตอบเกิน 24 วินาที',
        empty: 'Google ไม่ส่งเนื้อหาคำตอบกลับมา',
        format: 'รูปแบบคำตอบไม่ตรงที่กำหนด ตรวจรุ่นของ bioare-mito',
        blocked: 'Gemini ระงับคำตอบทดสอบ',
        truncated: 'Gemini ตอบไม่จบภายในจำนวนโทเคนที่ตั้งไว้'
      };
      const model = /^gemini-[a-z0-9.-]{2,64}$/i.test(data.model || '') ? ' · ' + data.model : '';
      const http = Number.isInteger(data.upstream) ? ' · Google HTTP ' + data.upstream : '';
      output.textContent =
        (data.ok ? 'Gemini ตอบสำเร็จ' : Object.hasOwn(reasons, data.reason) ? reasons[data.reason] : 'ตรวจรหัสข้อผิดพลาดที่ Supabase → bioare-mito → Logs') +
        http +
        model;
      await aiState();
    } catch {
      output.textContent = 'ตรวจสิทธิ์ Manager และการติดตั้งฟังก์ชัน bioare-mito';
    } finally {
      button.disabled = false;
    }
  };

  get('saveBudget').onclick = () => {
    if (get('mitoBudget').reportValidity()) aiState(null, Number(get('mitoBudget').value));
  };
  get('switchMito').onclick = () => aiState(!ai);

  get('lineProbe').onclick = async () => {
    const probe = get('lineProbe'),
      out = get('lineProbeResult');
    probe.disabled = true;
    out.textContent = 'กำลังตรวจสอบ…';
    try {
      const { data, error } = await db.functions.invoke('bioare-notify', { body: { action: 'diagnostics' } });
      if (error || typeof data?.bot !== 'boolean') throw Error();
      out.textContent =
        [
          data.liff ? `รหัส LIFF ตรงกับ Channel ${data.loginChannelId || ''} ✓` : 'ตรวจ LIFF ID กับ Channel ID',
          data.bot ? `เชื่อม LINE OA "${data.botName || 'OK'}"${data.botBasicId ? ' (' + data.botBasicId + ')' : ''} สำเร็จ ✓` : 'ตรวจโทเคน Messaging API',
          data.cronKey ? 'ตั้งคีย์ Cron แล้ว ✓' : 'ยังไม่พบ BIOARE_CRON_SECRET ใน Edge Functions → Secrets',
          data.promptpay ? 'ตั้ง PromptPay QR แล้ว ✓' : 'ยังไม่พบ BIOARE_PROMPTPAY_ID (สำหรับ QR อัตโนมัติในการ์ดแจ้งยอด)',
          data.webhookSecret ? 'ตั้ง LINE_CHANNEL_SECRET (บอทกลุ่ม) แล้ว ✓' : 'ยังไม่พบ LINE_CHANNEL_SECRET (สำหรับเชิญบอทเข้ากลุ่ม LINE)'
        ].join(' · ');
    } catch {
      out.textContent = 'ตรวจสอบไม่ได้ กรุณาตรวจสิทธิ์ Manager และ Edge Function bioare-notify';
    } finally {
      probe.disabled = false;
    }
  };

  // Mount Test LINE Card panel & Dispatch Now button directly into #section-notify
  function mountLineTestBox() {
    const sec = get('section-notify');
    if (!sec || get('bioLineTestCardBox')) return;
    const box = document.createElement('div');
    box.id = 'bioLineTestCardBox';
    box.className = 'studio-box notify-admin';
    box.innerHTML = `
      <h2>🧪 ทดสอบส่งการ์ดแจ้งเตือน LINE (ไม่หักชั่วโมงจริง)</h2>
      <p>เลือกนักเรียนหรือสมาชิกที่เชื่อม LINE OA แล้ว เพื่อส่งการ์ด Flex Card ทดสอบเข้าแชต LINE จริงทันที</p>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;margin:12px 0">
        <label style="display:block;font-size:13px;font-weight:700;color:#4f3e80">ผู้รับที่เชื่อม LINE แล้ว
          <select id="ntTestUser" style="width:100%;margin-top:5px;padding:10px 12px;border-radius:12px;border:1.5px solid #dfd7f8;background:#fcfaff"></select>
        </label>
        <label style="display:block;font-size:13px;font-weight:700;color:#4f3e80">ประเภทการ์ดทดสอบ
          <select id="ntTestKind" style="width:100%;margin-top:5px;padding:10px 12px;border-radius:12px;border:1.5px solid #dfd7f8;background:#fcfaff">
            <option value="attendance">⏱ การ์ดสรุปลงเวลาเรียน (หลังจบคาบ)</option>
            <option value="paid">🧾 การ์ดใบเสร็จรับเงิน / ยืนยันชำระ (มีปุ่มเปิด PDF)</option>
            <option value="paid_hourly">💚 การ์ดรับชำระรายชั่วโมง</option>
            <option value="hour16">📲 การ์ดแจ้งยอดรายชั่วโมง (+ QR พร้อมเพย์)</option>
            <option value="late">💳 การ์ดรอชำระ / นัดชำระ (+ QR พร้อมเพย์)</option>
            <option value="low">🔥 การ์ดคอร์สใกล้หมด (Progress + ปุ่มต่อคอร์ส)</option>
            <option value="end">🎓 การ์ดเรียนครบ 100% (วงกลมสถานะ + ต่อคอร์ส)</option>
            <option value="holiday">📅 การ์ดประกาศวันหยุด BioAre</option>
            <option value="remind">⏰ การ์ดเตือนก่อนเริ่มเรียน 30 นาที (คลาสปกติ)</option>
            <option value="group_remind">👥 การ์ดเตือนคลาสกลุ่มก่อนเรียน 30 นาที (บอทกลุ่ม LINE)</option>
            <option value="inst1">🟣 การ์ดแบ่งชำระงวดที่ 1 เสร็จสิ้น</option>
            <option value="inst2">🔔 การ์ดแจ้งเตือนชำระผ่อนงวดที่ 2 (+ QR)</option>
            <option value="instpaid">🎉 การ์ดชำระผ่อนครบทั้ง 2 งวดแล้ว (100%)</option>
            <option value="course">📚 การ์ดเปิดคอร์สเรียนแล้ว</option>
            <option value="test">✅ การ์ดทดสอบเชื่อมต่อ LINE</option>
          </select>
        </label>
      </div>
      <div class="studio-actions">
        <button type="button" id="ntSendTestBtn" style="background:linear-gradient(135deg,#06c755,#059e44);color:#fff;border:0">📲 ส่งการ์ดทดสอบเข้า LINE</button>
        <button type="button" id="ntDispatchNowBtn">⚡ ส่งคิวแจ้งเตือนที่ค้างทันที</button>
        <button type="button" id="ntOpenHolidayBtn" style="background:#e4f8fa;color:#136578;border:1px solid #b7e5ec">📅 เพิ่ม / จัดการวันหยุด</button>
        <button type="button" id="ntReloadRecipients">↻ โหลดรายชื่อ LINE</button>
      </div>
      <p id="ntTestResult" role="status" style="margin-top:10px;font-weight:700"></p>
    `;
    sec.append(box);

    const readInvokeErr = async (error) => {
      const res = error?.context;
      const status = res?.status;
      let payload = null;
      let rawText = '';
      if (res) {
        try { payload = await res.clone().json(); } catch {
          try { rawText = (await res.clone().text()).slice(0, 200); } catch {}
        }
      }
      if (payload?.message) return payload.message;
      const code = payload?.error || '';
      if (code === 'setup' && status === 400) return 'Edge Function bioare-notify บน Supabase ยังเป็นเวอร์ชันเก่า (ยังไม่ได้ Deploy รุ่น 20.2 ที่รองรับปุ่มทดสอบ)';
      if (code === 'not_linked' || status === 404) return 'บัญชีที่เลือกยังไม่ได้เชื่อม LINE OA (ให้เลือกผู้รับคนอื่นที่เชื่อมแล้ว หรือเชื่อมที่ bioare.online/Notify ก่อน)';
      if (code === 'forbidden' || status === 403) return 'บัญชีนี้ไม่มีสิทธิ์ Manager';
      if (code === 'login' || status === 401) return 'เซสชันหมดอายุ กรุณารีเฟรชหน้าแล้วเข้าสู่ระบบ Manager ใหม่';
      if (status >= 500) return `bioare-notify มีปัญหา (HTTP ${status}${code ? ' · ' + code : ''}${payload?.detail ? ' · ' + payload.detail : rawText ? ' · ' + rawText : ''}) — ตรวจว่าอัปครบ 5 ไฟล์ (รวม qr20.js) และตั้ง LINE_CHANNEL_ACCESS_TOKEN แล้ว`;
      return `${error?.message || 'ติดต่อ bioare-notify ไม่สำเร็จ'}${status ? ' (HTTP ' + status + (code ? ' · ' + code : '') + ')' : ''}`;
    };

    get('ntOpenHolidayBtn').onclick = () => window.openHolidayStudio?.();
    get('ntReloadRecipients').onclick = loadLineRecipients;
    get('ntSendTestBtn').onclick = async () => {
      const btn = get('ntSendTestBtn');
      const out = get('ntTestResult');
      const sel = get('ntTestUser');
      const kind = get('ntTestKind').value;
      btn.disabled = true;
      out.textContent = 'กำลังส่งการ์ดทดสอบเข้า LINE…';
      try {
        const opt = sel.selectedOptions[0];
        const { data, error } = await db.functions.invoke('bioare-notify', {
          body: {
            action: 'test-push',
            userId: sel.value || undefined,
            studentName: opt?.dataset?.name || undefined,
            cardType: kind
          }
        });
        if (error) throw new Error(await readInvokeErr(error));
        if (!data?.ok) throw new Error(data?.message || data?.error || 'ส่งไม่สำเร็จ');
        out.textContent = `✓ ส่งการ์ดทดสอบถึง "${data.recipientName}" เข้า LINE เรียบร้อยแล้ว!`;
      } catch (err) {
        out.textContent = `ส่งไม่สำเร็จ: ${err?.message || 'ตรวจการ Deploy bioare-notify และ LINE_CHANNEL_ACCESS_TOKEN'}`;
      } finally {
        btn.disabled = false;
      }
    };

    get('ntDispatchNowBtn').onclick = async () => {
      const btn = get('ntDispatchNowBtn');
      const out = get('ntTestResult');
      btn.disabled = true;
      out.textContent = 'กำลังส่งคิวแจ้งเตือนที่ค้างอยู่…';
      try {
        const { data, error } = await db.functions.invoke('bioare-notify', { body: { action: 'dispatch-now' } });
        if (error) throw new Error(await readInvokeErr(error));
        if (!data?.ok) throw new Error(data?.error || 'ส่งคิวไม่สำเร็จ');
        out.textContent = `✓ ประมวลผลคิวแล้ว ${data.processed || 0} รายการ · ส่งเข้า LINE สำเร็จ ${data.sent || 0} ข้อความ${data.groupSent ? ` (เตือนกลุ่ม LINE ${data.groupSent} กลุ่ม)` : ''}`;
        refresh();
      } catch (err) {
        out.textContent = `ส่งคิวไม่สำเร็จ: ${err?.message || 'ตรวจการตั้งค่า LINE'}`;
      } finally {
        btn.disabled = false;
      }
    };
  }

  async function loadLineRecipients() {
    mountLineTestBox();
    const sel = get('ntTestUser');
    if (!sel) return;
    sel.innerHTML = '<option value="">กำลังโหลดรายชื่อ…</option>';
    try {
      const { data, error } = await db.rpc('bioare_line_recipients19');
      if (error || !Array.isArray(data)) throw Error();
      if (!data.length) {
        sel.innerHTML = '<option value="">ยังไม่มีบัญชีที่เชื่อม LINE (จะลองส่งเข้าบัญชีที่ล็อกอินอยู่)</option>';
        return;
      }
      sel.replaceChildren();
      for (const r of data) {
        const opt = new Option(
          `${r.name}${r.nickname ? ' (' + r.nickname + ')' : ''} · ${r.code}${r.notify_enabled === false ? ' [ปิดรับแจ้งเตือน]' : ''}`,
          r.user_id
        );
        opt.dataset.name = r.name || '';
        sel.add(opt);
      }
    } catch {
      sel.innerHTML = '<option value="">รัน BIOARE_19.sql เพื่อแสดงรายชื่อ LINE · กดส่งเพื่อทดสอบบัญชีตัวเอง</option>';
    }
  }

  async function refresh(value = null) {
    toggle.disabled = true;
    status.textContent = 'กำลังตรวจสอบ…';
    try {
      const { data, error } = await db.rpc('bioare_notify_admin', { p_enabled: value });
      if (error || !data) throw Error();
      enabled = data.enabled;
      stats.replaceChildren();
      for (const [key, label] of [
        ['linked', 'บัญชีที่ผูก LINE'],
        ['sent', 'ส่งสำเร็จใน 24 ชม.'],
        ['retry', 'รอส่งซ้ำ'],
        ['failed', 'ส่งไม่สำเร็จ']
      ]) {
        const item = document.createElement('div'),
          num = document.createElement('strong');
        num.textContent = data[key] ?? 0;
        item.append(num, label);
        stats.append(item);
      }
      status.textContent = enabled ? 'เปิดใช้งานคิวส่ง LINE อัตโนมัติอยู่ ✓' : 'พักคิวส่ง LINE อัตโนมัติอยู่';
      toggle.textContent = enabled ? 'พักการส่งอัตโนมัติ' : 'เปิดคิวส่งอัตโนมัติ';
      toggle.disabled = false;
    } catch {
      stats.replaceChildren();
      status.textContent = 'ยังโหลดข้อมูลไม่ได้ ตรวจสิทธิ์ Manager และการติดตั้ง 04_LINE.sql';
    }
  }

  toggle.onclick = () => {
    if (confirm(enabled ? 'พักการส่ง LINE อัตโนมัติหรือไม่?' : 'เปิดคิวส่งแจ้งเตือน LINE อัตโนมัติสำหรับผู้ที่ผูกบัญชีแล้วหรือไม่?')) refresh(!enabled);
  };
  get('reloadNotify').onclick = () => {
    refresh();
    loadLineRecipients();
  };
  document.querySelector('.nav[data-section="notify"]')?.addEventListener('click', () => {
    refresh();
    aiState();
    loadLineRecipients();
  });

  const panel = get('section-feedback'),
    app = get('app');
  const showFeedback = () => {
    if (!app.classList.contains('hidden') && panel.classList.contains('active') && !frame.hasAttribute('src')) {
      frame.src = frame.dataset.src;
    }
  };
  const watch = new MutationObserver(showFeedback);
  watch.observe(panel, { attributes: true, attributeFilter: ['class'] });
  watch.observe(app, { attributes: true, attributeFilter: ['class'] });
  showFeedback();
  db?.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT') {
      frame.removeAttribute('src');
      stats.replaceChildren();
      toggle.disabled = true;
    }
  });
})();

(() => {
  const root = document.getElementById('section-library'),
    app = document.getElementById('app'),
    frame = document.getElementById('libraryStudioFrame'),
    status = document.getElementById('studioPermissions'),
    db = window.AreWarinAPI?.sb;
  if (!root || !db) return;
  let seq = 0;
  function clear() {
    seq++;
    frame.hidden = true;
    frame.removeAttribute('src');
    status.textContent = 'กำลังตรวจสิทธิ์ผู้จัดการ';
  }
  async function sync() {
    if (app.classList.contains('hidden')) {
      clear();
      return;
    }
    if (!root.classList.contains('active') || frame.hasAttribute('src')) return;
    const token = ++seq;
    try {
      const { data, error } = await db.rpc('is_manager');
      if (token !== seq) return;
      if (error || data !== true) throw Error();
      status.textContent = 'เพิ่มและแก้ไขหนังสือ ชีท ข้อสอบ และกำหนดสิทธิ์การอ่าน';
      frame.src = '../library/index.html?studio=manager&v=14';
      frame.hidden = false;
    } catch {
      status.textContent = 'เข้าได้เฉพาะบัญชีผู้จัดการ กรุณาตรวจสิทธิ์ในระบบ';
    }
  }
  const watch = new MutationObserver(sync);
  for (const n of [root, app]) watch.observe(n, { attributes: true, attributeFilter: ['class'] });
  db.auth.onAuthStateChange((e) => {
    if (e === 'SIGNED_OUT') clear();
  });
  sync();
})();
