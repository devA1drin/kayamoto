-- Prepared for a NEW, dedicated free project only. Do not apply to an unrelated project.
-- Before applying, describe auth.users and auth.sessions through the connector.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create table public.account_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  state jsonb not null check (jsonb_typeof(state) = 'object' and state->>'version' = '1' and octet_length(state::text) < 2500000),
  revision bigint not null default 1 check (revision > 0)
);
create table public.cse_results (
  user_id uuid not null references auth.users(id) on delete cascade,
  attempt_id text not null,
  track text not null,
  payload jsonb not null check (jsonb_typeof(payload) = 'object' and octet_length(payload::text) < 200000),
  completed_at timestamptz not null,
  primary key (user_id, attempt_id)
);
create table public.mock_attempts (
  user_id uuid not null references auth.users(id) on delete cascade,
  attempt_id text not null,
  track text not null,
  payload jsonb not null check (jsonb_typeof(payload) = 'object' and octet_length(payload::text) < 200000),
  completed_at timestamptz not null,
  primary key (user_id, attempt_id)
);
create table public.question_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  question_id text not null,
  attempts integer not null check (attempts >= 0),
  last_answer integer not null check (last_answer >= 0 and last_answer < 10),
  last_seen bigint not null,
  primary key (user_id, question_id)
);
create table public.hands_on_code (
  user_id uuid not null references auth.users(id) on delete cascade,
  exercise_id text not null,
  language text not null check (language in ('java','csharp','python','javascript')),
  source text not null check (length(source) <= 64000),
  passed boolean not null default false,
  updated_at timestamptz not null,
  primary key (user_id, exercise_id, language)
);

alter table public.account_progress enable row level security;
alter table public.cse_results enable row level security;
alter table public.mock_attempts enable row level security;
alter table public.question_progress enable row level security;
alter table public.hands_on_code enable row level security;

create policy own_progress on public.account_progress for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy own_results on public.cse_results for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy own_mocks on public.mock_attempts for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy own_questions on public.question_progress for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy own_code on public.hands_on_code for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.account_progress, public.cse_results, public.mock_attempts, public.question_progress, public.hands_on_code from public, anon;
grant select, insert, update, delete on public.account_progress, public.cse_results, public.mock_attempts, public.question_progress, public.hands_on_code to authenticated;

-- Privileged implementation is in an unexposed schema, takes no arbitrary user ID,
-- and requires a currently valid auth session before revoking it and cascading data.
create function private.delete_current_account() returns void
language plpgsql security definer set search_path = '' as $$
declare who uuid := auth.uid();
begin
  if who is null or not exists (
    select 1 from auth.sessions where user_id = who and id::text = (auth.jwt()->>'session_id')
  ) then raise exception 'A valid signed-in session is required'; end if;
  delete from auth.sessions where user_id = who;
  delete from auth.users where id = who;
end;
$$;
revoke all on function private.delete_current_account() from public, anon;
grant execute on function private.delete_current_account() to authenticated;
create function public.delete_my_account() returns void
language sql security invoker set search_path = '' as $$ select private.delete_current_account(); $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
