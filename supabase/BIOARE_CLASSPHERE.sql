-- BioAre Classphere. Run after Student OS on the existing project.
-- No new login, wallet or public tables. All times entered as Thai local time.
begin;
create or replace function public.bioare_time_roster(p_day date, p_search text default '')
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
 if auth.uid() is null or not coalesce(public.is_manager(),false) then
   raise exception 'Manager only' using errcode='42501';
 end if;
 select coalesce(jsonb_agg(to_jsonb(r) order by r.name,r.course),'[]'::jsonb) into result from (
   select e.id, s.display_name as name,s.student_code as code,
      coalesce(nullif(e.course_label,''),c.name,'คอร์สเรียนสด') as course,
      coalesce(p.unlimited,e.hours_unlimited) as unlimited,
      coalesce(p.total_hours,e.hours_total)-coalesce(p.used_hours,e.hours_used) as remaining,
      coalesce((select jsonb_agg(jsonb_build_object('id',t.id,'title',t.title,'status',t.status,
        'start',to_char(t.start_at at time zone 'Asia/Bangkok','HH24:MI'),
        'end',to_char(t.end_at at time zone 'Asia/Bangkok','HH24:MI')) order by t.start_at)
        from public.os_teaching_schedule t where t.student_course_enrollment_id=e.id and t.student_id=s.id
        and (t.start_at at time zone 'Asia/Bangkok')::date=p_day
        and t.status in ('scheduled','rescheduled','in_progress') and t.session_id is null),'[]'::jsonb) as slots,
      coalesce((select jsonb_agg(jsonb_build_object('title',x.title,'start',to_char(x.start_time,'HH24:MI'),
        'end',to_char(x.end_time,'HH24:MI'),'status',a.status,'hours',a.deducted_hours) order by x.start_time)
        from public.os_student_attendance a join public.os_attendance_sessions x on x.id=a.session_id
        where a.student_id=s.id and x.session_date=p_day and x.status='completed'
          and x.course_id is not distinct from e.course_id),'[]'::jsonb) as saved
    from public.os_student_course_enrollments e join public.os_students s on s.id=e.student_id
    left join public.courses c on c.id=e.course_id
    left join public.os_hour_pools p on p.id=e.hour_pool_id and p.student_id=s.id
    where e.status='active' and s.status='active' and not s.archived
      and position(lower(trim(coalesce(p_search,''))) in lower(concat_ws(' ',s.display_name,s.student_code,s.nickname,e.course_label,c.name)))>0
    order by s.display_name,e.id limit 60
 ) r;
 return result;
end $$;

create or replace function public.bioare_log_time(
 p_enrollment uuid,p_day date,p_start time,p_end time,p_status text,
 p_slot uuid default null,p_topic text default ''
) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 actor uuid:=auth.uid();
 e public.os_student_course_enrollments;
 pool public.os_hour_pools;
 slot public.os_teaching_schedule;
 sid uuid;
 lesson uuid;
 begins timestamptz:=(p_day+p_start) at time zone 'Asia/Bangkok';
 ends timestamptz:=(p_day+p_end) at time zone 'Asia/Bangkok';
 attended boolean:=p_status in ('present','late');
 mins integer;
 hours numeric(10,2);
 title_text text;
begin
 if actor is null or not coalesce(public.is_manager(),false) then
   raise exception 'Manager only' using errcode='42501';
 end if;
 if begins is null or ends is null or ends<=begins or ends>now()
    or p_status is null or p_status not in ('present','late','absent','leave') then
   raise exception 'ตรวจสอบเวลาและสถานะ บันทึกได้เฉพาะคาบที่จบแล้ว';
 end if;
 select student_id into sid from public.os_student_course_enrollments where id=p_enrollment;
 -- Serialize all course bookings for the same student, including simultaneous clicks.
 perform 1 from public.os_students where id=sid and status='active' and not archived for update;
 if not found then raise exception 'ไม่พบนักเรียนที่เปิดใช้งาน';end if;
 select * into e from public.os_student_course_enrollments where id=p_enrollment and student_id=sid and status='active' for update;
 if not found then raise exception 'คอร์สนี้ไม่ได้เปิดใช้งาน';end if;
 if p_slot is not null then
   select * into slot from public.os_teaching_schedule where id=p_slot and student_course_enrollment_id=e.id
     and student_id=sid and session_id is null and status in ('scheduled','rescheduled','in_progress')
     and (start_at at time zone 'Asia/Bangkok')::date=p_day for update;
   if not found then raise exception 'คาบนี้ถูกปิดหรือเปลี่ยนแปลงแล้ว กรุณาโหลดใหม่';end if;
 elsif exists(select 1 from public.os_teaching_schedule t where t.student_id=sid
      and t.student_course_enrollment_id=e.id and t.status<>'cancelled' and t.start_at<ends and t.end_at>begins) then
   raise exception 'มีคาบในตารางแล้ว โปรดเลือกคาบนั้นหรือเปิดดูประวัติ';
 end if;
 if exists(select 1 from public.os_student_attendance a join public.os_attendance_sessions x on x.id=a.session_id
   where a.student_id=sid and x.status<>'cancelled' and x.session_date=p_day
   and coalesce(x.actual_start_at,(x.session_date+x.start_time) at time zone 'Asia/Bangkok')<ends
   and coalesce(x.actual_end_at,(x.session_date+x.end_time) at time zone 'Asia/Bangkok')>begins) then
   raise exception 'นักเรียนมีบันทึกเวลาในช่วงนี้แล้ว';
 end if;
 mins:=floor(extract(epoch from ends-begins)/60);
 if mins<1 then raise exception 'เวลาเรียนต้องไม่น้อยกว่า 1 นาที';end if;
 hours:=case when attended then round(mins/60.0,2) else 0 end;
 if attended then
   if e.hour_pool_id is not null then
     select * into pool from public.os_hour_pools where id=e.hour_pool_id and student_id=sid and status='active' for update;
     if not found then raise exception 'ตรวจสอบสถานะแพ็กชั่วโมงของนักเรียน';end if;
     if not pool.unlimited and hours>coalesce(pool.total_hours,e.hours_total)-pool.used_hours then
       raise exception 'ชั่วโมงคงเหลือไม่พอ';end if;
   elsif not e.hours_unlimited and hours>e.hours_total-e.hours_used then
     raise exception 'ชั่วโมงคงเหลือไม่พอ';
   end if;
 end if;
 title_text:=left(coalesce(nullif(trim(p_topic),''),nullif(slot.title,''),nullif(e.course_label,''),(select name from public.courses where id=e.course_id),'คาบเรียนสด'),160);
 insert into public.os_attendance_sessions(course_id,tutor_id,session_date,start_time,end_time,title,status,created_by,
   actual_start_at,actual_end_at,duration_minutes,billable_hours,duration_source,deduction_status,deducted_at,deducted_by)
 values(e.course_id,coalesce(slot.tutor_id,e.tutor_id),p_day,p_start,p_end,title_text,'completed',actor,
   begins,ends,mins,hours,'manual',case when attended then 'deducted' else 'not_deducted' end,
   case when attended then now() end,case when attended then actor end) returning id into lesson;
 insert into public.os_student_attendance(session_id,student_id,status,checked_in_at,source,billable,deducted_hours)
 values(lesson,sid,p_status,case when attended then begins end,'admin',attended,hours);
 if attended and pool.id is not null then
   insert into public.os_hour_ledger(pool_id,student_id,student_course_enrollment_id,course_id,session_id,entry_type,hours_delta,note,created_by)
     values(pool.id,sid,e.id,e.course_id,lesson,'usage',hours,'BioAre Classphere',actor);
   -- Existing ledger trigger owns pool totals. Roll back if unavailable or inconsistent.
   if not exists(select 1 from public.os_hour_pools where id=pool.id and used_hours=pool.used_hours+hours) then
     raise exception 'ยอดชั่วโมงไม่ตรงกับประวัติ ตรวจสอบระบบ Hour Ledger ก่อนบันทึก';
   end if;
 elsif attended then
   update public.os_student_course_enrollments set hours_used=hours_used+hours,updated_at=now() where id=e.id;
 end if;
 if p_slot is not null then
   update public.os_teaching_schedule set status='completed',session_id=lesson,updated_at=now() where id=p_slot;
 end if;
 insert into public.portal_notifications(student_id,title,body,notification_type,source_type,source_id)
 values(sid,'ครูบันทึกเวลาเรียนแล้ว',title_text||' · '||to_char(p_day,'DD/MM/YYYY')||
   case when attended then ' · ใช้ '||hours::text||' ชม. · +10 Mito Coin' when p_status='leave' then ' · ลา' else ' · ขาดเรียน' end,
   'hours','teaching_session',lesson::text);
 return jsonb_build_object('id',lesson,'hours',hours,'coins',case when attended then 10 else 0 end);
end $$;
revoke all on function public.bioare_time_roster(date,text),public.bioare_log_time(uuid,date,time,time,text,uuid,text) from public,anon;
grant execute on function public.bioare_time_roster(date,text),public.bioare_log_time(uuid,date,time,time,text,uuid,text) to authenticated;
-- Keep additional course applications visible while the payment is reviewed.
-- Only the authenticated student's own recent receipt can be attached.
create or replace function public.bioare_my_applications(p_receipt uuid default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); sid uuid:=public.aw_my_student_id(); rid uuid; result jsonb;
begin
 if uid is null then raise exception 'Sign in required';end if;
 if p_receipt is not null then
   select e.id into rid from public.enrollments e
    join public.os_students s on s.id=sid
    join auth.users u on u.id=uid
    where e.receipt_token=p_receipt and e.student_type='old'
      and u.email_confirmed_at is not null and u.deleted_at is null
      and lower(trim(e.email))=lower(trim(u.email))
      and nullif(regexp_replace(e.phone,'[^0-9]','','g'),'')=regexp_replace(s.phone,'[^0-9]','','g')
      and e.created_at>=now()-interval '15 minutes' and e.status='pending_payment_verification';
   if rid is null then raise exception 'Unable to attach receipt';end if;
   insert into public.bioare_membership_requests(enrollment_id,user_id) values(rid,uid) on conflict do nothing;
 end if;
 select coalesce(jsonb_agg(jsonb_build_object('course',nullif(trim(e.course_text),''),'submitted',e.created_at)
        order by e.created_at desc),'[]'::jsonb) into result
   from public.bioare_membership_requests r join public.enrollments e on e.id=r.enrollment_id
   where r.user_id=uid and e.status='pending_payment_verification';
 return result;
end $$;
revoke all on function public.bioare_my_applications(uuid) from public,anon;
grant execute on function public.bioare_my_applications(uuid) to authenticated;
commit;
