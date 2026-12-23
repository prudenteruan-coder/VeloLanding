/* ==========================================================================
   VeloLanding — Renderizador Real das Landing Pages + Exportador de HTML Autônomo
   ========================================================================== */

(function () {
  window.DevUp = window.DevUp || {};

  function renderLandingPageHTML(page, opts) {
    const U = window.DevUp.Utils;
    const I = window.DevUp.Icons;
    const tpl = window.DevUp.getTemplateById(page.templateId);
    const variant = tpl.layoutVariant;
    const info = page.businessInfo || {};
    const content = page.content || {};
    const theme = page.theme || tpl.defaultTheme;
    const isDarkBg = U.isColorDark(theme.backgroundColor);

    const mutedColor = isDarkBg ? "rgba(255,255,255,0.75)" : "rgba(7,21,29,0.72)";
    const borderColor = isDarkBg ? "rgba(255,255,255,0.13)" : "rgba(6,20,59,0.11)";
    const fontFamily =
      theme.fontFamily === "poppins"
        ? "'Poppins', 'Inter', system-ui, sans-serif"
        : "'Inter', system-ui, sans-serif";
    const btnClass = "lp-btn lp-btn--" + (theme.buttonStyle || "rounded");

    const whatsappUrl = U.buildWhatsAppLink(info.whatsapp || info.phone, content.whatsappMessage);
    const heroImage = U.sanitizeImageUrl(content.heroImageUrl);
    const aboutImage = U.sanitizeImageUrl(content.aboutImageUrl);

    const socials = [
      {
        label: "Instagram",
        icon: I.instagram("icon-sm"),
        url: U.sanitizeUrl(
          info.socialLinks && info.socialLinks.instagram && info.socialLinks.instagram.trim().startsWith("@")
            ? "https://instagram.com/" + info.socialLinks.instagram.trim().slice(1)
            : info.socialLinks && info.socialLinks.instagram
        ),
      },
      {
        label: "Facebook",
        icon: I.facebook("icon-sm"),
        url: U.sanitizeUrl(info.socialLinks && info.socialLinks.facebook),
      },
      {
        label: "LinkedIn",
        icon: I.linkedin("icon-sm"),
        url: U.sanitizeUrl(info.socialLinks && info.socialLinks.linkedin),
      },
      {
        label: "Site",
        icon: I.globe("icon-sm"),
        url: U.sanitizeUrl(info.socialLinks && info.socialLinks.website),
      },
    ].filter(function (s) {
      return Boolean(s.url);
    });

    const defaultOrder = ["hero", "about", "services", "cta", "contact"];
    const order =
      Array.isArray(content.sectionOrder) && content.sectionOrder.length
        ? content.sectionOrder
        : defaultOrder;
    const hidden = Array.isArray(content.hiddenSections) ? content.hiddenSections : [];
    const visibleSections = order.filter(function (s) {
      return !hidden.includes(s);
    });

    const accentForText = isDarkBg ? theme.accentColor : theme.secondaryColor;

    function renderHero() {
      let heroBg = theme.backgroundColor;
      if (variant === "modern-gradient") {
        heroBg =
          "linear-gradient(135deg, " +
          theme.secondaryColor +
          " 0%, " +
          theme.primaryColor +
          " 65%, " +
          theme.accentColor +
          " 100%)";
      } else if (variant === "editorial-dark") {
        heroBg =
          "radial-gradient(circle at top right, " +
          theme.secondaryColor +
          "38, transparent 52%), " +
          theme.backgroundColor;
      } else if (variant === "warm-banner") {
        heroBg =
          "linear-gradient(180deg, " +
          theme.surfaceColor +
          " 0%, " +
          theme.backgroundColor +
          " 100%)";
      }

      const heroText = variant === "modern-gradient" ? "#FFFFFF" : theme.textColor;
      const heroMuted = variant === "modern-gradient" ? "rgba(255,255,255,0.88)" : mutedColor;
      const badgeStyle =
        variant === "modern-gradient"
          ? "background:rgba(255,255,255,0.16);color:#FFFFFF;border:1px solid rgba(255,255,255,0.3)"
          : "background:" +
            theme.secondaryColor +
            "1A;color:" +
            accentForText +
            ";border:1px solid " +
            theme.secondaryColor +
            "33";

      const primaryBtnBg = variant === "modern-gradient" ? "#06143B" : theme.secondaryColor;
      const primaryCta =
        content.showWhatsappButton && whatsappUrl
          ? '<a href="' +
            U.escapeHtml(whatsappUrl) +
            '" target="_blank" rel="noopener noreferrer" class="' +
            btnClass +
            '" style="background:' +
            primaryBtnBg +
            ';color:#FFFFFF">' +
            I.whatsapp("icon-sm") +
            " " +
            U.escapeHtml(content.heroCtaText || "Falar no WhatsApp") +
            "</a>"
          : '<a href="#lp-contato" class="' +
            btnClass +
            '" style="background:' +
            primaryBtnBg +
            ';color:#FFFFFF">' +
            U.escapeHtml(content.heroCtaText || "Entrar em contato") +
            " " +
            I.arrowRight("icon-sm") +
            "</a>";

      const secondaryCta = content.heroSecondaryCtaText
        ? '<a href="#lp-servicos" class="' +
          btnClass +
          '" style="border-color:' +
          (variant === "modern-gradient" ? "rgba(255,255,255,0.45)" : borderColor) +
          ";color:" +
          heroText +
          '">' +
          U.escapeHtml(content.heroSecondaryCtaText) +
          "</a>"
        : "";

      let rightCol = "";
      if (variant !== "elegant-soft") {
        if (heroImage) {
          rightCol =
            '<div class="lp-media-frame"><img src="' +
            U.escapeHtml(heroImage) +
            '" alt="' +
            U.escapeHtml("Imagem principal de " + (info.businessName || "negócio")) +
            '" /></div>';
        } else {
          const cardBg = variant === "modern-gradient" ? "rgba(255,255,255,0.12)" : theme.surfaceColor;
          const miniBg1 =
            variant === "modern-gradient" ? "rgba(6,20,59,0.28)" : theme.secondaryColor + "14";
          const miniBg2 =
            variant === "modern-gradient" ? "rgba(6,20,59,0.28)" : theme.accentColor + "1F";
          rightCol =
            '<div class="lp-hero-card" style="background:' +
            cardBg +
            '">' +
            '<div class="lp-hero-card-top">' +
            "<div>" +
            '<p style="font-size:0.72rem;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;opacity:0.75">' +
            U.escapeHtml(info.segment || "Negócio Local") +
            "</p>" +
            '<p style="margin-top:4px;font-size:1.1rem;font-weight:800">' +
            U.escapeHtml(info.businessName || "Seu Negócio") +
            "</p>" +
            "</div>" +
            '<div class="lp-hero-card-icon" style="background:' +
            theme.secondaryColor +
            '">' +
            I.shield() +
            "</div>" +
            "</div>" +
            '<p style="margin-top:0.9rem;font-size:0.88rem;opacity:0.88;line-height:1.6">' +
            U.escapeHtml(info.description || "") +
            "</p>" +
            '<div class="lp-hero-card-stats">' +
            '<div class="lp-mini-box" style="background:' +
            miniBg1 +
            '">' +
            '<p style="font-weight:600;opacity:0.75">Destaque</p>' +
            '<p style="margin-top:4px;font-weight:800">' +
            U.escapeHtml(info.mainService || "Atendimento profissional") +
            "</p>" +
            "</div>" +
            '<div class="lp-mini-box" style="background:' +
            miniBg2 +
            '">' +
            '<p style="font-weight:600;opacity:0.75">Atendimento</p>' +
            '<p style="margin-top:4px;font-weight:800">' +
            U.escapeHtml(info.city || "Rápido e personalizado") +
            "</p>" +
            "</div>" +
            "</div>" +
            "</div>";
        }
      }

      const centeredHeroImg =
        variant === "elegant-soft" && heroImage
          ? '<div class="lp-media-frame" style="margin-top:1.5rem"><img src="' +
            U.escapeHtml(heroImage) +
            '" alt="' +
            U.escapeHtml("Destaque de " + (info.businessName || "negócio")) +
            '" /></div>'
          : "";

      return (
        '<section id="lp-inicio" class="lp-hero" style="background:' +
        heroBg +
        ";color:" +
        heroText +
        '">' +
        '<div class="lp-container">' +
        '<div class="lp-hero-grid ' +
        (variant === "elegant-soft" ? "lp-hero-grid--centered" : "") +
        '">' +
        "<div>" +
        (content.heroBadge
          ? '<span class="lp-badge" style="' +
            badgeStyle +
            '">' +
            I.sparkles("icon-sm") +
            " " +
            U.escapeHtml(content.heroBadge) +
            "</span>"
          : "") +
        '<h1 class="lp-hero-title">' +
        U.escapeHtml(content.heroTitle || info.businessName || "Seu Negócio") +
        "</h1>" +
        (content.heroSubtitle
          ? '<p class="lp-hero-subtitle" style="color:' +
            heroMuted +
            '">' +
            U.escapeHtml(content.heroSubtitle) +
            "</p>"
          : "") +
        '<div class="lp-hero-actions">' +
        primaryCta +
        secondaryCta +
        "</div>" +
        (info.city
          ? '<p class="lp-city" style="color:' +
            heroMuted +
            '">' +
            I.mapPin("icon-sm") +
            " Atendendo em " +
            U.escapeHtml(info.city) +
            "</p>"
          : "") +
        "</div>" +
        rightCol +
        centeredHeroImg +
        "</div></div></section>"
      );
    }

    function renderAbout() {
      const highlights = (content.aboutHighlights || []).filter(Boolean);
      return (
        '<section id="lp-sobre" class="lp-section" style="background:' +
        theme.surfaceColor +
        ";color:" +
        theme.textColor +
        '">' +
        '<div class="lp-container">' +
        '<div class="lp-about-grid ' +
        (aboutImage ? "lp-about-grid--with-img" : "") +
        '">' +
        '<div style="max-width:740px">' +
        '<span class="lp-kicker" style="color:' +
        accentForText +
        '">Sobre ' +
        U.escapeHtml(info.businessName || "nós") +
        "</span>" +
        '<h2 class="lp-section-title">' +
        U.escapeHtml(content.aboutTitle || "Sobre nós") +
        "</h2>" +
        '<p style="margin-top:0.9rem;color:' +
        mutedColor +
        ';line-height:1.7">' +
        U.escapeHtml(content.aboutDescription || info.description || "") +
        "</p>" +
        (highlights.length
          ? '<ul class="lp-highlights">' +
            highlights
              .map(function (h) {
                return (
                  '<li class="lp-highlight-item" style="background:' +
                  theme.backgroundColor +
                  '">' +
                  '<span style="color:' +
                  theme.secondaryColor +
                  '">' +
                  I.check("icon-sm") +
                  "</span><span>" +
                  U.escapeHtml(h) +
                  "</span></li>"
                );
              })
              .join("") +
            "</ul>"
          : "") +
        "</div>" +
        (aboutImage
          ? '<div class="lp-media-frame"><img src="' +
            U.escapeHtml(aboutImage) +
            '" alt="' +
            U.escapeHtml("Sobre " + (info.businessName || "")) +
            '" /></div>'
          : "") +
        "</div></div></section>"
      );
    }

    function renderServices() {
      const services = content.services || [];
      return (
        '<section id="lp-servicos" class="lp-section" style="background:' +
        theme.backgroundColor +
        ";color:" +
        theme.textColor +
        '">' +
        '<div class="lp-container">' +
        '<div style="max-width:640px">' +
        '<span class="lp-kicker" style="color:' +
        accentForText +
        '">Soluções</span>' +
        '<h2 class="lp-section-title">' +
        U.escapeHtml(content.servicesTitle || "Nossos Serviços") +
        "</h2>" +
        (content.servicesSubtitle
          ? '<p style="margin-top:0.55rem;color:' +
            mutedColor +
            '">' +
            U.escapeHtml(content.servicesSubtitle) +
            "</p>"
          : "") +
        "</div>" +
        '<div class="lp-services-grid">' +
        services
          .map(function (srv) {
            return (
              '<article class="lp-service-card" style="background:' +
              theme.surfaceColor +
              '">' +
              "<div>" +
              '<div class="lp-service-head">' +
              '<h3 style="font-size:1.05rem;font-weight:700">' +
              U.escapeHtml(srv.title) +
              "</h3>" +
              (srv.highlight
                ? '<span class="lp-service-badge" style="background:' +
                  theme.secondaryColor +
                  '">' +
                  U.escapeHtml(srv.highlight) +
                  "</span>"
                : "") +
              "</div>" +
              '<p style="margin-top:0.65rem;font-size:0.88rem;color:' +
              mutedColor +
              '">' +
              U.escapeHtml(srv.description || "") +
              "</p>" +
              "</div>" +
              (srv.price
                ? '<div class="lp-service-price" style="color:' +
                  (isDarkBg ? theme.accentColor : theme.primaryColor) +
                  '">' +
                  U.escapeHtml(srv.price) +
                  "</div>"
                : "") +
              "</article>"
            );
          })
          .join("") +
        "</div></div></section>"
      );
    }

    function renderCta() {
      const ctaLink =
        content.showWhatsappButton && whatsappUrl
          ? '<a href="' +
            U.escapeHtml(whatsappUrl) +
            '" target="_blank" rel="noopener noreferrer" class="' +
            btnClass +
            '" style="background:#FFFFFF;color:' +
            theme.primaryColor +
            '">' +
            I.whatsapp("icon-sm") +
            " " +
            U.escapeHtml(content.ctaButtonText || "Chamar no WhatsApp") +
            "</a>"
          : '<a href="#lp-contato" class="' +
            btnClass +
            '" style="background:#FFFFFF;color:' +
            theme.primaryColor +
            '">' +
            U.escapeHtml(content.ctaButtonText || "Entrar em contato") +
            "</a>";

      return (
        '<section class="lp-section" style="padding-block:2.25rem;background:' +
        theme.backgroundColor +
        '">' +
        '<div class="lp-container">' +
        '<div class="lp-cta-box" style="background:linear-gradient(135deg, ' +
        theme.primaryColor +
        " 0%, " +
        theme.secondaryColor +
        ' 100%)">' +
        '<h2 style="font-size:clamp(1.45rem,3vw,2rem);font-weight:800">' +
        U.escapeHtml(content.ctaTitle || "Pronto para começar?") +
        "</h2>" +
        (content.ctaSubtitle
          ? '<p style="margin:0.75rem auto 0;max-width:580px;opacity:0.92;font-size:0.95rem">' +
            U.escapeHtml(content.ctaSubtitle) +
            "</p>"
          : "") +
        '<div style="margin-top:1.5rem">' +
        ctaLink +
        "</div>" +
        "</div></div></section>"
      );
    }

    function renderContact() {
      const formHtml = content.showContactForm
        ? '<form class="lp-form-card js-lp-lead-form" style="background:' +
          theme.backgroundColor +
          '">' +
          '<div class="hidden" aria-hidden="true"><label>Não preencha<input name="website_hp" tabindex="-1" autocomplete="off" /></label></div>' +
          '<div class="form-grid-2">' +
          '<div class="field"><label class="field-label" style="color:' +
          theme.textColor +
          '">Seu nome *</label><input name="name" type="text" required placeholder="Como podemos chamar você?" class="lp-input" style="background:' +
          theme.surfaceColor +
          ";color:" +
          theme.textColor +
          '" /></div>' +
          '<div class="field"><label class="field-label" style="color:' +
          theme.textColor +
          '">Seu e-mail *</label><input name="email" type="email" required placeholder="voce@exemplo.com" class="lp-input" style="background:' +
          theme.surfaceColor +
          ";color:" +
          theme.textColor +
          '" /></div>' +
          "</div>" +
          '<div class="field" style="margin-top:0.85rem"><label class="field-label" style="color:' +
          theme.textColor +
          '">Telefone ou WhatsApp (opcional)</label><input name="phone" type="tel" placeholder="(00) 90000-0000" class="lp-input" style="background:' +
          theme.surfaceColor +
          ";color:" +
          theme.textColor +
          '" /></div>' +
          '<div class="field" style="margin-top:0.85rem"><label class="field-label" style="color:' +
          theme.textColor +
          '">Mensagem *</label><textarea name="message" rows="4" required placeholder="Conte como podemos ajudar você..." class="lp-input" style="background:' +
          theme.surfaceColor +
          ";color:" +
          theme.textColor +
          '"></textarea></div>' +
          '<label style="display:flex;align-items:flex-start;gap:0.5rem;margin-top:0.85rem;font-size:0.78rem;color:' +
          mutedColor +
          '"><input type="checkbox" name="consent" checked required style="margin-top:3px" /><span>Concordo em enviar meus dados para receber o retorno deste atendimento (LGPD).</span></label>' +
          '<div class="js-lp-form-status" style="margin-top:0.8rem"></div>' +
          '<button type="submit" class="' +
          btnClass +
          '" style="margin-top:0.9rem;width:100%;background:' +
          theme.secondaryColor +
          ';color:#FFFFFF">' +
          I.send("icon-sm") +
          " Enviar mensagem</button>" +
          "</form>"
        : "";

      return (
        '<section id="lp-contato" class="lp-section" style="background:' +
        theme.surfaceColor +
        ";color:" +
        theme.textColor +
        '">' +
        '<div class="lp-container">' +
        '<div class="lp-contact-grid">' +
        "<div>" +
        '<span class="lp-kicker" style="color:' +
        accentForText +
        '">Contato</span>' +
        '<h2 class="lp-section-title">' +
        U.escapeHtml(content.contactTitle || "Fale conosco") +
        "</h2>" +
        (content.contactSubtitle
          ? '<p style="margin-top:0.65rem;color:' +
            mutedColor +
            '">' +
            U.escapeHtml(content.contactSubtitle) +
            "</p>"
          : "") +
        '<div class="lp-contact-list">' +
        (info.whatsapp || info.phone
          ? '<div class="lp-contact-row"><span style="color:' +
            theme.secondaryColor +
            '">' +
            I.phone("icon-sm") +
            "</span><span>" +
            U.escapeHtml(info.whatsapp || info.phone) +
            "</span></div>"
          : "") +
        (info.email
          ? '<div class="lp-contact-row"><span style="color:' +
            theme.secondaryColor +
            '">' +
            I.mail("icon-sm") +
            "</span><span>" +
            U.escapeHtml(info.email) +
            "</span></div>"
          : "") +
        (info.city
          ? '<div class="lp-contact-row"><span style="color:' +
            theme.secondaryColor +
            '">' +
            I.mapPin("icon-sm") +
            "</span><span>" +
            U.escapeHtml(info.city) +
            "</span></div>"
          : "") +
        "</div>" +
        (content.showWhatsappButton && whatsappUrl
          ? '<div style="margin-top:1.25rem"><a href="' +
            U.escapeHtml(whatsappUrl) +
            '" target="_blank" rel="noopener noreferrer" class="' +
            btnClass +
            '" style="background:#16A34A;color:#FFFFFF">' +
            I.whatsapp("icon-sm") +
            " Conversar pelo WhatsApp</a></div>"
          : "") +
        (socials.length
          ? '<div class="lp-socials">' +
            socials
              .map(function (s) {
                return (
                  '<a href="' +
                  U.escapeHtml(s.url) +
                  '" target="_blank" rel="noopener noreferrer" class="lp-social-btn" style="background:' +
                  theme.backgroundColor +
                  '">' +
                  s.icon +
                  " " +
                  U.escapeHtml(s.label) +
                  "</a>"
                );
              })
              .join("") +
            "</div>"
          : "") +
        "</div>" +
        "<div>" +
        formHtml +
        "</div>" +
        "</div></div></section>"
      );
    }

    const sectionMap = {
      hero: renderHero,
      about: renderAbout,
      services: renderServices,
      cta: renderCta,
      contact: renderContact,
    };

    const renderedSections = visibleSections
      .map(function (key) {
        return sectionMap[key] ? sectionMap[key]() : "";
      })
      .join("");

    const navLinks = [
      visibleSections.includes("about") ? '<a href="#lp-sobre">Sobre</a>' : "",
      visibleSections.includes("services") ? '<a href="#lp-servicos">Serviços</a>' : "",
      visibleSections.includes("contact") ? '<a href="#lp-contato">Contato</a>' : "",
    ].join("");

    const year = new Date().getFullYear();

    return (
      '<div class="lp-root" style="--lp-font:' +
      fontFamily +
      ";--lp-bg:" +
      theme.backgroundColor +
      ";--lp-text:" +
      theme.textColor +
      ";--lp-border:" +
      borderColor +
      '">' +
      '<header class="lp-header" style="background:' +
      theme.backgroundColor +
      'EE">' +
      '<div class="lp-container lp-header-inner">' +
      '<a href="#lp-inicio" class="lp-brand">' +
      U.escapeHtml(info.businessName || page.name || "Seu Negócio") +
      "</a>" +
      '<nav class="lp-nav">' +
      navLinks +
      (content.showWhatsappButton && whatsappUrl
        ? '<a href="' +
          U.escapeHtml(whatsappUrl) +
          '" target="_blank" rel="noopener noreferrer" class="lp-btn lp-btn--' +
          (theme.buttonStyle || "rounded") +
          '" style="padding:0.48rem 0.95rem;font-size:0.78rem;background:' +
          theme.secondaryColor +
          ';color:#FFFFFF">' +
          I.whatsapp("icon-sm") +
          " WhatsApp</a>"
        : "") +
      "</nav>" +
      "</div></header>" +
      "<main>" +
      renderedSections +
      "</main>" +
      '<footer class="lp-footer" style="background:' +
      theme.backgroundColor +
      ";color:" +
      mutedColor +
      '">' +
      '<div class="lp-container lp-footer-inner">' +
      "<p>© " +
      year +
      " " +
      U.escapeHtml(info.businessName || page.name) +
      ". " +
      U.escapeHtml(content.footerText || "Todos os direitos reservados.") +
      "</p>" +
      (content.hideBadge
        ? ""
        : '<p style="opacity:0.75">Criado com <strong>VeloLanding</strong></p>') +
      "</div></footer>" +
      "</div>"
    );
  }

  function bindLandingPageEvents(container, page, opts) {
    const isPreview = Boolean(opts && opts.isPreview);
    const form = container.querySelector(".js-lp-lead-form");
    if (!form) return;

    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      const statusBox = form.querySelector(".js-lp-form-status");
      if (isPreview) {
        if (page && page.status === "PUBLISHED" && page.slug) {
          const pubHref = window.DevUp.Utils.getPublicPageHref(page);
          statusBox.innerHTML =
            '<div class="alert alert-info">Você está na prévia do editor. Para testar o envio real de contatos, abra sua página pública: <a href="' +
            window.DevUp.Utils.escapeHtml(pubHref) +
            '" target="_blank" rel="noopener" style="text-decoration:underline;font-weight:700">Abrir página pública</a>.</div>';
        } else {
          statusBox.innerHTML =
            '<div class="alert alert-info">Modo de pré-visualização (rascunho): publique a página e acesse o link público para salvar contatos na aba <strong>Contatos</strong> do seu painel VeloLanding.</div>';
        }
        return;
      }

      const fd = new FormData(form);
      try {
        const res = await window.DevUp.Store.submitLead(page.slug, {
          name: fd.get("name"),
          email: fd.get("email"),
          phone: fd.get("phone"),
          message: fd.get("message"),
          consent: fd.get("consent") === "on",
          website_hp: fd.get("website_hp"),
        });
        statusBox.innerHTML =
          '<div class="alert alert-success">' +
          window.DevUp.Utils.escapeHtml(res.message) +
          "</div>";
        form.reset();
      } catch (err) {
        statusBox.innerHTML =
          '<div class="alert alert-error">' +
          window.DevUp.Utils.escapeHtml(err.message || "Erro ao enviar mensagem.") +
          "</div>";
      }
    });
  }

  function exportStandaloneHTML(page) {
    const U = window.DevUp.Utils;
    const bodyHtml = renderLandingPageHTML(page, { isPreview: false });
    const title = U.escapeHtml((page.businessInfo && page.businessInfo.businessName) || page.name || "Minha Página");
    const desc = U.escapeHtml((page.businessInfo && page.businessInfo.description) || "");

    const inlineCss =
      "*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;padding:0;line-height:1.55;-webkit-font-smoothing:antialiased}h1,h2,h3,p{margin:0}a{color:inherit;text-decoration:none}img{max-width:100%;display:block}.hidden{display:none!important}.icon{width:18px;height:18px;display:inline-block;vertical-align:middle;flex-shrink:0}.icon-sm{width:15px;height:15px}" +
      ".lp-root{width:100%;min-height:100vh;font-family:var(--lp-font,system-ui,sans-serif);background:var(--lp-bg);color:var(--lp-text)}" +
      ".lp-container{width:100%;max-width:1120px;margin:0 auto;padding:0 1.25rem}" +
      ".lp-header{position:sticky;top:0;z-index:20;backdrop-filter:blur(10px);border-bottom:1px solid var(--lp-border);padding:.85rem 0}" +
      ".lp-header-inner{display:flex;align-items:center;justify-content:space-between;gap:1rem;flex-wrap:wrap}" +
      ".lp-brand{font-weight:800;font-size:1.1rem}.lp-nav{display:flex;align-items:center;gap:1.15rem;font-size:.86rem;font-weight:600;flex-wrap:wrap}" +
      ".lp-btn{display:inline-flex;align-items:center;justify-content:center;gap:.5rem;padding:.82rem 1.45rem;font-size:.88rem;font-weight:700;border:1px solid transparent;cursor:pointer;transition:.15s}" +
      ".lp-btn:hover{opacity:.92;transform:translateY(-1px)}.lp-btn--rounded{border-radius:12px}.lp-btn--pill{border-radius:999px}.lp-btn--sharp{border-radius:6px}" +
      ".lp-section{padding:3.75rem 0}.lp-hero{padding:4rem 0 4.25rem}.lp-hero-grid{display:grid;gap:2.25rem;align-items:center}" +
      "@media(min-width:768px){.lp-hero-grid{grid-template-columns:7fr 5fr}.lp-hero-grid--centered{grid-template-columns:1fr;text-align:center;max-width:780px;margin:0 auto}.lp-about-grid--with-img{grid-template-columns:7fr 5fr}}" +
      ".lp-badge{display:inline-flex;align-items:center;gap:.45rem;padding:.36rem .9rem;border-radius:999px;font-size:.75rem;font-weight:700;margin-bottom:1.15rem}" +
      ".lp-hero-title{font-size:clamp(1.9rem,4vw,2.95rem);font-weight:800;line-height:1.14}.lp-hero-subtitle{margin-top:1.1rem;font-size:1.02rem;line-height:1.65}" +
      ".lp-hero-actions{margin-top:1.7rem;display:flex;flex-wrap:wrap;gap:.75rem}.lp-hero-grid--centered .lp-hero-actions{justify-content:center}" +
      ".lp-city{margin-top:1.3rem;display:inline-flex;align-items:center;gap:.4rem;font-size:.78rem;font-weight:600}" +
      ".lp-hero-card{border-radius:18px;border:1px solid var(--lp-border);padding:1.45rem;box-shadow:0 18px 36px rgba(0,0,0,.14)}" +
      ".lp-hero-card-top{display:flex;align-items:center;justify-content:space-between;gap:.75rem;padding-bottom:.95rem;border-bottom:1px solid var(--lp-border)}" +
      ".lp-hero-card-icon{width:42px;height:42px;border-radius:12px;display:flex;align-items:center;justify-content:center;color:#fff;flex-shrink:0}" +
      ".lp-hero-card-stats{margin-top:1.15rem;display:grid;grid-template-columns:1fr 1fr;gap:.7rem}.lp-mini-box{border-radius:12px;padding:.72rem;font-size:.76rem}" +
      ".lp-media-frame{border-radius:18px;overflow:hidden;border:1px solid var(--lp-border)}.lp-media-frame img{width:100%;height:300px;object-fit:cover}" +
      ".lp-about-grid{display:grid;gap:2rem;align-items:center}.lp-kicker{display:inline-block;font-size:.74rem;font-weight:800;text-transform:uppercase;letter-spacing:.1em}" +
      ".lp-section-title{margin-top:.4rem;font-size:clamp(1.5rem,2.8vw,2rem);font-weight:800;line-height:1.2}" +
      ".lp-highlights{list-style:none;margin:1.4rem 0 0;padding:0;display:grid;gap:.75rem}@media(min-width:640px){.lp-highlights{grid-template-columns:1fr 1fr}.form-grid-2{grid-template-columns:1fr 1fr}.lp-services-grid{grid-template-columns:repeat(2,1fr)}}" +
      ".lp-highlight-item{display:flex;align-items:flex-start;gap:.55rem;padding:.85rem;border-radius:12px;border:1px solid var(--lp-border);font-size:.86rem;font-weight:600}" +
      ".lp-services-grid{margin-top:2rem;display:grid;gap:1.2rem}@media(min-width:960px){.lp-services-grid{grid-template-columns:repeat(3,1fr)}.lp-contact-grid{grid-template-columns:5fr 7fr}}" +
      ".lp-service-card{border-radius:16px;border:1px solid var(--lp-border);padding:1.35rem;display:flex;flex-direction:column;justify-content:space-between}" +
      ".lp-service-head{display:flex;align-items:flex-start;justify-content:space-between;gap:.6rem}.lp-service-badge{padding:.22rem .6rem;border-radius:999px;font-size:.68rem;font-weight:700;color:#fff;flex-shrink:0}" +
      ".lp-service-price{margin-top:1.15rem;padding-top:.85rem;border-top:1px solid var(--lp-border);font-weight:800;font-size:.9rem}" +
      ".lp-cta-box{border-radius:24px;padding:2.75rem 1.75rem;text-align:center;color:#fff}.lp-contact-grid{display:grid;gap:2rem}" +
      ".lp-contact-list{margin-top:1.35rem;display:flex;flex-direction:column;gap:.7rem;font-size:.9rem}.lp-contact-row{display:flex;align-items:center;gap:.65rem}" +
      ".lp-socials{margin-top:1.35rem;display:flex;flex-wrap:wrap;gap:.5rem}.lp-social-btn{display:inline-flex;align-items:center;gap:.4rem;padding:.48rem .8rem;border-radius:10px;border:1px solid var(--lp-border);font-size:.78rem;font-weight:600}" +
      ".lp-form-card{border-radius:18px;border:1px solid var(--lp-border);padding:1.5rem}.form-grid-2{display:grid;gap:.85rem}.field{display:flex;flex-direction:column;gap:.35rem}.field-label{font-size:.78rem;font-weight:600}" +
      ".lp-input{width:100%;padding:.68rem .85rem;border-radius:10px;border:1px solid var(--lp-border);font-size:.88rem;font-family:inherit}" +
      ".lp-footer{border-top:1px solid var(--lp-border);padding:1.65rem 0;font-size:.8rem}.lp-footer-inner{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:.75rem}" +
      ".alert-success{background:#ecfdf5;color:#065f46;border:1px solid #a7f3d0;padding:.75rem 1rem;border-radius:10px;font-size:.84rem}";

    const fullHtml =
      '<!DOCTYPE html>\n<html lang="pt-BR">\n<head>\n<meta charset="UTF-8" />\n<meta name="viewport" content="width=device-width, initial-scale=1.0" />\n<title>' +
      title +
      '</title>\n<meta name="description" content="' +
      desc +
      '" />\n<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Poppins:wght@600;700;800&display=swap" rel="stylesheet">\n<style>' +
      inlineCss +
      "</style>\n</head>\n<body>\n" +
      bodyHtml +
      "\n<script>\n" +
      "document.querySelectorAll('.js-lp-lead-form').forEach(function(form){form.addEventListener('submit',function(e){e.preventDefault();var box=form.querySelector('.js-lp-form-status');if(box){box.innerHTML='<div class=\"alert-success\">Obrigado! Sua mensagem foi registrada. Para resposta imediata, utilize nosso WhatsApp.</div>';}form.reset();});});\n" +
      "</script>\n</body>\n</html>";

    const blob = new Blob([fullHtml], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = (page.slug || "landing-page") + ".html";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
  }

  window.DevUp.Renderer = {
    renderLandingPageHTML,
    bindLandingPageEvents,
    exportStandaloneHTML,
  };
})();

