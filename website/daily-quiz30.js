/* ==========================================================================
   BioAre Daily Bio Quiz (v30.57)
   Clean, dreamy BioAre-native Daily Quiz powered by the live Exam Bank
   (1 unique non-repeating question per Thai day, zero cluttered metadata!)
   ========================================================================== */
(() => {
  'use strict';

  const esc = (v) =>
    String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function injectStyle() {
    if (document.getElementById('dq30Style')) return;
    const s = document.createElement('style');
    s.id = 'dq30Style';
    s.textContent = `
      #quiz .quiz.dq30-ready{
        background:radial-gradient(circle at 86% 18%,rgba(255,255,255,.68),transparent 42%),linear-gradient(128deg,#eef0ff 0%,#f7eeff 58%,#fff0f6 100%);
        border:1px solid rgba(154,132,235,.22);
        box-shadow:0 24px 54px -32px rgba(72,46,160,.28),inset 0 1px 0 rgba(255,255,255,.85);
        border-radius:30px;
      }
      #quiz .quiz.dq30-ready #question{
        white-space:pre-line;
        font-size:clamp(1.08rem,1.85vw,1.38rem);
        font-weight:750;
        line-height:1.62;
        letter-spacing:-.01em;
        color:#24194d;
        margin:14px 0 18px;
      }
      #quiz .quiz.dq30-ready .dq30-qimg{
        position:static!important;
        top:auto!important;right:auto!important;
        display:block;
        width:auto!important;
        max-width:100%!important;
        max-height:280px;
        object-fit:contain;
        margin:0 0 16px;
        border-radius:18px;
        border:1px solid rgba(145,123,230,.22);
        background:#fff;
        padding:8px;
        box-shadow:0 12px 26px -18px rgba(56,34,132,.32);
        animation:none!important;
      }
      #quiz .quiz.dq30-ready #answers{
        display:grid;
        grid-template-columns:repeat(2,minmax(0,1fr));
        gap:10px;
      }
      #quiz .quiz.dq30-ready #answers.is-stack{
        grid-template-columns:1fr;
      }
      #quiz .quiz.dq30-ready #answers button{
        display:flex;
        align-items:center;
        gap:11px;
        padding:12px 15px;
        border-radius:16px;
        background:rgba(255,255,255,.92);
        border:1.5px solid rgba(162,142,238,.2);
        box-shadow:0 6px 16px -12px rgba(64,40,152,.28);
        color:#271e4c;
        font-size:15px;
        font-weight:600;
        line-height:1.48;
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
        border-radius:50%;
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
        margin-top:16px;
        padding:13px 16px;
        border-radius:16px;
        background:rgba(255,255,255,.86);
        backdrop-filter:blur(8px);
        border:1px solid rgba(132,108,228,.22);
        font-size:14.5px;
        line-height:1.58;
        color:#352964;
        display:flex;
        align-items:center;
        justify-content:space-between;
        gap:12px;
        flex-wrap:wrap;
      }
      #quiz .quiz.dq30-ready #feedback.is-retry{
        background:rgba(255,244,248,.92);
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
      @media(max-width:720px){
        #quiz .quiz.dq30-ready #answers{grid-template-columns:1fr}
        #quiz .quiz.dq30-ready #question{font-size:1.05rem;margin:12px 0 14px}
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

    qEl.textContent = data.question;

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
      qEl.after(img);
    }

    const useStack = data.choices.some((c) => String(c.text || '').length > 34 || c.img) || data.choices.length === 5;
    ansEl.classList.toggle('is-stack', useStack);
    ansEl.replaceChildren();
    fbEl.className = '';
    fbEl.textContent = '';

    const keyThMap = { A: 'ก', B: 'ข', C: 'ค', D: 'ง', E: 'จ' };
    const storageKey = `bioare_dq30_${data.date}_${data.quiz_id}`;
    let solved = false;

    const showWin = (ansKey, explanation) => {
      solved = true;
      ansEl.querySelectorAll('button').forEach((b) => {
        b.disabled = true;
        b.classList.remove('retry');
        if (b.dataset.key === ansKey) b.classList.add('correct');
      });
      qWrap.classList.add('won');
      fbEl.className = '';
      fbEl.innerHTML =
        `<span><strong>✦ เก่งมาก ตอบถูกแล้ว!</strong> ${explanation ? esc(explanation) : 'พรุ่งนี้กลับมาท้าประลองโจทย์ข้อใหม่กันต่อนะ'}</span>` +
        `<a class="dq30-more" href="./exam/index.html?exam=${encodeURIComponent(data.exam_id)}">ฝึกทำข้อสอบเพิ่ม →</a>`;
    };

    data.choices.forEach((ch, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.key = ch.key;
      const lbl = ch.label || keyThMap[ch.key] || String.fromCharCode(65 + idx);
      btn.innerHTML =
        `<span class="dq30-ch-k">${esc(lbl)}</span>` +
        `<span style="flex:1;min-width:0">${esc(ch.text)}${ch.img ? `<img class="dq30-ch-img" src="${esc(ch.img)}" referrerpolicy="no-referrer" alt="รูปตัวเลือก ${esc(lbl)}">` : ''}</span>`;
      btn.onclick = async () => {
        if (solved || btn.disabled) return;
        btn.disabled = true;
        fbEl.className = '';
        fbEl.textContent = 'กำลังตรวจคำตอบ…';
        try {
          const r = await fetch(`${apiBase}/api/exam/daily-quiz/check`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ quiz_id: data.quiz_id, answer: ch.key })
          });
          const res = await r.json().catch(() => ({}));
          if (res.correct) {
            try {
              localStorage.setItem(storageKey, JSON.stringify({ key: res.answer_key || ch.key, exp: res.explanation || '' }));
            } catch {}
            showWin(res.answer_key || ch.key, res.explanation || '');
          } else {
            btn.disabled = false;
            btn.classList.remove('retry');
            void btn.offsetWidth;
            btn.classList.add('retry');
            fbEl.className = 'is-retry';
            fbEl.textContent = 'ยังไม่ใช่นะ ลองวิเคราะห์โจทย์แล้วเลือกใหม่อีกครั้ง น้องไมโทเอาใจช่วย!';
          }
        } catch {
          btn.disabled = false;
          fbEl.className = 'is-retry';
          fbEl.textContent = 'ตรวจคำตอบไม่สำเร็จ กรุณาลองอีกครั้ง';
        }
      };
      ansEl.append(btn);
    });

    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
      if (saved && saved.key) showWin(saved.key, saved.exp || '');
    } catch {}
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(mountDailyQuiz, 60));
  } else {
    setTimeout(mountDailyQuiz, 60);
  }
})();
