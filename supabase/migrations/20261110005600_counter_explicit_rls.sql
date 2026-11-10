-- Explicit deny policy documents the design and avoids a no-policy advisor notice.
create policy no_direct_visitor_access on private.site_visitor_days
  for all to anon, authenticated using (false) with check (false);
