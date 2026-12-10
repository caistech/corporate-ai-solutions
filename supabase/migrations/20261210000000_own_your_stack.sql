-- Own Your Stack — Phase 1a (course core)
-- Idempotent. RLS on every table. Apply via `supabase db push` ONLY after verifying the
-- linked project ref is the intended database (PRODUCT_STANDARDS §9).

create extension if not exists pgcrypto;

-- 1. Students -----------------------------------------------------------------
create table if not exists public.course_students (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  email text,
  builder text,
  stage int not null default 1 check (stage in (1, 2)),
  status text not null default 'active' check (status in ('active', 'paused', 'completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id)
);
alter table public.course_students enable row level security;
drop policy if exists course_students_self on public.course_students;
create policy course_students_self on public.course_students
  for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- 2. Sessions -----------------------------------------------------------------
create table if not exists public.course_sessions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.course_students(id) on delete cascade,
  conversation_id text,
  agent text,
  stage int check (stage in (1, 2)),
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  duration_secs int,
  outcome text
);
create index if not exists course_sessions_student_idx on public.course_sessions (student_id);
-- Plain unique index: Postgres allows multiple NULLs, and ON CONFLICT (conversation_id) needs a
-- non-partial unique index to infer.
create unique index if not exists course_sessions_conversation_idx
  on public.course_sessions (conversation_id);
alter table public.course_sessions enable row level security;
drop policy if exists course_sessions_self on public.course_sessions;
create policy course_sessions_self on public.course_sessions
  for all
  using (exists (select 1 from public.course_students s where s.id = student_id and s.user_id = auth.uid()))
  with check (exists (select 1 from public.course_students s where s.id = student_id and s.user_id = auth.uid()));

-- 3. Answers ------------------------------------------------------------------
create table if not exists public.course_answers (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.course_students(id) on delete cascade,
  field text not null,
  value text,
  provenance text not null check (provenance in ('voice', 'text')),
  confidence int check (confidence between 1 and 5),
  asked_at timestamptz not null default now()
);
create index if not exists course_answers_student_idx on public.course_answers (student_id);
alter table public.course_answers enable row level security;
drop policy if exists course_answers_self on public.course_answers;
create policy course_answers_self on public.course_answers
  for all
  using (exists (select 1 from public.course_students s where s.id = student_id and s.user_id = auth.uid()))
  with check (exists (select 1 from public.course_students s where s.id = student_id and s.user_id = auth.uid()));

-- 4. Progress -----------------------------------------------------------------
create table if not exists public.course_progress (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.course_students(id) on delete cascade,
  stage int not null check (stage in (1, 2)),
  module_slug text not null,
  status text not null default 'not_started'
    check (status in ('not_started', 'started', 'artefact_ready', 'checkpoint_passed')),
  artefact_url text,
  checkpoint_passed boolean not null default false,
  next_action text,
  updated_at timestamptz not null default now(),
  unique (student_id, module_slug)
);
create index if not exists course_progress_student_idx on public.course_progress (student_id);
alter table public.course_progress enable row level security;
drop policy if exists course_progress_self on public.course_progress;
create policy course_progress_self on public.course_progress
  for all
  using (exists (select 1 from public.course_students s where s.id = student_id and s.user_id = auth.uid()))
  with check (exists (select 1 from public.course_students s where s.id = student_id and s.user_id = auth.uid()));

-- 5. Events -------------------------------------------------------------------
create table if not exists public.course_events (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.course_students(id) on delete cascade,
  kind text not null,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists course_events_student_idx on public.course_events (student_id);
alter table public.course_events enable row level security;
drop policy if exists course_events_self on public.course_events;
create policy course_events_self on public.course_events
  for all
  using (exists (select 1 from public.course_students s where s.id = student_id and s.user_id = auth.uid()))
  with check (exists (select 1 from public.course_students s where s.id = student_id and s.user_id = auth.uid()));

-- 6. Distributors -------------------------------------------------------------
create table if not exists public.course_distributors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  owner_user_id uuid references auth.users(id) on delete set null,
  contact_email text,
  stripe_account_id text,
  charges_enabled boolean not null default false,
  payouts_enabled boolean not null default false,
  share_cents int not null default 3950,
  status text not null default 'invited' check (status in ('invited', 'active', 'suspended')),
  created_at timestamptz not null default now()
);
alter table public.course_distributors enable row level security;
drop policy if exists course_distributors_owner on public.course_distributors;
create policy course_distributors_owner on public.course_distributors
  for select using (owner_user_id = auth.uid());

-- 7. Entitlements -------------------------------------------------------------
create table if not exists public.course_entitlements (
  id uuid primary key default gen_random_uuid(),
  distributor_id uuid references public.course_distributors(id) on delete set null,
  email text,
  student_user_id uuid references auth.users(id) on delete set null,
  product text not null check (product in ('own', 'control')),
  status text not null default 'invited'
    check (status in ('invited', 'paid', 'active', 'completed', 'refunded', 'revoked')),
  price_cents int not null,
  currency text not null default 'USD',
  tax_basis text not null default 'excl',
  distributor_share_cents int not null,
  voice_minutes_allowance int not null default 150,
  stripe_session_id text,
  stripe_payment_intent_id text,
  invited_at timestamptz not null default now(),
  granted_at timestamptz,
  refunded_at timestamptz
);
create index if not exists course_entitlements_email_idx on public.course_entitlements (lower(email));
create index if not exists course_entitlements_student_idx on public.course_entitlements (student_user_id);
create index if not exists course_entitlements_distributor_idx on public.course_entitlements (distributor_id);
alter table public.course_entitlements enable row level security;

-- SECURITY DEFINER helper (plpgsql avoids RLS recursion, per @caistech/db-schema).
create or replace function public.course_user_is_distributor_for(p_distributor uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  return exists (
    select 1 from public.course_distributors d
    where d.id = p_distributor and d.owner_user_id = auth.uid()
  );
end;
$$;

drop policy if exists course_entitlements_student on public.course_entitlements;
create policy course_entitlements_student on public.course_entitlements
  for select using (student_user_id = auth.uid());

drop policy if exists course_entitlements_distributor on public.course_entitlements;
create policy course_entitlements_distributor on public.course_entitlements
  for select using (public.course_user_is_distributor_for(distributor_id));

-- updated_at ------------------------------------------------------------------
create or replace function public.course_touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists course_students_touch on public.course_students;
create trigger course_students_touch
  before update on public.course_students
  for each row execute function public.course_touch_updated_at();

drop trigger if exists course_progress_touch on public.course_progress;
create trigger course_progress_touch
  before update on public.course_progress
  for each row execute function public.course_touch_updated_at();
