/* BioAre Member Portal — Aurora Exam & Score Studio v30.66 */
(() => {
  'use strict';
  const host = document.getElementById('examHub30');
  const dash = document.getElementById('dashboard');
  if (!host) return;

  const esc = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const apiBase = () =>
    (window.BIOARE_EXAM_API || window.BIOARE_CONFIG?.EXAM_API_URL || 'https://bioare-exam-api.arewarin-biology.workers.dev').replace(/\/+$/, '');

  const SVG = {
    bolt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/></svg>',
    shuffle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg>',
    target: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>',
    trend: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/></svg>'
  };

  let loadedForUser = '';
  let loading = false;

  function fmtDateShort(iso) {
    if (!iso) return '';
    try {
      const d = new Date(iso.endsWith('Z') ? iso : iso.replace(' ', 'T') + 'Z');
      return d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short' });
    } catch {
      return '';
    }
  }

  function rankFor(avg, totalAttempts) {
    if (!totalAttempts) return { cls: '', label: '🌱 Bio Explorer · พร้อมเริ่มวัดระดับ' };
    if (avg >= 85) return { cls: 'is-legend', label: '👑 Bio Legend · ระดับท็อป' };
    if (avg >= 70) return { cls: 'is-ace', label: '🔥 Bio Ace · พร้อมลงสนาม' };
    if (avg >= 50) return { cls: '', label: '⚡ Bio Challenger · กำลังพัฒนา' };
    return { cls: '', label: '🌱 Bio Explorer · เก็บฐานให้แน่น' };
  }

  function fmtClock(sec) {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    return h ? `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}` : `${m}:${String(r).padStart(2, '0')}`;
  }

  function buildContinueCard(cw) {
    if (!cw || !cw.activity || !cw.activity.course_id) return '';
    const a = cw.activity;
    const st = cw.streak || {};
    const streakDays = Number(st.streak_days || 0);
    const pct = Math.max(0, Math.min(100, Math.round(Number(a.progress_pct || 0))));
    const pos = Math.max(0, Math.floor(Number(a.position_sec || 0)));
    const dur = Math.max(0, Math.floor(Number(a.duration_sec || 0)));
    const timeMeta = pos > 0 ? `ค้างอยู่ที่ ${fmtClock(pos)}${dur > 0 ? ' / ' + fmtClock(dur) : ''}` : 'พร้อมเริ่มเรียนต่อ';
    const qs = new URLSearchParams({ vc: String(a.course_id) });
    if (a.lesson_id) qs.set('lesson', String(a.lesson_id));
    if (pos > 0) qs.set('t', String(pos));
    const streakPill =
      streakDays > 0
        ? `<span class="ehub30-streak">🔥 เรียนต่อเนื่อง ${streakDays} วัน${st.best_streak > streakDays ? ` · สถิติสูงสุด ${st.best_streak}` : ''}</span>`
        : `<span class="ehub30-streak">✨ เริ่มเก็บ Streak เรียนต่อเนื่องวันนี้</span>`;
    return `
      <div class="ehub30-cw">
        <div class="ehub30-cw-left">
          <div class="ehub30-cw-play" aria-hidden="true">▶</div>
          <div class="ehub30-cw-copy">
            <div class="ehub30-cw-top">
              <span class="ehub30-cw-kicker">▶ เรียนต่อจากครั้งที่แล้ว</span>
              ${streakPill}
            </div>
            <h3 class="ehub30-cw-title">${esc(a.course_title || 'วิดีโอคอร์สของฉัน')}</h3>
            <div class="ehub30-cw-sub">${esc(a.lesson_title || a.chapter || 'บทเรียนล่าสุด')} · ${esc(timeMeta)}</div>
            <div class="ehub30-cw-prog">
              <div class="ehub30-cw-track"><div class="ehub30-cw-fill" style="width:${pct}%"></div></div>
              <small>${pct}% ของคอร์ส</small>
            </div>
          </div>
        </div>
        <a class="ehub30-cw-btn" href="videos.html?${qs.toString()}">▶ ดูต่อจากจุดเดิม →</a>
      </div>`;
  }

  function fmtDueThai(iso) {
    if (!iso) return '';
    try {
      const clean = String(iso).slice(0, 10);
      if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
        return new Date(clean + 'T12:00:00+07:00').toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit', timeZone: 'Asia/Bangkok' });
      }
      return String(iso);
    } catch { return String(iso); }
  }

  function daysUntilDue(iso) {
    if (!iso) return null;
    try {
      const clean = String(iso).slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return null;
      const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Bangkok' });
      const t1 = Date.parse(today + 'T00:00:00+07:00');
      const t2 = Date.parse(clean + 'T00:00:00+07:00');
      return Number.isFinite(t1) && Number.isFinite(t2) ? Math.round((t2 - t1) / 86400000) : null;
    } catch { return null; }
  }

  function renderTopHomeworkAlert(asgList) {
    document.getElementById('hwAlertStrip30')?.remove();
    const pending = Array.isArray(asgList) ? asgList.filter((a) => !a.my_best) : [];
    const upNext = document.getElementById('upNext');
    if (!pending.length || !upNext) return;
    const first = pending[0];
    const dLeft = daysUntilDue(first.due_at);
    const dueTxt = first.due_at ? `ส่งภายใน ${fmtDueThai(first.due_at)}` : '';
    const urgBadge =
      dLeft !== null && dLeft < 0
        ? '<span class="ehub30-hwtop-badge is-over">เลยกำหนดส่ง</span>'
        : dLeft !== null && dLeft <= 2
        ? `<span class="ehub30-hwtop-badge is-urg">${dLeft === 0 ? 'ส่งวันนี้!' : `อีก ${dLeft} วัน`}</span>`
        : `<span class="ehub30-hwtop-badge">การบ้านใหม่${pending.length > 1 ? ` (${pending.length} ชิ้น)` : ''}</span>`;
    const strip = document.createElement('a');
    strip.id = 'hwAlertStrip30';
    strip.className = 'ehub30-hwtop';
    strip.href = `../exam/index.html?assign=${encodeURIComponent(first.id)}`;
    strip.innerHTML = `
      <span class="ehub30-hwtop-ic" aria-hidden="true">📝</span>
      <span class="ehub30-hwtop-copy">
        <span class="ehub30-hwtop-top">${urgBadge}<span class="ehub30-hwtop-meta">${esc(first.question_count)} ข้อ${dueTxt ? ' · ' + esc(dueTxt) : ''}</span></span>
        <strong class="ehub30-hwtop-title">${esc(first.title)}</strong>
      </span>
      <span class="ehub30-hwtop-go">เริ่มทำเลย →</span>
    `;
    upNext.before(strip);
  }

  function buildAssignmentsCard(asgList) {
    renderTopHomeworkAlert(asgList);
    if (!Array.isArray(asgList) || !asgList.length) return '';
    const pendingCnt = asgList.filter((a) => !a.my_best).length;
    const sorted = [...asgList].sort((a, b) => Number(Boolean(a.my_best)) - Number(Boolean(b.my_best)));
    return `
      <div class="ehub30-asg-wrap ${pendingCnt ? 'has-pending' : ''}">
        <div class="ehub30-asg-head">
          <div class="ehub30-asg-hl">
            <span class="ehub30-asg-ic" aria-hidden="true">📋</span>
            <div>
              <span class="ehub30-asg-kicker">${pendingCnt ? 'ASSIGNMENT · การบ้านที่ได้รับมอบหมาย' : 'ASSIGNMENTS · ส่งงานเรียบร้อย'}</span>
              <h3 class="ehub30-asg-heading">การบ้านข้อสอบจากติวเตอร์</h3>
            </div>
          </div>
          <span class="ehub30-asg-count ${pendingCnt ? 'is-pending' : 'is-done'}">${pendingCnt ? `รอทำ ${pendingCnt} ชิ้น` : 'ส่งครบแล้ว ✓'}</span>
        </div>
        <div class="ehub30-asg-list">
          ${sorted
            .slice(0, 6)
            .map((a) => {
              const best = a.my_best;
              const dLeft = daysUntilDue(a.due_at);
              const mins = Number(a.time_limit_min || a.duration_min || 0);
              let statusPill = '';
              if (best) {
                statusPill = `<span class="ehub30-asg-pill is-done">✓ ส่งแล้ว · ${best.score}/${best.max_score} (${best.percent}%)</span>`;
              } else if (dLeft !== null && dLeft < 0) {
                statusPill = '<span class="ehub30-asg-pill is-over">🔴 เลยกำหนดส่งแล้ว</span>';
              } else if (dLeft !== null && dLeft === 0) {
                statusPill = '<span class="ehub30-asg-pill is-urg">⚡ ครบกำหนดวันนี้!</span>';
              } else if (dLeft !== null && dLeft <= 3) {
                statusPill = `<span class="ehub30-asg-pill is-urg">⏰ เหลืออีก ${dLeft} วัน</span>`;
              } else {
                statusPill = `<span class="ehub30-asg-pill is-new">🔥 ยังไม่ได้ทำ${dLeft !== null ? ` · เหลือ ${dLeft} วัน` : ''}</span>`;
              }
              return `
                <article class="ehub30-asg-card ${best ? 'is-done' : 'is-pending'}">
                  <div class="ehub30-asg-body">
                    <div class="ehub30-asg-top">
                      ${statusPill}
                      ${a.target_label ? `<span class="ehub30-asg-cls">${esc(a.target_label)}</span>` : ''}
                    </div>
                    <h4 class="ehub30-asg-title">${esc(a.title)}</h4>
                    <div class="ehub30-asg-chips">
                      <span>👤 ${esc(a.tutor_name || 'ติวเตอร์ BioAre')}</span>
                      <span>📝 ${esc(a.question_count)} ข้อ</span>
                      ${mins > 0 ? `<span>⏱️ ${mins} นาที</span>` : ''}
                      ${a.due_at ? `<span class="is-due">📅 ส่งภายใน ${esc(fmtDueThai(a.due_at))}</span>` : ''}
                    </div>
                    ${a.note ? `<p class="ehub30-asg-note">💬 ${esc(a.note)}</p>` : ''}
                  </div>
                  <div class="ehub30-asg-act">
                    <a class="ehub30-asg-btn ${best ? 'is-redo' : 'is-go'}" href="../exam/index.html?assign=${encodeURIComponent(a.id)}">${best ? 'ทำทบทวนอีกครั้ง →' : '📝 เริ่มทำการบ้านเลย →'}</a>
                  </div>
                </article>`;
            })
            .join('')}
        </div>
      </div>`;
  }

  function renderHub(attempts, topics, wrongCount = 0, cw = null, asgList = [], passSt = null) {
    try {
      window.__bioareExamWeakTopics = (topics || [])
        .filter((t) => Number(t.total_attempted || 0) >= 2 && Number(t.accuracy_pct || 0) < 75)
        .sort((a, b) => Number(a.accuracy_pct || 0) - Number(b.accuracy_pct || 0))
        .slice(0, 5)
        .map((t) => t.topic)
        .filter(Boolean);
    } catch {}
    const totalAttempts = attempts.length;
    const avgPct = totalAttempts
      ? Math.round(attempts.reduce((s, a) => s + Number(a.percent || 0), 0) / totalAttempts)
      : 0;
    const bestPct = totalAttempts
      ? Math.round(Math.max(...attempts.map((a) => Number(a.percent || 0))))
      : 0;
    const totalQuestions = topics.reduce((s, t) => s + Number(t.total_attempted || 0), 0) ||
      attempts.reduce((s, a) => s + Number(a.max_score || 0), 0);

    const rank = rankFor(avgPct, totalAttempts);
    const ringColor = avgPct >= 80 ? '#34d399' : avgPct >= 55 ? '#ffd166' : '#fb923c';
    const weakest = topics.find((t) => Number(t.accuracy_pct || 0) < 70);
    const tipText = !totalAttempts
      ? 'ทำข้อสอบชุดแรกฟรีครบทุกข้อ พร้อมวิเคราะห์จุดอ่อนรายบท และรับ 🪙 +15 Mito Coin ทุกครั้งที่ส่ง'
      : weakest
      ? `แนะนำซ้อมบท “${weakest.topic}” (${weakest.accuracy_pct}%) เพิ่มอีก 10 ข้อ คะแนนเฉลี่ยจะขยับขึ้นเร็วมาก!`
      : 'ความแม่นยำยอดเยี่ยมมาก! ซ้อมต่อเนื่องสัปดาห์ละ 2–3 ชุดเพื่อรักษาฟอร์มก่อนสอบจริง';

    const drillsHtml = `
      <div class="ehub30-drills">
        <a class="ehub30-drill is-fast" href="../exam/index.html?tab=custom&count=5&instant=1">
          <span class="ehub30-drill-ic">${SVG.bolt}</span>
          <span class="ehub30-drill-txt"><b>ซ้อมไว 5 ข้อ · เฉลยทันที</b><small>รู้ถูก–ผิดและอ่านเฉลยทีละข้อเลย</small></span>
          <span class="ehub30-drill-arr">→</span>
        </a>
        <a class="ehub30-drill is-mix" href="../exam/index.html?tab=custom&count=10">
          <span class="ehub30-drill-ic">${SVG.shuffle}</span>
          <span class="ehub30-drill-txt"><b>สุ่มคละเรื่อง 10 ข้อ</b><small>จับเวลาวัดความแม่นยำข้ามบท</small></span>
          <span class="ehub30-drill-arr">→</span>
        </a>
        <a class="ehub30-drill is-pick" href="../exam/index.html?tab=custom">
          <span class="ehub30-drill-ic">${SVG.target}</span>
          <span class="ehub30-drill-txt"><b>เลือกบท &amp; จำนวนข้อเอง</b><small>เจาะเฉพาะเรื่องที่อยากเน้น</small></span>
          <span class="ehub30-drill-arr">→</span>
        </a>
      </div>`;

    const wrongHtml =
      wrongCount > 0
        ? `<div class="ehub30-wrong">
            <div class="ehub30-wrong-l">
              <span class="ehub30-wrong-ic">🔥</span>
              <div>
                <strong>สมุดรวมข้อผิด · ค้างอยู่ ${wrongCount} ข้อ</strong>
                <small>ดึงเฉพาะข้อที่เคยตอบพลาดมาซ้อมแก้จนกว่าจะทำถูกทั้งหมด</small>
              </div>
            </div>
            <a class="ehub30-wrong-btn" href="../exam/index.html?mode=wrong">ซ้อมแก้ข้อผิดเลย →</a>
          </div>`
        : '';

    // 7-slot chart (fills remaining future slots with clean ghost pillars — zero empty void & zero scrollbar!)
    const recent7 = attempts.slice(0, 7).reverse();
    const chartSlots = [];
    for (let i = 0; i < 7; i++) {
      const a = recent7[i];
      if (a) {
        const p = Math.max(0, Math.min(100, Math.round(Number(a.percent || 0))));
        const cls = p >= 80 ? 'is-hi' : p < 55 ? 'is-low' : '';
        chartSlots.push(`
          <div class="ehub30-col" title="${esc(a.title)} · ${p}% (${fmtDateShort(a.submitted_at)})">
            <div class="ehub30-bar-slot"><div class="ehub30-bar ${cls}" style="height:${Math.max(12, p)}%"></div></div>
            <span class="ehub30-blbl">${p}%</span>
          </div>`);
      } else {
        chartSlots.push(`
          <div class="ehub30-col is-ghost" title="รอบซ้อมถัดไป">
            <div class="ehub30-bar-slot"></div>
            <span class="ehub30-blbl">–</span>
          </div>`);
      }
    }

    const topicHtml = topics.length
      ? topics
          .slice(0, 4)
          .map((t) => {
            const p = Math.round(Number(t.accuracy_pct || 0));
            const cls = p < 60 ? 'is-low' : p >= 80 ? 'is-hi' : '';
            return `
              <div class="ehub30-trow">
                <div class="ehub30-trow-top">
                  <span class="ehub30-tname">${esc(t.topic)}</span>
                  <span class="ehub30-tpill ${cls}">${t.total_correct}/${t.total_attempted} · ${p}%</span>
                </div>
                <div class="ehub30-ttrack"><div class="ehub30-tfill ${cls}" style="width:${Math.max(4, p)}%"></div></div>
              </div>`;
          })
          .join('')
      : '<div style="font-size:13px;color:#74699c;padding:8px 0">ทำข้อสอบชุดแรกแล้ว ระบบจะวิเคราะห์จุดแข็ง–จุดอ่อนรายบทให้อัตโนมัติครับ</div>';

    const recentHtml = attempts
      .slice(0, 4)
      .map((a) => {
        const p = Math.round(Number(a.percent || 0));
        const mc = p >= 80 ? '#10b981' : p >= 55 ? '#6b49dc' : '#f43f5e';
        const retryHref = a.mode === 'custom'
          ? '../exam/index.html?tab=custom'
          : `../exam/index.html?exam=${encodeURIComponent(a.exam_id)}`;
        return `
          <div class="ehub30-att">
            <div class="ehub30-att-left">
              <div class="ehub30-mring" style="--mp:${p}%;--mc:${mc}">${p}%</div>
              <div class="ehub30-att-info">
                <strong>${esc(a.title || 'ชุดข้อสอบ BioAre')}</strong>
                <small>${esc(a.subject || 'ชีววิทยา')} · ${fmtDateShort(a.submitted_at)}</small>
              </div>
            </div>
            <div class="ehub30-att-right">
              <span class="ehub30-att-pts">${a.score}/${a.max_score} คะแนน</span>
              <a class="ehub30-rev" href="../exam/index.html?review=${encodeURIComponent(a.id)}">📖 ดูเฉลย</a>
              <a class="ehub30-retry" href="${retryHref}">ฝึกอีก →</a>
            </div>
          </div>`;
      })
      .join('');

    const analyticsSection = totalAttempts
      ? `
        <div class="ehub30-grid2">
          <div class="ehub30-panel">
            <div class="ehub30-phead">
              <span class="ehub30-ptitle"><span class="ehub30-ptitle-ic">${SVG.trend}</span>แนวโน้มคะแนน (7 รอบล่าสุด)</span>
              <a class="ehub30-plink" href="../exam/index.html?tab=history">ดูทั้งหมด ↗</a>
            </div>
            <div class="ehub30-chart">${chartSlots.join('')}</div>
          </div>
          <div class="ehub30-panel">
            <div class="ehub30-phead">
              <span class="ehub30-ptitle"><span class="ehub30-ptitle-ic">${SVG.target}</span>จุดแข็ง – จุดอ่อนรายบท</span>
              <a class="ehub30-plink" href="../exam/index.html?tab=custom">ซ้อมแก้จุดอ่อน →</a>
            </div>
            <div class="ehub30-topics">${topicHtml}</div>
          </div>
        </div>

        <div class="ehub30-panel">
          <div class="ehub30-phead">
            <span class="ehub30-ptitle"><span class="ehub30-ptitle-ic">${SVG.clock}</span>ผลสอบล่าสุด</span>
            <a class="ehub30-plink" href="../exam/index.html?tab=history">ประวัติทั้งหมด (${totalAttempts}) ↗</a>
          </div>
          <div class="ehub30-recent">${recentHtml}</div>
        </div>`
      : '';

    const continueHtml = buildContinueCard(cw);
    const asgHtml = buildAssignmentsCard(asgList);
    const passBarHtml = window.BioExamPass30?.renderStatusBarHtml ? window.BioExamPass30.renderStatusBarHtml(passSt) : '';

    host.innerHTML = `
      <div class="ehub30-shell">
        ${continueHtml}
        ${asgHtml}
        ${passBarHtml}
        <div class="ehub30-aurora">
          <div class="ehub30-atop">
            <div class="ehub30-aleft">
              <div class="ehub30-ring" style="--pct:${avgPct}%;--ring-col:${ringColor}">
                <b>${avgPct}%</b>
                <small>เฉลี่ยรวม</small>
              </div>
              <div class="ehub30-acopy">
                <div class="ehub30-badges">
                  <span class="ehub30-kicker">✦ EXAM &amp; SCORE STUDIO</span>
                  <span class="ehub30-rank ${rank.cls}">${rank.label}</span>
                </div>
                <h2>คะแนนและสถิติการสอบของฉัน</h2>
                <p class="ehub30-tip">${esc(tipText)}</p>
              </div>
            </div>
            <div class="ehub30-aacts">
              <a class="ehub30-cta-ghost" href="../exam/index.html?tab=custom&count=10">🎲 สุ่มฝึกด่วน</a>
              <a class="ehub30-cta-main" href="../exam/index.html">เข้าห้องสอบ →</a>
            </div>
          </div>
          <div class="ehub30-gkpis">
            <div class="ehub30-gkpi"><span>สอบไปแล้ว</span><strong>${totalAttempts} ครั้ง</strong></div>
            <div class="ehub30-gkpi"><span>คะแนนเฉลี่ย</span><strong>${avgPct}%</strong></div>
            <div class="ehub30-gkpi"><span>คะแนนสูงสุด</span><strong>${bestPct}%</strong></div>
            <div class="ehub30-gkpi"><span>ฝึกสะสม</span><strong>${totalQuestions} ข้อ</strong></div>
          </div>
        </div>
        ${wrongHtml}
        ${drillsHtml}
        ${analyticsSection}
      </div>
    `;
    host.querySelectorAll('[data-ep-open]').forEach((b) => {
      b.onclick = () => {
        window.BioExamPass30?.openModal({
          tab: b.dataset.epOpen,
          onUnlocked: () => syncVisibilityAndLoad(true),
          onClose: () => syncVisibilityAndLoad(true)
        });
      };
    });
  }

  async function syncVisibilityAndLoad(force = false) {
    const sb = window.AreWarinAPI?.sb;
    if (!sb?.auth) return;
    const isDashVisible = dash ? !dash.hidden : true;
    if (!isDashVisible) {
      host.hidden = true;
      return;
    }
    const { data } = await sb.auth.getSession().catch(() => ({ data: null }));
    const sess = data?.session;
    if (!sess?.access_token || !sess?.user?.id) {
      host.hidden = true;
      return;
    }
    // Auto-return back to Exam Studio right after signup/login (any same-origin /exam/ URL)
    try {
      const qs = new URLSearchParams(location.search);
      const retUrl = qs.get('return') || sessionStorage.getItem('bioare_exam_return_url') || sessionStorage.getItem('bioare_exam_pass_return') || '';
      if (retUrl === 'exam' || (retUrl && /\/exam(\/|$)/i.test(retUrl))) {
        const parsedRet = retUrl === 'exam' ? new URL('../exam/index.html', location.href) : new URL(retUrl, location.origin);
        if (parsedRet.origin === location.origin) {
          sessionStorage.removeItem('bioare_exam_return_url');
          sessionStorage.removeItem('bioare_exam_pass_return');
          location.replace(parsedRet.href);
          return;
        }
      }
    } catch {}
    host.hidden = false;
    if (!force && loadedForUser === sess.user.id) return;
    if (loading) return;
    loading = true;
    if (!host.innerHTML.trim()) {
      host.innerHTML = '<div class="ehub30-panel" style="text-align:center;color:#74699c;font-size:13.5px">กำลังโหลดคะแนนและสถิติการสอบของคุณ…</div>';
    }
    try {
      const [res, cwRes, asgRes, passSt] = await Promise.all([
        fetch(apiBase() + '/api/exam/history', { headers: { Authorization: 'Bearer ' + sess.access_token } }),
        fetch(apiBase() + '/api/elearning/continue', { headers: { Authorization: 'Bearer ' + sess.access_token } }).catch(() => null),
        fetch(apiBase() + '/api/exam/my-assignments', { headers: { Authorization: 'Bearer ' + sess.access_token } }).catch(() => null),
        window.BioExamPass30?.fetchStatus?.(true).catch(() => null)
      ]);
      let asgList = [];
      if (asgRes && asgRes.ok) {
        const aj = await asgRes.json().catch(() => null);
        asgList = Array.isArray(aj?.assignments) ? aj.assignments : [];
      }
      let cwData = null;
      if (cwRes && cwRes.ok) {
        cwData = await cwRes.json().catch(() => null);
      }
      // Fallback 1: localStorage cache
      if (!cwData?.activity) {
        try {
          const cached = JSON.parse(localStorage.getItem('bioare_last_watch_v1') || 'null');
          if (cached?.course_id) cwData = { activity: cached, streak: cwData?.streak || { streak_days: 0 } };
        } catch {}
      }
      // Fallback 2: Supabase bioare_video_list27 so enrolled students see their Continue Watching card on Day 1!
      if (!cwData?.activity) {
        try {
          const vRes = await sb.rpc('bioare_video_list27');
          const mine = Array.isArray(vRes?.data) ? vRes.data.filter((c) => c.owned && c.lessons?.length) : [];
          if (mine.length) {
            const pickedCourse = mine.find((c) => c.lessons.some((l) => !l.done && l.seconds > 0)) || mine.find((c) => c.lessons.some((l) => !l.done)) || mine[0];
            const pickedLesson = pickedCourse.lessons.find((l) => l.path && !l.done && l.seconds > 0) || pickedCourse.lessons.find((l) => l.path && !l.done) || pickedCourse.lessons[0];
            const doneCnt = pickedCourse.lessons.filter((l) => l.done).length;
            cwData = {
              activity: {
                course_id: pickedCourse.id,
                course_title: pickedCourse.title,
                lesson_id: pickedLesson?.id || '',
                lesson_title: pickedLesson?.title || '',
                chapter: pickedLesson?.chapter || '',
                position_sec: pickedLesson?.seconds || 0,
                duration_sec: pickedLesson?.duration || 0,
                progress_pct: Math.round((100 * doneCnt) / Math.max(1, pickedCourse.lessons.length))
              },
              streak: cwData?.streak || { streak_days: 0 }
            };
          }
        } catch {}
      }
      if (res.ok) {
        const j = await res.json();
        loadedForUser = sess.user.id;
        renderHub(Array.isArray(j.attempts) ? j.attempts : [], Array.isArray(j.topic_stats) ? j.topic_stats : [], Number(j.wrong_count || 0), cwData, asgList, passSt);
      } else {
        renderHub([], [], 0, cwData, asgList, passSt);
      }
    } catch {
      renderHub([], [], 0, null);
    } finally {
      loading = false;
    }
  }

  function boot() {
    if (dash) {
      const mo = new MutationObserver(() => syncVisibilityAndLoad(false));
      mo.observe(dash, { attributes: true, attributeFilter: ['hidden'] });
    }
    const refreshBtn = document.getElementById('refresh');
    if (refreshBtn) refreshBtn.addEventListener('click', () => setTimeout(() => syncVisibilityAndLoad(true), 400));

    let tries = 0;
    const waitSb = setInterval(() => {
      tries++;
      if (window.AreWarinAPI?.sb?.auth) {
        clearInterval(waitSb);
        window.AreWarinAPI.sb.auth.onAuthStateChange((_ev, s) => {
          if (!s) { loadedForUser = ''; host.hidden = true; }
          else syncVisibilityAndLoad(false);
        });
        syncVisibilityAndLoad(false);
      } else if (tries > 40) {
        clearInterval(waitSb);
      }
    }, 250);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
