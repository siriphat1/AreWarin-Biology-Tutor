# BioAre · ย้ายไป Vercel โปรเจกต์เดิมของ Notify

## ชุดที่จะใช้

ใช้เฉพาะโฟลเดอร์ VERCEL หรือแตก BioAre-Vercel.zip แล้วเข้าโฟลเดอร์ที่มี vercel.json, package.json, api และ public ทั้งหมดอยู่ด้วยกัน ห้ามใช้แค่ public เพราะ AI และ LINE ต้องมี API ฝั่งเซิร์ฟเวอร์ ห้ามวาง SQL, ไฟล์ .env, ข้อมูลลับ หรือสำเนา Notify ทั้งโปรเจกต์ลงใน public

หน้าเว็บอยู่ที่ public/index.html, สมาชิก public/register, ห้องเรียน public/student, แบบประเมิน public/Form, LINE public/Notify, โปรไฟล์ public/AreWarin และศูนย์จัดการ public/manager

## ขั้นตอนก่อนสลับเว็บจริง

1. สำรองข้อมูล Supabase เดิมของ BioAre และจด deployment ปัจจุบันของ Notify ไว้เผื่อย้อนกลับ ระบบเก่าที่ใช้ Cloudflare D1 ไม่ได้ถูกย้ายข้อมูลมาด้วย ตรวจว่าไม่มีบริการเก่าที่ต้องใช้ต่อที่โดเมนเดิม โดยเฉพาะ webhook ของ LINE และระบบจ่ายเงิน
2. เปิด SQL Editor ของโปรเจกต์ BioAre ที่มี Student OS และสมาชิกเดิม ตรวจ Project Ref เป็น ihmiqtwclnqrezsnswfz แล้วรัน SQL/00_CHECK.sql ก่อน ไฟล์นี้ตรวจชื่อเท่านั้น อย่ารันข้อความสคีมาที่ส่งมา ชุดนี้ใช้ฐานเดิม ห้ามรัน full_setup ซ้ำ
   - ตรวจว่ามี is_manager, aw_my_student_id, student_v11_bootstrap และตารางเดิมของ Student OS หากขาดให้ตรวจรุ่นของระบบเดิมก่อน
   - หากไม่มี bioare_sync_membership หรือ bioare_membership_requests ให้รัน 01_BIOARE_MEMBERSHIP.sql
   - หากไม่มี bioare_site หรือ bioare_manager_members ให้รัน 02_BIOARE_STUDIO.sql ต่อจาก 01
   - เปิดใช้ LINE และน้อง Mito ด้วย 03_BIOARE_NOTIFY.sql แล้ว 04_BIOARE_MITO.sql
   - 05_FORM_IF_MISSING.sql เฉพาะเมื่อไม่มีระบบ Form ถ้ามีแบบประเมินใช้อยู่ให้ข้ามและตรวจฐานก่อน รักษาสิทธิ์ speaker_feedback_admins ของบัญชีที่อนุญาต
   - รัน 00_CHECK.sql อีกครั้งเพื่อตรวจผล ไม่ต้องรัน SQL ของ Notify รุ่น awt_* และห้ามนำ CLOUDFLARE/bioare.sql ไปรันใน Supabase
3. เข้า Vercel โปรเจกต์ Notify เดิมที่ผูกกับ notify-arewarin.vercel.app ตรวจ Environment Variables ใน Production และ Preview ที่จะใช้ทดสอบ ต้องเป็นโปรเจกต์เดิมเพื่อใช้ค่าที่บันทึกไว้ ตรวจชื่อคีย์โดยไม่คัดลอกค่าไปในโค้ดหรือแชต

| ตัวแปร | การใช้งาน |
| --- | --- |
| GEMINI_API_KEY | คีย์เดิมของ AI ใช้บนเซิร์ฟเวอร์เท่านั้น |
| SERINE_AI_MODEL | อ่านชื่อโมเดลเดิมได้ หรือกำหนด MITO_MODEL เพื่อเลือกโมเดล Gemini อื่นที่ใช้ได้กับคีย์ |
| LINE_LOGIN_CHANNEL_ID, LINE_CHANNEL_ACCESS_TOKEN | ใช้ค่าเดิมเมื่อเป็น LINE Login และ OA ของสถาบันภายใต้ Provider เดียวกัน |
| LINE_LIFF_ID | ไม่ต้องเพิ่มถ้าใช้แอป 2012751475-thGKAhuL เดิม |
| CRON_SECRET | ค่าที่งานส่งแจ้งเตือนเดิมใช้ |
| SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY | ต้องชี้มาที่ BioAre หากของเดิมชี้คนละที่ ให้เพิ่ม BIOARE_SUPABASE_URL และ BIOARE_SUPABASE_SERVICE_ROLE_KEY ของ BioAre เป็นคู่ คงตัวแปรเดิมไว้สำหรับย้อนกลับ |
| BIOARE_SITE_URL | ค่าเริ่มต้น https://bioare.online สำหรับลิงก์ในการ์ด LINE หากเปลี่ยนให้ใส่โดเมน HTTPS จริงโดยไม่มี / ท้าย |

อย่าคัดลอก .env เดิมทับทั้งหมด ค่า SUPABASE_URL ในไฟล์ Notify บนเครื่องไม่ตรงกับ BioAre แอปใช้ Supabase ตัวเดิมของ BioAre ต่อไป ไม่ต้อง deploy Edge Function bioare-notify เพิ่มเมื่อใช้ API ของชุด Vercel นี้ คง Edge Functions เดิมของการสมัครและระบบอื่นไว้

4. ตั้ง Framework Preset เป็น Other, Root Directory อยู่ระดับ vercel.json, Output Directory เป็น public ใช้ค่า build เริ่มต้น อย่าใช้ rewrite ของ Notify ที่ส่ง /api ไป Cloudflare หากใช้ Git ให้แทนที่เนื้อหาใน branch สำหรับทดสอบด้วย **เนื้อหาใน VERCEL ทั้งชุด** ห้ามรวม vercel.json เก่ากับใหม่ ตรวจการตั้งค่า Git ของโปรเจกต์เพื่อป้องกัน branch เดิมทับเว็บ ถ้าลงจากเครื่องโดยตรง ให้เปิด PowerShell ภายในโฟลเดอร์ VERCEL

```powershell
npx vercel login
npx vercel link
npx vercel deploy
```

เลือกทีมและลิงก์ไปโปรเจกต์ Notify เดิม ตรวจ Preview ก่อน เมื่อพร้อมให้ใช้ `npx vercel deploy --prod` การสั่งครั้งนี้เปลี่ยนเว็บจริง ควรทำหลังตรวจระบบเดิมแล้ว หากแก้ Environment Variables ให้สร้าง deployment ใหม่

5. เพิ่ม bioare.online และ www.bioare.online ใน Settings → Domains ของ Vercel แล้วตั้ง DNS ตามที่หน้านั้นแสดง รอ HTTPS ใช้งานได้ก่อนเลิกใช้ GitHub Pages เก็บระเบียนอีเมลไว้ตามเดิม ตรวจ Supabase Authentication → URL Configuration ให้ Site URL เป็น https://bioare.online และอนุญาต URL กลับเข้าระบบที่ https://bioare.online/register/index.html คง URL ที่ระบบเดิมยังใช้
6. ตั้ง LIFF Endpoint URL ให้ตรงกับ https://bioare.online/Notify/index.html และ scope openid กับ profile ตรวจ LINE OA ที่ https://lin.ee/JLiQSeC ก่อนเปิดจริง สมาชิกเข้าสู่ระบบด้วยอีเมลครั้งแรกแล้วไปที่การแจ้งเตือน → ตั้งค่า LINE → ยืนยันเชื่อม ครั้งถัดไปเข้าสู่ระบบด้วย LINE ได้ การเชื่อมโยงในฐาน Notify เดิมไม่ถูกคัดลอกอัตโนมัติ ระบบนี้ใช้ LIFF และ push ไม่รับ webhook แชตเก่า /api/line หากใช้อยู่ ให้รักษาปลายทาง webhook เก่าไว้แยกต่างหากก่อนเปลี่ยน deployment
7. งานอัตโนมัติ ใช้ GitHub Actions เดิมได้ถ้ายังรันทุก 5 นาทีและ URL https://notify-arewarin.vercel.app/api/line-cron ยังเป็นโปรเจกต์นี้ ตรวจ AWT_CRON_SECRET ตรงกับ CRON_SECRET ถ้าเลิกใช้ GitHub ให้ตั้ง scheduler อื่นส่ง GET /api/line-cron พร้อม Authorization Bearer จาก CRON_SECRET โดยเก็บค่าในระบบ Secrets เท่านั้น ใช้เพียงตัวเดียว ระบบส่งเฉพาะหัวข้อรายการใหม่ที่ยังไม่อ่านใน portal_notifications หลังเชื่อม ภายใน 12 ชั่วโมง ต้องมี Student OS สร้างการแจ้งเตือนอยู่แล้ว
8. เข้า /manager/index.html ด้วยบัญชีผู้จัดการ เมนู Notify และ Mito AI เปิดคิว LINE เมื่อพร้อม (ค่าเริ่มต้นปิด) ตรวจโควตา AI เริ่มต้น 300 คำขอต่อวันทั้งเว็บ ปรับได้ มีเพดาน 8 คำขอต่อนาทีต่อ IP การนับรวมความพยายามที่ไปถึงเซิร์ฟเวอร์ผู้ให้บริการแต่ตอบไม่สำเร็จ ระบบไม่นำเนื้อหาแชตไปบันทึกในฐานข้อมูลและส่งเฉพาะข้อความ บทสนทนาล่าสุด หัวข้อหน้า และรายชื่อคอร์สสาธารณะไป Gemini
9. ทดสอบกับบัญชีที่ได้รับอนุญาต ตั้งแต่สมัคร / ชื่อบนบัตร / ลงคอร์ส / นัดเรียน / อ่านแจ้งเตือน / LINE / สนทนากับน้อง Mito / แบบประเมิน ผู้จัดการ Form ใช้บัญชี Manager เดียวกัน แต่ต้องมีสิทธิ์ speaker_feedback_admins ด้วย ทดสอบผ่าน HTTPS ไม่ใช้ file:// สำหรับเซสชันร่วมข้ามหน้า

## Cloudflare เดิม

Supabase Auth ของ BioAre ยังคงใช้โปรเจกต์เดิมทั้งนักเรียนและผู้จัดการ วิธีนี้ไม่เปลี่ยน DNS และไม่ทับ Worker arewarin-os เดิม ใช้ D1 ชื่อ arewarin-tutor-db ที่มีอยู่แล้ว แยก Worker ชื่อ bioare-media และตาราง bioare_mito_meter เก็บตัวนับรายนาทีและยอดรายวัน ไม่มีชื่อนักเรียนหรือข้อความ ใช้งานบนบัญชี Cloudflare เดียวกับ Notify ตรวจชื่อและ ID จาก wrangler.jsonc ก่อนรัน

เปิด PowerShell ใน CLOUDFLARE

```powershell
npx wrangler login
npx wrangler d1 list
npx wrangler d1 execute arewarin-tutor-db --remote --file=bioare.sql
npx wrangler deploy
npx wrangler secret put BIOARE_EDGE_SECRET
```

ตั้ง BIOARE_EDGE_SECRET เป็นค่าสุ่มใหม่ที่เก็บในระบบจัดการรหัสผ่าน แล้วตั้ง Vercel ให้มี BIOARE_EDGE_SECRET ค่าเดียวกัน และ BIOARE_EDGE_URL เป็น URL HTTPS ของ Worker bioare-media ที่แสดงหลัง deploy จากนั้น deploy Vercel ใหม่ เมื่อเปิดแล้ว ตัวนับ AI จะใช้ D1 และหยุดตอบชั่วคราวหากติดต่อ Worker ไม่ได้เพื่อป้องกันการคิดเกินโควตา ถ้ายังไม่ตั้งคู่นี้จะใช้ Supabase สำหรับตัวนับและล้างข้อมูลเก่าอัตโนมัติ ค่าใช้งานวันนี้เริ่มนับแยกเมื่อเปลี่ยนที่เก็บ แนะนำให้เปลี่ยนก่อนเปิดบริการ

### ภาพปกและแบนเนอร์ใหม่ (เลือกเปิดได้)

ไม่พบการผูก R2 ในไฟล์เดิม ถ้ามี bucket อยู่แล้ว ให้แก้ bucket_name ใน with-r2.jsonc และใช้ bucket สำหรับภาพสาธารณะเท่านั้น มิฉะนั้นตรวจค่าใช้จ่ายแล้วสร้าง bucket ใน Cloudflare หากต้องการเปิดใช้

```powershell
npx wrangler r2 bucket create bioare-public-media
npx wrangler deploy --config with-r2.jsonc
```

ที่ Vercel เพิ่ม BIOARE_R2=1 แล้ว deploy ใหม่ ตรวจใน Manager → Notify และ AI ว่าขึ้น Cloudflare D1 และ R2 รูปที่อัปโหลดใหม่ผ่าน Manager เช่นปกคอร์ส ภาพครู และแบนเนอร์ รับเฉพาะ JPG, PNG, WebP ไม่เกิน 3.4 MB ไฟล์เดิมและเอกสารส่วนตัวจะไม่ถูกย้ายหรือลบ หากยังไม่เปิด R2 ภาพจะเข้า Supabase Storage ตามเดิม ส่วนวิดีโอ BioCourse และไฟล์เรียนส่วนตัวต้องออกแบบสิทธิ์แยกก่อนใช้งาน การตอบ AI อาศัย Gemini ไม่ได้เก็บคำตอบที่ D1

[Cloudflare D1](https://developers.cloudflare.com/d1/get-started/) · [R2](https://developers.cloudflare.com/r2/api/workers/workers-api-usage/) · [Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/)

## เอกสาร

[ตัวแปร Vercel](https://vercel.com/docs/environment-variables) · [การ deploy](https://vercel.com/docs/cli/deploy) · [โดเมน](https://vercel.com/docs/domains/working-with-domains/add-a-domain) · [Supabase Redirect](https://supabase.com/docs/guides/auth/redirect-urls) · [LINE LIFF](https://developers.line.biz/en/docs/liff/opening-liff-app/)

แก้ต้นฉบับใน AreWarin-Biology-Tutor-main แล้วใช้ Node 24 ขึ้นไปรัน node package-bioare.cjs เพื่อสร้างชุดใหม่ เมื่อแก้ Folio ต้นทาง ใช้ node AreWarin/sync.cjs ก่อนแพ็ก
