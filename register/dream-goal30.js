/* ============================================================================
   BioAre Student Portal · Dream University & Faculty Goal Picker (v30.138)
   - Displays real Thai University Logo + Dream Faculty inside #goalAction
   - Two-way synced with BioAre ePort Prepare via Supabase user_metadata & bioare_plan16
   ============================================================================ */
(() => {
  'use strict';

  const esc = (v) =>
    String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const sb = () => window.AreWarinAPI?.sb || null;
  const LOCAL_PREFIX = 'bioare_dream_goal_v1_';

  const UNI_DIRECTORY = [
    { name: 'จุฬาลงกรณ์มหาวิทยาลัย', short: 'จุฬาฯ', abbr: 'CU', rx: /จุฬา|chula|\bcu\b/i, logo: '../website/uni-logos/cu.svg' },
    { name: 'มหาวิทยาลัยมหิดล', short: 'มหิดล', abbr: 'MU', rx: /มหิดล|ศิริราช|รามา|mahidol/i, logo: '../website/uni-logos/mu.svg' },
    { name: 'มหาวิทยาลัยขอนแก่น', short: 'มข.', abbr: 'KKU', rx: /ขอนแก่น|kku/i, logo: '../website/uni-logos/kku.svg' },
    { name: 'มหาวิทยาลัยเชียงใหม่', short: 'มช.', abbr: 'CMU', rx: /เชียงใหม่|cmu/i, logo: '../website/uni-logos/cmu.svg' },
    { name: 'มหาวิทยาลัยธรรมศาสตร์', short: 'มธ.', abbr: 'TU', rx: /ธรรมศาสตร์|thammasat|\btu\b/i, logo: '../website/uni-logos/tu.svg' },
    { name: 'มหาวิทยาลัยเกษตรศาสตร์', short: 'มก.', abbr: 'KU', rx: /เกษตร|kasetsart|\bku\b/i, logo: '../website/uni-logos/ku.png' },
    { name: 'มหาวิทยาลัยศรีนครินทรวิโรฒ', short: 'มศว', abbr: 'SWU', rx: /ศรีนครินทร|มศว|swu/i, logo: '../website/uni-logos/swu.svg' },
    { name: 'สจล. (ลาดกระบัง)', short: 'สจล.', abbr: 'KMITL', rx: /ลาดกระบัง|สจล|kmitl/i, logo: '../website/uni-logos/kmitl.svg' },
    { name: 'มจธ. (บางมด)', short: 'มจธ.', abbr: 'KMUTT', rx: /บางมด|มจธ|ธนบุรี|kmutt/i, logo: '' },
    { name: 'มจพ. (พระนครเหนือ)', short: 'มจพ.', abbr: 'KMUTNB', rx: /พระนครเหนือ|มจพ|kmutnb/i, logo: '../website/uni-logos/kmutnb.png' },
    { name: 'มหาวิทยาลัยสงขลานครินทร์', short: 'ม.อ.', abbr: 'PSU', rx: /สงขลา|ม\.อ\.|psu/i, logo: '../website/uni-logos/psu.svg' },
    { name: 'มหาวิทยาลัยนเรศวร', short: 'มน.', abbr: 'NU', rx: /นเรศวร|มน\.|naresuan/i, logo: '../website/uni-logos/nu.png' },
    { name: 'มหาวิทยาลัยศิลปากร', short: 'ศิลปากร', abbr: 'SU', rx: /ศิลปากร|silpakorn/i, logo: '../website/uni-logos/su.svg' },
    { name: 'มหาวิทยาลัยมหาสารคาม', short: 'มมส.', abbr: 'MSU', rx: /สารคาม|มมส|msu/i, logo: '../website/uni-logos/msu.svg' }
  ];

  const FACULTIES = [
    'คณะแพทยศาสตร์',
    'คณะทันตแพทยศาสตร์',
    'คณะเภสัชศาสตร์',
    'คณะสัตวแพทยศาสตร์',
    'คณะวิทยาศาสตร์',
    'คณะสหเวชศาสตร์ / เทคนิคการแพทย์',
    'คณะพยาบาลศาสตร์',
    'คณะวิศวกรรมศาสตร์'
  ];

  function resolveUni(name) {
    const s = String(name || '').trim();
    if (!s) return null;
    const found = UNI_DIRECTORY.find((u) => u.rx.test(s));
    if (found) return found;
    return { name: s, short: s.replace(/^มหาวิทยาลัย/, 'ม.'), abbr: s.replace(/^มหาวิทยาลัย/, '').slice(0, 3) || 'UNI', logo: '' };
  }

  function renderUniLogo(name, cls = '') {
    const u = resolveUni(name);
    if (!u) return '';
    if (u.logo) {
      return `<span class="dg30-uni-emblem ${cls}"><img src="${esc(u.logo)}" alt="${esc(u.short)}" onerror="this.parentNode.innerHTML='<span class=dg30-uni-mono>${esc(u.abbr)}</span>'" /></span>`;
    }
    return `<span class="dg30-uni-emblem ${cls}"><span class="dg30-uni-mono">${esc(u.abbr)}</span></span>`;
  }

  function parseLegacyGoalText(raw) {
    const txt = String(raw || '').replace(/[✏️✎]/g, '').trim();
    if (!txt || /เพิ่มคณะที่ใฝ่ฝัน|ตั้งเป้าหมาย/.test(txt)) return { university: '', faculty: '', major: '' };
    const parts = txt.split(/\s*[·|•–-]\s*/).map((s) => s.trim()).filter(Boolean);
    let university = '';
    let faculty = '';
    for (const part of parts) {
      if (!university && UNI_DIRECTORY.some((u) => u.rx.test(part))) {
        university = resolveUni(part)?.name || part;
      } else if (!faculty) {
        faculty = part;
      }
    }
    if (!faculty && !university) faculty = txt;
    return { university, faculty, major: '' };
  }

  function formatGoalLabel(g) {
    const f = String(g?.faculty || '').trim();
    const u = resolveUni(g?.university);
    if (f && u) return `${f} · ${u.short}`;
    if (f) return f;
    if (u) return u.name;
    return '';
  }

  let currentUserId = '';
  let currentGoal = { university: '', faculty: '', major: '' };
  let dlgEl = null;
  let origPlannerClick = null;
  let goalObs = null;
  let signedLoaded = false;

  function readLocalGoal(uid) {
    if (!uid) return null;
    try {
      const raw = JSON.parse(localStorage.getItem(LOCAL_PREFIX + uid) || 'null');
      if (raw && (raw.faculty || raw.university)) return raw;
    } catch {}
    return null;
  }

  function writeLocalGoal(uid, obj) {
    if (!uid) return;
    try { localStorage.setItem(LOCAL_PREFIX + uid, JSON.stringify(obj)); } catch {}
  }

  async function loadUserGoal() {
    try {
      const client = sb();
      if (!client?.auth?.getSession) return;
      const { data } = await client.auth.getSession();
      const user = data?.session?.user;
      if (!user?.id) return;
      currentUserId = user.id;
      const meta = user.user_metadata?.bioare_dream_goal;
      const loc = readLocalGoal(user.id);
      if (meta && (meta.faculty || meta.university)) {
        const metaTs = Date.parse(meta.updated_at || '') || 0;
        const locTs = Date.parse(loc?.updated_at || '') || 0;
        currentGoal = loc && locTs > metaTs ? loc : meta;
        writeLocalGoal(user.id, currentGoal);
      } else if (loc) {
        currentGoal = loc;
      } else {
        const existingBtn = document.querySelector('#goalAction button');
        if (existingBtn && !existingBtn.dataset.dg30) {
          const parsed = parseLegacyGoalText(existingBtn.textContent);
          if (parsed.faculty || parsed.university) currentGoal = parsed;
        }
      }
      renderGoalPill();
    } catch {}
  }

  async function persistGoal(nextGoal) {
    const clean = {
      university: String(nextGoal.university || '').trim(),
      university_short: resolveUni(nextGoal.university)?.short || '',
      faculty: String(nextGoal.faculty || '').trim(),
      major: String(nextGoal.major || '').trim(),
      label: formatGoalLabel(nextGoal),
      updated_at: new Date().toISOString(),
      source: 'register'
    };
    currentGoal = clean;
    if (currentUserId) writeLocalGoal(currentUserId, clean);
    renderGoalPill();

    const client = sb();
    if (client) {
      const tasks = [];
      if (client.auth?.updateUser) {
        tasks.push(
          client.auth
            .updateUser({
              data: {
                bioare_dream_goal: clean,
                dream_faculty: clean.faculty,
                dream_university: clean.university
              }
            })
            .catch(() => {})
        );
      }
      if (client.rpc) {
        tasks.push(
          client.rpc('bioare_plan16', { p_goal: clean.label || null, p_exams: null }).then(() => {}, () => {})
        );
      }
      await Promise.all(tasks);
    }
  }

  function renderGoalPill() {
    const host = document.getElementById('goalAction');
    if (!host) return;
    const origBtn = host.querySelector('button:not([data-dg30])');
    if (origBtn) {
      if (typeof origBtn.onclick === 'function') origPlannerClick = origBtn.onclick;
      if (!currentGoal.faculty && !currentGoal.university) {
        const parsed = parseLegacyGoalText(origBtn.textContent);
        if (parsed.faculty || parsed.university) currentGoal = parsed;
      }
    }

    const f = String(currentGoal.faculty || '').trim();
    const u = resolveUni(currentGoal.university);
    const hasAny = Boolean(f || u);
    const renderKey = `${u?.name || ''}|${f}`;
    const existingOwn = host.children.length === 1 && host.firstElementChild?.dataset?.dg30 === '1' ? host.firstElementChild : null;
    if (existingOwn && existingOwn.dataset.dg30Key === renderKey) return;

    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'profile-goal dg30-goal-pill' + (u ? ' has-uni' : '');
    b.dataset.dg30 = '1';
    b.dataset.dg30Key = renderKey;
    b.setAttribute('aria-label', hasAny ? `แก้ไขเป้าหมาย ${formatGoalLabel(currentGoal)}` : 'เลือกคณะและมหาวิทยาลัยที่ใฝ่ฝัน');
    if (u) {
      b.innerHTML =
        `${renderUniLogo(u.name, 'is-pill')}` +
        `<span class="dg30-pill-txt"><b>${esc(f || 'เลือกคณะ')}</b><small>${esc(u.short)}</small></span>` +
        `<i class="fa-solid fa-pen dg30-pill-edit" aria-hidden="true"></i>`;
    } else if (f) {
      b.innerHTML =
        `<i class="fa-solid fa-bullseye" aria-hidden="true"></i>` +
        `<span class="dg30-pill-txt"><b>${esc(f)}</b><small>เลือกมหาลัย</small></span>` +
        `<i class="fa-solid fa-pen dg30-pill-edit" aria-hidden="true"></i>`;
    } else {
      b.innerHTML =
        `<i class="fa-solid fa-bullseye" aria-hidden="true"></i>` +
        `<span>เลือกคณะ &amp; มหาลัยที่ใฝ่ฝัน</span>` +
        `<i class="fa-solid fa-plus" aria-hidden="true"></i>`;
    }
    b.onclick = () => openGoalModal();

    if (goalObs) goalObs.disconnect();
    try {
      host.replaceChildren(b);
    } finally {
      if (goalObs) {
        goalObs.takeRecords();
        goalObs.observe(host, { childList: true });
      }
    }
  }

  function ensureDialog() {
    if (dlgEl) return dlgEl;
    dlgEl = document.createElement('dialog');
    dlgEl.className = 'dg30-dlg';
    dlgEl.setAttribute('aria-label', 'เลือกคณะและมหาวิทยาลัยที่ใฝ่ฝัน');
    dlgEl.addEventListener('click', (e) => { if (e.target === dlgEl) dlgEl.close(); });
    document.body.appendChild(dlgEl);
    return dlgEl;
  }

  function openGoalModal() {
    const d = ensureDialog();
    let draftUni = currentGoal.university || '';
    let draftFac = currentGoal.faculty || '';
    let draftMaj = currentGoal.major || '';
    let saving = false;

    const draw = () => {
      const uMeta = resolveUni(draftUni);
      const previewLabel = formatGoalLabel({ university: draftUni, faculty: draftFac }) || 'ยังไม่ได้เลือกเป้าหมาย';
      d.innerHTML = `
        <div class="dg30-in">
          <div class="dg30-head">
            <div class="dg30-head-l">
              <img src="../website/assets/welcome.webp" alt="น้อง Mito" />
              <div>
                <h3>เป้าหมายคณะ &amp; มหาลัยที่ใฝ่ฝัน</h3>
                <small>ลิงก์ข้อมูลอัตโนมัติกับ BioAre ePort Prepare (เปลี่ยนที่ไหนก็อัปเดตตรงกัน)</small>
              </div>
            </div>
            <button type="button" class="dg30-x" id="dg30Close" aria-label="ปิด">×</button>
          </div>

          <div class="dg30-body">
            <div class="dg30-preview">
              ${uMeta ? renderUniLogo(uMeta.name, 'is-lg') : '<span class="dg30-uni-emblem is-lg"><i class="fa-solid fa-bullseye" style="color:#6745cc;font-size:18px"></i></span>'}
              <div style="min-width:0;flex:1">
                <span class="dg30-prev-kicker">เป้าหมายปัจจุบันของฉัน</span>
                <strong>${esc(previewLabel)}</strong>
                ${draftMaj ? `<small>${esc(draftMaj)}</small>` : ''}
              </div>
              <span class="dg30-sync-tag">🔗 ซิงก์ ePort</span>
            </div>

            <div class="dg30-sec">
              <label class="dg30-lbl">1. เลือกมหาวิทยาลัยในฝัน (พร้อมตราประจำสถาบัน)</label>
              <div class="dg30-uni-grid">
                ${UNI_DIRECTORY.map((u) => `
                  <button type="button" class="dg30-uni-btn ${uMeta?.name === u.name ? 'is-on' : ''}" data-dg-uni="${esc(u.name)}">
                    ${renderUniLogo(u.name, 'is-sm')}
                    <span>${esc(u.short)}</span>
                  </button>`).join('')}
              </div>
              <input type="text" class="dg30-inp" id="dg30UniInp" value="${esc(draftUni)}" placeholder="หรือพิมพ์ชื่อมหาวิทยาลัยอื่นๆ เอง เช่น มหาวิทยาลัยเทคโนโลยีสุรนารี" maxlength="80" />
            </div>

            <div class="dg30-sec">
              <label class="dg30-lbl">2. เลือกคณะที่ใฝ่ฝัน</label>
              <div class="dg30-fac-chips">
                ${FACULTIES.map((f) => `<button type="button" class="dg30-fac-chip ${draftFac === f ? 'is-on' : ''}" data-dg-fac="${esc(f)}">${esc(f)}</button>`).join('')}
              </div>
              <input type="text" class="dg30-inp" id="dg30FacInp" value="${esc(draftFac)}" placeholder="หรือพิมพ์ชื่อคณะเอง เช่น คณะวิทยาศาสตร์ สาขาชีววิทยา" maxlength="80" />
            </div>

            <div class="dg30-sec">
              <label class="dg30-lbl">3. สาขาวิชา (ไม่บังคับ · ช่วยให้น้อง Mito ค้นหาเกณฑ์ ePort แม่นขึ้น)</label>
              <input type="text" class="dg30-inp" id="dg30MajInp" value="${esc(draftMaj)}" placeholder="เช่น สาขาวิชาแพทยศาสตร์, สาขาชีวเคมี, สาขาเวชนิทัศน์" maxlength="80" />
            </div>
          </div>

          <div class="dg30-foot">
            <div class="dg30-foot-l">
              ${origPlannerClick ? '<button type="button" class="dg30-link-btn" id="dg30OpenExams">📅 จัดการวันสอบส่วนตัว</button>' : ''}
              <a class="dg30-link-btn" href="../eport/index.html">📂 ไปหน้า ePort →</a>
            </div>
            <button type="button" class="dg30-save-btn" id="dg30SaveBtn" ${saving ? 'disabled' : ''}>${saving ? 'กำลังบันทึก…' : '✓ บันทึกเป้าหมาย'}</button>
          </div>
        </div>
      `;

      d.querySelector('#dg30Close').onclick = () => d.close();
      d.querySelectorAll('[data-dg-uni]').forEach((b) => {
        b.onclick = () => {
          draftUni = b.dataset.dgUni;
          draw();
        };
      });
      d.querySelectorAll('[data-dg-fac]').forEach((b) => {
        b.onclick = () => {
          draftFac = b.dataset.dgFac;
          draw();
        };
      });
      d.querySelector('#dg30UniInp').oninput = (e) => { draftUni = e.target.value; };
      d.querySelector('#dg30FacInp').oninput = (e) => { draftFac = e.target.value; };
      d.querySelector('#dg30MajInp').oninput = (e) => { draftMaj = e.target.value; };
      d.querySelector('#dg30OpenExams')?.addEventListener('click', () => {
        d.close();
        if (typeof origPlannerClick === 'function') origPlannerClick();
      });
      d.querySelector('#dg30SaveBtn').onclick = async () => {
        draftUni = (d.querySelector('#dg30UniInp')?.value || '').trim();
        draftFac = (d.querySelector('#dg30FacInp')?.value || '').trim();
        draftMaj = (d.querySelector('#dg30MajInp')?.value || '').trim();
        if (!draftFac && !draftUni) {
          d.querySelector('#dg30FacInp')?.focus();
          return;
        }
        saving = true;
        draw();
        await persistGoal({ university: draftUni, faculty: draftFac, major: draftMaj });
        saving = false;
        d.close();
      };
    };

    draw();
    if (!d.open) d.showModal();
  }

  function boot() {
    const host = document.getElementById('goalAction');
    if (host) {
      goalObs = new MutationObserver(() => {
        if (host.children.length === 1 && host.firstElementChild?.dataset?.dg30 === '1') return;
        renderGoalPill();
      });
      goalObs.observe(host, { childList: true });
    }
    new MutationObserver(() => {
      if (document.body.classList.contains('signed') && !signedLoaded) {
        signedLoaded = true;
        loadUserGoal();
      }
    }).observe(document.body, { attributes: true, attributeFilter: ['class'] });

    window.addEventListener('focus', () => {
      if (document.body.classList.contains('signed')) loadUserGoal();
    });
    if (document.body.classList.contains('signed')) {
      signedLoaded = true;
      loadUserGoal();
    } else {
      setTimeout(() => { if (document.body.classList.contains('signed') && !signedLoaded) { signedLoaded = true; loadUserGoal(); } }, 900);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
