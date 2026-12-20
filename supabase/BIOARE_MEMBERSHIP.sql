-- Install after Student OS. A receipt only records a request. It never changes a payment status.
begin;
create table if not exists public.bioare_membership_requests (
  enrollment_id uuid primary key references public.enrollments(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  requested_at timestamptz not null default now()
);
create index if not exists bioare_membership_user_idx on public.bioare_membership_requests(user_id);
alter table public.bioare_membership_requests enable row level security;
revoke all on public.bioare_membership_requests from public, anon, authenticated;

create or replace function public.bioare_sync_membership(p_receipt uuid default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  verified_email text;
  candidate uuid;
  request_id uuid;
  pending boolean;
begin
  if uid is null then raise exception 'Sign in required'; end if;
  select lower(trim(u.email)) into verified_email from auth.users u
  where u.id=uid and u.email_confirmed_at is not null and u.deleted_at is null;
  if nullif(verified_email,'') is null then raise exception 'Confirm email first'; end if;
  if exists(select 1 from public.os_student_accounts a where a.user_id=uid) then
    return jsonb_build_object('linked',public.aw_my_student_id() is not null);
  end if;

  if p_receipt is not null then
    -- Bind only a recent, newly submitted first enrollment for this confirmed email.
    select e.id into request_id from public.enrollments e
    where e.receipt_token=p_receipt and lower(trim(e.email))=verified_email
      and e.student_type='new' and e.status='pending_payment_verification'
      and e.created_at >= now() - interval '15 minutes';
    if request_id is null then raise exception 'Unable to link application'; end if;
    insert into public.bioare_membership_requests(enrollment_id,user_id)
      values(request_id,uid) on conflict do nothing;
  end if;

  -- Only the original profile created by this enrollment may be linked.
  -- Existing, disabled, merged or ambiguous profiles require staff review.
  select s.id into candidate
  from public.bioare_membership_requests r
  join public.enrollments e on e.id=r.enrollment_id
  join public.os_students s on s.source_enrollment_id=e.id
  where r.user_id=uid and e.status='confirmed' and e.student_type='new'
    and lower(trim(e.email))=verified_email and lower(trim(s.email))=verified_email
    and s.created_at>=e.created_at and s.status='active' and not s.archived
    and exists(select 1 from public.os_student_course_enrollments x where x.student_id=s.id and x.source_enrollment_id=e.id and x.status='active')
    and not exists(select 1 from public.os_student_course_enrollments x where x.student_id=s.id and x.source_enrollment_id is distinct from e.id)
    and not exists(select 1 from public.os_student_accounts a where a.student_id=s.id)
  order by r.requested_at limit 1 for update of s;
  if candidate is not null then
    insert into public.os_student_accounts(user_id,student_id) values(uid,candidate) on conflict do nothing;
  end if;
  select exists(select 1 from public.bioare_membership_requests r join public.enrollments e on e.id=r.enrollment_id
    where r.user_id=uid and e.status='pending_payment_verification') into pending;
  return jsonb_build_object('linked',public.aw_my_student_id() is not null,'pending',pending);
end;
$$;
revoke all on function public.bioare_sync_membership(uuid) from public,anon;
grant execute on function public.bioare_sync_membership(uuid) to authenticated;
commit;
