-- Time Tracker database schema (Supabase / Postgres)
-- Rebuilt from the live database catalog.
-- Run once in the Supabase SQL Editor on an empty project.

-- 1. enums
create type public.user_role as enum ('employee', 'manager', 'admin');
create type public.entry_status as enum ('pending', 'approved', 'corrected');

-- 2. tables
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  role public.user_role not null default 'employee',
  weekly_target_hours numeric not null default 40,
  avatar_url text,
  created_at timestamptz not null default now()
);

create table public.shifts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  planned_start timestamptz not null,
  planned_end timestamptz not null,
  location text not null default 'Main office',
  status text not null default 'scheduled',
  created_at timestamptz not null default now(),
  constraint shifts_status_check check (status in ('scheduled', 'cancelled')),
  constraint shifts_time_check check (planned_end > planned_start)
);

create table public.time_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  shift_id uuid references public.shifts(id) on delete set null,
  clock_in timestamptz not null default now(),
  clock_out timestamptz,
  status public.entry_status not null default 'pending',
  corrected_by uuid references public.profiles(id),
  correction_note text,
  approved_by uuid references public.profiles(id),
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  constraint entries_time_check check (clock_out is null or clock_out > clock_in)
);

create table public.breaks (
  id uuid primary key default gen_random_uuid(),
  time_entry_id uuid not null references public.time_entries(id) on delete cascade,
  start_at timestamptz not null default now(),
  end_at timestamptz,
  constraint breaks_time_check check (end_at is null or end_at > start_at)
);

create table public.break_rules (
  id uuid primary key default gen_random_uuid(),
  min_work_minutes integer not null check (min_work_minutes > 0),
  required_break_minutes integer not null check (required_break_minutes > 0)
);

-- 3. indexes
create index entries_user_clock_idx on public.time_entries (user_id, clock_in desc);
create unique index one_open_entry_per_user on public.time_entries (user_id) where clock_out is null;
create index shifts_user_start_idx on public.shifts (user_id, planned_start);
create index breaks_entry_idx on public.breaks (time_entry_id);
create unique index one_open_break_per_entry on public.breaks (time_entry_id) where end_at is null;

-- 4. functions
create or replace function public.is_staff()
 returns boolean
 language sql
 stable
 set search_path to ''
as $function$
  select coalesce(auth.jwt() ->> 'user_role', 'employee') in ('admin', 'manager');
$function$;

create or replace function public.handle_new_user()
 returns trigger
 language plpgsql
 security definer
 set search_path to ''
as $function$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)));
  return new;
end;
$function$;

create or replace function public.custom_access_token_hook(event jsonb)
 returns jsonb
 language plpgsql
 stable security definer
 set search_path to ''
as $function$
declare
  claims jsonb;
  found_role text;
begin
  select role::text into found_role from public.profiles where id = (event->>'user_id')::uuid;
  claims := event->'claims';
  claims := jsonb_set(claims, '{user_role}', to_jsonb(coalesce(found_role, 'employee')));
  return jsonb_set(event, '{claims}', claims);
end;
$function$;

-- 5. trigger: create a profile row for every new auth user
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 6. row level security
alter table public.profiles enable row level security;
alter table public.shifts enable row level security;
alter table public.time_entries enable row level security;
alter table public.breaks enable row level security;
alter table public.break_rules enable row level security;

-- 7. policies
create policy "profiles read" on public.profiles for select to authenticated
  using ((id = auth.uid()) or is_staff());
create policy "profiles update own" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy "shifts read" on public.shifts for select to authenticated
  using ((user_id = auth.uid()) or is_staff());
create policy "shifts staff write" on public.shifts for all to authenticated
  using (is_staff()) with check (is_staff());

create policy "rules read" on public.break_rules for select to authenticated
  using (true);
create policy "rules staff write" on public.break_rules for all to authenticated
  using (is_staff()) with check (is_staff());

create policy "entries read" on public.time_entries for select to authenticated
  using ((user_id = auth.uid()) or is_staff());
create policy "entries own insert" on public.time_entries for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "entries own clock out" on public.time_entries for update to authenticated
  using ((user_id = (select auth.uid())) and (clock_out is null))
  with check (user_id = (select auth.uid()));
create policy "entries staff update" on public.time_entries for update to authenticated
  using (is_staff()) with check (is_staff());

create policy "breaks read" on public.breaks for select to authenticated
  using (exists (
    select 1 from public.time_entries e
    where e.id = breaks.time_entry_id and ((e.user_id = auth.uid()) or is_staff())
  ));
create policy "breaks own insert" on public.breaks for insert to authenticated
  with check (exists (
    select 1 from public.time_entries t
    where t.id = breaks.time_entry_id and t.user_id = (select auth.uid())
  ));
create policy "breaks own update" on public.breaks for update to authenticated
  using (exists (
    select 1 from public.time_entries t
    where t.id = breaks.time_entry_id and t.user_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.time_entries t
    where t.id = breaks.time_entry_id and t.user_id = (select auth.uid())
  ));

-- 8. table privileges for logged in users (RLS above decides which rows)
grant select on public.profiles to authenticated;
grant select, insert, update on public.time_entries to authenticated;
grant select, insert, update on public.breaks to authenticated;
grant select, insert, update, delete on public.shifts to authenticated;
grant select, insert, update, delete on public.break_rules to authenticated;

-- 9. realtime (the dashboard listens to these two tables)
alter publication supabase_realtime add table public.time_entries, public.breaks;

-- 10. auth hook permissions (from the Supabase docs, not checked on the live project)
grant usage on schema public to supabase_auth_admin;
grant execute on function public.custom_access_token_hook to supabase_auth_admin;
revoke execute on function public.custom_access_token_hook from authenticated, anon, public;

-- 11. default break rules (30 min after 6h of work, 45 min after 9h)
insert into public.break_rules (min_work_minutes, required_break_minutes)
values (360, 30), (540, 45);

-- Manual steps after running this file (Supabase Dashboard):
--   Authentication > Hooks: enable "Customize Access Token" with public.custom_access_token_hook
--   Storage: create the buckets "avatars" and "reports"