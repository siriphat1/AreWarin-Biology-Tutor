/* ==========================================================================
   BioAre Single-Device Session Lock (v30.39)
   Enforces 1 active device per student account.
   - Detects concurrent login on another device immediately on load & heartbeat (18s)
   - Pauses any playing video and displays a clear Thai alert modal:
     "ตอนนี้บัญชีของคุณมีการเข้าใช้งานอยู่ในเครื่องอื่น"
   - Allows student to switch to this device (kicking the old device out) or sign out.
   - Managers & Tutors are automatically exempted server-side.
   ========================================================================== */
(() => {
  'use strict';

  const DEV_KEY = 'bioare_device_id30';
  const HEARTBEAT_MS = 18000;
  let hbTimer = null;
  let active = false;
  let locked = false;

  const esc = (v) =>
    String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function getDeviceId() {
    try {
      let id = localStorage.getItem(DEV_KEY);
      if (!id) {
        id = 'dev-' + (crypto?.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36));
        localStorage.setItem(DEV_KEY, id);
      }
      return id;
    } catch {
      return 'dev-tmp-' + Math.random().toString(36).slice(2);
    }
  }

  function getDeviceLabel() {
    const ua = navigator.userAgent || '';
    const os = /iPhone/i.test(ua)
      ? 'iPhone'
      : /iPad/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
      ? 'iPad'
      : /Android/i.test(ua)
      ? 'Android'
      : /Mac/i.test(ua)
      ? 'macOS'
      : /Windows/i.test(ua)
      ? 'Windows'
      : 'อุปกรณ์อื่น';
    const br = /Line\//i.test(ua)
      ? 'LINE'
      : /Edg\//i.test(ua)
      ? 'Edge'
      : /Chrome|CriOS/i.test(ua)
      ? 'Chrome'
      : /Safari/i.test(ua)
      ? 'Safari'
      : /Firefox/i.test(ua)
      ? 'Firefox'
      : 'Browser';
    return `${os} · ${br}`;
  }

  function fmtLastSeen(iso) {
    if (!iso) return 'เมื่อสักครู่';
    try {
      const diff = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 1000));
      if (diff < 25) return 'กำลังใช้งานอยู่ขณะนี้';
      if (diff < 90) return `${diff} วินาทีที่แล้ว`;
      return `${Math.round(diff / 60)} นาทีที่แล้ว`;
    } catch {
      return 'เมื่อสักครู่';
    }
  }

  function injectStyle() {
    if (document.getElementById('baDevLockStyle30')) return;
    const s = document.createElement('style');
    s.id = 'baDevLockStyle30';
    s.textContent = `
      #baDevLockMask30{position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;padding:18px;background:rgba(16,12,34,.82);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);font-family:'Anuphan','IBM Plex Sans Thai',sans-serif}
      .ba-dl-card{width:min(420px,100%);background:#fff;border:1px solid #e4dcf9;border-radius:26px;padding:24px 22px 22px;text-align:center;box-shadow:0 28px 68px -20px rgba(15,10,45,.55);display:grid;gap:12px}
      .ba-dl-ico{width:58px;height:58px;margin:0 auto;border-radius:20px;background:linear-gradient(135deg,#fff1f2,#ffe4e6);border:1px solid #fecdd3;display:grid;place-items:center;font-size:28px}
      .ba-dl-card h3{margin:0;font-size:19px;font-weight:800;color:#1f1838;line-height:1.35}
      .ba-dl-card p{margin:0;font-size:13.5px;color:#5a507d;line-height:1.55}
      .ba-dl-dev{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:9px 14px;border-radius:14px;background:#f6f3ff;border:1px solid #e2daf8;color:#3f2a8f;font-size:13px;font-weight:750;margin:2px auto 4px}
      .ba-dl-acts{display:grid;gap:8px;margin-top:4px}
      .ba-dl-btn{width:100%;padding:12px 16px;border-radius:14px;border:1px solid #ddd5f5;background:#fff;color:#3f326b;font:750 14px/1.3 'Anuphan',sans-serif;cursor:pointer;transition:.14s}
      .ba-dl-btn:hover{background:#f7f4ff}
      .ba-dl-btn.is-primary{border:0;background:linear-gradient(120deg,#7c5ce6,#5938c7);color:#fff;box-shadow:0 10px 22px -10px rgba(89,56,199,.65)}
      .ba-dl-btn.is-primary:hover{filter:brightness(1.05)}
      .ba-dl-btn:disabled{opacity:.6;cursor:default}
      .ba-dl-msg{font-size:12.5px;font-weight:700;color:#be123c;min-height:0}
      .ba-dl-msg:empty{display:none}
    `;
    document.head.append(s);
  }

  function pauseAllMedia() {
    document.querySelectorAll('video,audio').forEach((m) => {
      try { m.pause(); } catch {}
    });
    document.querySelectorAll('iframe').forEach((fr) => {
      try {
        fr.contentWindow?.postMessage('{"event":"command","func":"pauseVideo","args":""}', '*');
      } catch {}
    });
  }

  function hideLockModal() {
    locked = false;
    document.getElementById('baDevLockMask30')?.remove();
  }

  function showLockModal(info) {
    injectStyle();
    pauseAllMedia();
    locked = true;
    const isKicked = info?.status === 'kicked';
    let mask = document.getElementById('baDevLockMask30');
    if (!mask) {
      mask = document.createElement('div');
      mask.id = 'baDevLockMask30';
      mask.setAttribute('role', 'alertdialog');
      mask.setAttribute('aria-modal', 'true');
      document.body.append(mask);
    }
    mask.innerHTML = `
      <div class="ba-dl-card">
        <div class="ba-dl-ico">📱</div>
        <h3>${isKicked ? 'มีการเข้าใช้งานบัญชีนี้ในเครื่องอื่น' : 'ตอนนี้มีการเข้าใช้งานอยู่แล้ว'}</h3>
        <p>${
          isKicked
            ? 'บัญชีของคุณถูกเปิดใช้งานจากอุปกรณ์อื่น ระบบจึงหยุดการรับชมบนเครื่องนี้ชั่วคราว (จำกัด 1 บัญชีต่อ 1 เครื่องพร้อมกัน)'
            : 'ตรวจพบว่าบัญชีนักเรียนนี้กำลังเปิดใช้งานอยู่ในเครื่องอื่น ระบบจำกัดการเข้าเรียนได้ครั้งละ 1 เครื่องเท่านั้น'
        }</p>
        <div class="ba-dl-dev">💻 ${esc(info?.activeDevice || 'อุปกรณ์อื่น')} · ${esc(fmtLastSeen(info?.lastSeenAt))}</div>
        <div class="ba-dl-msg" id="baDevLockMsg30"></div>
        <div class="ba-dl-acts">
          <button type="button" class="ba-dl-btn is-primary" id="baDevTakeover30">🔄 สลับมาใช้เครื่องนี้ (ออกจากเครื่องเดิม)</button>
          <button type="button" class="ba-dl-btn" id="baDevSignout30">ออกจากระบบ</button>
        </div>
      </div>
    `;
    const takeBtn = mask.querySelector('#baDevTakeover30');
    const outBtn = mask.querySelector('#baDevSignout30');
    const msgEl = mask.querySelector('#baDevLockMsg30');

    takeBtn.onclick = async () => {
      takeBtn.disabled = true;
      msgEl.textContent = '';
      try {
        const res = await callSession('takeover');
        if (res?.ok) {
          hideLockModal();
          startHeartbeat();
        } else {
          msgEl.textContent = 'ไม่สามารถสลับเครื่องได้ กรุณาลองใหม่';
          takeBtn.disabled = false;
        }
      } catch (err) {
        msgEl.textContent = err?.message || 'เชื่อมต่อไม่สำเร็จ กรุณาลองใหม่';
        takeBtn.disabled = false;
      }
    };

    outBtn.onclick = async () => {
      outBtn.disabled = true;
      stopHeartbeat();
      try { await window.AreWarinAPI?.sb?.auth?.signOut?.(); } catch {}
      hideLockModal();
      location.replace(location.pathname.includes('/register/') ? 'index.html?view=login' : 'register/index.html?view=login');
    };
  }

  async function callSession(op) {
    const sb = window.AreWarinAPI?.sb;
    if (!sb?.rpc) return null;
    const { data, error } = await sb.rpc('bioare_device_session30', {
      p: {
        op,
        deviceId: getDeviceId(),
        deviceLabel: getDeviceLabel()
      }
    });
    if (error) {
      if (/PGRST202|42883|bioare_device_session30/i.test(error.message || error.code || '')) return null;
      throw error;
    }
    return data;
  }

  function stopHeartbeat() {
    clearInterval(hbTimer);
    hbTimer = null;
  }

  function startHeartbeat() {
    stopHeartbeat();
    hbTimer = setInterval(async () => {
      if (!active || locked || document.hidden) return;
      try {
        const res = await callSession('heartbeat');
        if (res && !res.ok && (res.status === 'kicked' || res.status === 'conflict')) {
          stopHeartbeat();
          showLockModal(res);
        }
      } catch {}
    }, HEARTBEAT_MS);
  }

  async function verifyNow(op = 'check') {
    const sb = window.AreWarinAPI?.sb;
    if (!sb?.auth) return;
    try {
      const { data } = await sb.auth.getUser();
      if (!data?.user) {
        active = false;
        stopHeartbeat();
        hideLockModal();
        return;
      }
      active = true;
      const res = await callSession(op);
      if (!res) return;
      if (res.status === 'exempt') {
        stopHeartbeat();
        hideLockModal();
        return;
      }
      if (res.ok) {
        hideLockModal();
        startHeartbeat();
      } else if (res.status === 'conflict' || res.status === 'kicked') {
        stopHeartbeat();
        showLockModal(res);
      }
    } catch {}
  }

  async function release() {
    stopHeartbeat();
    active = false;
    try { await callSession('release'); } catch {}
  }

  function init() {
    const sb = window.AreWarinAPI?.sb;
    if (!sb?.auth) {
      setTimeout(init, 250);
      return;
    }
    verifyNow('check');
    sb.auth.onAuthStateChange((evt) => {
      if (evt === 'SIGNED_IN' || evt === 'TOKEN_REFRESHED') verifyNow('check');
      else if (evt === 'SIGNED_OUT') {
        active = false;
        stopHeartbeat();
        hideLockModal();
      }
    });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && active && !locked) verifyNow('heartbeat');
    });
    window.addEventListener('focus', () => {
      if (active && !locked) verifyNow('heartbeat');
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.BioDeviceLock30 = { verifyNow, release, getDeviceId, getDeviceLabel };
})();
