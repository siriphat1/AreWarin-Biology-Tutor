-- BioAre Notify for an existing Student OS installation. No changes to student or payment records.
begin;
create table if not exists public.bioare_line_links (
  user_id uuid primary key references auth.users(id) on delete cascade,
  line_uid text unique not null check (line_uid ~ '^U[0-9a-f]{32}$'),
  linked_at timestamptz not null default now()
);
create table if not exists public.bioare_line_delivery (
  notification_id uuid primary key references public.portal_notifications(id) on delete cascade,
  user_id uuid not null references public.bioare_line_links(user_id) on delete cascade,
  attempts integer not null default 0,
  attempted_at timestamptz,
  sent_at timestamptz
);
alter table public.bioare_line_links enable row level security;
alter table public.bioare_line_delivery enable row level security;
revoke all on public.bioare_line_links,public.bioare_line_delivery from public,anon,authenticated;
grant select,insert,delete,update on public.bioare_line_links,public.bioare_line_delivery to service_role;

create table if not exists public.bioare_notify_settings (
 id smallint primary key check(id=1), enabled boolean not null default false
);
insert into public.bioare_notify_settings(id) values(1) on conflict do nothing;
alter table public.bioare_notify_settings enable row level security;
revoke all on public.bioare_notify_settings from public,anon,authenticated;
grant select on public.bioare_notify_settings to service_role;
create or replace function public.bioare_notify_admin(p_enabled boolean default null)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if not coalesce(public.is_manager(),false) then raise exception 'Manager only'; end if;
  if p_enabled is not null then
    update public.bioare_notify_settings set enabled=p_enabled where id=1;
  end if;
  return jsonb_build_object(
    'enabled',(select enabled from public.bioare_notify_settings where id=1),
    'linked',(select count(*) from public.bioare_line_links),
    'sent',(select count(*) from public.bioare_line_delivery where sent_at>=now()-interval '24 hours'),
    'retry',(select count(*) from public.bioare_line_delivery where sent_at is null and attempts<4 and attempted_at>now()-interval '12 hours'),
    'failed',(select count(*) from public.bioare_line_delivery where sent_at is null and attempts>=4)
  );
end;
$$;
revoke all on function public.bioare_notify_admin(boolean) from public,anon;
grant execute on function public.bioare_notify_admin(boolean) to authenticated;

-- Claim only recent notifications created after opt-in. Never send a previous student's history.
create or replace function public.bioare_claim_line()
returns table (notification_id uuid,recipient text,headline text)
language sql security invoker set search_path='' as $$
  with candidates as (
    select n.id,a.user_id,l.line_uid,n.title
    from public.portal_notifications n
    join public.os_student_accounts a on a.student_id=n.student_id and a.is_active
    join public.os_students s on s.id=n.student_id and s.status='active' and not s.archived
    join public.bioare_line_links l on l.user_id=a.user_id
    left join public.bioare_line_delivery d on d.notification_id=n.id
    where (select enabled from public.bioare_notify_settings where id=1)
      and n.created_at>=greatest(l.linked_at,a.created_at,now()-interval '12 hours')
      and not n.is_read and d.sent_at is null and coalesce(d.attempts,0)<4
      and (d.attempted_at is null or d.attempted_at<now()-interval '5 minutes')
    order by n.created_at limit 20
  ), claimed as (
    insert into public.bioare_line_delivery as d (notification_id,user_id,attempts,attempted_at)
      select id,user_id,1,now() from candidates
    on conflict (notification_id) do update set attempts=d.attempts+1,attempted_at=now()
      where d.sent_at is null and d.attempts<4 and d.attempted_at<now()-interval '5 minutes'
      and d.user_id=excluded.user_id
    returning d.notification_id
  )
  select c.id,c.line_uid,c.title from candidates c join claimed j on j.notification_id=c.id;
$$;
revoke all on function public.bioare_claim_line() from public,anon,authenticated;
grant execute on function public.bioare_claim_line() to service_role;
commit;
