'use strict';
(() => {
  const $ = (id) => document.getElementById(id);
  const token = (new URLSearchParams(location.search).get('t') || '').trim();

  function setStatus(status, hasSlip) {
    const pill = $('payStatusPill');
    pill.className = 'pay30-pill';
    if (status === 'paid') {
      pill.textContent = '✓ ชำระเรียบร้อยแล้ว';
      pill.classList.add('is-paid');
      $('paySlipBox').hidden = true;
    } else if (status === 'slip_submitted' || hasSlip) {
      pill.textContent = '📎 ส่งสลิปแล้ว · รอตรวจสอบ';
      pill.classList.add('is-slip');
    } else if (status === 'cancelled') {
      pill.textContent = 'ยกเลิกรายการแล้ว';
      pill.classList.add('is-err');
      $('paySlipBox').hidden = true;
    } else {
      pill.textContent = 'รอชำระเงิน';
    }
  }

  function compressImage(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(Error('อ่านไฟล์ภาพไม่ได้'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(Error('ไฟล์รูปภาพไม่ถูกต้อง'));
        img.onload = () => {
          const maxSide = 960;
          let w = img.width, h = img.height;
          if (Math.max(w, h) > maxSide) {
            const scale = maxSide / Math.max(w, h);
            w = Math.round(w * scale); h = Math.round(h * scale);
          }
          const c = document.createElement('canvas');
          c.width = w; c.height = h;
          c.getContext('2d').drawImage(img, 0, 0, w, h);
          const out = c.toDataURL('image/jpeg', 0.78);
          if (out.length > 520000) resolve(c.toDataURL('image/jpeg', 0.6));
          else resolve(out);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function boot() {
    if (!token || token.length < 16) {
      $('payStatusPill').textContent = 'ไม่พบใบแจ้งยอด';
      $('payStatusPill').classList.add('is-err');
      $('payStateBox').innerHTML = '<h2 style="margin:0 0 6px;color:#352767">ไม่พบลิงก์ใบแจ้งยอด</h2><p style="margin:0;color:#6f6592">กรุณาตรวจสอบลิงก์ที่ได้รับจากสถาบัน BioAre หรือติดต่อทาง LINE OA ครับ</p>';
      return;
    }
    const sb = window.AreWarinAPI?.sb;
    if (!sb || !window.BioParentQR) {
      $('payStateBox').innerHTML = '<p style="color:#b0234d">เชื่อมต่อระบบไม่สำเร็จ กรุณารีเฟรชหน้าใหม่อีกครั้ง</p>';
      return;
    }
    const { data, error } = await sb.rpc('bioare_parent_bill_get30', { p_token: token });
    if (error || !data?.token) {
      $('payStatusPill').textContent = 'ไม่พบรายการ';
      $('payStatusPill').classList.add('is-err');
      $('payStateBox').innerHTML = '<h2 style="margin:0 0 6px;color:#352767">ไม่พบใบแจ้งยอดนี้ในระบบ</h2><p style="margin:0;color:#6f6592">ลิงก์อาจถูกยกเลิกหรือไม่ถูกต้อง กรุณาติดต่อสถาบัน BioAre ครับ</p>';
      return;
    }

    document.title = `ใบแจ้งยอด ${data.studentName} · ฿${window.BioParentQR.fmtMoney(data.amount)} | BioAre`;
    $('payStateBox').hidden = true;
    $('payMain').hidden = false;
    setStatus(data.status, data.hasSlip);

    const canvas = $('payCanvas');
    window.BioParentQR.drawBillCard(canvas, data);

    $('paySavePng').onclick = () => {
      const a = document.createElement('a');
      a.download = 'BioAre-QR-' + (data.studentName || 'bill').replace(/[\\/:*?"<>|\s]+/g, '_') + '.png';
      a.href = canvas.toDataURL('image/png');
      a.click();
    };

    let slipDataUrl = '';
    $('paySlipFile').onchange = async (e) => {
      const f = e.target.files?.[0];
      const prev = $('paySlipPrev'), msg = $('paySlipMsg');
      if (!f) { slipDataUrl = ''; prev.hidden = true; return; }
      msg.textContent = 'กำลังเตรียมภาพสลิป…';
      try {
        slipDataUrl = await compressImage(f);
        prev.querySelector('img').src = slipDataUrl;
        prev.hidden = false;
        msg.textContent = '✓ พร้อมส่งสลิปแล้ว กดปุ่ม “ส่งสลิปให้สถาบันตรวจสอบ” ด้านล่างได้เลย';
      } catch (err) {
        slipDataUrl = ''; prev.hidden = true;
        msg.textContent = err?.message || 'อ่านรูปภาพไม่สำเร็จ';
      }
    };

    $('paySlipForm').onsubmit = async (ev) => {
      ev.preventDefault();
      const note = $('paySlipForm').elements.note.value.trim();
      const msg = $('paySlipMsg'), btn = $('paySlipSubmit');
      if (!slipDataUrl && !note) {
        msg.textContent = 'กรุณาแนบรูปสลิป หรือกรอกหมายเหตุการโอนก่อนกดส่งครับ';
        return;
      }
      btn.disabled = true; msg.textContent = 'กำลังส่งข้อมูลการชำระเงิน…';
      try {
        const res = await sb.rpc('bioare_parent_bill_submit30', { p_token: token, p_slip: slipDataUrl || null, p_note: note || null });
        if (res.error) throw res.error;
        setStatus('slip_submitted', true);
        msg.textContent = '✓ ส่งสลิปเรียบร้อยแล้ว ขอบคุณครับ ทีมงาน BioAre จะตรวจสอบและยืนยันยอดให้โดยเร็ว';
      } catch (err) {
        msg.textContent = err?.message || 'ส่งไม่สำเร็จ กรุณาลองใหม่หรือส่งทาง LINE OA แทนได้ครับ';
      } finally { btn.disabled = false; }
    };
  }

  window.addEventListener('DOMContentLoaded', () => boot().catch(() => {}));
})();
