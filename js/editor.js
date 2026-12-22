/* ==========================================================================
   Dev Up — Editor Visual em Duas Áreas (editor.html)
   Painel esquerdo em abas + Pré-visualização ao vivo Desktop / Tablet / Celular
   ========================================================================== */

(function () {
  document.addEventListener("DOMContentLoaded", async function () {
    const {
      Icons,
      Store,
      Utils,
      TEMPLATES,
      BUSINESS_SEGMENTS,
      Suggestions,
      Renderer,
      cloneTemplateDefaults,
    } = window.DevUp;

    const user = await Store.requireAuth();
    if (!user) return;

    const pageId = Utils.getQueryParam("id");
    let page = pageId ? await Store.getPageById(pageId) : null;
    if (!page) {
      Utils.showToast("Página não encontrada.", "error");
      window.location.href = "dashboard.html";
      return;
    }

    if (Utils.getQueryParam("criada") === "1") {
      Utils.showToast("Página criada com sucesso! Você já pode ajustar detalhes ou compartilhar.", "success");
    }

    let activeTab = "texts";
    let device = "desktop";
    let hasUnsaved = false;

    const SECTION_NAMES = {
      hero: "Capa principal (Hero)",
      about: "Sobre o negócio",
      services: "Serviços / Produtos",
      cta: "Chamada para ação",
      contact: "Contato e formulário",
    };

    const TABS = [
      { id: "texts", label: "Textos" },
      { id: "services", label: "Serviços" },
      { id: "images", label: "Imagens" },
      { id: "colors", label: "Cores" },
      { id: "sections", label: "Seções" },
      { id: "contact", label: "Contato" },
      { id: "publish", label: "Publicação" },
    ];

    function markDirty() {
      hasUnsaved = true;
      syncTopbar();
      renderLivePreview();
    }

    function syncTopbar() {
      document.getElementById("ed-page-title").textContent = page.name;
      const statusBadge = document.getElementById("ed-status-badge");
      const isPub = page.status === "PUBLISHED";
      statusBadge.className = "badge " + (isPub ? "badge-published" : "badge-draft");
      statusBadge.textContent = isPub ? "Publicada" : "Rascunho";

      const dirtyEl = document.getElementById("ed-dirty-pill");
      dirtyEl.className = hasUnsaved ? "editor-unsaved-pill" : "editor-saved-pill";
      dirtyEl.textContent = hasUnsaved ? "Alterações não salvas" : "Tudo salvo";

      const pubBtn = document.getElementById("ed-publish-btn");
      pubBtn.textContent = isPub ? "Retirar do ar" : "Publicar página";

      const viewLink = document.getElementById("ed-view-link");
      viewLink.setAttribute("href", Utils.getPublicPageHref(page));
      document.getElementById("ed-preview-url").textContent =
        isPub ? "/p/" + page.slug : "Rascunho: /p/" + page.slug;
    }

    async function saveChanges(nextStatus) {
      try {
        page = await Store.updatePage(page.id, {
          name: page.name,
          slug: page.slug,
          templateId: page.templateId,
          status: nextStatus || page.status,
          businessInfo: page.businessInfo,
          content: page.content,
          theme: page.theme,
        });
        hasUnsaved = false;
        syncTopbar();
        Utils.showToast(
          nextStatus === "PUBLISHED"
            ? "Página salva e publicada!"
            : nextStatus === "DRAFT"
              ? "Página retirada do ar e salva como rascunho."
              : "Alterações salvas com sucesso!",
          "success"
        );
      } catch (err) {
        Utils.showToast(err.message || "Erro ao salvar.", "error");
      }
    }

    function renderLivePreview() {
      const frame = document.getElementById("ed-preview-frame");
      frame.className = "preview-frame preview-frame--" + device;
      frame.innerHTML = Renderer.renderLandingPageHTML(page, { isPreview: true });
      Renderer.bindLandingPageEvents(frame, page, { isPreview: true });
    }

    function renderTabs() {
      const tabsEl = document.getElementById("ed-tabs");
      tabsEl.innerHTML = TABS.map(function (t) {
        return (
          '<button type="button" class="editor-tab ' +
          (t.id === activeTab ? "is-active" : "") +
          '" data-tab="' +
          t.id +
          '">' +
          t.label +
          "</button>"
        );
      }).join("");

      tabsEl.querySelectorAll("[data-tab]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          activeTab = btn.getAttribute("data-tab");
          renderTabs();
          renderPanel();
        });
      });
    }

    function renderPanel() {
      const panel = document.getElementById("ed-panel");
      const c = page.content;
      const b = page.businessInfo;
      const th = page.theme;

      if (activeTab === "texts") {
        const sug = Suggestions.generate(b);
        panel.innerHTML =
          '<div class="suggestions-box">' +
          '<div style="font-size:0.78rem;font-weight:700;color:var(--devup-navy)">' +
          Icons.sparkles("icon-sm") +
          " Sugestões rápidas de texto</div>" +
          '<div class="suggestion-chips">' +
          sug.titles
            .slice(0, 2)
            .map(function (t, i) {
              return (
                '<button type="button" class="suggestion-chip" data-sug-title="' +
                i +
                '">' +
                Utils.escapeHtml(t) +
                "</button>"
              );
            })
            .join("") +
          "</div>" +
          '<div class="suggestion-chips">' +
          sug.ctas
            .map(function (cta, i) {
              return (
                '<button type="button" class="suggestion-chip" data-sug-cta="' +
                i +
                '">Botão: ' +
                Utils.escapeHtml(cta) +
                "</button>"
              );
            })
            .join("") +
          "</div></div>" +
          '<div class="field"><label class="field-label">Selo acima do título</label><input class="input" data-c="heroBadge" value="' +
          Utils.escapeHtml(c.heroBadge || "") +
          '" /></div>' +
          '<div class="field"><label class="field-label">Título principal</label><input class="input" data-c="heroTitle" value="' +
          Utils.escapeHtml(c.heroTitle || "") +
          '" /></div>' +
          '<div class="field"><label class="field-label">Subtítulo</label><textarea class="textarea" data-c="heroSubtitle">' +
          Utils.escapeHtml(c.heroSubtitle || "") +
          "</textarea></div>" +
          '<div class="form-grid-2">' +
          '<div class="field"><label class="field-label">Botão principal</label><input class="input" data-c="heroCtaText" value="' +
          Utils.escapeHtml(c.heroCtaText || "") +
          '" /></div>' +
          '<div class="field"><label class="field-label">Botão secundário</label><input class="input" data-c="heroSecondaryCtaText" value="' +
          Utils.escapeHtml(c.heroSecondaryCtaText || "") +
          '" /></div>' +
          "</div>" +
          '<div class="field"><label class="field-label">Título "Sobre nós"</label><input class="input" data-c="aboutTitle" value="' +
          Utils.escapeHtml(c.aboutTitle || "") +
          '" /></div>' +
          '<div class="field"><label class="field-label">Descrição "Sobre nós"</label><textarea class="textarea" data-c="aboutDescription">' +
          Utils.escapeHtml(c.aboutDescription || "") +
          "</textarea></div>" +
          '<div class="field"><label class="field-label">Diferenciais (um por linha)</label><textarea class="textarea" id="ed-highlights">' +
          Utils.escapeHtml((c.aboutHighlights || []).join("\n")) +
          "</textarea></div>" +
          '<div class="field"><label class="field-label">Título da chamada final (CTA)</label><input class="input" data-c="ctaTitle" value="' +
          Utils.escapeHtml(c.ctaTitle || "") +
          '" /></div>' +
          '<div class="field"><label class="field-label">Subtítulo da chamada final</label><input class="input" data-c="ctaSubtitle" value="' +
          Utils.escapeHtml(c.ctaSubtitle || "") +
          '" /></div>' +
          '<div class="field"><label class="field-label">Texto do botão da chamada final</label><input class="input" data-c="ctaButtonText" value="' +
          Utils.escapeHtml(c.ctaButtonText || "") +
          '" /></div>' +
          '<div class="field"><label class="field-label">Texto do rodapé</label><input class="input" data-c="footerText" value="' +
          Utils.escapeHtml(c.footerText || "") +
          '" /></div>';

        panel.querySelectorAll("[data-c]").forEach(function (inp) {
          inp.addEventListener("input", function () {
            page.content[inp.getAttribute("data-c")] = inp.value;
            markDirty();
          });
        });

        document.getElementById("ed-highlights").addEventListener("input", function (e) {
          page.content.aboutHighlights = e.target.value
            .split("\n")
            .map(function (s) {
              return s.trim();
            })
            .filter(Boolean);
          markDirty();
        });

        panel.querySelectorAll("[data-sug-title]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            page.content.heroTitle = sug.titles[Number(btn.getAttribute("data-sug-title"))];
            markDirty();
            renderPanel();
          });
        });

        panel.querySelectorAll("[data-sug-cta]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            page.content.heroCtaText = sug.ctas[Number(btn.getAttribute("data-sug-cta"))];
            markDirty();
            renderPanel();
          });
        });
      } else if (activeTab === "services") {
        panel.innerHTML =
          '<div class="field"><label class="field-label">Título da seção</label><input class="input" data-c="servicesTitle" value="' +
          Utils.escapeHtml(c.servicesTitle || "") +
          '" /></div>' +
          '<div class="field"><label class="field-label">Subtítulo da seção</label><input class="input" data-c="servicesSubtitle" value="' +
          Utils.escapeHtml(c.servicesSubtitle || "") +
          '" /></div>' +
          (c.services || [])
            .map(function (srv, idx) {
              return (
                '<div class="service-editor-item">' +
                '<div style="display:flex;justify-content:space-between;align-items:center">' +
                '<strong style="font-size:0.8rem;color:var(--devup-navy)">Serviço #' +
                (idx + 1) +
                "</strong>" +
                '<button type="button" class="btn btn-danger-soft btn-sm" data-del-srv="' +
                idx +
                '">' +
                Icons.trash("icon-sm") +
                "</button>" +
                "</div>" +
                '<input class="input" placeholder="Nome" data-srv-i="' +
                idx +
                '" data-srv-k="title" value="' +
                Utils.escapeHtml(srv.title || "") +
                '" />' +
                '<textarea class="textarea" style="min-height:64px" placeholder="Descrição" data-srv-i="' +
                idx +
                '" data-srv-k="description">' +
                Utils.escapeHtml(srv.description || "") +
                "</textarea>" +
                '<div class="form-grid-2">' +
                '<input class="input" placeholder="Preço (ex.: R$ 50)" data-srv-i="' +
                idx +
                '" data-srv-k="price" value="' +
                Utils.escapeHtml(srv.price || "") +
                '" />' +
                '<input class="input" placeholder="Selo (ex.: Mais pedido)" data-srv-i="' +
                idx +
                '" data-srv-k="highlight" value="' +
                Utils.escapeHtml(srv.highlight || "") +
                '" />' +
                "</div></div>"
              );
            })
            .join("") +
          '<button type="button" id="ed-add-srv" class="btn btn-outline btn-full">' +
          Icons.plus("icon-sm") +
          " Adicionar serviço</button>";

        panel.querySelectorAll("[data-c]").forEach(function (inp) {
          inp.addEventListener("input", function () {
            page.content[inp.getAttribute("data-c")] = inp.value;
            markDirty();
          });
        });

        panel.querySelectorAll("[data-srv-i]").forEach(function (inp) {
          inp.addEventListener("input", function () {
            const idx = Number(inp.getAttribute("data-srv-i"));
            page.content.services[idx][inp.getAttribute("data-srv-k")] = inp.value;
            markDirty();
          });
        });

        panel.querySelectorAll("[data-del-srv]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            page.content.services.splice(Number(btn.getAttribute("data-del-srv")), 1);
            markDirty();
            renderPanel();
          });
        });

        document.getElementById("ed-add-srv").addEventListener("click", function () {
          page.content.services.push({
            id: Utils.generateId("srv"),
            title: "Novo serviço",
            description: "Descreva os benefícios deste serviço.",
            price: "",
            highlight: "",
          });
          markDirty();
          renderPanel();
        });
      } else if (activeTab === "images") {
        panel.innerHTML =
          '<div class="field"><label class="field-label">Imagem principal (Capa / Hero)</label>' +
          '<div class="image-upload-box">' +
          (c.heroImageUrl
            ? '<img src="' + Utils.escapeHtml(c.heroImageUrl) + '" class="image-thumb-preview" alt="Hero" />'
            : '<p class="field-hint">Sem imagem enviada — exibindo o card de apresentação do negócio.</p>') +
          '<input type="file" accept="image/png,image/jpeg,image/webp" class="input" data-img-upload="heroImageUrl" />' +
          '<input type="url" class="input" placeholder="Ou cole uma URL https://..." data-img-url="heroImageUrl" value="' +
          (c.heroImageUrl && !c.heroImageUrl.startsWith("data:") ? Utils.escapeHtml(c.heroImageUrl) : "") +
          '" />' +
          (c.heroImageUrl
            ? '<button type="button" class="btn btn-danger-soft btn-sm" data-img-clear="heroImageUrl">Remover imagem</button>'
            : "") +
          "</div></div>" +
          '<div class="field"><label class="field-label">Imagem da seção "Sobre nós"</label>' +
          '<div class="image-upload-box">' +
          (c.aboutImageUrl
            ? '<img src="' + Utils.escapeHtml(c.aboutImageUrl) + '" class="image-thumb-preview" alt="Sobre" />'
            : '<p class="field-hint">Opcional — adicione uma foto da equipe, espaço ou produto.</p>') +
          '<input type="file" accept="image/png,image/jpeg,image/webp" class="input" data-img-upload="aboutImageUrl" />' +
          '<input type="url" class="input" placeholder="Ou cole uma URL https://..." data-img-url="aboutImageUrl" value="' +
          (c.aboutImageUrl && !c.aboutImageUrl.startsWith("data:") ? Utils.escapeHtml(c.aboutImageUrl) : "") +
          '" />' +
          (c.aboutImageUrl
            ? '<button type="button" class="btn btn-danger-soft btn-sm" data-img-clear="aboutImageUrl">Remover imagem</button>'
            : "") +
          "</div></div>";

        panel.querySelectorAll("[data-img-upload]").forEach(function (inp) {
          inp.addEventListener("change", async function (e) {
            const file = e.target.files[0];
            if (!file) return;
            const key = inp.getAttribute("data-img-upload");
            inp.disabled = true;
            try {
              Utils.showToast("Enviando imagem...", "info");
              const uploaded = await Store.uploadPageImage(file, key);
              page.content[key] = uploaded.url;
              markDirty();
              renderPanel();
              Utils.showToast(
                uploaded.storage === "supabase"
                  ? "Imagem enviada para a nuvem com sucesso!"
                  : "Imagem aplicada!",
                "success"
              );
            } catch (err) {
              Utils.showToast(err.message, "error");
            } finally {
              inp.disabled = false;
            }
          });
        });

        panel.querySelectorAll("[data-img-url]").forEach(function (inp) {
          inp.addEventListener("input", function () {
            page.content[inp.getAttribute("data-img-url")] = inp.value.trim();
            markDirty();
          });
        });

        panel.querySelectorAll("[data-img-clear]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            page.content[btn.getAttribute("data-img-clear")] = "";
            markDirty();
            renderPanel();
          });
        });
      } else if (activeTab === "colors") {
        panel.innerHTML =
          '<div class="field"><label class="field-label">Modelo visual (Layout)</label>' +
          '<select id="ed-template-select" class="select">' +
          TEMPLATES.map(function (t) {
            return (
              '<option value="' +
              t.id +
              '" ' +
              (t.id === page.templateId ? "selected" : "") +
              ">" +
              Utils.escapeHtml(t.name) +
              " (" +
              Utils.escapeHtml(t.segment) +
              ")</option>"
            );
          }).join("") +
          '</select><span class="field-hint">Trocar de modelo atualiza o layout mantendo seus textos e dados.</span></div>' +
          '<div class="field"><label class="field-label">Cores da página</label>' +
          '<div class="color-grid">' +
          [
            ["primaryColor", "Principal"],
            ["secondaryColor", "Botões / Destaque"],
            ["accentColor", "Acento"],
            ["backgroundColor", "Fundo geral"],
            ["surfaceColor", "Cards / Superfície"],
            ["textColor", "Cor do texto"],
          ]
            .map(function (pair) {
              return (
                '<label class="color-field"><input type="color" data-th="' +
                pair[0] +
                '" value="' +
                Utils.escapeHtml(th[pair[0]]) +
                '" /><span style="font-size:0.78rem;font-weight:600">' +
                pair[1] +
                "</span></label>"
              );
            })
            .join("") +
          "</div></div>" +
          '<div class="form-grid-2">' +
          '<div class="field"><label class="field-label">Tipografia</label><select class="select" data-th="fontFamily"><option value="poppins" ' +
          (th.fontFamily === "poppins" ? "selected" : "") +
          '>Poppins</option><option value="inter" ' +
          (th.fontFamily === "inter" ? "selected" : "") +
          ">Inter</option></select></div>" +
          '<div class="field"><label class="field-label">Formato dos botões</label><select class="select" data-th="buttonStyle"><option value="rounded" ' +
          (th.buttonStyle === "rounded" ? "selected" : "") +
          '>Arredondado</option><option value="pill" ' +
          (th.buttonStyle === "pill" ? "selected" : "") +
          '>Pílula</option><option value="sharp" ' +
          (th.buttonStyle === "sharp" ? "selected" : "") +
          ">Reto</option></select></div>" +
          "</div>" +
          '<button type="button" id="ed-reset-colors" class="btn btn-outline btn-sm">Restaurar paleta padrão do modelo</button>';

        document.getElementById("ed-template-select").addEventListener("change", function (e) {
          page.templateId = e.target.value;
          markDirty();
        });

        panel.querySelectorAll("[data-th]").forEach(function (inp) {
          inp.addEventListener("input", function () {
            page.theme[inp.getAttribute("data-th")] = inp.value;
            markDirty();
          });
        });

        document.getElementById("ed-reset-colors").addEventListener("click", function () {
          page.theme = cloneTemplateDefaults(page.templateId).theme;
          markDirty();
          renderPanel();
        });
      } else if (activeTab === "sections") {
        const order = c.sectionOrder || ["hero", "about", "services", "cta", "contact"];
        const hidden = c.hiddenSections || [];
        panel.innerHTML =
          '<p class="field-hint">Reordene ou oculte seções da sua landing page. A pré-visualização atualiza na hora.</p>' +
          order
            .map(function (sec, idx) {
              const isHidden = hidden.includes(sec);
              return (
                '<div class="section-order-item">' +
                '<div><strong style="font-size:0.84rem;color:var(--devup-navy)">' +
                SECTION_NAMES[sec] +
                "</strong>" +
                (isHidden
                  ? '<div style="font-size:0.72rem;color:var(--devup-muted)">Oculta</div>'
                  : "") +
                "</div>" +
                '<div class="section-order-controls">' +
                '<button type="button" class="btn btn-outline btn-sm" data-sec-up="' +
                idx +
                '" ' +
                (idx === 0 ? "disabled" : "") +
                ' title="Mover para cima">' +
                Icons.chevronUp("icon-sm") +
                "</button>" +
                '<button type="button" class="btn btn-outline btn-sm" data-sec-down="' +
                idx +
                '" ' +
                (idx === order.length - 1 ? "disabled" : "") +
                ' title="Mover para baixo">' +
                Icons.chevronDown("icon-sm") +
                "</button>" +
                (sec !== "hero"
                  ? '<button type="button" class="btn btn-outline btn-sm" data-sec-toggle="' +
                    sec +
                    '" title="Mostrar ou ocultar">' +
                    (isHidden ? Icons.eyeOff("icon-sm") : Icons.eye("icon-sm")) +
                    "</button>"
                  : "") +
                "</div></div>"
              );
            })
            .join("");

        panel.querySelectorAll("[data-sec-up]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            const i = Number(btn.getAttribute("data-sec-up"));
            if (i <= 0) return;
            const arr = order.slice();
            const tmp = arr[i - 1];
            arr[i - 1] = arr[i];
            arr[i] = tmp;
            page.content.sectionOrder = arr;
            markDirty();
            renderPanel();
          });
        });

        panel.querySelectorAll("[data-sec-down]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            const i = Number(btn.getAttribute("data-sec-down"));
            if (i >= order.length - 1) return;
            const arr = order.slice();
            const tmp = arr[i + 1];
            arr[i + 1] = arr[i];
            arr[i] = tmp;
            page.content.sectionOrder = arr;
            markDirty();
            renderPanel();
          });
        });

        panel.querySelectorAll("[data-sec-toggle]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            const sec = btn.getAttribute("data-sec-toggle");
            const set = new Set(page.content.hiddenSections || []);
            if (set.has(sec)) set.delete(sec);
            else set.add(sec);
            page.content.hiddenSections = Array.from(set);
            markDirty();
            renderPanel();
          });
        });
      } else if (activeTab === "contact") {
        const sl = b.socialLinks || {};
        panel.innerHTML =
          '<div class="field"><label class="field-label">Nome do negócio</label><input class="input" data-b="businessName" value="' +
          Utils.escapeHtml(b.businessName || "") +
          '" /></div>' +
          '<div class="field"><label class="field-label">Segmento</label><select class="select" data-b="segment">' +
          BUSINESS_SEGMENTS.map(function (s) {
            return (
              '<option value="' +
              Utils.escapeHtml(s) +
              '" ' +
              (b.segment === s ? "selected" : "") +
              ">" +
              Utils.escapeHtml(s) +
              "</option>"
            );
          }).join("") +
          "</select></div>" +
          '<div class="form-grid-2">' +
          '<div class="field"><label class="field-label">WhatsApp / Telefone</label><input class="input" data-b="whatsapp" value="' +
          Utils.escapeHtml(b.whatsapp || "") +
          '" placeholder="(00) 90000-0000" /></div>' +
          '<div class="field"><label class="field-label">Cidade</label><input class="input" data-b="city" value="' +
          Utils.escapeHtml(b.city || "") +
          '" /></div>' +
          "</div>" +
          '<div class="field"><label class="field-label">E-mail de contato</label><input class="input" type="email" data-b="email" value="' +
          Utils.escapeHtml(b.email || "") +
          '" /></div>' +
          '<div class="field"><label class="field-label">Mensagem pré-definida do WhatsApp</label><textarea class="textarea" style="min-height:68px" data-c="whatsappMessage">' +
          Utils.escapeHtml(c.whatsappMessage || "") +
          "</textarea></div>" +
          '<label class="checkbox-row"><input type="checkbox" id="ed-show-wa" ' +
          (c.showWhatsappButton ? "checked" : "") +
          " /> Exibir botões de WhatsApp na página</label>" +
          '<label class="checkbox-row"><input type="checkbox" id="ed-show-form" ' +
          (c.showContactForm ? "checked" : "") +
          " /> Exibir formulário de captação de clientes</label>" +
          '<hr style="border:none;border-top:1px solid var(--devup-border)" />' +
          '<div class="field"><label class="field-label">Instagram</label><input class="input" data-sl="instagram" value="' +
          Utils.escapeHtml(sl.instagram || "") +
          '" placeholder="@seunegocio ou URL" /></div>' +
          '<div class="field"><label class="field-label">Facebook</label><input class="input" data-sl="facebook" value="' +
          Utils.escapeHtml(sl.facebook || "") +
          '" placeholder="https://facebook.com/..." /></div>' +
          '<div class="field"><label class="field-label">LinkedIn</label><input class="input" data-sl="linkedin" value="' +
          Utils.escapeHtml(sl.linkedin || "") +
          '" placeholder="https://linkedin.com/..." /></div>' +
          '<div class="field"><label class="field-label">Website externo</label><input class="input" data-sl="website" value="' +
          Utils.escapeHtml(sl.website || "") +
          '" placeholder="https://..." /></div>';

        panel.querySelectorAll("[data-b]").forEach(function (inp) {
          inp.addEventListener("input", function () {
            const key = inp.getAttribute("data-b");
            page.businessInfo[key] = inp.value;
            if (key === "whatsapp") page.businessInfo.phone = inp.value;
            markDirty();
          });
        });

        panel.querySelectorAll("[data-c]").forEach(function (inp) {
          inp.addEventListener("input", function () {
            page.content[inp.getAttribute("data-c")] = inp.value;
            markDirty();
          });
        });

        panel.querySelectorAll("[data-sl]").forEach(function (inp) {
          inp.addEventListener("input", function () {
            page.businessInfo.socialLinks = page.businessInfo.socialLinks || {};
            page.businessInfo.socialLinks[inp.getAttribute("data-sl")] = inp.value;
            markDirty();
          });
        });

        document.getElementById("ed-show-wa").addEventListener("change", function (e) {
          page.content.showWhatsappButton = e.target.checked;
          markDirty();
        });
        document.getElementById("ed-show-form").addEventListener("change", function (e) {
          page.content.showContactForm = e.target.checked;
          markDirty();
        });
      } else if (activeTab === "publish") {
        const directUrl = Utils.getPublicPageUrl(page.slug);
        panel.innerHTML =
          '<div class="field"><label class="field-label">Nome da página no painel</label><input id="ed-pub-name" class="input" value="' +
          Utils.escapeHtml(page.name) +
          '" /></div>' +
          '<div class="field"><label class="field-label">Endereço (slug)</label>' +
          '<div class="slug-preview-row"><span class="slug-prefix">/p/</span><input id="ed-pub-slug" class="input" value="' +
          Utils.escapeHtml(page.slug) +
          '" /></div>' +
          '<div id="ed-slug-check" style="margin-top:0.35rem"></div></div>' +
          '<div class="alert alert-info"><strong>Link público:</strong><br><code style="word-break:break-all">' +
          Utils.escapeHtml(directUrl) +
          "</code></div>" +
          '<button type="button" id="ed-copy-share" class="btn btn-primary btn-full">' +
          Icons.share("icon-sm") +
          " Copiar link compartilhável (abre em qualquer dispositivo)</button>" +
          '<button type="button" id="ed-download-html" class="btn btn-outline btn-full">' +
          Icons.download("icon-sm") +
          " Baixar página pronta (.html)</button>";

        document.getElementById("ed-pub-name").addEventListener("input", function (e) {
          page.name = e.target.value;
          markDirty();
        });

        const slugInp = document.getElementById("ed-pub-slug");
        const checkEl = document.getElementById("ed-slug-check");
        let slugCheckSeq = 0;
        async function checkEditorSlug() {
          const seq = ++slugCheckSeq;
          try {
            const res = await Store.isSlugAvailable(slugInp.value, page.id);
            if (seq !== slugCheckSeq) return;
            if (res.available) {
              page.slug = res.slug;
              checkEl.innerHTML =
                '<span style="font-size:0.76rem;color:var(--devup-success);font-weight:600">✓ Endereço disponível</span>';
            } else {
              checkEl.innerHTML =
                '<span style="font-size:0.76rem;color:var(--devup-danger);font-weight:600">' +
                Utils.escapeHtml(res.error) +
                "</span>";
            }
            markDirty();
          } catch (err) {
            if (seq !== slugCheckSeq) return;
            checkEl.innerHTML =
              '<span style="font-size:0.76rem;color:var(--devup-danger);font-weight:600">' +
              Utils.escapeHtml(err.message || "Erro ao validar endereço.") +
              "</span>";
          }
        }
        slugInp.addEventListener("input", checkEditorSlug);

        document.getElementById("ed-copy-share").addEventListener("click", async function () {
          const url =
            page.status === "PUBLISHED"
              ? Utils.getPublicPageUrl(page.slug)
              : Utils.getBaseUrl() +
                "pagina.html?p=" +
                encodeURIComponent(Utils.encodeSharePayload(page));
          const ok = await Utils.copyToClipboard(url);
          Utils.showToast(
            ok
              ? "Link compartilhável copiado para a área de transferência!"
              : "Não foi possível copiar automaticamente.",
            ok ? "success" : "error"
          );
        });

        document.getElementById("ed-download-html").addEventListener("click", function () {
          Renderer.exportStandaloneHTML(page);
          Utils.showToast("Arquivo HTML da página baixado!", "success");
        });
      }
    }

    // Ações da barra superior
    document.getElementById("ed-back-btn").addEventListener("click", function () {
      if (hasUnsaved && !window.confirm("Você tem alterações não salvas. Deseja sair sem salvar?")) {
        return;
      }
      window.location.href = "dashboard.html";
    });

    document.getElementById("ed-save-btn").addEventListener("click", function () {
      saveChanges();
    });

    document.getElementById("ed-publish-btn").addEventListener("click", function () {
      saveChanges(page.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED");
    });

    document.getElementById("ed-export-top-btn").addEventListener("click", function () {
      Renderer.exportStandaloneHTML(page);
      Utils.showToast("Arquivo HTML baixado!", "success");
    });

    document.querySelectorAll("[data-ed-device]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        device = btn.getAttribute("data-ed-device");
        document.querySelectorAll("[data-ed-device]").forEach(function (b) {
          b.classList.toggle("is-active", b.getAttribute("data-ed-device") === device);
        });
        renderLivePreview();
      });
    });

    window.addEventListener("beforeunload", function (e) {
      if (hasUnsaved) {
        e.preventDefault();
        e.returnValue = "";
      }
    });

    syncTopbar();
    renderTabs();
    renderPanel();
    renderLivePreview();
  });
})();

