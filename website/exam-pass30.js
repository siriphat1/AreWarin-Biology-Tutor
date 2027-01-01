/* ============================================================================
   BioAre Exam Pass ฿49/Month + Coupon Discount + Free Day Code + PromptPay QR
   Shared across /exam/index.html and /register/index.html (v30.90)
   ============================================================================ */
(() => {
  'use strict';

  const esc = (v) =>
    String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const apiBase = () =>
    String(window.BIOARE_EXAM_API || window.BIOARE_CONFIG?.EXAM_API_URL || 'https://bioare-exam-api.arewarin-biology.workers.dev').replace(/\/+$/, '');
  const sb = () => window.AreWarinAPI?.sb || window.sb || null;

  /* ---------- Offline Thai PromptPay EMVCo + Pure-JS QR Canvas ---------- */
  function crc16(str) {
    let crc = 0xffff;
    for (let i = 0; i < str.length; i++) {
      crc ^= str.charCodeAt(i) << 8;
      for (let j = 0; j < 8; j++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
    return crc.toString(16).toUpperCase().padStart(4, '0');
  }
  const tlv = (id, val) => id + String(val.length).padStart(2, '0') + val;
  function buildPromptPayPayload(rawId, amount) {
    const digits = String(rawId || '1901001151577').replace(/\D/g, '');
    const target = digits.length === 10 ? tlv('01', '0066' + digits.slice(1)) : tlv('02', digits);
    const merchant = tlv('00', 'A000000677010111') + target;
    const amt = Number(amount || 0);
    const body =
      tlv('00', '01') +
      tlv('01', amt > 0 ? '12' : '11') +
      tlv('29', merchant) +
      tlv('53', '764') +
      (amt > 0 ? tlv('54', amt.toFixed(2)) : '') +
      tlv('58', 'TH') +
      '6304';
    return body + crc16(body);
  }
  const maskPP = (id) => {
    const d = String(id || '').replace(/\D/g, '');
    if (d.length === 13) return d.slice(0, 1) + '-' + d.slice(1, 5) + '-XXXXX-' + d.slice(10, 12) + '-' + d.slice(12);
    if (d.length === 10) return d.slice(0, 3) + '-XXX-' + d.slice(6);
    return d;
  };

  // Compact Pure-JS ISO 18004 QR Encoder (ECC-M, V1-V8 — fits all PromptPay payloads <= 122 bytes)
  const QR = (() => {
    const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
    for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
    const gfMul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
    const rsGen = (deg) => {
      let p = [1];
      for (let i = 0; i < deg; i++) {
        const next = new Array(p.length + 1).fill(0);
        for (let j = 0; j < p.length; j++) { next[j] ^= p[j]; next[j + 1] ^= gfMul(p[j], EXP[i]); }
        p = next;
      }
      return p;
    };
    const rsRem = (data, deg) => {
      const gen = rsGen(deg);
      const rem = new Array(deg).fill(0);
      for (const b of data) {
        const f = b ^ rem.shift();
        rem.push(0);
        if (f) for (let i = 0; i < deg; i++) rem[i] ^= gfMul(gen[i + 1], f);
      }
      return rem;
    };
    const SPEC = [
      null,
      [26, 10, [[1, 16]], []],
      [44, 16, [[1, 28]], [6, 18]],
      [70, 26, [[1, 44]], [6, 22]],
      [100, 18, [[2, 32]], [6, 26]],
      [134, 24, [[2, 43]], [6, 30]],
      [172, 16, [[4, 27]], [6, 34]],
      [196, 18, [[4, 31]], [6, 22, 38]],
      [242, 22, [[2, 38], [2, 39]], [6, 24, 42]]
    ];
    function encode(text) {
      const bytes = Array.from(new TextEncoder().encode(text));
      let ver = 0;
      for (let v = 1; v < SPEC.length; v++) {
        const cap = SPEC[v][2].reduce((s, [n, d]) => s + n * d, 0);
        if (bytes.length + 2 <= cap) { ver = v; break; }
      }
      const [, ecPer, groups, aligns] = SPEC[ver || 8];
      const cap = groups.reduce((s, [n, d]) => s + n * d, 0);
      const bits = [];
      const push = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
      push(0b0100, 4);
      push(bytes.length, 8);
      for (const b of bytes) push(b, 8);
      push(0, Math.min(4, cap * 8 - bits.length));
      while (bits.length % 8) bits.push(0);
      const cw = [];
      for (let i = 0; i < bits.length; i += 8) {
        let v = 0;
        for (let j = 0; j < 8; j++) v = (v << 1) | bits[i + j];
        cw.push(v);
      }
      for (let p = 0; cw.length < cap; p++) cw.push(p % 2 === 0 ? 0xec : 0x11);
      const dataBlocks = [], ecBlocks = [];
      let off = 0;
      for (const [cnt, dc] of groups) {
        for (let k = 0; k < cnt; k++) {
          const blk = cw.slice(off, off + dc);
          off += dc;
          dataBlocks.push(blk);
          ecBlocks.push(rsRem(blk, ecPer));
        }
      }
      const stream = [];
      const maxD = Math.max(...dataBlocks.map((b) => b.length));
      for (let i = 0; i < maxD; i++) for (const b of dataBlocks) if (i < b.length) stream.push(b[i]);
      for (let i = 0; i < ecPer; i++) for (const b of ecBlocks) stream.push(b[i]);

      const size = ver * 4 + 17;
      const mat = Array.from({ length: size }, () => new Int8Array(size).fill(-1));
      const fn = Array.from({ length: size }, () => new Uint8Array(size));
      const setF = (r, c, v) => { if (r >= 0 && r < size && c >= 0 && c < size) { mat[r][c] = v; fn[r][c] = 1; } };
      const finder = (r0, c0) => {
        for (let dr = -1; dr <= 7; dr++) for (let dc = -1; dc <= 7; dc++) {
          const inside = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const dark = inside && (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
          setF(r0 + dr, c0 + dc, dark ? 1 : 0);
        }
      };
      finder(0, 0); finder(0, size - 7); finder(size - 7, 0);
      for (let i = 8; i < size - 8; i++) { setF(6, i, i % 2 === 0 ? 1 : 0); setF(i, 6, i % 2 === 0 ? 1 : 0); }
      for (const r of aligns) for (const c of aligns) {
        if ((r === 6 && c === 6) || (r === 6 && c === size - 7) || (r === size - 7 && c === 6)) continue;
        for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) {
          setF(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1 ? 1 : 0);
        }
      }
      setF(size - 8, 8, 1);
      for (let i = 0; i < 9; i++) { if (!fn[8][i]) setF(8, i, 0); if (!fn[i][8]) setF(i, 8, 0); }
      for (let i = 0; i < 8; i++) { setF(8, size - 1 - i, 0); setF(size - 1 - i, 8, 0); }

      let bitIdx = 0;
      const totalBits = stream.length * 8;
      for (let col = size - 1; col > 0; col -= 2) {
        if (col === 6) col--;
        const up = ((size - 1 - col) / 2) % 2 === 0;
        for (let step = 0; step < size; step++) {
          const r = up ? size - 1 - step : step;
          for (let dx = 0; dx < 2; dx++) {
            const c = col - dx;
            if (fn[r][c]) continue;
            let bit = 0;
            if (bitIdx < totalBits) bit = (stream[bitIdx >> 3] >>> (7 - (bitIdx & 7))) & 1;
            bitIdx++;
            // Mask 0: (r + c) % 2 === 0
            mat[r][c] = bit ^ ((r + c) % 2 === 0 ? 1 : 0);
          }
        }
      }
      // Format info for ECC-M (00) + Mask 0 (000) -> 0x5412
      const fmt = 0x5412;
      const bAt = (k) => (fmt >>> k) & 1;
      for (let i = 0; i <= 5; i++) mat[8][i] = bAt(14 - i);
      mat[8][7] = bAt(8); mat[8][8] = bAt(7); mat[7][8] = bAt(6);
      for (let i = 9; i < 15; i++) mat[14 - i][8] = bAt(14 - i);
      for (let i = 0; i < 8; i++) mat[8][size - 1 - i] = bAt(i);
      for (let i = 0; i < 7; i++) mat[size - 7 + i][8] = bAt(14 - i);
      return mat;
    }
    return { encode };
  })();

  function drawQrToCanvas(canvas, payload) {
    if (!canvas) return;
    const mat = QR.encode(payload);
    const n = mat.length;
    const quiet = 3;
    const scale = Math.max(4, Math.floor(240 / (n + quiet * 2)));
    const sz = (n + quiet * 2) * scale;
    canvas.width = sz;
    canvas.height = sz;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, sz, sz);
    ctx.fillStyle = '#1f1448';
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (mat[r][c]) ctx.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
      }
    }
  }

  let cachedStatus = null;
  let cachedActiveCourses = [];

  async function detectActiveCourseIds() {
    try {
      const client = sb();
      if (!client) return [];
      const { data } = await client.rpc('bioare_video_list27');
      const rows = Array.isArray(data) ? data : data?.courses || data?.items || [];
      const active = [];
      for (const c of rows) {
        const exp = c.expires_at ? Date.parse(c.expires_at) : 0;
        const daysLeft = c.days_left !== undefined && c.days_left !== null ? Number(c.days_left) : null;
        const isAlive = (daysLeft !== null ? daysLeft > 0 : !exp || exp > Date.now());
        if (isAlive && c.id) active.push(String(c.id));
      }
      cachedActiveCourses = active;
      return active;
    } catch {
      return cachedActiveCourses;
    }
  }

  async function getAuthHeader() {
    try {
      const client = sb();
      if (!client) return '';
      const { data } = await client.auth.getSession();
      const tk = data?.session?.access_token || '';
      return tk ? 'Bearer ' + tk : '';
    } catch {
      return '';
    }
  }

  async function fetchStatus(force = false) {
    if (cachedStatus && !force) return cachedStatus;
    try {
      const [auth, activeIds] = await Promise.all([getAuthHeader(), detectActiveCourseIds()]);
      const headers = { 'Content-Type': 'application/json' };
      if (auth) headers.Authorization = auth;
      const res = await fetch(apiBase() + '/api/exam/pass/status', {
        method: 'POST',
        headers,
        body: JSON.stringify({ active_course_ids: activeIds })
      });
      if (!res.ok) return null;
      cachedStatus = await res.json();
      return cachedStatus;
    } catch {
      return null;
    }
  }

  function compressSlip(file) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onerror = () => reject(new Error('อ่านไฟล์สลิปไม่สำเร็จ'));
      r.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('ไฟล์รูปไม่ถูกต้อง'));
        img.onload = () => {
          const maxW = 900;
          const sc = img.width > maxW ? maxW / img.width : 1;
          const cv = document.createElement('canvas');
          cv.width = Math.max(1, Math.round(img.width * sc));
          cv.height = Math.max(1, Math.round(img.height * sc));
          cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
          resolve(cv.toDataURL('image/jpeg', 0.8));
        };
        img.src = r.result;
      };
      r.readAsDataURL(file);
    });
  }

  function renderStatusBarHtml(st) {
    if (!st) return '';
    if (!st.require_pass_for_bank) {
      return `
        <div class="ep30-bar is-unlocked">
          <div class="ep30-bar-l">
            <span class="ep30-bar-ic">✨</span>
            <div class="ep30-bar-txt">
              <strong>เปิดทำข้อสอบฟรีทุกชุด</strong>
              <small>นักเรียนสามารถฝึกทำข้อสอบและจับเวลาได้ครบทุกชุด</small>
            </div>
          </div>
          <div class="ep30-bar-r">
            <button type="button" class="ep30-btn" data-ep-open="voucher">🎟️ กรอกรหัสสิทธิ์</button>
          </div>
        </div>`;
    }
    if (st.has_full_pass) {
      const title =
        st.pass_source === 'active_course'
          ? '🎓 สิทธิ์นักเรียนคอร์ส BioAre · เข้าสอบฟรีครบทุกชุด!'
          : st.pass_source === 'voucher'
          ? `🎟️ สิทธิ์เข้าสอบฟรี (เหลือ ${st.days_left} วัน)`
          : `👑 BioAre Exam Pass ใช้งานได้ (เหลือ ${st.days_left} วัน)`;
      const sub =
        st.pass_source === 'active_course'
          ? 'ตรวจพบคอร์สเรียนปัจจุบันที่ยังไม่หมดอายุ — ปลดล็อกคลังข้อสอบให้ฟรีอัตโนมัติ'
          : st.pass_expires_at
          ? `ใช้งานได้ถึง ${new Date(st.pass_expires_at).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit' })} · ต่ออายุหรือกรอกโค้ดเพิ่มวันได้`
          : 'เข้าทำได้ครบทุกชุดและโหมดสุ่มฝึกไม่จำกัด';
      return `
        <div class="ep30-bar is-unlocked">
          <div class="ep30-bar-l">
            <span class="ep30-bar-ic">${st.pass_source === 'active_course' ? '🎓' : '👑'}</span>
            <div class="ep30-bar-txt">
              <strong>${esc(title)}</strong>
              <small>${esc(sub)}</small>
            </div>
          </div>
          <div class="ep30-bar-r">
            <button type="button" class="ep30-btn" data-ep-open="voucher">🎟️ เติมวันด้วยรหัส</button>
            <button type="button" class="ep30-btn" data-ep-open="buy">💎 จัดการ Exam Pass</button>
          </div>
        </div>`;
    }
    const price = st.plan?.price_thb || 49;
    const days = st.plan?.duration_days || 30;
    const chNote =
      st.pass_source === 'course_chapters'
        ? 'สิทธิ์คอร์สปัจจุบันทำข้อสอบประจำบทฟรี · ปลดล็อกคลังข้อสอบรวมทุกบทเพียง ฿' + price + '/' + days + ' วัน'
        : `ทดลองทำฟรี 5 ข้อ/ชุด · ปลดล็อกคลังข้อสอบเต็มทุกชุดเพียง ฿${price} / ${days} วัน (นักเรียนคอร์สปัจจุบันเข้าฟรี!)`;
    return `
      <div class="ep30-bar">
        <div class="ep30-bar-l">
          <span class="ep30-bar-ic">💎</span>
          <div class="ep30-bar-txt">
            <strong>BioAre Exam Pass · เพียง ฿${price} / ${days} วัน</strong>
            <small>${esc(chNote)}${st.pending_order ? ' · ⏳ มีรายการแจ้งโอนรอตรวจสอบ' : ''}</small>
          </div>
        </div>
        <div class="ep30-bar-r">
          <button type="button" class="ep30-btn" data-ep-open="voucher">🎟️ กรอกรหัสฟรี</button>
          <button type="button" class="ep30-btn is-primary" data-ep-open="buy">💳 ปลดล็อก ฿${price}/ด.</button>
        </div>
      </div>`;
  }

  async function openModal(opts = {}) {
    const st = await fetchStatus(true);
    const plan = st?.plan || { price_thb: 49, duration_days: 30, promptpay_id: '1901001151577', account_name: 'กวดวิชาชีววิทยา อาวริน' };
    let activeTab = opts.tab === 'voucher' ? 'voucher' : 'buy';
    let appliedCoupon = null; // { code, base_price, discount_amount, final_price, message }
    let slipDataUrl = '';
    let localInstant = false;

    document.getElementById('ep30ModalBackdrop')?.remove();
    const back = document.createElement('div');
    back.id = 'ep30ModalBackdrop';
    back.className = 'ep30-backdrop';
    document.body.appendChild(back);

    const close = () => {
      back.remove();
      if (typeof opts.onClose === 'function') opts.onClose(cachedStatus);
    };

    const render = () => {
      const curSt = cachedStatus || st;
      const basePrice = Number(plan.price_thb || 49);
      const finalPrice = appliedCoupon ? Number(appliedCoupon.final_price) : basePrice;
      const hasDiscount = appliedCoupon && appliedCoupon.discount_amount > 0;
      const statusHtml = curSt?.has_full_pass
        ? `<div class="ep30-status is-ok"><span>✅ <b>คุณมีสิทธิ์เข้าสอบเต็มรูปแบบแล้ว</b> ${curSt.pass_source === 'active_course' ? '(สิทธิ์นักเรียนคอร์ส BioAre)' : `(เหลือ ${curSt.days_left} วัน)`}</span></div>`
        : curSt?.pending_order
        ? `<div class="ep30-status is-wait"><span>⏳ <b>มีรายการแจ้งโอน ฿${curSt.pending_order.final_price} รอแอดมินอนุมัติ</b> — หากมีรหัสเข้าใช้งานฟรี สามารถกรอกเปิดสิทธิ์ได้ทันทีครับ</span></div>`
        : opts.reason
        ? `<div class="ep30-status"><span>🔒 ${esc(opts.reason)}</span></div>`
        : '';

      const buyHtml = `
        <div class="ep30-price-card">
          <div class="ep30-price-l">
            <strong>BioAre Exam Pass · ${plan.duration_days} วัน</strong>
            <small>ปลดล็อกคลังข้อสอบครบทุกชุด ทุกปี พ.ศ.<br>โหมดสุ่มฝึกไม่จำกัด · เฉลยละเอียด · ถามน้อง Mito AI</small>
          </div>
          <div class="ep30-price-r">
            ${hasDiscount ? `<span class="ep30-price-old">฿${basePrice}</span>` : ''}
            <span class="ep30-price-now">${finalPrice === 0 ? 'ฟรี!' : '฿' + finalPrice}</span>
            <span class="ep30-price-unit">/ ${plan.duration_days} วัน</span>
          </div>
        </div>

        <div style="display:grid;gap:6px">
          <label style="font-size:12.5px;font-weight:750;color:#4a3d78">🏷️ มีโค้ดส่วนลด? (กรอกเพื่อลดราคาทันที)</label>
          <div class="ep30-coupon-row">
            <input type="text" id="epCouponInp" class="ep30-inp is-code" value="${esc(appliedCoupon?.code || '')}" placeholder="เช่น SAVE10, HALF50" />
            <button type="button" id="epApplyCoupon" class="ep30-btn">ใช้ส่วนลด</button>
          </div>
          <div id="epCouponMsg" class="ep30-msg ${appliedCoupon ? 'is-ok' : ''}">${appliedCoupon ? '✓ ' + esc(appliedCoupon.message) : ''}</div>
        </div>

        ${
          finalPrice > 0
            ? `
          <div class="ep30-qr-box">
            <div class="ep30-qr-canvas-wrap">
              <canvas id="epQrCanvas"></canvas>
              <small style="font-size:11px;font-weight:750;color:#5535be">PromptPay · ฿${finalPrice}</small>
            </div>
            <div class="ep30-qr-info">
              <strong>สแกน QR ชำระเงินได้ทุกธนาคาร</strong>
              <div>บัญชี: <b>${esc(plan.account_name)}</b></div>
              <div>พร้อมเพย์: <b>${esc(maskPP(plan.promptpay_id))}</b></div>
              <div>ยอดโอนสุทธิ: <b style="color:#5331c2;font-size:16px">฿${finalPrice}</b></div>
              <button type="button" id="epDlQr" class="ep30-btn" style="padding:7px 11px;font-size:12px;width:fit-content">📥 บันทึกภาพ QR</button>
            </div>
          </div>

          <div class="ep30-slip-box">
            <label style="font-size:13px;font-weight:750;color:#3d288a">🧾 แนบสลิปโอนเงิน (รูปภาพ)</label>
            <input type="file" id="epSlipInp" accept="image/*" style="font-size:12.5px" />
            ${slipDataUrl ? `<img src="${slipDataUrl}" class="ep30-slip-prev" alt="สลิปโอนเงิน" />` : ''}
            <input type="text" id="epOrderNote" class="ep30-inp" placeholder="ชื่อเล่น / หมายเหตุเพิ่มเติม (ไม่บังคับ)" style="font-weight:500;font-size:13px" />
            ${
              window.BIOARE_LOCAL_MODE
                ? `<label style="display:flex;align-items:center;gap:7px;font-size:12px;font-weight:700;color:#1d4ed8;cursor:pointer">
                    <input type="checkbox" id="epLocalInstant" ${localInstant ? 'checked' : ''} style="accent-color:#4f46e5" />
                    ⚡ โหมดทดสอบ Localhost: อนุมัติเปิดสิทธิ์ทันทีโดยไม่ต้องสลับไปกดอนุมัติใน Manager
                  </label>`
                : ''
            }
          </div>`
            : ''
        }

        <div id="epBuyMsg" class="ep30-msg"></div>
        <button type="button" id="epSubmitOrder" class="ep30-btn is-primary" style="width:100%;padding:13px;font-size:14.5px">
          ${finalPrice === 0 ? '✨ ยืนยันเปิดสิทธิ์ฟรีทันที' : `✓ ยืนยันแจ้งโอนเงิน ฿${finalPrice} เพื่อเปิดสิทธิ์ ${plan.duration_days} วัน`}
        </button>
      `;

      const voucherHtml = `
        <div style="display:grid;gap:10px;padding:16px;border-radius:20px;background:#fff;border:1px solid #e5ddfb">
          <strong style="font-size:15.5px;color:#211548">🎟️ ใช้รหัสเข้าใช้งานฟรี (Voucher Code)</strong>
          <p style="margin:0;font-size:13px;color:#5e5386;line-height:1.55">
            หากได้รับรหัสฟรีจากพี่อาร์หรือกิจกรรม BioAre กรอกด้านล่างเพื่อปลดล็อกคลังข้อสอบได้ทันทีตามจำนวนวันที่กำหนดในรหัส
          </p>
          <div class="ep30-coupon-row">
            <input type="text" id="epVoucherInp" class="ep30-inp is-code" placeholder="กรอกรหัส เช่น BIOARE7 หรือ VIP30" />
            <button type="button" id="epRedeemBtn" class="ep30-btn is-primary">✨ เปิดสิทธิ์ฟรี</button>
          </div>
          <div id="epVoucherMsg" class="ep30-msg"></div>
        </div>
        ${
          window.BIOARE_LOCAL_MODE
            ? `<div class="ep30-sandbox-tip">
                <b>🧪 โค้ดตัวอย่างสำหรับทดสอบบน Localhost:</b><br>
                • รหัสฟรี: <code>BIOARE7</code> (ฟรี 7 วัน), <code>VIP30</code> (ฟรี 30 วัน)<br>
                • โค้ดส่วนลด (ใช้ในแท็บชำระเงิน): <code>SAVE10</code> (-10 บาท เหลือ ฿39), <code>HALF50</code> (ลด 50% เหลือ ฿24.50)<br>
                • หรือสร้างรหัสใหม่เองได้ใน <a href="../manager/index.html" target="_blank" style="color:#4338ca;font-weight:800">Manager → ข้อสอบ → 💎 แพ็กเกจ ฿49 &amp; โค้ดสิทธิ์</a>
              </div>`
            : ''
        }
      `;

      back.innerHTML = `
        <div class="ep30-dialog" role="dialog" aria-modal="true" aria-label="BioAre Exam Pass">
          <div class="ep30-head">
            <div>
              <span class="ep30-eyebrow">💎 BIOARE EXAM PASS</span>
              <h3>ปลดล็อกคลังข้อสอบ BioAre เต็มรูปแบบ</h3>
              <p>นักเรียนคอร์สปัจจุบันที่ยังไม่หมดอายุเข้าทำได้ฟรีตามสิทธิ์คอร์สอัตโนมัติ</p>
            </div>
            <button type="button" class="ep30-close" id="epCloseBtn" aria-label="ปิด">×</button>
          </div>
          ${statusHtml}
          <div class="ep30-tabs">
            <button type="button" class="ep30-tab ${activeTab === 'buy' ? 'is-on' : ''}" data-ep-tab="buy">💳 สมัคร Exam Pass ฿${basePrice}</button>
            <button type="button" class="ep30-tab ${activeTab === 'voucher' ? 'is-on' : ''}" data-ep-tab="voucher">🎟️ กรอกรหัสเข้าใช้งานฟรี</button>
          </div>
          ${activeTab === 'buy' ? buyHtml : voucherHtml}
        </div>
      `;

      back.querySelector('#epCloseBtn').onclick = close;
      back.onclick = (ev) => { if (ev.target === back) close(); };
      back.querySelectorAll('[data-ep-tab]').forEach((b) => {
        b.onclick = () => { activeTab = b.dataset.epTab; render(); };
      });

      if (activeTab === 'buy') {
        const cv = back.querySelector('#epQrCanvas');
        if (cv && finalPrice > 0) {
          drawQrToCanvas(cv, buildPromptPayPayload(plan.promptpay_id, finalPrice));
        }
        back.querySelector('#epDlQr')?.addEventListener('click', () => {
          const c = back.querySelector('#epQrCanvas');
          if (!c) return;
          const a = document.createElement('a');
          a.href = c.toDataURL('image/png');
          a.download = `BioAre-ExamPass-${finalPrice}THB.png`;
          a.click();
        });
        back.querySelector('#epSlipInp')?.addEventListener('change', async (ev) => {
          const f = ev.target.files?.[0];
          if (!f) return;
          try {
            slipDataUrl = await compressSlip(f);
            render();
          } catch (e) {
            const m = back.querySelector('#epBuyMsg');
            if (m) { m.className = 'ep30-msg is-err'; m.textContent = e.message; }
          }
        });
        back.querySelector('#epLocalInstant')?.addEventListener('change', (ev) => { localInstant = ev.target.checked; });
        back.querySelector('#epApplyCoupon')?.addEventListener('click', async () => {
          const code = String(back.querySelector('#epCouponInp')?.value || '').trim();
          const m = back.querySelector('#epCouponMsg');
          if (!code) { appliedCoupon = null; render(); return; }
          try {
            const auth = await getAuthHeader();
            const headers = { 'Content-Type': 'application/json' };
            if (auth) headers.Authorization = auth;
            const res = await fetch(apiBase() + '/api/exam/pass/preview-coupon', {
              method: 'POST',
              headers,
              body: JSON.stringify({ code })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'โค้ดไม่ถูกต้อง');
            appliedCoupon = data;
            render();
          } catch (err) {
            appliedCoupon = null;
            if (m) { m.className = 'ep30-msg is-err'; m.textContent = err.message; }
          }
        });
        back.querySelector('#epSubmitOrder')?.addEventListener('click', async (ev) => {
          const btn = ev.currentTarget;
          const m = back.querySelector('#epBuyMsg');
          const auth = await getAuthHeader();
          if (!auth) {
            m.className = 'ep30-msg is-err';
            m.innerHTML = 'กรุณาเข้าสู่ระบบสมาชิกก่อนสมัคร Exam Pass ครับ <a href="../register/index.html" style="color:#4c2db8;text-decoration:underline;margin-left:4px">เข้าสู่ระบบ →</a>';
            return;
          }
          if (finalPrice > 0 && !slipDataUrl && !localInstant) {
            m.className = 'ep30-msg is-err';
            m.textContent = 'กรุณาแนบรูปสลิปโอนเงินก่อนกดยืนยันครับ (หรือติ๊กโหมดทดสอบ Localhost ด้านบน)';
            return;
          }
          btn.disabled = true;
          m.className = 'ep30-msg is-info';
          m.textContent = 'กำลังบันทึกคำสั่งซื้อ…';
          try {
            const res = await fetch(apiBase() + '/api/exam/pass/checkout', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Authorization: auth },
              body: JSON.stringify({
                coupon_code: appliedCoupon?.code || '',
                slip_data_url: slipDataUrl,
                note: back.querySelector('#epOrderNote')?.value || '',
                local_instant_approve: localInstant
              })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'ส่งข้อมูลไม่สำเร็จ');
            if (data.pass) cachedStatus = data.pass;
            m.className = 'ep30-msg is-ok';
            m.textContent = '✓ ' + (data.message || 'เรียบร้อยแล้ว');
            if (typeof opts.onUnlocked === 'function') opts.onUnlocked(cachedStatus);
            setTimeout(render, 650);
          } catch (err) {
            btn.disabled = false;
            m.className = 'ep30-msg is-err';
            m.textContent = err.message;
          }
        });
      } else {
        back.querySelector('#epRedeemBtn')?.addEventListener('click', async (ev) => {
          const btn = ev.currentTarget;
          const m = back.querySelector('#epVoucherMsg');
          const code = String(back.querySelector('#epVoucherInp')?.value || '').trim();
          const auth = await getAuthHeader();
          if (!auth) {
            m.className = 'ep30-msg is-err';
            m.innerHTML = 'กรุณาเข้าสู่ระบบสมาชิกก่อนกรอกรหัสครับ <a href="../register/index.html" style="color:#4c2db8;text-decoration:underline;margin-left:4px">เข้าสู่ระบบ →</a>';
            return;
          }
          if (!code) { m.className = 'ep30-msg is-err'; m.textContent = 'กรุณากรอกรหัสสิทธิ์ฟรีครับ'; return; }
          btn.disabled = true;
          m.className = 'ep30-msg is-info';
          m.textContent = 'กำลังตรวจสอบรหัส…';
          try {
            const res = await fetch(apiBase() + '/api/exam/pass/redeem', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Authorization: auth },
              body: JSON.stringify({ code })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'รหัสไม่ถูกต้อง');
            if (data.pass) cachedStatus = data.pass;
            m.className = 'ep30-msg is-ok';
            m.textContent = '🎉 ' + (data.message || 'เปิดสิทธิ์เรียบร้อยแล้ว!');
            if (typeof opts.onUnlocked === 'function') opts.onUnlocked(cachedStatus);
            setTimeout(render, 700);
          } catch (err) {
            btn.disabled = false;
            m.className = 'ep30-msg is-err';
            m.textContent = err.message;
          }
        });
      }
    };
    render();
  }

  window.BioExamPass30 = {
    fetchStatus,
    getCachedStatus: () => cachedStatus,
    getActiveCourses: () => cachedActiveCourses,
    renderStatusBarHtml,
    openModal,
    buildPromptPayPayload,
    drawQrToCanvas
  };
})();
