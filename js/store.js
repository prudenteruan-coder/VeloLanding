/* ==========================================================================
   VeloLanding — Camada de Persistência no Supabase (Auth + PostgreSQL + RLS)
   Gerencia contas, sessões, recuperação de senha, páginas, leads e contatos
   ========================================================================== */

(function () {
  window.DevUp = window.DevUp || {};

  const RATE_LIMIT_KEY = "devup_v1_rate_limit";

  // Regras dos planos: grátis publica até 1 página (rascunhos livres) e
  // exibe o selo VeloLanding; Pro publica sem limite e sem selo.
  const FREE_PUBLISHED_LIMIT = 1;

  function isProUser(user) {
    return Boolean(user) && user.plan === "PRO";
  }

  function withBadgeFlag(content, user) {
    const next = Object.assign({}, content || {});
    next.hideBadge = isProUser(user);
    return next;
  }

  async function assertCanPublish(sb, user, excludePageId) {
    if (isProUser(user)) return;
    let query = sb
      .from("landing_pages")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("status", "PUBLISHED");
    if (excludePageId) query = query.neq("id", excludePageId);
    const { count, error } = await query;
    if (error) {
      throw new Error(translateError(error, "Não foi possível verificar seu plano."));
    }
    if ((count || 0) >= FREE_PUBLISHED_LIMIT) {
      throw new Error(
        "No plano grátis você pode ter 1 página publicada. " +
          "Retire a página atual do ar ou assine o VeloLanding Pro para publicar páginas ilimitadas e remover o selo do rodapé."
      );
    }
  }

  function getClient() {
    const sb = window.DevUp.supabase;
    if (!sb) {
      throw new Error(
        "Conexão com o banco de dados não inicializada. Recarregue a página e tente novamente."
      );
    }
    return sb;
  }

  function translateError(err, fallback) {
    const msg = String((err && err.message) || "");
    const lower = msg.toLowerCase();
    if (lower.includes("invalid login credentials")) {
      return "E-mail ou senha incorretos.";
    }
    if (lower.includes("email not confirmed")) {
      return "Confirme seu e-mail antes de entrar (verifique sua caixa de entrada ou spam).";
    }
    if (lower.includes("user already registered") || lower.includes("already been registered")) {
      return "Já existe uma conta cadastrada com este e-mail.";
    }
    if (lower.includes("password should be at least")) {
      return "A senha precisa ter pelo menos 8 caracteres.";
    }
    if (lower.includes("rate limit") || lower.includes("too many requests")) {
      return "Muitas tentativas em pouco tempo. Aguarde alguns instantes e tente novamente.";
    }
    if (lower.includes("duplicate key") && lower.includes("slug")) {
      return "Este endereço já está sendo utilizado por outra página.";
    }
    if (lower.includes("could not find the table") || lower.includes("does not exist")) {
      return "As tabelas do banco ainda não foram criadas no Supabase. Execute o script supabase/schema.sql no SQL Editor.";
    }
    return msg || fallback || "Ocorreu um erro inesperado. Tente novamente.";
  }

  function checkRateLimit(bucket, maxRequests, windowMs) {
    const now = Date.now();
    let map = {};
    try {
      map = JSON.parse(localStorage.getItem(RATE_LIMIT_KEY) || "{}");
    } catch {
      map = {};
    }
    const entries = (map[bucket] || []).filter(function (ts) {
      return now - ts < windowMs;
    });
    if (entries.length >= maxRequests) {
      return false;
    }
    entries.push(now);
    map[bucket] = entries;
    try {
      localStorage.setItem(RATE_LIMIT_KEY, JSON.stringify(map));
    } catch {
      // ignora erro de quota no rate limit
    }
    return true;
  }

  function mapPageFromDb(row, leadsCount) {
    if (!row) return null;
    return {
      id: row.id,
      userId: row.user_id,
      templateId: row.template_id,
      name: row.name,
      slug: row.slug,
      status: row.status,
      businessInfo: row.business_info || {},
      content: row.content || {},
      theme: row.theme || {},
      publishedAt: row.published_at || null,
      viewsCount: typeof row.views_count === "number" ? row.views_count : 0,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      leadsCount: typeof leadsCount === "number" ? leadsCount : undefined,
    };
  }

  function mapLeadFromDb(row) {
    if (!row) return null;
    return {
      id: row.id,
      landingPageId: row.landing_page_id,
      ownerId: row.owner_id,
      pageName: row.page_name || "",
      pageSlug: row.page_slug || "",
      name: row.name,
      email: row.email,
      phone: row.phone || "",
      message: row.message,
      isRead: Boolean(row.is_read),
      createdAt: row.created_at,
    };
  }

  function buildUserObject(authUser, profile) {
    const meta = (authUser && authUser.user_metadata) || {};
    return {
      id: authUser.id,
      name: (profile && profile.name) || meta.name || authUser.email.split("@")[0],
      email: (profile && profile.email) || authUser.email || "",
      phone: (profile && profile.phone) || "",
      companyName: (profile && profile.company_name) || meta.company_name || "",
      plan: (profile && profile.plan) || "FREE",
      planStatus: (profile && profile.plan_status) || "active",
      createdAt: (profile && profile.created_at) || authUser.created_at || new Date().toISOString(),
    };
  }

  async function fetchProfile(sb, authUser) {
    if (!authUser) return null;
    const { data, error } = await sb
      .from("profiles")
      .select("id, name, email, phone, company_name, plan, plan_status, created_at")
      .eq("id", authUser.id)
      .maybeSingle();
    if (error) {
      const fallback = await sb
        .from("profiles")
        .select("id, name, email, phone, company_name, created_at")
        .eq("id", authUser.id)
        .maybeSingle();
      return buildUserObject(authUser, fallback.data);
    }
    return buildUserObject(authUser, data);
  }

  // ---------- AUTENTICAÇÃO ----------

  async function registerUser(input) {
    const sb = getClient();
    const name = String(input.name || "").trim();
    const email = String(input.email || "").trim().toLowerCase();
    const password = String(input.password || "");
    const companyName = String(input.companyName || "").trim();

    if (name.length < 2) throw new Error("Informe seu nome completo (mínimo de 2 caracteres).");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Informe um e-mail válido.");
    if (password.length < 8) throw new Error("A senha precisa ter pelo menos 8 caracteres.");

    const { data, error } = await sb.auth.signUp({
      email,
      password,
      options: {
        data: {
          name,
          company_name: companyName,
        },
      },
    });

    if (error) {
      throw new Error(translateError(error, "Não foi possível criar sua conta."));
    }

    if (!data || !data.user) {
      throw new Error("Não foi possível concluir o cadastro.");
    }

    // Se a confirmação por e-mail estiver ativa no Supabase, não há sessão imediata
    if (!data.session) {
      return {
        user: buildUserObject(data.user, null),
        needsEmailConfirmation: true,
      };
    }

    await sb.from("profiles").upsert({
      id: data.user.id,
      name,
      email,
      company_name: companyName,
      updated_at: new Date().toISOString(),
    });

    return {
      user: await fetchProfile(sb, data.user),
      needsEmailConfirmation: false,
    };
  }

  async function loginUser(input) {
    const sb = getClient();
    const email = String(input.email || "").trim().toLowerCase();
    const password = String(input.password || "");

    if (!email || !password) {
      throw new Error("Informe e-mail e senha para entrar.");
    }

    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) {
      throw new Error(translateError(error, "E-mail ou senha incorretos."));
    }

    return await fetchProfile(sb, data.user);
  }

  async function logoutUser() {
    const sb = getClient();
    await sb.auth.signOut();
  }

  async function getCurrentUser() {
    try {
      const sb = getClient();
      const { data, error } = await sb.auth.getSession();
      if (error || !data || !data.session || !data.session.user) {
        return null;
      }
      return await fetchProfile(sb, data.session.user);
    } catch {
      return null;
    }
  }

  async function requireAuth() {
    const user = await getCurrentUser();
    if (!user) {
      const target = encodeURIComponent(
        window.location.pathname.split("/").pop() + window.location.search
      );
      window.location.href = "entrar.html?retorno=" + target;
      return null;
    }
    return user;
  }

  async function updateProfile(input) {
    const sb = getClient();
    const current = await getCurrentUser();
    if (!current) throw new Error("Você precisa estar logado.");

    const name = String(input.name || "").trim();
    const email = String(input.email || "").trim().toLowerCase();
    const phone = String(input.phone || "").trim();
    const companyName = String(input.companyName || "").trim();
    const currentPassword = String(input.currentPassword || "");
    const newPassword = String(input.newPassword || "");

    if (name.length < 2) throw new Error("Informe seu nome.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Informe um e-mail válido.");

    const authPatch = {
      data: {
        name,
        company_name: companyName,
      },
    };

    if (email !== current.email) {
      authPatch.email = email;
    }

    if (newPassword) {
      if (newPassword.length < 8) {
        throw new Error("A nova senha precisa ter pelo menos 8 caracteres.");
      }
      if (currentPassword) {
        const { error: verifyErr } = await sb.auth.signInWithPassword({
          email: current.email,
          password: currentPassword,
        });
        if (verifyErr) {
          throw new Error("A senha atual informada está incorreta.");
        }
      }
      authPatch.password = newPassword;
    }

    const { error: authErr } = await sb.auth.updateUser(authPatch);
    if (authErr) {
      throw new Error(translateError(authErr, "Não foi possível atualizar os dados de acesso."));
    }

    const { error: profErr } = await sb.from("profiles").upsert({
      id: current.id,
      name,
      email,
      phone,
      company_name: companyName,
      updated_at: new Date().toISOString(),
    });
    if (profErr) {
      throw new Error(translateError(profErr, "Não foi possível salvar seu perfil."));
    }

    return Object.assign({}, current, { name, email, phone, companyName });
  }

  async function requestPasswordReset(emailInput) {
    const sb = getClient();
    const email = String(emailInput || "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error("Informe um e-mail válido.");
    }

    const redirectTo = window.location.origin + "/recuperar-senha.html";
    const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo });
    if (error) {
      throw new Error(translateError(error, "Não foi possível enviar o e-mail de recuperação."));
    }

    return {
      message:
        "Se o e-mail estiver cadastrado, enviamos um link de recuperação para sua caixa de entrada.",
    };
  }

  async function updatePasswordFromRecovery(newPassword) {
    const sb = getClient();
    if (String(newPassword || "").length < 8) {
      throw new Error("A nova senha precisa ter pelo menos 8 caracteres.");
    }
    const { error } = await sb.auth.updateUser({ password: String(newPassword) });
    if (error) {
      throw new Error(translateError(error, "Não foi possível redefinir a senha."));
    }
    return true;
  }

  // ---------- LANDING PAGES ----------

  async function isSlugAvailable(slug, excludePageId) {
    const sb = getClient();
    const U = window.DevUp.Utils;
    const cleanSlug = U.slugify(slug);
    const check = U.validateSlugFormat(cleanSlug);
    if (!check.valid) {
      return { available: false, slug: cleanSlug, error: check.error };
    }

    const { data, error } = await sb.rpc("is_slug_available", {
      desired_slug: cleanSlug,
      exclude_id: excludePageId || null,
    });

    if (error) {
      throw new Error(translateError(error, "Erro ao verificar disponibilidade do endereço."));
    }

    if (!data) {
      const suggestedSlug = await ensureUniqueSlug(cleanSlug, excludePageId);
      return {
        available: false,
        slug: cleanSlug,
        error: "Este endereço já está sendo utilizado por outra página.",
        suggestedSlug,
      };
    }

    return { available: true, slug: cleanSlug };
  }

  async function ensureUniqueSlug(desired, excludePageId) {
    const sb = getClient();
    const U = window.DevUp.Utils;
    const base = U.slugify(desired) || "minha-pagina";
    let candidate = base;
    let counter = 2;

    while (counter <= 50) {
      if (U.validateSlugFormat(candidate).valid) {
        const { data, error } = await sb.rpc("is_slug_available", {
          desired_slug: candidate,
          exclude_id: excludePageId || null,
        });
        if (!error && data === true) {
          return candidate;
        }
      }
      candidate = base + "-" + counter;
      counter += 1;
    }

    return base + "-" + Math.random().toString(36).slice(2, 6);
  }

  async function getUserPages() {
    const sb = getClient();
    const user = await getCurrentUser();
    if (!user) return [];

    const [pagesRes, leadsRes] = await Promise.all([
      sb
        .from("landing_pages")
        .select("*")
        .eq("user_id", user.id)
        .order("updated_at", { ascending: false }),
      sb.from("leads").select("landing_page_id").eq("owner_id", user.id),
    ]);

    if (pagesRes.error) {
      throw new Error(translateError(pagesRes.error, "Erro ao carregar suas páginas."));
    }

    const counts = {};
    (leadsRes.data || []).forEach(function (l) {
      counts[l.landing_page_id] = (counts[l.landing_page_id] || 0) + 1;
    });

    return (pagesRes.data || []).map(function (row) {
      return mapPageFromDb(row, counts[row.id] || 0);
    });
  }

  async function getPageById(id) {
    const sb = getClient();
    const user = await getCurrentUser();
    if (!user || !id) return null;

    const { data, error } = await sb
      .from("landing_pages")
      .select("*")
      .eq("id", id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (error || !data) return null;
    return mapPageFromDb(data);
  }

  async function getPublicPageBySlug(slug) {
    const sb = getClient();
    const clean = window.DevUp.Utils.slugify(slug);
    if (!clean) return null;

    const { data, error } = await sb
      .from("landing_pages")
      .select("*")
      .eq("slug", clean)
      .eq("status", "PUBLISHED")
      .maybeSingle();

    if (error || !data) return null;
    return mapPageFromDb(data);
  }

  async function createPage(input) {
    const sb = getClient();
    const user = await getCurrentUser();
    if (!user) throw new Error("Você precisa entrar na sua conta para criar páginas.");

    const name = String(input.name || "").trim();
    if (name.length < 2) throw new Error("Informe o nome da página.");

    const slugStatus = await isSlugAvailable(input.slug || name);
    let finalSlug = slugStatus.slug;
    if (!slugStatus.available) {
      if (input.autoResolveSlug) {
        finalSlug = await ensureUniqueSlug(input.slug || name);
      } else {
        const err = new Error(slugStatus.error || "Endereço inválido.");
        err.suggestedSlug = slugStatus.suggestedSlug;
        throw err;
      }
    }

    const now = new Date().toISOString();
    const status = input.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT";
    if (status === "PUBLISHED") {
      await assertCanPublish(sb, user, null);
    }

    const { data, error } = await sb
      .from("landing_pages")
      .insert({
        user_id: user.id,
        template_id: input.templateId || "barbearia-premium",
        name,
        slug: finalSlug,
        status,
        business_info: input.businessInfo || {},
        content: withBadgeFlag(input.content, user),
        theme: input.theme || {},
        published_at: status === "PUBLISHED" ? now : null,
        views_count: 0,
        created_at: now,
        updated_at: now,
      })
      .select()
      .single();

    if (error) {
      throw new Error(translateError(error, "Não foi possível criar a página."));
    }

    return mapPageFromDb(data, 0);
  }

  async function updatePage(id, patch) {
    const sb = getClient();
    const user = await getCurrentUser();
    if (!user) throw new Error("Você precisa estar logado.");

    const current = await getPageById(id);
    if (!current) throw new Error("Página não encontrada.");

    let nextSlug = current.slug;
    if (patch.slug !== undefined && patch.slug !== current.slug) {
      const slugStatus = await isSlugAvailable(patch.slug, current.id);
      if (!slugStatus.available) {
        throw new Error(slugStatus.error || "Este endereço não está disponível.");
      }
      nextSlug = slugStatus.slug;
    }

    const nextStatus = patch.status || current.status;
    if (nextStatus === "PUBLISHED" && current.status !== "PUBLISHED") {
      await assertCanPublish(sb, user, current.id);
    }
    let publishedAt = current.publishedAt;
    if (nextStatus === "PUBLISHED" && !publishedAt) {
      publishedAt = new Date().toISOString();
    }

    const { data, error } = await sb
      .from("landing_pages")
      .update({
        name: patch.name !== undefined ? String(patch.name).trim() : current.name,
        slug: nextSlug,
        template_id: patch.templateId || current.templateId,
        status: nextStatus,
        business_info: patch.businessInfo !== undefined ? patch.businessInfo : current.businessInfo,
        content: withBadgeFlag(
          patch.content !== undefined ? patch.content : current.content,
          user
        ),
        theme: patch.theme !== undefined ? patch.theme : current.theme,
        published_at: publishedAt,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("user_id", user.id)
      .select()
      .single();

    if (error) {
      throw new Error(translateError(error, "Não foi possível salvar a página."));
    }

    return mapPageFromDb(data);
  }

  async function deletePage(id) {
    const sb = getClient();
    const user = await getCurrentUser();
    if (!user) throw new Error("Não autenticado.");

    const { error } = await sb
      .from("landing_pages")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      throw new Error(translateError(error, "Não foi possível excluir a página."));
    }

    return true;
  }

  async function duplicatePage(id) {
    const source = await getPageById(id);
    if (!source) throw new Error("Página não encontrada.");
    const copySlug = await ensureUniqueSlug(source.slug + "-copia");
    return await createPage({
      name: source.name + " (Cópia)",
      slug: copySlug,
      templateId: source.templateId,
      status: "DRAFT",
      businessInfo: source.businessInfo,
      content: source.content,
      theme: source.theme,
    });
  }

  async function togglePageStatus(id) {
    const page = await getPageById(id);
    if (!page) throw new Error("Página não encontrada.");
    const nextStatus = page.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    return await updatePage(id, { status: nextStatus });
  }

  async function incrementPageViews(slug) {
    try {
      const sb = getClient();
      const clean = window.DevUp.Utils.slugify(slug);
      if (!clean) return;
      await sb.rpc("increment_page_views", { page_slug: clean });
    } catch {
      // ignora erro de contador de visualizações
    }
  }

  // ---------- LEADS / CONTATOS RECEBIDOS ----------

  async function submitLead(slug, data) {
    const sb = getClient();
    if (data.website_hp && String(data.website_hp).trim().length > 0) {
      return { ok: true, message: "Mensagem enviada com sucesso!" }; // honeypot anti-spam
    }
    if (!checkRateLimit("lead:" + slug, 5, 1000 * 60 * 5)) {
      throw new Error("Muitas mensagens enviadas em pouco tempo. Aguarde alguns instantes.");
    }

    const name = String(data.name || "").trim();
    const email = String(data.email || "").trim().toLowerCase();
    const phone = String(data.phone || "").trim();
    const message = String(data.message || "").trim();

    if (name.length < 2) throw new Error("Informe seu nome.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Informe um e-mail válido.");
    if (message.length < 5) throw new Error("Escreva uma mensagem com pelo menos 5 caracteres.");
    if (!data.consent) throw new Error("É necessário concordar com o envio dos dados para contato.");

    const page = await getPublicPageBySlug(slug);
    if (!page) {
      return {
        ok: true,
        message: "Mensagem recebida! Para atendimento mais rápido, você também pode chamar no WhatsApp.",
      };
    }

    const { error } = await sb.from("leads").insert({
      landing_page_id: page.id,
      owner_id: page.userId,
      page_name: page.name,
      page_slug: page.slug,
      name,
      email,
      phone,
      message,
      is_read: false,
    });

    if (error) {
      throw new Error(translateError(error, "Não foi possível enviar sua mensagem."));
    }

    return { ok: true, message: "Mensagem enviada com sucesso! Retornaremos em breve." };
  }

  async function getUserLeads() {
    const sb = getClient();
    const user = await getCurrentUser();
    if (!user) return [];

    const { data, error } = await sb
      .from("leads")
      .select("*")
      .eq("owner_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      throw new Error(translateError(error, "Erro ao carregar contatos recebidos."));
    }

    return (data || []).map(mapLeadFromDb);
  }

  async function markLeadRead(leadId, isRead) {
    const sb = getClient();
    const user = await getCurrentUser();
    if (!user) return false;

    const { error } = await sb
      .from("leads")
      .update({ is_read: Boolean(isRead) })
      .eq("id", leadId)
      .eq("owner_id", user.id);

    if (error) {
      throw new Error(translateError(error, "Não foi possível atualizar o contato."));
    }
    return true;
  }

  async function deleteLead(leadId) {
    const sb = getClient();
    const user = await getCurrentUser();
    if (!user) return false;

    const { error } = await sb
      .from("leads")
      .delete()
      .eq("id", leadId)
      .eq("owner_id", user.id);

    if (error) {
      throw new Error(translateError(error, "Não foi possível excluir o contato."));
    }
    return true;
  }

  // ---------- STORAGE DE IMAGENS (SUPABASE STORAGE) ----------

  async function uploadPageImage(file, slot) {
    const sb = getClient();
    const U = window.DevUp.Utils;
    const user = await getCurrentUser();
    if (!user) {
      throw new Error("Você precisa estar logado para enviar imagens.");
    }

    const processed = await U.compressImageToBlob(file, 1200, 0.82);
    const safeSlot = String(slot || "img").replace(/[^a-z0-9_-]/gi, "").toLowerCase() || "img";
    const filePath =
      user.id +
      "/" +
      safeSlot +
      "-" +
      Date.now().toString(36) +
      "-" +
      Math.random().toString(36).slice(2, 7) +
      "." +
      processed.extension;

    const { error } = await sb.storage.from("page-images").upload(filePath, processed.blob, {
      contentType: processed.contentType,
      cacheControl: "31536000",
      upsert: false,
    });

    if (error) {
      // Fallback seguro caso o bucket page-images ainda não tenha sido criado no Supabase
      const lower = String(error.message || "").toLowerCase();
      if (lower.includes("bucket not found") || lower.includes("not found")) {
        console.warn("VeloLanding Storage: bucket 'page-images' não encontrado; usando fallback local.");
        const fallbackUrl = await U.compressImageFile(file, 1080, 0.8);
        return { url: fallbackUrl, storage: "fallback" };
      }
      throw new Error(translateError(error, "Não foi possível enviar a imagem."));
    }

    const { data } = sb.storage.from("page-images").getPublicUrl(filePath);
    if (!data || !data.publicUrl) {
      throw new Error("Imagem enviada, mas não foi possível obter a URL pública.");
    }

    return { url: data.publicUrl, storage: "supabase" };
  }

  // ---------- ASSINATURA / PAGAMENTOS (STRIPE) ----------

  async function startCheckout(currency, paymentMethod) {
    const sb = getClient();
    const { data, error } = await sb.auth.getSession();
    const token = data && data.session && data.session.access_token;
    if (error || !token) {
      throw new Error("Você precisa estar logado para assinar o plano Pro.");
    }

    const res = await fetch("/api/checkout", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
      },
      body: JSON.stringify({
        currency: currency === "usd" ? "usd" : "brl",
        paymentMethod: paymentMethod === "pix" ? "pix" : "card",
      }),
    });

    const payload = await res.json().catch(function () {
      return {};
    });
    if (!res.ok || !payload.url) {
      throw new Error(payload.error || "Não foi possível iniciar o pagamento.");
    }
    return payload.url;
  }

  async function openBillingPortal() {
    const sb = getClient();
    const { data, error } = await sb.auth.getSession();
    const token = data && data.session && data.session.access_token;
    if (error || !token) {
      throw new Error("Você precisa estar logado para gerenciar sua assinatura.");
    }

    const res = await fetch("/api/portal", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + token,
      },
    });

    const payload = await res.json().catch(function () {
      return {};
    });
    if (!res.ok || !payload.url) {
      throw new Error(payload.error || "Não foi possível abrir o portal de assinatura.");
    }
    return payload.url;
  }

  // ---------- CONTATO INSTITUCIONAL ----------

  async function submitPlatformContact(data) {
    const sb = getClient();
    if (data.website_hp && String(data.website_hp).trim().length > 0) {
      return { message: "Mensagem enviada com sucesso!" };
    }
    const name = String(data.name || "").trim();
    const email = String(data.email || "").trim().toLowerCase();
    const subject = String(data.subject || "").trim();
    const message = String(data.message || "").trim();

    if (name.length < 2) throw new Error("Informe seu nome.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Informe um e-mail válido.");
    if (subject.length < 2) throw new Error("Informe o assunto.");
    if (message.length < 10) throw new Error("Escreva uma mensagem com pelo menos 10 caracteres.");

    const { error } = await sb.from("platform_contacts").insert({
      name,
      email,
      subject,
      message,
    });

    if (error) {
      throw new Error(translateError(error, "Não foi possível enviar sua mensagem."));
    }

    return {
      message: "Mensagem registrada com sucesso! Obrigado por entrar em contato com a VeloLanding.",
    };
  }

  window.DevUp.Store = {
    registerUser,
    loginUser,
    logoutUser,
    getCurrentUser,
    requireAuth,
    updateProfile,
    requestPasswordReset,
    updatePasswordFromRecovery,
    isSlugAvailable,
    ensureUniqueSlug,
    getUserPages,
    getPageById,
    getPublicPageBySlug,
    createPage,
    updatePage,
    deletePage,
    duplicatePage,
    togglePageStatus,
    incrementPageViews,
    submitLead,
    getUserLeads,
    markLeadRead,
    deleteLead,
    uploadPageImage,
    startCheckout,
    openBillingPortal,
    submitPlatformContact,
  };
})();
