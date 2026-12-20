-- Optional one-time update for the old school hourly rate.
-- Preserve the university rate, enabled flags, package prices and course overrides.
begin;
update public.course_prices
set amount=200, updated_at=now()
where tier='standard' and package_code='hourly' and amount=170;
select tier,package_code,amount,active
from public.course_prices where package_code='hourly' order by tier;
commit;
