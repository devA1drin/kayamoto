-- Integration checks on temporary synthetic user rows. Always rolls back.
-- These are database-role tests, not an email signup/login test.
begin;
create temporary table qa_ids (a uuid, b uuid, session_a uuid, session_b uuid);
insert into qa_ids values (gen_random_uuid(), gen_random_uuid(), gen_random_uuid(), gen_random_uuid());
grant select on qa_ids to authenticated;
insert into auth.users (id,aud,role,created_at,updated_at)
  select a,'authenticated','authenticated',now(),now() from qa_ids
  union all select b,'authenticated','authenticated',now(),now() from qa_ids;
insert into auth.sessions (id,user_id,aal,created_at,updated_at)
  select session_a,a,'aal1'::auth.aal_level,now(),now() from qa_ids
  union all select session_b,b,'aal1'::auth.aal_level,now(),now() from qa_ids;
select set_config('request.jwt.claims',json_build_object('sub',a,'role','authenticated','session_id',session_a)::text,true) from qa_ids;
set local role authenticated;
insert into public.account_progress(user_id,state,revision) select a,'{"version":1}',1 from qa_ids;
insert into public.cse_results(user_id,attempt_id,track,payload,completed_at) select a,'qa','dict','{}',now() from qa_ids;
insert into public.mock_attempts(user_id,attempt_id,track,payload,completed_at) select a,'qa','cse-pro','{}',now() from qa_ids;
insert into public.question_progress(user_id,question_id,attempts,last_answer,last_seen) select a,'net-001',1,0,1000 from qa_ids;
insert into public.hands_on_code(user_id,exercise_id,language,source,passed,updated_at) select a,'string-cleaner','java','// qa',false,now() from qa_ids;
update public.account_progress set revision=2 where user_id=(select a from qa_ids);
do $$ begin
  if (select revision from public.account_progress where user_id=(select a from qa_ids)) <> 2 then raise exception 'Owner read/update failed'; end if;
end $$;
reset role;
select set_config('request.jwt.claims',json_build_object('sub',b,'role','authenticated','session_id',session_b)::text,true) from qa_ids;
set local role authenticated;
do $$ begin
  if exists(select 1 from public.account_progress) or exists(select 1 from public.cse_results)
    or exists(select 1 from public.mock_attempts) or exists(select 1 from public.question_progress)
    or exists(select 1 from public.hands_on_code) then raise exception 'Cross-user read was not blocked'; end if;
  update public.account_progress set revision=99 where user_id=(select a from qa_ids);
  if found then raise exception 'Cross-user update was not blocked'; end if;
  begin
    insert into public.hands_on_code(user_id,exercise_id,language,source,passed,updated_at)
      select a,'forbidden','java','// forbidden',false,now() from qa_ids;
    raise exception 'Cross-user insert was not blocked';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
select set_config('request.jwt.claims',json_build_object('sub',a,'role','authenticated','session_id',session_a)::text,true) from qa_ids;
set local role authenticated;
select public.delete_my_account();
reset role;
do $$ begin
  if exists(select 1 from auth.users where id=(select a from qa_ids)) or exists(select 1 from auth.sessions where user_id=(select a from qa_ids))
    or exists(select 1 from public.account_progress where user_id=(select a from qa_ids))
    or exists(select 1 from public.cse_results where user_id=(select a from qa_ids))
    or exists(select 1 from public.mock_attempts where user_id=(select a from qa_ids))
    or exists(select 1 from public.question_progress where user_id=(select a from qa_ids))
    or exists(select 1 from public.hands_on_code where user_id=(select a from qa_ids)) then raise exception 'Account cascade deletion failed'; end if;
end $$;
select 'PASS: owner insert/read/update; cross-user reads/updates/inserts blocked; account deletion revoked session and cascaded all five tables; transaction rolled back' as verification;
rollback;
