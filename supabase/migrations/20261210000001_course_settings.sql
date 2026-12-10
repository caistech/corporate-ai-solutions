-- Own Your Stack — student notification preference (Settings → Notifications).
alter table public.course_students
  add column if not exists notify_email boolean not null default true;
