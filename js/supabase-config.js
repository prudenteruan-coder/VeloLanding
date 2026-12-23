/* ==========================================================================
   VeloLanding — Configuração do Cliente Supabase
   A chave publishable (sb_publishable_...) é pública por design e protegida
   pelas políticas de Row Level Security (RLS) no PostgreSQL.
   ========================================================================== */

(function () {
  window.DevUp = window.DevUp || {};

  const SUPABASE_URL = "https://zxlovjpkzqbzjzrgsaio.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_5TRt25zWccMNuYfwQmDy8Q_jz4i6wg4";

  if (!window.supabase || typeof window.supabase.createClient !== "function") {
    console.error("VeloLanding: SDK @supabase/supabase-js não foi carregado.");
    return;
  }

  window.DevUp.supabase = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY,
    {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    }
  );
})();
