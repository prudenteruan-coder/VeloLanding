/* ==========================================================================
   Dev Up — Dashboard do Usuário (Minhas Páginas, Contatos e Conta)
   ========================================================================== */

(function () {
  document.addEventListener("DOMContentLoaded", async function () {
    const { Icons, renderLogo, Store, Utils, Renderer, getTemplateById } = window.DevUp;
    let user = await Store.requireAuth();
    if (!user) return;

    let activeView = Utils.getQueryParam("aba") || "pages";
    let searchQuery = "";
    let statusFilter = "ALL";
    let leadPageFilter = "ALL";

    // Renderizar logotipos
    document.querySelectorAll("[data-logo]").forEach(function (el) {
      el.innerHTML = renderLogo({ variant: "light", size: "sm" });
    });

    function syncUserInfo() {
      document.getElementById("sidebar-user-name").textContent = user.name;
      document.getElementById("sidebar-user-email").textContent = user.email;
      const welcome = document.getElementById("welcome-heading");
      if (welcome) welcome.textContent = "Olá, " + user.name.split(" ")[0] + "!";
    }

    async function updateUnreadBadges() {
      const leads = await Store.getUserLeads();
      const unread = leads.filter(function (l) {
        return !l.isRead;
      }).length;
      document.querySelectorAll("[data-unread-badge]").forEach(function (el) {
        el.textContent = String(unread);
        el.classList.toggle("hidden", unread === 0);
      });
    }

    function setActiveNav() {
      document.querySelectorAll("[data-nav-view]").forEach(function (btn) {
        btn.classList.toggle("is-active", btn.getAttribute("data-nav-view") === activeView);
      });
    }

    async function renderPagesView(mainEl) {
      const [allPages, leads] = await Promise.all([
        Store.getUserPages(),
        Store.getUserLeads(),
      ]);
      const publishedCount = allPages.filter(function (p) {
        return p.status === "PUBLISHED";
      }).length;
      const totalViews = allPages.reduce(function (sum, p) {
        return sum + (p.viewsCount || 0);
      }, 0);

      const filtered = allPages.filter(function (p) {
        const matchStatus = statusFilter === "ALL" || p.status === statusFilter;
        const q = searchQuery.trim().toLowerCase();
        const matchSearch =
          !q ||
          p.name.toLowerCase().includes(q) ||
          p.slug.toLowerCase().includes(q) ||
          ((p.businessInfo && p.businessInfo.segment) || "").toLowerCase().includes(q);
        return matchStatus && matchSearch;
      });

      let contentHtml = "";
      if (allPages.length === 0) {
        contentHtml =
          '<div class="empty-state">' +
          '<div class="empty-state-icon">' +
          Icons.sparkles("icon-lg") +
          "</div>" +
          "<h2>Crie sua primeira landing page profissional</h2>" +
          "<p>Responda algumas perguntas rápidas sobre o seu negócio, escolha um modelo pronto e publique sua página em poucos minutos — sem precisar programar.</p>" +
          '<a href="criar.html" class="btn btn-primary btn-lg">' +
          Icons.plus("icon-sm") +
          " Criar minha primeira página</a>" +
          "</div>";
      } else {
        contentHtml =
          '<div class="pages-toolbar">' +
          '<input id="pages-search" type="search" class="input pages-toolbar-search" placeholder="Buscar por nome, endereço ou segmento..." value="' +
          Utils.escapeHtml(searchQuery) +
          '" />' +
          '<div class="filter-pills">' +
          '<button type="button" class="filter-pill ' +
          (statusFilter === "ALL" ? "is-active" : "") +
          '" data-status-filter="ALL">Todas (' +
          allPages.length +
          ")</button>" +
          '<button type="button" class="filter-pill ' +
          (statusFilter === "PUBLISHED" ? "is-active" : "") +
          '" data-status-filter="PUBLISHED">Publicadas (' +
          publishedCount +
          ")</button>" +
          '<button type="button" class="filter-pill ' +
          (statusFilter === "DRAFT" ? "is-active" : "") +
          '" data-status-filter="DRAFT">Rascunhos (' +
          (allPages.length - publishedCount) +
          ")</button>" +
          "</div></div>" +
          (filtered.length === 0
            ? '<div class="alert alert-info">Nenhuma página encontrada com os filtros atuais.</div>'
            : '<div class="pages-grid">' +
              filtered
                .map(function (page) {
                  const tpl = getTemplateById(page.templateId);
                  const isPub = page.status === "PUBLISHED";
                  const publicHref = Utils.getPublicPageHref(page);
                  return (
                    '<article class="page-card">' +
                    '<div class="page-card-banner" style="background:linear-gradient(90deg,' +
                    Utils.escapeHtml(page.theme.primaryColor) +
                    "," +
                    Utils.escapeHtml(page.theme.secondaryColor) +
                    ')"></div>' +
                    '<div class="page-card-body">' +
                    '<div class="page-card-top">' +
                    "<div>" +
                    '<h3 class="page-card-title">' +
                    Utils.escapeHtml(page.name) +
                    "</h3>" +
                    '<p class="page-card-slug">/p/' +
                    Utils.escapeHtml(page.slug) +
                    "</p>" +
                    "</div>" +
                    '<span class="badge ' +
                    (isPub ? "badge-published" : "badge-draft") +
                    '">' +
                    (isPub ? "Publicada" : "Rascunho") +
                    "</span>" +
                    "</div>" +
                    '<div class="page-card-meta">' +
                    "<span>Modelo: <strong>" +
                    Utils.escapeHtml(tpl.name) +
                    "</strong></span>" +
                    "<span>" +
                    (page.viewsCount || 0) +
                    " visitas</span>" +
                    "<span>" +
                    (page.leadsCount || 0) +
                    " contatos</span>" +
                    "</div>" +
                    '<div class="page-card-actions">' +
                    '<a href="editor.html?id=' +
                    encodeURIComponent(page.id) +
                    '" class="btn btn-blue btn-sm">' +
                    Icons.edit("icon-sm") +
                    " Editar</a>" +
                    '<a href="' +
                    publicHref +
                    '" target="_blank" class="btn btn-outline btn-sm">' +
                    Icons.eye("icon-sm") +
                    " Visualizar</a>" +
                    '<button type="button" class="btn btn-outline btn-sm" data-action="toggle" data-id="' +
                    page.id +
                    '">' +
                    (isPub ? "Retirar do ar" : "Publicar") +
                    "</button>" +
                    (isPub
                      ? '<button type="button" class="btn btn-outline btn-sm" data-action="share" data-id="' +
                        page.id +
                        '" title="Copiar link compartilhável">' +
                        Icons.share("icon-sm") +
                        " Link</button>"
                      : "") +
                    '<button type="button" class="btn btn-outline btn-sm" data-action="export" data-id="' +
                    page.id +
                    '" title="Baixar página pronta em HTML">' +
                    Icons.download("icon-sm") +
                    " HTML</button>" +
                    '<button type="button" class="btn btn-outline btn-sm" data-action="duplicate" data-id="' +
                    page.id +
                    '" title="Duplicar página">' +
                    Icons.copy("icon-sm") +
                    "</button>" +
                    '<button type="button" class="btn btn-danger-soft btn-sm" data-action="delete" data-id="' +
                    page.id +
                    '" title="Excluir página">' +
                    Icons.trash("icon-sm") +
                    "</button>" +
                    "</div></div></article>"
                  );
                })
                .join("") +
              "</div>");
      }

      mainEl.innerHTML =
        '<div class="page-header">' +
        "<div>" +
        '<h1 id="welcome-heading">Olá, ' +
        Utils.escapeHtml(user.name.split(" ")[0]) +
        "!</h1>" +
        "<p>Gerencie suas landing pages, acompanhe visitas e organize seus contatos recebidos.</p>" +
        "</div>" +
        '<a href="criar.html" class="btn btn-primary">' +
        Icons.plus("icon-sm") +
        " Criar nova página</a>" +
        "</div>" +
        '<div class="stats-grid">' +
        '<div class="stat-card"><div class="stat-label">Total de páginas</div><div class="stat-value">' +
        allPages.length +
        "</div></div>" +
        '<div class="stat-card"><div class="stat-label">Páginas publicadas</div><div class="stat-value">' +
        publishedCount +
        "</div></div>" +
        '<div class="stat-card"><div class="stat-label">Visualizações</div><div class="stat-value">' +
        totalViews +
        "</div></div>" +
        '<div class="stat-card"><div class="stat-label">Contatos recebidos</div><div class="stat-value">' +
        leads.length +
        "</div></div>" +
        "</div>" +
        contentHtml;

      const searchInput = document.getElementById("pages-search");
      if (searchInput) {
        searchInput.addEventListener("input", function () {
          searchQuery = searchInput.value;
          renderView();
          const next = document.getElementById("pages-search");
          if (next) {
            next.focus();
            next.setSelectionRange(next.value.length, next.value.length);
          }
        });
      }

      mainEl.querySelectorAll("[data-status-filter]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          statusFilter = btn.getAttribute("data-status-filter");
          renderView();
        });
      });

      mainEl.querySelectorAll("[data-action]").forEach(function (btn) {
        btn.addEventListener("click", async function () {
          const action = btn.getAttribute("data-action");
          const id = btn.getAttribute("data-id");
          try {
            if (action === "toggle") {
              const updated = await Store.togglePageStatus(id);
              Utils.showToast(
                updated.status === "PUBLISHED"
                  ? "Página publicada com sucesso!"
                  : "Página retirada do ar (agora está em rascunho).",
                "success"
              );
              await renderView();
            } else if (action === "duplicate") {
              await Store.duplicatePage(id);
              Utils.showToast("Cópia criada em rascunho!", "success");
              await renderView();
            } else if (action === "delete") {
              if (!window.confirm("Tem certeza que deseja excluir esta página e seus contatos?")) {
                return;
              }
              await Store.deletePage(id);
              Utils.showToast("Página excluída.", "success");
              await renderView();
            } else if (action === "export") {
              const pg = await Store.getPageById(id);
              if (pg) {
                Renderer.exportStandaloneHTML(pg);
                Utils.showToast("Arquivo HTML baixado com sucesso!", "success");
              }
            } else if (action === "share") {
              const pg = await Store.getPageById(id);
              if (pg) {
                const shareUrl =
                  pg.status === "PUBLISHED"
                    ? Utils.getPublicPageUrl(pg.slug)
                    : Utils.getBaseUrl() +
                      "pagina.html?p=" +
                      encodeURIComponent(Utils.encodeSharePayload(pg));
                const copied = await Utils.copyToClipboard(shareUrl);
                Utils.showToast(
                  copied
                    ? "Link compartilhável copiado! Ele abre em qualquer celular ou computador."
                    : "Link pronto: " + shareUrl,
                  "success"
                );
              }
            }
          } catch (err) {
            Utils.showToast(err.message || "Erro ao executar ação.", "error");
          }
        });
      });
    }

    async function renderLeadsView(mainEl) {
      const [pages, allLeads] = await Promise.all([
        Store.getUserPages(),
        Store.getUserLeads(),
      ]);
      const filtered = allLeads.filter(function (l) {
        return leadPageFilter === "ALL" || l.landingPageId === leadPageFilter;
      });

      mainEl.innerHTML =
        '<div class="page-header">' +
        "<div><h1>Contatos recebidos</h1><p>Mensagens enviadas pelos visitantes através dos formulários das suas landing pages.</p></div>" +
        '<select id="lead-page-filter" class="select" style="max-width:260px">' +
        '<option value="ALL">Todas as páginas (' +
        allLeads.length +
        ")</option>" +
        pages
          .map(function (p) {
            return (
              '<option value="' +
              p.id +
              '" ' +
              (leadPageFilter === p.id ? "selected" : "") +
              ">" +
              Utils.escapeHtml(p.name) +
              "</option>"
            );
          })
          .join("") +
        "</select></div>" +
        (filtered.length === 0
          ? '<div class="empty-state"><div class="empty-state-icon">' +
            Icons.inbox("icon-lg") +
            "</div><h2>Nenhum contato recebido ainda</h2><p>Assim que visitantes preencherem o formulário da sua página publicada, as mensagens aparecerão organizadas aqui.</p></div>"
          : '<div class="leads-list">' +
            filtered
              .map(function (lead) {
                const waUrl = Utils.buildWhatsAppLink(
                  lead.phone,
                  "Olá " + lead.name + "! Recebi seu contato pela página " + lead.pageName + "."
                );
                return (
                  '<article class="lead-card ' +
                  (lead.isRead ? "" : "is-unread") +
                  '">' +
                  '<div class="lead-card-head">' +
                  "<div>" +
                  '<strong style="color:var(--devup-navy);font-size:0.98rem">' +
                  Utils.escapeHtml(lead.name) +
                  "</strong> " +
                  (!lead.isRead ? '<span class="badge badge-info">Novo</span>' : "") +
                  '<p style="font-size:0.78rem;color:var(--devup-muted);margin-top:2px">' +
                  Utils.escapeHtml(lead.email) +
                  (lead.phone ? " • " + Utils.escapeHtml(lead.phone) : "") +
                  " • Página: <strong>" +
                  Utils.escapeHtml(lead.pageName || lead.pageSlug) +
                  "</strong></p>" +
                  "</div>" +
                  '<span style="font-size:0.74rem;color:var(--devup-muted)">' +
                  Utils.escapeHtml(Utils.formatDate(lead.createdAt)) +
                  "</span>" +
                  "</div>" +
                  '<div class="lead-message">' +
                  Utils.escapeHtml(lead.message) +
                  "</div>" +
                  '<div class="page-card-actions" style="border-top:none;padding-top:0.75rem">' +
                  (waUrl
                    ? '<a href="' +
                      Utils.escapeHtml(waUrl) +
                      '" target="_blank" rel="noopener noreferrer" class="btn btn-success btn-sm">' +
                      Icons.whatsapp("icon-sm") +
                      " Responder no WhatsApp</a>"
                    : "") +
                  '<a href="mailto:' +
                  Utils.escapeHtml(lead.email) +
                  '" class="btn btn-outline btn-sm">' +
                  Icons.mail("icon-sm") +
                  " Responder por e-mail</a>" +
                  '<button type="button" class="btn btn-outline btn-sm" data-lead-toggle="' +
                  lead.id +
                  '" data-read="' +
                  String(!lead.isRead) +
                  '">' +
                  (lead.isRead ? "Marcar como não lido" : "Marcar como lido") +
                  "</button>" +
                  '<button type="button" class="btn btn-danger-soft btn-sm" data-lead-delete="' +
                  lead.id +
                  '">' +
                  Icons.trash("icon-sm") +
                  " Excluir</button>" +
                  "</div></article>"
                );
              })
              .join("") +
            "</div>");

      document.getElementById("lead-page-filter").addEventListener("change", function (e) {
        leadPageFilter = e.target.value;
        renderView();
      });

      mainEl.querySelectorAll("[data-lead-toggle]").forEach(function (btn) {
        btn.addEventListener("click", async function () {
          try {
            await Store.markLeadRead(
              btn.getAttribute("data-lead-toggle"),
              btn.getAttribute("data-read") === "true"
            );
            await renderView();
          } catch (err) {
            Utils.showToast(err.message || "Erro ao atualizar contato.", "error");
          }
        });
      });

      mainEl.querySelectorAll("[data-lead-delete]").forEach(function (btn) {
        btn.addEventListener("click", async function () {
          if (!window.confirm("Deseja excluir esta mensagem?")) return;
          try {
            await Store.deleteLead(btn.getAttribute("data-lead-delete"));
            Utils.showToast("Contato excluído.", "success");
            await renderView();
          } catch (err) {
            Utils.showToast(err.message || "Erro ao excluir contato.", "error");
          }
        });
      });
    }

    function showProWelcomeCelebration(userName) {
      if (document.getElementById("pro-welcome-overlay")) return;
      const firstName = String(userName || "").trim().split(" ")[0] || "";
      const greeting = Utils.getWelcomeGreeting(userName);
      const headingText = firstName
        ? greeting + " ao VeloLanding Pro, " + firstName + "! 🎉"
        : greeting + " ao VeloLanding Pro! 🎉";

      const overlay = document.createElement("div");
      overlay.id = "pro-welcome-overlay";
      overlay.className = "pro-welcome-overlay";
      overlay.setAttribute("role", "dialog");
      overlay.setAttribute("aria-modal", "true");
      overlay.innerHTML =
        '<canvas id="pro-confetti-canvas" class="pro-confetti-canvas" aria-hidden="true"></canvas>' +
        '<div class="pro-welcome-card">' +
        '<div class="pro-welcome-badge" aria-hidden="true">🚀</div>' +
        '<span class="pro-welcome-kicker">✦ Plano Pro Liberado</span>' +
        "<h2>" +
        Utils.escapeHtml(headingText) +
        "</h2>" +
        "<p>Muito obrigado por confiar na <strong>VeloLanding</strong>! Seu pagamento foi confirmado e agora você tem liberdade total para criar e publicar sem limites.</p>" +
        '<ul class="pro-welcome-perks">' +
        "<li>✅ Páginas publicadas ilimitadas</li>" +
        "<li>✅ Visual limpo sem selo VeloLanding no rodapé</li>" +
        "<li>✅ Links profissionais com preview no WhatsApp</li>" +
        "</ul>" +
        '<div class="pro-welcome-actions">' +
        '<a href="criar.html" class="btn btn-primary btn-lg btn-full">Começar a criar páginas ilimitadas →</a>' +
        '<button type="button" id="pro-welcome-close" class="btn btn-outline btn-full">Continuar no painel</button>' +
        "</div>" +
        "</div>";

      document.body.appendChild(overlay);

      // Animação de confetes em Canvas (sem dependências externas)
      const canvas = document.getElementById("pro-confetti-canvas");
      const ctx = canvas.getContext("2d");
      let animId = null;

      function resizeCanvas() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      }
      resizeCanvas();
      window.addEventListener("resize", resizeCanvas);

      const colors = ["#087CFF", "#00D9E8", "#F59E0B", "#F97316", "#10B981", "#A855F7", "#FFFFFF"];
      const pieces = [];
      for (let i = 0; i < 130; i += 1) {
        pieces.push({
          x: Math.random() * canvas.width,
          y: -20 - Math.random() * canvas.height * 0.65,
          w: 7 + Math.random() * 7,
          h: 4 + Math.random() * 5,
          color: colors[i % colors.length],
          vx: (Math.random() - 0.5) * 4.5,
          vy: 2.2 + Math.random() * 4.2,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.18,
          wobble: Math.random() * Math.PI * 2,
        });
      }

      const startTime = Date.now();
      function tick() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const elapsed = Date.now() - startTime;
        const fade = elapsed > 5500 ? Math.max(0, 1 - (elapsed - 5500) / 1500) : 1;

        pieces.forEach(function (p) {
          p.wobble += 0.08;
          p.x += p.vx + Math.sin(p.wobble) * 1.1;
          p.y += p.vy;
          p.rot += p.vrot;
          if (p.y > canvas.height + 20 && elapsed < 4200) {
            p.y = -15;
            p.x = Math.random() * canvas.width;
          }
          ctx.save();
          ctx.globalAlpha = fade;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          ctx.restore();
        });

        if (elapsed < 7200) {
          animId = window.requestAnimationFrame(tick);
        } else {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
      }
      animId = window.requestAnimationFrame(tick);

      function closeModal() {
        if (animId) window.cancelAnimationFrame(animId);
        window.removeEventListener("resize", resizeCanvas);
        overlay.remove();
      }

      document.getElementById("pro-welcome-close").addEventListener("click", closeModal);
      overlay.addEventListener("click", function (e) {
        if (e.target === overlay) closeModal();
      });

      // Limpa ?pagamento=sucesso da URL para não repetir ao recarregar
      try {
        const cleanUrl = new URL(window.location.href);
        cleanUrl.searchParams.delete("pagamento");
        window.history.replaceState({}, "", cleanUrl.pathname + cleanUrl.search);
      } catch {
        // ignora
      }
    }

    function renderAccountView(mainEl) {
      const isPro = user.plan === "PRO";
      const currency = Utils.detectUserCurrency();
      const priceLabel = currency === "brl" ? "R$ 49,99 · Pix ou Cartão" : "US$ 15/mês";
      const pagamentoParam = Utils.getQueryParam("pagamento");
      const paymentBanner =
        pagamentoParam === "sucesso"
          ? '<div class="alert alert-success" style="margin-bottom:1rem">Pagamento confirmado! Bem-vindo ao VeloLanding Pro 🎉</div>'
          : pagamentoParam === "cancelado"
            ? '<div class="alert alert-info" style="margin-bottom:1rem">Checkout cancelado. Você continua no plano atual.</div>'
            : "";

      if (pagamentoParam === "sucesso") {
        showProWelcomeCelebration(user.name);
      }

      mainEl.innerHTML =
        '<div class="page-header">' +
        "<div><h1>Configurações da conta</h1><p>Gerencie seu plano, dados pessoais, nome do negócio ou altere sua senha de acesso.</p></div>" +
        "</div>" +
        paymentBanner +
        '<div class="settings-card form-stack" style="margin-bottom:1.25rem">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:1rem;flex-wrap:wrap">' +
        "<div>" +
        '<span class="badge ' +
        (isPro ? "badge-published" : "badge-draft") +
        '">' +
        (isPro ? "Plano Pro Ativo" : "Plano Grátis") +
        "</span>" +
        '<h2 style="font-size:1.1rem;color:var(--devup-navy);margin-top:0.5rem">' +
        (isPro ? "VeloLanding Pro" : "Faça upgrade para o VeloLanding Pro") +
        "</h2>" +
        '<p style="font-size:0.86rem;color:var(--devup-muted);margin-top:0.25rem">' +
        (isPro
          ? "Você tem páginas ilimitadas e remoção da marca no rodapé."
          : "No grátis você publica 1 página com o selo VeloLanding no rodapé. O Pro libera páginas ilimitadas e remove o selo.") +
        "</p></div>" +
        '<div style="display:flex;gap:0.65rem;flex-wrap:wrap">' +
        (isPro
          ? '<button type="button" id="btn-billing-portal" class="btn btn-outline">Gerenciar assinatura</button>'
          : '<button type="button" id="btn-upgrade-pro" class="btn btn-primary">' +
            (currency === "brl" ? "Virar Pro (" + priceLabel + ")" : "Assinar Pro (" + priceLabel + ")") +
            "</button>") +
        "</div></div>" +
        '<div id="billing-feedback"></div>' +
        "</div>" +
        '<form id="account-form" class="settings-card form-stack">' +
        '<div class="form-grid-2">' +
        '<div class="field"><label class="field-label" for="acc-name">Nome completo *</label><input id="acc-name" name="name" class="input" required value="' +
        Utils.escapeHtml(user.name) +
        '" /></div>' +
        '<div class="field"><label class="field-label" for="acc-email">E-mail *</label><input id="acc-email" name="email" type="email" class="input" required value="' +
        Utils.escapeHtml(user.email) +
        '" /></div>' +
        "</div>" +
        '<div class="form-grid-2">' +
        '<div class="field"><label class="field-label" for="acc-company">Nome do negócio</label><input id="acc-company" name="companyName" class="input" value="' +
        Utils.escapeHtml(user.companyName || "") +
        '" placeholder="Opcional" /></div>' +
        '<div class="field"><label class="field-label" for="acc-phone">Telefone / WhatsApp</label><input id="acc-phone" name="phone" class="input" value="' +
        Utils.escapeHtml(user.phone || "") +
        '" placeholder="(00) 90000-0000" /></div>' +
        "</div>" +
        '<hr style="border:none;border-top:1px solid var(--devup-border);margin:0.5rem 0" />' +
        '<p style="font-size:0.84rem;font-weight:700;color:var(--devup-navy)">Alterar senha (opcional)</p>' +
        '<div class="form-grid-2">' +
        '<div class="field"><label class="field-label" for="acc-cur-pass">Senha atual</label><input id="acc-cur-pass" name="currentPassword" type="password" class="input" placeholder="Preencha apenas se for alterar" /></div>' +
        '<div class="field"><label class="field-label" for="acc-new-pass">Nova senha</label><input id="acc-new-pass" name="newPassword" type="password" class="input" placeholder="Mínimo 8 caracteres" /></div>' +
        "</div>" +
        '<div id="account-feedback"></div>' +
        '<div><button type="submit" class="btn btn-primary">' +
        Icons.save("icon-sm") +
        " Salvar alterações</button></div>" +
        "</form>";

      const billingFb = document.getElementById("billing-feedback");
      async function handleCheckout(currency, btn) {
        if (billingFb) billingFb.innerHTML = "";
        btn.disabled = true;
        try {
          const url = await Store.startCheckout(currency);
          window.location.href = url;
        } catch (err) {
          if (billingFb) {
            billingFb.innerHTML =
              '<div class="alert alert-error">' + Utils.escapeHtml(err.message) + "</div>";
          }
          btn.disabled = false;
        }
      }

      const upPro = document.getElementById("btn-upgrade-pro");
      if (upPro) {
        upPro.addEventListener("click", function () {
          handleCheckout(currency, upPro);
        });
      }
      const portalBtn = document.getElementById("btn-billing-portal");
      if (portalBtn) {
        portalBtn.addEventListener("click", async function () {
          if (billingFb) billingFb.innerHTML = "";
          const originalText = portalBtn.textContent;
          portalBtn.disabled = true;
          portalBtn.textContent = "Abrindo portal...";
          try {
            const url = await Store.openBillingPortal();
            window.location.href = url;
          } catch (err) {
            const msg = err.message || "Erro ao abrir portal de assinatura.";
            Utils.showToast(msg, "error");
            if (billingFb) {
              billingFb.innerHTML =
                '<div class="alert alert-error">' + Utils.escapeHtml(msg) + "</div>";
            }
            portalBtn.disabled = false;
            portalBtn.textContent = originalText;
          }
        });
      }

      document.getElementById("account-form").addEventListener("submit", async function (e) {
        e.preventDefault();
        const fb = document.getElementById("account-feedback");
        fb.innerHTML = "";
        const fd = new FormData(e.target);
        try {
          user = await Store.updateProfile({
            name: fd.get("name"),
            email: fd.get("email"),
            companyName: fd.get("companyName"),
            phone: fd.get("phone"),
            currentPassword: fd.get("currentPassword"),
            newPassword: fd.get("newPassword"),
          });
          syncUserInfo();
          fb.innerHTML =
            '<div class="alert alert-success">Dados da conta atualizados com sucesso!</div>';
          e.target.querySelector('[name="currentPassword"]').value = "";
          e.target.querySelector('[name="newPassword"]').value = "";
        } catch (err) {
          fb.innerHTML =
            '<div class="alert alert-error">' + Utils.escapeHtml(err.message) + "</div>";
        }
      });
    }

    async function renderView() {
      syncUserInfo();
      setActiveNav();
      const mainEl = document.getElementById("dashboard-main");
      try {
        await updateUnreadBadges();
        if (activeView === "leads") {
          await renderLeadsView(mainEl);
        } else if (activeView === "account") {
          renderAccountView(mainEl);
        } else {
          await renderPagesView(mainEl);
        }
      } catch (err) {
        mainEl.innerHTML =
          '<div class="alert alert-error">' +
          Utils.escapeHtml(err.message || "Erro ao carregar dados do painel.") +
          "</div>";
      }
    }

    document.querySelectorAll("[data-nav-view]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        activeView = btn.getAttribute("data-nav-view");
        renderView();
      });
    });

    document.querySelectorAll("[data-logout]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        await Store.logoutUser();
        window.location.href = "index.html";
      });
    });

    renderView();
  });
})();

