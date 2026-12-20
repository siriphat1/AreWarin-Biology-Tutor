import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status=200) => new Response(JSON.stringify(body), {status, headers:{...corsHeaders,'Content-Type':'application/json; charset=utf-8'}});
const num = (v: unknown, fallback=0) => Number.isFinite(Number(v)) ? Number(v) : fallback;
const clean = (v: unknown) => String(v ?? '').trim();

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok',{headers:corsHeaders});
  if (req.method !== 'POST') return json({success:false,message:'Method not allowed'},405);

  const url=Deno.env.get('SUPABASE_URL');
  const service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if(!url||!service) return json({success:false,message:'Supabase function environment is incomplete'},500);
  const sb=createClient(url,service,{auth:{persistSession:false}});

  let enrollmentId:string|null=null;
  let slipPath:string|null=null;
  let packageCode='monthly';
  let packageHours:number|null=30;
  let packageUnlimited=false;
  try {
    const d=await req.json();
    const studentType=clean(d.studentType)==='old'?'old':'new';
    const renewalMode=clean(d.renewalMode);
    const isCatalogEnrollment=studentType==='new'||(studentType==='old'&&renewalMode==='catalog');
    const fullname=clean(d.fullname);
    if(!fullname) throw new Error('กรุณากรอกชื่อผู้สมัคร');

    const courseText=clean(d.course);
    const tutorText=clean(d.tutor);
    const phone=clean(d.phone);
    if(isCatalogEnrollment && (!courseText || !tutorText)) throw new Error('ข้อมูลคอร์สหรือติวเตอร์ไม่ครบ');

    // Returning-student renewal must point back to a real prior enrollment found by the registered phone.
    if(studentType==='old'&&renewalMode==='catalog'){
      const previousEnrollmentId=clean(d.previousEnrollmentId);
      const lookupPhone=clean(d.lookupPhone).replace(/\D/g,'');
      if(!previousEnrollmentId||lookupPhone.length<9) throw new Error('ไม่พบข้อมูลอ้างอิงนักเรียนเดิม กรุณาค้นหาด้วยเบอร์โทรอีกครั้ง');
      const {data:previous,error:previousErr}=await sb.from('enrollments').select('id,phone').eq('id',previousEnrollmentId).maybeSingle();
      if(previousErr||!previous) throw new Error('ไม่พบรายการสมัครเดิม');
      const previousPhone=clean(previous.phone).replace(/\D/g,'');
      if(previousPhone!==lookupPhone) throw new Error('เบอร์โทรไม่ตรงกับรายการสมัครเดิม');
    }

    // Duplicate guard: same formatted phone + course during the last 5 minutes.
    if(isCatalogEnrollment && phone){
      const since=new Date(Date.now()-5*60*1000).toISOString();
      const {data:dupe}=await sb.from('enrollments').select('id').eq('phone',phone).eq('course_text',courseText).gte('created_at',since).limit(1);
      if(dupe?.length) throw new Error('พบการส่งข้อมูลซ้ำ กรุณารอสักครู่');
    }

    const normalized:any[]=[];
    let finalAmount=0;
    let promotionCode:string|null=clean(d.discountCode).toUpperCase()||null;

    if(isCatalogEnrollment){
      const rawItems=Array.isArray(d.courseItems)?d.courseItems:[];

      for(const item of rawItems){
        let courseId=clean(item?.courseId)||null;
        let tutorId=clean(item?.tutorId)||null;
        let offeringId=clean(item?.offeringId)||null;
        const courseName=clean(item?.courseName);
        const tutorName=clean(item?.tutorName);
        if(!courseId && courseName){
          let q=sb.from('courses').select('id,tutor_id,name,active,is_university').eq('name',courseName).eq('active',true);
          if(tutorId) q=q.eq('tutor_id',tutorId);
          const {data:resolved}=await q.limit(1).maybeSingle();
          courseId=resolved?.id||null; tutorId=tutorId||resolved?.tutor_id||null;
        }
        if(!courseId) throw new Error('ไม่พบคอร์สที่เลือก');
        const {data:courseRow,error:courseErr}=await sb.from('courses').select('id,tutor_id,name,active,is_university').eq('id',courseId).maybeSingle();
        if(courseErr||!courseRow||!courseRow.active) throw new Error(`คอร์ส ${courseName||courseId} ยังไม่เปิดใช้งาน`);
        tutorId=courseRow.tutor_id;
        const {data:offers,error:offerErr}=await sb.from('course_offerings').select('id,starts_on,ends_on').eq('course_id',courseId).eq('status','open').eq('enrollment_open',true);
        if(offerErr) throw offerErr;
        const today=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Bangkok'});
        const offering=offers?.find(o=>(!offeringId||o.id===offeringId)&&(!o.starts_on||o.starts_on<=today)&&(!o.ends_on||o.ends_on>=today));
        if(!offering)throw new Error('คอร์ส '+courseRow.name+' ยังไม่เปิดรับสมัคร');
        offeringId=offering.id;
        let resolvedTutorName=tutorName;
        if(!resolvedTutorName && tutorId){ const {data:t}=await sb.from('tutors').select('display_name').eq('id',tutorId).maybeSingle(); resolvedTutorName=t?.display_name||''; }
        normalized.push({tier:courseRow.is_university?'university':'standard',courseId,tutorId,offeringId,courseName:courseRow.name,tutorName:resolvedTutorName});
      }
      if(!normalized.length) throw new Error('ไม่พบ Course UUID สำหรับรายการที่เลือก กรุณารีเฟรชหน้าแล้วเลือกคอร์สอีกครั้ง');
      packageCode=['yearly','monthly','pack20','pack10','hourly'].includes(clean(d.selectedMode)) ? clean(d.selectedMode) : 'monthly';
      packageUnlimited=packageCode==='yearly';
      packageHours=packageUnlimited?null:(packageCode==='monthly'?30:packageCode==='pack20'?20:packageCode==='pack10'?10:Math.max(1,Math.floor(num(d.hourlyCount,1))));
      const keys:Record<string,string>={yearly:'COURSE_YEARLY',monthly:'COURSE_30H',pack20:'COURSE_20H',pack10:'COURSE_10H',hourly:'COURSE_HOURLY'};
      const {data:settings,error:settingsError}=await sb.from('app_settings').select('key,value').in('key',[keys[packageCode],'COURSE_RULES_READY']);
      if(settingsError)throw settingsError;
      const flags=Object.fromEntries((settings||[]).map(row=>[row.key,row.value?.value??row.value]));
      if(flags[keys[packageCode]]==='CLOSE')throw new Error('รูปแบบการเรียนนี้ปิดรับแล้ว');
      const {data:prices,error:priceErr}=await sb.from('course_prices').select('tier,amount').eq('package_code',packageCode).eq('active',true);
      if(priceErr)throw priceErr;
      const rules=new Map<string,{enabled:boolean,custom_price:number|null}>();
      if([true,'true','READY'].includes(flags.COURSE_RULES_READY)){
        const {data:rows,error}=await sb.from('course_package_rules').select('course_id,enabled,custom_price').eq('package_code',packageCode).in('course_id',normalized.map(c=>c.courseId));
        if(error)throw error;
        for(const row of rows||[])rules.set(row.course_id,row);
      }
      const isGroup=clean(d.studyType)==='group';
      const groupSize=Math.max(1,Math.min(100,Math.floor(num(d.groupSize,1))));
      const groupDiscount:Record<string,number>={yearly:3000,monthly:700,pack20:500,pack10:200,hourly:20};
      const units=normalized.map(course=>{
        const rate=prices?.find(p=>p.tier===course.tier);
        const rule=rules.get(course.courseId);
        if(rate?.amount==null||rule?.enabled===false)throw new Error('ไม่พบราคาที่เปิดรับสำหรับคอร์สที่เลือก');
        return Math.max(0,num(rule?.custom_price??rate.amount)-(isGroup?groupDiscount[packageCode]:0));
      });
      const unit=clean(d.cartShareMode)==='separate'?units.reduce((sum,v)=>sum+v,0):Math.max(...units);
      if(packageCode==='hourly') finalAmount=unit*Math.max(1,Math.floor(num(d.hourlyCount,1)))*groupSize;
      else finalAmount=unit*groupSize;
      if(d.onsite) finalAmount+=150;

      if(promotionCode){
        const {data:promo}=await sb.from('promotions').select('*').eq('code',promotionCode).eq('active',true).maybeSingle();
        const now=Date.now();
        if(promo && (!promo.starts_at||now>=new Date(promo.starts_at).getTime()) && (!promo.ends_at||now<=new Date(promo.ends_at).getTime())){
          const value=num(promo.discount_value);
          const discount=promo.discount_type==='percent'?Math.round(finalAmount*value/100):value;
          finalAmount=Math.max(0,finalAmount-discount);
        }else{
          promotionCode=null;
        }
      }
    } else {
      // Renewal/custom legacy amount is intentionally manager-defined in the existing flow.
      finalAmount=Math.max(0,num(d.price,0));
    }

    const {data:receiptNo,error:receiptErr}=await sb.rpc('next_receipt_no');
    if(receiptErr) throw receiptErr;

    const enrollmentRow={
      receipt_no:receiptNo,
      student_type:studentType,
      fullname,
      nickname:clean(d.nickname)||null,
      phone:phone||null,
      line_id:clean(d.lineId)||null,
      email:clean(d.email)||null,
      grade:clean(d.grade)||null,
      school:clean(d.school)||null,
      faculty:clean(d.faculty)||null,
      province:clean(d.province)||null,
      parent_name:clean(d.parentName)||null,
      parent_relation:clean(d.parentRelation)||null,
      parent_phone:clean(d.parentPhone)||null,
      study_type:clean(d.studyType)||null,
      group_size:Math.max(1,Math.floor(num(d.groupSize,1))),
      additional_students:Array.isArray(d.additionalStudents)?d.additionalStudents:[],
      tutor_text:tutorText||null,
      course_text:courseText||null,
      mode_text:clean(d.modeLabel)||clean(d.mode)||clean(d.selectedMode)||null,
      hours_text:clean(d.hours)||null,
      time_text:clean(d.time)||null,
      amount_quoted:finalAmount,
      promotion_code:promotionCode,
      status:'pending_payment_verification',
      policy_version_acknowledged:Math.max(1,Math.floor(num(d.policyVersion,1))),
      policy_acknowledged_at:new Date().toISOString(),
      raw_payload:{...d,fileData:undefined}
    };
    const {data:enrollment,error:enrollErr}=await sb.from('enrollments').insert(enrollmentRow).select('id,receipt_no,receipt_token').single();
    if(enrollErr) throw enrollErr;
    enrollmentId=enrollment.id;

    // V15 canonical course line items. These UUID links are the bridge used by
    // Tutor OS, Student Portal, hour pools and future subwebs. Never rely on
    // course name text when a UUID is available.
    if(isCatalogEnrollment){
      const shareMode=clean(d.cartShareMode)==='separate'?'separate':'shared';
      const allocatedAmount=normalized.length?Math.round((finalAmount/normalized.length)*100)/100:0;
      const rows=normalized.map(x=>({
        enrollment_id:enrollment.id,
        course_id:x.courseId,
        tutor_id:x.tutorId,
        offering_id:x.offeringId,
        course_name_snapshot:x.courseName,
        tutor_name_snapshot:x.tutorName||null,
        package_code:packageCode,
        share_mode:shareMode,
        hours_allocated:packageHours,
        hours_unlimited:packageUnlimited,
        amount_allocated:allocatedAmount,
        status:'pending'
      }));
      const {error:itemErr}=await sb.from('enrollment_items').insert(rows);
      if(itemErr) throw itemErr;
    }

    // Reserve every selected slot for every tutor in the cart using the DB lock/capacity function.
    if(isCatalogEnrollment){
      const tutorNames=tutorText.split(',').map((x:string)=>x.trim()).filter(Boolean);
      const {data:tutors,error:tutorErr}=await sb.from('tutors').select('id,display_name').in('display_name',tutorNames);
      if(tutorErr) throw tutorErr;
      const tutorIds=(tutors||[]).map((x:any)=>x.id);
      const selections=Array.isArray(d.scheduleSelections)?d.scheduleSelections:[];
      if(tutorIds.length && selections.length===0) throw new Error('กรุณาเลือกเวลาเรียน');
      if(tutorIds.length && selections.length){
        const {error:reserveErr}=await sb.rpc('reserve_enrollment_schedule',{p_enrollment_id:enrollment.id,p_tutor_ids:tutorIds,p_selections:selections,p_seats:Math.max(1,Math.floor(num(d.groupSize,1)))});
        if(reserveErr) throw reserveErr;
      }
    }

    const method=clean(d.paymentMethod)==='cash'?'cash':'transfer';
    if(method==='transfer'){
      if(!d.fileData) throw new Error('กรุณาแนบสลิปการชำระเงิน');
      const binary=Uint8Array.from(atob(String(d.fileData)),c=>c.charCodeAt(0));
      const rawName=clean(d.fileName)||'slip.jpg';
      const ext=(rawName.split('.').pop()||'jpg').replace(/[^a-zA-Z0-9]/g,'').toLowerCase()||'jpg';
      slipPath=`${new Date().toISOString().slice(0,7)}/${enrollment.id}.${ext}`;
      const {error:uploadErr}=await sb.storage.from('payment-slips').upload(slipPath,binary,{contentType:clean(d.mimeType)||'image/jpeg',upsert:false});
      if(uploadErr) throw uploadErr;
    }

    const {error:payErr}=await sb.from('payments').insert({
      enrollment_id:enrollment.id,
      payment_method:method,
      amount_submitted:finalAmount,
      slip_path:slipPath,
      status:'pending'
    });
    if(payErr) throw payErr;

    return json({success:true,enrollmentId:enrollment.id,receiptNo:enrollment.receipt_no,receiptToken:enrollment.receipt_token,amount:finalAmount,status:'pending'});
  } catch(err){
    console.error(err);
    // Enrollment is the parent row; deleting it rolls back reservations and payment rows.
    if(enrollmentId) await sb.from('enrollments').delete().eq('id',enrollmentId);
    if(slipPath) await sb.storage.from('payment-slips').remove([slipPath]);
    return json({success:false,message:err instanceof Error?err.message:String(err)},400);
  }
});
