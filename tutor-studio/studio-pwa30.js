/* ============================================================================
   BioAre Tutor Studio — App Update Checker, 10-Day "ใหม่" Badges & PWA Installer
   ============================================================================ */
(() => {
  'use strict';

  const CURRENT_VERSION = '30.16';
  const CURRENT_RELEASE_DATE = '2026-12-30';
  const NEW_WINDOW_DAYS = 10;
  const VER_KEY = 'bioare_studio_seen_ver';

  const esc = (v) =>
    String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function isNew(isoDate = CURRENT_RELEASE_DATE, days = NEW_WINDOW_DAYS) {
    if (!isoDate) return false;
    const startMs = Date.parse(String(isoDate).slice(0, 10) + 'T00:00:00+07:00');
    if (!Number.isFinite(startMs)) return false;
    const ageMs = Date.now() - startMs;
    return ageMs >= -86400000 && ageMs <= days * 86400000;
  }

  function badgeHtml(isoDate = CURRENT_RELEASE_DATE, label = 'ใหม่') {
    return isNew(isoDate) ? `<span class="ba-new10-pill">${esc(label)}</span>` : '';
  }

  function decorateNewBadges(root = document) {
    root.querySelectorAll('[data-new-since]').forEach((el) => {
      const since = el.getAttribute('data-new-since');
      const existing = el.querySelector(':scope > .ba-new10-pill');
      if (isNew(since)) {
        if (!existing) {
          const sp = document.createElement('span');
          sp.className = 'ba-new10-pill';
          sp.textContent = el.getAttribute('data-new-label') || 'ใหม่';
          el.appendChild(sp);
        }
      } else if (existing) {
        existing.remove();
      }
    });
  }

  let deferredPrompt = null;
  let latestRelease = { version: CURRENT_VERSION, releasedAt: CURRENT_RELEASE_DATE, notes: [] };
  let hasUpdate = false;

  const isStandalone = () =>
    Boolean(window.navigator.standalone) || window.matchMedia?.('(display-mode: standalone)')?.matches === true;

  const detectPlatform = () => {
    const ua = navigator.userAgent || '';
    if (/iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
    if (/Android/i.test(ua)) return 'android';
    return 'desktop';
  };

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    const btn = document.getElementById('s29InstallBtn');
    if (btn) btn.classList.add('is-ready');
  });

  function compareVer(a, b) {
    const pa = String(a || '0').split('.').map((n) => parseInt(n, 10) || 0);
    const pb = String(b || '0').split('.').map((n) => parseInt(n, 10) || 0);
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
      if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
    }
    return 0;
  }

  async function checkForUpdate({ silent = true } = {}) {
    try {
      const res = await fetch('./release.json?t=' + Date.now(), { cache: 'no-store' });
      if (!res.ok) throw new Error('fetch');
      const data = await res.json();
      if (data?.version) {
        latestRelease = data;
        hasUpdate = compareVer(data.version, CURRENT_VERSION) > 0;
      }
    } catch {
      hasUpdate = false;
    }
    const updBtn = document.getElementById('s29UpdateBtn');
    if (updBtn) {
      updBtn.classList.toggle('has-update', hasUpdate);
      updBtn.innerHTML = hasUpdate
        ? '✨ อัปเดตใหม่ <span class="s29-upd-dot"></span>'
        : '↻ อัปเดต';
    }
    if (!silent) openUpdateModal();
    return { hasUpdate, latestRelease };
  }

  async function applyHardUpdate() {
    try {
      localStorage.setItem(VER_KEY, latestRelease.version || CURRENT_VERSION);
    } catch {}
    if ('caches' in window) {
      try {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      } catch {}
    }
    if ('serviceWorker' in navigator) {
      try {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.update().catch(() => {})));
      } catch {}
    }
    const u = new URL(location.href);
    u.searchParams.set('_v', String(Date.now()).slice(-6));
    location.replace(u.href);
  }

  function openUpdateModal() {
    document.getElementById('s29UpdateDlg')?.remove();
    const dlg = document.createElement('dialog');
    dlg.id = 's29UpdateDlg';
    dlg.className = 's29-util-dlg';
    const notes = Array.isArray(latestRelease.notes) && latestRelease.notes.length
      ? latestRelease.notes
      : ['ปรับปรุงความเร็วและความเสถียรของระบบผู้สอน BioAre Studio'];
    const relDate = latestRelease.releasedAt || CURRENT_RELEASE_DATE;
    const isFresh = isNew(relDate);
    dlg.innerHTML = `
      <div class="s29-ud-head">
        <div>
          <span class="s29-ud-kicker">BIOARE STUDIO · VERSION ${esc(CURRENT_VERSION)} ${isFresh ? '<span class="ba-new10-pill">ใหม่</span>' : ''}</span>
          <h3>${hasUpdate ? `✨ พบอัปเดตใหม่ v${esc(latestRelease.version)}` : '✓ ระบบเป็นเวอร์ชันล่าสุดแล้ว'}</h3>
        </div>
        <button type="button" class="s29-ud-close" aria-label="ปิด">×</button>
      </div>
      <div class="s29-ud-body">
        <p class="s29-ud-sub">${
          hasUpdate
            ? `เวอร์ชันใหม่ v${esc(latestRelease.version)} พร้อมใช้งานแล้ว กดปุ่มด้านล่างเพื่ออัปเดตและล้างแคชเก่าทันที`
            : `คุณกำลังใช้งาน BioAre Studio v${esc(CURRENT_VERSION)} (อัปเดตเมื่อ ${esc(relDate)} · ป้าย “ใหม่” จะแสดงอัตโนมัติ 10 วันนับจากวันอัปเดต)`
        }</p>
        <div class="s29-ud-notes">
          <strong>สิ่งที่เพิ่มเข้ามาในรอบอัปเดตนี้</strong>
          <ul>${notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>
        </div>
        <div class="s29-ud-actions">
          <button type="button" class="s29-btn s29-btn--primary" id="s29DoReloadBtn">${hasUpdate ? '✨ อัปเดตเวอร์ชันใหม่ทันที' : '↻ โหลดข้อมูลล่าสุดตอนนี้'}</button>
          <button type="button" class="s29-btn" id="s29RecheckBtn">ตรวจสอบอีกครั้ง</button>
        </div>
        <div class="s29-ud-msg" id="s29UpdMsg" role="status"></div>
      </div>
    `;
    document.body.append(dlg);
    dlg.querySelector('.s29-ud-close').onclick = () => { dlg.close(); dlg.remove(); };
    dlg.onclick = (e) => { if (e.target === dlg) { dlg.close(); dlg.remove(); } };
    dlg.querySelector('#s29DoReloadBtn').onclick = () => applyHardUpdate();
    dlg.querySelector('#s29RecheckBtn').onclick = async () => {
      const m = dlg.querySelector('#s29UpdMsg');
      m.textContent = 'กำลังตรวจสอบเวอร์ชันล่าสุด…';
      const r = await checkForUpdate({ silent: true });
      m.textContent = r.hasUpdate
        ? `✨ พบอัปเดตใหม่ v${r.latestRelease.version} กด “อัปเดต” ด้านบนได้เลย`
        : `✓ เป็นเวอร์ชันล่าสุดแล้ว (v${CURRENT_VERSION})`;
    };
    dlg.showModal();
  }

  function openInstallModal() {
    document.getElementById('s29InstallDlg')?.remove();
    const dlg = document.createElement('dialog');
    dlg.id = 's29InstallDlg';
    dlg.className = 's29-util-dlg';
    let plat = detectPlatform();

    const renderPlat = () => {
      const nativeReady = Boolean(deferredPrompt);
      const installed = isStandalone();
      const panels = {
        ios: `
          <ol class="s29-inst-steps">
            <li>เปิดหน้านี้ด้วย <b>Safari</b> บน iPhone หรือ iPad</li>
            <li>แตะปุ่ม <b>แชร์ (Share · □↑)</b> ที่แถบด้านล่างของ Safari</li>
            <li>เลื่อนลงแล้วแตะ <b>“เพิ่มไปยังหน้าจอโฮม” (Add to Home Screen)</b></li>
            <li>แตะ <b>“เพิ่ม” (Add)</b> ที่มุมขวาบน — ไอคอน <b>BioAre Studio</b> จะขึ้นบนหน้าจอทันทีครับ</li>
          </ol>`,
        android: `
          ${nativeReady ? '<button type="button" class="s29-btn s29-btn--primary" id="s29NativeInstallBtn" style="width:100%;margin-bottom:10px">📲 ติดตั้งแอป BioAre Studio ลงเครื่องทันที</button>' : ''}
          <ol class="s29-inst-steps">
            <li>เปิดหน้านี้ด้วย <b>Google Chrome</b> หรือ <b>Edge</b> บน Android</li>
            <li>แตะปุ่มเมนู <b>⋮ (3 จุด)</b> ที่มุมขวาบน</li>
            <li>เลือก <b>“ติดตั้งแอป” (Install app)</b> หรือ <b>“เพิ่มลงในหน้าจอหลัก”</b></li>
            <li>กดยืนยัน <b>“ติดตั้ง”</b> เพื่อเปิดใช้งานเต็มจอได้ทันที</li>
          </ol>`,
        desktop: `
          ${nativeReady ? '<button type="button" class="s29-btn s29-btn--primary" id="s29NativeInstallBtn" style="width:100%;margin-bottom:10px">💻 ติดตั้งแอป BioAre Studio บนคอมพิวเตอร์ทันที</button>' : ''}
          <ol class="s29-inst-steps">
            <li>เปิดหน้านี้ด้วย <b>Google Chrome</b> หรือ <b>Microsoft Edge</b> (Windows / Mac)</li>
            <li>มองหาไอคอน <b>ติดตั้งแอป (⊕ / จอคอมมีลูกศรลง)</b> ที่ด้านขวาของช่อง URL</li>
            <li>คลิก <b>“ติดตั้ง” (Install)</b> เพื่อปักหมุด <b>BioAre Studio</b> ไว้ที่ Desktop / Dock</li>
          </ol>`
      };

      dlg.innerHTML = `
        <div class="s29-ud-head">
          <div>
            <span class="s29-ud-kicker">INSTALL BIOARE STUDIO ${badgeHtml(CURRENT_RELEASE_DATE)}</span>
            <h3>📲 ติดตั้งแอปลงอุปกรณ์</h3>
          </div>
          <button type="button" class="s29-ud-close" aria-label="ปิด">×</button>
        </div>
        <div class="s29-ud-body">
          ${installed ? '<div class="s29-inst-ok">✓ อุปกรณ์นี้กำลังเปิดใช้งานในโหมดแอปเต็มจอแล้วครับ</div>' : '<p class="s29-ud-sub">ติดตั้ง BioAre Studio ไว้บนหน้าจอหลัก เพื่อเข้าลงเวลาเรียนและจัดการคอร์สได้ไวเหมือนแอปจริง</p>'}
          <div class="s29-inst-tabs" role="tablist">
            <button type="button" class="s29-inst-tab ${plat === 'ios' ? 'is-active' : ''}" data-plat="ios">📱 iPhone / iPad</button>
            <button type="button" class="s29-inst-tab ${plat === 'android' ? 'is-active' : ''}" data-plat="android">🤖 Android</button>
            <button type="button" class="s29-inst-tab ${plat === 'desktop' ? 'is-active' : ''}" data-plat="desktop">💻 คอม / Mac</button>
          </div>
          <div class="s29-inst-box">${panels[plat]}</div>
        </div>
      `;
      dlg.querySelector('.s29-ud-close').onclick = () => { dlg.close(); dlg.remove(); };
      dlg.querySelectorAll('[data-plat]').forEach((b) => {
        b.onclick = () => { plat = b.dataset.plat; renderPlat(); };
      });
      const natBtn = dlg.querySelector('#s29NativeInstallBtn');
      if (natBtn && deferredPrompt) {
        natBtn.onclick = async () => {
          const ev = deferredPrompt;
          deferredPrompt = null;
          try { await ev.prompt(); await ev.userChoice; } catch {}
          dlg.close(); dlg.remove();
        };
      }
    };

    document.body.append(dlg);
    dlg.onclick = (e) => { if (e.target === dlg) { dlg.close(); dlg.remove(); } };
    renderPlat();
    dlg.showModal();
  }

  function wireTopbarControls() {
    const menuBtn = document.getElementById('s29MenuBtn');
    const menuPop = document.getElementById('s29MenuPop');
    const updBtn = document.getElementById('s29UpdateBtn');
    const instBtn = document.getElementById('s29InstallBtn');
    const menuInst = document.getElementById('s29MenuInstallBtn');
    const menuUpd = document.getElementById('s29MenuUpdateBtn');
    const menuGrowth = document.getElementById('s29MenuGrowthBtn');

    if (updBtn) updBtn.onclick = () => openUpdateModal();
    if (instBtn) instBtn.onclick = () => openInstallModal();
    if (menuInst) menuInst.onclick = () => { if (menuPop) menuPop.hidden = true; openInstallModal(); };
    if (menuUpd) menuUpd.onclick = () => { if (menuPop) menuPop.hidden = true; openUpdateModal(); };
    if (menuGrowth) {
      menuGrowth.onclick = () => {
        if (menuPop) menuPop.hidden = true;
        window.BioGrowth30?.open?.('trials');
      };
    }

    if (menuBtn && menuPop) {
      menuBtn.onclick = (e) => {
        e.stopPropagation();
        const nextOpen = menuPop.hidden;
        menuPop.hidden = !nextOpen;
        menuBtn.setAttribute('aria-expanded', String(nextOpen));
      };
      document.addEventListener('click', (e) => {
        if (!menuPop.hidden && !menuPop.contains(e.target) && e.target !== menuBtn) {
          menuPop.hidden = true;
          menuBtn.setAttribute('aria-expanded', 'false');
        }
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !menuPop.hidden) {
          menuPop.hidden = true;
          menuBtn.setAttribute('aria-expanded', 'false');
        }
      });
    }

    decorateNewBadges();
    checkForUpdate({ silent: true });
    // Periodically check for updates every 10 minutes
    setInterval(() => checkForUpdate({ silent: true }), 600000);
  }

  window.BioStudioPWA30 = {
    version: CURRENT_VERSION,
    releasedAt: CURRENT_RELEASE_DATE,
    isNew,
    badgeHtml,
    decorateNewBadges,
    checkForUpdate,
    openUpdateModal,
    openInstallModal
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wireTopbarControls, { once: true });
  else wireTopbarControls();
})();
