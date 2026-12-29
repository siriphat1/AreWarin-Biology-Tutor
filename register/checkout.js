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
  active:false, user:null, profile:null, memberCourses:[], selection:null, preselectedGroup:null, action:'', returningIntent:false,
  showProgress(step){
    if(step==='step4')this.updateProfile?.();
    const rail=document.getElementById('enProgress');
    rail.hidden=['step1','stepSpeaker'].includes(step);
    const index=({step2:0,step4:2,stepOldInfo:2,stepOldLegacyInfo:2,step5:3,step6:4,step7:5})[step]??1;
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
    if(error||!data?.user||(!query.has('course')&&!query.has('group')&&query.get('service')!=='status'&&query.get('source')!=='bioare')){
      const target=new URL('index.html',location.href);
      target.search=location.search;
      if(query.has('vc')||query.has('group')||query.has('course')||query.get('returning')==='1')target.searchParams.set('return','enroll');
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
    this.action=query.get('action')||'';
    this.returningIntent=query.get('returning')==='1';
    const safeRpc=async(fn,args)=>{try{return await db.rpc(fn,args)}catch{return {data:null,error:null}}};
    const [profile,mine]=await Promise.all([
      safeRpc('student_v11_bootstrap'),
      safeRpc('bioare_member_courses')
    ]);
    if(profile.error&&!mine.data&&!/not linked|ยังไม่ได้เชื่อม/i.test(String(profile.error.message||''))){
      this.fail();return Swal.fire('โหลดประวัติไม่ได้','กลับหน้าสมาชิกแล้วลองอีกครั้ง','warning');
    }
    this.profile={...(profile.data?.student||{}),...(mine.data?.student||{})};
    if(!this.profile.id)this.profile=null;
    this.memberCourses=[...(mine.data?.enrollments||[]),...(profile.data?.enrollments||[])].filter(c=>!['cancelled','rejected','inactive'].includes(c.status));
    try{
      const {data}=await db.rpc('bioare_plan16');
      for(const id of ['dreamFaculty','oldDreamFaculty']){const input=document.getElementById(id);if(input&&!input.value&&data?.goal)input.value=data.goal}
    }catch{}
    this.active=true;
    this.selection=window.AW_PRESELECTED_COURSE;
    this.preselectedGroup=null;
    const reqGroupKey=query.get('group');
    if(reqGroupKey){
      try{
        let gRow=null;
        const r1=await db.rpc('public_group_class_by_key21',{p_key:reqGroupKey});
        if(!r1.error&&r1.data?.id)gRow=r1.data;
        if(!gRow){
          const r2=await db.rpc('biogroup_public_classes20');
          if(!r2.error&&Array.isArray(r2.data)){
            gRow=r2.data.find(x=>String(x.id)===reqGroupKey||String(x.group_code||'').toLowerCase()===reqGroupKey.toLowerCase())||null;
          }
        }
        if(gRow){
          this.preselectedGroup=gRow;
        }else{
          this.active=false;
          this.fail('ไม่พบคลาสกลุ่มที่เปิดรับสมัคร');
          return Swal.fire('ไม่พบคลาสกลุ่มนี้','คลาสกลุ่มนี้อาจปิดรับสมัครหรือเต็มแล้ว กรุณาเลือกคลาสอื่นในหน้าสมาชิก','info');
        }
      }catch{}
    }
    if(query.get('course')&&!this.selection){
      this.active=false;
      this.fail('ไม่พบคอร์สที่เปิดรับ');return Swal.fire('ไม่พบคอร์สที่เปิดรับ','กรุณากลับหน้าสมาชิกเพื่อเลือกคอร์สอีกครั้ง','info');
    }
    const heading=this.preselectedGroup
      ? `คลาสกลุ่ม · ${this.preselectedGroup.name}${Number(this.preselectedGroup.remaining_seats)>0?' (เหลือ '+this.preselectedGroup.remaining_seats+' ที่)':' (เต็มแล้ว)'}`
      : this.selection?.course?.name || (this.action==='renew'?'ต่อคอร์สเรียน (นักเรียนเก่า)':this.profile||this.returningIntent?'ลงเรียนเพิ่ม (นักเรียนเก่า)':'สมัครเรียน');
    document.getElementById('memberCourse').textContent=heading;
    const meta=this.user.user_metadata||{};
    let prefill30={};
    try{prefill30=JSON.parse(localStorage.getItem('bioare_signup_prefill30')||'{}')||{}}catch{}
    document.getElementById('fullname').value=meta.card_name||meta.full_name||this.profile?.display_name||prefill30.full_name||'';
    const nnEl=document.getElementById('nickname');
    if(nnEl&&!nnEl.value&&(this.profile?.nickname||meta.nickname||prefill30.nickname)){
      nnEl.value=this.profile?.nickname||meta.nickname||prefill30.nickname;
    }
    const phEl=document.getElementById('studentPhone');
    if(phEl&&!phEl.value&&(this.profile?.phone||meta.phone)){
      phEl.value=this.profile?.phone||meta.phone;
      if(typeof formatPhone==='function')formatPhone(phEl);
    }
    const scEl=document.getElementById('school');
    if(scEl&&!scEl.value&&(this.profile?.school||meta.school))scEl.value=this.profile?.school||meta.school;
    const grEl=document.getElementById('gradeLevel');
    const savedGrade=(this.profile?.grade||meta.grade||'').trim();
    if(grEl&&!grEl.value&&savedGrade){
      const mapped=/^ปี\s*\d/.test(savedGrade)?'มหาวิทยาลัย':savedGrade;
      if(![...grEl.options].some(o=>o.value===mapped)){
        const opt=document.createElement('option');opt.value=mapped;opt.textContent=mapped;grEl.append(opt);
      }
      grEl.value=mapped;
    }
    const email=document.getElementById('email');
    this.lineOnly=this.user.app_metadata?.bioare_line_only===true;
    email.value=this.lineOnly?(this.profile?.email||''):this.user.email;
    email.readOnly=!this.lineOnly;
    if(this.lineOnly)email.placeholder='อีเมลสำหรับติดต่อเรื่องเรียน';
    this.attachGradeHelper();
    showStep('step2');
  },
  attachGradeHelper(){
    const oldGrade=document.getElementById('oldGrade');
    if(oldGrade&&!document.getElementById('bioGradePresets')){
      const dl=document.createElement('datalist');
      dl.id='bioGradePresets';
      for(const g of ['ป.4','ป.5','ป.6','ม.1','ม.2','ม.3','ม.4','ม.5','ม.6','ปี 1','ปี 2','ปี 3','ปี 4','ซิ่ว / เตรียมสอบเข้า','บุคคลทั่วไป']){
        const o=document.createElement('option');o.value=g;dl.append(o);
      }
      oldGrade.setAttribute('list','bioGradePresets');
      oldGrade.after(dl);
    }
    // Hook validateOldInfo once so any updated grade/school/nickname saves back to os_students immediately!
    if(typeof window.validateOldInfo==='function'&&!window.__bioOldInfoHooked){
      window.__bioOldInfoHooked=true;
      const orig=window.validateOldInfo;
      window.validateOldInfo=function(){
        if(memberCheckout.active&&memberCheckout.profile?.id&&window.AreWarinAPI?.sb){
          const grade=document.getElementById('oldGrade')?.value?.trim()||null;
          const school=document.getElementById('oldSchool')?.value?.trim()||null;
          const nickname=document.getElementById('oldNickname')?.value?.trim()||null;
          const faculty=document.getElementById('oldFaculty')?.value?.trim()||null;
          const province=document.getElementById('oldProvince')?.value?.trim()||null;
          const phone=document.getElementById('oldPhone')?.value?.trim()||null;
          (async()=>{
            try{
              const r=await window.AreWarinAPI.sb.rpc('bioare_update_student_profile19',{
                p_grade:grade,p_school:school,p_nickname:nickname,p_faculty:faculty,p_province:province,p_phone:phone
              });
              if(r.error&&/Could not find the function|schema cache/i.test(String(r.error.message||''))){
                await window.AreWarinAPI.sb.rpc('bioare_update_student_profile19',{
                  p_grade:grade,p_school:school,p_nickname:nickname,p_faculty:faculty,p_province:province
                });
              }
            }catch{}
          })();
        }
        return orig();
      };
    }
  },
  buildSyntheticReturningRecord(){
    const p=this.profile||{};
    const meta=this.user?.user_metadata||{};
    return {
      found:true,
      legacyProfileId:p.id||null,
      latest:null,
      student:{
        id:p.id||null,
        student_code:p.student_code||'',
        studentCode:p.student_code||'',
        fullname:p.display_name||meta.full_name||'',
        nickname:p.nickname||meta.nickname||'',
        phone:p.phone||meta.phone||'',
        email:this.lineOnly?(p.email||''):(this.user?.email||p.email||''),
        lineId:p.line_id||'',
        school:p.school||meta.school||'',
        grade:p.grade||meta.grade||'',
        faculty:p.faculty||'',
        province:p.province||'',
        studyType:'individual',
        groupSize:1
      },
      history:[]
    };
  },
  async continue(){
    const isExisting=Boolean(this.profile?.id||this.memberCourses?.length||this.returningIntent);
    if(this.preselectedGroup&&!isExisting){
      studentType='new';
      groupClassOptions=[this.preselectedGroup];
      selectExistingGroupClass(this.preselectedGroup.id);
      return;
    }
    if(!isExisting) return selectStudentType('new');

    // Automatically enter Returning Student flow!
    selectStudentType('old');
    const phoneInput=document.getElementById('oldLookupPhone');
    const cleanPhone=String(this.profile?.phone||'').replace(/\D/g,'');
    if(cleanPhone.length>=9&&phoneInput){
      phoneInput.value=this.profile.phone;
      formatPhone(phoneInput);
      try{await lookupExistingStudent();}catch{}
    }

    // If lookupExistingStudent didn't find a prior enrollments row (e.g. carried-over student from os_students),
    // construct the returning-student record straight from their verified member profile so they NEVER get stuck!
    const matchedId=existingStudentRecord?.student?.id||existingStudentRecord?.legacyProfileId;
    if(!existingStudentRecord||(this.profile?.id&&matchedId&&matchedId!==this.profile.id)){
      existingStudentRecord=this.buildSyntheticReturningRecord();
      legacyStudentProfileId=this.profile?.id||null;
      legacyStudentCode=this.profile?.student_code||'';
      existingStudentRenewalMode='member';
      existingStudentCourseMatches=[];
    }

    prefillExistingStudentProfile();
    // Ensure latest grade/school from member profile or user_metadata are filled & editable
    const oldGrade=document.getElementById('oldGrade');
    const oldSchool=document.getElementById('oldSchool');
    if(oldGrade&&!oldGrade.value)oldGrade.value=this.profile?.grade||this.user?.user_metadata?.grade||'';
    if(oldSchool&&!oldSchool.value)oldSchool.value=this.profile?.school||this.user?.user_metadata?.school||'';
    const mail=document.getElementById('oldEmail');
    if(mail&&this.user.email&&!this.lineOnly){mail.value=this.user.email;mail.readOnly=true}

    if(this.preselectedGroup){
      groupClassOptions=[this.preselectedGroup];
      selectExistingGroupClass(this.preselectedGroup.id);
      return;
    }
    // If renewing a specific course (clicked "ต่อคอร์สนี้" on a course card)
    if(this.selection){
      courseCart=[this.selectedItem()];
      selectedTutor=this.selection.tutor;
      renderCartItems();
      renderOldSelectedCourses();
      showStep('stepOldInfo');
      return;
    }

    // If adding a new course (clicked "ลงเรียนเพิ่ม" as an existing student) -> pick courses while staying in returning student mode!
    if(this.action==='add'||!existingStudentRecord?.latest?.id){
      existingStudentRenewalMode=existingStudentRecord?.latest?.id?'modify':'member';
      courseCart=[];
      renderCategories();
      renderCartItems();
      showStep('stepCategory');
      return;
    }

    return startExistingRenewal('modify');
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
    const status=document.getElementById('syncStatus'),token=result?.receiptToken||result?.receipt_token;
    if(!this.active||!status)return;
    status.textContent='กำลังเชื่อมใบสมัครกับบัญชี…';
    try{
      if(!token)throw Error();
      const {data,error}=await AreWarinAPI.sb.rpc('bioare_sync_membership',{p_receipt:token});
      if(error||!data?.recorded)throw Error();
      const goal=document.getElementById(studentType==='old'?'oldDreamFaculty':'dreamFaculty')?.value.trim();
      if(goal)try{await AreWarinAPI.sb.rpc('bioare_plan16',{p_goal:goal})}catch{}
      const usedCode=String(document.getElementById('discountCode')?.value||'').trim().toUpperCase();
      if(usedCode.startsWith('REF40-')){
        try{await AreWarinAPI.sb.rpc('bioare_redeem_referral_reward30',{p_reward_code:usedCode,p_enrollment_id:result?.enrollmentId||result?.id||null})}catch{}
      }
      status.textContent=data.review?'ได้รับใบสมัครแล้ว ทีมงานจะตรวจสอบและเปิดคอร์สให้':data.pending?'ส่งใบสมัครแล้ว ดูความคืบหน้าได้ที่คอร์สของฉัน':'เปิดดูคอร์สได้ในหน้าสมาชิก';
    }catch{
      status.textContent='ได้รับใบสมัครแล้ว ทีมงานสามารถเปิดคอร์สให้ได้ทันทีจากเลขใบสมัครนี้ ไม่ต้องสมัครหรือชำระซ้ำ';
    }
  }
};

(()=>{
 const $=id=>document.getElementById(id);
 const required=['studentTitle','fullname','nickname','studentPhone','school','province','parentTitle','parentName','parentRelation','parentPhone','email'];
 const fields=required.map($);
 const validate=input=>{
   const text=input.value.trim();
   if(!text)return 'กรุณา'+(input.tagName==='SELECT'?'เลือก':'กรอก')+input.getAttribute('aria-label');
   if(input.type==='tel'&&text.replace(/\D/g,'').length!==10)return 'กรอกเบอร์โทรให้ครบ 10 หลัก';
   if(input.type==='email'&&!input.validity.valid)return 'ตรวจสอบรูปแบบอีเมล';
   return '';
 };
 function update(){
   const count=fields.filter(el=>!validate(el)).length;
   $('filled15').textContent=count+' / '+fields.length;
   $('profileBar').value=count;
   for(const el of fields.filter(x=>x.getAttribute('aria-invalid')==='true'))mark(el);
 }
 function mark(input){
   const msg=validate(input);
   input.setAttribute('aria-invalid',String(!!msg));
   $(input.id+'Hint').textContent=msg;
   input.classList.toggle('input-error',!!msg);
   return !msg;
 }
 for(const field of document.querySelectorAll('#step4 .piv4-field')){
   const label=field.querySelector('label'),controls=field.querySelectorAll('input,select');
   if(!label||!controls.length)continue;
   label.htmlFor=controls[controls.length-1].id;
   for(const control of controls){
     const title=control.id.endsWith('Title')?'คำนำหน้า'+(control.id==='parentTitle'?'ผู้ปกครอง':'นักเรียน'):label.textContent.replace('*','').trim();
     control.setAttribute('aria-label',title);
     if(!fields.includes(control))continue;
     control.setAttribute('aria-required','true');
     const hint=document.createElement('small');hint.className='hint15';hint.id=control.id+'Hint';control.setAttribute('aria-describedby',hint.id);control.closest('.piv4-input-wrap').after(hint);
     if(controls.length>1)field.append(hint);
     if(control.type==='tel')control.inputMode='tel';
     control.addEventListener('input',update);control.addEventListener('change',update);
   }
 }
 for(const [id,token] of Object.entries({fullname:'name',studentPhone:'tel',email:'email',nickname:'nickname',parentPhone:'section-parent tel',parentName:'section-parent name'}))$(id).autocomplete=token;
 memberCheckout.validateProfile=()=>{
    const invalid=fields.filter(input=>!mark(input));update();
    if(invalid.length){
      invalid[0].focus({preventScroll:true});invalid[0].scrollIntoView({block:'center',behavior:'smooth'});return;
    }
    showStep('step5');
 };
 $('email').closest('.piv4-field').before($('gradeLevel').closest('.piv4-field'));
 memberCheckout.updateProfile=update;update();
 memberCheckout.catalog=async()=>{
   const db=window.AreWarinAPI.sb;
   const query=async path=>{
     const [name,args]=path.split('?'),parts=new URLSearchParams(args);
     const {data,error}=await db.from(name).select(parts.get('select'));
     if(error)throw error;
     return data.filter(x=>x.active!==false);
   };
   return BioAdmissions.load(query);
 };
 memberCheckout.filter=async()=>{
   const scope=await memberCheckout.catalog();
   const {types,map,config}=scope;appConfig=config;
   memberCheckout.liveClosed=!types.group&&!types.individual;
   if(memberCheckout.liveClosed){
    const owned=await window.AreWarinAPI.sb.rpc('bioare_video_list27');
    if(!owned.error&&owned.data?.some(c=>c.owned))return true;
    memberCheckout.fail('ขณะนี้ปิดรับสมัครทุกแบบ');return false
   }
   for(const [name,rows] of Object.entries(coursesByTutor)){
     coursesByTutor[name]=rows.filter(c=>c.id&&scope.accepts(c));
     for(const course of coursesByTutor[name])if(map.has(String(course.id)))course.categoryIds=map.get(String(course.id));
   }
   if(window.AW_PRESELECTED_COURSE&&!scope.accepts(window.AW_PRESELECTED_COURSE.course))window.AW_PRESELECTED_COURSE=null;
   const options=document.querySelectorAll('[name=studyTypeRadio],[name=oldStudyType]');
   for(const input of options){
     input.disabled=!types[input.value];if(input.disabled)input.checked=false;
     input.closest('label').hidden=input.disabled;
   }
   if(!types[selectedStudyType]){
     const first=[...options].find(e=>!e.disabled);first.checked=true;selectStudyType(first.value);
   }
   if(!types.group||!types.individual)document.querySelector('#stepStudyType .onb3-grid').classList.add('single15');
   return true;
 };
 memberCheckout.checkOpen=async(button)=>{
   button.disabled=true;
   try{
    const video=window.BioCourse27?.current;
    if(video){
     const [list,scope]=await Promise.all([window.AreWarinAPI.sb.rpc('bioare_video_list27'),memberCheckout.catalog()]);
     if(list.error)throw list.error;
     const offer=list.data.find(c=>c.id===video.id);
     if(!memberCheckout.active||!document.getElementById('pdpaCheck').checked||(!scope.types.individual&&!scope.types.group)||!offer||offer.pending||offer.owned||Number(offer.price)!==Number(video.price)||Number(offer.days)!==Number(video.days)){
      return Swal.fire('ตรวจสอบรายการอีกครั้ง','สถานะหรือรายละเอียดคอร์สเปลี่ยนไป กรุณาเปิดคอร์สใหม่ก่อนชำระเงิน','info');
     }
     return showStep('step7');
    }
    const [scope,catalog]=await Promise.all([memberCheckout.catalog(),window.AreWarinAPI.getPublicCatalog()]);
    const open=new Set(Object.values(catalog.coursesByTutor).flat().filter(scope.accepts).map(c=>String(c.id)));
    if(!scope.types[selectedStudyType]||courseCart.some(c=>c.courseId&&!open.has(String(c.courseId)))){
      return Swal.fire('การเปิดรับเปลี่ยนแปลง','กรุณากลับไปเลือกวิชาหรือรูปแบบที่เปิดอยู่ก่อนชำระเงิน','info');
    }
    appConfig=scope.config;
    if(!selectedGroupClass){
      const code=document.querySelector('[name=studyMode]:checked')?.value;
      const k={yearly:'COURSE_YEARLY',monthly:'COURSE_30H',pack20:'COURSE_20H',pack10:'COURSE_10H',hourly:'COURSE_HOURLY'};
      if(!code||appConfig[k[code]]==='CLOSE'||$('onsiteCheck')?.checked&&appConfig.ONSITE_OPTION==='CLOSE'){
        showStep('step5');return Swal.fire('แพ็กเกจเปลี่ยนแปลง','กรุณาตรวจสอบราคาและเวลาเรียนอีกครั้ง','info');
      }
      if(BioPrices.rulesReady(appConfig.COURSE_RULES_READY)){
        const check=await window.AreWarinAPI.sb.from('course_package_rules').select('course_id,enabled').eq('package_code',code);
        if(check.error)throw check.error;
        if(check.data.some(r=>r.enabled===false&&courseCart.some(c=>c.courseId===r.course_id))){
         showStep('step5');return Swal.fire('แพ็กเกจนี้ปิดรับแล้ว','กรุณาเลือกแพ็กเกจใหม่','info');
        }
      }
    }
    showStep('step7');
   }catch{Swal.fire('ตรวจสอบการเปิดรับไม่ได้','กรุณาลองอีกครั้งก่อนชำระเงิน','warning')}
   finally{button.disabled=false}
 };
})();
