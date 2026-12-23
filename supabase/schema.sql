-- ============================================================================
-- UpDev — Schema Completo para Supabase (PostgreSQL + RLS)
-- Cole e execute este script uma única vez no SQL Editor do Supabase.
-- ============================================================================

-- 1. Perfis de usuários (vinculados ao auth.users do Supabase)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  email text not null default '',
  phone text not null default '',
  company_name text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Cria perfil automaticamente ao cadastrar usuário no Supabase Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name, email, company_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', ''),
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'company_name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. Landing Pages
create table if not exists public.landing_pages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  template_id text not null default 'barbearia-premium',
  name text not null,
  slug text not null unique,
  status text not null default 'DRAFT' check (status in ('DRAFT', 'PUBLISHED')),
  business_info jsonb not null default '{}'::jsonb,
  content jsonb not null default '{}'::jsonb,
  theme jsonb not null default '{}'::jsonb,
  published_at timestamptz,
  views_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_landing_pages_user_id on public.landing_pages(user_id);
create index if not exists idx_landing_pages_slug on public.landing_pages(slug);

alter table public.landing_pages enable row level security;

drop policy if exists "landing_pages_select_own" on public.landing_pages;
create policy "landing_pages_select_own"
  on public.landing_pages for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "landing_pages_select_published" on public.landing_pages;
create policy "landing_pages_select_published"
  on public.landing_pages for select
  to anon, authenticated
  using (status = 'PUBLISHED');

drop policy if exists "landing_pages_insert_own" on public.landing_pages;
create policy "landing_pages_insert_own"
  on public.landing_pages for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "landing_pages_update_own" on public.landing_pages;
create policy "landing_pages_update_own"
  on public.landing_pages for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "landing_pages_delete_own" on public.landing_pages;
create policy "landing_pages_delete_own"
  on public.landing_pages for delete
  to authenticated
  using (auth.uid() = user_id);

-- 3. Leads / Contatos recebidos pelas landing pages
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  landing_page_id uuid not null references public.landing_pages(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  page_name text not null default '',
  page_slug text not null default '',
  name text not null,
  email text not null,
  phone text not null default '',
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_leads_owner_id on public.leads(owner_id);
create index if not exists idx_leads_landing_page_id on public.leads(landing_page_id);

alter table public.leads enable row level security;

drop policy if exists "leads_select_owner" on public.leads;
create policy "leads_select_owner"
  on public.leads for select
  to authenticated
  using (auth.uid() = owner_id);

drop policy if exists "leads_update_owner" on public.leads;
create policy "leads_update_owner"
  on public.leads for update
  to authenticated
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

drop policy if exists "leads_delete_owner" on public.leads;
create policy "leads_delete_owner"
  on public.leads for delete
  to authenticated
  using (auth.uid() = owner_id);

drop policy if exists "leads_insert_public_for_published_page" on public.leads;
create policy "leads_insert_public_for_published_page"
  on public.leads for insert
  to anon, authenticated
  with check (
    exists (
      select 1
      from public.landing_pages p
      where p.id = landing_page_id
        and p.user_id = owner_id
        and p.status = 'PUBLISHED'
    )
  );

-- 4. Contatos institucionais da página inicial da UpDev
create table if not exists public.platform_contacts (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  subject text not null,
  message text not null,
  created_at timestamptz not null default now()
);

alter table public.platform_contacts enable row level security;

drop policy if exists "platform_contacts_insert_public" on public.platform_contacts;
create policy "platform_contacts_insert_public"
  on public.platform_contacts for insert
  to anon, authenticated
  with check (true);

-- 5. Funções RPC seguras (SECURITY DEFINER)

-- Incrementar visualizações de uma página publicada sem expor UPDATE público
create or replace function public.increment_page_views(page_slug text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.landing_pages
  set views_count = views_count + 1
  where slug = page_slug
    and status = 'PUBLISHED';
end;
$$;

grant execute on function public.increment_page_views(text) to anon, authenticated;

-- Verificar se um slug está disponível (inclusive contra rascunhos de outros usuários)
create or replace function public.is_slug_available(desired_slug text, exclude_id uuid default null)
returns boolean
language sql
security definer
set search_path = public
as $$
  select not exists (
    select 1
    from public.landing_pages
    where slug = desired_slug
      and (exclude_id is null or id <> exclude_id)
  );
$$;

grant execute on function public.is_slug_available(text, uuid) to anon, authenticated;

-- 6. Storage público para imagens das landing pages (bucket page-images)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'page-images',
  'page-images',
  true,
  5242880,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "page_images_public_read" on storage.objects;
create policy "page_images_public_read"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'page-images');

drop policy if exists "page_images_auth_insert_own" on storage.objects;
create policy "page_images_auth_insert_own"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'page-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "page_images_auth_update_own" on storage.objects;
create policy "page_images_auth_update_own"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'page-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'page-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "page_images_auth_delete_own" on storage.objects;
create policy "page_images_auth_delete_own"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'page-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- 7. Colunas de Assinatura / Plano (Stripe) em public.profiles
alter table public.profiles
  add column if not exists plan text not null default 'FREE' check (plan in ('FREE', 'PRO')),
  add column if not exists plan_status text not null default 'active',
  add column if not exists stripe_customer_id text,
  add column if not exists stripe_subscription_id text,
  add column if not exists plan_updated_at timestamptz;

create index if not exists idx_profiles_stripe_customer_id on public.profiles(stripe_customer_id);

grant select, update on table public.profiles to service_role;

-- 8. Permissões GRANT nas tabelas (RLS continua protegendo cada linha)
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
