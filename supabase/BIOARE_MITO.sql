-- Server-only budget and rate limits for Mito, on the existing BioAre project.
begin;
create table if not exists public.bioare_mito_usage(
  bucket text primary key,
  created_at timestamptz not null default now(),
  requests integer not null default 0
);
create table if not exists public.bioare_mito_settings(
  id smallint primary key check(id=1),
  enabled boolean not null default true,
  daily_limit integer not null default 300 check(daily_limit between 1 and 10000)
);
insert into public.bioare_mito_settings(id) values(1) on conflict do nothing;
alter table public.bioare_mito_usage enable row level security;
alter table public.bioare_mito_settings enable row level security;
revoke all on public.bioare_mito_usage,public.bioare_mito_settings from public,anon,authenticated;
grant select on public.bioare_mito_settings to service_role;
create or replace function public.bioare_mito_allow(p_bucket text)
returns boolean language plpgsql security definer set search_path='' as $$
declare lim integer; total integer; today text:='day-'||((now() at time zone 'Asia/Bangkok')::date)::text;
begin
  select daily_limit into lim from public.bioare_mito_settings where id=1 and enabled;
  if lim is null or p_bucket is null or p_bucket !~ '^[0-9a-f]{64}$' then return false; end if;
  delete from public.bioare_mito_usage where created_at<now()-interval '48 hours';
  insert into public.bioare_mito_usage as u(bucket,requests) values(p_bucket,1)
    on conflict(bucket) do update set requests=u.requests+1 returning requests into total;
  if total>8 then return false; end if;
  insert into public.bioare_mito_usage as u(bucket,requests) values(today,1)
    on conflict(bucket) do update set requests=u.requests+1 where u.requests<lim returning requests into total;
  return total is not null;
end;
$$;
revoke all on function public.bioare_mito_allow(text) from public,anon,authenticated;
grant execute on function public.bioare_mito_allow(text) to service_role;
create or replace function public.bioare_mito_admin(p_enabled boolean default null,p_limit integer default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare today text:='day-'||((now() at time zone 'Asia/Bangkok')::date)::text;
begin
  if not coalesce(public.is_manager(),false) then raise exception 'Manager only'; end if;
  if p_enabled is not null or p_limit is not null then
    update public.bioare_mito_settings set enabled=coalesce(p_enabled,enabled),daily_limit=coalesce(p_limit,daily_limit) where id=1;
  end if;
  return (select jsonb_build_object('enabled',enabled,'limit',daily_limit,'used',coalesce((select requests from public.bioare_mito_usage where bucket=today),0)) from public.bioare_mito_settings where id=1);
end;
$$;
revoke all on function public.bioare_mito_admin(boolean,integer) from public,anon;
grant execute on function public.bioare_mito_admin(boolean,integer) to authenticated;
commit;
