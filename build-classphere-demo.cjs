const fs=require('fs'),read=f=>fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n'),write=(f,s)=>fs.writeFileSync(f,s);
const path=require('path');
const data=f=>'data:'+({webp:'image/webp',svg:'image/svg+xml',woff2:'font/woff2',ttf:'font/ttf'}[path.extname(f).slice(1)])+';base64,'+fs.readFileSync(f).toString('base64');
const css=['website/dream.css','register/member.css','register/club.css','register/classphere.css','register/campus.css','student/install.css','register/icons/css/all.min.css'].map(f=>read(f).replace(/url\(["']?([^"'\)]+)["']?\)/g,(_,s)=>{
 const name=path.join(path.dirname(f),s);
 if(!fs.existsSync(name)||(/\.webp$/i.test(name)&&!/(sky|books|systems-sm|learning-sm)\.webp/.test(name)))return 'none';
 return 'url("'+data(name)+'")';
})).join('\n');
const demoCss=`
@media(min-width:851px){.signed main{grid-template-areas:'hello hello' 'hub intro' 'courses time' 'account inbox' 'install inbox'}}

#try{display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap;padding:11px 12px;background:#44336e;color:#fff;font-size:14px}
#try button{padding:7px 15px;border:1px solid #b6a9e8;border-radius:25px}
#try button[aria-pressed=true]{color:#513582;background:white;font-weight:700}
#try small{color:#ede7ff;font-size:13px}header{padding:16px 0}.signed main{padding-top:0}
#demoPop h2{font-size:24px;margin:0 22px 14px 0}#demoContent h3{margin-top:13px}
#demoClose{position:absolute;top:16px;right:20px;font-size:24px}
#demoContent .choice{display:block;width:100%;padding:15px;margin-top:10px;border-radius:16px;background:#f2ecff;text-align:left}
#demoContent .choice:hover{background:#e7dcff}#demoContent p{margin:10px 0}
#mine .card button{margin-top:12px;font-size:14px}
@media(max-width:700px){#try{gap:7px;font-size:13px}#try small{width:100%;text-align:center}#try button{padding:6px 10px}}
@media print{#try,#demoPop{display:none!important}}`;
let html=read('register/index.html').replace(/<script[^>]*>[\s\S]*?<\/script>/g,'').replace(/<link[^>]+>/g,'').replace(/<title>.*?<\/title>/,'<title>ทดลองระบบสมาชิก · BioAre</title><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; connect-src \'none\'; style-src \'unsafe-inline\'; font-src data:; img-src data:; script-src \'unsafe-inline\'; form-action \'none\'">')
.replace('</head>',()=>'<style>'+css+demoCss+'</style></head>')
.replace('../student/mito-192.png','../website/assets/welcome.webp')
.replace(/src="\.\.\/website\/assets\/([^"]+)"/g,(_,f)=>'src="'+data('website/assets/'+f)+'"')
.replace('<body>',`<body><div id="try"><strong>โหมดทดลอง</strong><button data-sample="student">มีคอร์สแล้ว</button><button data-sample="hourly">รายชั่วโมง</button><button data-sample="fresh">สมาชิกใหม่</button><button data-sample="waiting">รอตรวจสอบ</button><button id="demoCheck">ลองลงเวลา</button><small>ข้อมูลจำลอง · รีเฟรชเพื่อเริ่มใหม่</small></div>`)
.replace(/<nav>[\s\S]*?<\/nav>/,'<nav><button id="logout">เริ่มใหม่</button></nav>').replace('href="../index.html#home"','href="#intro"')
.replace('href="../index.html#calendar"','href="#apply"').replace('>ตารางว่าง</a>','>ดูรอบเรียน</a>')
.replace(/<a href="\.\.\/Notify\/index.html".*?<\/a>/,'').replace(/<div class="links">.*?<\/div>/,'<div class="links"><a href="#schedule">ห้องเรียนและตารางเรียน ↗</a><a href="#apply">ลงคอร์สทดลอง →</a></div>')
.replace(/<footer>.*?<\/footer>/,'<footer>BioAre · ข้อมูลตัวอย่างสำหรับทดลองเท่านั้น</footer><dialog id="demoPop" aria-labelledby="demoTitle"><button id="demoClose" aria-label="ปิด">×</button><h2 id="demoTitle"></h2><div id="demoContent"></div></dialog>')
.replace('ใช้ชื่อนี้บนบัตรสมาชิกและใบสมัครใหม่ ชื่อในทะเบียนนักเรียนให้ติดต่อทีมงานเพื่อแก้ไข','ลองใช้ชื่อสมมติได้ ข้อมูลจะหายเมื่อรีเฟรชหน้า');
const member=read("register/member.js");
const runtime=member.slice(0,member.indexOf('function showAuth'))+'\n'+member.slice(member.indexOf("async function dashboard"),member.indexOf("async function boot"))+"\nbyId('print').onclick=()=>window.print();window.previewReady();";
const scripts=[read('classphere-demo.js'),read('Notify/calendar.js'),read('register/club.js'),read('register/campus.js'),read('register/progress.js').replace("const fallback='../website/assets/'","const fallback=demoArt // ").replace("const fallback=demoArt // ",()=> "const fallback='"+data('website/assets/welcome.webp')+"'; // ").replace("art.src='../website/assets/books.webp';",()=>"art.src='"+data('website/assets/books.webp')+"';"),runtime];
html=html.replace('</body>',()=>scripts.map(s=>'<script>'+s+'</script>').join('\n')+'</body>');
write('../BioAre-Member-Demo.html',html);console.log(html.length)