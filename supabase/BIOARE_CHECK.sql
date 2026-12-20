-- Read-only. Does not select records, addresses, names, or keys.
select 'project' as kind, 'Confirm project ref ihmiqtwclnqrezsnswfz in Dashboard' as item, null::boolean as present
union all
select 'table',n,pg_catalog.to_regclass('public.'||n) is not null from unnest(array[
'profiles','courses','course_offerings','enrollments','os_students','os_student_accounts',
'os_student_course_enrollments','portal_notifications','os_teaching_schedule',
'bioare_membership_requests','bioare_site','bioare_line_links','bioare_line_delivery',
'bioare_notify_settings','bioare_mito_usage','bioare_mito_settings','speaker_feedback',
'speaker_feedback_admins','bioare_form_questions','bioare_sessions','bioare_settings'
]) as t(n)
union all
select 'function',n,exists(
  select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace s on s.oid=p.pronamespace
  where s.nspname='public' and p.proname=n)
from unnest(array[
'aw_my_student_id','is_manager','student_v11_bootstrap','student_v19_schedule','get_public_schedule',
'student_v24_services_bootstrap','student_v8_mark_notification_read','student_v24_mark_notification_read',
'bioare_time_roster','bioare_log_time','bioare_my_applications','bioare_sync_membership','bioare_manager_members','bioare_claim_line','bioare_notify_admin',
'bioare_mito_allow','bioare_mito_admin','bioare_is_admin'
]) as f(n)
order by 1,2;
