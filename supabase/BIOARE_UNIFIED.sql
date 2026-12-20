-- 07. Apply after 01 and 06. No changes to Auth or original Notify tables.
begin;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('bioare-sheets','bioare-sheets',false,15728640,array['application/pdf'])
on conflict(id) do update set public=false,file_size_limit=15728640,allowed_mime_types=array['application/pdf'];
create table if not exists public.bioare_sheets(
 id uuid primary key default gen_random_uuid(), course_id uuid not null references public.courses(id),
 title text not null check(char_length(trim(title)) between 1 and 140), object_key text unique not null,
 published boolean not null default true, created_at timestamptz not null default now(),created_by uuid default auth.uid()
);
alter table public.bioare_sheets enable row level security;
revoke all on public.bioare_sheets from public,anon,authenticated;
grant select,insert,update,delete on public.bioare_sheets to authenticated;
drop policy if exists sheet_staff on public.bioare_sheets;
create policy sheet_staff on public.bioare_sheets for all to authenticated using(public.is_manager()) with check(public.is_manager());
create or replace function public.bioare_can_read_course(p_course uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select from public.os_student_course_enrollments where student_id=public.aw_my_student_id() and course_id=p_course and status in ('active','completed'));
$$;
revoke all on function public.bioare_can_read_course(uuid) from public,anon;
grant execute on function public.bioare_can_read_course(uuid) to authenticated;
drop policy if exists sheet_read on public.bioare_sheets;
create policy sheet_read on public.bioare_sheets for select to authenticated using(published and public.bioare_can_read_course(course_id));
drop policy if exists bioare_sheet_staff on storage.objects;
create policy bioare_sheet_staff on storage.objects for all to authenticated using(bucket_id='bioare-sheets' and public.is_manager()) with check(bucket_id='bioare-sheets' and public.is_manager());
drop policy if exists bioare_sheet_read on storage.objects;
create policy bioare_sheet_read on storage.objects for select to authenticated using(bucket_id='bioare-sheets' and exists(select 1 from public.bioare_sheets s where s.object_key=objects.name and s.published and public.bioare_can_read_course(s.course_id)));

-- Explicit one-to-one pairing. Only the private server can change a mapping or its snapshot.
create table if not exists public.bioare_notify_courses(
 enrollment_id uuid primary key references public.os_student_course_enrollments(id) on delete cascade,
 remote_id text unique not null,remote_name text not null, synced_at timestamptz, snapshot jsonb,
 linked_by uuid not null
);
create table if not exists public.bioare_wallet_events(
 id uuid primary key default gen_random_uuid(),student_id uuid not null references public.os_students(id),
 delta integer not null check(delta<>0),label text not null check(length(trim(label)) between 1 and 160),
 ref text not null,actor uuid not null default auth.uid(),created_at timestamptz not null default now(),
 state text not null default 'posted' check(state in ('posted','requested','fulfilled','cancelled')),
 unique(student_id,ref)
);
create table if not exists public.bioare_rewards(
 id uuid primary key default gen_random_uuid(),title text not null check(length(trim(title)) between 1 and 100),
 cost integer not null check(cost>0),active boolean not null default true
);
create table if not exists public.bioare_rates(
 id int primary key check(id=1),unit integer not null check(unit>0),present integer not null check(present>=0),
 late integer not null check(late>=0),signup integer not null check(signup>=0),completed integer not null check(completed>=0),enabled boolean not null
);
insert into public.bioare_rates values(1,10,10,5,20,50,true) on conflict do nothing;
alter table public.bioare_notify_courses enable row level security;
alter table public.bioare_wallet_events enable row level security;
alter table public.bioare_rewards enable row level security;
alter table public.bioare_rates enable row level security;
revoke all on public.bioare_notify_courses,public.bioare_wallet_events,public.bioare_rewards,public.bioare_rates from public,anon,authenticated;
grant all on public.bioare_notify_courses to service_role;
grant select on public.bioare_rates,public.bioare_rewards,public.bioare_wallet_events to authenticated;
grant update on public.bioare_rates to authenticated;
grant insert,update on public.bioare_rewards to authenticated;
drop policy if exists bio_rate on public.bioare_rates;
create policy bio_rate on public.bioare_rates for all to authenticated using(public.is_manager()) with check(public.is_manager());
drop policy if exists bio_reward on public.bioare_rewards;
create policy bio_reward on public.bioare_rewards for all to authenticated using(public.is_manager()) with check(public.is_manager());
drop policy if exists bio_event on public.bioare_wallet_events;
create policy bio_event on public.bioare_wallet_events for select to authenticated using(public.is_manager());

create or replace function public.bioare_pairs(p_enrollment uuid default null)
returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('id',e.id,'remote',n.remote_id,'name',n.remote_name,'course',e.course_id,'sync',n.synced_at,'data',n.snapshot)),'[]'::jsonb)
 from public.os_student_course_enrollments e left join public.bioare_notify_courses n on n.enrollment_id=e.id
 where (p_enrollment is null and e.student_id=public.aw_my_student_id() and e.status in ('active','completed','paused') and n.remote_id is not null)
 or (p_enrollment=e.id and public.is_manager());
$$;
-- Prevent the local time form from billing a paired course.
do $$begin
 if to_regprocedure('public.bioare_local_time(uuid,date,time,time,text,uuid,text)') is null then
  alter function public.bioare_log_time(uuid,date,time,time,text,uuid,text) rename to bioare_local_time;
 end if;
end$$;
revoke all on function public.bioare_local_time(uuid,date,time,time,text,uuid,text) from public,anon,authenticated;
create or replace function public.bioare_log_time(p_enrollment uuid,p_day date,p_start time,p_end time,p_status text,p_slot uuid default null,p_topic text default '')
returns jsonb language plpgsql security definer set search_path='' as $$
declare ret jsonb; earned int;
begin
 if not coalesce(public.is_manager(),false) then raise exception 'Manager only'; end if;
 if exists(select 1 from public.bioare_notify_courses where enrollment_id=p_enrollment) then raise exception 'กรุณาบันทึกผ่าน Notify เท่านั้น';end if;
 ret:=public.bioare_local_time(p_enrollment,p_day,p_start,p_end,p_status,p_slot,p_topic);
 select case when not enabled then 0 when p_status='late' then late when p_status='present' then present else 0 end into earned from public.bioare_rates;
 update public.portal_notifications set body=replace(body,'+10 Mito Coin','+'||earned||' Mito Coin') where source_id=ret->>'id' and source_type='teaching_session';
 return ret||jsonb_build_object('coins',earned);
end$$;

create or replace function public.bioare_wallet(p_student uuid default null)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare sid uuid:=coalesce(p_student,public.aw_my_student_id()); r public.bioare_rates; result jsonb;
begin
 if auth.uid() is null or (p_student is not null and not coalesce(public.is_manager(),false)) then raise exception 'Access denied';end if;
 select * into r from public.bioare_rates where id=1;
 with paid as (
   select p.id,p.verified_at dt,p.verified_amount amt,coalesce(nullif(en.course_text,''),'ค่าเรียน') title
   from public.payments p join public.enrollments en on en.id=p.enrollment_id
   where p.status='paid' and en.status='confirmed' and p.verified_amount>0 and p.verified_at is not null
     and exists(select from public.os_student_course_enrollments e where e.source_enrollment_id=en.id and e.student_id=sid and e.status in ('active','paused','completed'))
     and not exists(select from public.os_student_course_enrollments e where e.source_enrollment_id=en.id and e.student_id<>sid)
 ), ranked as (
   select *,sum(amt) over(order by dt,id)-amt as previous_paid from paid
 ), history as (
   select x.title,x.session_date::timestamptz dt,a.status from public.os_student_attendance a join public.os_attendance_sessions x on x.id=a.session_id
   where a.student_id=sid and x.status='completed' and a.status in ('present','late')
     and not exists(select from public.os_student_course_enrollments e join public.bioare_notify_courses b on b.enrollment_id=e.id where e.student_id=sid and e.course_id is not distinct from x.course_id)
   union all
   select v->>'topic',(v->>'lesson_date')::timestamptz,v->>'status' from public.bioare_notify_courses b join public.os_student_course_enrollments e on e.id=b.enrollment_id
     cross join lateral jsonb_array_elements(b.snapshot->'attendance') v where e.student_id=sid and e.status in ('active','completed','paused') and v->>'status' in ('present','late')
 ), events as (
   select 'สมัครสมาชิก' label,r.signup::numeric delta,null::timestamptz dt,'posted' state where sid is not null
   union all select 'ชำระ · '||title,floor(amt/r.unit*case when previous_paid>=30000 then 2 when previous_paid>=15000 then 1.5 when previous_paid>=8000 then 1.25 when previous_paid>=3000 then 1.1 else 1 end),dt,'posted' from ranked
   union all select coalesce(title,'เรียนสด'),case when status='present' then r.present else r.late end,dt,'posted' from history
   union all select 'จบ · '||coalesce(e.course_label,'คอร์สเรียน'),r.completed,e.updated_at,'posted' from public.os_student_course_enrollments e where e.student_id=sid and e.status='completed'
   union all select label,delta,created_at,state from public.bioare_wallet_events where student_id=sid and state<>'cancelled'
 )
 select jsonb_build_object('balance',coalesce(sum(delta),0),'paid',coalesce((select sum(amt) from paid),0),'rules',to_jsonb(r),
 'events',coalesce(jsonb_agg(to_jsonb(events) order by dt desc nulls last),'[]'::jsonb),
 'rewards',coalesce((select jsonb_agg(to_jsonb(b) order by cost) from public.bioare_rewards b where active),'[]'::jsonb)) into result from events where delta<>0;
 return result;
end $$;

create or replace function public.bioare_wallet_action(p_action text,p_id uuid,p_delta int default null,p_label text default '',p_ref uuid default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare sid uuid:=public.aw_my_student_id(); reward public.bioare_rewards; event public.bioare_wallet_events; bal integer;
begin
 if auth.uid() is null then raise exception 'Sign in required';end if;
 if p_action='redeem' then
   if sid is null or p_ref is null or not (select enabled from public.bioare_rates where id=1) then raise exception 'ยังแลกไม่ได้';end if;
   perform 1 from public.os_students where id=sid for update;
   select * into reward from public.bioare_rewards where id=p_id and active for share;
   if not found then raise exception 'รางวัลนี้ปิดแล้ว';end if;
   bal:=(public.bioare_wallet()->>'balance')::integer;
   if bal<reward.cost then raise exception 'เหรียญไม่เพียงพอ';end if;
   insert into public.bioare_wallet_events(student_id,delta,label,ref,state) values(sid,-reward.cost,reward.title,'reward:'||p_ref,'requested');
 elsif not coalesce(public.is_manager(),false) then raise exception 'Manager only';
 elsif p_action='adjust' then
   perform 1 from public.os_students where id=p_id for update;
   if p_ref is null or p_delta=0 or p_delta+(public.bioare_wallet(p_id)->>'balance')::int<0 then raise exception 'ตรวจสอบจำนวนเหรียญ';end if;
   insert into public.bioare_wallet_events(student_id,delta,label,ref) values(p_id,p_delta,trim(p_label),'manual:'||p_ref);
 elsif p_action in ('cancelled','fulfilled') then
   update public.bioare_wallet_events set state=p_action where id=p_id and state='requested' returning * into event;
   if not found then raise exception 'ดำเนินการแล้ว';end if;
 else raise exception 'Unknown action';end if;
 return jsonb_build_object('ok',true);
end$$;
revoke all on function public.bioare_pairs(uuid),public.bioare_log_time(uuid,date,time,time,text,uuid,text),public.bioare_wallet(uuid),public.bioare_wallet_action(text,uuid,int,text,uuid) from public,anon;
grant execute on function public.bioare_pairs(uuid),public.bioare_log_time(uuid,date,time,time,text,uuid,text),public.bioare_wallet(uuid),public.bioare_wallet_action(text,uuid,int,text,uuid) to authenticated;
create or replace function public.bioare_student_for_course(p_id uuid) returns uuid language sql stable security definer set search_path='' as $$
 select student_id from public.os_student_course_enrollments where id=p_id and public.is_manager()
$$;
revoke all on function public.bioare_student_for_course(uuid) from public,anon;
grant execute on function public.bioare_student_for_course(uuid) to authenticated;
create table if not exists public.bioare_alert_config(
 id integer primary key check(id=1),low numeric not null default 4 check(low>=0),minutes int not null default 60 check(minutes between 0 and 1440),
 balance_on boolean not null default true, hourly_on boolean not null default true, sheets_on boolean not null default true, classes_on boolean not null default true
);
insert into public.bioare_alert_config(id) values(1) on conflict do nothing;
alter table public.bioare_alert_config enable row level security;
revoke all on public.bioare_alert_config from public,anon,authenticated;
grant select,update on public.bioare_alert_config to authenticated;
drop policy if exists bio_alert on public.bioare_alert_config;
create policy bio_alert on public.bioare_alert_config for all to authenticated using(public.is_manager()) with check(public.is_manager());
create or replace function public.bioare_receipts() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('number',en.receipt_no,'course',en.course_text,'token',en.receipt_token,'amount',p.verified_amount) order by p.verified_at desc),'[]'::jsonb)
 from public.enrollments en join public.payments p on p.enrollment_id=en.id
 where en.status='confirmed' and en.receipt_no is not null and p.status='paid' and p.verified_amount is not null and p.verified_at is not null
 and exists(select 1 from public.os_student_course_enrollments e where e.source_enrollment_id=en.id and e.student_id=public.aw_my_student_id())
 and not exists(select 1 from public.os_student_course_enrollments e where e.source_enrollment_id=en.id and e.student_id<>public.aw_my_student_id())
$$;
create unique index if not exists bioare_reminder_once on public.portal_notifications(student_id,source_id) where source_type='classphere7';
create or replace function public.bioare_check_alerts(p_sid uuid default null)
returns int language plpgsql security definer set search_path='' as $$
declare conf public.bioare_alert_config; cnt int;
begin
 select * into conf from public.bioare_alert_config where id=1;
 with courses as (
 select e.id,e.student_id sid,e.course_id,coalesce(e.course_label,c.name,'คอร์สเรียนสด') title,
   b.snapshot snap,case when b.enrollment_id is null then e.hours_unlimited or coalesce(p.unlimited,false) else false end unlimited,
   coalesce((b.snapshot->>'hourly')::boolean,false) hourly,
   coalesce((b.snapshot->>'purchased')::numeric,p.total_hours,e.hours_total) bought,
   coalesce((b.snapshot->>'used')::numeric,p.used_hours,e.hours_used) used
 from public.os_student_course_enrollments e left join public.bioare_notify_courses b on e.id=b.enrollment_id
 left join public.os_hour_pools p on p.id=e.hour_pool_id left join public.courses c on c.id=e.course_id
 where e.status='active' and (p_sid is null or e.student_id=p_sid)
 ), upcoming as (
 select a.sid,a.id,t.start_at dt,coalesce(t.title,a.title) topic from courses a join public.os_teaching_schedule t on t.student_course_enrollment_id=a.id and t.student_id=a.sid
 where a.snap is null and t.status in('scheduled','rescheduled')
 union all select a.sid,a.id,(x->>'starts_at')::timestamptz,x->>'topic' from courses a cross join lateral jsonb_array_elements(a.snap->'slots') x
 ), alerts as (
 select sid,case when bought<=used then 'ชั่วโมงเรียนครบแล้ว' else 'ชั่วโมงเรียนใกล้หมด' end title, title||' · เหลือ '||greatest(0,bought-used)||' ชม.' body,'low/'||id||'/'||used||'/'||bought ref
 from courses where conf.balance_on and not unlimited and not hourly and bought>0 and bought-used<=conf.low
 union all select sid,'สรุปชั่วโมงรอชำระ',title||' · '||used||' ชม.','hourly/'||id||'/'||used from courses where hourly and used>0 and conf.hourly_on
 union all select sid,'ใกล้ถึงเวลาเรียน',topic||' · '||to_char(dt at time zone 'Asia/Bangkok','DD/MM HH24:MI')||' น.','soon/'||id||'/'||extract(epoch from dt) from upcoming where conf.classes_on and dt>now() and dt<=now()+make_interval(mins=>conf.minutes)
 union all select a.sid,'มีชีทใหม่ในห้องเรียน',a.title||' · '||s.title,'sheet/'||s.id from courses a join public.bioare_sheets s on s.course_id=a.course_id where s.published and s.created_at>now()-interval '1 day' and conf.sheets_on
 union all select a.sid,'อัปเดตเวลาเรียน',coalesce(x->>'topic',a.title)||' · '||(x->>'lesson_date')||' · '||case x->>'status' when 'excused' then 'ลา' when 'absent' then 'ขาดเรียน' else (x->>'hours')||' ชม.' end,'att/'||a.id||'/'||(x->>'id')||'/'||(x->>'status')||'/'||(x->>'hours') from courses a cross join lateral jsonb_array_elements(a.snap->'attendance') x where (x->>'lesson_date')::date>=(now() at time zone 'Asia/Bangkok')::date-1 and conf.classes_on
 )
 insert into public.portal_notifications(student_id,title,body,source_type,source_id)
 select sid,title,body,'classphere7',ref from alerts where body is not null on conflict do nothing;
 get diagnostics cnt=row_count; return cnt;
end$$;
create or replace function public.bioare_my_alerts() returns int language plpgsql security definer set search_path='' as $$
declare sid uuid:=public.aw_my_student_id();
begin if sid is null then return 0;end if;return public.bioare_check_alerts(sid);end$$;
revoke all on function public.bioare_check_alerts(uuid),public.bioare_my_alerts(),public.bioare_receipts() from public,anon,authenticated;
grant execute on function public.bioare_check_alerts(uuid) to service_role;
grant execute on function public.bioare_my_alerts(),public.bioare_receipts() to authenticated;
create or replace function public.bioare_broadcast(p_course uuid,p_title text,p_text text)
returns int language plpgsql security definer set search_path='' as $$
declare cnt int;
begin
 if not coalesce(public.is_manager(),false) or length(trim(p_title)) not between 1 and 90 or length(trim(p_text)) not between 1 and 800 then raise exception 'Invalid message';end if;
 insert into public.portal_notifications(student_id,title,body,source_type,source_id)
 select distinct student_id,p_title,p_text,'manager_feed',p_course::text from public.os_student_course_enrollments where status='active' and course_id=p_course;
 get diagnostics cnt=row_count; return cnt;
end$$;
revoke all on function public.bioare_broadcast(uuid,text,text) from public,anon;
grant execute on function public.bioare_broadcast(uuid,text,text) to authenticated;
commit;
