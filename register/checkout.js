'use strict';
const qrImage=document.getElementById('qrImage');
const qrNote=document.getElementById('qrNote');
qrImage.addEventListener('load',()=>{qrImage.hidden=false;qrNote.hidden=true});
qrImage.addEventListener('error',()=>{
  qrImage.hidden=true;
  qrNote.hidden=false;
  qrNote.textContent='โหลด QR ไม่สำเร็จ กรุณาตรวจสอบอินเทอร์เน็ต';
});
const memberCheckout = {
  active:false, user:null, profile:null, selection:null,
  showProgress(step){
    const rail=document.getElementById('enProgress');
    rail.hidden=['step1','stepSpeaker'].includes(step);
    const index=({step2:0,step4:2,stepOldLegacyInfo:2,step5:3,step6:4,step7:5})[step]??1;
    rail.style.setProperty('--progress', Math.round((index+1)*100/6)+'%');
    rail.querySelectorAll('li').forEach((li,i)=>{
      li.classList.toggle('done',i<index);
      li.dataset.step=i+1;
      if(i===index)li.setAttribute('aria-current','step');
      else li.removeAttribute('aria-current');
    });
    rail.querySelector('img').src='../website/assets/'+['books','course','welcome','dna','books','exam'][index]+'.webp';
  },
  fail(reason='เชื่อมต่อระบบสมาชิกไม่ได้'){
    document.querySelector('.prepare h1').textContent=reason;
    document.querySelector('.prepare p').textContent='กลับหน้าสมาชิกเพื่อเลือกคอร์สอีกครั้ง';
  },
  async authorize(){
    const query=new URLSearchParams(location.search);
    this.speaker=query.get('service')==='speaker';
    if(this.speaker)return true;
    const db=window.AreWarinAPI?.sb;
    if(!db){this.fail();return false}
    const {data,error}=await db.auth.getUser();
    if(error||!data?.user||(!query.has('course')&&query.get('service')!=='status'&&query.get('source')!=='bioare')){
      const target=new URL('index.html',location.href);
      target.search=location.search;
      if(!data?.user)target.searchParams.set('view','login');
      location.replace(target);
      return false;
    }
    this.user=data.user;
    if(query.get('service')==='status'){
      document.querySelector('.prepare h1').textContent='ตรวจสถานะใบสมัคร';
      document.querySelector('.prepare p').innerHTML='<button type="button" class="status-open">ดูสถานะอีกครั้ง</button>';
      document.querySelector('.status-open').onclick=()=>showCheckStatus();
      showCheckStatus();
      return false;
    }
    return true;
  },
  async init(){
    const db=window.AreWarinAPI.sb;
    const query=new URLSearchParams(location.search);
    const profile=await db.rpc('student_v11_bootstrap');
    if(profile.error&&!/not linked/i.test(profile.error.message)){
      this.fail();return Swal.fire('โหลดประวัติไม่ได้','กลับหน้าสมาชิกแล้วลองอีกครั้ง','warning');
    }
    this.profile=profile.data?.student;
    this.active=true;
    this.selection=window.AW_PRESELECTED_COURSE;
    if(query.get('course')&&!this.selection){
      this.active=false;
      this.fail('ไม่พบคอร์สที่เปิดรับ');return Swal.fire('ไม่พบคอร์สที่เปิดรับ','กรุณากลับหน้าสมาชิกเพื่อเลือกคอร์สอีกครั้ง','info');
    }
    document.getElementById('memberCourse').textContent=this.selection?.course.name || 'สมัครเรียน';
    document.getElementById('fullname').value=this.user.user_metadata?.full_name||'';
    const email=document.getElementById('email');
    email.value=this.user.email;
    email.readOnly=true;
    this.setupCatalog();
    showStep('step2');
  },
  setupCatalog(){
    const el=id=>document.getElementById(id);
    const box=el('openCourses'),input=el('findLive'),grid=el('liveResults');
    const options=Object.entries(coursesByTutor||{}).flatMap(([tutor,rows])=>
      rows.filter(course=>course.id&&course.offeringId).map(course=>({course,tutor})));
    if(!options.length)return;
    let page=0;
    const size=4;
    const normalize=text=>text.toLowerCase().replace(/[\s.\-–]/g,'');
    const select=item=>{
      this.selection=item;
      const url=new URL(location.href);
      for(const key of ['course','title'])url.searchParams.delete(key);
      if(item){url.searchParams.set('course',item.course.id);url.searchParams.set('title',item.course.name)}
      if(location.protocol!=='file:')history.replaceState(history.state,'',url);
      paint();
    };
    const draw=()=>{
      const q=normalize(input.value);
      const matches=options.filter(x=>normalize(x.course.name+' '+x.tutor).includes(q));
      const pages=Math.max(1,Math.ceil(matches.length/size));
      el('livePager').hidden=pages<=1;
      el('livePrev').disabled=page===0;
      el('liveNext').disabled=page+1>=pages;
      el('livePage').textContent=(page+1)+' / '+pages;
      el('liveCount').textContent=matches.length+' คอร์ส';
      grid.replaceChildren(...matches.slice(page*size,(page+1)*size).map(item=>{
        const btn=document.createElement('button'),title=document.createElement('strong'),detail=document.createElement('small');
        btn.type='button';btn.className='live-option';
        btn.setAttribute('aria-pressed',item.course.id===this.selection?.course.id);
        title.textContent=item.course.name;detail.textContent=item.tutor;
        btn.append(title,detail);btn.onclick=()=>select(item);
        return btn;
      }));
      if(!matches.length)grid.textContent='ไม่พบคอร์ส ลองค้นหาด้วยชื่อวิชาหรือชื่อผู้สอน';
    };
    const paint=()=>{
      const name=this.selection?.course.name;
      el('memberCourse').textContent=name||'สมัครเรียน';
      el('liveChosen').hidden=!name;el('liveCount').hidden=!!name;
      el('liveCourseName').textContent=name?name+' · '+this.selection.tutor:'';
      el('liveBrowse').hidden=!!name;
      if(!name)draw();
    };
    el('liveChange').onclick=()=>{el('liveBrowse').hidden=false;el('liveCount').hidden=false;draw();input.focus()};
    el('liveClear').onclick=()=>{page=0;input.value='';select(null)};
    input.oninput=()=>{page=0;draw()};
    input.onkeydown=e=>{if(e.key==='Enter')e.preventDefault()};
    el('livePrev').onclick=()=>{if(page>0)page--;draw()};
    el('liveNext').onclick=()=>{page++;draw()};
    box.hidden=false;paint();
  },
  async continue(){
    if(!this.profile?.phone) return selectStudentType('new');
    selectStudentType('old');
    const phone=document.getElementById('oldLookupPhone');
    phone.value=this.profile.phone;
    formatPhone(phone);
    await lookupExistingStudent();
    if(!existingStudentRecord)return;
    const id=existingStudentRecord.student?.id||existingStudentRecord.legacyProfileId;
    if(id && id!==this.profile.id)return Swal.fire('กรุณาติดต่อทีมงาน','ไม่สามารถยืนยันประวัติเดิมได้','warning');
    prefillExistingStudentProfile();
    const mail=document.getElementById('oldEmail');if(mail&&this.user.email){mail.value=this.user.email;mail.readOnly=true}
    if(!this.selection)return startExistingRenewal('modify');
    courseCart=[this.selectedItem()];
    selectedTutor=this.selection.tutor;
    renderCartItems();
    renderOldSelectedCourses();
    showStep('stepOldInfo');
  },
  selectedItem(){
    const {tutor,course}=this.selection;
    return {tutor,course:course.name,courseId:course.id,tutorId:course.tutorId,offeringId:course.offeringId,isUni:!!course.isUni};
  },
  openCart(){
    if(!this.active||!this.selection)return false;
    const {course,tutor}=this.selection;
    courseCart=[this.selectedItem()];
    selectedCategory=course.categoryIds?.[0]||'';
    renderCartItems();
    selectTutor(tutor);
    return true;
  },
  async ready(){
    const db=window.AreWarinAPI?.sb;
    if(!db||!window.google?.script?.run){
      alert('ระบบสมัครเรียนยังไม่พร้อม กรุณาเชื่อมต่ออินเทอร์เน็ตแล้วลองใหม่');
      return false;
    }
    if(!this.active)return false;
    const auth=await db.auth.getUser();
    if(auth.data?.user?.id!==this.user.id){
      Swal.fire('กรุณาเข้าสู่ระบบใหม่','บัญชีเปลี่ยนหรือเซสชันหมดอายุ','warning');
      return false;
    }
    return true;
  },
  async record(result){
    if(!this.active||!result.receiptToken)return;
    if(this.profile){
      const msg=document.getElementById('syncStatus');
      try{
        const res=await AreWarinAPI.sb.rpc('bioare_my_applications',{p_receipt:result.receiptToken});
        if(res.error||!res.data?.length)throw Error();
        if(msg)msg.textContent='ส่งใบสมัครแล้ว ดูรายการรอตรวจสอบในหน้าสมาชิก';
      }catch{if(msg)msg.textContent='ส่งใบสมัครแล้ว โปรดเก็บเลขใบสมัครเพื่อติดตามสถานะ ไม่ต้องสมัครซ้ำ'}
      return;
    }
    const status=document.getElementById('syncStatus');
    status.textContent='กำลังเชื่อมใบสมัครกับบัญชี…';
    try{
      const {data,error}=await AreWarinAPI.sb.rpc('bioare_sync_membership',{p_receipt:result.receiptToken});
      if(error||!data?.pending&&!data?.linked)throw Error();
      status.textContent=data.linked?'เชื่อมบัตรนักเรียนแล้ว':'ส่งใบสมัครแล้ว รอทีมงานตรวจสอบก่อนเปิดสิทธิ์เรียน';
    }catch{
      status.textContent='ได้รับใบสมัครแล้ว แต่ยังไม่เชื่อมบัตร โปรดเก็บเลขใบสมัครและติดต่อทีมงาน ไม่ต้องสมัครซ้ำ';
    }
  }
};
