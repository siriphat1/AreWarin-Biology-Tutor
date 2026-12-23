// BioAre Manager Desktop App — Online-only Service Worker (never caches private admin pages or API replies)
self.addEventListener('install', (event) => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (event) => {
  if (event.request.mode !== 'navigate') return;
  event.respondWith(
    fetch(event.request).catch(
      () =>
        new Response(
          '<!doctype html><html lang="th"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>BioAre Manager</title><body style="text-align:center;padding:16vh 6%;color:#302956;background:#f6f3ff;font-family:sans-serif"><h2>BioAre Manager</h2><p>กรุณาเชื่อมต่ออินเทอร์เน็ตเพื่อใช้งานระบบหลังบ้าน</p><button onclick="location.reload()" style="padding:10px 22px;border:0;border-radius:99px;background:#6942c6;color:#fff;font-weight:700;cursor:pointer">ลองเชื่อมต่อใหม่</button></body></html>',
          { headers: { 'Content-Type': 'text/html;charset=utf-8', 'Cache-Control': 'no-store' } }
        )
    )
  );
});
