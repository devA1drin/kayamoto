-- Private lesson notes ledger (the full snapshot also lives in account_progress) and
-- study-group mock rooms. Room tables are reachable only through security-definer RPCs
-- that check membership; members can read their own rows directly. Scores are
-- self-reported practice results, never exam grades.

create table public.lesson_notes (
  user_id uuid not null references auth.users(id) on delete cascade,
  subject text not null check (subject ~ '^[a-z0-9-]{2,40}$'),
  note text not null default '' check (length(note) <= 20000),
  highlights jsonb not null default '[]'::jsonb check (jsonb_typeof(highlights) = 'array' and jsonb_array_length(highlights) <= 50 and octet_length(highlights::text) < 40000),
  updated_at timestamptz not null,
  primary key (user_id, subject)
);
alter table public.lesson_notes enable row level security;
revoke all on public.lesson_notes from anon, authenticated;
grant select, insert, update, delete on public.lesson_notes to authenticated;
create policy own_notes on public.lesson_notes for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create table public.study_rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-HJ-NP-Z2-9]{6}$'),
  host_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (length(title) between 3 and 40),
  track text not null check (track in ('cse-pro','cse-sub','dict','mixed')),
  question_ids text[] not null check (cardinality(question_ids) between 5 and 150),
  seed bigint not null,
  duration_sec integer not null check (duration_sec between 300 and 12600),
  status text not null default 'open' check (status in ('open','running','closed')),
  created_at timestamptz not null default now(),
  starts_at timestamptz,
  ends_at timestamptz
);
create index study_rooms_host_idx on public.study_rooms(host_id);
create table public.study_room_members (
  room_id uuid not null references public.study_rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null,
  joined_at timestamptz not null default now(),
  attempt_id text check (attempt_id is null or attempt_id ~ '^[A-Za-z0-9:_-]{1,64}$'),
  correct integer check (correct is null or correct >= 0),
  total integer check (total is null or total > 0),
  submitted_at timestamptz,
  primary key (room_id, user_id)
);
create index study_room_members_user_idx on public.study_room_members(user_id);
alter table public.study_rooms enable row level security;
alter table public.study_room_members enable row level security;
revoke all on public.study_rooms from anon, authenticated;
revoke all on public.study_room_members from anon, authenticated;
grant select on public.study_room_members to authenticated;
grant select on public.study_rooms to authenticated;
create policy own_membership_read on public.study_room_members for select to authenticated
  using ((select auth.uid()) = user_id);
create policy member_room_read on public.study_rooms for select to authenticated
  using (exists (select 1 from public.study_room_members m where m.room_id = study_rooms.id and m.user_id = (select auth.uid())));

create function private.room_code() returns text language plpgsql volatile set search_path = '' as $$
declare alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; b bytea := uuid_send(gen_random_uuid()); out text := '';
begin
  for i in 0..5 loop out := out || substr(alphabet, (get_byte(b, i) % 32) + 1, 1); end loop;
  return out;
end; $$;
revoke all on function private.room_code() from public, anon, authenticated;

create function private.room_name(p_user uuid) returns text language sql stable security definer set search_path = '' as $$
  select coalesce((select '@' || username from public.profiles where id = p_user and username is not null), 'member');
$$;
revoke all on function private.room_name(uuid) from public, anon, authenticated;

create function private.room_view(p_room public.study_rooms) returns jsonb language sql stable security definer set search_path = '' as $$
  with m as (select * from public.study_room_members where room_id = p_room.id),
  agg as (select count(*) as members, count(submitted_at) as submitted, coalesce(sum(correct) filter (where submitted_at is not null), 0) as correct,
                 coalesce(sum(total) filter (where submitted_at is not null), 0) as total from m)
  select jsonb_build_object(
    'code', p_room.code, 'title', p_room.title, 'track', p_room.track, 'question_ids', to_jsonb(p_room.question_ids),
    'seed', p_room.seed, 'duration_sec', p_room.duration_sec, 'status', p_room.status,
    'starts_at', p_room.starts_at, 'ends_at', p_room.ends_at, 'is_host', p_room.host_id = auth.uid(),
    'members', (select coalesce(jsonb_agg(jsonb_build_object('name', display_name, 'is_host', user_id = p_room.host_id, 'is_me', user_id = auth.uid(), 'submitted', submitted_at is not null) order by joined_at), '[]'::jsonb) from m),
    'mine', (select jsonb_build_object('attempt_id', attempt_id, 'correct', correct, 'total', total, 'submitted', submitted_at is not null) from m where user_id = auth.uid()),
    'combined', (select case when (agg.members > 0 and agg.submitted = agg.members) or (p_room.status = 'closed' and agg.submitted > 0)
        then jsonb_build_object('members', agg.members, 'submitted', agg.submitted, 'correct', agg.correct, 'total', agg.total,
             'average_pct', round(100.0 * agg.correct / nullif(agg.total, 0), 1)) else null end from agg)
  );
$$;
revoke all on function private.room_view(public.study_rooms) from public, anon, authenticated;

create function private.create_study_room(p_title text, p_track text, p_question_ids text[], p_seed bigint, p_duration_sec integer) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare uid uuid := auth.uid(); r public.study_rooms; tries int := 0;
begin
  if uid is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if (select count(*) from public.study_rooms where host_id = uid and status <> 'closed') >= 5 then raise exception 'Close an older room before opening another'; end if;
  if p_title is null or length(btrim(p_title)) not between 3 and 40 or not private.clean_name_ok(btrim(p_title)) then raise exception 'Choose a respectful room title (3–40 characters)'; end if;
  if exists (select 1 from unnest(p_question_ids) q where q !~ '^[a-z0-9:_-]{1,40}$') or cardinality(p_question_ids) <> (select count(distinct q) from unnest(p_question_ids) q) then raise exception 'Invalid question list'; end if;
  loop
    tries := tries + 1;
    begin
      insert into public.study_rooms(code, host_id, title, track, question_ids, seed, duration_sec)
      values (private.room_code(), uid, btrim(p_title), p_track, p_question_ids, p_seed, p_duration_sec) returning * into r;
      exit;
    exception when unique_violation then if tries > 5 then raise; end if;
    end;
  end loop;
  insert into public.study_room_members(room_id, user_id, display_name) values (r.id, uid, private.room_name(uid));
  return private.room_view(r);
end; $$;

create function private.join_study_room(p_code text) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare uid uuid := auth.uid(); r public.study_rooms;
begin
  if uid is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select * into r from public.study_rooms where code = upper(btrim(p_code));
  if not found then raise exception 'No room with that code'; end if;
  if exists (select 1 from public.study_room_members where room_id = r.id and user_id = uid) then return private.room_view(r); end if;
  if r.status <> 'open' then raise exception 'This room has already started'; end if;
  if (select count(*) from public.study_room_members where room_id = r.id) >= 30 then raise exception 'This room is full (30 members)'; end if;
  insert into public.study_room_members(room_id, user_id, display_name) values (r.id, uid, private.room_name(uid));
  return private.room_view(r);
end; $$;

create function private.get_study_room(p_code text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := auth.uid(); r public.study_rooms;
begin
  if uid is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select s.* into r from public.study_rooms s join public.study_room_members m on m.room_id = s.id and m.user_id = uid where s.code = upper(btrim(p_code));
  if not found then raise exception 'Join this room with its code first'; end if;
  return private.room_view(r);
end; $$;

create function private.start_study_room(p_code text) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare r public.study_rooms;
begin
  update public.study_rooms set status = 'running', starts_at = now(), ends_at = now() + make_interval(secs => duration_sec)
   where code = upper(btrim(p_code)) and host_id = auth.uid() and status = 'open' returning * into r;
  if not found then raise exception 'Only the host can start an open room'; end if;
  return private.room_view(r);
end; $$;

create function private.submit_study_room(p_code text, p_attempt_id text, p_correct integer, p_total integer) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare uid uuid := auth.uid(); r public.study_rooms;
begin
  select s.* into r from public.study_rooms s join public.study_room_members m on m.room_id = s.id and m.user_id = uid where s.code = upper(btrim(p_code));
  if not found then raise exception 'Join this room with its code first'; end if;
  if r.status = 'open' then raise exception 'The room has not started'; end if;
  if now() > r.ends_at + interval '10 minutes' then raise exception 'The room time is over'; end if;
  if p_total <> cardinality(r.question_ids) or p_correct < 0 or p_correct > p_total then raise exception 'Invalid score'; end if;
  update public.study_room_members set attempt_id = p_attempt_id, correct = p_correct, total = p_total, submitted_at = now()
   where room_id = r.id and user_id = uid and submitted_at is null;
  return private.room_view(r);
end; $$;

create function private.close_study_room(p_code text) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare r public.study_rooms;
begin
  update public.study_rooms set status = 'closed'
   where code = upper(btrim(p_code)) and host_id = auth.uid() and status = 'running' and now() >= ends_at returning * into r;
  if not found then raise exception 'The host can close the room after its time is over'; end if;
  return private.room_view(r);
end; $$;

create function private.leave_study_room(p_code text) returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare r public.study_rooms;
begin
  select * into r from public.study_rooms where code = upper(btrim(p_code));
  if not found then return false; end if;
  if r.host_id = auth.uid() then
    if r.status = 'open' then delete from public.study_rooms where id = r.id; return true; end if;
    raise exception 'The host cannot leave a started room';
  end if;
  if r.status <> 'open' then raise exception 'You cannot leave after the room has started'; end if;
  delete from public.study_room_members where room_id = r.id and user_id = auth.uid();
  return true;
end; $$;

do $$ declare f text; begin
  foreach f in array array['create_study_room(text,text,text[],bigint,integer)','join_study_room(text)','get_study_room(text)','start_study_room(text)','submit_study_room(text,text,integer,integer)','close_study_room(text)','leave_study_room(text)'] loop
    execute format('revoke all on function private.%s from public, anon', f);
    execute format('grant execute on function private.%s to authenticated', f);
  end loop;
end $$;

create function public.create_study_room(p_title text, p_track text, p_question_ids text[], p_seed bigint, p_duration_sec integer) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.create_study_room(p_title, p_track, p_question_ids, p_seed, p_duration_sec); $$;
create function public.join_study_room(p_code text) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.join_study_room(p_code); $$;
create function public.get_study_room(p_code text) returns jsonb language sql stable security invoker set search_path = '' as $$ select private.get_study_room(p_code); $$;
create function public.start_study_room(p_code text) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.start_study_room(p_code); $$;
create function public.submit_study_room(p_code text, p_attempt_id text, p_correct integer, p_total integer) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.submit_study_room(p_code, p_attempt_id, p_correct, p_total); $$;
create function public.close_study_room(p_code text) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.close_study_room(p_code); $$;
create function public.leave_study_room(p_code text) returns boolean language sql volatile security invoker set search_path = '' as $$ select private.leave_study_room(p_code); $$;
do $$ declare f text; begin
  foreach f in array array['create_study_room(text,text,text[],bigint,integer)','join_study_room(text)','get_study_room(text)','start_study_room(text)','submit_study_room(text,text,integer,integer)','close_study_room(text)','leave_study_room(text)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
