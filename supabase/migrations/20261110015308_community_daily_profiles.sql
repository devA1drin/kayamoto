-- Opt-in practice leaderboard. Scores are self-reported practice, never exam grades.
create or replace function private.clean_name_ok(value text) returns boolean
language sql immutable set search_path = '' as $$
 select value is not null and length(value) between 3 and 40 and
 translate(lower(regexp_replace(value, '[^a-zA-Z0-9]', '', 'g')), '013457', 'oieast') !~ '(fuck|shit|bitch|putangina|tangina|gago|pakyu|ulol|puta)';
$$;
revoke all on function private.clean_name_ok(text) from public;
grant execute on function private.clean_name_ok(text) to anon,authenticated;
create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 username text unique check (username is null or (username = lower(username) and username ~ '^[a-z0-9_.]{3,20}$' and private.clean_name_ok(username)))
);
alter table public.profiles enable row level security;
revoke all on public.profiles from anon,authenticated;
grant select,insert,update on public.profiles to authenticated;
create policy profiles_owner_read on public.profiles for select to authenticated using ((select auth.uid())=id);
create policy profiles_owner_insert on public.profiles for insert to authenticated with check ((select auth.uid())=id and username is not null);
create policy profiles_owner_update on public.profiles for update to authenticated using ((select auth.uid())=id) with check ((select auth.uid())=id and username is not null);
insert into public.profiles(id) select id from auth.users on conflict do nothing;
create or replace function private.create_profile() returns trigger language plpgsql security definer set search_path = '' as $$
begin
 if new.raw_user_meta_data->>'username' is null then raise exception 'Choose a username before registering'; end if;
 insert into public.profiles(id,username) values(new.id,lower(new.raw_user_meta_data->>'username'));
 return new;
end; $$;
revoke all on function private.create_profile() from public,anon,authenticated;
create trigger create_review_profile after insert on auth.users for each row execute function private.create_profile();
create function private.username_available(p_name text) returns boolean language sql stable security definer set search_path = '' as $$
 select length(p_name) between 3 and 20 and lower(p_name) ~ '^[a-z0-9_.]{3,20}$' and private.clean_name_ok(p_name) and not exists(select 1 from public.profiles where username=lower(p_name));
$$;
revoke all on function private.username_available(text) from public;
grant execute on function private.username_available(text) to anon,authenticated;
create function public.username_available(p_name text) returns boolean language sql stable security invoker set search_path = '' as $$ select private.username_available(p_name); $$;
revoke all on function public.username_available(text) from public;
grant execute on function public.username_available(text) to anon,authenticated;
create table public.leaderboard_profiles (
 user_id uuid primary key references public.profiles(id) on delete cascade,
 display_name text not null check(private.clean_name_ok(display_name)),
 org text not null check(length(org) between 2 and 80 and org=lower(trim(regexp_replace(org,'\s+',' ','g')))),
 joined_at timestamptz not null default now()
);
alter table public.leaderboard_profiles enable row level security;
revoke all on public.leaderboard_profiles from anon,authenticated;
grant select,insert,update,delete on public.leaderboard_profiles to authenticated;
create policy leaderboard_owner_read on public.leaderboard_profiles for select to authenticated using ((select auth.uid())=user_id);
create policy leaderboard_owner_insert on public.leaderboard_profiles for insert to authenticated with check ((select auth.uid())=user_id);
create policy leaderboard_owner_update on public.leaderboard_profiles for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy leaderboard_owner_delete on public.leaderboard_profiles for delete to authenticated using ((select auth.uid())=user_id);
create table public.practice_scores (
 user_id uuid not null references public.leaderboard_profiles(user_id) on delete cascade,
 attempt_id text not null check(length(attempt_id) between 1 and 100),
 correct integer not null, total integer not null check(total between 1 and 150),
 kind text not null check(kind in ('practice','mock')), completed_at timestamptz not null check(completed_at <= now()+interval '5 minutes'),
 primary key(user_id,attempt_id),check(correct between 0 and total)
);
alter table public.practice_scores enable row level security;
revoke all on public.practice_scores from anon,authenticated;
grant select,insert,update,delete on public.practice_scores to authenticated;
create policy scores_owner on public.practice_scores for all to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create index leaderboard_org_idx on public.leaderboard_profiles(org);
create index scores_completed_idx on public.practice_scores(completed_at);
create function private.org_leaderboard(p_org text) returns table(username text,display_name text,practice_correct bigint,mock_best numeric)
language sql stable security definer set search_path = '' as $$
 select p.username,l.display_name,coalesce(sum(s.correct) filter(where s.kind='practice'),0),round(max(100.0*s.correct/s.total) filter(where s.kind='mock'),1)
 from public.leaderboard_profiles l join public.profiles p on p.id=l.user_id
 left join public.practice_scores s on s.user_id=l.user_id and s.completed_at >= (date_trunc('week',now() at time zone 'Asia/Manila') at time zone 'Asia/Manila') and s.completed_at <= now()+interval '5 minutes'
 where l.org=lower(trim(regexp_replace(left(p_org,80),'\s+',' ','g'))) and p.username is not null
 group by p.username,l.display_name order by 3 desc,4 desc nulls last,1 limit 100;
$$;
revoke all on function private.org_leaderboard(text) from public;
grant execute on function private.org_leaderboard(text) to anon,authenticated;
create function public.org_leaderboard(p_org text) returns table(username text,display_name text,practice_correct bigint,mock_best numeric)
language sql stable security invoker set search_path = '' as $$ select * from private.org_leaderboard(p_org); $$;
revoke all on function public.org_leaderboard(text) from public;
grant execute on function public.org_leaderboard(text) to anon,authenticated;
