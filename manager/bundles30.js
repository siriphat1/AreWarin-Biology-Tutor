/* ==========================================================================
   BioAre Course Bundle / Pack Builder (v30.38)
   Shared by Tutor Studio & Manager.
   Pick existing video courses, combine into a big Pack Course, and order them
   explicitly (1, 2, 3...) via ▲/▼ buttons or direct rank input.
   Auto-calculates total clips, total duration, original price & pack savings.
   ========================================================================== */
(() => {
  'use strict';

  const esc = (v) =>
    String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sb = () => window.AreWarinAPI?.sb;
  const fmtDur = (sec) => {
    const n = Number(sec || 0);
    if (!n) return '0 นาที';
    if (n >= 3600) {
      const h = Math.floor(n / 3600);
      const m = Math.floor((n % 3600) / 60);
      return `${h} ชม.${m ? ` ${m} น.` : ''}`;
    }
    if (n >= 60) return `${Math.floor(n / 60)} นาที`;
    return `${n} วินาที`;
  };
  const fmtMoney = (n) => Number(n || 0).toLocaleString('th-TH');

  function injectStyle() {
    if (document.getElementById('bd30Style')) return;
    const s = document.createElement('style');
    s.id = 'bd30Style';
    s.textContent = `
      .bd30-wrap{display:grid;gap:14px;font-family:'Anuphan','IBM Plex Sans Thai',sans-serif}
      .bd30-hero{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:18px 20px;border-radius:22px;background:linear-gradient(122deg,#4c35ad,#7355dc 62%,#977ef0);color:#fff;box-shadow:0 12px 26px -18px rgba(64,40,152,.5)}
      .bd30-hero small{display:block;font-size:11px;font-weight:700;letter-spacing:.1em;color:#e9e1ff;text-transform:uppercase}
      .bd30-hero h2{margin:3px 0 4px;font-size:21px;font-weight:800;color:#fff}
      .bd30-hero p{margin:0;font-size:13px;color:#efeaff}
      .bd30-add-btn{flex:none;padding:10px 16px;border-radius:14px;border:0;background:#fff;color:#4c2fa0;font:750 14px/1.3 'Anuphan',sans-serif;cursor:pointer;box-shadow:0 6px 16px -8px rgba(24,14,68,.45)}
      .bd30-add-btn:hover{background:#f5f1ff}
      .bd30-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(310px,1fr));gap:14px}
      .bd30-card{background:#fff;border:1px solid #e6dff7;border-radius:22px;padding:16px;display:grid;gap:11px;box-shadow:0 8px 22px -18px rgba(48,34,110,.2)}
      .bd30-card-head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}
      .bd30-card-head h3{margin:0;font-size:16px;font-weight:800;color:#221b3d;line-height:1.35}
      .bd30-pill{display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border-radius:999px;font-size:11.5px;font-weight:750;background:#ede9fe;color:#4c2fa0;white-space:nowrap}
      .bd30-pill.is-on{background:#ecfdf5;color:#047857;border:1px solid #a7f3d0}
      .bd30-pill.is-off{background:#f1f5f9;color:#64748b;border:1px solid #cbd5e1}
      .bd30-mini-list{display:grid;gap:5px;padding:10px;border-radius:14px;background:#faf8ff;border:1px solid #ece6fa}
      .bd30-mini-row{display:flex;align-items:center;gap:8px;font-size:12.5px;color:#3d3168}
      .bd30-num{width:22px;height:22px;border-radius:7px;flex:none;display:grid;place-items:center;background:#ede9fe;color:#4c2fa0;font:800 12px 'Anuphan',sans-serif}
      .bd30-stats{display:flex;flex-wrap:wrap;gap:6px;font-size:12px;color:#5e5485}
      .bd30-stats span{padding:3px 9px;border-radius:999px;background:#f8fafc;border:1px solid #e2e8f0}
      .bd30-price-row{display:flex;align-items:baseline;justify-content:space-between;gap:8px;padding-top:8px;border-top:1px dashed #e6dff7}
      .bd30-price-row strong{font-size:18px;font-weight:850;color:#4c2fa0}
      .bd30-price-row s{font-size:12.5px;color:#94a3b8;margin-left:6px}
      .bd30-acts{display:flex;flex-wrap:wrap;gap:6px}
      .bd30-btn{padding:7px 11px;border-radius:10px;border:1px solid #dfd7f5;background:#fff;color:#3d3168;font:650 12.5px/1.3 'Anuphan',sans-serif;cursor:pointer}
      .bd30-btn:hover{background:#f5f2ff;border-color:#c4b5fd}
      .bd30-btn.is-primary{background:#6848d6;color:#fff;border-color:#6848d6}
      .bd30-btn.is-danger{color:#be123c;border-color:#fecdd3;background:#fff5f6}
      .bd30-form{background:#fff;border:1px solid #e6dff7;border-radius:22px;padding:18px;display:grid;gap:14px}
      .bd30-grid2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
      .bd30-f{display:grid;gap:4px;font-size:13px;font-weight:700;color:#3d3168}
      .bd30-f input,.bd30-f select,.bd30-f textarea{width:100%;padding:9px 11px;border-radius:11px;border:1px solid #d9d0f2;background:#fff;color:#1f1838;font:500 14px/1.4 'IBM Plex Sans Thai','Anuphan',sans-serif;box-sizing:border-box}
      .bd30-f textarea{min-height:66px;resize:vertical}
      .bd30-builder{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:14px;align-items:start}
      .bd30-box{padding:14px;border-radius:18px;background:#faf8ff;border:1px solid #e6dff7;display:grid;gap:10px}
      .bd30-box h4{margin:0;font-size:14px;font-weight:800;color:#271e49;display:flex;align-items:center;justify-content:space-between;gap:6px}
      .bd30-pool{display:grid;gap:7px;max-height:360px;overflow-y:auto}
      .bd30-pool-item{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 11px;border-radius:13px;background:#fff;border:1px solid #e6dff7}
      .bd30-pool-item.is-picked{opacity:.55;background:#f8fafc}
      .bd30-pool-meta{min-width:0;flex:1}
      .bd30-pool-meta strong{display:block;font-size:13.5px;color:#1f1838;line-height:1.3}
      .bd30-pool-meta small{display:block;font-size:11.5px;color:#6c638c;margin-top:2px}
      .bd30-picked-list{display:grid;gap:8px}
      .bd30-picked-row{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:9px;align-items:center;padding:10px 11px;border-radius:14px;background:#fff;border:1px solid #d5c7fa;box-shadow:0 4px 12px -10px rgba(84,56,192,.3)}
      .bd30-rank-inp{width:42px;height:34px;border-radius:10px;border:1.5px solid #c4b5fd;background:#f5f2ff;color:#4c2fa0;font:800 14px 'Anuphan',sans-serif;text-align:center}
      .bd30-order-btns{display:flex;gap:4px;align-items:center}
      .bd30-order-btns button{width:30px;height:30px;border-radius:8px;border:1px solid #dfd7f5;background:#fff;color:#3d3168;font-weight:800;cursor:pointer;display:grid;place-items:center;padding:0}
      .bd30-order-btns button:hover:not(:disabled){background:#ede9fe;color:#4c2fa0}
      .bd30-order-btns button:disabled{opacity:.35;cursor:default}
      .bd30-order-btns button.is-rm{color:#be123c;border-color:#fecdd3;background:#fff5f6}
      .bd30-summary{display:flex;flex-wrap:wrap;gap:8px;padding:11px 13px;border-radius:14px;background:linear-gradient(135deg,#f3efff,#ecfdf5);border:1px solid #d8cdf9;font-size:12.5px;font-weight:700;color:#271e49}
      .bd30-toast{font-size:13px;font-weight:700;color:#047857;padding:8px 12px;border-radius:12px;background:#ecfdf5;border:1px solid #a7f3d0}
      .bd30-toast.is-err{color:#be123c;background:#fff1f2;border-color:#fecdd3}
      .bd30-toast:empty{display:none}
      .bd30-empty{padding:28px 16px;text-align:center;color:#6c638c;background:#faf8ff;border:1px dashed #d8cdf9;border-radius:18px;font-size:13.5px}
      @media(max-width:760px){
        .bd30-builder,.bd30-grid2{grid-template-columns:1fr}
        .bd30-hero{flex-direction:column;align-items:flex-start}
        .bd30-add-btn{width:100%}
      }
    `;
    document.head.append(s);
  }

  let dataState = null;
  let hostEl = null;
  let editingBundle = null;
  let pickedItems = []; // [{ childId, title, subject, tutorName, clipsCount, totalSeconds, price, customLabel }]
  let poolSearch = '';
  let toast = '';
  let toastErr = false;

  async function rpc(p) {
    const { data, error } = await sb().rpc('bioare_bundles_manage30', { p });
    if (error) {
      throw Error(
        /PGRST202|42883|bioare_bundles_manage30/i.test(error.message || error.code || '')
          ? 'ยังไม่ได้รันไฟล์ PATCH-30.38-COURSE-BUNDLES.sql ใน Supabase SQL Editor'
          : error.message
      );
    }
    return data;
  }

  function totalsOf(items) {
    return (items || []).reduce(
      (acc, x) => ({
        clips: acc.clips + Number(x.clipsCount || 0),
        sec: acc.sec + Number(x.totalSeconds || 0),
        origPrice: acc.origPrice + Number(x.price || 0)
      }),
      { clips: 0, sec: 0, origPrice: 0 }
    );
  }

  function openEditor(bundle = null) {
    editingBundle = bundle ? { ...bundle } : {};
    pickedItems = bundle && Array.isArray(bundle.items)
      ? bundle.items.map((x) => ({ ...x }))
      : [];
    poolSearch = '';
    toast = '';
    toastErr = false;
    render();
  }

  function moveItem(fromIdx, toIdx) {
    if (toIdx < 0 || toIdx >= pickedItems.length || fromIdx === toIdx) return;
    const [moved] = pickedItems.splice(fromIdx, 1);
    pickedItems.splice(toIdx, 0, moved);
    renderFormInner();
  }

  function renderFormInner() {
    const poolEl = hostEl.querySelector('#bd30PoolList');
    const pickedEl = hostEl.querySelector('#bd30PickedList');
    const sumEl = hostEl.querySelector('#bd30SummaryBar');
    if (!poolEl || !pickedEl || !sumEl) return;

    const avail = dataState?.availableCourses || [];
    const pickedSet = new Set(pickedItems.map((x) => x.childId));
    const q = poolSearch.trim().toLowerCase();
    const filtered = avail.filter((c) => !q || [c.title, c.subject, c.tutorName].join(' ').toLowerCase().includes(q));

    poolEl.innerHTML = filtered.length
      ? filtered
          .map((c) => {
            const added = pickedSet.has(c.id);
            return `
              <div class="bd30-pool-item ${added ? 'is-picked' : ''}">
                <div class="bd30-pool-meta">
                  <strong>${esc(c.title)}</strong>
                  <small>${esc(c.tutorName)} · ${esc(c.subject)} · ${c.clipsCount} บทเรียน · ${fmtDur(c.totalSeconds)} · ฿${fmtMoney(c.price)}</small>
                </div>
                <button type="button" class="bd30-btn ${added ? '' : 'is-primary'}" data-bd-add="${esc(c.id)}" ${added ? 'disabled' : ''}>${added ? 'เพิ่มแล้ว ✓' : '＋ ดึงเข้าแพค'}</button>
              </div>`;
          })
          .join('')
      : '<div class="bd30-empty" style="padding:18px">ยังไม่มีวิดีโอคอร์สย่อยที่ตรงคำค้นหา (สร้างวิดีโอคอร์สก่อนแล้วดึงมารวมแพคได้เลยครับ)</div>';

    pickedEl.innerHTML = pickedItems.length
      ? pickedItems
          .map(
            (it, idx) => `
          <div class="bd30-picked-row">
            <input type="number" class="bd30-rank-inp" min="1" max="${pickedItems.length}" value="${idx + 1}" data-bd-rank="${idx}" aria-label="ลำดับที่" title="พิมพ์เลขลำดับ 1–${pickedItems.length} เพื่อจัดเรียงทันที">
            <div class="bd30-pool-meta">
              <strong>${idx + 1}. ${esc(it.title)}</strong>
              <small>${esc(it.subject || '')} · ${it.clipsCount || 0} บทเรียน · ${fmtDur(it.totalSeconds)} · ปกติ ฿${fmtMoney(it.price)}</small>
              <input type="text" data-bd-label="${idx}" value="${esc(it.customLabel || '')}" placeholder="ตั้งชื่อหัวข้อในแพค (ไม่บังคับ · เช่น ปูพื้นฐานบทที่ 1)" style="margin-top:5px;padding:5px 8px;font-size:12px;border-radius:8px;border:1px solid #e2daf7;width:100%;box-sizing:border-box">
            </div>
            <div class="bd30-order-btns">
              <button type="button" data-bd-up="${idx}" ${idx === 0 ? 'disabled' : ''} title="เลื่อนขึ้น">▲</button>
              <button type="button" data-bd-down="${idx}" ${idx === pickedItems.length - 1 ? 'disabled' : ''} title="เลื่อนลง">▼</button>
              <button type="button" class="is-rm" data-bd-rm="${idx}" title="นำออกจากแพค">✕</button>
            </div>
          </div>`
          )
          .join('')
      : '<div class="bd30-empty" style="padding:20px">ยังไม่ได้เลือกคอร์สเข้าแพค — กดปุ่ม <b>“＋ ดึงเข้าแพค”</b> ทางซ้ายเพื่อเรียงเป็นลำดับ 1, 2, 3 ได้เลยครับ</div>';

    const t = totalsOf(pickedItems);
    const priceInp = hostEl.querySelector('#bd30Form input[name=price]');
    const curPrice = Number(priceInp?.value || 0);
    const saveAmt = t.origPrice > curPrice && curPrice > 0 ? t.origPrice - curPrice : 0;
    const savePct = saveAmt > 0 ? Math.round((saveAmt * 100) / t.origPrice) : 0;
    sumEl.innerHTML = `
      <span>📦 รวม ${pickedItems.length} คอร์สย่อย</span>
      <span>🎬 ${t.clips} บทเรียน</span>
      <span>⏱ รวมอัตโนมัติ ${fmtDur(t.sec)}</span>
      <span>💰 มูลค่าแยก ฿${fmtMoney(t.origPrice)}</span>
      ${saveAmt > 0 ? `<span style="color:#047857">✨ ประหยัด ฿${fmtMoney(saveAmt)} (-${savePct}%)</span>` : ''}
    `;

    poolEl.querySelectorAll('[data-bd-add]').forEach((b) => {
      b.onclick = () => {
        const c = avail.find((x) => x.id === b.dataset.bdAdd);
        if (!c || pickedItems.some((x) => x.childId === c.id)) return;
        pickedItems.push({
          childId: c.id,
          title: c.title,
          subject: c.subject,
          tutorName: c.tutorName,
          clipsCount: c.clipsCount,
          totalSeconds: c.totalSeconds,
          price: c.price,
          customLabel: ''
        });
        if (priceInp && (!priceInp.value || Number(priceInp.value) <= 0)) {
          const sumP = totalsOf(pickedItems).origPrice;
          if (sumP > 0) priceInp.value = String(Math.round(sumP * 0.85));
        }
        renderFormInner();
      };
    });
    pickedEl.querySelectorAll('[data-bd-up]').forEach((b) => {
      b.onclick = () => moveItem(Number(b.dataset.bdUp), Number(b.dataset.bdUp) - 1);
    });
    pickedEl.querySelectorAll('[data-bd-down]').forEach((b) => {
      b.onclick = () => moveItem(Number(b.dataset.bdDown), Number(b.dataset.bdDown) + 1);
    });
    pickedEl.querySelectorAll('[data-bd-rm]').forEach((b) => {
      b.onclick = () => {
        pickedItems.splice(Number(b.dataset.bdRm), 1);
        renderFormInner();
      };
    });
    pickedEl.querySelectorAll('[data-bd-rank]').forEach((inp) => {
      inp.onchange = () => {
        const from = Number(inp.dataset.bdRank);
        const target = Math.max(1, Math.min(pickedItems.length, Number(inp.value) || 1)) - 1;
        moveItem(from, target);
      };
    });
    pickedEl.querySelectorAll('[data-bd-label]').forEach((inp) => {
      inp.oninput = () => {
        const idx = Number(inp.dataset.bdLabel);
        if (pickedItems[idx]) pickedItems[idx].customLabel = inp.value;
      };
    });
  }

  function renderForm() {
    const b = editingBundle || {};
    const isMgr = !!dataState?.manager;
    const teachers = dataState?.teachers || [];
    const curTutor = b.tutor || dataState?.self || teachers[0]?.id || '';

    hostEl.innerHTML = `
      <div class="bd30-wrap">
        <form class="bd30-form" id="bd30Form">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
            <h3 style="margin:0;font-size:17px;color:#271e49">${b.id ? '✏️ แก้ไขคอร์สแพครวม' : '📦 สร้างคอร์สแพครวมใหม่'}</h3>
            <button type="button" class="bd30-btn" id="bd30Cancel">← กลับไปรายการแพครวม</button>
          </div>

          <div class="bd30-grid2">
            <label class="bd30-f">ชื่อคอร์สแพครวม *
              <input name="title" required maxlength="180" value="${esc(b.title || '')}" placeholder="เช่น แพคเหมาชีววิทยา ม.ปลาย ครบทุกบท (A-Level + NETSAT)">
            </label>
            <label class="bd30-f">หมวดวิชา *
              <input name="subject" required maxlength="90" value="${esc(b.subject || '')}" placeholder="เช่น ชีววิทยา / ฟิสิกส์ / วิทยาศาสตร์">
            </label>
          </div>

          ${isMgr ? `<label class="bd30-f">ผู้สอนเจ้าของแพค
            <select name="tutor">${teachers.map((t) => `<option value="${esc(t.id)}" ${t.id === curTutor ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select>
          </label>` : ''}

          <div class="bd30-builder">
            <div class="bd30-box">
              <h4>📚 1. เลือกคอร์สที่มีในระบบ <span>${(dataState?.availableCourses || []).length} คอร์ส</span></h4>
              <input type="search" id="bd30PoolSearch" value="${esc(poolSearch)}" placeholder="ค้นหาคอร์สวิดีโอที่จะดึงเข้าแพค…" style="width:100%;padding:8px 10px;border-radius:10px;border:1px solid #d9d0f2;font:500 13.5px 'IBM Plex Sans Thai',sans-serif;box-sizing:border-box">
              <div class="bd30-pool" id="bd30PoolList"></div>
            </div>
            <div class="bd30-box">
              <h4>🔢 2. คอร์สในแพคนี้ (จัดเรียง 1, 2, 3…)</h4>
              <div class="bd30-picked-list" id="bd30PickedList"></div>
            </div>
          </div>

          <div class="bd30-summary" id="bd30SummaryBar"></div>

          <div class="bd30-grid2">
            <label class="bd30-f">ราคาแพครวม (บาท) *
              <input name="price" type="number" min="1" step="1" required value="${esc(b.price || '')}" placeholder="เช่น 2990">
            </label>
            <label class="bd30-f">อายุคอร์สแพครวม (วันนับจากวันสมัคร) *
              <input name="days" type="number" min="1" max="3650" required value="${esc(b.days || 365)}">
            </label>
          </div>

          <div class="bd30-grid2">
            <label class="bd30-f">ลิงก์ภาพปกแพครวม (Google Drive หรือ https://)
              <input name="cover" type="url" value="${esc(b.cover || '')}" placeholder="https://drive.google.com/file/d/.../view">
            </label>
            <label class="bd30-f">เหมาะสำหรับ / ระดับชั้น
              <input name="target" maxlength="180" value="${esc(b.target || '')}" placeholder="เช่น ม.4–ม.6 · เตรียมสอบ A-Level ครบทุกบท">
            </label>
          </div>

          <label class="bd30-f">คำอธิบายสั้น (แสดงบนการ์ดหน้าแรก)
            <textarea name="about" placeholder="รวมทุกคอร์สสำคัญ เรียงลำดับการเรียนตั้งแต่ปูพื้นฐานจนตะลุยโจทย์">${esc(b.about || '')}</textarea>
          </label>
          <label class="bd30-f">รายละเอียดคอร์สแพครวมฉบับเต็ม
            <textarea name="fullDesc" placeholder="อธิบายความคุ้มค่า ลำดับการเรียน และสิ่งที่นักเรียนจะได้รับ">${esc(b.fullDesc || '')}</textarea>
          </label>

          <label style="display:flex;align-items:center;gap:8px;font-size:13.5px;font-weight:700;color:#3d3168;cursor:pointer">
            <input type="checkbox" name="active" ${b.active !== false ? 'checked' : ''} style="width:17px;height:17px;accent-color:#6848d6">
            <span>เปิดรับสมัครแพครวมนี้บนหน้าเว็บทันที</span>
          </label>

          <div class="bd30-toast" id="bd30FormMsg" role="status"></div>

          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="submit" class="bd30-btn is-primary" style="flex:1;padding:11px">💾 บันทึกคอร์สแพครวม</button>
            <button type="button" class="bd30-btn" id="bd30PreviewBtn">👁 ดูตัวอย่างหน้ารายละเอียด</button>
          </div>
        </form>
      </div>
    `;

    renderFormInner();
    hostEl.querySelector('#bd30Cancel').onclick = () => { editingBundle = null; render(); };
    hostEl.querySelector('#bd30PoolSearch').oninput = (e) => { poolSearch = e.target.value; renderFormInner(); };
    hostEl.querySelector('#bd30Form input[name=price]').oninput = () => renderFormInner();

    hostEl.querySelector('#bd30PreviewBtn').onclick = () => {
      const fd = new FormData(hostEl.querySelector('#bd30Form'));
      const t = totalsOf(pickedItems);
      const tObj = teachers.find((x) => x.id === (fd.get('tutor') || curTutor)) || teachers[0];
      window.BioCards30?.openDetail?.({
        kind: 'video',
        is_bundle: true,
        bundle_count: pickedItems.length,
        bundle_items: pickedItems.map((x, idx) => ({
          sort_order: idx + 1,
          title: x.customLabel || x.title,
          clips_count: x.clipsCount,
          total_seconds: x.totalSeconds
        })),
        title: String(fd.get('title') || 'ตัวอย่างคอร์สแพครวม').trim(),
        subject: String(fd.get('subject') || 'แพครวม').trim(),
        teacher: tObj?.name || 'BioAre',
        teacher_full: tObj?.full || '',
        teacher_image: tObj?.imageUrl || '',
        cover: String(fd.get('cover') || '').trim(),
        target: String(fd.get('target') || '').trim(),
        about: String(fd.get('about') || '').trim(),
        full_desc: String(fd.get('fullDesc') || '').trim(),
        price: Number(fd.get('price') || 0),
        days: Number(fd.get('days') || 365),
        clips_count: t.clips,
        total_seconds: t.sec
      }, { root: '../', preview: true });
    };

    hostEl.querySelector('#bd30Form').onsubmit = async (e) => {
      e.preventDefault();
      const form = e.currentTarget;
      const msgEl = hostEl.querySelector('#bd30FormMsg');
      const btn = form.querySelector('button[type=submit]');
      if (!pickedItems.length) {
        msgEl.className = 'bd30-toast is-err';
        msgEl.textContent = 'กรุณาเลือกคอร์สย่อยอย่างน้อย 1 คอร์สเข้ามาในแพครวมก่อนบันทึก';
        return;
      }
      const fd = new FormData(form);
      btn.disabled = true;
      msgEl.className = 'bd30-toast';
      msgEl.textContent = 'กำลังบันทึกคอร์สแพครวม…';
      try {
        await rpc({
          op: 'save',
          id: b.id || '',
          tutor: String(fd.get('tutor') || curTutor),
          title: String(fd.get('title') || '').trim(),
          subject: String(fd.get('subject') || '').trim(),
          about: String(fd.get('about') || '').trim(),
          fullDesc: String(fd.get('fullDesc') || '').trim(),
          target: String(fd.get('target') || '').trim(),
          cover: String(fd.get('cover') || '').trim(),
          price: Number(fd.get('price') || 0),
          days: Number(fd.get('days') || 365),
          active: form.querySelector('input[name=active]').checked,
          items: pickedItems.map((x, idx) => ({
            childId: x.childId,
            sortOrder: idx + 1,
            customLabel: x.customLabel || ''
          }))
        });
        editingBundle = null;
        toast = '✓ บันทึกคอร์สแพครวมและลำดับ 1, 2, 3 เรียบร้อยแล้ว';
        toastErr = false;
        await refresh();
      } catch (err) {
        msgEl.className = 'bd30-toast is-err';
        msgEl.textContent = err?.message || 'บันทึกไม่สำเร็จ';
        btn.disabled = false;
      }
    };
  }

  function render() {
    if (!hostEl) return;
    injectStyle();
    if (editingBundle) return renderForm();

    const bundles = dataState?.bundles || [];
    const availCount = (dataState?.availableCourses || []).length;

    const cardsHtml = bundles.length
      ? `<div class="bd30-cards">${bundles
          .map((b) => {
            const t = totalsOf(b.items);
            const saveAmt = t.origPrice > Number(b.price || 0) ? t.origPrice - Number(b.price || 0) : 0;
            return `
              <article class="bd30-card">
                <div class="bd30-card-head">
                  <div>
                    <span class="bd30-pill" style="margin-bottom:5px">📦 แพครวม ${(b.items || []).length} คอร์ส</span>
                    <h3>${esc(b.title)}</h3>
                  </div>
                  <span class="bd30-pill ${b.active ? 'is-on' : 'is-off'}">${b.active ? 'เปิดรับสมัคร' : 'ปิดรับ / ร่าง'}</span>
                </div>
                <div class="bd30-mini-list">
                  ${(b.items || [])
                    .map(
                      (it, i) => `
                    <div class="bd30-mini-row">
                      <span class="bd30-num">${i + 1}</span>
                      <span style="min-width:0;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><b>${esc(it.customLabel || it.title)}</b></span>
                      <small style="color:#6c638c;flex:none">${it.clipsCount || 0} บท</small>
                    </div>`
                    )
                    .join('')}
                </div>
                <div class="bd30-stats">
                  <span>👨‍🏫 ${esc(b.tutorName)}</span>
                  <span>🎬 รวม ${t.clips} บทเรียน</span>
                  <span>⏱ รวม ${fmtDur(t.sec)}</span>
                  <span>⏳ อายุ ${b.days} วัน</span>
                </div>
                <div class="bd30-price-row">
                  <div>
                    <strong>฿${fmtMoney(b.price)}</strong>
                    ${saveAmt > 0 ? `<s>฿${fmtMoney(t.origPrice)}</s>` : ''}
                  </div>
                  ${saveAmt > 0 ? `<span class="bd30-pill is-on">ประหยัด ฿${fmtMoney(saveAmt)}</span>` : ''}
                </div>
                <div class="bd30-acts">
                  <button type="button" class="bd30-btn" data-bd-act="preview" data-id="${esc(b.id)}">ดูตัวอย่าง</button>
                  <button type="button" class="bd30-btn is-primary" data-bd-act="edit" data-id="${esc(b.id)}">จัดลำดับ / แก้ไข</button>
                  <button type="button" class="bd30-btn" data-bd-act="toggle" data-id="${esc(b.id)}">${b.active ? 'ปิดรับ' : 'เปิดรับ'}</button>
                  <button type="button" class="bd30-btn is-danger" data-bd-act="delete" data-id="${esc(b.id)}">🗑️ ลบ</button>
                </div>
              </article>`;
          })
          .join('')}</div>`
      : `<div class="bd30-empty">ยังไม่มีคอร์สแพครวม — คุณมีวิดีโอคอร์สพร้อมดึงมารวมแพคทั้งหมด <b>${availCount} คอร์ส</b> กด “＋ สร้างคอร์สแพครวม” เพื่อจัดลำดับ 1, 2, 3 ได้เลยครับ</div>`;

    hostEl.innerHTML = `
      <div class="bd30-wrap">
        <div class="bd30-hero">
          <div>
            <small>BIOARE &nbsp;/&nbsp; COURSE PACK BUILDER</small>
            <h2>📦 จัดคอร์สแพครวม (Bundle)</h2>
            <p>ดึงคอร์สวิดีโอที่มีอยู่แล้วมารวมเป็นคอร์สใหญ่ จัดเรียงลำดับ 1, 2, 3 ได้อิสระ คำนวณบทเรียนและเวลารวมอัตโนมัติ</p>
          </div>
          <button type="button" class="bd30-add-btn" id="bd30CreateBtn">＋ สร้างคอร์สแพครวม</button>
        </div>

        <div class="bd30-toast ${toastErr ? 'is-err' : ''}" role="status">${esc(toast)}</div>

        ${cardsHtml}
      </div>
    `;

    hostEl.querySelector('#bd30CreateBtn').onclick = () => openEditor(null);
    hostEl.querySelectorAll('[data-bd-act]').forEach((btn) => {
      btn.onclick = async () => {
        const id = btn.dataset.id;
        const act = btn.dataset.bdAct;
        const b = bundles.find((x) => x.id === id);
        if (!b) return;
        if (act === 'edit') return openEditor(b);
        if (act === 'preview') {
          const t = totalsOf(b.items);
          window.BioCards30?.openDetail?.({
            kind: 'video',
            is_bundle: true,
            bundle_count: (b.items || []).length,
            bundle_items: (b.items || []).map((x, idx) => ({
              sort_order: idx + 1,
              title: x.customLabel || x.title,
              clips_count: x.clipsCount,
              total_seconds: x.totalSeconds
            })),
            title: b.title,
            subject: b.subject,
            teacher: b.tutorName,
            teacher_image: b.tutorImage,
            cover: b.cover,
            target: b.target,
            about: b.about,
            full_desc: b.fullDesc,
            price: b.price,
            days: b.days,
            clips_count: t.clips,
            total_seconds: t.sec
          }, { root: '../', preview: true });
          return;
        }
        if (act === 'toggle') {
          try {
            const r = await rpc({ op: 'toggle', id });
            toast = r?.active ? 'เปิดรับสมัครแพครวมแล้ว ✓' : 'ปิดรับสมัครแพครวมชั่วคราวแล้ว';
            toastErr = false;
            await refresh();
          } catch (err) { toast = err.message; toastErr = true; render(); }
          return;
        }
        if (act === 'delete') {
          if (!confirm(`ยืนยันลบคอร์สแพครวม "${b.title}"?\n(คอร์สย่อยข้างในจะยังคงอยู่ครบ ไม่ถูกลบ)`)) return;
          try {
            await rpc({ op: 'delete', id });
            toast = 'ลบคอร์สแพครวมเรียบร้อยแล้ว (คอร์สย่อยทั้งหมดยังคงอยู่)';
            toastErr = false;
            await refresh();
          } catch (err) { toast = err.message; toastErr = true; render(); }
        }
      };
    });
  }

  async function refresh() {
    if (!hostEl) return;
    try {
      dataState = await rpc({ op: 'list' });
      render();
    } catch (err) {
      injectStyle();
      hostEl.innerHTML = `<div class="bd30-wrap"><div class="bd30-toast is-err" role="status">${esc(err?.message || 'โหลดระบบจัดแพครวมไม่สำเร็จ')}</div></div>`;
    }
  }

  async function mount(el) {
    hostEl = el;
    editingBundle = null;
    if (!hostEl) return;
    injectStyle();
    hostEl.innerHTML = '<div class="bd30-empty">กำลังโหลดระบบจัดคอร์สแพครวม…</div>';
    await refresh();
  }

  window.BioBundles30 = { mount, refresh };
})();
