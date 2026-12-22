/* BioAre Manager — Google Meet Attendance Parser & Smart Matcher
 * Adapted from Notify-AreWarin (lib/awt-meet.js) for BioAre Classphere
 * Supports: .xlsx, .xls, .csv, .tsv (Thai & English Google Meet attendance reports)
 * Works with SheetJS (window.XLSX) AND includes zero-dependency CSV + native XLSX fallback.
 */
(function (root) {
  'use strict';

  const ALIAS_KEY = 'bioare_meet_aliases_v1';
  const IMPORT_LOG_KEY = 'bioare_meet_import_fingerprints_v1';

  const lsGet = (k, fb) => {
    try {
      const raw = localStorage.getItem(k);
      return raw ? JSON.parse(raw) : fb;
    } catch {
      return fb;
    }
  };
  const lsSet = (k, v) => {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch {}
  };

  const norm = (s) =>
    String(s ?? '')
      .replace(/\uFEFF/g, '')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, ' ');

  const pad2 = (n) => String(Math.max(0, Math.floor(Number(n) || 0))).padStart(2, '0');

  const todayBkk = () =>
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Bangkok',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(new Date());

  const minutesOf = (hhmm) => {
    const m = String(hhmm || '').match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return NaN;
    const h = Number(m[1]);
    const mm = Number(m[2]);
    if (h > 23 || mm > 59) return NaN;
    return h * 60 + mm;
  };

  const timeOfMin = (m) => {
    const total = ((Math.round(Number(m) || 0) % 1440) + 1440) % 1440;
    return `${pad2(Math.floor(total / 60))}:${pad2(total % 60)}`;
  };

  const fmtMinutesTh = (mins) => {
    const m = Math.max(0, Math.round(Number(mins) || 0));
    const h = Math.floor(m / 60);
    const r = m % 60;
    if (h && r) return `${h} ชม. ${r} น.`;
    if (h) return `${h} ชม.`;
    return `${r} น.`;
  };

  const hoursFromMinutes = (mins) => Math.round((Math.max(0, Number(mins) || 0) / 60) * 100) / 100;

  function computeClockPair(preferredCheckIn, durationMinutes) {
    const mins = Math.max(5, Math.min(720, Math.round(Number(durationMinutes) || 60)));
    let startMin = minutesOf(preferredCheckIn);
    if (!Number.isFinite(startMin)) startMin = 18 * 60;
    let endMin = startMin + mins;
    if (endMin >= 1440) {
      endMin = 1439;
      startMin = Math.max(0, endMin - mins);
    }
    return {
      checkIn: timeOfMin(startMin),
      checkOut: timeOfMin(endMin),
      minutes: endMin - startMin,
      hours: hoursFromMinutes(endMin - startMin)
    };
  }

  function applyRounding(actualMinutes, mode) {
    const m = Math.max(0, Math.round(Number(actualMinutes) || 0));
    if (mode === 'fixed-60') return 60;
    if (mode === 'fixed-90') return 90;
    if (mode === 'fixed-120') return 120;
    if (mode === 'ceil-15') return m > 0 ? Math.ceil(m / 15) * 15 : 0;
    if (mode === 'ceil-30') return m > 0 ? Math.ceil(m / 30) * 30 : 0;
    if (mode === 'near-15') return m > 0 ? Math.max(15, Math.round(m / 15) * 15) : 0;
    if (mode === 'near-30') return m > 0 ? Math.max(30, Math.round(m / 30) * 30) : 0;
    return m;
  }

  function parseTimeCell(value) {
    const s = String(value ?? '').trim();
    if (!s) return '';
    const hh = s.match(/(?:^|\s|T)(\d{1,2})[:.](\d{2})(?::\d{2})?(?:\s*(AM|PM))?(?:\s*น\.?)?/i);
    if (hh) {
      let h = Number(hh[1]);
      const mm = Number(hh[2]);
      const ampm = (hh[3] || '').toUpperCase();
      if (ampm === 'AM' && h === 12) h = 0;
      if (ampm === 'PM' && h < 12) h += 12;
      if (h >= 0 && h < 24 && mm >= 0 && mm < 60) return `${pad2(h)}:${pad2(mm)}`;
    }
    if (/^0?\.\d+$/.test(s)) {
      return timeOfMin(Math.round(Number(s) * 1440));
    }
    return '';
  }

  function parseDurationMinutes(value) {
    const s = String(value ?? '').trim();
    if (!s) return 0;
    const clk = s.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
    if (clk) return Number(clk[1]) * 60 + Number(clk[2]) + (Number(clk[3] || 0) >= 30 ? 1 : 0);
    let total = 0;
    let matched = false;
    const hrM = s.match(/(\d+(?:\.\d+)?)\s*(?:ชม\.?|ชั่วโมง|hrs?\b|hours?\b|h\b)/i);
    const minM = s.match(/(\d+(?:\.\d+)?)\s*(?:นาที|น\.|mins?\b|minutes?\b|m\b)/i);
    const secM = s.match(/(\d+(?:\.\d+)?)\s*(?:วินาที|secs?\b|seconds?\b|s\b)/i);
    if (hrM) { total += Number(hrM[1]) * 60; matched = true; }
    if (minM) { total += Number(minM[1]); matched = true; }
    if (secM) { total += Number(secM[1]) / 60; matched = true; }
    if (matched) return Math.max(1, Math.round(total));
    if (/^\d+(?:\.\d+)?$/.test(s)) {
      const n = Number(s);
      return n > 0 && n <= 1 ? Math.round(n * 1440) : Math.round(n);
    }
    return 0;
  }

  function mergeSegments(segments) {
    const ordered = (segments || [])
      .filter((s) => Array.isArray(s) && Number.isFinite(s[0]) && Number.isFinite(s[1]) && s[1] > s[0])
      .sort((a, b) => a[0] - b[0]);
    const merged = [];
    for (const [start, end] of ordered) {
      const last = merged[merged.length - 1];
      if (last && start <= last[1]) last[1] = Math.max(last[1], end);
      else merged.push([start, end]);
    }
    return merged;
  }

  function isoReportDate(value) {
    const s = String(value ?? '').trim();
    if (!s) return '';
    const ymd = s.match(/(?:^|\D)((?:19|20|25)\d{2})[-/._](\d{1,2})[-/._](\d{1,2})(?=\D|$)/);
    const dmy = s.match(/(?:^|\D)(\d{1,2})[-/._](\d{1,2})[-/._]((?:19|20|25)\d{2})(?=\D|$)/);
    let y, m, d;
    if (ymd) [, y, m, d] = ymd;
    else if (dmy) [, d, m, y] = dmy;
    else return '';
    y = Number(y);
    m = Number(m);
    d = Number(d);
    if (y >= 2400) y -= 543;
    if (y < 2000 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return '';
    const out = `${y}-${pad2(m)}-${pad2(d)}`;
    const dt = new Date(`${out}T00:00:00Z`);
    return !Number.isNaN(dt.getTime()) && dt.toISOString().slice(0, 10) === out ? out : '';
  }

  function parseDelimitedText(text) {
    const clean = String(text || '').replace(/^\uFEFF/, '');
    const firstLine = clean.split(/\r?\n/)[0] || '';
    const delim = (firstLine.match(/\t/g) || []).length > (firstLine.match(/,/g) || []).length ? '\t' : ',';
    const rows = [];
    let row = [];
    let cell = '';
    let inQuotes = false;
    for (let i = 0; i < clean.length; i++) {
      const ch = clean[i];
      if (inQuotes) {
        if (ch === '"' && clean[i + 1] === '"') { cell += '"'; i++; }
        else if (ch === '"') inQuotes = false;
        else cell += ch;
      } else {
        if (ch === '"') inQuotes = true;
        else if (ch === delim) { row.push(cell.trim()); cell = ''; }
        else if (ch === '\r') {}
        else if (ch === '\n') { row.push(cell.trim()); if (row.some(Boolean)) rows.push(row); row = []; cell = ''; }
        else cell += ch;
      }
    }
    row.push(cell.trim());
    if (row.some(Boolean)) rows.push(row);
    return rows;
  }

  async function nativeParseXlsx(buffer) {
    const view = new DataView(buffer);
    const bytes = new Uint8Array(buffer);
    const entries = new Map();
    const td = new TextDecoder('utf-8');
    let eocd = -1;
    for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65558); i--) {
      if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error('ไฟล์ .xlsx ไม่ถูกต้อง');
    const cdOffset = view.getUint32(eocd + 16, true);
    const cdCount = view.getUint16(eocd + 10, true);
    let pos = cdOffset;
    for (let k = 0; k < cdCount; k++) {
      if (view.getUint32(pos, true) !== 0x02014b50) break;
      const method = view.getUint16(pos + 10, true);
      const compSize = view.getUint32(pos + 20, true);
      const nameLen = view.getUint16(pos + 28, true);
      const extraLen = view.getUint16(pos + 30, true);
      const commentLen = view.getUint16(pos + 32, true);
      const localOff = view.getUint32(pos + 42, true);
      const name = td.decode(bytes.subarray(pos + 46, pos + 46 + nameLen));
      pos += 46 + nameLen + extraLen + commentLen;
      if (!name.startsWith('xl/')) continue;
      const lNameLen = view.getUint16(localOff + 26, true);
      const lExtraLen = view.getUint16(localOff + 28, true);
      const dataStart = localOff + 30 + lNameLen + lExtraLen;
      const slice = bytes.subarray(dataStart, dataStart + compSize);
      if (method === 0) entries.set(name, td.decode(slice));
      else if (method === 8 && typeof DecompressionStream !== 'undefined') {
        const ds = new DecompressionStream('deflate-raw');
        const writer = ds.writable.getWriter();
        writer.write(slice);
        writer.close();
        const out = await new Response(ds.readable).arrayBuffer();
        entries.set(name, td.decode(out));
      }
    }
    const dp = new DOMParser();
    const shared = [];
    if (entries.has('xl/sharedStrings.xml')) {
      const sDoc = dp.parseFromString(entries.get('xl/sharedStrings.xml'), 'application/xml');
      sDoc.querySelectorAll('si').forEach((si) => shared.push(si.textContent || ''));
    }
    const sheetKey = [...entries.keys()].find((k) => /^xl\/worksheets\/sheet1\.xml$/i.test(k))
      || [...entries.keys()].find((k) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(k));
    if (!sheetKey) throw new Error('ไม่พบชีตข้อมูลในไฟล์ .xlsx');
    const colIdx = (ref) => {
      const letters = String(ref || '').replace(/\d+/g, '').toUpperCase();
      let n = 0;
      for (let i = 0; i < letters.length; i++) n = n * 26 + (letters.charCodeAt(i) - 64);
      return Math.max(0, n - 1);
    };
    const doc = dp.parseFromString(entries.get(sheetKey), 'application/xml');
    const rows = [];
    doc.querySelectorAll('sheetData > row').forEach((rEl) => {
      const arr = [];
      rEl.querySelectorAll('c').forEach((cEl) => {
        const idx = colIdx(cEl.getAttribute('r'));
        const t = cEl.getAttribute('t') || '';
        let val = '';
        if (t === 's') val = shared[Number(cEl.querySelector('v')?.textContent)] ?? '';
        else if (t === 'inlineStr') val = cEl.textContent || '';
        else val = cEl.querySelector('v')?.textContent ?? '';
        arr[idx] = String(val).trim();
      });
      if (arr.some((x) => x !== undefined && x !== '')) rows.push(arr.map((x) => x ?? ''));
    });
    return rows;
  }

  async function extractRowsFromFile(file) {
    const name = String(file?.name || 'meet-report.csv');
    const buffer = await file.arrayBuffer();
    let fingerprint = '';
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const digest = await crypto.subtle.digest('SHA-256', buffer);
      fingerprint = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
    } else {
      fingerprint = `${name}-${buffer.byteLength}`;
    }
    if (/\.(csv|tsv|txt)$/i.test(name)) {
      return { rows: parseDelimitedText(new TextDecoder('utf-8').decode(buffer)), fingerprint };
    }
    if (typeof root.XLSX !== 'undefined' && root.XLSX?.read) {
      const wb = root.XLSX.read(buffer, { type: 'array', cellDates: false });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      if (!sheet) throw new Error('ไม่พบชีตข้อมูลในไฟล์นี้');
      return { rows: root.XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '', raw: false }), fingerprint };
    }
    if (/\.xlsx$/i.test(name)) {
      return { rows: await nativeParseXlsx(buffer), fingerprint };
    }
    throw new Error('ไฟล์ .xls ต้องโหลดตัวอ่าน Excel หรือบันทึกเป็น .xlsx/.csv ก่อนครับ');
  }

  function findHeaderRow(rows) {
    const maxScan = Math.min(rows.length, 6);
    for (let r = 0; r < maxScan; r++) {
      const h = (rows[r] || []).map(norm);
      const col = {
        first: h.findIndex((v) => /^(ชื่อ|first name|given name)$/.test(v)),
        last: h.findIndex((v) => /^(นามสกุล|last name|family name|surname)$/.test(v)),
        full: h.findIndex((v) => /^(ชื่อ-นามสกุล|ชื่อเต็ม|ชื่อผู้เข้าร่วม|full name|name|participant)$/.test(v)),
        email: h.findIndex((v) => v === 'อีเมล' || v === 'email' || v === 'e-mail'),
        duration: h.findIndex((v) => v === 'ระยะเวลา' || v.includes('duration') || v.includes('time in call')),
        join: h.findIndex((v) => v.includes('เวลาที่เข้าร่วม') || v.includes('เวลาเข้าร่วม') || v.includes('time joined') || v.includes('join time') || v === 'joined'),
        leave: h.findIndex((v) => v.includes('เวลาที่ออก') || v.includes('เวลาออก') || v.includes('time exited') || v.includes('leave time') || v === 'exited' || v === 'left'),
        date: h.findIndex((v) => /^(วันที่|วันที่เรียน|date|meeting date|session date)$/.test(v))
      };
      const hasName = col.first >= 0 || col.full >= 0;
      const hasTime = col.duration >= 0 || (col.join >= 0 && col.leave >= 0);
      if (hasName && hasTime) return { headerIndex: r, col };
    }
    return null;
  }

  const getAliases = () => lsGet(ALIAS_KEY, []);

  function saveAlias({ meetName, meetEmail, studentId, enrollmentId }) {
    if (!studentId || (!meetName && !meetEmail)) return;
    const nName = norm(meetName);
    const nEmail = norm(meetEmail);
    const list = getAliases().filter((a) => !(a.nName === nName && a.nEmail === nEmail));
    list.unshift({
      meetName: String(meetName || '').trim(),
      meetEmail: String(meetEmail || '').trim(),
      nName,
      nEmail,
      studentId,
      enrollmentId: enrollmentId || '',
      savedAt: new Date().toISOString()
    });
    lsSet(ALIAS_KEY, list.slice(0, 300));
  }

  const getImportLog = () => lsGet(IMPORT_LOG_KEY, []);
  const findDuplicateImport = (fp) => (fp ? getImportLog().find((x) => x.fingerprint === fp) || null : null);

  function recordImportFingerprint(fingerprint, meta = {}) {
    if (!fingerprint) return;
    const list = getImportLog().filter((x) => x.fingerprint !== fingerprint);
    list.unshift({
      fingerprint,
      filename: meta.filename || '',
      lessonDate: meta.lessonDate || '',
      savedCount: Number(meta.savedCount || 0),
      savedAt: new Date().toISOString()
    });
    lsSet(IMPORT_LOG_KEY, list.slice(0, 200));
  }

  /* Match a Meet participant to BioAre's student-first structure ({ id, name, nickname, code, email, courses: [...] }) */
  function matchParticipant(name, email, students = []) {
    const nName = norm(name);
    const nEmail = norm(email);
    const aliases = getAliases();

    const pickBestCourse = (st, preferredEid = '') => {
      const list = st?.courses || [];
      if (!list.length) return '';
      if (preferredEid && list.some((c) => c.id === preferredEid)) return preferredEid;
      const withSlot = list.find((c) => c.slots?.length > 0);
      if (withSlot) return withSlot.id;
      const withHours = list.find((c) => c.unlimited || c.hourly || Number(c.remaining || 0) > 0);
      return (withHours || list[0]).id;
    };

    if (nEmail) {
      const byEm = aliases.find((a) => a.nEmail && a.nEmail === nEmail);
      const st = byEm && students.find((s) => s.id === byEm.studentId);
      if (st) return { studentId: st.id, enrollmentId: pickBestCourse(st, byEm.enrollmentId), confidence: 'verified', reason: 'จดจำอีเมล Meet ไว้แล้ว' };
    }
    if (nName) {
      const byNm = aliases.find((a) => a.nName && a.nName === nName);
      const st = byNm && students.find((s) => s.id === byNm.studentId);
      if (st) return { studentId: st.id, enrollmentId: pickBestCourse(st, byNm.enrollmentId), confidence: 'verified', reason: 'จดจำชื่อ Meet ไว้แล้ว' };
    }

    for (const s of students) {
      const sEmail = norm(s.email || '');
      if (nEmail && sEmail && nEmail === sEmail) {
        return { studentId: s.id, enrollmentId: pickBestCourse(s), confidence: 'high', reason: 'ตรงกับอีเมลนักเรียน' };
      }
    }

    const tokens = nName.split(' ').filter((t) => t.length >= 2);
    let best = null;
    for (const s of students) {
      const full = norm(s.name || s.display_name || '');
      const nick = norm(s.nickname || '');
      const code = norm(s.code || s.student_code || '');
      let score = 0;
      let reason = '';
      if (nName && full && (full === nName || full.includes(nName) || nName.includes(full))) {
        score = 95; reason = 'ชื่อตรงกับในระบบ';
      } else if (nName && code && nName.includes(code)) {
        score = 90; reason = 'ตรงกับรหัสนักเรียน';
      } else if (nName && nick && nick.length >= 2 && (nName === nick || nName.includes(nick))) {
        score = 80; reason = 'ตรงกับชื่อเล่น';
      } else if (tokens.length && full) {
        const hits = tokens.filter((t) => full.includes(t));
        if (hits.length) { score = 55 + hits.length * 15; reason = 'คล้ายชื่อในระบบ'; }
      }
      if (score > (best?.score || 0)) {
        best = { score, studentId: s.id, enrollmentId: pickBestCourse(s), confidence: score >= 85 ? 'high' : 'suggest', reason };
      }
    }
    if (best) return best;
    return { studentId: '', enrollmentId: '', confidence: 'none', reason: 'ยังไม่รู้จักชื่อนี้ · เลือกนักเรียนด้านขวา' };
  }

  function isLikelyTutor(name, email, teacherEmail = '') {
    const nEmail = norm(email);
    const tEmail = norm(teacherEmail);
    if (nEmail && tEmail && nEmail === tEmail) return true;
    const text = `${name || ''} ${email || ''}`;
    return /\b(tutor|teacher|instructor|host)\b|ครู|ติวเตอร์|พี่อาร์|suthawarin|arewarin|bioare/i.test(text);
  }

  async function parseMeetFile(file, opts = {}) {
    const { students = [], teacherEmail = '' } = opts;
    const { rows, fingerprint } = await extractRowsFromFile(file);
    const found = findHeaderRow(rows);
    if (!found) {
      throw new Error(`ไม่พบหัวตาราง Google Meet ในไฟล์ "${file.name}" (ต้องมีคอลัมน์ ชื่อ และ ระยะเวลา หรือ เวลาที่เข้าร่วม–เวลาที่ออก)`);
    }
    const { headerIndex, col } = found;
    const dataRows = rows.slice(headerIndex + 1);
    const persons = new Map();
    const detectedDates = [];

    for (const cells of dataRows) {
      const fullName = col.full >= 0
        ? String(cells[col.full] || '').trim()
        : [col.first >= 0 ? cells[col.first] : '', col.last >= 0 ? cells[col.last] : '']
            .map((x) => String(x || '').trim())
            .filter(Boolean)
            .join(' ');
      if (!fullName) continue;

      const email = col.email >= 0 ? String(cells[col.email] || '').trim() : '';
      const join = col.join >= 0 ? parseTimeCell(cells[col.join]) : '';
      const leave = col.leave >= 0 ? parseTimeCell(cells[col.leave]) : '';
      const durMin = col.duration >= 0 ? parseDurationMinutes(cells[col.duration]) : 0;

      for (const idx of [col.date, col.join, col.leave]) {
        if (idx >= 0 && cells[idx]) {
          const d = isoReportDate(cells[idx]);
          if (d) detectedDates.push(d);
        }
      }

      const key = norm(`${fullName}|${email}`);
      if (!persons.has(key)) persons.set(key, { name: fullName, email, segments: [], rawDuration: 0, joins: 0 });
      const p = persons.get(key);
      p.joins += 1;
      if (join && leave) {
        const a = minutesOf(join);
        let b = minutesOf(leave);
        if (Number.isFinite(a) && Number.isFinite(b)) {
          if (b < a) b += 1440;
          if (b > a) p.segments.push([a, b]);
        }
      }
      p.rawDuration += durMin;
    }

    if (!persons.size) throw new Error(`ไม่พบรายชื่อผู้เข้าร่วมในไฟล์ "${file.name}"`);

    const prelim = [...persons.values()].map((p, idx) => {
      const merged = mergeSegments(p.segments);
      const actualMin = merged.length
        ? merged.reduce((sum, seg) => sum + (seg[1] - seg[0]), 0)
        : Math.max(0, Math.round(p.rawDuration));
      const joinTime = merged.length ? timeOfMin(merged[0][0]) : '';
      const leaveTime = merged.length ? timeOfMin(merged[merged.length - 1][1]) : '';
      const tutor = isLikelyTutor(p.name, p.email, teacherEmail);
      const match = tutor
        ? { studentId: '', enrollmentId: '', confidence: 'tutor', reason: 'ตรวจพบเป็นผู้สอน (ข้ามอัตโนมัติ)' }
        : matchParticipant(p.name, p.email, students);
      return {
        uid: `r_${idx}_${Date.now()}`,
        meetName: p.name,
        meetEmail: p.email,
        segments: merged,
        joins: p.joins,
        actualMinutes: actualMin,
        joinTime,
        leaveTime,
        isTutor: tutor,
        studentId: match.studentId,
        enrollmentId: match.enrollmentId,
        matchConfidence: match.confidence,
        matchReason: match.reason,
        include: !tutor && Boolean(match.enrollmentId),
        rememberAlias: !tutor && match.confidence !== 'verified',
        manualMinutes: null,
        status: 'present'
      };
    });

    const people = [];
    for (const row of prelim) {
      const dup = row.studentId && !row.isTutor ? people.find((x) => x.studentId === row.studentId) : null;
      if (!dup) { people.push(row); continue; }
      dup.segments = mergeSegments([...dup.segments, ...row.segments]);
      dup.joins += row.joins;
      dup.actualMinutes = dup.segments.length
        ? dup.segments.reduce((sum, seg) => sum + (seg[1] - seg[0]), 0)
        : Math.max(dup.actualMinutes, row.actualMinutes);
      dup.joinTime = dup.segments.length ? timeOfMin(dup.segments[0][0]) : dup.joinTime;
      dup.leaveTime = dup.segments.length ? timeOfMin(dup.segments[dup.segments.length - 1][1]) : dup.leaveTime;
      dup.matchReason = `${dup.matchReason} · รวม ${dup.joins} อุปกรณ์/รอบเข้า`;
    }

    const uniqueDates = [...new Set(detectedDates)].sort();
    const filenameDate = isoReportDate(file.name);
    let lessonDate = todayBkk();
    let dateSource = 'today';
    if (uniqueDates.length) { lessonDate = uniqueDates[0]; dateSource = 'file'; }
    else if (filenameDate) { lessonDate = filenameDate; dateSource = 'filename'; }

    const tutorRow = people.find((p) => p.isTutor && (p.segments.length || p.actualMinutes > 0)) || null;
    const studentRows = people.filter((p) => !p.isTutor && (p.segments.length || p.actualMinutes > 0));
    const bestStudentRow = studentRows.reduce((best, r) => (!best || r.actualMinutes > best.actualMinutes ? r : best), null);
    const unionSegs = mergeSegments(people.flatMap((p) => p.segments));
    const unionMinutes = unionSegs.length
      ? unionSegs.reduce((s, seg) => s + (seg[1] - seg[0]), 0)
      : Math.max(...people.map((p) => p.actualMinutes), 60);
    const unionClock = {
      start: unionSegs.length ? timeOfMin(unionSegs[0][0]) : '18:00',
      end: unionSegs.length ? timeOfMin(unionSegs[unionSegs.length - 1][1]) : computeClockPair('18:00', unionMinutes).checkOut,
      minutes: unionMinutes
    };
    const tutorClock = tutorRow
      ? {
          start: tutorRow.joinTime || unionClock.start,
          end: tutorRow.leaveTime || computeClockPair(tutorRow.joinTime || unionClock.start, tutorRow.actualMinutes || unionMinutes).checkOut,
          minutes: tutorRow.actualMinutes || unionMinutes
        }
      : null;
    const studentMaxClock = bestStudentRow
      ? {
          start: bestStudentRow.joinTime || unionClock.start,
          end: bestStudentRow.leaveTime || computeClockPair(bestStudentRow.joinTime || unionClock.start, bestStudentRow.actualMinutes || unionMinutes).checkOut,
          minutes: bestStudentRow.actualMinutes || unionMinutes
        }
      : null;
    const longestClock =
      tutorClock && (!studentMaxClock || tutorClock.minutes >= studentMaxClock.minutes)
        ? { ...tutorClock, winner: 'tutor' }
        : studentMaxClock
        ? { ...studentMaxClock, winner: 'student' }
        : { ...unionClock, winner: 'class' };

    const cleanRoom = String(file.name || '')
      .replace(/\.(xlsx|xls|csv|tsv)$/i, '')
      .replace(/^รายงานการเข้าร่วม\s*/i, '')
      .replace(/\s*เมื่อ\s*\d{4}.*$/i, '')
      .replace(/[_-]+/g, ' ')
      .trim();
    const defaultTopic = cleanRoom && cleanRoom.length <= 42
      ? `คลาส Google Meet · ${cleanRoom}`
      : `คลาส Google Meet (${lessonDate})`;

    const draft = {
      filename: file.name,
      fingerprint,
      duplicateInfo: findDuplicateImport(fingerprint),
      lessonDate,
      dateSource,
      topic: defaultTopic,
      tutorClock,
      studentMaxClock,
      longestClock,
      unionClock,
      classStart: longestClock.start,
      classEnd: longestClock.end,
      classMinutes: longestClock.minutes,
      basis: 'longest',
      rounding: 'near-15',
      notifyLine: true,
      people
    };
    syncDraftClock(draft);
    return draft;
  }

  function syncDraftClock(draft) {
    if (!draft) return draft;
    const b = draft.basis || 'longest';
    const ref =
      b === 'tutor' || b === 'class'
        ? (draft.tutorClock || draft.longestClock || draft.unionClock)
        : b === 'student' || b === 'individual'
        ? (draft.studentMaxClock || draft.longestClock || draft.unionClock)
        : (draft.longestClock || draft.tutorClock || draft.studentMaxClock || draft.unionClock);
    if (!ref) return draft;
    const mode = draft.rounding || 'near-15';
    const targetMins = mode === 'exact' ? ref.minutes : applyRounding(ref.minutes, mode);
    const pair = computeClockPair(ref.start || '18:00', targetMins);
    draft.classStart = pair.checkIn;
    draft.classEnd = mode === 'exact' && ref.end ? ref.end : pair.checkOut;
    draft.classMinutes = pair.minutes;
    draft._manualClassClock = false;
    return draft;
  }

  function effectiveRowClock(draft, row) {
    if (row.manualMinutes !== null && row.manualMinutes !== '' && Number.isFinite(Number(row.manualMinutes))) {
      const startRef = draft.basis === 'student' || draft.basis === 'individual'
        ? (row.joinTime || draft.classStart || '18:00')
        : (draft.classStart || row.joinTime || '18:00');
      return computeClockPair(startRef, Number(row.manualMinutes));
    }
    const b = draft.basis || 'longest';
    let rawMin = draft.classMinutes;
    let startRef = draft.classStart || row.joinTime || '18:00';
    if (draft._manualClassClock) return computeClockPair(startRef, rawMin);
    if (b === 'student' || b === 'individual') {
      rawMin = row.actualMinutes || draft.classMinutes;
      startRef = row.joinTime || draft.classStart || '18:00';
    } else if (b === 'tutor' || b === 'class') {
      rawMin = draft.tutorClock ? draft.tutorClock.minutes : draft.classMinutes;
      startRef = (draft.tutorClock && draft.tutorClock.start) || draft.classStart || row.joinTime || '18:00';
    } else {
      const tMin = draft.tutorClock ? draft.tutorClock.minutes : 0;
      const sMin = row.actualMinutes || 0;
      if (draft.tutorClock && tMin >= sMin) {
        rawMin = tMin;
        startRef = draft.tutorClock.start || draft.classStart || row.joinTime || '18:00';
      } else {
        rawMin = sMin || draft.classMinutes;
        startRef = row.joinTime || draft.classStart || '18:00';
      }
    }
    return computeClockPair(startRef, applyRounding(rawMin, draft.rounding));
  }

  async function createSampleMeetDraft(opts = {}) {
    const s1 = opts.students?.[0]?.name || 'อารียา วรินทร์';
    const s2 = opts.students?.[1]?.name || 'ภูผา ใจดี';
    const today = todayBkk();
    const csv = [
      'ชื่อ,นามสกุล,อีเมล,ระยะเวลา,เวลาที่เข้าร่วม,เวลาที่ออก',
      'ครูพี่อาร์,BioAre,are@bioare.online,1 ชม. 30 นาที,18:00,19:30',
      `${s1.split(' ')[0] || 'Student'},${s1.split(' ').slice(1).join(' ') || 'A'},student1@example.com,1 ชม. 27 นาที,18:03,19:30`,
      `${s2.split(' ')[0] || 'Student'},${s2.split(' ').slice(1).join(' ') || 'B'},student2@example.com,1 ชม. 22 นาที,18:08,19:30`
    ].join('\n');
    const fakeFile = {
      name: `รายงานการเข้าร่วม ชีวะ-A-Level เมื่อ ${today} 18_00.csv`,
      arrayBuffer: async () => new TextEncoder().encode(csv).buffer
    };
    return parseMeetFile(fakeFile, opts);
  }

  root.AWT_MEET = {
    parseMeetFile,
    parseDelimitedText,
    parseTimeCell,
    parseDurationMinutes,
    mergeSegments,
    isoReportDate,
    computeClockPair,
    applyRounding,
    syncDraftClock,
    effectiveRowClock,
    fmtMinutesTh,
    hoursFromMinutes,
    todayBkk,
    getAliases,
    saveAlias,
    findDuplicateImport,
    recordImportFingerprint,
    matchParticipant,
    createSampleMeetDraft
  };
})(typeof window !== 'undefined' ? window : globalThis);
