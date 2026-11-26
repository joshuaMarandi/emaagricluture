-- =============================================================================
-- Table privileges for the Supabase API roles.
-- Newer Supabase projects no longer auto-grant privileges on tables created in
-- the public schema, which shows up as "permission denied for table …" (42501).
-- RLS policies (previous migration) still decide WHICH rows each role may touch;
-- these GRANTs only allow the roles to reach the tables at all.
-- =============================================================================

grant usage on schema public to anon, authenticated, service_role;

-- server (service role) — full access, used only by trusted server code
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- public visitors: read the catalogue/partners/content, submit leads
grant select on public.categories, public.products, public.product_variants,
  public.product_images, public.partners, public.site_content to anon, authenticated;
grant insert on public.inquiries, public.education_signups to anon, authenticated;

-- signed-in admins/staff go through RLS (is_admin()) for everything else
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on function public.is_admin() to anon, authenticated;

-- keep these server-only
revoke execute on function public.commit_order_stock(uuid) from anon, authenticated;
revoke execute on function public.admin_stats() from anon, authenticated;

-- future tables created by migrations get the same defaults
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
