/* ==========================================================================
   BioAre Daily Bio Quiz (v30.62)
   Editorial Studio Daily Challenge Card — structured Thai A-Level stem +
   statement formatting, full-width balanced layout, smart 2-col choices,
   zero empty void even on long exam questions!
   ========================================================================== */
(() => {
  'use strict';

  const esc = (v) =>
    String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const PIPE_SEP_RE = /[|｜¦]/;
  const isMdTableDivider = (ln) => {
    const s = String(ln || '').trim().replace(/^[|｜¦]\s*|\s*[|｜¦]$/g, '');
    return s.length > 0 && /^[\s:\-–—]+([|｜¦][\s:\-–—]+)+$/.test(s);
  };
  const splitPipeRow = (ln) => {
    const s = String(ln || '').trim().replace(/^[|｜¦]\s*/, '').replace(/\s*[|｜¦]$/, '');
    return s.split(PIPE_SEP_RE).map((c) => c.trim());
  };
  const splitTabRow = (ln) => String(ln || '').split(/\t+/).map((c) => c.trim());
  const joinWrappedCell = (prev, next) => {
    if (!prev) return next;
    const isThaiPair = /[\u0E00-\u0E7F]$/.test(prev) && /^[\u0E00-\u0E7F]/.test(next);
    return prev + (isThaiPair ? '' : ' ') + next;
  };
  const normalizeTbl = (rows) => {
    const colCount = Math.max(2, ...rows.map((r) => r.length));
    const norm = rows.map((r) => {
      const out = r.slice(0, colCount);
      while (out.length < colCount) out.push('');
      return out;
    });
    return { headers: norm[0], rows: norm.slice(1) };
  };

  function tryBuildQuizTable(items) {
    if (!items || items.length < 2) return null;
    if (!items.every((it) => PIPE_SEP_RE.test(it.text))) return null;
    const parsed = items.map((it) => {
      let rowLabel = '';
      let rest = it.text;
      const colonIdx = rest.indexOf(':');
      const firstPipe = rest.search(PIPE_SEP_RE);
      if (colonIdx > 0 && firstPipe > colonIdx) {
        rowLabel = rest.slice(0, colonIdx).trim();
        rest = rest.slice(colonIdx + 1).trim();
      }
      const cells = splitPipeRow(rest);
      return { rowLabel, cells };
    });
    const colCount = parsed[0].cells.length;
    if (colCount < 2 || !parsed.every((r) => r.cells.length === colCount)) return null;
    const matchers = [/^(.+?)\s*(?:->|→|=)\s*(.+)$/, /^([^\d?]+?)\s+([\d?].*)$/, /^([^:]+?)\s*:\s*(.+)$/];
    for (const re of matchers) {
      if (parsed.every((r) => r.cells.every((c) => re.test(c)))) {
        const firstHeaders = parsed[0].cells.map((c) => c.match(re)[1].trim());
        if (parsed.every((r) => r.cells.every((c, ci) => c.match(re)[1].trim() === firstHeaders[ci]))) {
          const hasRowLabel = parsed.some((r) => r.rowLabel);
          return {
            headers: hasRowLabel ? ['รายการ', ...firstHeaders] : firstHeaders,
            rows: parsed.map((r) => {
              const vals = r.cells.map((c) => c.match(re)[2].trim());
              return hasRowLabel ? [r.rowLabel, ...vals] : vals;
            })
          };
        }
      }
    }
    if (items.every((it) => it.key === '•') && parsed.every((r) => !r.rowLabel)) {
      const cleanRows = parsed.map((r) => r.cells).filter((cells) => !cells.every((c) => /^[\s:\-–—]+$/.test(c)));
      if (cleanRows.length >= 2) return normalizeTbl(cleanRows);
    }
    return null;
  }

  const fmtArr = (s) =>
    window.BioSciFmt30?.format ? window.BioSciFmt30.format(s) : esc(String(s || '').replace(/\s*->\s*/g, ' → '));
  const renderQuizTable = (tbl) =>
    `<div class="dq30-tbl-wrap"><table class="dq30-tbl"><thead><tr>${tbl.headers
      .map((h) => `<th>${fmtArr(h)}</th>`)
      .join('')}</tr></thead><tbody>${tbl.rows
      .map((row) => `<tr>${row.map((c, ci) => `<td${ci === 0 ? ' class="is-lbl"' : ''}>${c === '' ? '—' : fmtArr(c)}</td>`).join('')}</tr>`)
      .join('')}</tbody></table></div>`;

  function parseQuestionParts(rawText) {
    let text = String(rawText || '').trim();
    let sourceTag = '';
    const m = text.match(/^\(\s*([^()]{3,36})\s*\)\s*/);
    if (m) {
      sourceTag = m[1].trim();
      text = text.slice(m[0].length).trim();
    }

    const lines = [];
    for (const rawLn of text.split(/\r?\n/)) {
      const t = rawLn.replace(/^[ \u00A0]+|[ \u00A0]+$/g, '');
      if (!t.trim()) continue;
      const hasTableSep = PIPE_SEP_RE.test(t) || t.includes('\t');
      const dm = !hasTableSep ? t.match(/\s+-\s+/g) : null;
      if (dm && dm.length >= 2) {
        const parts = t.split(/\s+-\s+/).map((x) => x.trim()).filter(Boolean);
        lines.push(parts[0]);
        for (let k = 1; k < parts.length; k++) lines.push('- ' + parts[k]);
      } else {
        lines.push(t);
      }
    }

    const blocks = [];
    const stmtRe = /^([ก-ฮ]\.|[1-9]\.|\([1-9]\)|\([ก-ฮ]\)|[A-Ea-e]\.|-|•)\s*(.+)$/;
    const contBlockRe = /^(?:ตาราง|พิจารณา|จาก|หมายเหตุ|กำหนด|ข้อใด|[ก-ฮ]\.|[1-9]\.|\([1-9]\)|-|•)/;

    for (let i = 0; i < lines.length; i++) {
      const ln = lines[i];

      if (!/^[-•]\s+/.test(ln) && PIPE_SEP_RE.test(ln) && !isMdTableDivider(ln) && splitPipeRow(ln).length >= 2) {
        const tRows = [];
        let j = i;
        while (j < lines.length) {
          const cur = lines[j];
          if (/^[-•]\s+/.test(cur)) break;
          if (PIPE_SEP_RE.test(cur)) {
            if (!isMdTableDivider(cur)) {
              const cells = splitPipeRow(cur);
              if (cells.length >= 2) tRows.push(cells);
              else break;
            }
            j++;
          } else if (
            tRows.length >= 1 &&
            j + 1 < lines.length &&
            PIPE_SEP_RE.test(lines[j + 1]) &&
            cur.length <= 68 &&
            !contBlockRe.test(cur)
          ) {
            const lastRow = tRows[tRows.length - 1];
            lastRow[lastRow.length - 1] = joinWrappedCell(lastRow[lastRow.length - 1], cur.trim());
            j++;
          } else {
            break;
          }
        }
        if (tRows.length >= 2) {
          const tbl = normalizeTbl(tRows);
          blocks.push({ type: 'table', headers: tbl.headers, rows: tbl.rows });
          i = j - 1;
          continue;
        }
      }

      if (!PIPE_SEP_RE.test(ln) && ln.includes('\t') && splitTabRow(ln).length >= 2) {
        const tRows = [];
        let j = i;
        while (j < lines.length && lines[j].includes('\t')) {
          const cells = splitTabRow(lines[j]);
          if (cells.length >= 2) {
            tRows.push(cells);
            j++;
          } else break;
        }
        if (tRows.length >= 2) {
          const tbl = normalizeTbl(tRows);
          blocks.push({ type: 'table', headers: tbl.headers, rows: tbl.rows });
          i = j - 1;
          continue;
        }
      }

      const sm = ln.match(stmtRe);
      if (sm) {
        const rk = sm[1];
        const key = rk === '-' || rk === '•' ? '•' : rk.replace(/[().]/g, '');
        if (!blocks.length || blocks[blocks.length - 1].type !== 'list') {
          blocks.push({ type: 'list', items: [] });
        }
        blocks[blocks.length - 1].items.push({ key, text: sm[2].trim() });
      } else {
        const isClosingPrompt =
          i === lines.length - 1 &&
          blocks.length > 0 &&
          ln.length <= 140 &&
          /ข้อใด|ถูกต้อง|กล่าวถูก|กล่าวผิด|เป็นจริง|ตรงกับ|มีค่า|เท่าใด|อย่างไร|\?$/.test(ln);
        blocks.push({ type: isClosingPrompt ? 'prompt' : 'lead', text: ln });
      }
    }

    const html = blocks
      .map((b) => {
        if (b.type === 'table') return renderQuizTable(b);
        if (b.type === 'list') {
          const tbl = tryBuildQuizTable(b.items);
          if (tbl) return renderQuizTable(tbl);
          return `<div class="dq30-stmts">${b.items
            .map((it) => `<div class="dq30-stmt"><span class="dq30-stmt-k">${esc(it.key)}</span><span class="dq30-stmt-t">${fmtArr(it.text)}</span></div>`)
            .join('')}</div>`;
        }
        if (b.type === 'prompt') return `<div class="dq30-prompt">${fmtArr(b.text)}</div>`;
        return `<div class="dq30-lead">${fmtArr(b.text)}</div>`;
      })
      .join('');

    return { sourceTag, html: html || `<div class="dq30-lead">${fmtArr(text)}</div>` };
  }

  function injectStyle() {
    if (document.getElementById('dq30Style')) return;
    const s = document.createElement('style');
    s.id = 'dq30Style';
    s.textContent = `
      #quiz .quiz.dq30-ready{
        display:grid!important;
        grid-template-columns:1fr!important;
        gap:0!important;
        padding:24px 26px 26px!important;
        background:radial-gradient(circle at 92% 10%,rgba(255,255,255,.78),transparent 38%),linear-gradient(135deg,#f1efff 0%,#f8f2ff 52%,#fff3f8 100%)!important;
        border:1px solid rgba(154,132,235,.24)!important;
        box-shadow:0 24px 54px -34px rgba(72,46,160,.28),inset 0 1px 0 rgba(255,255,255,.9)!important;
        border-radius:30px!important;
        position:relative;
        overflow:hidden;
      }
      #quiz .quiz.dq30-ready > div:not(.quizReaction){
        width:100%!important;
        max-width:none!important;
        display:grid;
        gap:14px;
      }
      #quiz .quiz.dq30-ready > img,
      #quiz .quiz.dq30-ready > .quizReaction{
        position:absolute!important;
        top:18px!important;
        right:22px!important;
        width:64px!important;
        height:64px!important;
        aspect-ratio:1/1!important;
        object-fit:contain!important;
        margin:0!important;
        padding:6px!important;
        border-radius:20px!important;
        background-color:rgba(255,255,255,.86)!important;
        border:1px solid rgba(168,148,242,.24)!important;
        box-shadow:0 12px 24px -16px rgba(72,46,160,.38)!important;
        pointer-events:none!important;
        z-index:2!important;
        animation:none!important;
      }
      #quiz .quiz.dq30-ready > .quizReaction{
        padding:0!important;
        overflow:hidden!important;
      }
      /* Prevent legacy plus.js quizImage() from ever exploding .quizReaction inside .dq30-qbox or hiding #dq30QImg */
      #quiz .quiz.dq30-ready .dq30-qbox .quizReaction,
      #quiz .quiz.dq30-ready div:not(.quizReaction) .quizReaction{
        display:none!important;
        width:0!important;
        height:0!important;
      }
      #quiz .quiz.dq30-ready .quizReaction{
        position:absolute!important;
        top:18px!important;
        right:22px!important;
        width:64px!important;
        height:64px!important;
        max-width:64px!important;
        max-height:64px!important;
        overflow:hidden!important;
      }
      #quiz .quiz.dq30-ready #answers button.is-checking{
        background:#f3eeff!important;
        border-color:#7c52f4!important;
        color:#4b2cb8!important;
        opacity:.92;
      }
      #quiz .quiz.dq30-ready .dq30-headrow{
        display:flex;
        align-items:center;
        gap:8px;
        flex-wrap:wrap;
        padding-right:76px;
      }
      #quiz .quiz.dq30-ready .dq30-headrow .eyebrow{
        margin:0!important;
      }
      #quiz .quiz.dq30-ready .dq30-srctag{
        display:inline-flex;
        align-items:center;
        padding:5px 11px;
        border-radius:999px;
        background:rgba(255,255,255,.9);
        border:1px solid rgba(145,123,230,.24);
        color:#5332c2;
        font:700 12px/1.1 'Anuphan',sans-serif;
      }
      #quiz .quiz.dq30-ready .dq30-qbox{
        background:rgba(255,255,255,.9);
        backdrop-filter:blur(8px);
        border:1px solid rgba(165,145,240,.2);
        border-radius:22px;
        padding:18px 20px;
        box-shadow:0 10px 26px -22px rgba(56,34,132,.26);
        display:grid;
        gap:12px;
      }
      #quiz .quiz.dq30-ready #question{
        margin:0!important;
        padding:0!important;
        font-size:1rem!important;
        font-weight:400!important;
        line-height:1.65!important;
        letter-spacing:0!important;
        color:#24194d!important;
        display:grid;
        gap:11px;
      }
      #quiz .quiz.dq30-ready .dq30-lead{
        font-family:'Anuphan','IBM Plex Sans Thai',sans-serif;
        font-size:clamp(1rem,1.5vw,1.12rem);
        font-weight:700;
        line-height:1.58;
        color:#211548;
      }
      #quiz .quiz.dq30-ready .dq30-stmts{
        display:grid;
        gap:7px;
        padding:12px 14px;
        border-radius:16px;
        background:#f8f6ff;
        border:1px solid #ece5fc;
      }
      #quiz .quiz.dq30-ready .dq30-stmt{
        display:flex;
        align-items:flex-start;
        gap:10px;
        font-size:14.5px;
        font-weight:500;
        line-height:1.62;
        color:#33275e;
      }
      #quiz .quiz.dq30-ready .dq30-stmt-k{
        flex:none;
        min-width:24px;
        height:24px;
        padding:0 6px;
        margin-top:1px;
        border-radius:8px;
        background:#ebe4fe;
        color:#5131be;
        font:800 12px/1 'Anuphan',sans-serif;
        display:inline-grid;
        place-items:center;
      }
      #quiz .quiz.dq30-ready .dq30-stmt-t{
        flex:1 1 auto;
        min-width:0;
      }
      #quiz .quiz.dq30-ready .dq30-prompt{
        font-family:'Anuphan','IBM Plex Sans Thai',sans-serif;
        font-size:15px;
        font-weight:700;
        color:#4b2cb8;
        padding-top:2px;
      }
      #quiz .quiz.dq30-ready .dq30-tbl-wrap{width:100%;max-width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch;border-radius:16px;border:1.5px solid #e1d7fa;background:#fff;box-shadow:0 8px 20px -16px rgba(62,38,146,.28)}
      #quiz .quiz.dq30-ready .dq30-tbl{width:100%;border-collapse:collapse;font-size:13.5px;line-height:1.48;color:#271b54}
      #quiz .quiz.dq30-ready .dq30-tbl thead th{background:linear-gradient(180deg,#f3efff,#ebe3fe);color:#4225a3;font:800 12.6px/1.36 'Anuphan',sans-serif;padding:9px 11px;text-align:center;vertical-align:middle;border-bottom:1.5px solid #d7c9fb;border-right:1px solid rgba(139,106,230,.2);white-space:normal;word-break:keep-all;overflow-wrap:anywhere;min-width:80px}
      #quiz .quiz.dq30-ready .dq30-tbl thead th:last-child{border-right:0}
      #quiz .quiz.dq30-ready .dq30-tbl thead th:first-child{text-align:left}
      #quiz .quiz.dq30-ready .dq30-tbl tbody td{padding:8px 11px;text-align:center;vertical-align:middle;border-bottom:1px solid #f0eafc;border-right:1px solid #f2edfc;color:#352964;word-break:keep-all;overflow-wrap:anywhere}
      #quiz .quiz.dq30-ready .dq30-tbl tbody td:last-child{border-right:0}
      #quiz .quiz.dq30-ready .dq30-tbl tbody tr:last-child td{border-bottom:0}
      #quiz .quiz.dq30-ready .dq30-tbl tbody tr:nth-child(even) td{background:#faf8ff}
      #quiz .quiz.dq30-ready .dq30-tbl tbody tr:hover td{background:#f4f0ff}
      #quiz .quiz.dq30-ready .dq30-tbl tbody td.is-lbl{text-align:left;font-weight:700;color:#241752;background:rgba(246,242,255,.6)}
      #quiz .quiz.dq30-ready sub,#quiz .quiz.dq30-ready sup{font-size:.74em;line-height:0;position:relative;vertical-align:baseline;font-weight:700}
      #quiz .quiz.dq30-ready sup{top:-.42em}#quiz .quiz.dq30-ready sub{bottom:-.22em}
      #quiz .quiz.dq30-ready i{font-style:italic}
      #quiz .quiz.dq30-ready .dq30-qimg{
        position:static!important;
        top:auto!important;right:auto!important;
        display:block;
        width:auto!important;
        max-width:100%!important;
        max-height:260px;
        object-fit:contain;
        margin:2px 0 0;
        border-radius:16px;
        border:1px solid rgba(145,123,230,.22);
        background:#fff;
        padding:6px;
        animation:none!important;
      }
      #quiz .quiz.dq30-ready #answers{
        display:grid!important;
        grid-template-columns:repeat(2,minmax(0,1fr))!important;
        gap:10px!important;
        margin:0!important;
      }
      #quiz .quiz.dq30-ready #answers.is-stack{
        grid-template-columns:1fr!important;
      }
      #quiz .quiz.dq30-ready #answers button{
        display:flex;
        align-items:center;
        gap:11px;
        padding:12px 15px;
        border-radius:16px;
        background:rgba(255,255,255,.94);
        border:1.5px solid rgba(162,142,238,.22);
        box-shadow:0 6px 16px -12px rgba(64,40,152,.26);
        color:#271e4c;
        font-size:14.5px;
        font-weight:600;
        line-height:1.45;
        text-align:left;
        white-space:normal;
        transition:transform .16s ease,border-color .16s ease,box-shadow .16s ease,background .16s ease;
      }
      #quiz .quiz.dq30-ready #answers button:not(:disabled):hover{
        transform:translateY(-2px);
        background:#fff;
        border-color:#8d6ef0;
        box-shadow:0 12px 24px -14px rgba(92,60,204,.38);
      }
      #quiz .quiz.dq30-ready .dq30-ch-k{
        display:inline-grid;
        place-items:center;
        width:28px;
        height:28px;
        border-radius:9px;
        background:#f1ecff;
        color:#5332c2;
        font:800 13px/1 'Anuphan',sans-serif;
        flex:none;
        transition:background .16s ease,color .16s ease;
      }
      #quiz .quiz.dq30-ready #answers button:not(:disabled):hover .dq30-ch-k{
        background:#6542d8;
        color:#fff;
      }
      #quiz .quiz.dq30-ready #answers button.correct{
        background:linear-gradient(120deg,#6c48e0,#5130bc)!important;
        border-color:transparent!important;
        color:#fff!important;
        box-shadow:0 14px 28px -14px rgba(81,48,188,.62);
      }
      #quiz .quiz.dq30-ready #answers button.correct .dq30-ch-k{
        background:rgba(255,255,255,.22);
        color:#fff;
      }
      #quiz .quiz.dq30-ready #answers button.retry{
        background:#fff2f7!important;
        border-color:#f9b4cf!important;
        color:#9d2457!important;
        animation:dq30Shake .28s ease;
      }
      #quiz .quiz.dq30-ready #answers button.retry .dq30-ch-k{
        background:#f9d2e2;
        color:#9d2457;
      }
      #quiz .quiz.dq30-ready .dq30-ch-img{
        position:static!important;
        top:auto!important;right:auto!important;
        display:block;
        width:auto!important;
        max-width:100%!important;
        max-height:140px;
        margin-top:6px;
        border-radius:10px;
        border:1px solid #e8e1fa;
        animation:none!important;
      }
      #quiz .quiz.dq30-ready #feedback:not(:empty){
        margin-top:2px;
        padding:13px 16px;
        border-radius:16px;
        background:rgba(255,255,255,.92);
        backdrop-filter:blur(8px);
        border:1px solid rgba(132,108,228,.22);
        font-size:14px;
        line-height:1.58;
        color:#352964;
        display:flex;
        align-items:center;
        justify-content:space-between;
        gap:12px;
        flex-wrap:wrap;
      }
      #quiz .quiz.dq30-ready #feedback.is-retry{
        background:rgba(255,244,248,.94);
        border-color:#f7c5d8;
        color:#8c2450;
      }
      #quiz .quiz.dq30-ready .dq30-more{
        display:inline-flex;
        align-items:center;
        gap:6px;
        padding:8px 14px;
        border-radius:999px;
        background:linear-gradient(120deg,#7a56e8,#5432c4);
        color:#fff!important;
        font:750 13px/1.2 'Anuphan',sans-serif;
        text-decoration:none;
        white-space:nowrap;
        box-shadow:0 8px 18px -10px rgba(84,50,196,.68);
        transition:transform .16s ease,filter .16s ease;
      }
      #quiz .quiz.dq30-ready .dq30-more:hover{
        transform:translateY(-1px);
        filter:brightness(1.06);
      }
      @keyframes dq30Shake{
        0%,100%{transform:translateX(0)}
        25%{transform:translateX(-4px)}
        75%{transform:translateX(4px)}
      }
      @media(max-width:680px){
        #quiz .quiz.dq30-ready{padding:18px 16px 20px!important;border-radius:24px!important}
        #quiz .quiz.dq30-ready > img,
        #quiz .quiz.dq30-ready > .quizReaction{width:46px!important;height:46px!important;top:14px!important;right:14px!important;border-radius:14px!important;padding:4px!important}
        #quiz .quiz.dq30-ready .dq30-headrow{padding-right:56px}
        #quiz .quiz.dq30-ready .dq30-qbox{padding:14px 14px;border-radius:18px}
        #quiz .quiz.dq30-ready .dq30-stmts{padding:10px 11px}
        #quiz .quiz.dq30-ready .dq30-stmt{font-size:13.8px}
        #quiz .quiz.dq30-ready #answers{grid-template-columns:1fr!important}
        #quiz .quiz.dq30-ready #answers button{padding:11px 13px;font-size:14px}
      }
    `;
    document.head.append(s);
  }

  async function mountDailyQuiz() {
    const qWrap = document.querySelector('#quiz .quiz');
    const qEl = document.getElementById('question');
    const ansEl = document.getElementById('answers');
    const fbEl = document.getElementById('feedback');
    if (!qWrap || !qEl || !ansEl || !fbEl) return;

    const apiBase = String(window.BIOARE_EXAM_API || 'https://bioare-exam-api.arewarin-biology.workers.dev').replace(/\/+$/, '');
    let data = null;
    try {
      const res = await fetch(`${apiBase}/api/exam/daily-quiz`, { cache: 'no-store' });
      if (!res.ok) return;
      data = await res.json();
      if (!data?.ok || !data?.question || !Array.isArray(data.choices) || data.choices.length < 2) return;
    } catch {
      return;
    }

    injectStyle();
    qWrap.classList.add('dq30-ready');
    qWrap.classList.remove('won');
    document.getElementById('dq30Meta')?.remove();
    document.getElementById('dq30QImg')?.remove();

    const parsed = parseQuestionParts(data.question);

    // Organize header pill + optional source tag cleanly
    const eyebrow = qWrap.querySelector('.eyebrow');
    if (eyebrow && !eyebrow.parentElement.classList.contains('dq30-headrow')) {
      const hr = document.createElement('div');
      hr.className = 'dq30-headrow';
      eyebrow.before(hr);
      hr.append(eyebrow);
    }
    const headRow = qWrap.querySelector('.dq30-headrow');
    headRow?.querySelector('.dq30-srctag')?.remove();
    if (headRow && parsed.sourceTag) {
      const st = document.createElement('span');
      st.className = 'dq30-srctag';
      st.textContent = parsed.sourceTag;
      headRow.append(st);
    }

    // Wrap #question inside frosted .dq30-qbox
    if (!qEl.parentElement.classList.contains('dq30-qbox')) {
      const qb = document.createElement('div');
      qb.className = 'dq30-qbox';
      qEl.before(qb);
      qb.append(qEl);
    }
    const qBox = qEl.parentElement;
    qEl.innerHTML = parsed.html;

    if (data.question_img) {
      const img = document.createElement('img');
      img.id = 'dq30QImg';
      img.className = 'dq30-qimg';
      img.alt = 'ภาพประกอบ Bio Quiz ประจำวัน';
      img.referrerPolicy = 'no-referrer';
      img.src = data.question_img;
      img.onerror = () => {
        if (!img.dataset.fb) {
          img.dataset.fb = '1';
          const m = img.src.match(/\/d\/([a-zA-Z0-9_-]+)/);
          if (m && m[1]) {
            img.src = `https://drive.google.com/thumbnail?id=${m[1]}&sz=w1600`;
            return;
          }
        }
        img.remove();
      };
      qBox.append(img);
    }

    // Use 2-column grid whenever choices are short & clean (even for 5-choice A-Level!)
    const useStack = data.choices.some((c) => String(c.text || '').length > 44 || c.img);
    ansEl.classList.toggle('is-stack', useStack);
    ansEl.replaceChildren();
    fbEl.className = '';
    fbEl.textContent = '';

    const keyThMap = { A: 'ก', B: 'ข', C: 'ค', D: 'ง', E: 'จ' };
    const storageKey = `bioare_dq30_${data.date}_${data.quiz_id}`;
    let solved = false;

    const sanitizeReaction = () => {
      // Guard against legacy plus.js quizImage() grabbing #dq30QImg as base image
      qWrap.querySelectorAll('.dq30-qbox .quizReaction, div:not(.quizReaction) .quizReaction').forEach((el) => el.remove());
      const qImg = document.getElementById('dq30QImg');
      if (qImg) qImg.hidden = false;
      const cornerMascot = qWrap.querySelector(':scope > img');
      if (cornerMascot) cornerMascot.hidden = false;
    };

    const showWin = (ansKey, explanation) => {
      solved = true;
      ansEl.querySelectorAll('button').forEach((b) => {
        b.disabled = true;
        b.classList.remove('retry', 'is-checking');
        if (b.dataset.key === ansKey) b.classList.add('correct');
      });
      qWrap.classList.add('won');
      const cornerMascot = qWrap.querySelector(':scope > img');
      if (cornerMascot) {
        cornerMascot.src = 'website/assets/welcome.webp';
        cornerMascot.hidden = false;
      }
      sanitizeReaction();
      fbEl.className = '';
      fbEl.innerHTML =
        `<span><strong>✦ เก่งมาก ตอบถูกแล้ว!</strong> ${explanation ? fmtArr(explanation) : 'พรุ่งนี้กลับมาท้าประลองโจทย์ข้อใหม่กันต่อนะ'}</span>` +
        `<a class="dq30-more" href="./exam/index.html?exam=${encodeURIComponent(data.exam_id)}">ฝึกทำข้อสอบเพิ่ม →</a>`;
    };

    // Keep question diagram visible even if any legacy script runs later
    if (!qWrap.dataset.dq30Obs) {
      qWrap.dataset.dq30Obs = '1';
      new MutationObserver(sanitizeReaction).observe(qWrap, { childList: true, subtree: true });
    }
    sanitizeReaction();

    data.choices.forEach((ch, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.key = ch.key;
      const lbl = ch.label || keyThMap[ch.key] || String.fromCharCode(65 + idx);
      btn.innerHTML =
        `<span class="dq30-ch-k">${esc(lbl)}</span>` +
        `<span style="flex:1;min-width:0">${fmtArr(ch.text)}${ch.img ? `<img class="dq30-ch-img" src="${esc(ch.img)}" referrerpolicy="no-referrer" alt="รูปตัวเลือก ${esc(lbl)}">` : ''}</span>`;
      btn.onclick = async (ev) => {
        ev?.stopPropagation?.();
        if (solved || btn.disabled) return;
        btn.disabled = true;
        btn.classList.remove('retry');
        btn.classList.add('is-checking');
        fbEl.className = '';
        fbEl.innerHTML = '<span>กำลังตรวจคำตอบ…</span>';
        try {
          const chk = await fetch(`${apiBase}/api/exam/daily-quiz/check`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ quiz_id: data.quiz_id, choice: ch.key })
          }).then((r) => r.json());
          btn.classList.remove('is-checking');
          if (!chk?.ok) {
            btn.disabled = false;
            fbEl.textContent = '';
            return;
          }
          if (chk.correct) {
            try {
              localStorage.setItem(storageKey, JSON.stringify({ ans: chk.answer || ch.key, exp: chk.explanation || '' }));
            } catch {}
            showWin(chk.answer || ch.key, chk.explanation || '');
          } else {
            btn.classList.add('retry');
            btn.disabled = false;
            sanitizeReaction();
            fbEl.className = 'is-retry';
            fbEl.innerHTML = '<span>ยังไม่ใช่นะ ลองวิเคราะห์ข้อความด้านบนแล้วเลือกใหม่อีกครั้ง ✦</span>';
          }
        } catch {
          btn.classList.remove('is-checking');
          btn.disabled = false;
          fbEl.textContent = '';
        }
      };
      ansEl.append(btn);
    });

    try {
      const prev = JSON.parse(localStorage.getItem(storageKey) || 'null');
      if (prev && prev.ans) showWin(prev.ans, prev.exp || '');
    } catch {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountDailyQuiz, { once: true });
  else mountDailyQuiz();
})();
