/* ============================================================================
   BioAre Parent Payment QR Card Generator (Offline PromptPay EMVCo + Pure JS QR)
   - Works in Manager, Tutor Studio (Classtime), and standalone /pay/ page
   - Generates Thai PromptPay CRC16 QR, High-Res BioAre PNG Card, and Share Link
   ============================================================================ */
(() => {
  'use strict';

  const DEFAULT_PP = '1901001151577';
  const DEFAULT_ACC = 'กวดวิชาชีววิทยา อาวริน';
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtMoney = (n) => Number(n || 0).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const maskPP = (id) => {
    const d = String(id || '').replace(/\D/g, '');
    if (d.length === 13) return d.slice(0, 1) + '-' + d.slice(1, 5) + '-XXXXX-' + d.slice(10, 12) + '-' + d.slice(12);
    if (d.length === 10) return d.slice(0, 3) + '-XXX-' + d.slice(6);
    return d;
  };

  /* ---------------- 1. Thai PromptPay EMVCo Payload (CRC-16/CCITT-FALSE) ---------------- */
  function crc16(str) {
    let crc = 0xffff;
    for (let i = 0; i < str.length; i++) {
      crc ^= str.charCodeAt(i) << 8;
      for (let j = 0; j < 8; j++) {
        crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
      }
    }
    return crc.toString(16).toUpperCase().padStart(4, '0');
  }
  const tlv = (id, val) => id + String(val.length).padStart(2, '0') + val;

  function buildPromptPayPayload(rawId, amount) {
    const digits = String(rawId || DEFAULT_PP).replace(/\D/g, '');
    const target = digits.length === 10 ? tlv('01', '0066' + digits.slice(1)) : tlv('02', digits);
    const merchant = tlv('00', 'A000000677010111') + target;
    const amt = Number(amount || 0);
    let body =
      tlv('00', '01') +
      tlv('01', amt > 0 ? '12' : '11') +
      tlv('29', merchant) +
      tlv('53', '764') +
      (amt > 0 ? tlv('54', amt.toFixed(2)) : '') +
      tlv('58', 'TH') +
      '6304';
    return body + crc16(body);
  }

  /* ---------------- 2. Pure-JS QR Matrix Encoder (ISO 18004, Byte Mode, ECC-M, V1–V10) ---------------- */
  const QR = (() => {
    const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
    for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
    const gfMul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
    function rsGen(deg) {
      let p = [1];
      for (let i = 0; i < deg; i++) {
        const next = new Array(p.length + 1).fill(0);
        for (let j = 0; j < p.length; j++) { next[j] ^= p[j]; next[j + 1] ^= gfMul(p[j], EXP[i]); }
        p = next;
      }
      return p;
    }
    function rsRem(data, deg) {
      const gen = rsGen(deg);
      const rem = new Array(deg).fill(0);
      for (const b of data) {
        const f = b ^ rem.shift();
        rem.push(0);
        if (f) for (let i = 0; i < deg; i++) rem[i] ^= gfMul(gen[i + 1], f);
      }
      return rem;
    }
    // Version 1..10 ECC-M & ECC-H: [totalCodewords, ecPerBlock, [[numBlocks, dataCodewords]...], alignCenters]
    const SPEC_M = [
      null,
      [26, 10, [[1, 16]], []],
      [44, 16, [[1, 28]], [6, 18]],
      [70, 26, [[1, 44]], [6, 22]],
      [100, 18, [[2, 32]], [6, 26]],
      [134, 24, [[2, 43]], [6, 30]],
      [172, 16, [[4, 27]], [6, 34]],
      [196, 18, [[4, 31]], [6, 22, 38]],
      [242, 22, [[2, 38], [2, 39]], [6, 24, 42]],
      [292, 22, [[3, 36], [2, 37]], [6, 26, 46]],
      [346, 26, [[4, 43], [1, 44]], [6, 28, 50]]
    ];
    const SPEC_H = [
      null,
      [26, 17, [[1, 9]], []],
      [44, 28, [[1, 16]], [6, 18]],
      [70, 22, [[2, 13]], [6, 22]],
      [100, 16, [[4, 9]], [6, 26]],
      [134, 22, [[2, 11], [2, 12]], [6, 30]],
      [172, 28, [[4, 15]], [6, 34]],
      [196, 26, [[4, 13], [1, 14]], [6, 22, 38]],
      [242, 26, [[4, 14], [2, 15]], [6, 24, 42]],
      [292, 24, [[4, 12], [4, 13]], [6, 26, 46]],
      [346, 28, [[6, 15], [2, 16]], [6, 28, 50]]
    ];
    function encode(text, level = 'M') {
      const useH = level === 'H';
      const SPEC = useH ? SPEC_H : SPEC_M;
      const bytes = Array.from(new TextEncoder().encode(text));
      let ver = 0;
      for (let v = 1; v < SPEC.length; v++) {
        const cap = SPEC[v][2].reduce((s, [n, d]) => s + n * d, 0);
        const hdr = v < 10 ? 2 : 3;
        if (bytes.length + hdr <= cap) { ver = v; break; }
      }
      if (!ver && useH) return encode(text, 'M');
      if (!ver) throw Error('QR payload too long');
      const [, ecPer, groups, aligns] = SPEC[ver];
      const cap = groups.reduce((s, [n, d]) => s + n * d, 0);
      const bits = [];
      const pushBits = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
      pushBits(0b0100, 4);
      pushBits(bytes.length, ver < 10 ? 8 : 16);
      for (const b of bytes) pushBits(b, 8);
      pushBits(0, Math.min(4, cap * 8 - bits.length));
      while (bits.length % 8) bits.push(0);
      const data = [];
      for (let i = 0; i < bits.length; i += 8) {
        let v = 0; for (let j = 0; j < 8; j++) v = (v << 1) | bits[i + j]; data.push(v);
      }
      for (let i = 0; data.length < cap; i++) data.push(i % 2 ? 0x11 : 0xec);

      const dBlocks = [], eBlocks = [];
      let off = 0;
      for (const [cnt, dcw] of groups) {
        for (let i = 0; i < cnt; i++) {
          const blk = data.slice(off, off + dcw); off += dcw;
          dBlocks.push(blk); eBlocks.push(rsRem(blk, ecPer));
        }
      }
      const codewords = [];
      const maxD = Math.max(...dBlocks.map((b) => b.length));
      for (let i = 0; i < maxD; i++) for (const b of dBlocks) if (i < b.length) codewords.push(b[i]);
      for (let i = 0; i < ecPer; i++) for (const b of eBlocks) codewords.push(b[i]);

      const size = ver * 4 + 17;
      const m = Array.from({ length: size }, () => new Int8Array(size));
      const fn = Array.from({ length: size }, () => new Uint8Array(size));
      const setFn = (r, c, v) => { if (r >= 0 && r < size && c >= 0 && c < size) { m[r][c] = v ? 1 : 0; fn[r][c] = 1; } };
      const finder = (r0, c0) => {
        for (let r = -1; r <= 7; r++) for (let c = -1; c <= 7; c++) {
          const on = r >= 0 && r <= 6 && c >= 0 && c <= 6 && (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
          setFn(r0 + r, c0 + c, on);
        }
      };
      finder(0, 0); finder(0, size - 7); finder(size - 7, 0);
      for (let i = 8; i < size - 8; i++) { setFn(6, i, i % 2 === 0); setFn(i, 6, i % 2 === 0); }
      for (const r of aligns) for (const c of aligns) {
        if (fn[r][c]) continue;
        for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) setFn(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
      }
      // Reserve format info (and version info for v >= 7)
      for (let i = 0; i < 9; i++) { if (!fn[8][i]) setFn(8, i, 0); if (!fn[i][8]) setFn(i, 8, 0); }
      for (let i = 0; i < 8; i++) { setFn(8, size - 1 - i, 0); setFn(size - 1 - i, 8, 0); }
      setFn(size - 8, 8, 1);
      if (ver >= 7) {
        let vBits = ver << 12;
        for (let i = 5; i >= 0; i--) if ((vBits >>> (i + 12)) & 1) vBits ^= 0x1f25 << i;
        const vInfo = (ver << 12) | vBits;
        for (let i = 0; i < 18; i++) {
          const bit = (vInfo >>> i) & 1;
          setFn(Math.floor(i / 3), size - 11 + (i % 3), bit);
          setFn(size - 11 + (i % 3), Math.floor(i / 3), bit);
        }
      }
      // Place data bits
      let bitIdx = 0;
      const totalBits = codewords.length * 8;
      for (let right = size - 1; right >= 1; right -= 2) {
        if (right === 6) right = 5;
        const upward = ((right + 1) & 2) === 0;
        for (let step = 0; step < size; step++) {
          const r = upward ? size - 1 - step : step;
          for (let j = 0; j < 2; j++) {
            const c = right - j;
            if (fn[r][c]) continue;
            const b = bitIdx < totalBits ? (codewords[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1 : 0;
            m[r][c] = b; bitIdx++;
          }
        }
      }
      // Apply mask 0: (r + c) % 2 === 0 (or pick best of 0..3)
      const maskFns = [(r, c) => (r + c) % 2 === 0, (r) => r % 2 === 0, (_, c) => c % 3 === 0, (r, c) => (r + c) % 3 === 0];
      let bestMask = 0, bestScore = Infinity, bestGrid = null;
      for (let mk = 0; mk < maskFns.length; mk++) {
        const g = m.map((row, r) => row.map((v, c) => (fn[r][c] ? v : v ^ (maskFns[mk](r, c) ? 1 : 0))));
        let pen = 0;
        for (let r = 0; r < size; r++) {
          let run = 1;
          for (let c = 1; c < size; c++) { if (g[r][c] === g[r][c - 1]) { run++; if (run === 5) pen += 3; else if (run > 5) pen++; } else run = 1; }
        }
        for (let c = 0; c < size; c++) {
          let run = 1;
          for (let r = 1; r < size; r++) { if (g[r][c] === g[r - 1][c]) { run++; if (run === 5) pen += 3; else if (run > 5) pen++; } else run = 1; }
        }
        if (pen < bestScore) { bestScore = pen; bestMask = mk; bestGrid = g; }
      }
      // Format info: ECC-M = 00, ECC-H = 10, mask = bestMask (3 bits)
      const ecBits = useH ? 0b10 : 0b00;
      const fmtData = (ecBits << 3) | bestMask;
      let fRem = fmtData << 10;
      for (let i = 4; i >= 0; i--) if ((fRem >>> (i + 10)) & 1) fRem ^= 0x537 << i;
      const fmt = ((fmtData << 10) | fRem) ^ 0x5412;
      const setFmt = (r, c, idx) => { bestGrid[r][c] = (fmt >>> idx) & 1; };
      for (let i = 0; i <= 5; i++) setFmt(8, i, 14 - i);
      setFmt(8, 7, 8); setFmt(8, 8, 7); setFmt(7, 8, 6);
      for (let i = 0; i <= 5; i++) setFmt(5 - i, 8, 5 - i);
      for (let i = 0; i < 8; i++) setFmt(8, size - 1 - i, i);
      for (let i = 0; i < 7; i++) setFmt(size - 7 + i, 8, 14 - i);
      return bestGrid;
    }
    return { encode };
  })();

  /* ---------------- 3. High-Res Boutique BioAre Payment Card (with น้อง Mito Mascot) ---------------- */
  const assetCache = new Map();
  function loadAsset(relPath) {
    if (assetCache.has(relPath)) return assetCache.get(relPath);
    const url = new URL(relPath, location.href).href;
    const p = new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = url;
    });
    assetCache.set(relPath, p);
    return p;
  }

  function rrect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function drawSparkle(ctx, cx, cy, r, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.quadraticCurveTo(cx, cy, cx + r, cy);
    ctx.quadraticCurveTo(cx, cy, cx, cy + r);
    ctx.quadraticCurveTo(cx, cy, cx - r, cy);
    ctx.quadraticCurveTo(cx, cy, cx, cy - r);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function wrapLines(ctx, text, maxW, maxLines = 2) {
    const words = String(text || '').split(/\s+/);
    const lines = []; let cur = '';
    for (const w of words) {
      const test = cur ? cur + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && cur) {
        lines.push(cur); cur = w;
        if (lines.length === maxLines - 1) break;
      } else cur = test;
    }
    if (cur) lines.push(cur);
    return lines.slice(0, maxLines);
  }

  function paintBillCard(canvas, bill, assets = {}) {
    const showLinkQr = Boolean(bill.token && !bill.hideLinkQr);
    const sessions = Array.isArray(bill.sessions) ? bill.sessions : [];
    const totalSessHours = Math.round(sessions.reduce((s, x) => s + Number(x.hours || 0), 0) * 100) / 100;
    const W = 880, H = showLinkQr ? 1560 : 1360;
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    const font = '"Anuphan","IBM Plex Sans Thai","Leelawadee UI",Tahoma,sans-serif';

    // 1. Dreamy Pastel Aurora Canvas Backdrop
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#f1ebff');
    bgGrad.addColorStop(0.45, '#f8f5ff');
    bgGrad.addColorStop(1, '#eef5ff');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Soft pastel aura blobs
    const blob1 = ctx.createRadialGradient(130, 120, 20, 130, 120, 320);
    blob1.addColorStop(0, 'rgba(196, 178, 255, 0.36)');
    blob1.addColorStop(1, 'rgba(196, 178, 255, 0)');
    ctx.fillStyle = blob1; ctx.fillRect(0, 0, W, H);

    const blob2 = ctx.createRadialGradient(W - 90, H - 140, 20, W - 90, H - 140, 360);
    blob2.addColorStop(0, 'rgba(255, 210, 238, 0.38)');
    blob2.addColorStop(1, 'rgba(255, 210, 238, 0)');
    ctx.fillStyle = blob2; ctx.fillRect(0, 0, W, H);

    // 2. Main Outer Elevated Ticket Card
    const cardX = 36, cardY = 36, cardW = W - 72, cardH = H - 72;
    ctx.save();
    ctx.shadowColor = 'rgba(67, 46, 148, 0.16)';
    ctx.shadowBlur = 42;
    ctx.shadowOffsetY = 18;
    rrect(ctx, cardX, cardY, cardW, cardH, 42);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();

    ctx.save();
    rrect(ctx, cardX, cardY, cardW, cardH, 42);
    ctx.clip();

    // 3. Dreamy Lavender-Violet Hero Top with น้อง Mito Mascot
    const heroH = 290;
    const hGrad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + heroH);
    hGrad.addColorStop(0, '#442ea3');
    hGrad.addColorStop(0.55, '#6a46d6');
    hGrad.addColorStop(1, '#9b7ef5');
    ctx.fillStyle = hGrad;
    ctx.fillRect(cardX, cardY, cardW, heroH);

    // Decorative soft moon glow behind mascot
    const moon = ctx.createRadialGradient(cardX + cardW - 155, cardY + 155, 20, cardX + cardW - 155, cardY + 155, 190);
    moon.addColorStop(0, 'rgba(255, 255, 255, 0.30)');
    moon.addColorStop(0.65, 'rgba(255, 226, 248, 0.14)');
    moon.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = moon;
    ctx.fillRect(cardX, cardY, cardW, heroH);

    // Subtle concentric rings behind mascot
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cardX + cardW - 150, cardY + 158, 108, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cardX + cardW - 150, cardY + 158, 152, 0, Math.PI * 2); ctx.stroke();

    // Cute sparkles
    drawSparkle(ctx, cardX + cardW - 280, cardY + 76, 13, 'rgba(255,244,196,0.92)');
    drawSparkle(ctx, cardX + cardW - 56, cardY + 66, 9, 'rgba(255,255,255,0.85)');
    drawSparkle(ctx, cardX + 490, cardY + 236, 10, 'rgba(220,247,255,0.85)');

    // Brand Pill (Logo + BioAre Academy)
    rrect(ctx, cardX + 38, cardY + 34, 242, 48, 24);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    if (assets.logo) {
      ctx.drawImage(assets.logo, cardX + 48, cardY + 41, 34, 34);
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 21px ' + font;
    ctx.fillText('BioAre Academy', cardX + 92, cardY + 66);

    // Hero Title & Date
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 44px ' + font;
    ctx.fillText('ใบแจ้งยอดค่าเรียน', cardX + 38, cardY + 148);

    const dateStr = new Date(bill.createdAt || Date.now()).toLocaleDateString('th-TH', {
      timeZone: 'Asia/Bangkok', day: 'numeric', month: 'long', year: 'numeric'
    });
    ctx.fillStyle = 'rgba(244,239,255,0.94)';
    ctx.font = '600 21px ' + font;
    ctx.fillText('ออกเมื่อ ' + dateStr, cardX + 38, cardY + 190);

    // Ref Pill inside hero
    const refText = bill.token ? 'REF · ' + String(bill.token).slice(0, 8).toUpperCase() : 'BIOARE · PROMPTPAY';
    rrect(ctx, cardX + 38, cardY + 210, 236, 38, 19);
    ctx.fillStyle = 'rgba(24, 14, 66, 0.28)';
    ctx.fill();
    ctx.fillStyle = '#efeaff';
    ctx.font = '700 18px ' + font;
    ctx.fillText(refText, cardX + 58, cardY + 236);

    // Draw น้อง Mito Mascot on the right side of Hero!
    if (assets.mascot) {
      const mImg = assets.mascot;
      const ratio = mImg.width / Math.max(1, mImg.height);
      const drawH = 258;
      const drawW = Math.min(280, drawH * ratio);
      const drawX = cardX + cardW - drawW - 22;
      const drawY = cardY + heroH - drawH + 14;
      ctx.save();
      ctx.shadowColor = 'rgba(34, 18, 88, 0.32)';
      ctx.shadowBlur = 22;
      ctx.shadowOffsetY = 10;
      ctx.drawImage(mImg, drawX, drawY, drawW, drawH);
      ctx.restore();
    }

    // Soft curved wave separating hero from white body
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(cardX, cardY + heroH - 22);
    ctx.quadraticCurveTo(cardX + cardW * 0.5, cardY + heroH + 16, cardX + cardW, cardY + heroH - 22);
    ctx.lineTo(cardX + cardW, cardY + heroH + 24);
    ctx.lineTo(cardX, cardY + heroH + 24);
    ctx.closePath();
    ctx.fill();

    // 4. Student & Course Details Section
    const bodyX = cardX + 42;
    const bodyW = cardW - 84;
    let y = cardY + heroH + 26;

    // Student Row
    rrect(ctx, bodyX, y, bodyW, 188, 26);
    ctx.fillStyle = '#faf8ff';
    ctx.fill();
    ctx.strokeStyle = '#ece6fa';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Left accent strip inside info card
    rrect(ctx, bodyX + 14, y + 18, 7, 152, 4);
    ctx.fillStyle = '#7c5ae6';
    ctx.fill();

    ctx.fillStyle = '#7c6fa6';
    ctx.font = '700 19px ' + font;
    ctx.fillText('นักเรียน', bodyX + 38, y + 44);

    ctx.fillStyle = '#231947';
    ctx.font = '800 33px ' + font;
    ctx.fillText(String(bill.studentName || 'นักเรียน BioAre').slice(0, 32), bodyX + 38, y + 86);

    ctx.fillStyle = '#7c6fa6';
    ctx.font = '700 18px ' + font;
    ctx.fillText('คอร์สเรียน: ', bodyX + 38, y + 126);
    ctx.fillStyle = '#362a66';
    ctx.font = '700 23px ' + font;
    const cLine = wrapLines(ctx, bill.courseName || 'คอร์สเรียน BioAre', bodyW - 155, 1)[0] || '';
    ctx.fillText(cLine, bodyX + 136, y + 127);

    if (bill.detail) {
      rrect(ctx, bodyX + 38, y + 142, Math.min(bodyW - 56, ctx.measureText(bill.detail).width + 44), 34, 17);
      ctx.fillStyle = '#ede7ff';
      ctx.fill();
      ctx.fillStyle = '#5839be';
      ctx.font = '700 18px ' + font;
      const dLine = wrapLines(ctx, bill.detail, bodyW - 86, 1)[0] || '';
      ctx.fillText(dLine, bodyX + 54, y + 165);
    }

    // 5. Amount Highlight Card (Jewel Lavender-Mint Gradient)
    y += 208;
    const amtGrad = ctx.createLinearGradient(bodyX, y, bodyX + bodyW, y + 116);
    amtGrad.addColorStop(0, '#f3eeff');
    amtGrad.addColorStop(1, '#e8f8f3');
    rrect(ctx, bodyX, y, bodyW, 118, 26);
    ctx.fillStyle = amtGrad;
    ctx.fill();
    ctx.strokeStyle = '#d6c9f7';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#4e35b0';
    ctx.font = '800 24px ' + font;
    ctx.fillText('ยอดชำระสุทธิ', bodyX + 28, y + 52);
    ctx.fillStyle = '#2d7a64';
    ctx.font = '600 19px ' + font;
    ctx.fillText('✓ สแกน QR ด้านล่าง ยอดเงินขึ้นอัตโนมัติ', bodyX + 28, y + 86);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#4526b5';
    ctx.font = '800 52px ' + font;
    ctx.fillText('฿' + fmtMoney(bill.amount || 0), bodyX + bodyW - 28, y + 78);
    ctx.textAlign = 'left';

    // 6. Perforated Ticket Divider Line
    y += 144;
    ctx.save();
    ctx.strokeStyle = '#ddd5f5';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([10, 10]);
    ctx.beginPath();
    ctx.moveTo(cardX + 34, y);
    ctx.lineTo(cardX + cardW - 34, y);
    ctx.stroke();
    ctx.restore();

    // 7. Framed PromptPay QR Zone (ECC-H 30% for safe center BioAre logo!)
    y += 24;
    const ppId = String(bill.promptpayId || DEFAULT_PP).replace(/\D/g, '') || DEFAULT_PP;
    const payload = buildPromptPayPayload(ppId, Number(bill.amount || 0));
    const grid = QR.encode(payload, 'H');
    const n = grid.length;
    const qrTarget = 324;
    const cell = Math.max(4, Math.floor(qrTarget / (n + 4)));
    const actual = cell * (n + 4);
    const qrX = Math.floor((W - actual) / 2);

    // Thai QR PromptPay Pill Header
    const headW = 368, headX = Math.floor((W - headW) / 2);
    rrect(ctx, headX, y, headW, 46, 14);
    ctx.fillStyle = '#113566';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 20px ' + font;
    ctx.fillText('THAI QR PAYMENT  ·  PromptPay', W / 2, y + 30);

    const qrY = y + 60;
    // Soft framed QR background + decorative scan corner brackets
    rrect(ctx, qrX - 18, qrY - 14, actual + 36, actual + 28, 26);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#e5ddf9';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Corner purple scan brackets
    const bx1 = qrX - 10, by1 = qrY - 6, bx2 = qrX + actual + 10, by2 = qrY + actual + 6, bl = 26;
    ctx.strokeStyle = '#6f4bd8';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    [[bx1, by1 + bl, bx1, by1, bx1 + bl, by1],
     [bx2 - bl, by1, bx2, by1, bx2, by1 + bl],
     [bx1, by2 - bl, bx1, by2, bx1 + bl, by2],
     [bx2 - bl, by2, bx2, by2, bx2, by2 - bl]].forEach(([x1, y1, x2, y2, x3, y3]) => {
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.stroke();
    });

    // Crisp QR Modules
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(qrX, qrY, actual, actual);
    ctx.fillStyle = '#1d1438';
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (grid[r][c]) ctx.fillRect(qrX + (c + 2) * cell, qrY + (r + 2) * cell, cell, cell);
      }
    }

    // Center BioAre Logo Emblem (safe <= 20% width on ECC-H 30% QR)
    const logoBadge = Math.round(actual * 0.21);
    const lCx = qrX + actual / 2;
    const lCy = qrY + actual / 2;
    const lBoxX = Math.round(lCx - logoBadge / 2);
    const lBoxY = Math.round(lCy - logoBadge / 2);
    ctx.save();
    rrect(ctx, lBoxX - 5, lBoxY - 5, logoBadge + 10, logoBadge + 10, 18);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    rrect(ctx, lBoxX, lBoxY, logoBadge, logoBadge, 14);
    ctx.fillStyle = '#f6f2ff';
    ctx.fill();
    ctx.strokeStyle = '#d8cbf8';
    ctx.lineWidth = 2;
    ctx.stroke();
    if (assets.logo) {
      const pad = 7;
      ctx.drawImage(assets.logo, lBoxX + pad, lBoxY + pad, logoBadge - pad * 2, logoBadge - pad * 2);
    } else {
      ctx.fillStyle = '#603dc4';
      ctx.font = '800 24px ' + font;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('BA', lCx, lCy + 1);
      ctx.textBaseline = 'alphabetic';
    }
    ctx.restore();

    // Account Details Pill below QR
    const accY = qrY + actual + 32;
    rrect(ctx, bodyX + 24, accY, bodyW - 48, 82, 20);
    ctx.fillStyle = '#faf8ff';
    ctx.fill();
    ctx.strokeStyle = '#ece6fa';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#2a204f';
    ctx.font = '800 22px ' + font;
    ctx.fillText('ชื่อบัญชี: ' + String(bill.accountName || DEFAULT_ACC), W / 2, accY + 34);
    ctx.fillStyle = '#6b608f';
    ctx.font = '600 19px ' + font;
    ctx.fillText('พร้อมเพย์: ' + maskPP(ppId) + '  ·  สแกนได้ทุกธนาคาร', W / 2, accY + 64);

    // Optional Secondary QR Strip: Scan with Camera/LINE to view Cycle Learning History & Attach Slip
    if (showLinkQr) {
      const stripY = accY + 102;
      const stripH = 166;
      const stripGrad = ctx.createLinearGradient(bodyX, stripY, bodyX + bodyW, stripY + stripH);
      stripGrad.addColorStop(0, '#f5f1ff');
      stripGrad.addColorStop(1, '#eefaf5');
      rrect(ctx, bodyX, stripY, bodyW, stripH, 24);
      ctx.fillStyle = stripGrad;
      ctx.fill();
      ctx.strokeStyle = '#d9cdf8';
      ctx.lineWidth = 2;
      ctx.stroke();

      const linkHref = payUrl(bill.token);
      const lGrid = QR.encode(linkHref);
      const ln = lGrid.length;
      const lTarget = 128;
      const lCell = Math.max(2, Math.floor(lTarget / (ln + 4)));
      const lActual = lCell * (ln + 4);
      const lQrX = bodyX + bodyW - lActual - 24;
      const lQrY = stripY + Math.floor((stripH - lActual) / 2);

      rrect(ctx, lQrX - 8, lQrY - 8, lActual + 16, lActual + 16, 14);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = '#dcd2f7';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#2a1d54';
      for (let r = 0; r < ln; r++) {
        for (let c = 0; c < ln; c++) {
          if (lGrid[r][c]) ctx.fillRect(lQrX + (c + 2) * lCell, lQrY + (r + 2) * lCell, lCell, lCell);
        }
      }

      ctx.textAlign = 'left';
      const txtMaxW = lQrX - bodyX - 44;
      rrect(ctx, bodyX + 22, stripY + 20, 278, 32, 16);
      ctx.fillStyle = '#6745cc';
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 16px ' + font;
      ctx.fillText('สแกนดูประวัติการเรียน & แนบสลิป', bodyX + 38, stripY + 42);

      ctx.fillStyle = '#271c4d';
      ctx.font = '800 23px ' + font;
      const histTitle = sessions.length
        ? `ประวัติเรียนรอบนี้ ${sessions.length} คาบ · รวม ${totalSessHours.toLocaleString('th-TH', { maximumFractionDigits: 2 })} ชม.`
        : 'เปิดดูรายละเอียดคอร์ส & แนบสลิปออนไลน์';
      ctx.fillText(wrapLines(ctx, histTitle, txtMaxW, 1)[0] || histTitle, bodyX + 22, stripY + 88);

      ctx.fillStyle = '#5f5484';
      ctx.font = '600 17px ' + font;
      const subLines = wrapLines(
        ctx,
        bill.periodLabel || 'ใช้กล้องมือถือหรือ LINE สแกน QR ด้านขวา เพื่อดูตารางประวัติการเรียนของรอบนี้อย่างละเอียด',
        txtMaxW,
        2
      );
      subLines.forEach((lnTxt, idx) => ctx.fillText(lnTxt, bodyX + 22, stripY + 118 + idx * 24));
      ctx.textAlign = 'center';
    }

    // Friendly BioAre Sign-off
    ctx.fillStyle = '#7e73a2';
    ctx.font = '600 18px ' + font;
    ctx.fillText('✦  ขอบคุณที่ไว้วางใจให้ BioAre ดูแลการเรียนของน้องครับ  ✦', W / 2, cardY + cardH - 28);
    ctx.textAlign = 'left';

    ctx.restore();

    // Draw side ticket cutout notches matching the pastel background
    const notchY = cardY + heroH + 26 + 208 + 144;
    ctx.fillStyle = '#f5f2ff';
    ctx.beginPath(); ctx.arc(cardX, notchY, 18, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cardX + cardW, notchY, 18, 0, Math.PI * 2); ctx.fill();
  }

  function drawBillCard(canvas, bill) {
    // Immediate sync paint, then auto-upgrade once mascot + logo + webfont finish loading
    paintBillCard(canvas, bill, {});
    const waitFonts = document.fonts?.ready ? document.fonts.ready.catch(() => {}) : Promise.resolve();
    Promise.all([loadAsset('../website/assets/welcome.webp'), loadAsset('../website/assets/mito.svg'), waitFonts])
      .then(([mascot, logo]) => {
        if (canvas.isConnected) paintBillCard(canvas, bill, { mascot, logo });
      })
      .catch(() => {});
  }

  /* ---------------- 4. Manager / Tutor Studio QR Generator Modal ---------------- */
  let dlg = null;
  function ensureModal() {
    if (dlg) return dlg;
    dlg = document.createElement('dialog');
    dlg.className = 'qr30-dlg';
    dlg.innerHTML = `
      <div class="qr30-head">
        <h3><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#6745cc" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM18 18h3v3h-3zM18 14h3M14 19h2"/></svg> สร้างการ์ด QR แจ้งผู้ปกครอง</h3>
        <button type="button" class="qr30-close" aria-label="ปิด">×</button>
      </div>
      <div class="qr30-body">
        <form class="qr30-form" id="qr30Form">
          <input type="hidden" name="studentId">
          <input type="hidden" name="enrollmentId">
          <label>ชื่อนักเรียน<input name="studentName" required maxlength="140" placeholder="เช่น น้องมายด์"></label>
          <label>ชื่อคอร์สเรียน<input name="courseName" required maxlength="180" placeholder="เช่น ฟิสิกส์ ม.ปลาย"></label>
          <label>รายละเอียด / งวดหรือชั่วโมงค้าง<input name="detail" maxlength="240" placeholder="เช่น เรียนรายชั่วโมง รอชำระ 4 ชม."></label>
          <label>ยอดที่ต้องชำระ (บาท)<input name="amount" type="number" min="1" step="0.01" required placeholder="เช่น 800"></label>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
            <label>พร้อมเพย์ (PromptPay)<input name="promptpayId" value="${DEFAULT_PP}"></label>
            <label>ชื่อบัญชี<input name="accountName" value="${DEFAULT_ACC}"></label>
          </div>
          <div class="qr30-sessions-box" id="qr30SessionsBox" hidden>
            <div class="qr30-sess-top">
              <label class="qr30-sess-chk">
                <input type="checkbox" name="includeHistory" checked>
                <span id="qr30SessTitle">เลือกรอบเวลาเรียนที่จะแนบไปกับ QR</span>
              </label>
              <span class="qr30-sess-sum" id="qr30SessSum"></span>
            </div>
            <div class="qr30-sess-tools" id="qr30SessTools">
              <div class="qr30-sess-tabs">
                <button type="button" class="qr30-mini-tab is-active" data-qr-scope="unbilled" id="qr30ScopeUnbilled">รอบใหม่ที่ยังไม่ตัด</button>
                <button type="button" class="qr30-mini-tab" data-qr-scope="all" id="qr30ScopeAll">ทั้งหมด</button>
              </div>
              <div class="qr30-sess-dates">
                <label><span>ตั้งแต่</span><input type="date" id="qr30DateFrom" aria-label="ตั้งแต่วันที่"></label>
                <label><span>ถึง</span><input type="date" id="qr30DateTo" aria-label="ถึงวันที่"></label>
              </div>
              <div class="qr30-sess-quick">
                <button type="button" class="qr30-mini-link" id="qr30PickAll">เลือกทั้งหมดในรายการ</button>
                <button type="button" class="qr30-mini-link" id="qr30PickNone">ล้างที่เลือก</button>
                <button type="button" class="qr30-mini-link" id="qr30ClearDates">ล้างช่วงวันที่</button>
              </div>
            </div>
            <div class="qr30-sess-list" id="qr30SessList"></div>
            <label class="qr30-cut-chk" id="qr30CutWrap" hidden>
              <input type="checkbox" name="cutAfterCreate">
              <span>✂️ ตัดรอบคาบที่เลือกทันทีหลังออกบิล <small>(ซ่อนจากรอบถัดไปใน Manager · เด็กยังดูย้อนหลังได้ครบ)</small></span>
            </label>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="submit" class="qr30-btn primary" id="qr30CreateBtn" style="flex:1">สร้าง / อัปเดตลิงก์ &amp; QR ให้ผู้ปกครอง</button>
            <button type="button" class="qr30-btn" id="qr30CutNowBtn" hidden title="ตัดรอบคาบที่เลือกไว้ทันทีโดยซ่อนจาก Manager แต่เด็กยังดูย้อนหลังได้">✂️ ตัดรอบคาบที่เลือก</button>
          </div>
          <div class="qr30-linkbox" id="qr30LinkBox" hidden>
            <strong style="font-size:13px;color:#4a32a6">ลิงก์เฉพาะนักเรียนคนนี้ (เปิดดูประวัติเรียนรอบนี้ + สแกน QR + แนบสลิปได้ทันที):</strong>
            <code id="qr30LinkUrl"></code>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button type="button" class="qr30-btn ok" id="qr30CopyLink" style="flex:1">คัดลอกลิงก์</button>
              <button type="button" class="qr30-btn" id="qr30CopyText" style="flex:1">คัดลอกข้อความแจ้งผู้ปกครอง</button>
              <a class="qr30-btn" id="qr30OpenLink" target="_blank" rel="noopener">เปิดดูหน้าผู้ปกครอง ↗</a>
            </div>
          </div>
          <div class="qr30-msg" id="qr30Msg" role="status"></div>
        </form>
        <div class="qr30-preview">
          <canvas id="qr30Canvas" class="qr30-canvas"></canvas>
          <div class="qr30-actions">
            <button type="button" class="qr30-btn primary" id="qr30Download">📥 ดาวน์โหลดการ์ดรูปภาพ (PNG)</button>
          </div>
        </div>
      </div>
    `;
    document.body.append(dlg);
    dlg.querySelector('.qr30-close').onclick = () => dlg.close();
    dlg.onclick = (e) => { if (e.target === dlg) dlg.close(); };
    return dlg;
  }

  function sbClient() {
    return window.AreWarinAPI?.sb || window.sb || window.awSupabase || null;
  }

  function payUrl(token) {
    return new URL('../pay/?t=' + encodeURIComponent(token), location.href).href;
  }

  function fmtDayShort(iso) {
    if (!iso) return '—';
    try {
      return new Date(String(iso).slice(0, 10) + 'T12:00:00Z').toLocaleDateString('th-TH', {
        day: 'numeric', month: 'short', year: '2-digit', timeZone: 'UTC'
      });
    } catch { return iso; }
  }

  function open(prefill = {}) {
    const modal = ensureModal();
    const form = modal.querySelector('#qr30Form');
    const canvas = modal.querySelector('#qr30Canvas');
    const linkBox = modal.querySelector('#qr30LinkBox');
    const sessBox = modal.querySelector('#qr30SessionsBox');
    const sessTitle = modal.querySelector('#qr30SessTitle');
    const sessSum = modal.querySelector('#qr30SessSum');
    const sessList = modal.querySelector('#qr30SessList');
    const scopeUnbilledBtn = modal.querySelector('#qr30ScopeUnbilled');
    const scopeAllBtn = modal.querySelector('#qr30ScopeAll');
    const dateFromEl = modal.querySelector('#qr30DateFrom');
    const dateToEl = modal.querySelector('#qr30DateTo');
    const cutWrap = modal.querySelector('#qr30CutWrap');
    const cutNowBtn = modal.querySelector('#qr30CutNowBtn');
    const msg = modal.querySelector('#qr30Msg');
    const btn = modal.querySelector('#qr30CreateBtn');

    const rawSessions = Array.isArray(prefill.allSessions)
      ? prefill.allSessions
      : Array.isArray(prefill.sessions)
      ? prefill.sessions
      : [];
    const allSessions = rawSessions.map((x, idx) => ({ ...x, _idx: idx }));
    const unbilledCount = allSessions.filter((x) => !x.billed).length;
    const isMgr = prefill.isManager === true || (!window.BIOARE_TUTOR_STUDIO_MODE && prefill.isManager !== false);
    const isHourly = Boolean(prefill.hourly);
    const hourlyRate = Number(prefill.hourlyRate || 200);

    let scope = unbilledCount > 0 ? 'unbilled' : 'all';
    const selectedSet = new Set(
      allSessions
        .filter((x) => (scope === 'unbilled' ? !x.billed : true))
        .map((x) => x._idx)
    );

    let currentBill = {
      studentId: prefill.studentId || '',
      enrollmentId: prefill.enrollmentId || '',
      studentName: prefill.studentName || '',
      courseName: prefill.courseName || 'คอร์สเรียน BioAre',
      detail: prefill.detail || '',
      periodLabel: prefill.periodLabel || '',
      sessions: allSessions.filter((x) => selectedSet.has(x._idx)),
      includeHistory: prefill.includeHistory !== false,
      amount: Number(prefill.amount || 0) || '',
      promptpayId: prefill.promptpayId || DEFAULT_PP,
      accountName: prefill.accountName || DEFAULT_ACC,
      token: prefill.token || ''
    };

    form.elements.studentId.value = currentBill.studentId;
    form.elements.enrollmentId.value = currentBill.enrollmentId;
    form.elements.studentName.value = currentBill.studentName;
    form.elements.courseName.value = currentBill.courseName;
    form.elements.detail.value = currentBill.detail;
    form.elements.amount.value = currentBill.amount;
    form.elements.promptpayId.value = currentBill.promptpayId;
    form.elements.accountName.value = currentBill.accountName;
    if (form.elements.includeHistory) form.elements.includeHistory.checked = currentBill.includeHistory;
    if (form.elements.cutAfterCreate) form.elements.cutAfterCreate.checked = false;
    if (dateFromEl) dateFromEl.value = '';
    if (dateToEl) dateToEl.value = '';
    msg.textContent = '';

    const visibleSessions = () => {
      const df = dateFromEl?.value || '';
      const dt = dateToEl?.value || '';
      return allSessions.filter((x) => {
        if (scope === 'unbilled' && x.billed) return false;
        const d = String(x.day || '').slice(0, 10);
        if (df && d && d < df) return false;
        if (dt && d && d > dt) return false;
        return true;
      });
    };

    const getPickedSessions = () => allSessions.filter((x) => selectedSet.has(x._idx));

    const computePeriodLabel = (picked) => {
      if (!picked.length) return '';
      const hrs = Math.round(picked.reduce((s, x) => s + Number(x.hours || 0), 0) * 100) / 100;
      const days = picked.map((x) => String(x.day || '').slice(0, 10)).filter(Boolean).sort();
      const first = days[0] || '';
      const last = days[days.length - 1] || first;
      const range = first && last && first !== last ? `${fmtDayShort(first)} – ${fmtDayShort(last)}` : fmtDayShort(last);
      return `รอบเรียน ${range} · ${picked.length} คาบ (${hrs.toLocaleString('th-TH', { maximumFractionDigits: 2 })} ชม.)`;
    };

    const readForm = () => {
      const inc = form.elements.includeHistory ? form.elements.includeHistory.checked : true;
      const picked = inc ? getPickedSessions() : [];
      const pLbl = picked.length ? computePeriodLabel(picked) : currentBill.periodLabel;
      return {
        ...currentBill,
        studentId: form.elements.studentId.value.trim(),
        enrollmentId: form.elements.enrollmentId.value.trim(),
        studentName: form.elements.studentName.value.trim(),
        courseName: form.elements.courseName.value.trim(),
        detail: form.elements.detail.value.trim(),
        periodLabel: pLbl,
        amount: Number(form.elements.amount.value || 0),
        promptpayId: form.elements.promptpayId.value.trim() || DEFAULT_PP,
        accountName: form.elements.accountName.value.trim() || DEFAULT_ACC,
        includeHistory: inc,
        cutAfterCreate: Boolean(form.elements.cutAfterCreate?.checked),
        sessions: picked.map(({ _idx, ...rest }) => rest)
      };
    };

    const redraw = () => {
      try { drawBillCard(canvas, readForm()); } catch {}
    };

    const renderSessionPicker = ({ syncAmount = false } = {}) => {
      if (!allSessions.length) {
        sessBox.hidden = true;
        sessList.innerHTML = '';
        if (cutWrap) cutWrap.hidden = true;
        if (cutNowBtn) cutNowBtn.hidden = true;
        return;
      }
      sessBox.hidden = false;
      const vis = visibleSessions();
      const picked = getPickedSessions();
      const sumHrs = Math.round(picked.reduce((s, x) => s + Number(x.hours || 0), 0) * 100) / 100;
      const unbCnt = allSessions.filter((x) => !x.billed).length;
      sessTitle.textContent = `เลือกรอบเวลาเรียนที่จะแนบใน QR`;
      if (sessSum) sessSum.textContent = `เลือก ${picked.length} คาบ · รวม ${sumHrs.toLocaleString('th-TH', { maximumFractionDigits: 2 })} ชม.`;
      if (scopeUnbilledBtn) {
        scopeUnbilledBtn.textContent = `รอบใหม่ที่ยังไม่ตัด (${unbCnt})`;
        scopeUnbilledBtn.classList.toggle('is-active', scope === 'unbilled');
      }
      if (scopeAllBtn) {
        scopeAllBtn.textContent = `ทั้งหมด (${allSessions.length})`;
        scopeAllBtn.classList.toggle('is-active', scope === 'all');
      }
      const hasCuttable = isMgr && currentBill.studentId && picked.some((x) => !x.billed && x.session_id);
      if (cutWrap) cutWrap.hidden = !hasCuttable;
      if (cutNowBtn) cutNowBtn.hidden = !hasCuttable;

      if (syncAmount && picked.length) {
        currentBill.periodLabel = computePeriodLabel(picked);
        if (isHourly && sumHrs > 0) {
          form.elements.amount.value = Math.round(sumHrs * hourlyRate);
          form.elements.detail.value = `เรียนรายชั่วโมง · ${picked.length} คาบ (${sumHrs.toLocaleString('th-TH', { maximumFractionDigits: 2 })} ชม.)`;
        } else if (/^สรุปการเรียนรอบนี้/.test(form.elements.detail.value || '')) {
          form.elements.detail.value = `สรุปการเรียนรอบนี้ ${picked.length} คาบ (${sumHrs.toLocaleString('th-TH', { maximumFractionDigits: 2 })} ชม.)`;
        }
      }

      sessList.innerHTML = vis.length
        ? vis
            .map((x) => {
              const checked = selectedSet.has(x._idx);
              const hrs = Number(x.hours || 0).toLocaleString('th-TH', { maximumFractionDigits: 2 });
              return `<label class="qr30-sess-item ${x.billed ? 'is-billed' : ''} ${checked ? 'is-picked' : ''}">
                <input type="checkbox" data-qr-sess-idx="${x._idx}" ${checked ? 'checked' : ''}>
                <span class="qr30-sess-date"><b>${esc(fmtDayShort(x.day))}</b>${x.start ? ' ' + esc(x.start) : ''}</span>
                <span class="qr30-sess-topic">${esc(x.topic || currentBill.courseName)}${x.billed ? ' <em class="qr30-cut-tag">✂️ ตัดรอบแล้ว</em>' : ''}</span>
                <b>${hrs} ชม.</b>
              </label>`;
            })
            .join('')
        : `<div class="qr30-sess-more">ไม่มีคาบเรียนในช่วงที่กรอง (ลองสลับไปดู “ทั้งหมด” หรือล้างช่วงวันที่ครับ)</div>`;

      sessList.querySelectorAll('[data-qr-sess-idx]').forEach((chk) => {
        chk.onchange = () => {
          const idx = Number(chk.dataset.qrSessIdx);
          if (chk.checked) selectedSet.add(idx);
          else selectedSet.delete(idx);
          renderSessionPicker({ syncAmount: true });
          redraw();
          if (currentBill.token) {
            msg.textContent = 'ปรับรอบเวลาเรียนแล้ว · กด “สร้าง / อัปเดตลิงก์ & QR” เพื่อบันทึกคาบที่เลือกลงลิงก์ครับ';
          }
        };
      });
    };

    if (scopeUnbilledBtn) {
      scopeUnbilledBtn.onclick = () => {
        scope = 'unbilled';
        selectedSet.clear();
        visibleSessions().forEach((x) => selectedSet.add(x._idx));
        renderSessionPicker({ syncAmount: true });
        redraw();
      };
    }
    if (scopeAllBtn) {
      scopeAllBtn.onclick = () => {
        scope = 'all';
        renderSessionPicker({ syncAmount: false });
        redraw();
      };
    }
    const onDateFilterChange = () => {
      selectedSet.clear();
      visibleSessions().forEach((x) => selectedSet.add(x._idx));
      renderSessionPicker({ syncAmount: true });
      redraw();
    };
    if (dateFromEl) dateFromEl.onchange = onDateFilterChange;
    if (dateToEl) dateToEl.onchange = onDateFilterChange;
    modal.querySelector('#qr30PickAll').onclick = () => {
      visibleSessions().forEach((x) => selectedSet.add(x._idx));
      renderSessionPicker({ syncAmount: true });
      redraw();
    };
    modal.querySelector('#qr30PickNone').onclick = () => {
      selectedSet.clear();
      renderSessionPicker({ syncAmount: false });
      redraw();
    };
    modal.querySelector('#qr30ClearDates').onclick = () => {
      if (dateFromEl) dateFromEl.value = '';
      if (dateToEl) dateToEl.value = '';
      onDateFilterChange();
    };

    if (cutNowBtn) {
      cutNowBtn.onclick = async () => {
        const picked = getPickedSessions().filter((x) => !x.billed && x.session_id);
        if (!picked.length || !currentBill.studentId) return;
        if (!confirm(`ยืนยันตัดรอบบิล ${picked.length} คาบเรียนนี้?\n\nคาบเหล่านี้จะถูกซ่อนออกจากรอบบิลถัดไปใน Manager/Studio แต่นักเรียนยังสามารถเข้าดูประวัติการเรียนย้อนหลังได้ครบ 100% ครับ`)) return;
        cutNowBtn.disabled = true;
        msg.textContent = 'กำลังตัดรอบบิล…';
        try {
          const sb = sbClient();
          const { data, error } = await sb.rpc('bioare_cut_cycle30', {
            p: {
              op: 'cut',
              studentId: currentBill.studentId,
              sessionIds: picked.map((x) => x.session_id),
              cycleLabel: computePeriodLabel(picked)
            }
          });
          if (error) throw error;
          picked.forEach((x) => { x.billed = true; });
          renderSessionPicker({ syncAmount: false });
          msg.textContent = `✓ ตัดรอบเรียบร้อยแล้ว ${data?.count || picked.length} คาบ (ซ่อนในรอบถัดไป · เด็กยังดูย้อนหลังได้ครบ)`;
          window.BioClassTime?.reload?.();
          refreshAdminPanel();
        } catch (err) {
          msg.textContent = err?.message || 'ตัดรอบไม่สำเร็จ (กรุณารัน PATCH-30.11 ใน Supabase ก่อน)';
        } finally {
          cutNowBtn.disabled = false;
        }
      };
    }

    const showLink = (token) => {
      currentBill.token = token;
      const href = payUrl(token);
      linkBox.hidden = false;
      modal.querySelector('#qr30LinkUrl').textContent = href;
      modal.querySelector('#qr30OpenLink').href = href;
      modal.querySelector('#qr30CopyLink').onclick = async () => {
        try { await navigator.clipboard.writeText(href); msg.textContent = '✓ คัดลอกลิงก์ใบแจ้งยอดแล้ว'; }
        catch { prompt('คัดลอกลิงก์', href); }
      };
      modal.querySelector('#qr30CopyText').onclick = async () => {
        const b = readForm();
        const sessLine = b.sessions?.length
          ? `\nประวัติการเรียนรอบนี้: ${b.sessions.length} คาบ (${Math.round(b.sessions.reduce((s, x) => s + Number(x.hours || 0), 0) * 100) / 100} ชม.)`
          : '';
        const txt = `เรียนผู้ปกครองของ ${b.studentName}\nแจ้งยอดชำระค่าเรียน BioAre\nคอร์ส: ${b.courseName}${b.detail ? '\nรายละเอียด: ' + b.detail : ''}${sessLine}\nยอดชำระสุทธิ: ${fmtMoney(b.amount)} บาท\n\nเปิดดูประวัติการเรียนรอบนี้ + การ์ด QR สแกนชำระ (และแนบสลิป) ได้ที่ลิงก์นี้ครับ:\n${href}`;
        try { await navigator.clipboard.writeText(txt); msg.textContent = '✓ คัดลอกข้อความพร้อมลิงก์แล้ว นำไปวางในแชตได้เลย'; }
        catch { prompt('คัดลอกข้อความ', txt); }
      };
      redraw();
    };

    const createBill = async ({ auto = false } = {}) => {
      const b = readForm();
      if (!b.studentName || !(b.amount > 0)) {
        if (!auto) msg.textContent = 'กรุณากรอกชื่อนักเรียนและยอดชำระให้ครบครับ';
        return;
      }
      btn.disabled = true;
      msg.textContent = auto
        ? '✨ กำลังสร้าง QR และลิงก์ประวัติการเรียนอัตโนมัติ…'
        : 'กำลังสร้างลิงก์ใบแจ้งยอดและอัปเดต QR…';
      try {
        const sb = sbClient();
        if (!sb) throw Error('ไม่พบการเชื่อมต่อระบบ');
        const { data, error } = await sb.rpc('bioare_parent_bill_create30', { p: b });
        if (error || !data?.token) throw Error(error?.message || 'สร้างลิงก์ไม่สำเร็จ (กรุณารัน PATCH 30.11 ใน Supabase ก่อน)');
        if (b.cutAfterCreate) {
          getPickedSessions().forEach((x) => { x.billed = true; });
          renderSessionPicker({ syncAmount: false });
          window.BioClassTime?.reload?.();
        }
        showLink(data.token);
        msg.textContent = auto
          ? '✓ สร้าง QR อัตโนมัติพร้อมรอบเรียนที่เลือกแล้ว (เลือกรอบเวลาเรียนใหม่หรือปรับยอดได้ตลอดครับ)'
          : b.cutAfterCreate
          ? '✓ อัปเดตลิงก์ QR และตัดรอบคาบเรียนที่เลือกเรียบร้อยแล้วครับ'
          : '✓ อัปเดตลิงก์และบันทึกใบแจ้งยอดแล้ว ส่งให้ผู้ปกครองได้เลยครับ';
        refreshAdminPanel();
      } catch (err) {
        msg.textContent = err?.message || 'สร้างลิงก์ไม่สำเร็จ';
      } finally { btn.disabled = false; }
    };

    renderSessionPicker({ syncAmount: false });
    if (currentBill.token) showLink(currentBill.token);
    else linkBox.hidden = true;

    form.oninput = (ev) => {
      if (ev.target?.matches?.('[data-qr-sess-idx], #qr30DateFrom, #qr30DateTo')) return;
      redraw();
      if (currentBill.token) {
        msg.textContent = 'มีการแก้ไขข้อมูล · กดปุ่ม “สร้าง / อัปเดตลิงก์ & QR” เพื่อบันทึกยอดใหม่ลงลิงก์';
      }
    };
    modal.querySelector('#qr30Download').onclick = () => {
      const b = readForm();
      redraw();
      const a = document.createElement('a');
      a.download = 'BioAre-QR-' + (b.studentName || 'bill').replace(/[\\/:*?"<>|\s]+/g, '_') + '.png';
      a.href = canvas.toDataURL('image/png');
      a.click();
      msg.textContent = '✓ ดาวน์โหลดการ์ด PNG เรียบร้อยแล้ว';
    };

    form.onsubmit = (ev) => {
      ev.preventDefault();
      createBill({ auto: false });
    };

    redraw();
    if (!modal.open) modal.showModal();

    if (prefill.autoCreate !== false && !currentBill.token && currentBill.studentName && Number(currentBill.amount) > 0) {
      createBill({ auto: true });
    }
  }

  /* ---------------- 5. Manager Payments Section Integration ---------------- */
  let adminHost = null;
  async function refreshAdminPanel() {
    if (!adminHost) return;
    const sb = sbClient();
    if (!sb) return;
    const listBox = adminHost.querySelector('#qr30AdminList');
    try {
      const { data, error } = await sb.rpc('bioare_parent_bills_admin30', { p: { op: 'list' } });
      if (error || !Array.isArray(data)) {
        listBox.innerHTML = '<div style="font-size:13px;color:#7a7098">กด “＋ สร้าง QR แจ้งผู้ปกครอง” ด้านบน หรือกดไอคอน QR ในตารางชำระเงินเพื่อออกการ์ดแจ้งยอด</div>';
        return;
      }
      if (!data.length) {
        listBox.innerHTML = '<div style="font-size:13px;color:#7a7098">ยังไม่มีใบแจ้งยอด QR ที่สร้างไว้ · กดปุ่ม “＋ สร้าง QR แจ้งผู้ปกครอง” เพื่อเริ่มต้นครับ</div>';
        return;
      }
      const badgeOf = (st) => ({
        pending: '<span class="qr30-badge">รอชำระเงิน</span>',
        slip_submitted: '<span class="qr30-badge is-slip">📎 ส่งสลิปแล้ว · รอตรวจ</span>',
        paid: '<span class="qr30-badge is-paid">✓ ชำระแล้ว</span>',
        cancelled: '<span class="qr30-badge is-cancel">ยกเลิก</span>'
      }[st] || '');

      listBox.innerHTML = data.slice(0, 30).map((b, idx) => `
        <div class="qr30-row ${b.status === 'slip_submitted' ? 'has-slip' : ''}">
          <div class="qr30-row-info">
            <strong>${esc(b.studentName)} · ฿${fmtMoney(b.amount)} ${badgeOf(b.status)}${Number(b.cutCount || 0) > 0 ? `<span class="qr30-badge is-cut">✂️ ตัดรอบแล้ว ${b.cutCount} คาบ</span>` : ''}</strong>
            <small>${esc(b.courseName)}${b.periodLabel ? ' · ' + esc(b.periodLabel) : b.detail ? ' · ' + esc(b.detail) : ''}${b.payerNote ? ' · หมายเหตุผู้โอน: ' + esc(b.payerNote) : ''}</small>
          </div>
          <div class="qr30-row-acts">
            <button type="button" data-qr-reopen="${idx}">การ์ด / ลิงก์</button>
            ${b.slipData ? `<button type="button" data-qr-slip="${idx}">ดูสลิป</button>` : ''}
            ${Array.isArray(b.sessions) && b.sessions.length && !Number(b.cutCount || 0) ? `<button type="button" data-qr-cut="${esc(b.id)}" title="ซ่อนคาบของบิลนี้จากรอบถัดไป (เด็กยังดูย้อนหลังได้)">✂️ ตัดรอบ</button>` : ''}
            ${b.status !== 'paid' && b.status !== 'cancelled' ? `<button type="button" class="ok" data-qr-paid="${esc(b.id)}">✓ ยืนยันรับยอด &amp; ตัดรอบ</button>` : ''}
            <button type="button" class="danger" data-qr-del="${esc(b.id)}" data-qr-label="${esc(b.studentName + ' (฿' + fmtMoney(b.amount) + ')')}" title="ลบการ์ด QR นี้ออกจากระบบถาวร">🗑️ ลบ</button>
          </div>
        </div>
      `).join('');

      listBox.querySelectorAll('[data-qr-reopen]').forEach((btn) => {
        btn.onclick = () => open(data[Number(btn.dataset.qrReopen)]);
      });
      listBox.querySelectorAll('[data-qr-cut]').forEach((btn) => {
        btn.onclick = async () => {
          if (!confirm('ตัดรอบคาบเรียนในบิลนี้และซ่อนออกจากรอบถัดไปใน Manager? (นักเรียนยังเข้าดูประวัติย้อนหลังได้ครบครับ)')) return;
          await sb.rpc('bioare_parent_bills_admin30', { p: { op: 'cut_bill', id: btn.dataset.qrCut } });
          window.BioClassTime?.reload?.();
          refreshAdminPanel();
        };
      });
      listBox.querySelectorAll('[data-qr-slip]').forEach((btn) => {
        btn.onclick = () => {
          const b = data[Number(btn.dataset.qrSlip)];
          if (!b?.slipData) return;
          const w = document.createElement('dialog');
          w.className = 'qr30-dlg';
          w.style.width = 'min(480px,94vw)';
          w.innerHTML = `<div class="qr30-head"><h3>สลิปจาก ${esc(b.studentName)} (฿${fmtMoney(b.amount)})</h3><button type="button" class="qr30-close">×</button></div><div style="padding:16px;text-align:center"><img src="${esc(b.slipData)}" alt="สลิปโอนเงิน" style="max-width:100%;max-height:70vh;border-radius:14px">${b.payerNote ? `<p style="font-size:13px;color:#554a79;margin:10px 0 0">${esc(b.payerNote)}</p>` : ''}</div>`;
          document.body.append(w);
          w.querySelector('.qr30-close').onclick = () => { w.close(); w.remove(); };
          w.onclick = (e) => { if (e.target === w) { w.close(); w.remove(); } };
          w.showModal();
        };
      });
      listBox.querySelectorAll('[data-qr-paid]').forEach((btn) => {
        btn.onclick = async () => {
          if (!confirm('ยืนยันว่าได้รับยอดชำระเรียบร้อยแล้ว?')) return;
          await sb.rpc('bioare_parent_bills_admin30', { p: { op: 'mark_paid', id: btn.dataset.qrPaid } });
          refreshAdminPanel();
        };
      });
      listBox.querySelectorAll('[data-qr-del]').forEach((btn) => {
        btn.onclick = async () => {
          const label = btn.dataset.qrLabel || 'ใบแจ้งยอดนี้';
          if (!confirm(`ลบการ์ด QR ของ ${label} ออกจากระบบถาวร?\n(ลิงก์ QR ของใบนี้จะไม่สามารถเปิดได้อีก และคาบที่ตัดรอบไว้กับใบนี้จะถูกคืนสถานะให้อัตโนมัติ)`)) return;
          btn.disabled = true;
          const { error: delErr } = await sb.rpc('bioare_parent_bills_admin30', { p: { op: 'delete', id: btn.dataset.qrDel } });
          if (delErr) {
            btn.disabled = false;
            alert(delErr.message?.includes('ไม่มีสิทธิ์ทำรายการนี้')
              ? 'กรุณารัน PATCH-30.13-QR-BILL-DELETE.sql ใน Supabase SQL Editor ก่อนใช้ปุ่มลบถาวรครับ'
              : (delErr.message || 'ลบรายการไม่สำเร็จ'));
            return;
          }
          window.BioClassTime?.reload?.();
          refreshAdminPanel();
        };
      });
    } catch {}
  }

  function mountManagerPayments() {
    const paySec = document.getElementById('section-payments');
    if (!paySec || paySec.querySelector('#qr30AdminPanel')) return;
    adminHost = document.createElement('div');
    adminHost.id = 'qr30AdminPanel';
    adminHost.className = 'qr30-panel';
    adminHost.innerHTML = `
      <div class="qr30-panel-head">
        <div>
          <h3><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#6745cc" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM18 18h3v3h-3z"/></svg> การ์ด QR แจ้งยอดผู้ปกครอง (กรณีไม่มี LINE)</h3>
          <p>สร้างการ์ด QR PromptPay เฉพาะนักเรียน ดาวน์โหลดเป็นรูปหรือส่งลิงก์ให้ผู้ปกครองสแกนจ่าย + แนบสลิปได้ทันที</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="qr30-trigger" id="qr30NewBtn">＋ สร้าง QR แจ้งผู้ปกครอง</button>
          <button type="button" class="qr30-trigger is-icon" id="qr30ReloadBtn" title="รีเฟรช">↻</button>
        </div>
      </div>
      <div class="qr30-list" id="qr30AdminList"></div>
    `;
    const firstCard = paySec.querySelector('.card');
    if (firstCard) paySec.insertBefore(adminHost, firstCard);
    else paySec.append(adminHost);

    adminHost.querySelector('#qr30NewBtn').onclick = () => open();
    adminHost.querySelector('#qr30ReloadBtn').onclick = refreshAdminPanel;

    // Decorate unpaid rows inside #paymentRows with quick QR icon button
    const tbody = document.getElementById('paymentRows');
    if (tbody) {
      const decorate = () => {
        tbody.querySelectorAll('tr').forEach((tr) => {
          const cells = tr.querySelectorAll('td');
          if (cells.length < 7 || tr.querySelector('[data-qr30-row]')) return;
          const statusTxt = (cells[5]?.textContent || '').toLowerCase();
          if (/ชำระแล้ว|paid|อนุมัติแล้ว|ยกเลิก|rejected/.test(statusTxt)) return;
          const studentName = (cells[1]?.textContent || '').trim();
          const courseName = (cells[2]?.textContent || '').trim();
          const amtNum = Number(String(cells[3]?.textContent || '').replace(/[^0-9.]/g, '')) || 0;
          const actCell = cells[6];
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'qr30-trigger is-icon';
          btn.dataset.qr30Row = '1';
          btn.title = 'สร้าง QR แจ้งยอดผู้ปกครอง';
          btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM18 18h3v3h-3z"/></svg> QR';
          btn.onclick = () => open({ studentName, courseName, amount: amtNum, detail: 'ใบแจ้งยอดค้างชำระ (' + (cells[0]?.textContent || '').trim() + ')' });
          actCell.prepend(btn);
        });
      };
      new MutationObserver(decorate).observe(tbody, { childList: true, subtree: true });
      decorate();
    }

    document.querySelector('[data-section="payments"]')?.addEventListener('click', () => setTimeout(refreshAdminPanel, 150));
    if (paySec.classList.contains('active')) refreshAdminPanel();
  }

  window.addEventListener('DOMContentLoaded', () => setTimeout(mountManagerPayments, 300));

  window.BioParentQR = { open, drawBillCard, buildPromptPayPayload, refreshAdminPanel, fmtMoney, maskPP };
})();
