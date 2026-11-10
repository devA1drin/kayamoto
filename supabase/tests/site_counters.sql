-- Rollback-only integration: no fabricated visitor rows remain in production.
begin;
set local role anon;
do $$
declare before_counts jsonb; after_counts jsonb; inserted boolean;
begin
  before_counts := public.get_site_counters();
  inserted := public.record_site_visit(repeat('f',64));
  if not inserted then raise exception 'Fixture hash unexpectedly exists'; end if;
  if public.record_site_visit(repeat('f',64)) then raise exception 'Duplicate visit was counted'; end if;
  after_counts := public.get_site_counters();
  if (after_counts->>'unique_visitors')::bigint <> (before_counts->>'unique_visitors')::bigint + 1 then raise exception 'Unique total mismatch'; end if;
  if (after_counts->>'visitors_today')::bigint <> (before_counts->>'visitors_today')::bigint + 1 then raise exception 'Today total mismatch'; end if;
  if after_counts->>'accounts_created' <> before_counts->>'accounts_created' then raise exception 'Account count changed'; end if;
  if (select count(*) from jsonb_object_keys(after_counts)) <> 5 then raise exception 'Unexpected public fields'; end if;
  begin
    perform public.record_site_visit('not-a-hash');
    raise exception 'Invalid hash accepted';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform 1 from private.site_visitor_days;
    raise exception 'Anonymous direct table access allowed';
  exception when insufficient_privilege then null;
  end;
  begin
    perform 1 from auth.users;
    raise exception 'Anonymous Auth user access allowed';
  exception when insufficient_privilege then null;
  end;
end;
$$;
rollback;
select public.get_site_counters() as real_counts_after_rollback;
