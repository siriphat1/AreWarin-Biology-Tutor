/* BioAre Release Checker + What's New Changelog & "ใหม่" Badges (v21.6.0) */
(() => {
  'use strict';
  const current = document.querySelector('meta[name=bioare-release]')?.content || '21.6.0';
  const footer = document.querySelector('#managerRelease') || document.querySelector('footer');
  const demo = !!document.getElementById('try') || !!window.BioDemo;
  const isManager = footer?.id === 'managerRelease';

  const RELEASE_ITEMS = [
    {
      ico: '🔑',
      title: 'เข้าสู่ระบบในแอปด้วยรหัส 6 หลัก (แก้เด้งไป Safari)',
      desc: 'ยืนยัน LINE แล้วรับรหัส 6 หลักกลับมาวางในแอป iPhone / iPad / มือถือครั้งเดียว ไม่เด้งไปเบราว์เซอร์และไม่ค้างอีกต่อไป',
      target: '#getApp'
    },
    {
      ico: '🍎',
      title: 'ปุ่มติดตั้งแอปสำหรับ iOS (iPhone / iPad)',
      desc: 'เพิ่มปุ่มติดตั้งเฉพาะ iOS พร้อมคู่มือ 3 ขั้นตอน และปุ่มคัดลอกลิงก์จาก LINE ไปเปิดใน Safari ได้ทันที',
      target: '#getApp'
    },
    {
      ico: '🎨',
      title: 'โฉมใหม่ BioAre Classphere พาสเทล',
      desc: 'ปรับบัตรนักเรียนโฮโลแกรม เมนูลอย การ์ดคอร์ส การ์ดแจ้งชำระ และหน้า Mito Wallet ใหม่ให้นุ่มละมุนอ่านง่ายขึ้น',
      target: '#hello'
    },
    {
      ico: '💳',
      title: 'แจ้งยอดผ่อนชำระ & อัปสลิปได้เองในหน้าสมาชิก',
      desc: 'ดูความคืบหน้าการผ่อน สแกน QR พร้อมเพย์ยอดอัตโนมัติ และแนบสลิปส่งให้ครูตรวจได้ทันที',
      target: '#extras16'
    },
    {
      ico: '📲',
      title: 'แจ้งเตือน LINE การ์ดน้องไมโทอัตโนมัติ',
      desc: 'ส่งการ์ดยืนยันเปิดคอร์ส ใบเสร็จ PDF สรุปเวลาเรียน และแจ้งเตือนก่อนเริ่มเรียน 30 นาทีทาง LINE OA',
      target: '#inbox'
    }
  ];

  const SEEN_KEY = 'bioare_seen_release_v21';
  const isUnseen = () => {
    try { return localStorage.getItem(SEEN_KEY) !== current; } catch { return false; }
  };
  const markSeen = () => {
    try { localStorage.setItem(SEEN_KEY, current); } catch {}
    document.querySelectorAll('.bio-whatsnew-pill').forEach((b) => b.classList.remove('is-unseen'));
  };

  function openWhatsNew() {
    document.querySelector('dialog.bio-whatsnew-dlg')?.remove();
    const d = document.createElement('dialog');
    d.className = 'bio-whatsnew-dlg';
    d.setAttribute('aria-label', 'อัปเดตใหม่ BioAre ' + current);
    d.innerHTML =
      '<div class="wn-head">' +
        '<div><span class="bio-new-badge">✨ อัปเดตใหม่</span><h2>มีอะไรใหม่ใน v' + current + '</h2></div>' +
        '<button type="button" class="wn-close" aria-label="ปิด">×</button>' +
      '</div>' +
      '<div class="wn-list">' +
        RELEASE_ITEMS.map((it, idx) =>
          '<button type="button" class="wn-item" data-wn-go="' + idx + '">' +
            '<span class="wn-ico">' + it.ico + '</span>' +
            '<span class="wn-copy"><b>' + it.title + ' <span class="bio-new-badge">ใหม่</span></b><small>' + it.desc + '</small></span>' +
            '<span class="wn-arrow">›</span>' +
          '</button>'
        ).join('') +
      '</div>' +
      '<button type="button" class="wn-ok">รับทราบ · เริ่มใช้งานเลย</button>';

    d.querySelector('.wn-close').onclick = () => d.close();
    d.querySelector('.wn-ok').onclick = () => d.close();
    d.querySelectorAll('[data-wn-go]').forEach((btn) => {
      btn.onclick = () => {
        const it = RELEASE_ITEMS[Number(btn.dataset.wnGo)];
        d.close();
        if (it?.target) {
          const el = document.querySelector(it.target);
          if (el && !el.hidden) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      };
    });
    d.onclose = () => { markSeen(); d.remove(); };
    d.addEventListener('click', (ev) => { if (ev.target === d) d.close(); });
    document.body.append(d);
    d.showModal();
  }

  // Mount "✨ ใหม่" What's New pill in student portal header
  if (!isManager) {
    const headerBrand = document.querySelector('header .brand');
    if (headerBrand) {
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = 'bio-whatsnew-pill' + (isUnseen() ? ' is-unseen' : '');
      pill.innerHTML = '<span class="wn-dot" aria-hidden="true"></span><span>✨ อัปเดตใหม่</span><span class="bio-new-badge">ใหม่</span>';
      pill.title = 'ดูรายการอัปเดตใหม่ BioAre v' + current;
      pill.onclick = openWhatsNew;
      headerBrand.after(pill);
    }
  }

  if (footer) {
    const label = document.createElement('small');
    const whatsBtn = document.createElement('button');
    const check = document.createElement('button');
    const status = document.createElement('span');
    label.textContent = '© ' + new Date().getFullYear() + ' BioAre · รุ่น ' + current;
    status.setAttribute('role', 'status');
    whatsBtn.type = 'button';
    whatsBtn.textContent = '✨ มีอะไรใหม่';
    whatsBtn.onclick = openWhatsNew;
    check.type = 'button';
    check.textContent = 'ตรวจสอบอัปเดต';
    footer.classList.add('release');
    if (!isManager) footer.append(label, whatsBtn, check, status);
    else footer.append(label, check, status);

    let available = '';
    async function inspect(manual) {
      if (check.disabled || available) return;
      if (demo) { status.textContent = 'ไฟล์ทดลองแบบออฟไลน์ อัปเดตได้จากแอป BioAre บนเว็บไซต์'; return; }
      check.disabled = true;
      if (manual) status.textContent = 'กำลังตรวจสอบ…';
      try {
        const response = await fetch('index.html', { cache: 'no-store', signal: AbortSignal.timeout(10000) });
        if (!response.ok) throw Error();
        const markup = await response.text();
        const next = markup.match(/<meta name="bioare-release" content="(\d+\.\d+\.\d+)">/)?.[1];
        if (!next) throw Error();
        const diff = next.split('.').map((v, i) => +v - Number(current.split('.')[i])).find((v) => v !== 0);
        if (diff > 0) {
          available = next;
          check.textContent = 'อัปเดตเป็น ' + next;
          status.textContent = 'มีเวอร์ชันใหม่พร้อมใช้งานแล้ว';
          const banner = document.createElement('button');
          banner.className = 'update-ready';
          banner.innerHTML = '<span class="bio-new-badge">ใหม่</span> อัปเดต BioAre เป็น ' + next + ' ↻';
          banner.onclick = () => check.click();
          if (!isManager) document.querySelector('header')?.after(banner);
        } else if (manual) {
          status.textContent = 'ใช้รุ่นล่าสุดแล้ว (v' + current + ')';
        }
      } catch {
        if (manual) status.textContent = 'ตรวจสอบไม่ได้ กรุณาลองใหม่เมื่อออนไลน์';
      } finally {
        check.disabled = false;
      }
    }

    check.onclick = async () => {
      if (!available) return inspect(true);
      if (!confirm('อัปเดต BioAre เป็น ' + available + ' และโหลดหน้าใหม่? ข้อมูลในฟอร์มที่ยังไม่ได้บันทึกจะหายไป')) return;
      check.disabled = true;
      try { const sw = await navigator.serviceWorker?.getRegistration(); await sw?.update(); } catch {}
      const url = new URL('index.html', location.href);
      url.searchParams.set('v', available);
      location.replace(url);
    };

    if (!demo && /^https?:$/.test(location.protocol)) {
      let checked = Date.now();
      inspect(false);
      const refresh = () => { if (!document.hidden && Date.now() - checked >= 300000) { checked = Date.now(); inspect(false); } };
      document.addEventListener('visibilitychange', refresh);
      setInterval(refresh, 300000);
    }
  }
})();
