'use strict';
(async () => {
  const endpoint = 'https://bioare.online/Notify/index.html';
  const params = new URLSearchParams(location.search);
  const KEEP_KEYS = ['login', 'link', 'course', 'title', 'return', 'section', 'class', 'code', 'group', 'returning', 'action', 'pwa_code'];
  const isStandalone = !!window.navigator.standalone || window.matchMedia?.('(display-mode: standalone)')?.matches === true;
  const redirect = new URL(endpoint);
  for (const k of KEEP_KEYS) {
    if (params.has(k)) redirect.searchParams.set(k, params.get(k));
  }
  if (location.origin + location.pathname !== endpoint) {
    if (params.has('code') || params.has('liff.state') || params.has('error')) {
      document.getElementById('msg').textContent = 'ที่อยู่รับกลับจาก LINE ไม่ตรงกับเว็บ BioAre กรุณาเริ่มใหม่ที่ bioare.online';
      const link = document.createElement('a');
      link.href = endpoint + '?login=1';
      link.className = 'primary';
      link.textContent = 'เข้าสู่ระบบใหม่';
      document.getElementById('msg').after(link);
      return;
    }
    location.replace(redirect.href);
    return;
  }

  const cfg = window.AREWARIN_CONFIG;
  const db = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, { auth: { detectSessionInUrl: false } });
  const btn = document.getElementById('action');
  const msg = document.getElementById('msg');

  const request = async (action, idToken, extra = {}) => {
    if (['link', 'login', 'signup'].includes(action) && !idToken && !extra.liffAccessToken) throw Error('openid');
    const { data, error } = await db.functions.invoke('bioare-notify', { body: { ...extra, action, idToken } });
    if (error || data?.error) {
      let reason = data?.error;
      try { reason = (await error.context.json()).error; } catch {}
      throw Error(reason || 'connection');
    }
    return data;
  };

  let version = 0, appId = '';
  const messages = {
    line_expired: ['L01', 'การยืนยัน LINE หมดเวลาแล้ว กรุณาเข้าใหม่'],
    line_rejected: ['L02', 'LINE ไม่รับข้อมูลยืนยันครั้งนี้ กรุณาเริ่มเข้าใหม่'],
    line_channel: ['L03', 'บัญชี LINE Login กับแอป BioAre ใช้ Channel ไม่ตรงกัน กรุณาแจ้งทีมงาน'],
    line_identity: ['L04', 'ตรวจสอบตัวตนจาก LINE ไม่สำเร็จ กรุณาเข้าใหม่'],
    openid: ['L05', 'อ่านสิทธิ์บัญชี LINE ไม่ได้ กรุณาเปิดจากลิงก์เข้าสู่ระบบอีกครั้ง'],
    line_profile: ['L06', 'LINE ยังไม่ได้ให้สิทธิ์อ่านโปรไฟล์ กรุณาตรวจการอนุญาต'],
    line_network: ['L07', 'การเชื่อมต่อกับ LINE ขัดข้อง กรุณาลองอีกครั้ง'],
    callback: ['L08', 'LINE ยังไม่ยืนยันการเข้าสู่ระบบ กรุณาลองใหม่ในเบราว์เซอร์เดิม'],
    sdk: ['L09', 'เปิดบริการ LINE ไม่สำเร็จ กรุณาตรวจอินเทอร์เน็ตแล้วลองอีกครั้ง'],
    setup: ['L10', 'การตั้งค่า LINE Login ยังไม่พร้อม กรุณาแจ้งทีมงาน'],
    line_registry: ['B01', 'เปิดทะเบียนบัญชี LINE ไม่สำเร็จ กรุณาแจ้งทีมงาน'],
    account_lookup: ['B02', 'ตรวจสิทธิ์สมาชิกไม่ได้ กรุณาลองอีกครั้ง'],
    account: ['B03', 'ตรวจสอบบัญชีสมาชิกไม่ได้ กรุณาแจ้งทีมงาน'],
    session_link: ['B04', 'สร้างลิงก์เข้าห้องเรียนไม่สำเร็จ กรุณาแจ้งทีมงาน'],
    session: ['B05', 'บันทึกการเข้าสู่ระบบไม่ได้ กรุณาอนุญาตการจัดเก็บข้อมูลเว็บไซต์'],
    creation: ['B06', 'สร้างบัญชีไม่ได้ กรุณาตรวจสอบกับทีมงาน'],
    server_unavailable: ['B07', 'บริการสมาชิกขัดข้อง กรุณาลองอีกครั้ง'],
    rate_limit: ['B08', 'มีการลองหลายครั้ง กรุณารอสักครู่ก่อนเข้าใหม่'],
    staff: ['B09', 'บัญชีทีมงานกรุณาเข้าสู่ระบบด้วยอีเมล'],
    link_conflict: ['B10', 'LINE นี้เชื่อมกับสมาชิกอื่นแล้ว กรุณาติดต่อทีมงาน'],
    login: ['B11', 'เซสชันสมาชิกหมดเวลา กรุณาเข้าสู่ระบบใหม่'],
    signup_input: ['B12', 'กรุณาตรวจชื่อและยืนยันความยินยอม'],
    not_available: ['B15', 'บริการเข้าสู่ระบบเดิมตรวจสอบข้อมูลไม่ได้ กรุณาลองใหม่หรือแจ้งทีมงาน'],
    connection: ['B18', 'ยังติดต่อระบบสมาชิกไม่ได้ กรุณาตรวจอินเทอร์เน็ตแล้วลองใหม่']
  };

  function explain(error) {
    const key = error?.message;
    const [code, description] = Object.prototype.hasOwnProperty.call(messages, key) ? messages[key] : messages.connection;
    return description + '  ·  ' + code;
  }

  const inner = params.get('liff.state');
  if (inner?.includes('?')) {
    const values = new URLSearchParams(inner.slice(inner.indexOf('?') + 1));
    for (const k of KEEP_KEYS) if (values.has(k) && !params.has(k)) params.set(k, values.get(k));
  }

  const callback = params.has('code') || params.has('liff.state') || params.has('error');
  const cached = (key) => { try { return sessionStorage.getItem(key); } catch { return null; } };
  const save = (key, val) => { try { if (val) sessionStorage.setItem(key, val); else sessionStorage.removeItem(key); } catch {} };

  const saved = cached('bioare-login-target');
  const prev = saved ? new URL(saved, location.href).searchParams : new URLSearchParams();
  const login = params.get('login') === '1' || (!params.has('link') && callback && !!saved && !!cached('bioare-line-return'));
  const pwaCodeMode = params.get('pwa_code') === '1' || (callback && cached('bioare-pwa-code-mode') === '1');
  if (params.get('pwa_code') === '1') save('bioare-pwa-code-mode', '1');
  const dest = new URL('../register/index.html', location.href);

  for (const k of ['course', 'title', 'return', 'section', 'class', 'code', 'group', 'returning', 'action']) {
    const value = params.get(k) ?? (callback ? prev.get(k) : null);
    if (value) dest.searchParams.set(k, value);
  }
  if (!callback) save('bioare-login-target', login ? dest.pathname + dest.search : null);

  // Anti-freeze guard: if a standalone installed PWA lands on ?login=1 without callback,
  // send it back to the in-app 6-digit LINE pairing screen instead of bouncing into Safari and freezing!
  if (login && isStandalone && !callback && !pwaCodeMode) {
    const appLogin = new URL('../register/index.html', location.href);
    appLogin.searchParams.set('view', 'login');
    appLogin.searchParams.set('pwa_line', '1');
    for (const [k, v] of dest.searchParams) appLogin.searchParams.set(k, v);
    location.replace(appLogin.href);
    return;
  }

  // Also unfreeze cleanly if standalone PWA returns to foreground while stuck on Notify
  let leftForLine = false;
  const unfreezeStandalone = () => {
    if (!isStandalone || !leftForLine || document.hidden) return;
    leftForLine = false;
    msg.innerHTML =
      '<div style="padding:14px;border-radius:20px;background:#f4efff;color:#302956;text-align:center;line-height:1.6">' +
      '<b>ระบบเปิดหน้ายืนยัน LINE ไปที่เบราว์เซอร์แล้ว</b><br>' +
      '<small style="color:#605694">หากได้รหัส 6 หลักจาก Safari/เบราว์เซอร์แล้ว กดปุ่มด้านล่างเพื่อกลับไปกรอกเข้าสู่ระบบในแอปได้เลยครับ</small>' +
      '</div>';
    control('🔑 กลับไปใส่รหัส 6 หลักในแอป BioAre', () => {
      location.replace('../register/index.html?view=login&pwa_line=1');
    });
  };
  document.addEventListener('visibilitychange', unfreezeStandalone);
  window.addEventListener('pageshow', unfreezeStandalone);

  async function showPwaCodeHandoff() {
    save('bioare-pwa-code-mode', null);
    save('bioare-login-target', null);
    save('bioare-line-return', null);
    btn.hidden = true;
    const h2 = document.querySelector('#account h2');
    const p1 = document.querySelector('#account p');
    const p2 = document.querySelector('#account p+p');
    if (h2) h2.textContent = 'รหัสเข้าแอป BioAre Classphere';
    if (p1) p1.textContent = 'ยืนยันตัวตนด้วย LINE เรียบร้อยแล้ว! นำรหัส 6 หลักด้านล่างไปกรอกในแอปบนหน้าจอโฮมของคุณได้เลย';
    if (p2) p2.textContent = '';
    msg.textContent = 'กำลังสร้างรหัสเข้าแอป 6 หลัก…';
    try {
      const { data, error } = await db.functions.invoke('bioare-notify', { body: { action: 'issue-pwa-code' } });
      if (error || !data?.ok || !data?.code) {
        throw new Error(data?.message || 'สร้างรหัสเข้าแอปไม่สำเร็จ');
      }
      const rawCode = String(data.code);
      const pretty = rawCode.slice(0, 3) + ' ' + rawCode.slice(3);
      msg.innerHTML =
        '<div style="padding:18px 16px;border-radius:24px;background:linear-gradient(135deg,#f4efff,#fcecff);text-align:center;box-shadow:0 14px 32px -18px #6942c660">' +
          '<div style="font-size:12px;font-weight:750;color:#097361;margin-bottom:6px">✅ ยืนยัน LINE สำเร็จแล้ว (ใช้ได้ภายใน ' + Number(data.expiresInMinutes || 10) + ' นาที)</div>' +
          '<div style="font:800 34px/1.2 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.14em;color:#5136aa;background:#fff;padding:14px 18px;border-radius:18px;margin:8px 0 12px;box-shadow:0 8px 20px -14px #5136aa70;user-select:all">' + pretty + '</div>' +
          '<button type="button" id="copyPwaCodeBtn" class="primary" style="width:100%;border-radius:99px;margin:0 0 10px">📋 คัดลอกรหัส 6 หลัก</button>' +
          '<div style="font-size:12.5px;color:#5a4d82;line-height:1.6"><b>ขั้นตอนถัดไป:</b> สลับกลับไปที่แอป <b>BioAre Classphere</b> บนหน้าจอโฮม แล้ววางรหัสนี้เพื่อเข้าสู่ระบบทันที (ครั้งต่อไปไม่ต้องกรอกอีก)</div>' +
          '<button type="button" id="regenPwaCodeBtn" class="link" style="margin-top:8px;font-size:12px">↻ ขอรหัสใหม่</button>' +
        '</div>';
      const copyBtn = document.getElementById('copyPwaCodeBtn');
      copyBtn.onclick = async () => {
        let copied = false;
        try { if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(rawCode); copied = true; } } catch {}
        if (!copied) {
          try {
            const ta = document.createElement('textarea'); ta.value = rawCode;
            ta.style.cssText = 'position:fixed;opacity:0'; document.body.append(ta);
            ta.select(); copied = document.execCommand('copy'); ta.remove();
          } catch {}
        }
        copyBtn.textContent = copied ? '✓ คัดลอกแล้ว! สลับกลับไปที่แอป BioAre ได้เลย' : 'รหัสของคุณ: ' + rawCode;
      };
      document.getElementById('regenPwaCodeBtn').onclick = () => showPwaCodeHandoff();
      const bottomLink = document.querySelector('#account a:last-child');
      if (bottomLink) {
        bottomLink.hidden = false;
        bottomLink.textContent = 'หรือเปิดหน้าสมาชิกบนเบราว์เซอร์นี้ต่อ →';
        bottomLink.href = dest.href;
        bottomLink.onclick = null;
      }
    } catch (err) {
      msg.textContent = err?.message || 'สร้างรหัสเข้าแอปไม่สำเร็จ กำลังเปิดหน้าสมาชิกบนเบราว์เซอร์นี้…';
      control('ลองสร้างรหัส 6 หลักอีกครั้ง', () => showPwaCodeHandoff());
      const bottomLink = document.querySelector('#account a:last-child');
      if (bottomLink) {
        bottomLink.hidden = false;
        bottomLink.textContent = 'เข้าหน้าสมาชิกบนเบราว์เซอร์นี้แทน →';
        bottomLink.href = dest.href;
        bottomLink.onclick = null;
      }
    }
  }

  function retry(error) {
    const liff = window.liff;
    const reset = ['line_expired', 'line_rejected', 'openid', 'callback', 'not_available', 'line_profile'].includes(error?.message);
    const uri = new URL(endpoint);
    uri.searchParams.set(login ? 'login' : 'link', '1');
    for (const [key, value] of dest.searchParams) {
      if (['course', 'title', 'return', 'section', 'class', 'code', 'group', 'returning', 'action'].includes(key)) uri.searchParams.set(key, value);
    }
    save('bioare-line-return', null);
    if (reset && appId && liff?.isInClient?.() && /^\d+-[a-zA-Z0-9]+$/.test(appId)) {
      location.replace('https://liff.line.me/' + appId + uri.search);
      return;
    }
    if (reset && liff) { try { if (!liff.isInClient?.() && liff.isLoggedIn()) liff.logout(); } catch {} }
    location.replace(uri.href);
  }

  function problem(e) {
    if (login) document.querySelector('#account a:last-child').hidden = false;
    msg.textContent = explain(e);
    msg.dataset.error = '1';
    control(login ? 'ลองเข้าสู่ระบบด้วย LINE อีกครั้ง' : 'ลองเชื่อม LINE อีกครั้ง', () => retry(e));
  }

  async function lineRequest(action, extra = {}) {
    const liff = window.liff;
    const id = liff.getIDToken();
    if (id) {
      try { return await request(action, id, extra); }
      catch (e) { if (e.message !== 'line_expired' || version !== 18) throw e; }
    }
    const token = version === 18 && liff.getAccessToken?.();
    if (!token) throw Error(id ? 'line_expired' : 'openid');
    return request(action, undefined, { ...extra, liffAccessToken: token });
  }

  const control = (text, fn) => {
    btn.hidden = false;
    btn.textContent = text;
    btn.onclick = async () => {
      btn.disabled = true;
      try { await fn(); } catch (e) { problem(e); } finally { btn.disabled = false; }
    };
  };

  const finish = (email = false) => {
    save('bioare-login-target', null);
    save('bioare-line-return', null);
    if (email) {
      const reg = new URL('../register/index.html', location.href);
      reg.searchParams.set('view', 'login');
      reg.searchParams.set('connect_line', '1');
      location.replace(reg.href);
      return;
    }
    dest.searchParams.set('view', 'login');
    dest.searchParams.set('signed_in', 'line');
    location.replace(dest.href);
  };

  const formatPhone = (raw) => {
    const d = String(raw || '').replace(/\D/g, '').slice(0, 10);
    if (d.length > 6) return d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6);
    if (d.length > 3) return d.slice(0, 3) + '-' + d.slice(3);
    return d;
  };
  const GRADE_OPTIONS = ['ป.4', 'ป.5', 'ป.6', 'ม.1', 'ม.2', 'ม.3', 'ม.4', 'ม.5', 'ม.6', 'ปี 1', 'ปี 2', 'ปี 3', 'ปี 4', 'ซิ่ว / เตรียมสอบเข้า', 'มหาวิทยาลัย', 'บุคคลทั่วไป'];
  const gradeListHtml = () => '<datalist id="lineGradePresets">' + GRADE_OPTIONS.map((g) => `<option value="${g}"></option>`).join('') + '</datalist>';
  const escAttr = (v) => String(v || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  async function saveMemberProfile(profile) {
    if (!profile) return;
    const data = {};
    if (profile.name) { data.full_name = profile.name; data.card_name = profile.name; }
    if (profile.phone) data.phone = profile.phone;
    if (profile.grade) data.grade = profile.grade;
    if (profile.school) data.school = profile.school;
    if (!Object.keys(data).length) return;
    try { await db.auth.updateUser({ data }); } catch {}
    try {
      await db.rpc('bioare_update_student_profile19', {
        p_grade: profile.grade || null,
        p_school: profile.school || null,
        p_nickname: null,
        p_phone: profile.phone || null
      });
    } catch {}
  }

  async function registerLine() {
    document.querySelector('#account h2').textContent = 'สมัครสมาชิกด้วย LINE';
    document.querySelector('#account p').textContent = 'กรอกข้อมูลนักเรียนครั้งแรก ใช้ LINE เข้าเรียนและสมัครคอร์สได้ทันทีโดยไม่ต้องกรอกซ้ำ';
    document.querySelector('#account p+p').textContent = 'ถ้ามีคอร์สหรือบัญชีเดิมอยู่แล้ว ให้เข้าสู่ระบบด้วยอีเมลเดิมแล้วเชื่อม LINE เพื่อเก็บประวัติการเรียนไว้';
    btn.hidden = true;
    document.querySelector('#account a:last-child').hidden = true;
    msg.textContent = '';
    const form = document.createElement('form');
    form.className = 'join-line';
    form.innerHTML =
      '<label>ชื่อและนามสกุล <span class="req">*</span><input type="text" name="fullName" required maxlength="80" autocomplete="name" placeholder="ชื่อ-นามสกุลที่จะแสดงบนบัตรนักเรียน"></label>' +
      '<div class="join-row">' +
      '<label>เบอร์โทรศัพท์ <span class="req">*</span><input type="tel" name="phone" required maxlength="12" inputmode="tel" autocomplete="tel" placeholder="08x-xxx-xxxx"></label>' +
      '<label>ระดับชั้น <span class="req">*</span><input type="text" name="grade" required maxlength="60" list="lineGradePresets" placeholder="เช่น ม.5, ม.6, ปี 1"></label>' +
      '</div>' +
      gradeListHtml() +
      '<label>โรงเรียน / สถานศึกษา <span class="req">*</span><input type="text" name="school" required maxlength="120" placeholder="เช่น โรงเรียนเตรียมอุดมศึกษา"></label>' +
      '<label class="join-option"><input type="checkbox" name="consent" required checked><span>ยินยอมให้ BioAre เก็บชื่อ เบอร์โทร ระดับชั้น โรงเรียน และรหัสผู้ใช้ LINE สำหรับสร้างบัญชีและเข้าสู่ระบบ</span></label>' +
      '<label class="join-option"><input type="checkbox" name="notifications" checked><span>รับแจ้งเตือนกำหนดชำระเงิน เวลาเรียน และข่าวสารห้องเรียนผ่าน LINE</span></label>' +
      '<p role="alert"></p>' +
      '<button class="primary" type="submit">สมัครและเข้าหน้าสมาชิก →</button>' +
      '<button type="button" class="link">มีบัญชีเดิม · เชื่อมด้วยอีเมล</button>';
    const phoneInput = form.elements.phone;
    phoneInput.addEventListener('input', () => { phoneInput.value = formatPhone(phoneInput.value); });
    const existing = form.querySelector('[type=button]');
    existing.onclick = () => finish(true);
    const submit = form.querySelector('[type=submit]');
    const error = form.querySelector('[role=alert]');
    msg.append(form);
    form.onsubmit = async (e) => {
      e.preventDefault();
      if (submit.disabled) return;
      const name = form.elements.fullName.value.trim();
      const phone = formatPhone(form.elements.phone.value);
      const phoneDigits = phone.replace(/\D/g, '');
      const grade = form.elements.grade.value.trim();
      const school = form.elements.school.value.trim();
      if (!name || /[<>]/.test(name)) { error.textContent = 'กรุณากรอกชื่อและนามสกุลให้ถูกต้อง'; form.elements.fullName.focus(); return; }
      if (phoneDigits.length < 9) { error.textContent = 'กรุณากรอกเบอร์โทรศัพท์อย่างน้อย 9–10 หลัก'; phoneInput.focus(); return; }
      if (!grade || /[<>]/.test(grade)) { error.textContent = 'กรุณาระบุระดับชั้น'; form.elements.grade.focus(); return; }
      if (!school || /[<>]/.test(school)) { error.textContent = 'กรุณาระบุชื่อโรงเรียนหรือสถานศึกษา'; form.elements.school.focus(); return; }
      error.textContent = '';
      submit.disabled = true;
      existing.disabled = true;
      submit.textContent = 'กำลังสร้างบัญชี…';
      try {
        const profile = { name, phone, grade, school };
        const result = await lineRequest('signup', {
          name,
          phone,
          grade,
          school,
          consent: form.elements.consent.checked,
          notifications: form.elements.notifications.checked
        });
        await accept(result, profile);
      } catch (err) {
        if (['line_expired', 'line_rejected', 'session', 'openid', 'session_link', 'line_channel'].includes(err.message)) {
          problem(err);
          return;
        }
        error.textContent = explain(err);
        submit.disabled = false;
        existing.disabled = false;
        submit.textContent = 'ลองอีกครั้ง';
      }
    };
  }

  async function signIn() {
    msg.textContent = 'กำลังตรวจบัญชีสมาชิก BioAre…';
    btn.hidden = true;
    const data = await lineRequest('login');
    if (data.needsLink && data.canSignup) return registerLine();
    if (data.needsLink) {
      msg.textContent = 'บัญชี LINE นี้ยังไม่ได้ผูกกับ BioAre ให้เข้าสู่ระบบด้วยอีเมล แล้วเลือกตั้งค่า LINE ในหน้าสมาชิก';
      btn.hidden = true;
      return;
    }
    return accept(data);
  }

  async function checkFriend(data) {
    if (data?.notice !== 'accepted' || !window.liff?.getFriendship) return;
    try {
      const rel = await Promise.race([window.liff.getFriendship(), new Promise(resolve => setTimeout(resolve, 1800))]);
      if (rel?.friendFlag === false) data.notice = 'friend';
    } catch { /* Some LINE Login channels have no linked OA. Keep sign-in available. */ }
  }
  function noticeText(data) {
    if (data.notifications === false) return 'พักการแจ้งเตือนอยู่';
    if (data.pushConfigured === false) return 'รอแอดมินเปิดระบบส่งข้อความ LINE';
    const messages = {
      setup: 'กรุณาแจ้งครูให้ตรวจการตั้งค่า LINE',
      friend: 'กรุณาเพิ่มเพื่อนหรือปลดบล็อก LINE OA ของ BioAre แล้วทดสอบส่งข้อความอีกครั้ง',
      wait: 'ตรวจว่าเปิดแจ้งเตือนแล้วและรอ 1 นาทีก่อนทดสอบอีกครั้ง',
      network: 'ติดต่อ LINE ไม่สำเร็จ ลองทดสอบอีกครั้งภายหลัง',
      quota: 'ส่งข้อความไม่ได้ชั่วคราว กรุณาแจ้งครูตรวจโควตา LINE',
      accepted: 'LINE รับคำขอแล้ว หากยังไม่ได้รับข้อความ ให้เพิ่มเพื่อนหรือปลดบล็อก LINE OA แล้วกดทดสอบ',
      rejected: 'ยังส่งไม่ได้ กรุณาเพิ่มเพื่อน LINE OA แล้วกดทดสอบอีกครั้ง'
    };
    return messages[data.notice] || (data.delivered === false ? messages.rejected : 'เปิดรับการแจ้งเตือนแล้ว');
  }

  async function accept(data, pendingProfile = null) {
    if (!data?.token_hash) throw Error('account');
    const result = await db.auth.verifyOtp({ type: 'email', token_hash: data.token_hash });
    if (result.error || !result.data?.session) throw Error('session');
    const current = await db.auth.getSession();
    if (!current.data?.session?.user?.id || current.data.session.user.id !== result.data.session.user.id) throw Error('session');
    if (pendingProfile) await saveMemberProfile(pendingProfile);
    if (pwaCodeMode) return showPwaCodeHandoff();
    await checkFriend(data);
    if (data.notice && data.notice !== 'muted' && data.notice !== 'accepted') {
      msg.textContent = 'สมัครเรียบร้อยแล้ว · ' + noticeText(data);
      const test = document.createElement('button');
      test.type = 'button';
      test.className = 'link';
      test.textContent = 'ทดสอบส่ง LINE ถึงฉัน';
      test.onclick = async () => {
        test.disabled = true;
        try { msg.textContent = noticeText(await request('test-my-line')); }
        catch { msg.textContent = 'ยังทดสอบไม่ได้ ลองใหม่ที่ตั้งค่า LINE'; }
        finally { test.disabled = false; }
      };
      btn.before(test);
      control('เข้าหน้าสมาชิก', () => finish());
      return;
    }
    msg.textContent = 'เข้าสู่ระบบแล้ว กำลังเปิดหน้าสมาชิก…';
    finish();
  }

  async function connect(liffId) {
    appId = liffId;
    try {
      await new Promise((resolve, reject) => {
        if (window.liff) return resolve();
        const script = document.createElement('script');
        script.src = 'https://static.line-scdn.net/liff/edge/2/sdk.js';
        script.onload = resolve;
        script.onerror = reject;
        document.head.append(script);
      });
      await window.liff.init({ liffId });
    } catch {
      throw Error('sdk');
    }
    if (!window.liff.isLoggedIn()) {
      if (params.has('code') || params.has('error')) throw Error('callback');
      save('bioare-line-return', '1');
      if (pwaCodeMode) save('bioare-pwa-code-mode', '1');
      const uri = new URL(endpoint);
      uri.searchParams.set(login ? 'login' : 'link', '1');
      if (pwaCodeMode) uri.searchParams.set('pwa_code', '1');
      for (const [k, v] of dest.searchParams) uri.searchParams.set(k, v);
      leftForLine = true;
      return window.liff.login({ redirectUri: uri.href });
    }
    if (!window.liff.getIDToken() && !(version === 18 && window.liff.getAccessToken?.())) throw Error('openid');
    if (login) return signIn();
    const person = await window.liff.getProfile();
    const ses = (await db.auth.getSession()).data?.session;
    const meta = ses?.user?.user_metadata || {};
    const initName = (meta.card_name || meta.full_name || person.displayName || '').trim();
    const initPhone = formatPhone(meta.phone || '');
    const initGrade = (meta.grade || '').trim();
    const initSchool = (meta.school || '').trim();
    btn.hidden = true;
    msg.textContent = '';
    const form = document.createElement('form');
    form.className = 'join-line';
    form.innerHTML =
      `<div class="line-chosen">บัญชี LINE ที่เลือก · <strong>${escAttr(person.displayName)}</strong></div>` +
      `<label>ชื่อและนามสกุล <span class="req">*</span><input type="text" name="fullName" required maxlength="80" autocomplete="name" value="${escAttr(initName)}" placeholder="ชื่อ-นามสกุลนักเรียน"></label>` +
      '<div class="join-row">' +
      `<label>เบอร์โทรศัพท์ <span class="req">*</span><input type="tel" name="phone" required maxlength="12" inputmode="tel" autocomplete="tel" value="${escAttr(initPhone)}" placeholder="08x-xxx-xxxx"></label>` +
      `<label>ระดับชั้น <span class="req">*</span><input type="text" name="grade" required maxlength="60" list="lineGradePresets" value="${escAttr(initGrade)}" placeholder="เช่น ม.5, ม.6, ปี 1"></label>` +
      '</div>' +
      gradeListHtml() +
      `<label>โรงเรียน / สถานศึกษา <span class="req">*</span><input type="text" name="school" required maxlength="120" value="${escAttr(initSchool)}" placeholder="เช่น โรงเรียนเตรียมอุดมศึกษา"></label>` +
      '<p role="alert"></p>' +
      '<button class="primary" type="submit">ยืนยันรับแจ้งเตือนผ่าน LINE</button>';
    const phoneInput = form.elements.phone;
    phoneInput.addEventListener('input', () => { phoneInput.value = formatPhone(phoneInput.value); });
    const submit = form.querySelector('[type=submit]');
    const error = form.querySelector('[role=alert]');
    msg.append(form);
    form.onsubmit = async (e) => {
      e.preventDefault();
      if (submit.disabled) return;
      const name = form.elements.fullName.value.trim();
      const phone = formatPhone(form.elements.phone.value);
      const phoneDigits = phone.replace(/\D/g, '');
      const grade = form.elements.grade.value.trim();
      const school = form.elements.school.value.trim();
      if (!name || /[<>]/.test(name)) { error.textContent = 'กรุณากรอกชื่อและนามสกุลให้ถูกต้อง'; form.elements.fullName.focus(); return; }
      if (phoneDigits.length < 9) { error.textContent = 'กรุณากรอกเบอร์โทรศัพท์อย่างน้อย 9–10 หลัก'; phoneInput.focus(); return; }
      if (!grade || /[<>]/.test(grade)) { error.textContent = 'กรุณาระบุระดับชั้น'; form.elements.grade.focus(); return; }
      if (!school || /[<>]/.test(school)) { error.textContent = 'กรุณาระบุชื่อโรงเรียนหรือสถานศึกษา'; form.elements.school.focus(); return; }
      error.textContent = '';
      submit.disabled = true;
      submit.textContent = 'กำลังเชื่อมต่อ LINE…';
      try {
        const profile = { name, phone, grade, school };
        await saveMemberProfile(profile);
        const data = await lineRequest('link', profile);
        await checkFriend(data);
        save('bioare-line-return', null);
        render(data);
      } catch (err) {
        problem(err);
      } finally {
        submit.disabled = false;
      }
    };
  }

  function render(data) {
    version = data.authVersion || 0;
    document.getElementById('lineTest218')?.remove();
    if (data.linked) {
      const enabled = data.notifications !== false;
      msg.textContent = 'เชื่อม LINE แล้ว ✓ · ' + noticeText(data);
      const tools = document.createElement('div');
      tools.id = 'lineTest218';
      btn.before(tools);
      const toggle = async () => render(await request('preferences', undefined, { notifications: !enabled }));
      if (enabled) {
        const test = document.createElement('button');
        test.className = 'primary';
        test.type = 'button';
        test.textContent = 'ทดสอบส่ง LINE ถึงฉัน';
        tools.append(test);
        test.onclick = async () => {
          test.disabled = btn.disabled = true;
          msg.textContent = 'กำลังทดสอบ…';
          try { msg.textContent = noticeText(await request('test-my-line')); }
          catch { msg.textContent = 'ยังทดสอบไม่ได้ กรุณาแจ้งครูตรวจระบบส่ง LINE'; }
          finally { test.disabled = btn.disabled = false; }
        };
      }
      if (data.lineOnly) {
        document.querySelector('#account p+p').textContent = 'บัญชีนี้ใช้ LINE เข้าสู่ระบบ คุณเปิดหรือพักการแจ้งเตือนได้โดยไม่เสียสิทธิ์เข้าเรียน';
        control(enabled ? 'พักการแจ้งเตือน' : 'เปิดรับการแจ้งเตือน', toggle);
        return;
      }
      const pref = document.createElement('button');
      pref.className = 'link';
      pref.textContent = enabled ? 'พักการแจ้งเตือน' : 'เปิดรับการแจ้งเตือน';
      pref.onclick = async () => {
        pref.disabled = true;
        try { await toggle(); } catch { msg.textContent = 'บันทึกไม่ได้ กรุณาลองอีกครั้ง'; pref.disabled = false; }
      };
      tools.append(pref);
      control('ยกเลิกการเชื่อมต่อ', async () => {
        if (!confirm('หยุดแจ้งเตือนและลบรหัส LINE ที่เชื่อมไว้หรือไม่?')) return;
        await request('unlink');
        location.reload();
      });
    } else if (data.liffId) {
      msg.textContent = 'ยังไม่ได้เชื่อม LINE';
      control('เลือกบัญชี LINE', () => connect(data.liffId));
      if (callback && (params.get('link') === '1' || cached('bioare-line-return'))) {
        save('bioare-line-return', null);
        btn.click();
      }
    } else throw Error();
  }

  try {
    if (login) {
      document.body.classList.add('login18');
      document.querySelector('#intro h1').innerHTML = 'เข้าเรียนกับ <em>BioAre</em>';
      document.querySelector('#account h2').textContent = 'เข้าสู่ระบบด้วย LINE';
      document.querySelector('#account p').textContent = 'ใช้บัญชี LINE เพื่อเข้าห้องเรียนหรือสมัครสมาชิกใหม่';
      document.querySelector('#account p+p').textContent = '';
      const emailLink = document.querySelector('#account a:last-child');
      emailLink.textContent = 'ใช้อีเมลแทน →';
      emailLink.href = '../register/index.html?view=login';
      emailLink.onclick = (e) => { e.preventDefault(); finish(true); };
      msg.textContent = 'กำลังเข้าสู่ระบบด้วย LINE…';
      if (params.has('error')) throw Error('callback');
      if ((await db.auth.getSession()).data.session) return pwaCodeMode ? showPwaCodeHandoff() : finish();
      const config = await request('config');
      version = config?.authVersion || 0;
      const liffId = config?.liffId;
      if (!liffId) throw Error('setup');
      await connect(liffId);
      return;
    }
    if (!(await db.auth.getSession()).data.session) {
      msg.textContent = 'เข้าเรียนด้วย LINE ได้เลย หากมีบัญชีอีเมลอยู่แล้ว ให้เข้าด้วยอีเมลเดิมแล้วเชื่อม LINE';
      control('เข้าสู่ระบบหรือสมัครด้วย LINE', () => location.assign(endpoint + '?login=1'));
      return;
    }
    render(await request('status'));
  } catch (e) {
    problem(e);
  }
})();
