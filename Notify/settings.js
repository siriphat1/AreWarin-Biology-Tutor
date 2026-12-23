'use strict';
(async () => {
  const endpoint = 'https://bioare.online/Notify/index.html';
  const params = new URLSearchParams(location.search);
  const KEEP_KEYS = ['login', 'link', 'course', 'title', 'return', 'section', 'class', 'code', 'group'];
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
  const dest = new URL('../register/index.html', location.href);

  for (const k of ['course', 'title', 'return', 'section', 'class', 'code', 'group']) {
    const value = params.get(k) ?? (callback ? prev.get(k) : null);
    if (value) dest.searchParams.set(k, value);
  }
  if (!callback) save('bioare-login-target', login ? dest.pathname + dest.search : null);

  function retry(error) {
    const liff = window.liff;
    const reset = ['line_expired', 'line_rejected', 'openid', 'callback', 'not_available', 'line_profile'].includes(error?.message);
    const uri = new URL(endpoint);
    uri.searchParams.set(login ? 'login' : 'link', '1');
    for (const [key, value] of dest.searchParams) {
      if (['course', 'title', 'return', 'section', 'class', 'code', 'group'].includes(key)) uri.searchParams.set(key, value);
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

  async function accept(data, pendingProfile = null) {
    if (!data?.token_hash) throw Error('account');
    const result = await db.auth.verifyOtp({ type: 'email', token_hash: data.token_hash });
    if (result.error || !result.data?.session) throw Error('session');
    const current = await db.auth.getSession();
    if (!current.data?.session?.user?.id || current.data.session.user.id !== result.data.session.user.id) throw Error('session');
    if (pendingProfile) await saveMemberProfile(pendingProfile);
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
      const uri = new URL(endpoint);
      uri.searchParams.set(login ? 'login' : 'link', '1');
      for (const [k, v] of dest.searchParams) uri.searchParams.set(k, v);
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
    if (data.linked && data.lineOnly) {
      const enabled = data.notifications !== false;
      msg.textContent = 'ใช้ LINE เข้าสู่ระบบอยู่ · ' + (enabled ? 'เปิดรับการแจ้งเตือนแล้ว' : 'พักการแจ้งเตือนอยู่');
      document.querySelector('#account p+p').textContent = 'บัญชีนี้ใช้ LINE เข้าสู่ระบบ คุณเปิดหรือพักการแจ้งเตือนได้โดยไม่เสียสิทธิ์เข้าเรียน';
      control(enabled ? 'พักการแจ้งเตือน' : 'เปิดรับการแจ้งเตือน', async () => render(await request('preferences', undefined, { notifications: !enabled })));
      return;
    }
    if (data.linked) {
      msg.textContent =
        data.pushConfigured === false
          ? 'ผูกบัญชีเพื่อเข้าเรียนแล้ว รอเปิดระบบส่งข้อความ'
          : data.delivered === false
          ? 'เชื่อมแล้ว แต่ยังส่งการ์ดไม่ได้ กรุณาตรวจว่าได้เพิ่มเพื่อน LINE OA แล้ว'
          : 'เชื่อม LINE แล้ว ✓';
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
      if ((await db.auth.getSession()).data.session) return finish();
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
