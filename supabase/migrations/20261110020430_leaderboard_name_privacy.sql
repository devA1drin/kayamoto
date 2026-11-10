alter table public.leaderboard_profiles add constraint display_no_email check(position('@' in display_name)=0);
