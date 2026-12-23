-- ============================================================================
-- VeloLanding — Colunas de Assinatura / Plano (Stripe) em public.profiles
-- Execute uma única vez no SQL Editor do Supabase.
-- ============================================================================

alter table public.profiles
  add column if not exists plan text not null default 'FREE' check (plan in ('FREE', 'PRO')),
  add column if not exists plan_status text not null default 'active',
  add column if not exists stripe_customer_id text,
  add column if not exists stripe_subscription_id text,
  add column if not exists plan_updated_at timestamptz;

create index if not exists idx_profiles_stripe_customer_id on public.profiles(stripe_customer_id);

grant select, update on table public.profiles to service_role;
