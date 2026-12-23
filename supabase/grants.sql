-- ============================================================================
-- VeloLanding — Permissões GRANT nas tabelas públicas (protegidas por RLS)
-- ============================================================================

grant usage on schema public to anon, authenticated, service_role;

grant select, insert, update on table public.profiles to authenticated;
grant select, update on table public.profiles to service_role;

grant select on table public.landing_pages to anon;
grant select, insert, update, delete on table public.landing_pages to authenticated;
grant all on table public.landing_pages to service_role;

grant insert on table public.leads to anon, authenticated;
grant select, update, delete on table public.leads to authenticated;
grant all on table public.leads to service_role;

grant insert on table public.platform_contacts to anon, authenticated;
grant all on table public.platform_contacts to service_role;
