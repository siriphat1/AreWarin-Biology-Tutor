/* BioAre Member Portal — Exam & Score Hub v30.61 */
(() => {
  'use strict';
  const host = document.getElementById('examHub30');
  const dash = document.getElementById('dashboard');
  if (!host) return;

  const esc = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const apiBase = () =>
    (window.BIOARE_CONFIG?.EXAM_API_URL || 'https://bioare-exam-api.arewarin-biology.workers.dev').replace(/\/+$/, '');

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
    if (!totalAttempts) return { cls: '', icon: '🌱', label: 'Bio Explorer · พร้อมเริ่มวัดระดับ' };
    if (avg >= 85) return { cls: 'is-legend', icon: '👑', label: 'Bio Legend · แม่นยำระดับท็อป' };
    if (avg >= 70) return { cls: 'is-ace', icon: '🔥', label: 'Bio Ace · พร้อมลงสนามสอบ' };
    if (avg >= 50) return { cls: '', icon: '⚡', label: 'Bio Challenger · กำลังพัฒนาได้ดี' };
    return { cls: '', icon: '🌱', label: 'Bio Explorer · เก็บฐานให้แน่นอีกนิด' };
  }

  function renderHub(attempts, topics) {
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
    const ringColor = avgPct >= 80 ? '#10b981' : avgPct >= 55 ? '#6b49dc' : '#f59e0b';
    const weakest = topics.find((t) => Number(t.accuracy_pct || 0) < 70);
    const tipText = !totalAttempts
      ? 'ลองทำข้อสอบชุดแรกเพื่อดูระดับความพร้อมและรับ 🪙 +15 Mito Coin ทุกครั้งที่ส่งข้อสอบ'
      : weakest
      ? `แนะนำซ้อมบท "${weakest.topic}" (${weakest.accuracy_pct}%) เพิ่มอีก 10 ข้อ คะแนนเฉลี่ยจะพุ่งขึ้นทันที!`
      : 'ยอดเยี่ยมมาก! ทำข้อสอบสม่ำเสมอทุกสัปดาห์เพื่อรักษาความแม่นยำก่อนสอบจริง';

    const drillsHtml = `
      <div class="ehub30-drills">
        <a class="ehub30-drill" href="../exam/index.html?tab=custom&count=5">
          <span class="ehub30-drill-ic">⚡</span>
          <span><b>ซ้อมไว 5 ข้อ</b><small>สุ่มคละเรื่อง · ใช้เวลา ~5 นาที</small></span>
        </a>
        <a class="ehub30-drill" href="../exam/index.html?tab=custom&count=10">
          <span class="ehub30-drill-ic">🎲</span>
          <span><b>สุ่มคละเรื่อง 10 ข้อ</b><small>วัดความแม่นยำข้ามบท</small></span>
        </a>
        <a class="ehub30-drill" href="../exam/index.html?tab=custom">
          <span class="ehub30-drill-ic">🎯</span>
          <span><b>เลือกบท &amp; จำนวนข้อเอง</b><small>เจาะเฉพาะเรื่องที่อยากเน้น</small></span>
        </a>
      </div>`;

    if (!totalAttempts) {
      host.innerHTML = `
        <div class="ehub30-card">
          <div class="ehub30-head">
            <div class="ehub30-head-left">
              <span class="ehub30-kicker">✦ EXAM &amp; SCORE HUB <span class="bio-new-badge">NEW</span></span>
              <h2>ห้องสอบและคะแนนของฉัน</h2>
            </div>
            <a class="ehub30-open-all" href="../exam/index.html">🚀 เข้าห้องสอบ →</a>
          </div>
          <div class="ehub30-empty">
            <img src="../website/assets/exam.webp" alt="" loading="lazy" />
            <div>
              <h3>ยังไม่เคยส่งข้อสอบ — มาประเดิมชุดแรกกัน!</h3>
              <p>สมาชิก BioAre ทำข้อสอบฟรีครบทุกข้อทุกชุด พร้อมเก็บสถิติคะแนน กราฟพัฒนาการ วิเคราะห์จุดอ่อนรายบท และรับ <b>🪙 +15 Mito Coin</b> ทุกครั้งที่ส่งข้อสอบ</p>
            </div>
          </div>
          ${drillsHtml}
        </div>`;
      return;
    }

    // Recent 7 trend bars (chronological left -> right)
    const trendSlice = attempts.slice(0, 7).reverse();
    const trendHtml = trendSlice
      .map((a) => {
        const p = Math.max(0, Math.min(100, Math.round(Number(a.percent || 0))));
        const cls = p >= 80 ? 'is-hi' : p < 55 ? 'is-low' : '';
        return `
          <div class="ehub30-tcol" title="${esc(a.title)} · ${p}% (${fmtDateShort(a.submitted_at)})">
            <div class="ehub30-tbar-wrap"><div class="ehub30-tbar ${cls}" style="height:${Math.max(8, p)}%"></div></div>
            <span class="ehub30-tval">${p}%</span>
          </div>`;
      })
      .join('');

    // Top 4 topics (weakest first so student sees what to fix!)
    const topicHtml = topics.length
      ? topics
          .slice(0, 4)
          .map((t) => {
            const p = Math.round(Number(t.accuracy_pct || 0));
            const cls = p < 60 ? 'is-low' : p >= 80 ? 'is-hi' : '';
            const tag = p < 60 ? '🔥' : p >= 80 ? '✅' : '⚡';
            return `
              <div class="ehub30-trow">
                <div class="ehub30-trow-top">
                  <span>${tag} ${esc(t.topic)}</span>
                  <span>${t.total_correct}/${t.total_attempted} (${p}%)</span>
                </div>
                <div class="ehub30-ttrack"><div class="ehub30-tfill ${cls}" style="width:${p}%"></div></div>
              </div>`;
          })
          .join('')
      : '<div style="font-size:12.5px;color:#7a709c">ทำข้อสอบเพิ่มอีก 1 ชุด ระบบจะวิเคราะห์จุดแข็ง–จุดอ่อนรายบทให้อัตโนมัติครับ</div>';

    // Recent 4 score cards
    const recentHtml = attempts
      .slice(0, 4)
      .map((a) => {
        const p = Math.round(Number(a.percent || 0));
        const cls = p >= 80 ? 'is-hi' : p < 55 ? 'is-low' : '';
        const retryHref = a.mode === 'custom'
          ? '../exam/index.html?tab=custom'
          : `../exam/index.html?exam=${encodeURIComponent(a.exam_id)}`;
        return `
          <div class="ehub30-att">
            <div class="ehub30-att-info">
              <strong>${esc(a.title || 'ชุดข้อสอบ BioAre')}</strong>
              <small>${esc(a.subject || 'ชีววิทยา')} · ${fmtDateShort(a.submitted_at)}</small>
            </div>
            <div class="ehub30-att-right">
              <span class="ehub30-score-pill ${cls}">${a.score}/${a.max_score} (${p}%)</span>
              <a class="ehub30-retry" href="${retryHref}">ฝึกอีก</a>
            </div>
          </div>`;
      })
      .join('');

    host.innerHTML = `
      <div class="ehub30-card">
        <div class="ehub30-head">
          <div class="ehub30-head-left">
            <span class="ehub30-kicker">✦ EXAM &amp; SCORE HUB <span class="bio-new-badge">NEW</span></span>
            <h2>คะแนนและสถิติการสอบของฉัน</h2>
          </div>
          <a class="ehub30-open-all" href="../exam/index.html">🚀 เข้าห้องสอบ →</a>
        </div>

        <div class="ehub30-hero">
          <div class="ehub30-ring" style="--pct:${avgPct}%;--ring-col:${ringColor}">
            <b>${avgPct}%</b>
            <small>เฉลี่ยรวม</small>
          </div>
          <div class="ehub30-hero-info">
            <div class="ehub30-rank-row">
              <span class="ehub30-rank ${rank.cls}">${rank.icon} ${rank.label}</span>
            </div>
            <p class="ehub30-tip">${esc(tipText)}</p>
            <div class="ehub30-kpis">
              <div class="ehub30-kpi"><span>ทำไปแล้ว</span><strong>${totalAttempts} ครั้ง</strong></div>
              <div class="ehub30-kpi"><span>คะแนนเฉลี่ย</span><strong>${avgPct}%</strong></div>
              <div class="ehub30-kpi"><span>สูงสุด</span><strong>${bestPct}%</strong></div>
              <div class="ehub30-kpi"><span>ซ้อมสะสม</span><strong>${totalQuestions} ข้อ</strong></div>
            </div>
          </div>
        </div>

        ${drillsHtml}

        <div class="ehub30-grid2">
          <div class="ehub30-box">
            <div class="ehub30-box-title">
              <span>📈 แนวโน้มคะแนน (${trendSlice.length} ครั้งล่าสุด)</span>
              <a href="../exam/index.html?tab=history">ดูทั้งหมด ↗</a>
            </div>
            <div class="ehub30-trend">${trendHtml}</div>
          </div>
          <div class="ehub30-box">
            <div class="ehub30-box-title">
              <span>🎯 จุดแข็ง – จุดอ่อนรายบท</span>
              <a href="../exam/index.html?tab=custom">ซ้อมแก้จุดอ่อน →</a>
            </div>
            <div class="ehub30-topics">${topicHtml}</div>
          </div>
        </div>

        <div class="ehub30-box">
          <div class="ehub30-box-title">
            <span>🕒 ผลสอบล่าสุด</span>
            <a href="../exam/index.html?tab=history">ประวัติทั้งหมด (${totalAttempts}) ↗</a>
          </div>
          <div class="ehub30-recent">${recentHtml}</div>
        </div>
      </div>
    `;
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
    host.hidden = false;
    if (!force && loadedForUser === sess.user.id) return;
    if (loading) return;
    loading = true;
    if (!host.innerHTML.trim()) {
      host.innerHTML = '<div class="ehub30-card" style="text-align:center;color:#74699c;font-size:13.5px">กำลังโหลดคะแนนและสถิติการสอบของคุณ…</div>';
    }
    try {
      const res = await fetch(apiBase() + '/api/exam/history', {
        headers: { Authorization: 'Bearer ' + sess.access_token }
      });
      if (res.ok) {
        const j = await res.json();
        loadedForUser = sess.user.id;
        renderHub(Array.isArray(j.attempts) ? j.attempts : [], Array.isArray(j.topic_stats) ? j.topic_stats : []);
      } else {
        renderHub([], []);
      }
    } catch {
      renderHub([], []);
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
