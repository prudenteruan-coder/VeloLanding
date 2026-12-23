-- VeloLanding — regras dos planos no banco (defesa em profundidade)
--
-- O front-end (js/store.js) já aplica as regras:
--   * plano grátis: até 1 página publicada (rascunhos livres), com selo;
--   * plano Pro: páginas ilimitadas, sem selo (content.hideBadge = true).
--
-- Este script repete as regras no PostgreSQL, para valerem mesmo se alguém
-- chamar a API do Supabase diretamente, sem passar pelo site.
--
-- COMO APLICAR: Supabase Dashboard -> SQL Editor -> cole este arquivo -> Run.
-- É idempotente: pode rodar mais de uma vez sem duplicar nada.

create or replace function public.enforce_plan_limits()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_plan text;
  v_published_count integer;
begin
  select plan into v_plan from public.profiles where id = new.user_id;
  v_plan := coalesce(v_plan, 'FREE');

  -- Selo do rodapé: só o Pro esconde.
  new.content := jsonb_set(
    coalesce(new.content, '{}'::jsonb),
    '{hideBadge}',
    to_jsonb(v_plan = 'PRO')
  );

  -- Limite do plano grátis: 1 página publicada por usuário.
  if new.status = 'PUBLISHED' and v_plan <> 'PRO' then
    select count(*) into v_published_count
    from public.landing_pages
    where user_id = new.user_id
      and status = 'PUBLISHED'
      and id <> new.id;

    if v_published_count >= 1 then
      raise exception 'No plano grátis você pode ter 1 página publicada. Retire a página atual do ar ou assine o VeloLanding Pro.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_plan_limits on public.landing_pages;

create trigger trg_enforce_plan_limits
  before insert or update on public.landing_pages
  for each row
  execute function public.enforce_plan_limits();
