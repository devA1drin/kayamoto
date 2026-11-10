-- Only aggregate counts are public. Never store IPs, user agents, raw visitor IDs or account links.
create table private.site_visitor_days (
  visitor_hash text not null check (visitor_hash ~ '^[0-9a-f]{64}$'),
  day date not null,
  primary key (visitor_hash, day)
);
alter table private.site_visitor_days enable row level security;
revoke all on private.site_visitor_days from public, anon, authenticated;

-- The day is fixed by the database (Manila), not supplied by an untrusted browser.
-- At most one insert per hash per day, including concurrent requests/retries.
create function private.record_site_visit(p_visitor_hash text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare inserted integer;
begin
  if p_visitor_hash is null or p_visitor_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'Invalid anonymous visitor hash' using errcode = '22023';
  end if;
  insert into private.site_visitor_days(visitor_hash, day)
    values (p_visitor_hash, (now() at time zone 'Asia/Manila')::date)
    on conflict (visitor_hash, day) do nothing;
  get diagnostics inserted = row_count;
  return inserted = 1;
end;
$$;
create function private.get_site_counters() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'unique_visitors', (select count(distinct visitor_hash) from private.site_visitor_days),
    'visitors_today', (select count(*) from private.site_visitor_days where day = (now() at time zone 'Asia/Manila')::date),
    'accounts_created', (select count(*) from auth.users),
    'day', (now() at time zone 'Asia/Manila')::date,
    'tracking_since', '2026-11-10'
  );
$$;
revoke all on function private.record_site_visit(text), private.get_site_counters() from public, anon, authenticated;
-- Usage does not grant access to private tables, or to any other private function.
grant usage on schema private to anon, authenticated;
grant execute on function private.record_site_visit(text), private.get_site_counters() to anon, authenticated;

-- Exposed RPCs are invokers; privileged implementations remain in an unexposed schema.
create function public.record_site_visit(p_visitor_hash text) returns boolean
language sql security invoker set search_path = '' as $$ select private.record_site_visit(p_visitor_hash); $$;
create function public.get_site_counters() returns jsonb
language sql stable security invoker set search_path = '' as $$ select private.get_site_counters(); $$;
revoke all on function public.record_site_visit(text), public.get_site_counters() from public, anon, authenticated;
grant execute on function public.record_site_visit(text), public.get_site_counters() to anon, authenticated;
