/* BioAre Classphere 21.5 — Native PWA + Illustrated iOS (Safari / LINE WebView) Installer */
(() => {
  'use strict';
  const standalone = window.matchMedia('(display-mode: standalone)');
  const ua = navigator.userAgent || '';
  const isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isLineInApp = /Line\//i.test(ua);
  const isOtherInAppIOS = isIOS && (/FBAN|FBAV|Instagram|CriOS|FxiOS|EdgiOS|OPiOS|Line\//i.test(ua) || !/Safari/i.test(ua));

  let promptEvent = null;
  let installed = !!navigator.standalone || standalone.matches;

  function sync() {
    const isInstalled = installed || standalone.matches;
    document.documentElement.classList.toggle('class-installed', isInstalled);
    document.documentElement.classList.toggle('is-ios', isIOS);
  }
  sync();
  standalone.addEventListener?.('change', sync);

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    promptEvent = e;
    document.documentElement.classList.add('can-native-install');
  });
  window.addEventListener('appinstalled', () => {
    installed = true;
    promptEvent = null;
    sync();
  });

  if ('serviceWorker' in navigator && isSecureContext && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => {});
  }

  const SVG = {
    apple: '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z"/></svg>',
    share: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>',
    plus: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/></svg>',
    check: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg>',
    safari: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polygon points="15.5,8.5 13.4,13.4 8.5,15.5 10.6,10.6" fill="currentColor" stroke="none"/></svg>'
  };

  async function copyCurrentUrl(btn) {
    const url = location.href.split('#')[0];
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        ok = true;
      }
    } catch {}
    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = url;
        ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
        document.body.append(ta);
        ta.select();
        ok = document.execCommand('copy');
        ta.remove();
      } catch {}
    }
    if (btn) {
      const prev = btn.textContent;
      btn.textContent = ok ? '✓ คัดลอกลิงก์แล้ว — ไปวางใน Safari ได้เลย!' : url;
      setTimeout(() => { btn.textContent = prev; }, 2600);
    }
  }

  async function openPwaCodeModal() {
    document.querySelector('dialog.install-help')?.remove();
    const d = document.createElement('dialog');
    d.className = 'install-help ios-sheet';
    d.setAttribute('aria-label', 'รหัส 6 หลักสำหรับเข้าแอป BioAre');
    d.innerHTML =
      '<div class="ih-top"><img alt="" src="../student/mito-192.png"><div class="ih-title"><h2>รหัสเข้าแอป 6 หลัก</h2><small>ใช้กรอกในแอป BioAre บน iPhone / iPad / มือถือ</small></div><button type="button" class="ih-x" data-ih-close aria-label="ปิด">×</button></div>' +
      '<div id="ihCodeHost" class="ih-notice">กำลังสร้างรหัส 6 หลัก…</div>' +
      '<button type="button" class="ih-done" data-ih-close>ปิดหน้าต่าง</button>';
    d.querySelectorAll('[data-ih-close]').forEach((b) => (b.onclick = () => d.close()));
    d.onclose = () => d.remove();
    d.addEventListener('click', (ev) => { if (ev.target === d) d.close(); });
    document.body.append(d);
    d.showModal();

    const host = d.querySelector('#ihCodeHost');
    const sb = window.AreWarinAPI?.sb;
    if (!sb) { host.textContent = 'ยังไม่ได้เข้าสู่ระบบบนเบราว์เซอร์นี้ กรุณาเข้าสู่ระบบก่อนครับ'; return; }
    const generate = async () => {
      host.className = 'ih-notice';
      host.textContent = 'กำลังสร้างรหัสเข้าแอป 6 หลัก…';
      try {
        const { data, error } = await sb.functions.invoke('bioare-notify', { body: { action: 'issue-pwa-code' } });
        if (error || !data?.ok || !data?.code) throw new Error(data?.message || 'สร้างรหัสไม่สำเร็จ');
        const raw = String(data.code);
        const pretty = raw.slice(0, 3) + ' ' + raw.slice(3);
        host.className = 'ih-code-box';
        host.innerHTML =
          '<div class="ih-code-tag">✅ พร้อมใช้ (อายุ ' + Number(data.expiresInMinutes || 10) + ' นาที · ใช้ได้ 1 ครั้ง)</div>' +
          '<div class="ih-code-digits">' + pretty + '</div>' +
          '<button type="button" class="ih-copy-btn" data-copy-raw>📋 คัดลอกรหัส 6 หลัก</button>' +
          '<p class="ih-code-hint">เปิดแอป <b>BioAre Classphere</b> บนหน้าจอโฮม → แตะ <b>เข้าสู่ระบบด้วย LINE</b> → วางรหัสนี้เพื่อเข้าสู่ระบบในแอปทันที (ไม่เด้งไป Safari อีก!)</p>' +
          '<button type="button" class="ih-copy-mini" data-regen-code style="margin-top:6px">↻ สร้างรหัสใหม่</button>';
        const cBtn = host.querySelector('[data-copy-raw]');
        cBtn.onclick = async () => {
          let ok = false;
          try { if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(raw); ok = true; } } catch {}
          if (!ok) {
            try {
              const ta = document.createElement('textarea'); ta.value = raw;
              ta.style.cssText = 'position:fixed;opacity:0'; document.body.append(ta);
              ta.select(); ok = document.execCommand('copy'); ta.remove();
            } catch {}
          }
          cBtn.textContent = ok ? '✓ คัดลอกรหัสแล้ว! เปิดแอป BioAre แล้ววางได้เลย' : 'รหัสของคุณ: ' + raw;
        };
        host.querySelector('[data-regen-code]').onclick = generate;
      } catch (err) {
        host.className = 'ih-notice';
        host.textContent = err?.message || 'สร้างรหัสเข้าแอปไม่สำเร็จ (กรุณาตรวจว่าได้รัน BIOARE_21_7_PWA_CODE.sql และ deploy bioare-notify แล้ว)';
      }
    };
    generate();
  }

  function openInstallModal(initialTab) {
    document.querySelector('dialog.install-help')?.remove();
    const d = document.createElement('dialog');
    d.className = 'install-help ios-sheet';
    d.setAttribute('aria-label', 'ติดตั้ง BioAre Classphere');

    const startTab = initialTab === 'ios' ? 'ios' : initialTab === 'android' ? 'android' : isIOS ? 'ios' : 'android';
    const isSecure = location.protocol !== 'file:' && isSecureContext;

    const renderTab = (tab) => {
      const needSafariHint = tab === 'ios' && (isLineInApp || isOtherInAppIOS);
      const bodyHtml = !isSecure
        ? '<div class="ih-notice">การติดตั้งแอปต้องเปิดเว็บผ่าน HTTPS บนอุปกรณ์ที่ต้องการติดตั้งครับ</div>'
        : tab === 'ios'
        ? `
          ${needSafariHint ? `
            <div class="ih-alert">
              <div class="ih-alert-head">${SVG.safari} <b>ตอนนี้เปิดผ่าน ${isLineInApp ? 'แอป LINE' : 'เบราว์เซอร์อื่น'}</b></div>
              <p>บน iPhone / iPad ต้องเปิดหน้านี้ใน <b>Safari</b> ก่อนจึงจะเพิ่มแอปลงหน้าจอโฮมได้ครับ (แตะปุ่ม <b>⋮</b> หรือ <b>แชร์</b> แล้วเลือก <b>เปิดใน Safari</b> หรือคัดลอกลิงก์ด้านล่าง)</p>
              <button type="button" class="ih-copy-btn" data-ih-copy>📋 คัดลอกลิงก์ไปเปิดใน Safari</button>
            </div>` : ''}
          <ol class="ih-steps">
            <li>
              <span class="ih-step-ico share">${SVG.share}</span>
              <div>
                <b>1. แตะปุ่ม “แชร์” (Share) ใน Safari</b>
                <small>รูปสี่เหลี่ยมมีลูกศรชี้ขึ้น ที่แถบด้านล่างของหน้าจอ iPhone (หรือมุมขวาบนบน iPad)</small>
              </div>
            </li>
            <li>
              <span class="ih-step-ico plus">${SVG.plus}</span>
              <div>
                <b>2. เลือก “เพิ่มไปยังหน้าจอโฮม”</b>
                <small>เลื่อนเมนูนิดหน่อยแล้วแตะ <b>Add to Home Screen</b></small>
              </div>
            </li>
            <li>
              <span class="ih-step-ico done">${SVG.check}</span>
              <div>
                <b>3. แตะ “เพิ่ม” (Add) มุมขวาบน</b>
                <small>ไอคอนน้องไมโท <b>BioAre Classphere</b> จะขึ้นบนหน้าจอ เปิดเรียนเต็มจอเหมือนแอปทันที!</small>
              </div>
            </li>
            <li>
              <span class="ih-step-ico share">🔑</span>
              <div>
                <b>4. เข้าสู่ระบบในแอปไม่ให้เด้งไป Safari</b>
                <small>ติดตั้งเสร็จแล้ว กดรับ <b>รหัส 6 หลักเข้าแอป</b> ด้านล่าง แล้วนำไปวางในแอปครั้งเดียว ระบบจะจำบัญชีในแอปไว้ให้ตลอดครับ</small>
              </div>
            </li>
          </ol>
          ${window.AreWarinAPI?.sb ? '<button type="button" class="ih-native-btn" data-ih-pwacode>🔑 สร้างรหัส 6 หลักสำหรับเข้าแอปทันที</button>' : ''}
          ${!needSafariHint ? `
            <div class="ih-sub-copy">
              <span>ถ้าเปิดจาก LINE หรือแอปอื่น ให้คัดลอกลิงก์ไปเปิดใน Safari ก่อนนะ</span>
              <button type="button" class="ih-copy-mini" data-ih-copy>📋 คัดลอกลิงก์</button>
            </div>` : ''}
          ${isIOS && !needSafariHint ? '<div class="ih-safari-cue" aria-hidden="true">แตะปุ่มแชร์ด้านล่างหน้าจอนี้ ↓</div>' : ''}
        `
        : `
          <ol class="ih-steps">
            <li>
              <span class="ih-step-ico share">⋮</span>
              <div>
                <b>1. เปิดหน้านี้ด้วย Chrome หรือ Edge</b>
                <small>แตะปุ่มเมนู <b>⋮</b> มุมขวาบน (หรือไอคอนติดตั้งที่ช่อง URL บนคอมพิวเตอร์)</small>
              </div>
            </li>
            <li>
              <span class="ih-step-ico plus">${SVG.plus}</span>
              <div>
                <b>2. แตะ “ติดตั้งแอป” หรือ “เพิ่มลงในหน้าจอหลัก”</b>
                <small>เลือก <b>Install app</b> / <b>Add to Home screen</b></small>
              </div>
            </li>
            <li>
              <span class="ih-step-ico done">${SVG.check}</span>
              <div>
                <b>3. ยืนยัน “ติดตั้ง” (Install)</b>
                <small>ไอคอน BioAre Classphere จะพร้อมใช้งานบนเครื่องทันที</small>
              </div>
            </li>
          </ol>
          ${promptEvent ? '<button type="button" class="ih-native-btn" data-ih-native>⚡ กดติดตั้งแอปทันที</button>' : ''}
        `;

      d.innerHTML = `
        <div class="ih-top">
          <img alt="" src="../student/mito-192.png">
          <div class="ih-title">
            <h2>BioAre Classphere</h2>
            <small>เพิ่มไอคอนไว้บนหน้าจอ เปิดเรียนไวเต็มจอ</small>
          </div>
          <button type="button" class="ih-x" data-ih-close aria-label="ปิด">×</button>
        </div>
        <div class="ih-tabs" role="tablist">
          <button type="button" role="tab" aria-selected="${tab === 'ios'}" data-ih-tab="ios">${SVG.apple} iPhone / iPad (iOS)</button>
          <button type="button" role="tab" aria-selected="${tab === 'android'}" data-ih-tab="android">📱 Android / คอม</button>
        </div>
        <div class="ih-body">${bodyHtml}</div>
        <button type="button" class="ih-done" data-ih-close>เข้าใจแล้ว</button>
      `;

      d.querySelectorAll('[data-ih-close]').forEach((b) => (b.onclick = () => d.close()));
      d.querySelectorAll('[data-ih-tab]').forEach((b) => (b.onclick = () => renderTab(b.dataset.ihTab)));
      d.querySelectorAll('[data-ih-copy]').forEach((b) => (b.onclick = () => copyCurrentUrl(b)));
      d.querySelector('[data-ih-pwacode]')?.addEventListener('click', () => openPwaCodeModal());
      d.querySelector('[data-ih-native]')?.addEventListener('click', async () => {
        if (!promptEvent) return;
        const ev = promptEvent;
        promptEvent = null;
        d.close();
        try {
          await ev.prompt();
          await ev.userChoice;
        } catch {}
      });
    };

    renderTab(startTab);
    d.onclose = () => d.remove();
    d.addEventListener('click', (ev) => {
      if (ev.target === d) d.close();
    });
    document.body.append(d);
    d.showModal();
  }

  document.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-install]');
    if (!btn) return;
    const mode = (btn.getAttribute('data-install') || '').trim().toLowerCase();
    if (mode === 'pwa-code') {
      openPwaCodeModal();
      return;
    }
    if (mode === 'ios') {
      openInstallModal('ios');
      return;
    }
    if (promptEvent) {
      const ev = promptEvent;
      promptEvent = null;
      try {
        await ev.prompt();
        await ev.userChoice;
        return;
      } catch {}
    }
    openInstallModal(isIOS ? 'ios' : 'android');
  });
})();
