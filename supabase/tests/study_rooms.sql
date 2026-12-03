-- Rolled-back contract test for lesson notes and study rooms. Leaves no data behind.
begin;
select set_config('test.u1',gen_random_uuid()::text,true),set_config('test.u2',gen_random_uuid()::text,true),set_config('test.u3',gen_random_uuid()::text,true);
insert into auth.users(id,raw_user_meta_data) values
 (current_setting('test.u1')::uuid,jsonb_build_object('username','qa_'||substr(replace(current_setting('test.u1'),'-',''),1,12))),
 (current_setting('test.u2')::uuid,jsonb_build_object('username','qa_'||substr(replace(current_setting('test.u2'),'-',''),1,12))),
 (current_setting('test.u3')::uuid,jsonb_build_object('username','qa_'||substr(replace(current_setting('test.u3'),'-',''),1,12)));
set local role authenticated;
-- u1 hosts a room and writes a note
select set_config('request.jwt.claims',jsonb_build_object('sub',current_setting('test.u1'),'role','authenticated')::text,true);
insert into public.lesson_notes(user_id,subject,note,highlights,updated_at) values(current_setting('test.u1')::uuid,'numerical','my note','["ratio"]',now());
select set_config('test.code',(public.create_study_room('QA room','cse-pro',array['q1','q2','q3','q4','q5'],42,600))->>'code',true);
do $$ begin
 begin perform public.create_study_room('QA room','cse-pro',array['q1','q1','q3','q4','q5'],42,600); raise exception 'Duplicate ids accepted'; exception when raise_exception then if sqlerrm='Duplicate ids accepted' then raise; end if; end;
 begin perform public.create_study_room('sh1t room','cse-pro',array['q1','q2','q3','q4','q5'],42,600); raise exception 'Profane title accepted'; exception when raise_exception then if sqlerrm='Profane title accepted' then raise; end if; end;
end $$;
-- u2 cannot see the room or u1's note before joining
select set_config('request.jwt.claims',jsonb_build_object('sub',current_setting('test.u2'),'role','authenticated')::text,true);
do $$ begin
 if (select count(*) from public.lesson_notes)<>0 then raise exception 'Other user note visible'; end if;
 if (select count(*) from public.study_rooms)<>0 or (select count(*) from public.study_room_members)<>0 then raise exception 'Room visible to non-member'; end if;
 begin perform public.get_study_room(current_setting('test.code')); raise exception 'Non-member read room'; exception when raise_exception then if sqlerrm='Non-member read room' then raise; end if; end;
 begin insert into public.study_room_members(room_id,user_id,display_name) select id,current_setting('test.u2')::uuid,'x' from public.study_rooms; exception when insufficient_privilege then null; end;
 perform public.join_study_room(lower(current_setting('test.code')));
 if (select count(*) from public.study_rooms)<>1 then raise exception 'Member cannot read joined room'; end if;
 if (select count(*) from public.study_room_members)<>1 then raise exception 'Member sees other member rows directly'; end if;
 begin perform public.start_study_room(current_setting('test.code')); raise exception 'Non-host started'; exception when raise_exception then if sqlerrm='Non-host started' then raise; end if; end;
end $$;
-- host starts; u3 cannot join a started room
select set_config('request.jwt.claims',jsonb_build_object('sub',current_setting('test.u1'),'role','authenticated')::text,true);
select public.start_study_room(current_setting('test.code'));
select set_config('request.jwt.claims',jsonb_build_object('sub',current_setting('test.u3'),'role','authenticated')::text,true);
do $$ begin begin perform public.join_study_room(current_setting('test.code')); raise exception 'Joined started room'; exception when raise_exception then if sqlerrm='Joined started room' then raise; end if; end; end $$;
-- u1 submits: no combined result yet and no individual score of others
select set_config('request.jwt.claims',jsonb_build_object('sub',current_setting('test.u1'),'role','authenticated')::text,true);
do $$ declare v jsonb; begin
 begin perform public.submit_study_room(current_setting('test.code'),'a1',9,5); raise exception 'Invalid score accepted'; exception when raise_exception then if sqlerrm='Invalid score accepted' then raise; end if; end;
 v := public.submit_study_room(current_setting('test.code'),'a1',4,5);
 if v->'combined' <> 'null'::jsonb then raise exception 'Combined shown before all submitted'; end if;
 if v::text like '%"correct": 4%' and (v->'mine'->>'correct') is null then raise exception 'Score leak'; end if;
end $$;
select set_config('request.jwt.claims',jsonb_build_object('sub',current_setting('test.u2'),'role','authenticated')::text,true);
do $$ declare v jsonb; begin
 v := public.get_study_room(current_setting('test.code'));
 if (v->'mine'->>'correct') is not null then raise exception 'Own unsubmitted score present'; end if;
 if v::text like '%"correct": 4%' then raise exception 'Other member score visible'; end if;
 v := public.submit_study_room(current_setting('test.code'),'a2',2,5);
 if (v->'combined'->>'correct')::int<>6 or (v->'combined'->>'total')::int<>10 or (v->'combined'->>'average_pct')::numeric<>60.0 then raise exception 'Combined result wrong: %',v->'combined'; end if;
 if jsonb_path_exists(v->'members','$[*].correct') then raise exception 'Per-member score exposed'; end if;
end $$;
reset role;
rollback;
select 'study rooms + notes contract PASS' as result;
