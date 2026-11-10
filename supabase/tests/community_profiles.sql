begin;
select set_config('test.u1',gen_random_uuid()::text,true),set_config('test.u2',gen_random_uuid()::text,true);
select set_config('test.name1','qa_'||substr(replace(current_setting('test.u1'),'-',''),1,12),true),set_config('test.name2','qa_'||substr(replace(current_setting('test.u2'),'-',''),1,12),true);
insert into auth.users(id,raw_user_meta_data) values(current_setting('test.u1')::uuid,jsonb_build_object('username',current_setting('test.name1'))),(current_setting('test.u2')::uuid,jsonb_build_object('username',current_setting('test.name2')));
do $$ begin
 if public.username_available(upper(current_setting('test.name1'))) then raise exception 'Case-insensitive uniqueness failed'; end if;
 if public.username_available('sh1t') or public.username_available('bad name') then raise exception 'Name validation failed'; end if;
 begin
  insert into auth.users(id,raw_user_meta_data) values(gen_random_uuid(),jsonb_build_object('username',upper(current_setting('test.name1'))));
  raise exception 'Duplicate username accepted';
 exception when unique_violation then null; end;
 begin
  insert into auth.users(id,raw_user_meta_data) values(gen_random_uuid(),'{"username":"sh1t"}');
  raise exception 'Profanity accepted';
 exception when check_violation then null; end;
end $$;
set local role authenticated;
select set_config('request.jwt.claims',jsonb_build_object('sub',current_setting('test.u1'),'role','authenticated')::text,true);
do $$ begin
 if (select count(*) from public.profiles where id=current_setting('test.u2')::uuid)<>0 then raise exception 'Other profile visible'; end if;
 update public.profiles set username='illegal_update' where id=current_setting('test.u2')::uuid;
 if found then raise exception 'Other profile writable'; end if;
end $$;
insert into public.leaderboard_profiles(user_id,display_name,org) values(current_setting('test.u1')::uuid,'QA One','qa temporary school');
insert into public.practice_scores(user_id,attempt_id,correct,total,kind,completed_at) values(current_setting('test.u1')::uuid,'qa-attempt',8,10,'practice',now());
do $$ begin
 if not exists(select 1 from public.org_leaderboard(' QA   Temporary School ') where username=current_setting('test.name1') and practice_correct=8) then raise exception 'Aggregate/normalization failed'; end if;
 begin
  insert into public.practice_scores(user_id,attempt_id,correct,total,kind,completed_at) values(current_setting('test.u2')::uuid,'forged',10,10,'practice',now());
  raise exception 'Cross-owner write permitted';
 exception when insufficient_privilege then null; end;
 begin
  update public.leaderboard_profiles set display_name='user@example.com' where user_id=current_setting('test.u1')::uuid;
  raise exception 'Public email accepted';
 exception when check_violation then null; end;
end $$;
set local role anon;
do $$ begin
 begin perform * from public.profiles;raise exception 'Anonymous profile read permitted';exception when insufficient_privilege then null;end;
 if not exists(select 1 from public.org_leaderboard('qa temporary school') where username=current_setting('test.name1') and practice_correct=8) then raise exception 'Public aggregate unavailable';end if;
end $$;
set local role authenticated;
select set_config('request.jwt.claims',jsonb_build_object('sub',current_setting('test.u1'),'role','authenticated')::text,true);
delete from public.leaderboard_profiles where user_id=current_setting('test.u1')::uuid;
do $$ begin
 if exists(select 1 from public.practice_scores where user_id=current_setting('test.u1')::uuid) then raise exception 'Opt-out failed to delete entries';end if;
 if exists(select 1 from public.org_leaderboard('qa temporary school')) then raise exception 'Opt-out still publicly visible';end if;
end $$;
rollback;
select 'PASS: trigger, uniqueness, moderation, owner isolation, public aggregate, no email and opt-out cascade; all test data rolled back' as result;
