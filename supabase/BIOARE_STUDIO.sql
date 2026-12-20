-- Apply after Student OS and BIOARE_MEMBERSHIP.sql.
begin;
create table if not exists public.bioare_site (
  id integer primary key check (id=1),
  revision integer not null default 0,
  content jsonb not null default '{}'::jsonb check (jsonb_typeof(content)='object')
);
insert into public.bioare_site(id) values(1) on conflict do nothing;
alter table public.bioare_site enable row level security;
revoke all on public.bioare_site from public, anon, authenticated;
grant select on public.bioare_site to anon, authenticated;
grant update(content,revision) on public.bioare_site to authenticated;
drop policy if exists bioare_site_read on public.bioare_site;
create policy bioare_site_read on public.bioare_site for select to anon,authenticated using(id=1);
drop policy if exists bioare_site_edit on public.bioare_site;
create policy bioare_site_edit on public.bioare_site for update to authenticated
using (public.is_manager()) with check (public.is_manager() and id=1);

-- A manager can check membership without access to passwords or tokens.
create or replace function public.bioare_manager_members(p_search text default '', p_page integer default 0)
returns table(display_name text, email text, student_code text, joined_at timestamptz, linked boolean, pending boolean)
language plpgsql stable security definer set search_path='' as $$
begin
  if not coalesce(public.is_manager(),false) then raise exception 'Manager only' using errcode='42501'; end if;
  return query
  select coalesce(s.display_name,u.raw_user_meta_data->>'full_name','')::text,
         u.email::text,s.student_code::text,u.created_at,s.id is not null,
         exists (select 1 from public.bioare_membership_requests r
                 join public.enrollments e on e.id=r.enrollment_id
                 where r.user_id=u.id and e.status='pending_payment_verification')
  from auth.users u
  left join public.os_student_accounts a on a.user_id=u.id
  left join public.os_students s on s.id=a.student_id
  where u.deleted_at is null and u.email is not null
    and (a.user_id is not null or u.raw_user_meta_data->>'account_type'='bioare_member'
         or exists(select 1 from public.bioare_membership_requests r where r.user_id=u.id)
         or (u.raw_user_meta_data ? 'full_name' and not exists(select 1 from public.profiles pr where pr.id=u.id and pr.role in ('admin','manager','tutor'))))
    and position(lower(trim(coalesce(p_search,''))) in lower(concat_ws(' ',u.email,s.display_name,u.raw_user_meta_data->>'full_name',s.student_code)))>0
  order by u.created_at desc,u.id limit 26 offset greatest(0,coalesce(p_page,0))::bigint*25;
end;
$$;
revoke all on function public.bioare_manager_members(text,integer) from public,anon;
grant execute on function public.bioare_manager_members(text,integer) to authenticated;
commit;
