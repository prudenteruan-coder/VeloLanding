/* ==========================================================================
   Dev Up — Lógica da Página Inicial Institucional (index.html)
   ========================================================================== */

(function () {
  document.addEventListener("DOMContentLoaded", async function () {
    const { Icons, renderLogo, TEMPLATES, Store, Renderer, Utils } = window.DevUp;

    // Renderizar logotipos (antes de aguardar a autenticacao, para a logo
    // aparecer imediatamente e mesmo se a sessao demorar ou falhar)
    document.querySelectorAll("[data-logo]").forEach(function (el) {
      el.innerHTML = renderLogo({
        variant: el.getAttribute("data-variant") || "dark",
        size: el.getAttribute("data-size") || "md",
        showSlogan: el.getAttribute("data-slogan") === "true",
      });
    });

    const user = await Store.getCurrentUser();

    // Ações do cabeçalho conforme autenticação
    const headerActions = document.getElementById("header-auth-actions");
    const mobileActions = document.getElementById("mobile-auth-actions");
    const heroPrimaryCta = document.getElementById("hero-primary-cta");
    const templatesTopCta = document.getElementById("templates-top-cta");

    if (user) {
      headerActions.innerHTML =
        '<a href="dashboard.html" class="btn btn-primary">Acessar painel ' +
        Icons.arrowRight("icon-sm") +
        "</a>";
      mobileActions.innerHTML =
        '<a href="dashboard.html" class="btn btn-primary btn-full">Acessar painel</a>';
      if (heroPrimaryCta) heroPrimaryCta.setAttribute("href", "criar.html");
      if (templatesTopCta) templatesTopCta.setAttribute("href", "criar.html");
    } else {
      headerActions.innerHTML =
        '<a href="entrar.html" class="btn btn-ghost">Entrar</a>' +
        '<a href="cadastro.html" class="btn btn-primary">Começar agora ' +
        Icons.arrowRight("icon-sm") +
        "</a>";
      mobileActions.innerHTML =
        '<a href="entrar.html" class="btn btn-outline btn-full">Entrar</a>' +
        '<a href="cadastro.html" class="btn btn-primary btn-full">Começar agora</a>';
    }

    // Menu mobile
    const menuBtn = document.getElementById("mobile-menu-btn");
    const drawer = document.getElementById("mobile-drawer");
    let menuOpen = false;
    function syncMenu() {
      drawer.classList.toggle("hidden", !menuOpen);
      menuBtn.setAttribute("aria-expanded", String(menuOpen));
      menuBtn.setAttribute("aria-label", menuOpen ? "Fechar menu" : "Abrir menu");
      menuBtn.innerHTML = menuOpen ? Icons.x() : Icons.menu();
    }
    syncMenu();
    menuBtn.addEventListener("click", function () {
      menuOpen = !menuOpen;
      syncMenu();
    });
    drawer.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        menuOpen = false;
        syncMenu();
      });
    });

    // Simulador interativo no Hero
    const DEMO_PRESETS = [
      {
        label: "Barbearia",
        name: "Barbearia Corte Fino",
        headline: "Seu visual no mais alto nível, sem espera.",
        cta: "Agendar pelo WhatsApp",
        color: "#087CFF",
        accent: "#00D9E8",
        slug: "barbearia-corte-fino",
      },
      {
        label: "Salão de Beleza",
        name: "Studio Bela Forma",
        headline: "Realce sua beleza natural com atendimento exclusivo.",
        cta: "Reservar horário",
        color: "#7C3AED",
        accent: "#EC4899",
        slug: "studio-bela-forma",
      },
      {
        label: "Manutenção",
        name: "EletroPro Reparos",
        headline: "Manutenção confiável com orçamento transparente.",
        cta: "Solicitar orçamento",
        color: "#06143B",
        accent: "#00D9E8",
        slug: "eletropro-reparos",
      },
    ];

    const presetsWrap = document.getElementById("hero-demo-presets");
    let activeDemo = 0;

    function renderHeroDemo() {
      const p = DEMO_PRESETS[activeDemo];
      document.getElementById("demo-url").textContent = "velolanding/p/" + p.slug;
      document.getElementById("demo-input-name").textContent = p.name;
      document.getElementById("demo-input-cta").textContent = p.cta;
      document.getElementById("demo-swatch-1").style.backgroundColor = p.color;
      document.getElementById("demo-swatch-2").style.backgroundColor = p.accent;

      document.getElementById("demo-preview-brand").textContent = p.name;
      const chip = document.getElementById("demo-preview-chip");
      chip.style.backgroundColor = p.color;
      const tag = document.getElementById("demo-preview-tag");
      tag.textContent = p.label;
      tag.style.backgroundColor = p.color + "1A";
      tag.style.color = p.color;
      document.getElementById("demo-preview-headline").textContent = p.headline;
      const ctaBtn = document.getElementById("demo-preview-cta");
      ctaBtn.style.backgroundColor = p.color;
      ctaBtn.innerHTML = Icons.whatsapp("icon-sm") + " " + Utils.escapeHtml(p.cta);

      presetsWrap.querySelectorAll(".preset-btn").forEach(function (btn, idx) {
        btn.classList.toggle("is-active", idx === activeDemo);
      });
    }

    presetsWrap.innerHTML =
      '<span class="mockup-presets-label">Simular segmento:</span>' +
      DEMO_PRESETS.map(function (p, idx) {
        return (
          '<button type="button" class="preset-btn ' +
          (idx === 0 ? "is-active" : "") +
          '" data-demo-idx="' +
          idx +
          '">' +
          Utils.escapeHtml(p.label) +
          "</button>"
        );
      }).join("");

    presetsWrap.addEventListener("click", function (e) {
      const btn = e.target.closest("[data-demo-idx]");
      if (!btn) return;
      activeDemo = Number(btn.getAttribute("data-demo-idx"));
      renderHeroDemo();
    });
    renderHeroDemo();

    // Renderizar seção de benefícios (8 diferenciais)
    const BENEFITS = [
      {
        icon: Icons.compass(),
        title: "Criação guiada",
        desc: "Responda perguntas simples sobre o seu negócio e avance etapa por etapa sem ficar perdido.",
      },
      {
        icon: Icons.code(),
        title: "Sem necessidade de programação",
        desc: "Esqueça HTML, CSS ou configurações técnicas complexas. Tudo acontece em formulários claros.",
      },
      {
        icon: Icons.layout(),
        title: "Modelos profissionais",
        desc: "Templates pensados para pequenos negócios locais, prestadores de serviços e autônomos.",
      },
      {
        icon: Icons.palette(),
        title: "Personalização simplificada",
        desc: "Altere textos, imagens, cores, botões e a ordem das seções visualizando tudo na hora.",
      },
      {
        icon: Icons.whatsapp(),
        title: "Integração com WhatsApp",
        desc: "Adicione botão direto com mensagem pronta para transformar visitantes em conversas reais.",
      },
      {
        icon: Icons.users(),
        title: "Formulários para captar clientes",
        desc: "Receba pedidos de orçamento e contatos organizados no painel seguro da sua conta.",
      },
      {
        icon: Icons.smartphone(),
        title: "Design responsivo",
        desc: "Sua página funciona com fluidez em celulares, tablets e computadores desde o primeiro clique.",
      },
      {
        icon: Icons.heart(),
        title: "Suporte humanizado",
        desc: "Linguagem acessível em português brasileiro pensada para quem quer focar no próprio negócio.",
      },
    ];

    document.getElementById("benefits-grid").innerHTML = BENEFITS.map(function (b) {
      return (
        '<article class="benefit-card">' +
        '<div class="benefit-icon">' +
        b.icon +
        "</div>" +
        "<h3>" +
        Utils.escapeHtml(b.title) +
        "</h3>" +
        "<p>" +
        Utils.escapeHtml(b.desc) +
        "</p>" +
        "</article>"
      );
    }).join("");

    // Renderizar seção de modelos (6 templates)
    const templatesGrid = document.getElementById("templates-grid");
    templatesGrid.innerHTML = TEMPLATES.map(function (tpl) {
      const targetHref = (user ? "criar.html?modelo=" : "cadastro.html?modelo=") + tpl.id;
      return (
        '<article class="template-card">' +
        '<div class="template-thumb">' +
        '<img src="' +
        Utils.escapeHtml(tpl.previewImage) +
        '" alt="' +
        Utils.escapeHtml("Pré-visualização do modelo " + tpl.name) +
        '" />' +
        '<span class="template-segment-tag">' +
        Utils.escapeHtml(tpl.segment) +
        "</span>" +
        "</div>" +
        '<div class="template-card-body">' +
        "<h3>" +
        Utils.escapeHtml(tpl.name) +
        "</h3>" +
        "<p>" +
        Utils.escapeHtml(tpl.description) +
        "</p>" +
        '<div class="template-card-actions">' +
        '<button type="button" class="btn btn-outline btn-sm" data-preview-tpl="' +
        tpl.id +
        '">' +
        Icons.eye("icon-sm") +
        " Visualizar modelo</button>" +
        '<a href="' +
        targetHref +
        '" class="btn btn-blue btn-sm">Usar modelo</a>' +
        "</div>" +
        "</div>" +
        "</article>"
      );
    }).join("");

    // Modal de pré-visualização real do modelo
    const modal = document.getElementById("template-preview-modal");
    const modalTitle = document.getElementById("modal-tpl-title");
    const modalSub = document.getElementById("modal-tpl-segment");
    const modalUseLink = document.getElementById("modal-tpl-use");
    const modalBody = document.getElementById("modal-tpl-body");
    const modalClose = document.getElementById("modal-tpl-close");

    function openTemplateModal(tplId) {
      const tpl = window.DevUp.getTemplateById(tplId);
      modalTitle.textContent = tpl.name;
      modalSub.textContent = "Segmento sugerido: " + tpl.segment;
      modalUseLink.setAttribute(
        "href",
        (user ? "criar.html?modelo=" : "cadastro.html?modelo=") + tpl.id
      );
      const fakePage = {
        name: tpl.defaultBusinessInfo.businessName,
        slug: "demo-" + tpl.id,
        templateId: tpl.id,
        businessInfo: tpl.defaultBusinessInfo,
        content: tpl.defaultContent,
        theme: tpl.defaultTheme,
      };
      modalBody.innerHTML = Renderer.renderLandingPageHTML(fakePage, { isPreview: true });
      Renderer.bindLandingPageEvents(modalBody, fakePage, { isPreview: true });
      modal.classList.remove("hidden");
      document.body.style.overflow = "hidden";
    }

    function closeTemplateModal() {
      modal.classList.add("hidden");
      document.body.style.overflow = "";
    }

    templatesGrid.addEventListener("click", function (e) {
      const btn = e.target.closest("[data-preview-tpl]");
      if (btn) openTemplateModal(btn.getAttribute("data-preview-tpl"));
    });
    modalClose.addEventListener("click", closeTemplateModal);
    modal.addEventListener("click", function (e) {
      if (e.target === modal) closeTemplateModal();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !modal.classList.contains("hidden")) closeTemplateModal();
    });

    // Formulário de contato institucional
    const contactForm = document.getElementById("institutional-contact-form");
    const contactFeedback = document.getElementById("institutional-contact-status");
    contactForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      contactFeedback.innerHTML = "";
      const fd = new FormData(contactForm);
      try {
        const res = await Store.submitPlatformContact({
          name: fd.get("name"),
          email: fd.get("email"),
          subject: fd.get("subject"),
          message: fd.get("message"),
          website_hp: fd.get("website_hp"),
        });
        contactFeedback.innerHTML =
          '<div class="alert alert-success">' + Utils.escapeHtml(res.message) + "</div>";
        contactForm.reset();
      } catch (err) {
        contactFeedback.innerHTML =
          '<div class="alert alert-error">' + Utils.escapeHtml(err.message) + "</div>";
      }
    });

    // Ano no rodapé
    const yearEl = document.getElementById("footer-year");
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());

    // Preço dinâmico e redirecionamento direto para o Stripe nos botões Pro
    const userCurrency = Utils.detectUserCurrency();
    const proAmountEl = document.getElementById("pro-pricing-amount");
    const proNoteEl = document.getElementById("pro-pricing-note");
    if (userCurrency === "usd") {
      if (proAmountEl) proAmountEl.innerHTML = "US$ 15<span>/mês</span>";
      if (proNoteEl) proNoteEl.textContent = "Pagamento seguro via Stripe. Cancele quando quiser.";
    }

    document.querySelectorAll("[data-pro-checkout]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        const originalText = btn.textContent;
        if (!user) {
          window.location.href = "cadastro.html?plano=pro";
          return;
        }
        if (user.plan === "PRO") {
          Utils.showToast("Você já tem o plano VeloLanding Pro ativo!", "success");
          window.location.href = "dashboard.html?aba=account";
          return;
        }
        btn.disabled = true;
        btn.textContent = "Abrindo pagamento seguro...";
        try {
          const checkoutUrl = await Store.startCheckout(userCurrency);
          window.location.href = checkoutUrl;
        } catch (err) {
          Utils.showToast(err.message || "Erro ao iniciar pagamento.", "error");
          btn.disabled = false;
          btn.textContent = originalText;
        }
      });
    });
  });
})();

