/* ==========================================================================
   BioAre Collector Edition Tutor ID Card Studio (v30.20)
   - Lanyard Punch Slot · Holographic Foil Sheen · Personal Mascot Sticker
   - Subject-Specific Motifs (DNA / Orbital Stars / Bio-Cells / Benzene Hex)
   - Official Security Seal · Micro-Barcode · Scannable ISO 18004 QR Code
   - Interactive 3D Tilt Preview + Hi-DPI PNG Export (Portrait & Landscape)
   ========================================================================== */
(() => {
  'use strict';

  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* -------- 1. Compact Pure-JS ISO 18004 QR Encoder (Byte Mode, ECC-M, V1-V7) -------- */
  const QR = (() => {
    const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
    for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
    const mul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
    const rsGen = (deg) => {
      let p = [1];
      for (let i = 0; i < deg; i++) {
        const n = new Array(p.length + 1).fill(0);
        for (let j = 0; j < p.length; j++) { n[j] ^= p[j]; n[j + 1] ^= mul(p[j], EXP[i]); }
        p = n;
      }
      return p;
    };
    const rsRem = (data, deg) => {
      const gen = rsGen(deg), res = new Uint8Array(deg);
      for (const b of data) {
        const f = b ^ res[0];
        for (let i = 0; i < deg - 1; i++) res[i] = res[i + 1] ^ mul(gen[i + 1], f);
        res[deg - 1] = mul(gen[deg], f);
      }
      return res;
    };
    const SPECS = [
      null,
      [1, 26, 10, 1, []],
      [2, 44, 16, 1, [6, 18]],
      [3, 70, 26, 1, [6, 22]],
      [4, 100, 18, 2, [6, 26]],
      [5, 134, 24, 2, [6, 30]],
      [6, 172, 16, 4, [6, 34]],
      [7, 196, 18, 4, [6, 22, 38]]
    ];
    function encode(text) {
      const bytes = Array.from(new TextEncoder().encode(String(text || 'https://bioare.online')));
      let spec = null;
      for (let v = 1; v < SPECS.length; v++) {
        const s = SPECS[v];
        if (bytes.length + 2 <= s[1] - s[2] * s[3]) { spec = s; break; }
      }
      if (!spec) spec = SPECS[SPECS.length - 1];
      const [ver, totalCw, ecPer, blocks, align] = spec;
      const dataCap = totalCw - ecPer * blocks;
      const bits = [];
      const push = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1); };
      push(0b0100, 4);
      push(Math.min(bytes.length, dataCap - 2), 8);
      for (let i = 0; i < Math.min(bytes.length, dataCap - 2); i++) push(bytes[i], 8);
      for (let i = 0; i < 4 && bits.length < dataCap * 8; i++) bits.push(0);
      while (bits.length % 8) bits.push(0);
      const cw = [];
      for (let i = 0; i < bits.length; i += 8) {
        let b = 0; for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j]; cw.push(b);
      }
      let pad = 0;
      while (cw.length < dataCap) cw.push(pad++ % 2 === 0 ? 0xec : 0x11);
      const bLen = Math.floor(dataCap / blocks), extra = dataCap % blocks;
      const dBlocks = [], eBlocks = [];
      let off = 0;
      for (let b = 0; b < blocks; b++) {
        const len = bLen + (b >= blocks - extra ? 1 : 0);
        const slice = cw.slice(off, off + len); off += len;
        dBlocks.push(slice); eBlocks.push(rsRem(slice, ecPer));
      }
      const stream = [];
      const maxD = Math.max(...dBlocks.map((b) => b.length));
      for (let i = 0; i < maxD; i++) for (const b of dBlocks) if (i < b.length) stream.push(b[i]);
      for (let i = 0; i < ecPer; i++) for (const b of eBlocks) stream.push(b[i]);

      const n = ver * 4 + 17;
      const mat = Array.from({ length: n }, () => new Int8Array(n).fill(-1));
      const func = Array.from({ length: n }, () => new Uint8Array(n));
      const setF = (r, c, v) => { if (r >= 0 && r < n && c >= 0 && c < n) { mat[r][c] = v ? 1 : 0; func[r][c] = 1; } };
      const finder = (r0, c0) => {
        for (let r = -1; r <= 7; r++) for (let c = -1; c <= 7; c++) {
          const on = r >= 0 && r <= 6 && c >= 0 && c <= 6 && (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
          setF(r0 + r, c0 + c, on);
        }
      };
      finder(0, 0); finder(0, n - 7); finder(n - 7, 0);
      for (let i = 8; i < n - 8; i++) { setF(6, i, i % 2 === 0); setF(i, 6, i % 2 === 0); }
      for (const r of align) for (const c of align) {
        if (func[r][c]) continue;
        for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) {
          setF(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
        }
      }
      for (let i = 0; i < 9; i++) { if (i !== 6) { setF(8, i, 0); setF(i, 8, 0); } }
      for (let i = 0; i < 8; i++) { setF(8, n - 1 - i, 0); setF(n - 1 - i, 8, 0); }
      setF(n - 8, 8, 1);
      if (ver >= 7) {
        let vInfo = ver << 12, rem = vInfo;
        for (let i = 17; i >= 12; i--) if ((rem >> i) & 1) rem ^= 0x1f25 << (i - 12);
        const vBits = vInfo | rem;
        for (let i = 0; i < 18; i++) {
          const bit = (vBits >> i) & 1;
          setF(Math.floor(i / 3), n - 11 + (i % 3), bit);
          setF(n - 11 + (i % 3), Math.floor(i / 3), bit);
        }
      }
      let bi = 0;
      for (let col = n - 1; col >= 1; col -= 2) {
        if (col === 6) col = 5;
        const up = (((n - 1 - col) >> 1) & 1) === 0;
        for (let k = 0; k < n; k++) {
          const r = up ? n - 1 - k : k;
          for (let dx = 0; dx < 2; dx++) {
            const c = col - dx;
            if (func[r][c]) continue;
            const byte = stream[bi >> 3] || 0;
            const bit = (byte >> (7 - (bi & 7))) & 1;
            bi++;
            mat[r][c] = ((r + c) % 2 === 0) ? bit ^ 1 : bit;
          }
        }
      }
      const fmt = 0x5412;
      const pos1 = [[8,0],[8,1],[8,2],[8,3],[8,4],[8,5],[8,7],[8,8],[7,8],[5,8],[4,8],[3,8],[2,8],[1,8],[0,8]];
      const pos2 = [[n-1,8],[n-2,8],[n-3,8],[n-4,8],[n-5,8],[n-6,8],[n-7,8],[8,n-8],[8,n-7],[8,n-6],[8,n-5],[8,n-4],[8,n-3],[8,n-2],[8,n-1]];
      for (let i = 0; i < 15; i++) {
        const b = (fmt >> (14 - i)) & 1;
        mat[pos1[i][0]][pos1[i][1]] = b;
        mat[pos2[i][0]][pos2[i][1]] = b;
      }
      return { size: n, mat };
    }
    return { encode };
  })();

  /* -------- 2. Personal Mascot Catalog & Luxury Themes -------- */
  const MASCOTS = [
    { id: 'dna', label: 'ไมโท DNA', path: 'website/assets/dna.webp' },
    { id: 'tor', label: 'ดาวเสาร์', path: 'website/subjects/tor.webp' },
    { id: 'emmy', label: 'ชีวะ-แล็บ', path: 'website/subjects/emmy.webp' },
    { id: 'tong', label: 'เคมี-แล็บ', path: 'website/subjects/tong.webp' },
    { id: 'welcome', label: 'ไมโทเรียน', path: 'website/assets/welcome.webp' },
    { id: 'exam', label: 'ไมโทบัณฑิต', path: 'website/assets/exam.webp' }
  ];

  const THEMES = {
    violet: {
      label: 'BioAre Violet',
      swatch: '#6450C8',
      motif: 'dna',
      grad: ['#341E8A', '#5F41D4', '#9478F5'],
      bg: '#FAF8FF',
      card: '#FFFFFF',
      soft: '#F1ECFF',
      soft2: '#E9FBF5',
      border: '#E3DAF8',
      ink: '#1E163B',
      ink2: '#5B527E',
      accent: '#573DC2',
      pillBg: '#EFEAFF',
      pillInk: '#4A31AF',
      foil: ['#FFD6F6', '#B8E8FF', '#FFF3B0', '#C3F7DF'],
      qrFg: '#281B5E',
      seal: '#6C4CE0'
    },
    cosmic: {
      label: 'Cosmic Astro',
      swatch: '#2A3990',
      motif: 'orbit',
      grad: ['#0F173A', '#26388C', '#4E67DA'],
      bg: '#F4F7FF',
      card: '#FFFFFF',
      soft: '#E6EEFF',
      soft2: '#EEF2FF',
      border: '#D5E0F8',
      ink: '#141B3E',
      ink2: '#4B5780',
      accent: '#2F46B0',
      pillBg: '#E4ECFF',
      pillInk: '#253999',
      foil: ['#A5F3FC', '#C7D2FE', '#FDE68A', '#DDD6FE'],
      qrFg: '#19245E',
      seal: '#3B56CC'
    },
    emerald: {
      label: 'Calm Emerald',
      swatch: '#15806C',
      motif: 'cells',
      grad: ['#0A483D', '#137A67', '#35B59C'],
      bg: '#F3FCF8',
      card: '#FFFFFF',
      soft: '#E0F7EE',
      soft2: '#EEF2FF',
      border: '#CBECE0',
      ink: '#103730',
      ink2: '#466D65',
      accent: '#0F6F5E',
      pillBg: '#DCF5EC',
      pillInk: '#0D5E4F',
      foil: ['#A7F3D0', '#BAE6FD', '#FEF08A', '#E9D5FF'],
      qrFg: '#0E463B',
      seal: '#14826D'
    },
    rose: {
      label: 'Alchemist Rose',
      swatch: '#9B3E78',
      motif: 'benzene',
      grad: ['#4D1B4D', '#8C3578', '#CC689E'],
      bg: '#FFF8FB',
      card: '#FFFFFF',
      soft: '#FCEAF4',
      soft2: '#F2ECFF',
      border: '#F2D6E6',
      ink: '#311430',
      ink2: '#6F496B',
      accent: '#913471',
      pillBg: '#FAE6F1',
      pillInk: '#7E2861',
      foil: ['#FBCFE8', '#DDD6FE', '#FDE68A', '#BAE6FD'],
      qrFg: '#4B1948',
      seal: '#A03B7B'
    }
  };

  /* -------- 3. Tutor Presets & Helpers -------- */
  const slugFor = (name = '') => {
    const s = String(name || '');
    if (/พี่อาร์|อาวริน|สุธาวริน/.test(s)) return 'ar';
    if (/พี่เอมมี่|พี่เอ็มมี่|กีรติยาพร/.test(s)) return 'emmy';
    if (/พี่ต่อ|กิตติศักดิ์/.test(s)) return 'tor';
    if (/พี่ต้อง|ปราการ/.test(s)) return 'tong';
    return '';
  };

  const PRESET_PROFILES = {
    ar: {
      full: 'สุธาวริน ศิริภัทราณิชา',
      role: 'ผู้ก่อตั้งและเจ้าของสถาบัน BioAre',
      subjects: ['ชีววิทยา', 'ชีวเคมี', 'สอวน. ชีวะ'],
      highlights: [
        'วท.บ. ชีววิทยา เกียรตินิยมอันดับ 1 ม.อุบลราชธานี',
        'วิทยากรและพี่เลี้ยงค่าย สอวน. · เหรียญทองระดับประเทศ',
        'นักเรียนสะสมกวดวิชาและวิทยากรมากกว่า 2,000++ คน'
      ],
      theme: 'violet',
      mascot: 'dna',
      badgeTag: 'FOUNDER · BIOARE',
      code: 'BA-FAC-001'
    },
    tor: {
      full: 'กิตติศักดิ์ จันทะวัตร์',
      role: 'ติวเตอร์ฟิสิกส์ · คณิต · ดาราศาสตร์',
      subjects: ['ฟิสิกส์', 'คณิตศาสตร์', 'ดาราศาสตร์'],
      highlights: [
        'วิศวกรรมเคมี มหาวิทยาลัยขอนแก่น (ภาคปกติ)',
        'เหรียญทองระดับชาติ ฟิสิกส์สัประยุทธ์ TYPT / IYPT',
        'เชี่ยวชาญเชื่อมโยงสูตรฟิสิกส์–คณิต และดาราศาสตร์โอลิมปิก'
      ],
      theme: 'cosmic',
      mascot: 'tor',
      badgeTag: 'ASTRO · PHYSICS',
      code: 'BA-FAC-002'
    },
    emmy: {
      full: 'กีรติยาพร ศิริภัทราณิชา',
      role: 'ติวเตอร์วิทยาศาสตร์ & ชีววิทยา',
      subjects: ['วิทยาศาสตร์', 'ชีววิทยา', 'สอวน. ชีวะ'],
      highlights: [
        'วท.บ. ชีววิทยา เกียรตินิยมอันดับ 2',
        'อดีต นศ. ป.โท สาขาพยาธิวิทยา คณะแพทยศาสตร์ มข.',
        'อดีต นศ. ชีววิทยาทางทะเล #30 · พี่เลี้ยง สอวน. ม.อุบลฯ'
      ],
      theme: 'emerald',
      mascot: 'emmy',
      badgeTag: 'BIO LAB · PATHOLOGY',
      code: 'BA-FAC-003'
    },
    tong: {
      full: 'ปราการ บุญใส',
      role: 'ติวเตอร์เคมี & สอวน. เคมี',
      subjects: ['เคมี ม.ต้น–ปลาย', 'สอวน. เคมี', 'A-Level'],
      highlights: [
        'คณะเภสัชศาสตร์ ม.อุบลราชธานี · ทุนเรียนดีตลอดหลักสูตร',
        'โอลิมปิกวิชาการ สอวน. เคมี ค่าย 2',
        'ประสบการณ์สอนเคมีเชิงลึกและตะลุยโจทย์ตั้งแต่ปี 2564'
      ],
      theme: 'rose',
      mascot: 'tong',
      badgeTag: 'CHEMISTRY · OLYMPIAD',
      code: 'BA-FAC-004'
    }
  };

  function resolveRootPrefix() {
    const p = location.pathname.replace(/\\/g, '/');
    if (/\/team\/[^/]+\//.test(p)) return '../../';
    if (/\/(tutor-studio|manager|team|about|register)\//.test(p)) return '../';
    return './';
  }

  function resolveTutorPhotoUrl(raw, slug, root) {
    const s = String(raw || '').trim();
    if (/^data:image\//i.test(s) || /^blob:/i.test(s)) return { src: s, fallback: '' };
    const localFb = slug === 'ar'
      ? root + 'website/assets/ar-profile.webp'
      : ['tor', 'emmy', 'tong'].includes(slug)
        ? root + 'website/portraits/' + slug + '.webp'
        : '';
    if (s) {
      if (s.startsWith('/website/')) return { src: root + s.slice(1), fallback: localFb };
      if (s.startsWith('website/')) return { src: root + s, fallback: localFb };
      const m = s.match(/\/file\/d\/([a-zA-Z0-9_-]{10,})/) || s.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
      if (m && /drive\.google/i.test(s)) return { src: 'https://lh3.googleusercontent.com/d/' + m[1], fallback: localFb };
      if (/^https?:\/\//i.test(s)) return { src: s, fallback: localFb };
    }
    return { src: localFb, fallback: '' };
  }

  function profileUrlFor(t, slug) {
    const origin = /^https?:/i.test(location.origin) ? location.origin : 'https://bioare.online';
    if (slug === 'ar') return origin + '/AreWarin/index.html';
    if (['tor', 'emmy', 'tong'].includes(slug)) return origin + '/team/' + slug + '/index.html';
    if (t.slug) return origin + '/team/profile.html?slug=' + encodeURIComponent(t.slug);
    if (t.id) return origin + '/team/profile.html?id=' + encodeURIComponent(t.id);
    return origin + '/index.html#team';
  }

  function loadImg(src, useCors = true) {
    return new Promise((resolve) => {
      if (!src) return resolve(null);
      const im = new Image();
      if (useCors && !src.startsWith('data:') && !src.startsWith('blob:')) im.crossOrigin = 'anonymous';
      im.referrerPolicy = 'no-referrer';
      im.onload = () => resolve(im.naturalWidth > 0 ? im : null);
      im.onerror = () => resolve(null);
      im.src = src;
    });
  }

  function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function drawCoverCircle(ctx, img, cx, cy, r, zoom = 1, offsetY = 0) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    const z = Math.max(1, Math.min(2, Number(zoom || 1)));
    const scale = Math.max((r * 2) / iw, (r * 2) / ih) * z;
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = cx - dw / 2;
    const shift = (Number(offsetY || 0) / 100) * r * 1.4;
    const dy = cy - dh * 0.34 + shift;
    ctx.drawImage(img, dx, Math.min(cy - r, Math.max(cy + r - dh, dy)), dw, dh);
    ctx.restore();
  }

  function drawSparkle(ctx, x, y, size, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    ctx.quadraticCurveTo(x, y, x + size, y);
    ctx.quadraticCurveTo(x, y, x, y + size);
    ctx.quadraticCurveTo(x, y, x - size, y);
    ctx.quadraticCurveTo(x, y, x, y - size);
    ctx.fill();
    ctx.restore();
  }

  /* Subject-specific decorative geometric motif on header */
  function drawSubjectMotif(ctx, motif, x, y, w, h) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    if (motif === 'orbit') {
      // Saturn rings & starfield constellations
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(x + w * 0.84, y + h * 0.3, 190, 56, -0.32, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(x + w * 0.84, y + h * 0.3, 250, 78, -0.32, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.beginPath();
      ctx.moveTo(x + 90, y + h * 0.68); ctx.lineTo(x + 170, y + h * 0.52); ctx.lineTo(x + 250, y + h * 0.62); ctx.lineTo(x + 310, y + h * 0.42);
      ctx.stroke();
      [[90, 0.68], [170, 0.52], [250, 0.62], [310, 0.42]].forEach(([px, py]) => {
        ctx.fillStyle = 'rgba(253,230,138,0.75)';
        ctx.beginPath(); ctx.arc(x + px, y + h * py, 4.5, 0, Math.PI * 2); ctx.fill();
      });
    } else if (motif === 'benzene') {
      // Molecular hexagonal grid
      ctx.strokeStyle = 'rgba(255,255,255,0.13)';
      ctx.lineWidth = 2.2;
      const hex = (hx, hy, hr) => {
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI / 3) * i - Math.PI / 6;
          const px = hx + hr * Math.cos(a), py = hy + hr * Math.sin(a);
          i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
        }
        ctx.closePath(); ctx.stroke();
        ctx.beginPath(); ctx.arc(hx, hy, hr * 0.52, 0, Math.PI * 2); ctx.stroke();
      };
      hex(x + w - 120, y + 120, 62);
      hex(x + w - 228, y + 182, 62);
      hex(x + 110, y + h - 90, 52);
    } else if (motif === 'cells') {
      // Organic botanical cellular membranes
      ctx.strokeStyle = 'rgba(255,255,255,0.15)';
      ctx.lineWidth = 2;
      [[w * 0.85, h * 0.25, 130], [w * 0.85, h * 0.25, 86], [w * 0.14, h * 0.78, 110], [w * 0.14, h * 0.78, 62]].forEach(([px, py, pr]) => {
        ctx.beginPath(); ctx.arc(x + px, y + py, pr, 0, Math.PI * 2); ctx.stroke();
      });
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.beginPath(); ctx.arc(x + w * 0.85, y + h * 0.25, 42, 0, Math.PI * 2); ctx.fill();
    } else {
      // DNA double helix wave
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 2.6;
      for (let strand = 0; strand < 2; strand++) {
        ctx.beginPath();
        for (let t = 0; t <= w; t += 12) {
          const sy = y + h * 0.56 + Math.sin(t * 0.015 + strand * Math.PI) * 44;
          t === 0 ? ctx.moveTo(x + t, sy) : ctx.lineTo(x + t, sy);
        }
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.11)';
      ctx.lineWidth = 2;
      for (let t = 30; t < w; t += 44) {
        const y1 = y + h * 0.56 + Math.sin(t * 0.015) * 44;
        const y2 = y + h * 0.56 + Math.sin(t * 0.015 + Math.PI) * 44;
        ctx.beginPath(); ctx.moveTo(x + t, y1); ctx.lineTo(x + t, y2); ctx.stroke();
      }
    }
    // Twinkling stars
    drawSparkle(ctx, x + w * 0.18, y + h * 0.28, 12, 'rgba(255,255,255,0.55)');
    drawSparkle(ctx, x + w * 0.78, y + h * 0.68, 10, 'rgba(255,244,196,0.72)');
    drawSparkle(ctx, x + w * 0.66, y + h * 0.22, 7, 'rgba(255,255,255,0.45)');
    ctx.restore();
  }

  /* Holographic foil diagonal shimmer band */
  function drawHoloRibbon(ctx, x, y, w, h, foil) {
    ctx.save();
    const hg = ctx.createLinearGradient(x, y, x + w, y + h);
    hg.addColorStop(0, foil[0]);
    hg.addColorStop(0.35, foil[1]);
    hg.addColorStop(0.7, foil[2]);
    hg.addColorStop(1, foil[3]);
    ctx.fillStyle = hg;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
  }

  /* Crisp decorative security micro-barcode */
  function drawBarcode(ctx, seedStr, x, y, w, h, color) {
    ctx.save();
    ctx.fillStyle = color;
    let hash = 2166136261;
    for (let i = 0; i < seedStr.length; i++) hash = Math.imul(hash ^ seedStr.charCodeAt(i), 16777619);
    let cx = x;
    while (cx < x + w - 4) {
      hash = Math.imul(hash ^ (hash >>> 13), 1597334677);
      const bw = (Math.abs(hash) % 3) === 0 ? 5 : (Math.abs(hash) % 2) === 0 ? 3 : 2;
      const gap = (Math.abs(hash >>> 4) % 3) + 2;
      ctx.fillRect(cx, y, Math.min(bw, x + w - cx), h);
      cx += bw + gap;
    }
    ctx.restore();
  }

  /* Official circular hologram seal */
  function drawOfficialSeal(ctx, cx, cy, r, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.arc(cx, cy, r - 8, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = color;
    ctx.font = '800 13px "Anuphan", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BIOARE', cx, cy - 8);
    ctx.font = '700 10px "Anuphan", sans-serif';
    ctx.fillText('VERIFIED', cx, cy + 8);
    ctx.restore();
  }

  /* Personal Mascot Sticker Companion (white die-cut sticker feel + soft floating shadow) */
  function drawMascotSticker(ctx, img, cx, cy, size, badgeColor, label) {
    if (!img) return;
    ctx.save();
    // Soft glowing sticker backing disc
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.52, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.shadowColor = 'rgba(30, 18, 82, 0.22)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 10;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = badgeColor;
    ctx.lineWidth = 4;
    ctx.stroke();

    // Inner pastel cushion
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.46, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(243, 239, 255, 0.72)';
    ctx.fill();

    // Draw mascot proportionally inside circle
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    const fit = Math.min((size * 0.88) / iw, (size * 0.88) / ih);
    const dw = iw * fit, dh = ih * fit;
    ctx.drawImage(img, cx - dw / 2, cy - dh / 2, dw, dh);

    // Cute floating mini label pill under mascot
    if (label) {
      ctx.font = '800 16px "Anuphan", "IBM Plex Sans Thai", sans-serif';
      const lw = ctx.measureText(label).width + 24;
      roundRect(ctx, cx - lw / 2, cy + size * 0.42, lw, 30, 15);
      ctx.fillStyle = badgeColor;
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, cx, cy + size * 0.42 + 15);
    }
    ctx.restore();
  }

  function wrapLines(ctx, text, maxW, maxLines = 2) {
    const clean = String(text || '').replace(/\s+/g, ' ').trim();
    if (!clean) return [];
    const lines = [];
    let cur = '';
    const tokens = clean.split(/(\s+)/);
    for (const tok of tokens) {
      if (ctx.measureText(cur + tok).width <= maxW) cur += tok;
      else if (!cur && ctx.measureText(tok).width > maxW) {
        for (const ch of tok) {
          if (ctx.measureText(cur + ch).width <= maxW) cur += ch;
          else { lines.push(cur.trim()); cur = ch; if (lines.length >= maxLines) break; }
        }
      } else {
        if (cur.trim()) lines.push(cur.trim());
        cur = tok.trimStart();
      }
      if (lines.length >= maxLines) break;
    }
    if (cur.trim() && lines.length < maxLines) lines.push(cur.trim());
    if (lines.length === maxLines) {
      let last = lines[maxLines - 1];
      while (last.length > 4 && ctx.measureText(last + '…').width > maxW && clean.length > lines.join('').length + 2) last = last.slice(0, -1);
      if (clean.length > lines.join(' ').length + 3) lines[maxLines - 1] = last.replace(/\s+$/, '') + '…';
    }
    return lines;
  }

  function drawQr(ctx, qrData, x, y, boxSize, fg) {
    const { size, mat } = qrData;
    const pad = Math.round(boxSize * 0.085);
    const inner = boxSize - pad * 2;
    const cell = inner / size;
    ctx.save();
    roundRect(ctx, x, y, boxSize, boxSize, 20);
    ctx.fillStyle = '#FFFFFF';
    ctx.shadowColor = 'rgba(30, 18, 82, 0.12)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 6;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(100,80,200,0.2)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = fg || '#211A3D';
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (mat[r][c] === 1) ctx.fillRect(x + pad + c * cell, y + pad + r * cell, Math.ceil(cell), Math.ceil(cell));
      }
    }
    ctx.restore();
  }

  /* -------- 4. Collector Edition Hi-DPI Card Renderer -------- */
  async function renderCard(canvas, cfg) {
    const T = THEMES[cfg.theme] || THEMES.violet;
    const isLand = cfg.layout === 'landscape';
    const W = isLand ? 1500 : 1080;
    const H = isLand ? 920 : 1540;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    const F_DISP = '"Anuphan", "IBM Plex Sans Thai", sans-serif';
    const F_BODY = '"IBM Plex Sans Thai", "Anuphan", sans-serif';

    const root = resolveRootPrefix();
    const mascotObj = MASCOTS.find((m) => m.id === cfg.mascot) || MASCOTS[0];
    const mascotSrc = cfg.customMascotSrc || (root + mascotObj.path);
    const [logoImg, mascotImg, av1] = await Promise.all([
      loadImg(root + 'website/assets/mito.svg', true),
      loadImg(mascotSrc, true),
      loadImg(cfg.photoSrc, true)
    ]);
    let avatarImg = av1;
    let corsFallback = false;
    if (!avatarImg && cfg.photoFallback) avatarImg = await loadImg(cfg.photoFallback, true);
    if (!avatarImg && cfg.photoSrc && /^https?:\/\//i.test(cfg.photoSrc)) corsFallback = true;

    const qrData = QR.encode(cfg.profileUrl);

    // Base background
    ctx.fillStyle = T.bg;
    ctx.fillRect(0, 0, W, H);

    // Soft pastel corner glows
    const g1 = ctx.createRadialGradient(W * 0.08, H * 0.92, 10, W * 0.08, H * 0.92, W * 0.55);
    g1.addColorStop(0, T.soft); g1.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g1; ctx.fillRect(0, 0, W, H);
    const g2 = ctx.createRadialGradient(W * 0.92, H * 0.72, 10, W * 0.92, H * 0.72, W * 0.45);
    g2.addColorStop(0, T.soft2); g2.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H);

    if (!isLand) {
      /* ==================== COLLECTOR PORTRAIT PASS (1080 × 1540) ==================== */
      // Header Gradient Banner
      const headerH = 470;
      const g = ctx.createLinearGradient(0, 0, W, headerH);
      g.addColorStop(0, T.grad[0]); g.addColorStop(0.52, T.grad[1]); g.addColorStop(1, T.grad[2]);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, headerH);

      // Subject-Specific Geometric Motif on header
      drawSubjectMotif(ctx, T.motif, 0, 0, W, headerH);

      // Holographic Top Accent Bar
      drawHoloRibbon(ctx, 0, 0, W, 14, T.foil);

      // Physical Lanyard Punch Slot (Centered Top)
      ctx.save();
      roundRect(ctx, W / 2 - 74, 34, 148, 28, 14);
      ctx.fillStyle = 'rgba(15, 10, 40, 0.34)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      // Brand Header Row (below lanyard slot)
      if (logoImg) ctx.drawImage(logoImg, 62, 84, 56, 56);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 30px ' + F_DISP;
      ctx.fillText('BIOARE ACADEMY', 132, 112);
      ctx.fillStyle = 'rgba(255,255,255,0.82)';
      ctx.font = '600 18px ' + F_DISP;
      ctx.fillText('OFFICIAL FACULTY PASS · EST. 2562', 132, 137);

      // Verified Foil Pill (Top Right)
      const vTxt = '✦ ' + (cfg.badgeTag || 'CERTIFIED TUTOR');
      ctx.font = '800 18px ' + F_DISP;
      const vW = ctx.measureText(vTxt).width + 34;
      roundRect(ctx, W - 62 - vW, 88, vW, 44, 22);
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.42)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.fillText(vTxt, W - 62 - vW / 2, 116);
      ctx.textAlign = 'left';

      // Main Floating Glass-White Body Card
      roundRect(ctx, 50, 290, W - 100, H - 344, 46);
      ctx.fillStyle = T.card;
      ctx.shadowColor = 'rgba(28, 16, 76, 0.16)';
      ctx.shadowBlur = 44;
      ctx.shadowOffsetY = 18;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = T.border;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Subtle holographic inner accent stripe along left edge of card
      ctx.save();
      roundRect(ctx, 50, 290, W - 100, H - 344, 46);
      ctx.clip();
      drawHoloRibbon(ctx, 50, 290, 12, H - 344, T.foil);
      ctx.restore();

      // Circular Tutor Portrait + Foil Halo Ring (shifted slightly left so Mascot Companion pairs alongside!)
      const cx = 420, cy = 312, r = 152;
      ctx.save();
      // Holographic outer ring
      const ringG = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
      ringG.addColorStop(0, T.foil[0]); ringG.addColorStop(0.5, T.foil[1]); ringG.addColorStop(1, T.foil[2]);
      ctx.beginPath(); ctx.arc(cx, cy, r + 18, 0, Math.PI * 2);
      ctx.fillStyle = ringG; ctx.globalAlpha = 0.72; ctx.fill();
      ctx.globalAlpha = 1;
      ctx.beginPath(); ctx.arc(cx, cy, r + 9, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.shadowColor = 'rgba(26, 14, 72, 0.28)'; ctx.shadowBlur = 32; ctx.shadowOffsetY = 12;
      ctx.fill();
      ctx.restore();

      if (avatarImg) {
        drawCoverCircle(ctx, avatarImg, cx, cy, r, cfg.photoZoom, cfg.photoOffsetY);
      } else {
        ctx.save();
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
        const ag = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
        ag.addColorStop(0, T.grad[1]); ag.addColorStop(1, T.grad[2]);
        ctx.fillStyle = ag; ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 94px ' + F_DISP;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText((cfg.name || 'BA').replace(/^พี่|^ครู|^Dr\.\s*/i, '').slice(0, 2) || 'BA', cx, cy + 4);
        ctx.restore();
      }

      // Personal Mascot Companion Sticker right next to Portrait!
      drawMascotSticker(ctx, mascotImg, 714, 344, 210, T.accent, mascotObj.label);
      drawSparkle(ctx, 594, 214, 15, '#FDE68A');
      drawSparkle(ctx, 840, 250, 11, '#FFFFFF');

      // Role Pill centered
      ctx.textAlign = 'center';
      ctx.font = '700 22px ' + F_DISP;
      const roleTxt = '✦  ' + (cfg.role || 'ติวเตอร์ประจำสถาบัน BioAre');
      const roleW = Math.min(W - 180, ctx.measureText(roleTxt).width + 46);
      roundRect(ctx, W / 2 - roleW / 2, 502, roleW, 46, 23);
      ctx.fillStyle = T.pillBg; ctx.fill();
      ctx.fillStyle = T.pillInk;
      ctx.fillText(roleTxt, W / 2, 533);

      // Name & Full Name
      ctx.fillStyle = T.ink;
      ctx.font = '800 58px ' + F_DISP;
      ctx.fillText(cfg.name || 'ติวเตอร์ BioAre', W / 2, 612);

      if (cfg.full && cfg.full !== cfg.name) {
        ctx.fillStyle = T.ink2;
        ctx.font = '600 29px ' + F_BODY;
        ctx.fillText(cfg.full, W / 2, 658);
      }

      // Subject Pills
      const subs = (cfg.subjects || []).slice(0, 4);
      let sy = cfg.full && cfg.full !== cfg.name ? 694 : 662;
      if (subs.length) {
        ctx.font = '700 23px ' + F_DISP;
        const padX = 24, gap = 12, pillH = 46;
        const widths = subs.map((s) => ctx.measureText(s).width + padX * 2);
        const totalW = widths.reduce((a, b) => a + b, 0) + gap * (subs.length - 1);
        let sx = totalW <= W - 180 ? W / 2 - totalW / 2 : 104;
        let rowY = sy;
        subs.forEach((s, i) => {
          const pw = widths[i];
          if (sx + pw > W - 104) { sx = 104; rowY += pillH + 10; }
          roundRect(ctx, sx, rowY, pw, pillH, 23);
          ctx.fillStyle = T.soft; ctx.fill();
          ctx.strokeStyle = T.border; ctx.lineWidth = 1.5; ctx.stroke();
          ctx.fillStyle = T.accent;
          ctx.textAlign = 'center';
          ctx.fillText(s, sx + pw / 2, rowY + 31);
          sx += pw + gap;
        });
        sy = rowY + pillH + 26;
      }

      // Profile & Highlights Box (Optional — hidden cleanly if unchecked or empty)
      ctx.textAlign = 'left';
      const bullets = cfg.showHighlights !== false ? (cfg.highlights || []).map((s) => String(s || '').trim()).filter(Boolean).slice(0, 6) : [];
      if (bullets.length) {
        const boxX = 100, boxW = W - 200;
        const boxY = sy;
        const boxH = Math.min(350, Math.max(250, (H - 332) - boxY));
        roundRect(ctx, boxX, boxY, boxW, boxH, 28);
        ctx.fillStyle = T.bg; ctx.fill();
        ctx.strokeStyle = T.border; ctx.lineWidth = 2; ctx.stroke();

        drawOfficialSeal(ctx, boxX + boxW - 72, boxY + boxH - 64, 48, T.seal);

        ctx.fillStyle = T.accent;
        ctx.font = '800 19px ' + F_DISP;
        ctx.fillText('PROFILE & HIGHLIGHTS', boxX + 32, boxY + 42);

        const n = bullets.length;
        const fSize = n <= 3 ? 24 : n === 4 ? 21 : 19;
        const lineStep = n <= 3 ? 33 : n === 4 ? 28 : 25;
        const itemGap = n <= 3 ? 10 : n === 4 ? 7 : 5;
        const maxLinesPerItem = n <= 3 ? 2 : 1;
        let by = boxY + 84;
        ctx.font = '500 ' + fSize + 'px ' + F_BODY;
        bullets.forEach((line) => {
          if (by > boxY + boxH - 18) return;
          drawSparkle(ctx, boxX + 42, by - Math.round(fSize * 0.34), n <= 3 ? 8 : 6.5, T.accent);
          ctx.fillStyle = T.ink;
          const wrapped = wrapLines(ctx, line, boxW - 116, maxLinesPerItem);
          wrapped.forEach((wl) => {
            if (by <= boxY + boxH - 14) { ctx.fillText(wl, boxX + 64, by); by += lineStep; }
          });
          by += itemGap;
        });
      } else {
        // Minimalist layout when Profile & Highlights is turned off: balanced official seal medallion
        drawOfficialSeal(ctx, W / 2, sy + 120, 74, T.seal);
      }

      // Bottom Pass Dock: Barcode + ID + QR Code + Powered by Corin Biosphere
      const footY = H - 304;
      ctx.strokeStyle = T.border;
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 7]);
      ctx.beginPath(); ctx.moveTo(100, footY - 22); ctx.lineTo(W - 100, footY - 22); ctx.stroke();
      ctx.setLineDash([]);

      const qrSize = 186;
      drawQr(ctx, qrData, W - 100 - qrSize, footY + 4, qrSize, T.qrFg);

      ctx.fillStyle = T.ink;
      ctx.font = '800 25px ' + F_DISP;
      ctx.fillText('กวดวิชาชีววิทยา อาวริน (BioAre)', 100, footY + 34);
      ctx.fillStyle = T.ink2;
      ctx.font = '500 21px ' + F_BODY;
      ctx.fillText('สแกน QR ดูโปรไฟล์ คอร์ส และตารางว่าง', 100, footY + 68);

      // ID Pill + Micro-Barcode
      const idLabel = cfg.code || 'BA-FAC-001';
      ctx.font = '800 19px ' + F_DISP;
      const idW = ctx.measureText(idLabel).width + 28;
      roundRect(ctx, 100, footY + 88, idW, 38, 11);
      ctx.fillStyle = T.pillBg; ctx.fill();
      ctx.fillStyle = T.pillInk;
      ctx.fillText(idLabel, 114, footY + 114);

      drawBarcode(ctx, idLabel + cfg.name, 100 + idW + 16, footY + 91, 220, 32, T.ink);

      ctx.fillStyle = T.ink2;
      ctx.font = '600 18px ' + F_DISP;
      ctx.fillText('Powered by Corin Biosphere', 100, footY + 174);
    } else {
      /* ==================== COLLECTOR LANDSCAPE ID BADGE (1500 × 920) ==================== */
      roundRect(ctx, 32, 32, W - 64, H - 64, 42);
      ctx.fillStyle = T.card;
      ctx.shadowColor = 'rgba(26, 16, 76, 0.16)';
      ctx.shadowBlur = 38;
      ctx.shadowOffsetY = 14;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = T.border;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Left Gradient Hero Column (540px wide)
      ctx.save();
      roundRect(ctx, 32, 32, 536, H - 64, 42);
      ctx.clip();
      const lg = ctx.createLinearGradient(32, 32, 568, H - 32);
      lg.addColorStop(0, T.grad[0]); lg.addColorStop(0.55, T.grad[1]); lg.addColorStop(1, T.grad[2]);
      ctx.fillStyle = lg;
      ctx.fillRect(32, 32, 536, H - 64);
      drawSubjectMotif(ctx, T.motif, 32, 32, 536, H - 64);
      drawHoloRibbon(ctx, 32, 32, 536, 12, T.foil);
      ctx.restore();

      // Lanyard Slot on top center of landscape badge
      ctx.save();
      roundRect(ctx, W / 2 - 58, 48, 116, 20, 10);
      ctx.fillStyle = 'rgba(34, 24, 78, 0.12)';
      ctx.fill();
      ctx.restore();

      // Left Column Brand
      if (logoImg) ctx.drawImage(logoImg, 72, 74, 52, 52);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 28px ' + F_DISP;
      ctx.fillText('BIOARE', 136, 100);
      ctx.fillStyle = 'rgba(255,255,255,0.82)';
      ctx.font = '600 16px ' + F_DISP;
      ctx.fillText('OFFICIAL FACULTY PASS', 136, 123);

      // Circular Portrait + Holographic Ring
      const cx = 278, cy = 398, r = 148;
      ctx.save();
      const ringG = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
      ringG.addColorStop(0, T.foil[0]); ringG.addColorStop(0.5, T.foil[1]); ringG.addColorStop(1, T.foil[2]);
      ctx.beginPath(); ctx.arc(cx, cy, r + 16, 0, Math.PI * 2);
      ctx.fillStyle = ringG; ctx.globalAlpha = 0.72; ctx.fill();
      ctx.globalAlpha = 1;
      ctx.beginPath(); ctx.arc(cx, cy, r + 7, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF'; ctx.fill();
      ctx.restore();

      if (avatarImg) {
        drawCoverCircle(ctx, avatarImg, cx, cy, r, cfg.photoZoom, cfg.photoOffsetY);
      } else {
        ctx.save();
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 92px ' + F_DISP;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText((cfg.name || 'BA').replace(/^พี่|^ครู|^Dr\.\s*/i, '').slice(0, 2) || 'BA', cx, cy + 4);
        ctx.restore();
      }

      // Personal Mascot Sticker tucked playfully on bottom-right of avatar
      drawMascotSticker(ctx, mascotImg, 442, 502, 162, T.accent, mascotObj.label);

      // Left Footer Verified Pill + Barcode
      ctx.textAlign = 'center';
      const vTxt = '✦ ' + (cfg.badgeTag || 'CERTIFIED TUTOR');
      ctx.font = '800 18px ' + F_DISP;
      const vW = ctx.measureText(vTxt).width + 34;
      roundRect(ctx, 296 - vW / 2, 622, vW, 42, 21);
      ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(vTxt, 296, 649);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 21px ' + F_DISP;
      ctx.fillText(cfg.code || 'BA-FAC-001', 296, 704);
      drawBarcode(ctx, (cfg.code || 'BA') + cfg.name, 166, 722, 260, 28, 'rgba(255,255,255,0.82)');

      ctx.fillStyle = 'rgba(255,255,255,0.78)';
      ctx.font = '500 17px ' + F_DISP;
      ctx.fillText('Powered by Corin Biosphere', 296, H - 72);

      // Right Column
      ctx.textAlign = 'left';
      const rx = 616, rw = W - rx - 78;
      ctx.font = '700 20px ' + F_DISP;
      const roleTxt = '✦  ' + (cfg.role || 'ติวเตอร์ประจำสถาบัน BioAre');
      const roleW = Math.min(rw, ctx.measureText(roleTxt).width + 38);
      roundRect(ctx, rx, 94, roleW, 42, 21);
      ctx.fillStyle = T.pillBg; ctx.fill();
      ctx.fillStyle = T.pillInk;
      ctx.fillText(roleTxt, rx + 19, 121);

      ctx.fillStyle = T.ink;
      ctx.font = '800 58px ' + F_DISP;
      ctx.fillText(cfg.name || 'ติวเตอร์ BioAre', rx, 204);

      if (cfg.full && cfg.full !== cfg.name) {
        ctx.fillStyle = T.ink2;
        ctx.font = '600 27px ' + F_BODY;
        ctx.fillText(cfg.full, rx, 248);
      }

      const subs = (cfg.subjects || []).slice(0, 4);
      let sx = rx, sy = cfg.full && cfg.full !== cfg.name ? 276 : 246;
      ctx.font = '700 21px ' + F_DISP;
      subs.forEach((s) => {
        const pw = ctx.measureText(s).width + 38;
        if (sx + pw > rx + rw) { sx = rx; sy += 50; }
        roundRect(ctx, sx, sy, pw, 42, 21);
        ctx.fillStyle = T.soft; ctx.fill();
        ctx.strokeStyle = T.border; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = T.accent;
        ctx.fillText(s, sx + 19, sy + 28);
        sx += pw + 10;
      });

      // Highlights Box + Official Seal (Optional — hidden cleanly if unchecked or empty)
      const bullets = cfg.showHighlights !== false ? (cfg.highlights || []).map((s) => String(s || '').trim()).filter(Boolean).slice(0, 6) : [];
      if (bullets.length) {
        const hBoxY = sy + 60;
        const hBoxH = Math.min(290, Math.max(220, (H - 246) - hBoxY));
        roundRect(ctx, rx, hBoxY, rw, hBoxH, 24);
        ctx.fillStyle = T.bg; ctx.fill();
        ctx.strokeStyle = T.border; ctx.lineWidth = 1.5; ctx.stroke();
        drawOfficialSeal(ctx, rx + rw - 64, hBoxY + hBoxH - 56, 44, T.seal);

        ctx.fillStyle = T.accent;
        ctx.font = '800 18px ' + F_DISP;
        ctx.fillText('PROFILE & HIGHLIGHTS', rx + 26, hBoxY + 36);

        const n = bullets.length;
        const fSize = n <= 3 ? 22 : n === 4 ? 19.5 : 17.5;
        const lineStep = n <= 3 ? 31 : n === 4 ? 26 : 23;
        const itemGap = n <= 3 ? 8 : n === 4 ? 6 : 4;
        const maxLinesPerItem = n <= 3 ? 2 : 1;
        let by = hBoxY + 74;
        ctx.font = '500 ' + fSize + 'px ' + F_BODY;
        bullets.forEach((line) => {
          if (by > hBoxY + hBoxH - 16) return;
          drawSparkle(ctx, rx + 36, by - Math.round(fSize * 0.34), n <= 3 ? 7 : 5.5, T.accent);
          ctx.fillStyle = T.ink;
          const wrapped = wrapLines(ctx, line, rw - 110, maxLinesPerItem);
          wrapped.forEach((wl) => {
            if (by <= hBoxY + hBoxH - 12) { ctx.fillText(wl, rx + 56, by); by += lineStep; }
          });
          by += itemGap;
        });
      } else {
        drawOfficialSeal(ctx, rx + rw - 90, sy + 140, 62, T.seal);
      }

      // Bottom QR Dock
      const qrSize = 152, qY = H - 64 - qrSize - 18;
      drawQr(ctx, qrData, W - 78 - qrSize, qY, qrSize, T.qrFg);
      ctx.fillStyle = T.ink;
      ctx.font = '800 24px ' + F_DISP;
      ctx.fillText('กวดวิชาชีววิทยา อาวริน · BioAre Academy', rx, qY + 52);
      ctx.fillStyle = T.ink2;
      ctx.font = '500 20px ' + F_BODY;
      ctx.fillText('สแกน QR ดูโปรไฟล์ คอร์ส และตารางเวลาว่าง', rx, qY + 88);
      ctx.fillStyle = T.accent;
      ctx.font = '600 18px ' + F_DISP;
      ctx.fillText(cfg.profileUrl.replace(/^https?:\/\//i, ''), rx, qY + 124);
    }

    return { corsFallback };
  }

  /* -------- 5. Interactive Modal with 3D Holo Tilt & Mascot Selector -------- */
  function openTutorCardModal(rawTutor = {}) {
    const slug = rawTutor.slug || slugFor(rawTutor.name || rawTutor.display_name || '');
    const preset = PRESET_PROFILES[slug] || {};
    const root = resolveRootPrefix();
    const displayName = rawTutor.name || rawTutor.display_name || 'ติวเตอร์ BioAre';
    const fullName = (rawTutor.full || rawTutor.full_name || preset.full || '').trim();
    const subjects = Array.isArray(rawTutor.subjects) && rawTutor.subjects.length
      ? rawTutor.subjects
      : (preset.subjects || ['BioAre Academy']);
    const sysEducation = Array.isArray(rawTutor.education) ? rawTutor.education.map((x) => String(x || '').trim()).filter(Boolean) : [];
    const sysAwards = Array.isArray(rawTutor.awards) ? rawTutor.awards.map((x) => String(x || '').trim()).filter(Boolean) : [];
    const rawBullets = [
      ...sysEducation,
      ...sysAwards,
      ...(rawTutor.about ? [rawTutor.about] : [])
    ].map((x) => String(x || '').trim()).filter(Boolean);
    const highlights = rawBullets.length ? [...new Set(rawBullets)].slice(0, 6) : (preset.highlights ? [...preset.highlights] : [
      'ติวเตอร์ประจำสถาบัน กวดวิชาชีววิทยา อาวริน (BioAre)',
      'สอนสดออนไลน์และออนไซต์ เน้นความเข้าใจเชื่อมโยง'
    ]);
    const photoObj = resolveTutorPhotoUrl(rawTutor.imageUrl || rawTutor.image_url || rawTutor.photo || '', slug, root);
    const shortId = rawTutor.code || preset.code || ('BA-FAC-' + String(rawTutor.id || '05').replace(/[^a-zA-Z0-9]/g, '').slice(-3).toUpperCase());

    const cfg = {
      name: displayName,
      full: fullName,
      role: rawTutor.role || preset.role || (slug === 'ar' ? 'ผู้ก่อตั้งและเจ้าของสถาบัน BioAre' : 'ติวเตอร์ประจำสถาบัน BioAre'),
      badgeTag: preset.badgeTag || 'CERTIFIED TUTOR',
      subjects: [...subjects],
      highlights: [...highlights],
      showHighlights: true,
      sysEducation: [...sysEducation],
      sysAwards: [...sysAwards],
      photoSrc: photoObj.src,
      photoFallback: photoObj.fallback,
      defaultPhotoSrc: photoObj.src,
      photoZoom: 1,
      photoOffsetY: 0,
      customMascotSrc: '',
      profileUrl: rawTutor.profileUrl || profileUrlFor(rawTutor, slug),
      code: shortId,
      layout: 'portrait',
      theme: preset.theme || 'violet',
      mascot: preset.mascot || 'welcome'
    };

    document.getElementById('bioTutorCardDlg30')?.remove();
    const dlg = document.createElement('dialog');
    dlg.id = 'bioTutorCardDlg30';
    dlg.className = 'btc30-dlg';
    dlg.innerHTML = `
      <div class="btc30-shell">
        <div class="btc30-head">
          <div>
            <small>BIOARE ACADEMY · COLLECTOR TUTOR PASS</small>
            <h3>🪪 บัตรประจำตัวติวเตอร์ · ${esc(cfg.name)}</h3>
          </div>
          <button type="button" class="btc30-close" aria-label="ปิดหน้าต่าง">×</button>
        </div>
        <div class="btc30-body">
          <div class="btc30-stage">
            <div class="btc30-card-3d" id="btc30TiltBox">
              <canvas id="btc30Canvas" class="btc30-canvas" aria-label="ตัวอย่างบัตรติวเตอร์"></canvas>
              <div class="btc30-holo-glare" id="btc30Glare"></div>
            </div>
            <p class="btc30-stage-note">✨ เลื่อนเมาส์บนบัตรเพื่อดูเอฟเฟกต์โฮโลแกรม 3 มิติ · มีสายคล้อง มาสคอท บาร์โค้ด และ QR จริง</p>
          </div>
          <div class="btc30-controls">
            <div class="btc30-group">
              <span class="btc30-label">รูปแบบบัตร</span>
              <div class="btc30-seg">
                <button type="button" data-btc-layout="portrait" class="is-on">📱 แนวตั้ง (บัตรคล้องคอ)</button>
                <button type="button" data-btc-layout="landscape">🪪 แนวนอน (ID Pass)</button>
              </div>
            </div>
            <div class="btc30-group">
              <span class="btc30-label">ธีมสี &amp; ลายเฉพาะวิชา</span>
              <div class="btc30-themes">
                ${Object.entries(THEMES).map(([k, th]) =>
                  `<button type="button" data-btc-theme="${k}" class="${k === cfg.theme ? 'is-on' : ''}"><span class="btc30-swatch" style="background:${th.swatch}"></span>${esc(th.label)}</button>`
                ).join('')}
              </div>
            </div>
            <div class="btc30-group">
              <span class="btc30-label">มาสคอทประจำตัวบนบัตร</span>
              <div class="btc30-mascots">
                ${MASCOTS.map((m) =>
                  `<button type="button" class="btc30-mpick ${m.id === cfg.mascot ? 'is-on' : ''}" data-btc-mascot="${m.id}" title="${esc(m.label)}"><img src="${esc(root + m.path)}" alt="${esc(m.label)}"><span>${esc(m.label)}</span></button>`
                ).join('')}
              </div>
            </div>
            <label class="btc30-field">ชื่อแสดงบนบัตร
              <input type="text" id="btc30Name" value="${esc(cfg.name)}" maxlength="60" />
            </label>
            <label class="btc30-field">ชื่อ–นามสกุลจริง
              <input type="text" id="btc30Full" value="${esc(cfg.full)}" maxlength="80" />
            </label>
            <label class="btc30-field">ตำแหน่ง / สายวิชา
              <input type="text" id="btc30Role" value="${esc(cfg.role)}" maxlength="80" />
            </label>
            <div class="btc30-hl-box">
              <div class="btc30-hl-head">
                <label class="btc30-toggle">
                  <input type="checkbox" id="btc30ShowHighlights" checked />
                  <span>แสดง Profile &amp; Highlights บนบัตร</span>
                </label>
              </div>
              <div id="btc30HlBody" class="btc30-hl-body" style="display:grid;gap:8px">
                <div id="btc30SysBar" class="btc30-sys-bar"></div>
                <div id="btc30SysChips" class="btc30-sys-chips" hidden></div>
                <div id="btc30HlList" class="btc30-hl-list"></div>
                <button type="button" id="btc30AddHl" class="btc30-hl-add">＋ เพิ่มข้อ Profile &amp; Highlight</button>
              </div>
            </div>
            <div class="btc30-photo-box">
              <span class="btc30-label">🖼️ เปลี่ยนภาพติวเตอร์ &amp; ปรับกรอบ (รองรับอัปโหลด / ลากวาง / ลิงก์ Drive)</span>
              <div class="btc30-photo-bar">
                <input type="file" id="btc30PhotoFile" accept="image/jpeg,image/png,image/webp" hidden />
                <input type="file" id="btc30MascotFile" accept="image/jpeg,image/png,image/webp" hidden />
                <button type="button" id="btc30PickPhoto" class="btc30-btn btc30-btn--sm">📁 เลือกภาพจากเครื่อง</button>
                <button type="button" id="btc30PickMascot" class="btc30-btn btc30-btn--sm">✨ มาสคอทจากเครื่อง</button>
                <button type="button" id="btc30ResetPhoto" class="btc30-btn btc30-btn--sm">↺ ภาพเดิม</button>
              </div>
              <div class="btc30-url-row">
                <input type="url" id="btc30PhotoUrl" placeholder="หรือวางลิงก์ภาพ Google Drive / https://..." />
                <button type="button" id="btc30ApplyUrl" class="btc30-btn btc30-btn--sm">ใช้ลิงก์นี้</button>
              </div>
              <div class="btc30-sliders">
                <label class="btc30-slider-lbl"><div><span>🔍 ซูมภาพ</span><b id="btc30ZoomVal">100%</b></div>
                  <input type="range" id="btc30Zoom" min="100" max="180" step="2" value="100" />
                </label>
                <label class="btc30-slider-lbl"><div><span>↕ เลื่อนขึ้น–ลง</span><b id="btc30OffVal">0</b></div>
                  <input type="range" id="btc30OffsetY" min="-60" max="60" step="2" value="0" />
                </label>
              </div>
            </div>
            <div class="btc30-photo-bar">
              <button type="button" id="btc30CopyLink" class="btc30-btn btc30-btn--sm" style="flex:1">🔗 คัดลอกลิงก์โปรไฟล์</button>
            </div>
            <button type="button" id="btc30Download" class="btc30-btn btc30-btn--primary">⬇ บันทึกบัตรติวเตอร์ (PNG คมชัด)</button>
            <p id="btc30Status" class="btc30-status" role="status"></p>
          </div>
        </div>
      </div>
    `;
    document.body.append(dlg);
    dlg.showModal();

    const canvas = dlg.querySelector('#btc30Canvas');
    const tiltBox = dlg.querySelector('#btc30TiltBox');
    const glare = dlg.querySelector('#btc30Glare');
    const statusEl = dlg.querySelector('#btc30Status');
    let renderToken = 0;

    // 3D Holographic Tilt Interaction
    if (tiltBox) {
      tiltBox.addEventListener('pointermove', (e) => {
        const rect = tiltBox.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width;
        const py = (e.clientY - rect.top) / rect.height;
        const rx = (0.5 - py) * 14;
        const ry = (px - 0.5) * 16;
        tiltBox.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(1.015)`;
        if (glare) {
          glare.style.background = `radial-gradient(circle at ${Math.round(px * 100)}% ${Math.round(py * 100)}%, rgba(255,255,255,0.42), rgba(196,241,255,0.18) 32%, rgba(255,214,250,0.14) 55%, transparent 78%)`;
        }
      });
      tiltBox.addEventListener('pointerleave', () => {
        tiltBox.style.transform = 'rotateX(0deg) rotateY(0deg) scale(1)';
      });
    }

    async function redraw() {
      const tok = ++renderToken;
      if (document.fonts && document.fonts.ready) {
        try { await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 400))]); } catch (_) {}
      }
      const res = await renderCard(canvas, cfg);
      if (tok !== renderToken) return;
      if (res.corsFallback) {
        statusEl.className = 'btc30-status is-warn';
        statusEl.textContent = 'รูปจากลิงก์ภายนอกติดสิทธิ์ CORS · กด "🖼️ เปลี่ยนภาพบนบัตร" เพื่อเลือกภาพคมชัดจากเครื่องได้เลย';
      } else {
        statusEl.className = 'btc30-status';
        if (statusEl.textContent.includes('CORS')) statusEl.textContent = '';
      }
    }

    dlg.querySelector('.btc30-close').onclick = () => { dlg.close(); dlg.remove(); };
    dlg.onclick = (e) => { if (e.target === dlg) { dlg.close(); dlg.remove(); } };

    dlg.querySelectorAll('[data-btc-layout]').forEach((b) => {
      b.onclick = () => {
        cfg.layout = b.dataset.btcLayout;
        dlg.querySelectorAll('[data-btc-layout]').forEach((x) => x.classList.toggle('is-on', x === b));
        redraw();
      };
    });
    dlg.querySelectorAll('[data-btc-theme]').forEach((b) => {
      b.onclick = () => {
        cfg.theme = b.dataset.btcTheme;
        dlg.querySelectorAll('[data-btc-theme]').forEach((x) => x.classList.toggle('is-on', x === b));
        redraw();
      };
    });
    dlg.querySelectorAll('[data-btc-mascot]').forEach((b) => {
      b.onclick = () => {
        cfg.mascot = b.dataset.btcMascot;
        cfg.customMascotSrc = '';
        dlg.querySelectorAll('[data-btc-mascot]').forEach((x) => x.classList.toggle('is-on', x === b));
        redraw();
      };
    });

    let deb;
    const scheduleRedraw = () => { clearTimeout(deb); deb = setTimeout(redraw, 110); };
    const syncText = () => {
      cfg.name = dlg.querySelector('#btc30Name').value.trim() || displayName;
      cfg.full = dlg.querySelector('#btc30Full').value.trim();
      cfg.role = dlg.querySelector('#btc30Role').value.trim();
      scheduleRedraw();
    };
    ['#btc30Name', '#btc30Full', '#btc30Role'].forEach((sel) => {
      dlg.querySelector(sel).addEventListener('input', syncText);
    });

    const showHlChk = dlg.querySelector('#btc30ShowHighlights');
    const hlBody = dlg.querySelector('#btc30HlBody');
    const hlListEl = dlg.querySelector('#btc30HlList');
    const sysBarEl = dlg.querySelector('#btc30SysBar');
    const sysChipsEl = dlg.querySelector('#btc30SysChips');

    const renderHighlightRows = () => {
      hlListEl.innerHTML = '';
      if (!cfg.highlights.length) {
        hlListEl.innerHTML = '<div style="font-size:11.5px;color:#7c749e">ยังไม่มีรายการ · กด “＋ เพิ่มข้อ” หรือดึงประวัติจากระบบด้านบน (ถ้าเว้นว่างจะซ่อนกล่องให้อัตโนมัติ)</div>';
        return;
      }
      cfg.highlights.forEach((txt, idx) => {
        const row = document.createElement('div');
        row.className = 'btc30-hl-row';
        const inp = document.createElement('input');
        inp.type = 'text';
        inp.maxLength = 140;
        inp.value = txt;
        inp.placeholder = `ข้อที่ ${idx + 1} เช่น วท.บ. ชีววิทยา / รางวัล / ประสบการณ์สอน`;
        inp.oninput = () => { cfg.highlights[idx] = inp.value; scheduleRedraw(); };
        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'btc30-hl-del';
        del.title = 'ลบข้อนี้';
        del.textContent = '×';
        del.onclick = () => { cfg.highlights.splice(idx, 1); renderHighlightRows(); redraw(); };
        row.append(inp, del);
        hlListEl.append(row);
      });
    };

    const appendUnique = (items) => {
      let added = 0;
      const existing = new Set(cfg.highlights.map((s) => s.trim().toLowerCase()));
      for (const raw of items) {
        const clean = String(raw || '').trim();
        if (!clean || existing.has(clean.toLowerCase())) continue;
        if (cfg.highlights.length >= 6) break;
        cfg.highlights.push(clean);
        existing.add(clean.toLowerCase());
        added++;
      }
      if (added) {
        cfg.showHighlights = true;
        showHlChk.checked = true;
        hlBody.hidden = false;
        renderHighlightRows();
        redraw();
        statusEl.className = 'btc30-status';
        statusEl.textContent = `✓ ดึงข้อมูลจากระบบเพิ่มเข้าบัตรแล้ว ${added} ข้อ`;
      } else {
        statusEl.className = 'btc30-status';
        statusEl.textContent = cfg.highlights.length >= 6 ? 'ครบสูงสุด 6 ข้อแล้ว (ลบข้อที่ไม่ใช้ก่อนเพิ่มได้)' : 'ข้อมูลเหล่านี้อยู่บนบัตรครบแล้วครับ';
      }
    };

    const renderSystemPullBar = () => {
      const eduList = cfg.sysEducation.length ? cfg.sysEducation : (preset.highlights || []).slice(0, 2);
      const awdList = cfg.sysAwards.length ? cfg.sysAwards : (preset.highlights || []).slice(2);
      const fromDb = cfg.sysEducation.length > 0 || cfg.sysAwards.length > 0;
      sysBarEl.innerHTML = '';

      const bEdu = document.createElement('button');
      bEdu.type = 'button';
      bEdu.className = 'btc30-sys-btn';
      bEdu.textContent = `🎓 ดึงประวัติการศึกษา (${eduList.length})`;
      bEdu.onclick = () => appendUnique(eduList);
      sysBarEl.append(bEdu);

      if (awdList.length) {
        const bAwd = document.createElement('button');
        bAwd.type = 'button';
        bAwd.className = 'btc30-sys-btn';
        bAwd.textContent = `🏆 ดึงผลงาน/รางวัล (${awdList.length})`;
        bAwd.onclick = () => appendUnique(awdList);
        sysBarEl.append(bAwd);
      }

      const bClr = document.createElement('button');
      bClr.type = 'button';
      bClr.className = 'btc30-sys-btn is-ghost';
      bClr.textContent = '↺ ล้างข้อทั้งหมด';
      bClr.onclick = () => { cfg.highlights = []; renderHighlightRows(); redraw(); };
      sysBarEl.append(bClr);

      const allPool = [...new Set([...eduList, ...awdList])].filter(Boolean);
      sysChipsEl.innerHTML = '';
      if (allPool.length) {
        sysChipsEl.hidden = false;
        allPool.slice(0, 6).forEach((line) => {
          const ch = document.createElement('button');
          ch.type = 'button';
          ch.className = 'btc30-sys-chip';
          ch.title = (fromDb ? 'จากประวัติในระบบ: ' : 'แนะนำ: ') + line;
          ch.textContent = '＋ ' + line;
          ch.onclick = () => appendUnique([line]);
          sysChipsEl.append(ch);
        });
      } else {
        sysChipsEl.hidden = true;
      }
    };

    showHlChk.onchange = () => {
      cfg.showHighlights = showHlChk.checked;
      hlBody.hidden = !cfg.showHighlights;
      redraw();
    };

    dlg.querySelector('#btc30AddHl').onclick = () => {
      if (cfg.highlights.length >= 6) {
        statusEl.className = 'btc30-status is-warn';
        statusEl.textContent = 'เพิ่มได้สูงสุด 6 ข้อเพื่อให้ตัวหนังสือบนบัตรอ่านชัดเจนครับ';
        return;
      }
      cfg.highlights.push('');
      renderHighlightRows();
      hlListEl.querySelector('.btc30-hl-row:last-child input')?.focus();
    };

    renderSystemPullBar();
    renderHighlightRows();

    // Auto-fetch latest tutor education & awards from Supabase if available
    (async () => {
      try {
        const sb = window.AreWarinAPI?.sb;
        if (!sb) return;
        const { data } = await sb.rpc('bioare_team_directory30');
        if (!Array.isArray(data)) return;
        const match = data.find((t) =>
          (rawTutor.id && String(t.id) === String(rawTutor.id)) ||
          (slug && String(t.slug || '').toLowerCase() === slug) ||
          (displayName && String(t.name || '').trim() === displayName)
        );
        if (!match) return;
        const dbEdu = Array.isArray(match.education) ? match.education.map((x) => String(x || '').trim()).filter(Boolean) : [];
        const dbAwd = Array.isArray(match.awards) ? match.awards.map((x) => String(x || '').trim()).filter(Boolean) : [];
        if (dbEdu.length) cfg.sysEducation = dbEdu;
        if (dbAwd.length) cfg.sysAwards = dbAwd;
        renderSystemPullBar();
      } catch (_) {}
    })();

    const applyImageFile = (f, target = 'photo') => {
      if (!f || !/^image\//i.test(f.type)) {
        statusEl.className = 'btc30-status is-warn';
        statusEl.textContent = 'กรุณาเลือกไฟล์รูปภาพ (JPG, PNG หรือ WebP)';
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (target === 'mascot') {
          cfg.customMascotSrc = String(reader.result || '');
          dlg.querySelectorAll('[data-btc-mascot]').forEach((x) => x.classList.remove('is-on'));
          statusEl.className = 'btc30-status';
          statusEl.textContent = '✓ อัปเดตมาสคอทบนบัตรเรียบร้อยแล้ว';
        } else {
          cfg.photoSrc = String(reader.result || '');
          statusEl.className = 'btc30-status';
          statusEl.textContent = '✓ เปลี่ยนภาพติวเตอร์บนบัตรเรียบร้อยแล้ว (ปรับซูม/เลื่อนตำแหน่งได้ทันที)';
        }
        redraw();
      };
      reader.readAsDataURL(f);
    };

    const fileInput = dlg.querySelector('#btc30PhotoFile');
    dlg.querySelector('#btc30PickPhoto').onclick = () => fileInput.click();
    fileInput.onchange = () => { const f = fileInput.files?.[0]; fileInput.value = ''; if (f) applyImageFile(f, 'photo'); };

    const mascotInput = dlg.querySelector('#btc30MascotFile');
    dlg.querySelector('#btc30PickMascot').onclick = () => mascotInput.click();
    mascotInput.onchange = () => { const f = mascotInput.files?.[0]; mascotInput.value = ''; if (f) applyImageFile(f, 'mascot'); };

    const zoomInp = dlg.querySelector('#btc30Zoom');
    const offInp = dlg.querySelector('#btc30OffsetY');
    const zoomVal = dlg.querySelector('#btc30ZoomVal');
    const offVal = dlg.querySelector('#btc30OffVal');
    zoomInp.oninput = () => { cfg.photoZoom = Number(zoomInp.value) / 100; zoomVal.textContent = zoomInp.value + '%'; scheduleRedraw(); };
    offInp.oninput = () => { cfg.photoOffsetY = Number(offInp.value); offVal.textContent = offInp.value; scheduleRedraw(); };

    dlg.querySelector('#btc30ResetPhoto').onclick = () => {
      cfg.photoSrc = cfg.defaultPhotoSrc;
      cfg.photoZoom = 1;
      cfg.photoOffsetY = 0;
      cfg.customMascotSrc = '';
      zoomInp.value = '100'; zoomVal.textContent = '100%';
      offInp.value = '0'; offVal.textContent = '0';
      dlg.querySelector('#btc30PhotoUrl').value = '';
      dlg.querySelectorAll('[data-btc-mascot]').forEach((x) => x.classList.toggle('is-on', x.dataset.btcMascot === cfg.mascot));
      statusEl.className = 'btc30-status';
      statusEl.textContent = '↺ คืนค่าภาพและตำแหน่งเริ่มต้นแล้ว';
      redraw();
    };

    const applyUrl = () => {
      const raw = (dlg.querySelector('#btc30PhotoUrl').value || '').trim();
      if (!raw) return;
      const resolved = resolveTutorPhotoUrl(raw, slug, root);
      if (!resolved.src) {
        statusEl.className = 'btc30-status is-warn';
        statusEl.textContent = 'กรุณาวางลิงก์รูปภาพ Google Drive หรือ https:// ที่ถูกต้อง';
        return;
      }
      cfg.photoSrc = resolved.src;
      statusEl.className = 'btc30-status';
      statusEl.textContent = '✓ โหลดภาพจากลิงก์เรียบร้อยแล้ว';
      redraw();
    };
    dlg.querySelector('#btc30ApplyUrl').onclick = applyUrl;
    dlg.querySelector('#btc30PhotoUrl').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); applyUrl(); } });

    // Drag-and-drop image directly onto the 3D card preview
    if (tiltBox) {
      tiltBox.addEventListener('dragover', (e) => { e.preventDefault(); tiltBox.classList.add('is-dragover'); });
      tiltBox.addEventListener('dragleave', () => tiltBox.classList.remove('is-dragover'));
      tiltBox.addEventListener('drop', (e) => {
        e.preventDefault();
        tiltBox.classList.remove('is-dragover');
        const f = e.dataTransfer?.files?.[0];
        if (f) applyImageFile(f, 'photo');
      });
    }

    dlg.querySelector('#btc30CopyLink').onclick = async () => {
      try {
        await navigator.clipboard.writeText(cfg.profileUrl);
        statusEl.className = 'btc30-status';
        statusEl.textContent = 'คัดลอกลิงก์โปรไฟล์แล้ว: ' + cfg.profileUrl;
      } catch (_) {
        statusEl.className = 'btc30-status';
        statusEl.textContent = cfg.profileUrl;
      }
    };

    dlg.querySelector('#btc30Download').onclick = () => {
      try {
        const a = document.createElement('a');
        const safeName = (cfg.name || 'tutor').replace(/[^a-zA-Z0-9\u0E00-\u0E7F_-]+/g, '-').replace(/^-|-$/g, '');
        a.download = `BioAre-Tutor-Card-${safeName || 'profile'}-${cfg.layout}.png`;
        a.href = canvas.toDataURL('image/png', 1.0);
        a.click();
        statusEl.className = 'btc30-status';
        statusEl.textContent = '✓ บันทึกไฟล์ PNG เรียบร้อยแล้ว (' + canvas.width + '×' + canvas.height + ' px)';
      } catch (err) {
        statusEl.className = 'btc30-status is-warn';
        statusEl.textContent = 'ไม่สามารถส่งออกรูปได้: ' + (err?.message || 'ลองเปลี่ยนภาพจากเครื่องแล้วกดบันทึกอีกครั้ง');
      }
    };

    redraw();
  }

  window.BioTutorCard30 = { open: openTutorCardModal, renderCard };
})();
