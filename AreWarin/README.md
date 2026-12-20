# AreWarin · BioAre

ปุ่มดูประวัติเต็มในหน้าแรกเปิด AreWarin/index.html และการ์ดแต่ละชิ้นเปิด work/project.html?slug=... หน้า folio/index.html ใช้ CV สองภาษาจากต้นฉบับและรองรับพิมพ์ A4

## อัปเดตจาก Folio

แก้ประวัติที่ folio/profile-data.json เนื้อหา CV ที่ folio/index.html และผลงานที่ work/work-data.js ในโฟลเดอร์ต้นทาง แล้วเปิด PowerShell ในโฟลเดอร์โปรเจกต์ BioAre ที่มี index.html

```powershell
node AreWarin/sync.cjs
```

คำสั่งจะอ่าน Documents/AreWarin-Folio-main ในบัญชีผู้ใช้ปัจจุบัน หรือระบุพาธต้นฉบับเป็นอาร์กิวเมนต์ได้ ตัวนำเข้าจะแทนที่ profile.js, folio/, work/project.html, สคริปต์ของ work และ shared/v16-studio.css จากต้นฉบับสาธารณะ โดยคงหน้าหลักของ AreWarin ภาพปก และธีม BioAre ไว้ ภาพใหม่เก็บใน work/assets ตามชื่อ art ของผลงาน ทั้งไฟล์ปก .webp และภาพย่อ -sm.webp

หลังแก้ให้สร้างชุดอัปโหลดด้วย node package-bioare.cjs แล้วอัปโหลดไฟล์เว็บใหม่ ไม่ต้องอัปโหลด Folio ต้นฉบับหรือไฟล์ CMS
