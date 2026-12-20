// Classphere is online-only. Never store private pages, sessions or API replies.
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  await caches.delete('arewarin-student-v16');
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  if(event.request.mode!=='navigate')return;
  event.respondWith(fetch(event.request).catch(()=>new Response(
    '<!doctype html><html lang="th"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>BioAre Classphere</title><body style="text-align:center;padding:15vh 5%;color:#514384;background:#f5efff;font-family:sans-serif"><h2>BioAre Classphere</h2><p>เชื่อมต่ออินเทอร์เน็ตเพื่อเปิดห้องเรียน</p><button onclick="location.reload()">ลองอีกครั้ง</button></body></html>',
    {headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'}})));
});
