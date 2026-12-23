/* BioAre Manager v21.8 — Desktop App (PWA) 1-Click Installer for Windows / Mac (Chrome, Edge, Safari) */
(() => {
  'use strict';
  const standaloneMQ = window.matchMedia('(display-mode: standalone)');
  let promptEvent = null;
  let installed = !!navigator.standalone || standaloneMQ.matches;

  // Register Manager-scoped Service Worker for native Desktop PWA installation
  if ('serviceWorker' in navigator && isSecureContext && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('./sw.js', { scope: './', updateViaCache: 'none' }).catch(() => {});
  }

  // Inject self-contained pastel styles matching BioAre Manager
  const style = document.createElement('style');
  style.textContent = `
    .mgr-pwa-side{margin:10px 12px 14px;padding:12px;border-radius:16px;background:linear-gradient(135deg,#f3eeff,#eef4ff);border:1px solid #dfd6fb;display:grid;gap:8px}
    .mgr-pwa-side-head{display:flex;align-items:center;gap:9px}
    .mgr-pwa-side-head img{width:32px;height:32px;border-radius:10px;flex:none;box-shadow:0 4px 10px -4px #6942c650}
    .mgr-pwa-side-head b{display:block;font-size:12.5px;color:#302956;line-height:1.25}
    .mgr-pwa-side-head small{display:block;font-size:11px;color:#62568c;margin-top:1px}
    .mgr-pwa-btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;width:100%;padding:8px 12px;border:0;border-radius:12px;background:linear-gradient(120deg,#8457de,#6942c6);color:#fff;font:700 12.5px/1.3 inherit;cursor:pointer;box-shadow:0 8px 16px -10px #6942c6;transition:transform .18s,filter .18s}
    .mgr-pwa-btn:hover{filter:brightness(1.06);transform:translateY(-1px)}
    .mgr-pwa-dot{display:none;width:7px;height:7px;border-radius:50%;background:#6ef2b1;box-shadow:0 0 0 3px rgba(110,242,177,.35)}
    .mgr-can-install .mgr-pwa-dot{display:inline-block}
    .mgr-installed .mgr-pwa-only{display:none!important}
    .mgr-pwa-head-btn{display:inline-flex;align-items:center;gap:7px;padding:9px 14px;border-radius:14px;border:1px solid #d9cdfa;background:linear-gradient(120deg,#f5f0ff,#eef4ff);color:#5136aa;font:700 13px/1.2 inherit;cursor:pointer;transition:.16s}
    .mgr-pwa-head-btn:hover{background:#ece3ff;transform:translateY(-1px)}
    .mgr-can-install .mgr-pwa-head-btn{background:linear-gradient(120deg,#8457de,#6942c6);color:#fff;border-color:transparent;box-shadow:0 8px 18px -10px #6942c6}
    dialog.mgr-install-dlg{position:fixed;inset:0;margin:auto;width:min(92vw,460px);border:0;border-radius:26px;padding:22px;background:#fbfaff;color:#302956;box-shadow:0 26px 70px -18px rgba(49,32,105,.38);text-align:left}
    dialog.mgr-install-dlg::backdrop{background:#21164270;backdrop-filter:blur(6px)}
    .mid-top{display:flex;align-items:center;gap:12px;margin-bottom:14px}
    .mid-top img{width:46px;height:46px;border-radius:14px;flex:none;box-shadow:0 8px 18px -8px #6942c660}
    .mid-top h3{margin:0;font-size:17px;font-weight:800;color:#302956}
    .mid-top small{display:block;font-size:12px;color:#62568c;margin-top:2px}
    .mid-x{margin-left:auto;width:34px;height:34px;border:0;border-radius:50%;background:#efeaff;color:#6942c6;font-size:20px;cursor:pointer;display:grid;place-items:center}
    .mid-steps{display:grid;gap:8px;margin:0 0 14px}
    .mid-card{padding:11px 13px;border-radius:16px;background:#fff;border:1px solid #ece5fb;font-size:12.5px;line-height:1.55;color:#4e4376}
    .mid-card b{display:block;color:#302956;margin-bottom:2px;font-size:13px}
    .mid-ok{width:100%;padding:10px 14px;border:0;border-radius:99px;background:#ede7ff;color:#5136aa;font:700 13px/1.3 inherit;cursor:pointer}
    @media print{.mgr-pwa-only{display:none!important}}
  `;
  document.head.append(style);

  function syncState() {
    const isApp = installed || standaloneMQ.matches;
    document.documentElement.classList.toggle('mgr-installed', isApp);
    document.documentElement.classList.toggle('mgr-can-install', !!promptEvent && !isApp);
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    promptEvent = e;
    syncState();
  });
  window.addEventListener('appinstalled', () => {
    installed = true;
    promptEvent = null;
    syncState();
  });
  standaloneMQ.addEventListener?.('change', syncState);

  function openDesktopGuide() {
    document.querySelector('dialog.mgr-install-dlg')?.remove();
    const d = document.createElement('dialog');
    d.className = 'mgr-install-dlg';
    d.setAttribute('aria-label', 'ติดตั้ง BioAre Manager บนคอมพิวเตอร์');
    const ua = navigator.userAgent || '';
    const isEdge = /Edg\//i.test(ua);
    const isMac = /Macintosh|Mac OS/i.test(ua);
    const isSafari = /Safari/i.test(ua) && !/Chrome|Chromium|Edg/i.test(ua);
    const readyBtn = promptEvent
      ? '<button type="button" id="mgrNativeNow" class="mgr-pwa-btn" style="padding:11px 16px;border-radius:99px;margin-bottom:12px">⚡ กดติดตั้ง BioAre Manager ลงคอมทันที</button>'
      : '';
    d.innerHTML =
      '<div class="mid-top">' +
        '<img src="../student/mito-192.png" alt="">' +
        '<div><h3>ติดตั้ง BioAre Manager บนคอม</h3><small>เปิดใช้งานเป็นหน้าต่างแอปแยก เต็มจอ ปักหมุดบน Taskbar / Desktop ได้</small></div>' +
        '<button type="button" class="mid-x" aria-label="ปิด">×</button>' +
      '</div>' +
      readyBtn +
      '<div class="mid-steps">' +
        '<div class="mid-card" style="' + (!isEdge && !isSafari ? 'border-color:#c6b4f8;background:#f8f5ff' : '') + '">' +
          '<b>🌐 Google Chrome (Windows / Mac)</b>' +
          'คลิกไอคอน <b>ติดตั้ง (⬇ / จอคอมมีลูกศร)</b> ที่ด้านขวาสุดของช่องพิมพ์เว็บ (URL) → กด <b>ติดตั้ง (Install)</b><br>' +
          '<span style="color:#726699">หรือคลิกเมนู <b>⋮</b> มุมขวาบน → <b>แคสต์ บันทึก และแชร์</b> → <b>ติดตั้งหน้าเป็นแอป…</b></span>' +
        '</div>' +
        '<div class="mid-card" style="' + (isEdge ? 'border-color:#c6b4f8;background:#f8f5ff' : '') + '">' +
          '<b>🔷 Microsoft Edge (Windows)</b>' +
          'คลิกไอคอน <b>แอปพร้อมใช้งาน (⊞)</b> ขวาสุดของช่อง URL → กด <b>ติดตั้ง</b><br>' +
          '<span style="color:#726699">หรือคลิกเมนู <b>⋯</b> มุมขวาบน → <b>แอป (Apps)</b> → <b>ติดตั้งไซต์นี้เป็นแอป</b></span>' +
        '</div>' +
        (isMac || isSafari
          ? '<div class="mid-card" style="border-color:#c6b4f8;background:#f8f5ff"><b>🍎 Safari (Mac)</b>คลิกเมนูด้านบน <b>ไฟล์ (File)</b> → <b>เพิ่มไปยัง Dock (Add to Dock)</b> → กด <b>เพิ่ม</b></div>'
          : '') +
      '</div>' +
      '<button type="button" class="mid-ok">เข้าใจแล้ว</button>';

    d.querySelector('.mid-x').onclick = () => d.close();
    d.querySelector('.mid-ok').onclick = () => d.close();
    d.querySelector('#mgrNativeNow')?.addEventListener('click', async () => {
      if (!promptEvent) return;
      const ev = promptEvent;
      promptEvent = null;
      syncState();
      d.close();
      try { await ev.prompt(); await ev.userChoice; } catch {}
    });
    d.onclose = () => d.remove();
    d.addEventListener('click', (ev) => { if (ev.target === d) d.close(); });
    document.body.append(d);
    d.showModal();
  }

  async function triggerInstall() {
    if (promptEvent) {
      const ev = promptEvent;
      promptEvent = null;
      syncState();
      try {
        await ev.prompt();
        const choice = await ev.userChoice;
        if (choice?.outcome === 'accepted') return;
      } catch {}
    }
    openDesktopGuide();
  }

  function mountButtons() {
    syncState();
    // 1. Mount in left sidebar so it's reachable from any Manager section
    const sidebar = document.querySelector('aside.manager-sidebar');
    if (sidebar && !sidebar.querySelector('#mgrInstallSide')) {
      const box = document.createElement('div');
      box.id = 'mgrInstallSide';
      box.className = 'mgr-pwa-side mgr-pwa-only';
      box.innerHTML =
        '<div class="mgr-pwa-side-head">' +
          '<img src="../student/mito-192.png" alt="">' +
          '<div><b>ติดตั้ง Manager บนคอม</b><small>เปิดเป็นแอปเดสก์ท็อป 1 คลิก</small></div>' +
        '</div>' +
        '<button type="button" class="mgr-pwa-btn"><span class="mgr-pwa-dot"></span><span>💻 ติดตั้งแอปบนคอม</span></button>';
      box.querySelector('button').onclick = triggerInstall;
      sidebar.append(box);
    }

    // 2. Mount in Dashboard header (.bd-head) once desk.js creates it
    const mountInHead = () => {
      const head = document.querySelector('#section-dashboard .bd-head');
      if (!head || head.querySelector('#mgrInstallHead')) return;
      const btn = document.createElement('button');
      btn.id = 'mgrInstallHead';
      btn.type = 'button';
      btn.className = 'mgr-pwa-head-btn mgr-pwa-only';
      btn.innerHTML = '<span class="mgr-pwa-dot"></span><span>💻 ติดตั้งแอปบนคอม</span>';
      btn.title = 'ติดตั้ง BioAre Manager เป็นแอปบนคอมพิวเตอร์ (Windows / Mac)';
      btn.onclick = triggerInstall;
      head.append(btn);
    };
    mountInHead();
    setTimeout(mountInHead, 400);
    setTimeout(mountInHead, 1500);
  }

  window.BioManagerInstall = { trigger: triggerInstall, guide: openDesktopGuide };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountButtons, { once: true });
  else mountButtons();
})();
