/* Phase 02 — public-facing draft content. Replace and verify before publishing.
   This structure is CMS-ready: projects keyed by slug; localized editorial fields. */
window.WORK_DATA = Object.freeze({
  categories: ['all','research','digital','education','systems'],
  projects: [
    {
      slug: 'cpgenome', number:'01', category:'research', year:'2026',
      art:'genome', size:'large', tone:'mist', status:'in-progress',
      tags:['PLANT GENOMICS','RESEARCH'],
      th:{
        title:'Chloroplast Genome',subtitle:'อ่านเรื่องราวความหลากหลายของพืชผ่านจีโนมคลอโรพลาสต์',
        short:'วิเคราะห์ข้อมูลจีโนมพืช เพื่อสำรวจความแปรผันและค้นหาบริเวณที่มีศักยภาพสำหรับการพัฒนาเครื่องหมายจำเพาะ',
        discipline:'งานวิจัย · ชีวสารสนเทศ',role:'การศึกษาและวิเคราะห์จีโนมคลอโรพลาสต์',status:'อยู่ระหว่างดำเนินงาน',
        challengeTitle:'จากลำดับเบสสู่คำถามทางชีววิทยา',
        challenge:'ข้อมูลลำดับจีโนมมีรายละเอียดจำนวนมาก ความท้าทายคือการจัดระเบียบ ตรวจสอบคุณภาพ และเปรียบเทียบข้อมูลอย่างเป็นระบบ เพื่อให้ผลการวิเคราะห์สามารถตีความทางชีววิทยาได้',
        approachTitle:'Research approach',
        approach:[['01','Assemble','ประกอบลำดับจีโนมคลอโรพลาสต์จากข้อมูลการหาลำดับดีเอ็นเอ'],['02','Validate','ตรวจสอบคุณภาพ การกำกับยีน และโครงสร้างจีโนม'],['03','Compare','เปรียบเทียบโครงสร้างและบริเวณแปรผันเพื่อระบุเครื่องหมายที่น่าสนใจ']],
        methods:['Genome assembly','Annotation QC','Comparative genomics','Marker discovery'],
        note:'เนื้อหานี้เป็นตัวอย่างการจัดหน้า Case Study ตามหัวข้องานวิจัย ยังไม่ใช่รายงานผลวิจัยฉบับสมบูรณ์',
        outcomeTitle:'สิ่งที่กำลังพัฒนา',outcome:'ชุดการวิเคราะห์เชิงเปรียบเทียบและแผนภาพจีโนมสำหรับนำไปตรวจสอบและอภิปรายผลในงานวิจัย'
      },
      en:{
        title:'Chloroplast Genome',subtitle:'Exploring plant diversity through chloroplast genomics.',
        short:'An exploration of chloroplast genome variation and candidate regions for species-specific marker discovery.',
        discipline:'Research · Bioinformatics',role:'Chloroplast genome study and analysis',status:'In progress',
        challengeTitle:'From sequences to biological questions',
        challenge:'Genome sequencing produces large amounts of information. The challenge is to assemble, validate and compare these data systematically so that sequence variation can be interpreted biologically.',
        approachTitle:'Research approach',
        approach:[['01','Assemble','Assemble chloroplast genome sequences from next-generation sequencing reads.'],['02','Validate','Review assembly quality, annotation, and genome structure.'],['03','Compare','Explore structural variation and candidate marker regions across genomes.']],
        methods:['Genome assembly','Annotation QC','Comparative genomics','Marker discovery'],
        note:'Editorial case-study draft based on the research topic; not a final research report or confirmed result.',
        outcomeTitle:'Work in development',outcome:'Comparative analysis outputs and genome visualizations intended for validation and interpretation.'
      }
    },
    {
      slug:'aclab',number:'02',category:'digital',year:'2026',art:'lab',size:'small',tone:'ink',status:'ongoing',
      liveUrl:'https://theaclab.in.th',
      tags:['THEACLAB.IN.TH','LEAD DEVELOPER','SCIENCE WEB'],
      th:{
        title:'The AC Lab (theaclab.in.th)',subtitle:'ผู้พัฒนาเว็บไซต์และระบบดิจิทัลของห้องปฏิบัติการวิจัย theaclab.in.th',
        short:'พัฒนาและออกแบบเว็บไซต์ห้องปฏิบัติการ theaclab.in.th เชื่อมโยงงานวิจัย บุคลากร บทความ และระบบดิจิทัลเข้าด้วยกัน',
        discipline:'เว็บไซต์ · ระบบดิจิทัลห้องปฏิบัติการ',role:'ผู้พัฒนาเว็บไซต์และสถาปัตยกรรมระบบ (Lead Web Developer)',status:'เปิดใช้งานจริง (theaclab.in.th)',
        challengeTitle:'ถ่ายทอดงานวิจัยสู่แพลตฟอร์มดิจิทัลจริง',
        challenge:'เนื้อหางานวิจัยมักกระจายอยู่ตามหลายช่องทาง จึงพัฒนาเว็บไซต์ theaclab.in.th ให้มีสถาปัตยกรรมข้อมูลที่ชัดเจน โหลดเร็ว รองรับทุกอุปกรณ์ และช่วยให้ผู้ชมค้นพบผลงาน บุคลากร และความร่วมมือได้สะดวก',
        approachTitle:'Development approach',
        approach:[['01','Architecture','ออกแบบโครงสร้างข้อมูลสำหรับงานวิจัย บุคลากร และบทความวิชาการ'],['02','UI & Engineering','พัฒนาหน้าเว็บแบบ Responsive ที่ทันสมัยและอ่านง่ายทั้งไทยและอังกฤษ'],['03','Deploy & Scale','เผยแพร่ระบบจริงบนโดเมน theaclab.in.th พร้อมรองรับการต่อยอดเครื่องมือ AI และ CMS']],
        methods:['Web Development','Information Architecture','Responsive UI','theaclab.in.th'],
        note:'พัฒนาและดูแลระบบโดย สุธาวริน ศิริภัทราณิชา — สามารถเข้าชมเว็บไซต์จริงได้ที่ https://theaclab.in.th',
        outcomeTitle:'ผลลัพธ์ที่ใช้งานจริง',outcome:'เว็บไซต์ theaclab.in.th ที่นำเสนออัตลักษณ์และงานวิจัยของห้องปฏิบัติการอย่างเป็นระบบ พร้อมขยายต่อสู่ระบบจัดการเนื้อหาและเครื่องมือดิจิทัล'
      },
      en:{
        title:'The AC Lab (theaclab.in.th)',subtitle:'Lead web developer & digital systems creator for theaclab.in.th.',
        short:'Designed and developed the official research laboratory website at theaclab.in.th connecting research, people, and knowledge.',
        discipline:'Web · Laboratory Digital Systems',role:'Lead Web Developer & Systems Architect',status:'Live (theaclab.in.th)',
        challengeTitle:'Translating laboratory science into a live platform',
        challenge:'Research materials are often scattered across channels. I engineered theaclab.in.th with clean information architecture so visitors can easily discover projects, team members, and collaboration opportunities.',
        approachTitle:'Development approach',
        approach:[['01','Architecture','Structured research themes, team profiles, and academic stories.'],['02','UI & Engineering','Built a fast, responsive modern web experience with clean typography.'],['03','Deploy & Scale','Launched live at theaclab.in.th with room for CMS and AI-assisted learning tools.']],
        methods:['Web Development','Information Architecture','Responsive UI','theaclab.in.th'],
        note:'Developed by Suthawarin Siriphattharanicha — live at https://theaclab.in.th',
        outcomeTitle:'Live platform',outcome:'A production laboratory website at theaclab.in.th showcasing research identity and supporting ongoing digital expansion.'
      }
    },
    {
      slug:'learning',number:'03',category:'education',year:'2026',art:'learning',size:'small',tone:'silver',status:'concept',
      tags:['LEARNING DESIGN','EDUCATION'],
      th:{
        title:'Learning by Design',subtitle:'ออกแบบการเรียนรู้ที่เปลี่ยนแนวคิดให้จับต้องได้',
        short:'แนวทางการสอนที่เชื่อมแนวคิดการวิเคราะห์ระบบกับกิจกรรมกลุ่ม แบบฝึกหัด และตัวอย่างจากชีวิตประจำวัน',
        discipline:'การศึกษา · Instructional Design',role:'การออกแบบเนื้อหาและกิจกรรมการเรียนรู้',status:'ตัวอย่างแนวคิด',
        challengeTitle:'ความเข้าใจเกิดจากการลงมือทำ',
        challenge:'แนวคิดนามธรรมของการวิเคราะห์และออกแบบระบบอาจเข้าใจยาก จึงต้องแปลงเนื้อหาเป็นสถานการณ์ที่ผู้เรียนคุ้นเคยและกิจกรรมที่ค่อย ๆ เพิ่มระดับความท้าทาย',
        approachTitle:'Learning approach',
        approach:[['01','Connect','เริ่มจากปัญหาหรือระบบที่พบในชีวิตจริง'],['02','Explore','ใช้ภาพ แบบจำลอง และคำถามชวนคิดเพื่อสร้างความเข้าใจ'],['03','Apply','ให้ผู้เรียนร่วมกันออกแบบและสื่อสารแนวทางแก้ปัญหา']],
        methods:['Active learning','OOAD','Learning activities','Visual explanation'],
        note:'เป็นโครงร่างนำเสนอวิธีสอน ไม่ใช่รายงานผลประเมินการเรียนรู้ของผู้เรียน',
        outcomeTitle:'สิ่งที่ตั้งใจออกแบบ',outcome:'ประสบการณ์ในชั้นเรียนที่ส่งเสริมการคิดเป็นระบบและการทำงานร่วมกัน'
      },
      en:{
        title:'Learning by Design',subtitle:'Making abstract thinking approachable.',
        short:'A teaching approach that connects system analysis with collaborative activities, visual exercises, and everyday scenarios.',
        discipline:'Education · Instructional design',role:'Learning content and activity design',status:'Concept example',
        challengeTitle:'Understanding through doing',
        challenge:'Object-oriented ideas can feel abstract. The opportunity is to make them concrete with familiar situations and activities that gradually build confidence.',
        approachTitle:'Learning approach',
        approach:[['01','Connect','Begin with a relatable, real-world system or problem.'],['02','Explore','Use visual models and guided questions to develop understanding.'],['03','Apply','Invite students to model, discuss, and present their own solutions.']],
        methods:['Active learning','OOAD','Learning activities','Visual explanation'],
        note:'A teaching approach example, not a verified report of student learning outcomes.',
        outcomeTitle:'Intended direction',outcome:'Classroom experiences designed to support systematic thinking and collaboration.'
      }
    },
    {
      slug:'tools',number:'04',category:'systems',year:'2026',art:'systems',size:'large',tone:'blue',status:'in-progress',
      tags:['EDTECH','INFORMATION SYSTEMS'],
      th:{
        title:'AreWarin Tutor OS',subtitle:'ระบบสารสนเทศและเวิร์กโฟลว์สำหรับการจัดการเรียนรู้',
        short:'การออกแบบและพัฒนาระบบจัดการข้อมูลการเรียนรู้และเครื่องมือสำหรับผู้สอน ภายใต้แนวคิด AreWarin Tutor OS',
        discipline:'ระบบดิจิทัล · Product Thinking',role:'แนวคิดการวิเคราะห์ระบบและออกแบบ UX',status:'ตัวอย่างแนวคิด',
        challengeTitle:'เทคโนโลยีควรช่วยลดความซับซ้อน',
        challenge:'การสร้างระบบที่ดีไม่ได้เริ่มจากการเขียนโค้ด แต่เริ่มจากปัญหาของผู้ใช้ ข้อมูลที่จำเป็น และลำดับงานที่ทุกคนเข้าใจร่วมกัน',
        approachTitle:'System approach',
        approach:[['01','Listen','รวบรวมปัญหาและความต้องการจากผู้เกี่ยวข้อง'],['02','Map','วาง User Flow หน้าจอ และโครงสร้างข้อมูล'],['03','Prototype','สร้างตัวอย่างระบบเพื่อนำกลับไปทดสอบและปรับแก้']],
        methods:['Requirements','User flow','Prototyping','UI system'],
        note:'ตัวอย่างแนวคิดสำหรับนำเสนอโครงสร้าง Case Study โดยยังไม่ได้ระบุผลการพัฒนาที่ตรวจสอบแล้ว',
        outcomeTitle:'สิ่งที่ตั้งใจออกแบบ',outcome:'ระบบต้นแบบที่สื่อสารขอบเขต การทำงาน และประสบการณ์ผู้ใช้ได้ชัดเจน'
      },
      en:{
        title:'AreWarin Tutor OS',subtitle:'An education-oriented information system and workflow toolkit.',
        short:'Design and development work on education-focused data management and teaching workflows under AreWarin Tutor OS.',
        discipline:'Digital systems · Product thinking',role:'System analysis concept and UX design',status:'Concept example',
        challengeTitle:'Technology should reduce complexity',
        challenge:'Useful software starts before code: with user needs, essential data, and workflows that everyone can understand and validate.',
        approachTitle:'System approach',
        approach:[['01','Listen','Capture problems and needs from the people involved.'],['02','Map','Shape user flows, interfaces, and information structures.'],['03','Prototype','Make a testable concept and iterate based on feedback.']],
        methods:['Requirements','User flow','Prototyping','UI system'],
        note:'Illustrative case-study structure; no unverified delivery results are claimed.',
        outcomeTitle:'Intended direction',outcome:'A prototype that communicates scope, flow, and user experience clearly.'
      }
    }
  ,
    {"slug":"speaking","number":"05","category":"education","year":"2023–Present","yearTh":"2566–ปัจจุบัน","yearEn":"2023–Present","art":"speaking","size":"large","tone":"mist","status":"ongoing","tags":["INVITED SPEAKER","BIOLOGY","OUTREACH"],"th":{"title":"Invited Speaker","subtitle":"วิทยากรรับเชิญด้านชีววิทยาและวิทยาศาสตร์","short":"บรรยายและจัดกิจกรรมเตรียมสอบชีววิทยาให้แก่ผู้เรียนในสถานศึกษาต่าง ๆ ตั้งแต่ พ.ศ. 2566","discipline":"ชีววิทยา · การถ่ายทอดองค์ความรู้","role":"วิทยากรรับเชิญ · ผู้พัฒนาเนื้อหาการบรรยาย","status":"ดำเนินงานต่อเนื่อง","challengeTitle":"ทำให้เนื้อหายากกลายเป็นเรื่องที่เข้าใจได้","challenge":"การสอนชีววิทยาต้องเชื่อมหลักการเข้ากับโจทย์ที่หลากหลาย จึงออกแบบการบรรยายให้ผู้เรียนเข้าใจแนวคิดก่อนฝึกประยุกต์ความรู้","approachTitle":"Teaching approach","approach":[["01","Understand","สำรวจเป้าหมายผู้เรียนและขอบเขตของเนื้อหา"],["02","Explain","ใช้ภาพและการอธิบายเชิงเหตุผล เชื่อมแต่ละหัวข้อเข้าด้วยกัน"],["03","Practice","ฝึกวิเคราะห์คำถามและอภิปรายแนวคิดหลังทำกิจกรรม"]],"methods":["Biology Olympiad","A-Level Biology","Medical Biochemistry","Biology Intensive"],"note":"รายชื่อสถานศึกษาและหัวข้อเป็นประวัติจากผู้จัดทำ Portfolio ภาพกิจกรรมและหลักฐานสามารถเพิ่มผ่าน Manager ในขั้นต่อไป","outcomeTitle":"แลกเปลี่ยนความรู้ในหลายบริบท","outcome":"ประสบการณ์การบรรยายและจัดกิจกรรมในสถานศึกษาหลายแห่ง โดยปรับรูปแบบการสอนตามกลุ่มผู้เรียน"},"en":{"title":"Invited Speaker","subtitle":"Biology and science invited lectures and learning sessions","short":"Invited lectures and examination preparation sessions in biology at educational institutions since 2023.","discipline":"Biology · Science communication","role":"Invited speaker · Lecture design","status":"Ongoing","challengeTitle":"Making complex biology approachable","challenge":"Biology learning benefits from connecting key principles to diverse problem types. The sessions emphasize conceptual understanding before application and discussion.","approachTitle":"Teaching approach","approach":[["01","Understand","Identify the audience, learning goals and scope."],["02","Explain","Use visual explanations and conceptual connections."],["03","Practice","Work through questions and discuss the underlying reasoning."]],"methods":["Biology Olympiad","A-Level Biology","Medical Biochemistry","Biology Intensive"],"note":"Institution names and topics were supplied for this portfolio. Photos and supporting materials will be added through the future Manager.","outcomeTitle":"Learning across different contexts","outcome":"Lectures and educational activities across multiple institutions, tailored to different groups of learners."},"highlights":[{"th":"สถานศึกษาที่เคยเป็นวิทยากร","en":"Invited speaker institutions","items":["โรงเรียนเลิงนกทา","โรงเรียนเดชอุดม","โรงเรียนเกษตรสมบูรณ์","โรงเรียนกาฬสินธุ์พิทยาสรรพ์","โรงเรียนสุรพินพิทยาคาร","โรงเรียนวัดหนองแวงวิทยา","โรงเรียนนางรอง","โรงเรียนกุมภวาปีพิทยาสรรค์","โรงเรียนลำปลายมาศ"]},{"th":"หัวข้อการบรรยาย","en":"Lecture topics","items":["สอวน. ชีววิทยา · Biology Olympiad","A-Level Biology","Medical Biochemistry","Biology Intensive Course"]},{"th":"การสอนและบรรยายภาษาอังกฤษ","en":"English teaching and speaking","items":["ผู้สอนและวิทยากรด้านภาษาอังกฤษที่โรงเรียนวัดหนองแวงวิทยา"]}],"mediaSlots":["speaker_event","lecture_gallery"]},
    {"slug":"tutoring","number":"06","category":"education","year":"2020–Present","yearTh":"2563–ปัจจุบัน","yearEn":"2020–Present","art":"tutoring","size":"small","tone":"silver","status":"ongoing","tags":["AREWARIN TUTOR","BIOLOGY","EDUCATION"],"th":{"title":"AreWarin Tutor","subtitle":"สอนชีววิทยาและชีวเคมี ด้วยการเชื่อมโยงแนวคิดให้เห็นภาพ","short":"ติวเตอร์และผู้สอนอิสระตั้งแต่ พ.ศ. 2563 ครอบคลุม สอวน. ชีววิทยา A-Level, NETSAT และชีวเคมีทางการแพทย์","discipline":"การศึกษา · ชีววิทยาและชีวเคมี","role":"ติวเตอร์และผู้สอนอิสระ","status":"ดำเนินงานต่อเนื่อง","challengeTitle":"สร้างพื้นฐานที่นำไปใช้คิดต่อได้","challenge":"ผู้เรียนมีพื้นฐานและเป้าหมายต่างกัน จึงจำเป็นต้องจัดลำดับเนื้อหาตั้งแต่แกนแนวคิดจนถึงการแก้โจทย์เชิงวิเคราะห์","approachTitle":"Teaching approach","approach":[["01","Foundation","เริ่มจากทบทวนหลักการสำคัญให้ครบ"],["02","Connections","เชื่อมเรื่องเซลล์ พันธุศาสตร์ สรีรวิทยา และชีวเคมี"],["03","Application","ใช้โจทย์และการอภิปรายเพื่อฝึกการประยุกต์"]],"methods":["Biology Olympiad","A-Level","NETSAT","Medical Biochemistry"],"note":"เว้นช่องสำหรับแนบภาพการสอนหรือเอกสารประกอบใน Manager ภายหลัง","outcomeTitle":"เรียนอย่างมีระบบ","outcome":"ออกแบบการเรียนรู้ที่เน้นเหตุผลและความเข้าใจมากกว่าการจดจำคำตอบ"},"en":{"title":"AreWarin Tutor","subtitle":"Connecting ideas across biology and biochemistry","short":"Independent biology and biochemistry tutoring since 2020, covering Biology Olympiad, A-Level, NETSAT and medical biochemistry.","discipline":"Education · Biology & Biochemistry","role":"Independent tutor and educator","status":"Ongoing","challengeTitle":"Building foundations that transfer","challenge":"Learners begin with different levels and goals, so sessions need a clear progression from core concepts to analysis and application.","approachTitle":"Teaching approach","approach":[["01","Foundation","Review essential concepts and terminology."],["02","Connections","Connect cell biology, genetics, physiology and biochemistry."],["03","Application","Practice with questions and structured discussion."]],"methods":["Biology Olympiad","A-Level","NETSAT","Medical Biochemistry"],"note":"Teaching photos and learning material slots are reserved for the future Manager.","outcomeTitle":"Structured understanding","outcome":"Learning experiences designed around reasoning and conceptual connections rather than memorizing answers."},"mediaSlots":["tutoring_photo"]},
    {"slug":"biology360","number":"07","category":"education","year":"Academic contribution","yearTh":"ผลงานวิชาการ","yearEn":"Academic contribution","art":"book","size":"small","tone":"ink","status":"contribution","tags":["ACADEMIC REVIEW","EDITORIAL","BIOLOGY"],"th":{"title":"360 Concept in Biology","subtitle":"ผู้ร่วมตรวจทานเนื้อหาวิชาการ หนังสือเตรียมสอบ สอวน. ชีววิทยา","short":"มีส่วนร่วมตรวจทานความถูกต้องของเนื้อหาวิชาการในหนังสือ 360 Concept in Biology เล่มเตรียมสอบ สอวน. ชีววิทยา","discipline":"การศึกษา · วิชาการ","role":"ผู้ร่วมตรวจทานเนื้อหาทางวิชาการ","status":"ผลงานร่วม","challengeTitle":"ความชัดเจนและความถูกต้องของเนื้อหา","challenge":"สื่อเตรียมสอบต้องรักษาความถูกต้องทางวิทยาศาสตร์และการอธิบายที่เข้าใจง่าย โดยเฉพาะคำศัพท์และความสัมพันธ์ระหว่างแนวคิด","approachTitle":"Contribution","approach":[["01","Review","อ่านและตรวจทานประเด็นความรู้ชีววิทยา"],["02","Check","พิจารณาความถูกต้องของคำอธิบายและคำศัพท์"],["03","Refine","เสนอข้อสังเกตเพื่อปรับปรุงความชัดเจนของเนื้อหา"]],"methods":["Academic content review","Biology","Science education"],"note":"ระบุบทบาทเฉพาะผู้ร่วมตรวจทาน ไม่ใช่ผู้เขียนหรือบรรณาธิการหลัก ภาพปกและหลักฐานรอแนบผ่าน Manager","outcomeTitle":"Contribution to educational publishing","outcome":"การมีส่วนร่วมในกระบวนการทบทวนเนื้อหาวิชาการของหนังสือเตรียมสอบชีววิทยา"},"en":{"title":"360 Concept in Biology","subtitle":"Academic content reviewer for a Biology Olympiad preparation book","short":"Contributed to the academic content review of 360 Concept in Biology, a Biology Olympiad preparation book.","discipline":"Education · Academic publishing","role":"Contributing academic content reviewer","status":"Academic contribution","challengeTitle":"Scientific accuracy and clarity","challenge":"Examination resources need accurate terminology, sound scientific explanations and clear connections between concepts.","approachTitle":"Contribution","approach":[["01","Review","Review selected biology content."],["02","Check","Consider scientific accuracy and terminology."],["03","Refine","Provide observations to improve clarity."]],"methods":["Academic content review","Biology","Science education"],"note":"This role is academic content review, not authorship or lead editorship. Cover and evidence images are reserved for the future Manager.","outcomeTitle":"Contribution to educational publishing","outcome":"Participation in the academic review process for a biology examination preparation resource."},"mediaSlots":["book_cover","book_credits"]},
    {"slug":"sakaerat","number":"08","category":"research","year":"2024","yearTh":"2567","yearEn":"2024","art":"field","size":"small","tone":"mist","status":"completed","tags":["FIELD RESEARCH","ECOLOGY","CARBON"],"th":{"title":"Sakaerat Field Research","subtitle":"สำรวจความสัมพันธ์ระหว่างไฟป่ากับพืชและการกักเก็บคาร์บอน","short":"นักศึกษาฝึกงานวิจัย ณ สถานีวิจัยสิ่งแวดล้อมสะแกราช ศึกษาผลกระทบของไฟป่าต่อพืชและการกักเก็บคาร์บอนด้วยสมการ Allometry","discipline":"นิเวศวิทยา · งานภาคสนาม","role":"นักศึกษาฝึกงานวิจัย","status":"ประสบการณ์ฝึกงาน พ.ศ. 2567","challengeTitle":"อ่านระบบนิเวศผ่านข้อมูลภาคสนาม","challenge":"การทำความเข้าใจการเปลี่ยนแปลงของพืชหลังไฟป่าต้องอาศัยการเก็บข้อมูลที่เหมาะสมและการประเมินมวลชีวภาพอย่างเป็นระบบ","approachTitle":"Field research","approach":[["01","Observe","ศึกษาบริบทพื้นที่และลักษณะของพืช"],["02","Measure","เก็บข้อมูลตามวิธีภาคสนามที่เหมาะสม"],["03","Estimate","ใช้สมการ Allometry ประกอบการประเมินการกักเก็บคาร์บอน"]],"methods":["Field ecology","Allometry","Carbon storage","Plant research"],"note":"ประสบการณ์ฝึกงานตามข้อมูลที่ผู้จัดทำ Portfolio ระบุ โดยไม่ได้อ้างผลเชิงตัวเลขของงานวิจัย","outcomeTitle":"ประสบการณ์วิจัยภาคสนาม","outcome":"ฝึกใช้หลักฐานเชิงนิเวศวิทยาเชื่อมโยงข้อมูลพืชกับคำถามเรื่องผลกระทบของไฟป่าและคาร์บอน"},"en":{"title":"Sakaerat Field Research","subtitle":"Forest fire, vegetation and carbon storage","short":"Research internship at Sakaerat Environmental Research Station in 2024, studying fire-related vegetation impacts and carbon storage using allometric equations.","discipline":"Ecology · Field research","role":"Research intern","status":"2024 internship","challengeTitle":"Reading ecosystems through field evidence","challenge":"Understanding post-fire vegetation changes calls for appropriate measurements and systematic approaches to estimating plant biomass.","approachTitle":"Field research","approach":[["01","Observe","Understand field conditions and plant characteristics."],["02","Measure","Collect relevant observations and measurements."],["03","Estimate","Use allometric equations to support estimates of carbon storage."]],"methods":["Field ecology","Allometry","Carbon storage","Plant research"],"note":"Research internship as provided by the portfolio owner; no numerical findings or publication claims are made.","outcomeTitle":"Field research experience","outcome":"Experience using ecological field evidence to explore relationships between vegetation, fire impacts and carbon."},"mediaSlots":["fieldwork_photo"]}
  ]
});
