/* ============================================================================
   BioAre Automatic Video Clip Duration Detector (v30.13)
   - Detects exact duration (seconds) automatically from:
     1. Local .mp4 / .webm file upload (<video preload="metadata">)
     2. YouTube URLs (watch, youtu.be, shorts, embed) via YouTube IFrame API
     3. Vimeo URLs via public oEmbed JSON API
     4. Direct video URLs (.mp4, .webm, .m4v, Cloudflare R2/Stream)
   - For Google Drive links (which block cross-origin duration reads), shows a
     clear note + 1-tap minute presets and live MM:SS / H:MM:SS preview.
   ============================================================================ */
(() => {
  'use strict';

  let styleInjected = false;
  function ensureStyle() {
    if (styleInjected) return;
    styleInjected = true;
    const s = document.createElement('style');
    s.textContent = `
      .vd30-box{margin-top:6px;display:grid;gap:7px;padding:10px 12px;border-radius:14px;background:#f7f4ff;border:1px solid #e3daf9;font-size:12.5px;color:#4f3e82}
      .vd30-row{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
      .vd30-status{font-weight:700;color:#5538b5;line-height:1.4}
      .vd30-status.is-ok{color:#0b7549}
      .vd30-status.is-warn{color:#9a5b07}
      .vd30-btn{padding:5px 11px;border-radius:999px;border:1px solid #d5c7f7;background:#fff;color:#5436b3;font:700 12px "Anuphan","IBM Plex Sans Thai",sans-serif;cursor:pointer;white-space:nowrap}
      .vd30-btn:hover:not(:disabled){background:#efeaff}
      .vd30-btn:disabled{opacity:.55;cursor:not-allowed}
      .vd30-presets{display:flex;gap:5px;flex-wrap:wrap;align-items:center}
      .vd30-presets span{font-size:11.5px;color:#6e6196;font-weight:600}
      .vd30-chip{padding:3px 9px;border-radius:999px;border:1px solid #e2daf8;background:#fff;color:#5337ad;font:700 11.5px inherit;cursor:pointer}
      .vd30-chip:hover{background:#6745cc;color:#fff;border-color:#6745cc}
    `;
    document.head.append(s);
  }

  function fmtDurationTh(sec) {
    const n = Math.max(0, Math.round(Number(sec) || 0));
    if (!n) return 'ยังไม่ได้ระบุ';
    const h = Math.floor(n / 3600);
    const m = Math.floor((n % 3600) / 60);
    const s = n % 60;
    const clock = h > 0
      ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
      : `${m}:${String(s).padStart(2, '0')}`;
    const th = h > 0 ? `${h} ชม. ${m} นาที` : m > 0 ? `${m} นาที ${s} วินาที` : `${s} วินาที`;
    return `${clock} (${th} · ${n.toLocaleString('th-TH')} วินาที)`;
  }

  function parseYoutubeId(raw) {
    const s = String(raw || '').trim();
    if (!s) return '';
    try {
      const u = new URL(s);
      const h = u.hostname.toLowerCase().replace(/^www\./, '');
      if (h === 'youtu.be') return u.pathname.slice(1).split('/')[0] || '';
      if (h === 'youtube.com' || h === 'm.youtube.com' || h === 'youtube-nocookie.com') {
        if (u.searchParams.get('v')) return u.searchParams.get('v');
        const m = u.pathname.match(/\/(?:embed|shorts|live)\/([a-zA-Z0-9_-]{6,})/);
        if (m) return m[1];
      }
    } catch {}
    return '';
  }

  function isGoogleDriveUrl(raw) {
    try { return /(^|\.)drive\.google\.com$/i.test(new URL(String(raw || '').trim()).hostname); }
    catch { return false; }
  }

  function isVimeoUrl(raw) {
    try { return /(^|\.)vimeo\.com$/i.test(new URL(String(raw || '').trim()).hostname); }
    catch { return false; }
  }

  function probeVideoElement(src, revokeAfter = false) {
    return new Promise((resolve, reject) => {
      const v = document.createElement('video');
      v.preload = 'metadata';
      v.muted = true;
      if (!revokeAfter) v.crossOrigin = 'anonymous';
      let done = false;
      const cleanup = () => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        v.onloadedmetadata = null;
        v.onerror = null;
        v.removeAttribute('src');
        try { v.load(); } catch {}
        if (revokeAfter) try { URL.revokeObjectURL(src); } catch {}
      };
      const timer = setTimeout(() => {
        cleanup();
        reject(new Error('timeout'));
      }, 6500);
      v.onloadedmetadata = () => {
        const d = Number(v.duration);
        cleanup();
        if (Number.isFinite(d) && d > 0) resolve(Math.round(d));
        else reject(new Error('no_duration'));
      };
      v.onerror = () => {
        cleanup();
        reject(new Error('load_error'));
      };
      v.src = src;
    });
  }

  let ytApiPromise = null;
  function loadYoutubeApi() {
    if (window.YT?.Player) return Promise.resolve(window.YT);
    if (ytApiPromise) return ytApiPromise;
    ytApiPromise = new Promise((resolve, reject) => {
      const prev = window.onYouTubeIframeAPIReady;
      const timer = setTimeout(() => reject(new Error('yt_timeout')), 7000);
      window.onYouTubeIframeAPIReady = () => {
        clearTimeout(timer);
        if (typeof prev === 'function') try { prev(); } catch {}
        resolve(window.YT);
      };
      if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
        const sc = document.createElement('script');
        sc.src = 'https://www.youtube.com/iframe_api';
        sc.async = true;
        sc.onerror = () => { clearTimeout(timer); reject(new Error('yt_load_err')); };
        document.head.append(sc);
      }
    });
    return ytApiPromise;
  }

  async function probeYoutubeDuration(videoId) {
    const YT = await loadYoutubeApi();
    return new Promise((resolve, reject) => {
      const host = document.createElement('div');
      host.style.cssText = 'position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;opacity:0;pointer-events:none;overflow:hidden';
      const inner = document.createElement('div');
      host.append(inner);
      document.body.append(host);
      let player = null;
      let finished = false;
      const finish = (err, sec) => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        try { player?.destroy?.(); } catch {}
        host.remove();
        if (err) reject(err);
        else resolve(sec);
      };
      const timer = setTimeout(() => finish(new Error('yt_dur_timeout')), 7000);
      try {
        player = new YT.Player(inner, {
          width: '1',
          height: '1',
          videoId,
          playerVars: { autoplay: 0, controls: 0, rel: 0 },
          events: {
            onReady: (ev) => {
              const check = (tries) => {
                if (finished) return;
                const d = Number(ev.target?.getDuration?.() || 0);
                if (Number.isFinite(d) && d > 0) return finish(null, Math.round(d));
                if (tries <= 0) return finish(new Error('yt_no_duration'));
                setTimeout(() => check(tries - 1), 350);
              };
              check(6);
            },
            onError: () => finish(new Error('yt_player_error'))
          }
        });
      } catch (e) {
        finish(e);
      }
    });
  }

  async function probeVimeoDuration(url) {
    const res = await fetch('https://vimeo.com/api/oembed.json?url=' + encodeURIComponent(url));
    if (!res.ok) throw new Error('vimeo_err');
    const data = await res.json();
    const d = Number(data?.duration || 0);
    if (Number.isFinite(d) && d > 0) return Math.round(d);
    throw new Error('vimeo_no_dur');
  }

  async function detectFromFile(file) {
    if (!file || !file.size) throw new Error('no_file');
    const blobUrl = URL.createObjectURL(file);
    return probeVideoElement(blobUrl, true);
  }

  async function detectFromUrl(rawUrl) {
    const url = String(rawUrl || '').trim();
    if (!/^https?:\/\//i.test(url)) throw new Error('invalid_url');
    const ytId = parseYoutubeId(url);
    if (ytId) return { seconds: await probeYoutubeDuration(ytId), source: 'YouTube' };
    if (isVimeoUrl(url)) return { seconds: await probeVimeoDuration(url), source: 'Vimeo' };
    if (isGoogleDriveUrl(url)) return { seconds: 0, source: 'Google Drive', unsupported: true };
    return { seconds: await probeVideoElement(url, false), source: 'วิดีโอลิงก์ตรง' };
  }

  function attach(formEl) {
    if (!formEl) return;
    ensureStyle();
    const durInp = formEl.querySelector('input[name="duration"]');
    const urlInp = formEl.querySelector('input[name="videoUrl"]');
    const fileInp = formEl.querySelector('input[name="path"]');
    if (!durInp) return;

    // Remove previous widget if re-attached
    formEl.querySelector('.vd30-box')?.remove();

    const box = document.createElement('div');
    box.className = 'vd30-box';
    box.innerHTML = `
      <div class="vd30-row">
        <span class="vd30-status" data-vd-status></span>
        <button type="button" class="vd30-btn" data-vd-detect>↻ ตรวจความยาวอัตโนมัติ</button>
      </div>
      <div class="vd30-presets">
        <span>ตั้งด่วน:</span>
        ${[10, 15, 20, 30, 45, 60].map((m) => `<button type="button" class="vd30-chip" data-vd-min="${m}">${m} นาที</button>`).join('')}
      </div>
    `;
    const durLabel = durInp.closest('label') || durInp;
    durLabel.after(box);

    const statusEl = box.querySelector('[data-vd-status]');
    const detectBtn = box.querySelector('[data-vd-detect]');
    let seq = 0;

    const setStatus = (text, tone = '') => {
      statusEl.textContent = text;
      statusEl.className = 'vd30-status' + (tone ? ' is-' + tone : '');
    };

    const syncReadout = () => {
      const val = Number(durInp.value || 0);
      if (val > 0) setStatus(`⏱ ความยาวปัจจุบัน: ${fmtDurationTh(val)}`, 'ok');
      else setStatus('เลือกไฟล์วิดีโอหรือวางลิงก์ด้านบน เพื่อตรวจจับความยาวคลิปอัตโนมัติครับ');
    };

    const runDetect = async ({ prefer = 'auto' } = {}) => {
      const mySeq = ++seq;
      const file = fileInp?.files?.[0] || null;
      const url = String(urlInp?.value || '').trim();
      if (!file && !url) {
        syncReadout();
        return;
      }
      detectBtn.disabled = true;
      setStatus('⏳ กำลังตรวจสอบความยาวคลิปอัตโนมัติ…');
      try {
        if ((prefer === 'file' || (!url && file) || (prefer === 'auto' && file)) && file) {
          const sec = await detectFromFile(file);
          if (mySeq !== seq) return;
          durInp.value = String(sec);
          setStatus(`✓ ตรวจพบความยาวจากไฟล์อัตโนมัติ: ${fmtDurationTh(sec)}`, 'ok');
          return;
        }
        if (url) {
          const res = await detectFromUrl(url);
          if (mySeq !== seq) return;
          if (res.unsupported) {
            setStatus('ℹ️ ลิงก์ Google Drive ไม่เปิดเผยความยาวข้ามโดเมน · เลือกปุ่มตั้งด่วนด้านล่างหรือกรอกวินาทีได้เลยครับ', 'warn');
            return;
          }
          if (res.seconds > 0) {
            durInp.value = String(res.seconds);
            setStatus(`✓ ตรวจพบความยาวจาก ${res.source} อัตโนมัติ: ${fmtDurationTh(res.seconds)}`, 'ok');
            return;
          }
        }
        syncReadout();
      } catch {
        if (mySeq !== seq) return;
        setStatus('⚠️ อ่านความยาวจากลิงก์นี้ไม่ได้อัตโนมัติ (อาจเป็นคลิปส่วนตัวหรือติด CORS) · กรอกเองหรือกดปุ่มตั้งด่วนได้ครับ', 'warn');
      } finally {
        if (mySeq === seq) detectBtn.disabled = false;
      }
    };

    box.querySelectorAll('[data-vd-min]').forEach((chip) => {
      chip.onclick = () => {
        const sec = Number(chip.dataset.vdMin) * 60;
        durInp.value = String(sec);
        setStatus(`✓ ตั้งความยาวคลิปเป็น ${fmtDurationTh(sec)}`, 'ok');
      };
    });

    detectBtn.onclick = () => runDetect({ prefer: 'auto' });
    durInp.addEventListener('input', syncReadout);

    if (fileInp) {
      fileInp.addEventListener('change', () => {
        if (fileInp.files?.[0]) runDetect({ prefer: 'file' });
      });
    }
    if (urlInp) {
      let debounce = null;
      urlInp.addEventListener('input', () => {
        clearTimeout(debounce);
        const val = urlInp.value.trim();
        if (!/^https?:\/\//i.test(val)) return;
        debounce = setTimeout(() => runDetect({ prefer: 'url' }), 450);
      });
      urlInp.addEventListener('paste', () => {
        clearTimeout(debounce);
        debounce = setTimeout(() => runDetect({ prefer: 'url' }), 180);
      });
    }

    syncReadout();
  }

  window.BioVideoDuration30 = { attach, detectFromFile, detectFromUrl, fmtDurationTh };
})();
