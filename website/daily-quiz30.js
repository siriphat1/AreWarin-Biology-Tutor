/* ==========================================================================
   BioAre Daily Bio Quiz (v30.56)
   Pulls 1 unique daily MCQ directly from the live BioAre Exam Bank (Google Sheet
   via Cloudflare Exam API) — zero repeats across all questions in the bank!
   ========================================================================== */
(() => {
  'use strict';

  const esc = (v) =>
    String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function fmtThaiDate(iso) {
    try {
      return new Date(iso + 'T12:00:00+07:00').toLocaleDateString('th-TH', {
        day: 'numeric',
        month: 'short',
        year: '2-digit',
        timeZone: 'Asia/Bangkok'
      });
    } catch {
      return iso || '';
    }
  }

  function injectStyle() {
    if (document.getElementById('dq30Style')) return;
    const s = document.createElement('style');
    s.id = 'dq30Style';
    s.textContent = `
      #quiz .dq30-meta{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin:8px 0 6px}
      #quiz .dq30-pill{display:inline-flex;align-items:center;gap:5px;padding:3.5px 10px;border-radius:999px;font:700 12px/1.25 'Anuphan','IBM Plex Sans Thai',sans-serif;background:#f2edff;color:#5231bc;border:1px solid #e2daf9}
      #quiz .dq30-pill.is-soft{background:#fff;color:#62578a;border-color:#e9e3fa}
      #quiz #question{white-space:pre-line;font-size:clamp(17px,2.1vw,21px);line-height:1.58;margin:8px 0 12px}
      #quiz .dq30-qimg{display:block;max-width:100%;max-height:290px;object-fit:contain;margin:0 0 14px;border-radius:16px;border:1px solid #e7e0fa;background:#fff;padding:6px;box-shadow:0 8px 20px -16px rgba(56,34,132,.3)}
      #quiz #answers{display:grid;gap:8px}
      #quiz #answers button{display:flex;align-items:flex-start;gap:10px;text-align:left;line-height:1.5;white-space:normal}
      #quiz .dq30-ch-k{display:inline-grid;place-items:center;width:26px;height:26px;border-radius:50%;background:#efeafd;color:#4f2eb8;font:800 12.5px/1 'Anuphan',sans-serif;flex:none;margin-top:1px}
      #quiz #answers button.correct .dq30-ch-k{background:#059669;color:#fff}
      #quiz .dq30-ch-img{display:block;max-width:100%;max-height:150px;margin-top:6px;border-radius:10px;border:1px solid #e8e1fa}
      #quiz .dq30-cta-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:10px}
      #quiz .dq30-exam-link{display:inline-flex;align-items:center;gap:6px;padding:8px 14px;border-radius:12px;background:linear-gradient(120deg,#7c5ae8,#5635c4);color:#fff;font:750 13px/1.2 'Anuphan',sans-serif;text-decoration:none;box-shadow:0 8px 18px -12px rgba(86,53,196,.7)}
      #quiz .dq30-exam-link:hover{filter:brightness(1.06)}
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
      if (!res.ok) return; // keep dream.js fallback seamlessly
      data = await res.json();
      if (!data?.ok || !data?.question || !Array.isArray(data.choices) || data.choices.length < 2) return;
    } catch {
      return; // offline fallback
    }

    injectStyle();
    qWrap.classList.remove('won');

    // Insert clean date + source exam pill row right above #question
    let metaEl = document.getElementById('dq30Meta');
    if (!metaEl) {
      metaEl = document.createElement('div');
      metaEl.id = 'dq30Meta';
      metaEl.className = 'dq30-meta';
      qEl.before(metaEl);
    }
    const tagParts = [data.exam_type, data.exam_year].filter(Boolean).join(' ');
    metaEl.innerHTML =
      `<span class="dq30-pill">📅 ${esc(fmtThaiDate(data.date))} · ข้อที่ ${data.day_no}/${data.pool_size}</span>` +
      `<span class="dq30-pill is-soft">📘 ${esc(data.exam_title)}${tagParts ? ' · ' + esc(tagParts) : ''}</span>`;

    qEl.textContent = data.question;

    // Optional question image (with Google Drive no-referrer + thumbnail fallback)
    document.getElementById('dq30QImg')?.remove();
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

    ansEl.replaceChildren();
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
      fbEl.innerHTML =
        `<div><strong>✦ เก่งมาก ตอบถูกแล้ว!</strong> ${explanation ? esc(explanation) : 'พรุ่งนี้กลับมาเจอกับโจทย์ข้อใหม่ไม่ซ้ำเดิมได้เลยนะ'}</div>` +
        `<div class="dq30-cta-row"><a class="dq30-exam-link" href="./exam/index.html?exam=${encodeURIComponent(data.exam_id)}">📝 ทำข้อสอบชุดเต็มเรื่องนี้ (${esc(data.exam_title)}) →</a></div>`;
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
            btn.classList.add('retry');
            fbEl.textContent = 'ยังไม่ใช่นะ ลองวิเคราะห์โจทย์แล้วเลือกใหม่อีกครั้ง น้องไมโทเอาใจช่วย!';
          }
        } catch {
          btn.disabled = false;
          fbEl.textContent = 'ตรวจคำตอบไม่สำเร็จ กรุณาลองอีกครั้ง';
        }
      };
      ansEl.append(btn);
    });

    // Restore solved state if user already answered today's question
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
