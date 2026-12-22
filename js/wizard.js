/* ==========================================================================
   Dev Up — Criador Guiado de Landing Pages em 5 Etapas (criar.html)
   ========================================================================== */

(function () {
  document.addEventListener("DOMContentLoaded", async function () {
    const {
      Icons,
      renderLogo,
      Store,
      Utils,
      TEMPLATES,
      BUSINESS_SEGMENTS,
      getRecommendedTemplateForSegment,
      cloneTemplateDefaults,
      Suggestions,
      Renderer,
    } = window.DevUp;

    const user = await Store.requireAuth();
    if (!user) return;

    document.querySelectorAll("[data-logo]").forEach(function (el) {
      el.innerHTML = renderLogo({ variant: "dark", size: "sm" });
    });

    const initialModelo = Utils.getQueryParam("modelo");
    const validInitial = TEMPLATES.some(function (t) {
      return t.id === initialModelo;
    })
      ? initialModelo
      : TEMPLATES[0].id;

    const defaults = cloneTemplateDefaults(validInitial);

    const state = {
      step: 1,
      device: "desktop",
      templateId: validInitial,
      pageName: user.companyName || "",
      slug: Utils.slugify(user.companyName || ""),
      businessInfo: Object.assign({}, defaults.businessInfo, {
        businessName: user.companyName || "",
        segment: initialModelo ? window.DevUp.getTemplateById(validInitial).segment : BUSINESS_SEGMENTS[0],
        description: "",
        mainService: "",
        targetAudience: "",
        city: "",
        phone: user.phone || "",
        whatsapp: user.phone || "",
        email: user.email || "",
        socialLinks: { instagram: "", facebook: "", linkedin: "", website: "" },
      }),
      content: defaults.content,
      theme: defaults.theme,
      suggestions: null,
      templateTouched: Boolean(initialModelo),
    };

    const STEP_LABELS = [
      "1. Seu negócio",
      "2. Modelo",
      "3. Personalizar",
      "4. Visualizar",
      "5. Publicar",
    ];

    function renderStepper() {
      const el = document.getElementById("wizard-stepper");
      el.innerHTML = STEP_LABELS.map(function (label, idx) {
        const num = idx + 1;
        const cls =
          num === state.step ? "is-active" : num < state.step ? "is-done" : "";
        return (
          '<button type="button" class="stepper-item ' +
          cls +
          '" data-jump-step="' +
          num +
          '">' +
          '<span class="stepper-num">' +
          (num < state.step ? "✓" : num) +
          "</span>" +
          '<span class="stepper-label">' +
          label +
          "</span>" +
          "</button>"
        );
      }).join("");

      el.querySelectorAll("[data-jump-step]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const target = Number(btn.getAttribute("data-jump-step"));
          if (target < state.step) {
            state.step = target;
            renderStep();
          }
        });
      });
    }

    function applyTemplate(tplId, keepBusinessInfo) {
      const cloned = cloneTemplateDefaults(tplId);
      state.templateId = tplId;
      state.theme = cloned.theme;
      state.content = cloned.content;
      if (!keepBusinessInfo) {
        state.businessInfo = cloned.businessInfo;
      }
      // Aplica sugestões automáticas iniciais com base no negócio informado
      const sug = Suggestions.generate(state.businessInfo);
      state.suggestions = sug;
      if (state.businessInfo.businessName) {
        state.content.heroTitle = sug.titles[0];
        state.content.heroSubtitle = sug.subtitles[0];
        state.content.aboutDescription = sug.descriptions[0];
        state.content.heroCtaText = sug.ctas[0];
        state.content.whatsappMessage = sug.whatsappMessage;
        if (state.businessInfo.mainService) {
          state.content.services = sug.services;
        }
      }
    }

    function renderStep1(root) {
      const b = state.businessInfo;
      root.innerHTML =
        '<div class="wizard-card">' +
        '<span class="section-kicker">Etapa 1 de 5</span>' +
        '<h1 style="font-size:1.45rem;color:var(--devup-navy);margin-top:0.25rem">Conte sobre o seu negócio</h1>' +
        '<p class="auth-subtitle">Usaremos essas informações para montar sua página e gerar sugestões automáticas de textos.</p>' +
        '<form id="step1-form" class="form-stack" style="margin-top:1.35rem">' +
        '<div class="form-grid-2">' +
        '<div class="field"><label class="field-label" for="w-bname">Nome do negócio *</label><input id="w-bname" name="businessName" class="input" required placeholder="Ex.: Barbearia Corte Fino" value="' +
        Utils.escapeHtml(b.businessName) +
        '" /></div>' +
        '<div class="field"><label class="field-label" for="w-seg">Segmento *</label><select id="w-seg" name="segment" class="select">' +
        BUSINESS_SEGMENTS.map(function (seg) {
          return (
            '<option value="' +
            Utils.escapeHtml(seg) +
            '" ' +
            (b.segment === seg ? "selected" : "") +
            ">" +
            Utils.escapeHtml(seg) +
            "</option>"
          );
        }).join("") +
        "</select></div>" +
        "</div>" +
        '<div class="field"><label class="field-label" for="w-desc">Descrição do negócio *</label><textarea id="w-desc" name="description" class="textarea" required placeholder="Conte em poucas linhas o que você faz e qual o seu diferencial...">' +
        Utils.escapeHtml(b.description) +
        "</textarea></div>" +
        '<div class="form-grid-2">' +
        '<div class="field"><label class="field-label" for="w-main">Principal serviço ou produto *</label><input id="w-main" name="mainService" class="input" required placeholder="Ex.: Corte masculino e barba na navalha" value="' +
        Utils.escapeHtml(b.mainService) +
        '" /></div>' +
        '<div class="field"><label class="field-label" for="w-aud">Público-alvo</label><input id="w-aud" name="targetAudience" class="input" placeholder="Ex.: Moradores da região, empresas, famílias" value="' +
        Utils.escapeHtml(b.targetAudience) +
        '" /></div>' +
        "</div>" +
        '<div class="form-grid-2">' +
        '<div class="field"><label class="field-label" for="w-city">Cidade (opcional)</label><input id="w-city" name="city" class="input" placeholder="Ex.: Curitiba - PR" value="' +
        Utils.escapeHtml(b.city) +
        '" /></div>' +
        '<div class="field"><label class="field-label" for="w-wa">Telefone ou WhatsApp</label><input id="w-wa" name="whatsapp" class="input" placeholder="(11) 99999-9999" value="' +
        Utils.escapeHtml(b.whatsapp) +
        '" /></div>' +
        "</div>" +
        '<div class="form-grid-2">' +
        '<div class="field"><label class="field-label" for="w-email">E-mail comercial</label><input id="w-email" name="email" type="email" class="input" placeholder="contato@seunegocio.com" value="' +
        Utils.escapeHtml(b.email) +
        '" /></div>' +
        '<div class="field"><label class="field-label" for="w-ig">Instagram</label><input id="w-ig" name="instagram" class="input" placeholder="@seunegocio ou URL" value="' +
        Utils.escapeHtml((b.socialLinks && b.socialLinks.instagram) || "") +
        '" /></div>' +
        "</div>" +
        '<div class="form-grid-2">' +
        '<div class="field"><label class="field-label" for="w-fb">Facebook (opcional)</label><input id="w-fb" name="facebook" class="input" placeholder="https://facebook.com/..." value="' +
        Utils.escapeHtml((b.socialLinks && b.socialLinks.facebook) || "") +
        '" /></div>' +
        '<div class="field"><label class="field-label" for="w-li">LinkedIn ou Site (opcional)</label><input id="w-li" name="linkedin" class="input" placeholder="https://..." value="' +
        Utils.escapeHtml((b.socialLinks && b.socialLinks.linkedin) || "") +
        '" /></div>' +
        "</div>" +
        '<div id="step1-err"></div>' +
        '<div class="wizard-footer">' +
        '<a href="dashboard.html" class="btn btn-outline">' +
        Icons.arrowLeft("icon-sm") +
        " Voltar ao painel</a>" +
        '<button type="submit" class="btn btn-primary">Continuar para modelos ' +
        Icons.arrowRight("icon-sm") +
        "</button>" +
        "</div>" +
        "</form></div>";

      document.getElementById("step1-form").addEventListener("submit", async function (e) {
        e.preventDefault();
        const fd = new FormData(e.target);
        const bName = String(fd.get("businessName") || "").trim();
        const desc = String(fd.get("description") || "").trim();
        const mainSrv = String(fd.get("mainService") || "").trim();
        const errBox = document.getElementById("step1-err");
        errBox.innerHTML = "";

        if (bName.length < 2) {
          errBox.innerHTML = '<div class="alert alert-error">Informe o nome do negócio.</div>';
          return;
        }
        if (desc.length < 10) {
          errBox.innerHTML =
            '<div class="alert alert-error">Escreva uma descrição com pelo menos 10 caracteres.</div>';
          return;
        }
        if (mainSrv.length < 2) {
          errBox.innerHTML =
            '<div class="alert alert-error">Informe o principal serviço ou produto.</div>';
          return;
        }

        state.businessInfo = {
          businessName: bName,
          segment: String(fd.get("segment") || BUSINESS_SEGMENTS[0]),
          description: desc,
          mainService: mainSrv,
          targetAudience: String(fd.get("targetAudience") || "").trim(),
          city: String(fd.get("city") || "").trim(),
          phone: String(fd.get("whatsapp") || "").trim(),
          whatsapp: String(fd.get("whatsapp") || "").trim(),
          email: String(fd.get("email") || "").trim(),
          socialLinks: {
            instagram: String(fd.get("instagram") || "").trim(),
            facebook: String(fd.get("facebook") || "").trim(),
            linkedin: String(fd.get("linkedin") || "").trim(),
            website: "",
          },
        };
        if (!state.pageName) state.pageName = bName;
        if (!state.slug) {
          try {
            state.slug = await Store.ensureUniqueSlug(bName);
          } catch {
            state.slug = Utils.slugify(bName);
          }
        }

        if (!state.templateTouched) {
          const rec = getRecommendedTemplateForSegment(state.businessInfo.segment);
          applyTemplate(rec, true);
        } else {
          state.suggestions = Suggestions.generate(state.businessInfo);
        }

        state.step = 2;
        renderStep();
      });
    }

    function renderStep2(root) {
      const recommended = getRecommendedTemplateForSegment(state.businessInfo.segment);
      root.innerHTML =
        '<div class="wizard-card">' +
        '<span class="section-kicker">Etapa 2 de 5</span>' +
        '<h1 style="font-size:1.45rem;color:var(--devup-navy);margin-top:0.25rem">Escolha um modelo visual</h1>' +
        '<p class="auth-subtitle">Todos os modelos são responsivos e 100% personalizáveis na próxima etapa.</p>' +
        '<div class="template-pick-grid">' +
        TEMPLATES.map(function (tpl) {
          const isSel = tpl.id === state.templateId;
          const isRec = tpl.id === recommended;
          return (
            '<article class="template-pick-card ' +
            (isSel ? "is-selected" : "") +
            '">' +
            '<img src="' +
            Utils.escapeHtml(tpl.previewImage) +
            '" alt="' +
            Utils.escapeHtml(tpl.name) +
            '" />' +
            '<div class="template-pick-body">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:0.4rem">' +
            '<strong style="font-size:0.96rem;color:var(--devup-navy)">' +
            Utils.escapeHtml(tpl.name) +
            "</strong>" +
            (isRec ? '<span class="badge badge-info">Recomendado</span>' : "") +
            "</div>" +
            '<p style="font-size:0.8rem;color:var(--devup-muted);flex:1">' +
            Utils.escapeHtml(tpl.description) +
            "</p>" +
            '<button type="button" class="btn ' +
            (isSel ? "btn-primary" : "btn-outline") +
            ' btn-sm btn-full" data-select-tpl="' +
            tpl.id +
            '">' +
            (isSel ? "✓ Modelo selecionado" : "Selecionar modelo") +
            "</button>" +
            "</div></article>"
          );
        }).join("") +
        "</div>" +
        '<div class="wizard-footer">' +
        '<button type="button" class="btn btn-outline" id="step2-back">' +
        Icons.arrowLeft("icon-sm") +
        " Voltar</button>" +
        '<button type="button" class="btn btn-primary" id="step2-next">Personalizar conteúdo ' +
        Icons.arrowRight("icon-sm") +
        "</button>" +
        "</div></div>";

      root.querySelectorAll("[data-select-tpl]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.templateTouched = true;
          applyTemplate(btn.getAttribute("data-select-tpl"), true);
          renderStep();
        });
      });

      document.getElementById("step2-back").addEventListener("click", function () {
        state.step = 1;
        renderStep();
      });
      document.getElementById("step2-next").addEventListener("click", function () {
        if (!state.suggestions) {
          applyTemplate(state.templateId, true);
        }
        state.step = 3;
        renderStep();
      });
    }

    function renderStep3(root) {
      const sug = state.suggestions || Suggestions.generate(state.businessInfo);
      state.suggestions = sug;
      const c = state.content;
      const th = state.theme;

      root.innerHTML =
        '<div class="wizard-card form-stack">' +
        "<div>" +
        '<span class="section-kicker">Etapa 3 de 5</span>' +
        '<h1 style="font-size:1.45rem;color:var(--devup-navy);margin-top:0.25rem">Personalize textos, cores e serviços</h1>' +
        '<p class="auth-subtitle">Clique em qualquer sugestão automática para aplicar na hora — tudo continua editável.</p>' +
        "</div>" +
        '<div class="suggestions-box">' +
        '<div style="display:flex;align-items:center;gap:0.45rem;font-size:0.84rem;font-weight:700;color:var(--devup-navy)">' +
        Icons.sparkles("icon-sm") +
        " Sugestões automáticas para " +
        Utils.escapeHtml(state.businessInfo.businessName || "seu negócio") +
        "</div>" +
        '<p style="font-size:0.75rem;color:var(--devup-muted);margin-top:0.25rem">Clique em um título sugerido:</p>' +
        '<div class="suggestion-chips">' +
        sug.titles
          .map(function (t, i) {
            return (
              '<button type="button" class="suggestion-chip" data-apply-title="' +
              i +
              '">' +
              Utils.escapeHtml(t) +
              "</button>"
            );
          })
          .join("") +
        "</div>" +
        '<p style="font-size:0.75rem;color:var(--devup-muted);margin-top:0.7rem">Chamadas para ação (botão):</p>' +
        '<div class="suggestion-chips">' +
        sug.ctas
          .map(function (cta, i) {
            return (
              '<button type="button" class="suggestion-chip" data-apply-cta="' +
              i +
              '">' +
              Utils.escapeHtml(cta) +
              "</button>"
            );
          })
          .join("") +
        "</div>" +
        "</div>" +
        '<div class="form-grid-2">' +
        '<div class="field"><label class="field-label" for="w-hero-title">Título principal *</label><input id="w-hero-title" class="input" value="' +
        Utils.escapeHtml(c.heroTitle) +
        '" /></div>' +
        '<div class="field"><label class="field-label" for="w-hero-cta">Texto do botão principal *</label><input id="w-hero-cta" class="input" value="' +
        Utils.escapeHtml(c.heroCtaText) +
        '" /></div>' +
        "</div>" +
        '<div class="field"><label class="field-label" for="w-hero-sub">Subtítulo de destaque</label><textarea id="w-hero-sub" class="textarea">' +
        Utils.escapeHtml(c.heroSubtitle) +
        "</textarea></div>" +
        '<div class="field"><label class="field-label" for="w-about-desc">Texto da seção "Sobre"</label><textarea id="w-about-desc" class="textarea">' +
        Utils.escapeHtml(c.aboutDescription) +
        "</textarea></div>" +
        '<div class="form-grid-2">' +
        '<div class="field"><label class="field-label">Imagem principal (opcional)</label>' +
        '<div class="image-upload-box">' +
        (c.heroImageUrl
          ? '<img src="' +
            Utils.escapeHtml(c.heroImageUrl) +
            '" class="image-thumb-preview" alt="Prévia" />'
          : "") +
        '<input type="file" id="w-hero-file" accept="image/png,image/jpeg,image/webp" class="input" />' +
        '<input type="url" id="w-hero-url" class="input" placeholder="Ou cole uma URL https://..." value="' +
        (c.heroImageUrl && !c.heroImageUrl.startsWith("data:") ? Utils.escapeHtml(c.heroImageUrl) : "") +
        '" />' +
        (c.heroImageUrl
          ? '<button type="button" id="w-clear-img" class="btn btn-danger-soft btn-sm">Remover imagem</button>'
          : "") +
        "</div></div>" +
        '<div class="field"><label class="field-label">Cores e estilo visual</label>' +
        '<div class="color-grid">' +
        '<label class="color-field"><input type="color" id="w-col-primary" value="' +
        Utils.escapeHtml(th.primaryColor) +
        '" /><span style="font-size:0.78rem;font-weight:600">Principal</span></label>' +
        '<label class="color-field"><input type="color" id="w-col-secondary" value="' +
        Utils.escapeHtml(th.secondaryColor) +
        '" /><span style="font-size:0.78rem;font-weight:600">Botões</span></label>' +
        '<label class="color-field"><input type="color" id="w-col-bg" value="' +
        Utils.escapeHtml(th.backgroundColor) +
        '" /><span style="font-size:0.78rem;font-weight:600">Fundo</span></label>' +
        '<label class="color-field"><input type="color" id="w-col-text" value="' +
        Utils.escapeHtml(th.textColor) +
        '" /><span style="font-size:0.78rem;font-weight:600">Texto</span></label>' +
        "</div>" +
        '<div class="form-grid-2" style="margin-top:0.65rem">' +
        '<select id="w-btn-style" class="select"><option value="rounded" ' +
        (th.buttonStyle === "rounded" ? "selected" : "") +
        '>Botões arredondados</option><option value="pill" ' +
        (th.buttonStyle === "pill" ? "selected" : "") +
        '>Botões pílula</option><option value="sharp" ' +
        (th.buttonStyle === "sharp" ? "selected" : "") +
        ">Botões retos</option></select>" +
        '<select id="w-font" class="select"><option value="poppins" ' +
        (th.fontFamily === "poppins" ? "selected" : "") +
        '>Fonte Poppins</option><option value="inter" ' +
        (th.fontFamily === "inter" ? "selected" : "") +
        ">Fonte Inter</option></select>" +
        "</div></div>" +
        "</div>" +
        '<div class="field"><label class="field-label">Serviços exibidos na página</label>' +
        '<div id="w-services-list" class="form-stack">' +
        c.services
          .map(function (srv, idx) {
            return (
              '<div class="service-editor-item">' +
              '<div class="form-grid-2">' +
              '<input class="input" data-srv-idx="' +
              idx +
              '" data-srv-field="title" placeholder="Nome do serviço" value="' +
              Utils.escapeHtml(srv.title) +
              '" />' +
              '<input class="input" data-srv-idx="' +
              idx +
              '" data-srv-field="price" placeholder="Preço (opcional)" value="' +
              Utils.escapeHtml(srv.price || "") +
              '" />' +
              "</div>" +
              '<input class="input" data-srv-idx="' +
              idx +
              '" data-srv-field="description" placeholder="Descrição breve" value="' +
              Utils.escapeHtml(srv.description || "") +
              '" />' +
              "</div>"
            );
          })
          .join("") +
        "</div>" +
        '<div style="margin-top:0.5rem"><button type="button" id="w-add-service" class="btn btn-outline btn-sm">' +
        Icons.plus("icon-sm") +
        " Adicionar serviço</button></div>" +
        "</div>" +
        '<div class="wizard-footer">' +
        '<button type="button" class="btn btn-outline" id="step3-back">' +
        Icons.arrowLeft("icon-sm") +
        " Voltar</button>" +
        '<button type="button" class="btn btn-primary" id="step3-next">Visualizar página ' +
        Icons.eye("icon-sm") +
        "</button>" +
        "</div></div>";

      // Listeners Etapa 3
      root.querySelectorAll("[data-apply-title]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const val = sug.titles[Number(btn.getAttribute("data-apply-title"))];
          state.content.heroTitle = val;
          document.getElementById("w-hero-title").value = val;
          Utils.showToast("Título aplicado!", "success");
        });
      });

      root.querySelectorAll("[data-apply-cta]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const val = sug.ctas[Number(btn.getAttribute("data-apply-cta"))];
          state.content.heroCtaText = val;
          document.getElementById("w-hero-cta").value = val;
          Utils.showToast("Texto do botão aplicado!", "success");
        });
      });

      function syncStep3Inputs() {
        state.content.heroTitle = document.getElementById("w-hero-title").value.trim() || state.content.heroTitle;
        state.content.heroCtaText = document.getElementById("w-hero-cta").value.trim() || "Entrar em contato";
        state.content.heroSubtitle = document.getElementById("w-hero-sub").value.trim();
        state.content.aboutDescription = document.getElementById("w-about-desc").value.trim();
        state.theme.primaryColor = document.getElementById("w-col-primary").value;
        state.theme.secondaryColor = document.getElementById("w-col-secondary").value;
        state.theme.backgroundColor = document.getElementById("w-col-bg").value;
        state.theme.textColor = document.getElementById("w-col-text").value;
        state.theme.buttonStyle = document.getElementById("w-btn-style").value;
        state.theme.fontFamily = document.getElementById("w-font").value;
        const urlVal = document.getElementById("w-hero-url").value.trim();
        if (urlVal) state.content.heroImageUrl = urlVal;
      }

      document.getElementById("w-hero-file").addEventListener("change", async function (e) {
        const file = e.target.files[0];
        if (!file) return;
        syncStep3Inputs();
        e.target.disabled = true;
        try {
          Utils.showToast("Enviando imagem...", "info");
          const uploaded = await Store.uploadPageImage(file, "hero");
          state.content.heroImageUrl = uploaded.url;
          Utils.showToast(
            uploaded.storage === "supabase"
              ? "Imagem enviada para a nuvem com sucesso!"
              : "Imagem carregada com sucesso!",
            "success"
          );
          renderStep();
        } catch (err) {
          Utils.showToast(err.message, "error");
        } finally {
          e.target.disabled = false;
        }
      });

      const clearImgBtn = document.getElementById("w-clear-img");
      if (clearImgBtn) {
        clearImgBtn.addEventListener("click", function () {
          syncStep3Inputs();
          state.content.heroImageUrl = "";
          renderStep();
        });
      }

      root.querySelectorAll("[data-srv-idx]").forEach(function (input) {
        input.addEventListener("input", function () {
          const i = Number(input.getAttribute("data-srv-idx"));
          const field = input.getAttribute("data-srv-field");
          state.content.services[i][field] = input.value;
        });
      });

      document.getElementById("w-add-service").addEventListener("click", function () {
        syncStep3Inputs();
        state.content.services.push({
          id: Utils.generateId("srv"),
          title: "Novo serviço",
          description: "Descreva este serviço para seus clientes.",
          price: "",
          highlight: "",
        });
        renderStep();
      });

      document.getElementById("step3-back").addEventListener("click", function () {
        syncStep3Inputs();
        state.step = 2;
        renderStep();
      });
      document.getElementById("step3-next").addEventListener("click", function () {
        syncStep3Inputs();
        state.step = 4;
        renderStep();
      });
    }

    function renderStep4(root) {
      const previewPage = {
        name: state.pageName || state.businessInfo.businessName,
        slug: state.slug || "minha-pagina",
        templateId: state.templateId,
        businessInfo: state.businessInfo,
        content: state.content,
        theme: state.theme,
      };

      root.innerHTML =
        '<div class="wizard-card form-stack">' +
        '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:1rem">' +
        "<div>" +
        '<span class="section-kicker">Etapa 4 de 5</span>' +
        '<h1 style="font-size:1.45rem;color:var(--devup-navy);margin-top:0.25rem">Pré-visualização real da sua página</h1>' +
        "</div>" +
        '<div class="device-switcher">' +
        '<button type="button" class="device-btn ' +
        (state.device === "desktop" ? "is-active" : "") +
        '" data-dev="desktop">' +
        Icons.monitor("icon-sm") +
        " Desktop</button>" +
        '<button type="button" class="device-btn ' +
        (state.device === "tablet" ? "is-active" : "") +
        '" data-dev="tablet">' +
        Icons.tablet("icon-sm") +
        " Tablet</button>" +
        '<button type="button" class="device-btn ' +
        (state.device === "mobile" ? "is-active" : "") +
        '" data-dev="mobile">' +
        Icons.smartphone("icon-sm") +
        " Celular</button>" +
        "</div></div>" +
        '<div class="preview-stage" style="background:#eef2f7;padding:1rem;border-radius:16px">' +
        '<div id="wizard-preview-frame" class="preview-frame preview-frame--' +
        state.device +
        '"></div>' +
        "</div>" +
        '<div class="wizard-footer">' +
        '<button type="button" class="btn btn-outline" id="step4-back">' +
        Icons.arrowLeft("icon-sm") +
        " Ajustar personalização</button>" +
        '<button type="button" class="btn btn-primary" id="step4-next">Ir para publicação ' +
        Icons.arrowRight("icon-sm") +
        "</button>" +
        "</div></div>";

      const frame = document.getElementById("wizard-preview-frame");
      frame.innerHTML = Renderer.renderLandingPageHTML(previewPage, { isPreview: true });
      Renderer.bindLandingPageEvents(frame, previewPage, { isPreview: true });

      root.querySelectorAll("[data-dev]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.device = btn.getAttribute("data-dev");
          renderStep();
        });
      });
      document.getElementById("step4-back").addEventListener("click", function () {
        state.step = 3;
        renderStep();
      });
      document.getElementById("step4-next").addEventListener("click", function () {
        state.step = 5;
        renderStep();
      });
    }

    async function renderStep5(root) {
      if (!state.pageName) state.pageName = state.businessInfo.businessName;
      if (!state.slug) {
        try {
          state.slug = await Store.ensureUniqueSlug(state.pageName);
        } catch {
          state.slug = Utils.slugify(state.pageName);
        }
      }

      root.innerHTML =
        '<div class="wizard-card form-stack" style="max-width:680px;margin-inline:auto">' +
        "<div>" +
        '<span class="section-kicker">Etapa 5 de 5</span>' +
        '<h1 style="font-size:1.45rem;color:var(--devup-navy);margin-top:0.25rem">Publique sua landing page</h1>' +
        '<p class="auth-subtitle">Escolha o nome de identificação e o endereço público da sua página. Você poderá editar tudo no Editor Visual depois.</p>' +
        "</div>" +
        '<div class="field"><label class="field-label" for="w-page-name">Nome da página no painel *</label><input id="w-page-name" class="input" value="' +
        Utils.escapeHtml(state.pageName) +
        '" /></div>' +
        '<div class="field"><label class="field-label" for="w-slug">Endereço público *</label>' +
        '<div class="slug-preview-row"><span class="slug-prefix">' +
        Utils.escapeHtml(window.location.protocol === "file:" ? "pagina.html?slug=" : window.location.host + "/p/") +
        '</span><input id="w-slug" class="input" value="' +
        Utils.escapeHtml(state.slug) +
        '" /></div>' +
        '<div id="slug-status-msg" style="margin-top:0.4rem"></div>' +
        "</div>" +
        '<div id="step5-err"></div>' +
        '<div class="wizard-footer">' +
        '<button type="button" class="btn btn-outline" id="step5-back">' +
        Icons.arrowLeft("icon-sm") +
        " Voltar</button>" +
        '<div style="display:flex;gap:0.65rem;flex-wrap:wrap">' +
        '<button type="button" class="btn btn-outline" id="btn-save-draft">Salvar rascunho</button>' +
        '<button type="button" class="btn btn-primary" id="btn-publish-now">' +
        Icons.check("icon-sm") +
        " Publicar página agora</button>" +
        "</div></div></div>";

      const slugInput = document.getElementById("w-slug");
      const statusEl = document.getElementById("slug-status-msg");

      let slugCheckSeq = 0;
      async function checkSlugUI() {
        const seq = ++slugCheckSeq;
        const clean = Utils.slugify(slugInput.value);
        state.slug = clean;
        try {
          const res = await Store.isSlugAvailable(clean);
          if (seq !== slugCheckSeq) return res;
          if (res.available) {
            statusEl.innerHTML =
              '<span style="font-size:0.78rem;font-weight:600;color:var(--devup-success)">✓ Endereço disponível: /p/' +
              Utils.escapeHtml(res.slug) +
              "</span>";
          } else {
            statusEl.innerHTML =
              '<span style="font-size:0.78rem;font-weight:600;color:var(--devup-danger)">' +
              Utils.escapeHtml(res.error) +
              (res.suggestedSlug
                ? ' — Sugestão: <button type="button" id="use-suggested-slug" style="border:none;background:none;color:var(--devup-blue);font-weight:700;text-decoration:underline;padding:0">' +
                  Utils.escapeHtml(res.suggestedSlug) +
                  "</button>"
                : "") +
              "</span>";
            const sugBtn = document.getElementById("use-suggested-slug");
            if (sugBtn) {
              sugBtn.addEventListener("click", function () {
                slugInput.value = res.suggestedSlug;
                checkSlugUI();
              });
            }
          }
          return res;
        } catch (err) {
          if (seq === slugCheckSeq) {
            statusEl.innerHTML =
              '<span style="font-size:0.78rem;font-weight:600;color:var(--devup-danger)">' +
              Utils.escapeHtml(err.message || "Erro ao verificar endereço.") +
              "</span>";
          }
          return { available: false, slug: clean, error: err.message || "Erro ao verificar endereço." };
        }
      }

      slugInput.addEventListener("input", checkSlugUI);
      checkSlugUI();

      async function finalize(status) {
        const errBox = document.getElementById("step5-err");
        errBox.innerHTML = "";
        state.pageName = document.getElementById("w-page-name").value.trim();
        const check = await checkSlugUI();
        if (!check.available) {
          errBox.innerHTML = '<div class="alert alert-error">' + Utils.escapeHtml(check.error) + "</div>";
          return;
        }
        try {
          const created = await Store.createPage({
            name: state.pageName,
            slug: check.slug,
            templateId: state.templateId,
            status,
            businessInfo: state.businessInfo,
            content: state.content,
            theme: state.theme,
          });
          window.location.href =
            "editor.html?id=" + encodeURIComponent(created.id) + "&criada=1";
        } catch (err) {
          errBox.innerHTML = '<div class="alert alert-error">' + Utils.escapeHtml(err.message) + "</div>";
        }
      }

      document.getElementById("step5-back").addEventListener("click", function () {
        state.step = 4;
        renderStep();
      });
      document.getElementById("btn-save-draft").addEventListener("click", function () {
        finalize("DRAFT");
      });
      document.getElementById("btn-publish-now").addEventListener("click", function () {
        finalize("PUBLISHED");
      });
    }

    function renderStep() {
      renderStepper();
      const root = document.getElementById("wizard-content");
      if (state.step === 1) renderStep1(root);
      else if (state.step === 2) renderStep2(root);
      else if (state.step === 3) renderStep3(root);
      else if (state.step === 4) renderStep4(root);
      else renderStep5(root);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    renderStep();
  });
})();

