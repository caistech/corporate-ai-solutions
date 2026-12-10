-- Own Your Stack — the inventory session's artefact is a written list, not a URL.
alter table public.course_progress
  add column if not exists artefact_note text;
