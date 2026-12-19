// Settings for the public site only. No database writes or login changes.
// New full-bleed posters appear before the built-in slides. See README.md.
window.bioAreContent = {
  welcome: [],
  home: [],
  teachers: [
    {
      id:'ar', role:'✦  เจ้าของ BioAre และผู้สอนหลัก', active:true, featured:true, name:'พี่อาร์', fullName:'สุธาวริน ศิริภัทราณิชา',
      subject:'ชีววิทยา ม.ปลาย และชีวเคมี', bio:'วท.บ. ชีววิทยา เกียรตินิยมอันดับ 1',
      photo:'website/assets/ar-profile.webp',
      introduction:'พาเชื่อมโยงชีววิทยาตั้งแต่ระดับเซลล์ไปจนถึงระบบร่างกาย ฝึกอ่านโจทย์และวิเคราะห์ตัวเลือกสำหรับ A-Level, NETSAT และ สอวน.'
    },
    {
      id:'emmy',active:false,name:'พี่เอ็มมี่',subject:'วิทยาศาสตร์ ม.ต้น',
      bio:'วท.บ. ชีววิทยา เกียรตินิยมอันดับ 2',
      photo:'https://img5.pic.in.th/file/secure-sv1/10000149872150ba1db90bab6b.jpg'
    },
    {
      id:'film',active:false,name:'พี่ฟิล์ม',subject:'วิทย์และคณิต ประถม',
      bio:'วท.บ. วิทยาศาสตร์การแพทย์',
      photo:'https://img5.pic.in.th/file/secure-sv1/1000014988bae43c3a84d9756a.jpg'
    },
    {
      id:'tong',active:false,name:'พี่ต้อง',subject:'เคมี ม.ต้น และ ม.ปลาย',
      bio:'คณะเภสัชศาสตร์ ม.อุบลราชธานี • สอวน. เคมี ค่าย 2',
      photo:'https://img5.pic.in.th/file/secure-sv1/597388940_877671237995405_756803582194104517_n.jpg'
    }
  ],
  // One learning goal may have separate theory and practice courses.
  programs: [
    {teacher:'ar',level:'ม.ปลาย',goal:'A-Level ชีววิทยา',
      course:'เตรียมสอบ A-Level ชีววิทยา',description:'ทบทวนแนวคิดหลักของชีววิทยา ม.4–6 และเชื่อมโยงเนื้อหาข้ามบท',
      practice:'ตะลุยโจทย์ A-Level ชีววิทยา',practiceDescription:'ฝึกอ่านโจทย์เชิงประยุกต์และวิเคราะห์ตัวเลือกจากแนวข้อสอบ'},
    {teacher:'ar',level:'ม.ปลาย',goal:'NETSAT ชีววิทยา',
      course:'เตรียมสอบ NetSat ชีววิทยา',description:'ทบทวนชีววิทยา ม.ปลายแบบเจาะประเด็น สำหรับสนามสอบ มข.',
      practice:'ตะลุยโจทย์ NetSat ชีววิทยา',practiceDescription:'ฝึกทำข้อสอบเก่าแบบจับเวลาเพื่อบริหารเวลาในห้องสอบ'},
    {teacher:'ar',level:'ม.ปลาย',goal:'สอวน. ชีววิทยา',extraLevel:'ม.ต้น (ม.3)',
      course:'เตรียมสอบ สอวน. ชีววิทยา',description:'ปูพื้นฐานและเจาะลึกชีววิทยาสำหรับนักเรียน ม.3–5',
      practice:'ตะลุยโจทย์ สอวน. ชีววิทยา',practiceDescription:'ฝึกวิเคราะห์ข้อสอบเก่าสำหรับผู้ที่เข้าใจเนื้อหาแล้ว'},
    {teacher:'ar',level:'มหาวิทยาลัย',goal:'ชีวเคมี',
      course:'ชีวเคมี (Biochemistry)',description:'เชื่อมโยงโครงสร้างและหน้าที่ของสารชีวโมเลกุล'},
    {teacher:'emmy',level:'ม.ต้น',goal:'ปูพื้นฐานวิทยาศาสตร์',
      course:'วิทยาศาสตร์ ม.ต้น',description:'เรียนรู้หลักวิทยาศาสตร์จากสิ่งรอบตัว ปูพื้นฐานตั้งแต่ ม.1–3'},
    {teacher:'emmy',level:'ม.ต้น',goal:'เตรียมสอบเข้า ม.4',
      course:'ติวสอบเข้า ม.4',description:'สรุปวิทยาศาสตร์ ม.ต้น และเตรียมทำโจทย์เพื่อสอบเข้า ม.4'},
    {teacher:'film',level:'ประถม',goal:'เรียนวิทยาศาสตร์',
      course:'วิทยาศาสตร์ ประถม',description:'หาคำตอบผ่านการสังเกตและทดลอง สำหรับน้อง ป.1–6'},
    {teacher:'film',level:'ประถม',goal:'สอบเข้า ม.1',
      course:'สอบเข้า ม.1',description:'ทบทวนวิทยาศาสตร์และคณิตศาสตร์สำหรับน้อง ป.6'},
    {teacher:'tong',level:'ม.ปลาย',goal:'เคมี ม.ปลาย',
      course:'เคมี ม.ปลาย',description:'ทบทวนเนื้อหาเคมีและฝึกวิเคราะห์โจทย์'},
    {teacher:'tong',level:'มหาวิทยาลัย',goal:'เคมีทั่วไป',
      course:'เคมี มหาวิทยาลัย',description:'ทบทวนหลักเคมีทั่วไปสำหรับนิสิตและนักศึกษา'}
  ]
};
