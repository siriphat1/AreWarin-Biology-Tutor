'use strict';
(() => {
  const init = () => {
    const vid = document.getElementById('bioareIntroVideo');
    const overlay = document.getElementById('bioareIntroOverlay');
    const durEl = document.getElementById('bioareIntroDur');
    if (!vid || !overlay) return;

    const fmtDur = (sec) => {
      const n = Math.round(Number(sec) || 0);
      if (!n) return '01:24';
      const m = Math.floor(n / 60);
      const s = n % 60;
      return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
    };

    vid.addEventListener('loadedmetadata', () => {
      if (durEl && Number.isFinite(vid.duration) && vid.duration > 0) {
        durEl.textContent = fmtDur(vid.duration);
      }
      if (vid.videoWidth && vid.videoHeight) {
        const isPortrait = vid.videoHeight > vid.videoWidth;
        vid.style.aspectRatio = isPortrait ? '9 / 16' : `${vid.videoWidth} / ${vid.videoHeight}`;
        if (isPortrait) vid.style.maxHeight = '540px';
      }
    });

    overlay.addEventListener('click', () => {
      overlay.hidden = true;
      vid.play().catch(() => {});
    });

    vid.addEventListener('play', () => {
      overlay.hidden = true;
    });
    vid.addEventListener('ended', () => {
      overlay.hidden = false;
    });
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
