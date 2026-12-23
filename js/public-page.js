/* ==========================================================================
   VeloLanding — Visualizador Público de Landing Pages (pagina.html, /p/:slug, /:slug)
   Suporta /p/slug, /slug, ?slug=..., ?preview=ID e link compartilhável ?p=PAYLOAD
   ========================================================================== */

(function () {
  function extractSlugFromPath() {
    if (window.location.protocol === "file:") return "";
    const path = (window.location.pathname || "").replace(/\/+$/, "");
    if (!path || path === "/" || path.endsWith(".html")) return "";
    if (path.startsWith("/p/")) {
      return decodeURIComponent(path.slice(3)).split("/")[0];
    }
    return decodeURIComponent(path.replace(/^\/+/, "")).split("/")[0];
  }

  function rootLink(file) {
    return window.location.protocol === "file:" ? file : "/" + file;
  }

  document.addEventListener("DOMContentLoaded", async function () {
    const { Store, Utils, Renderer, renderLogo } = window.DevUp;
    const root = document.getElementById("public-page-root");

    const previewId = Utils.getQueryParam("preview");
    const packed = Utils.getQueryParam("p");
    const slug = Utils.getQueryParam("slug") || (!previewId && !packed ? extractSlugFromPath() : "");

    let page = null;
    let isPreview = false;

    if (packed) {
      page = Utils.decodeSharePayload(packed);
    } else if (previewId) {
      page = await Store.getPageById(previewId);
      isPreview = !page || page.status !== "PUBLISHED";
    } else if (slug) {
      page = await Store.getPublicPageBySlug(slug);
      if (page) {
        Store.incrementPageViews(slug);
      }
    }

    if (!page) {
      document.title = "Página não encontrada | VeloLanding";
      root.innerHTML =
        '<div class="public-not-found">' +
        '<div class="public-not-found-card">' +
        '<div style="margin-bottom:1.25rem">' +
        renderLogo({ variant: "dark", size: "md" }) +
        "</div>" +
        '<h1 style="font-size:1.5rem;color:var(--devup-navy)">Página não encontrada</h1>' +
        '<p style="margin-top:0.65rem;font-size:0.9rem;color:var(--devup-muted)">Esta landing page pode ter sido retirada do ar, alterada de endereço ou ainda estar em modo rascunho.</p>' +
        '<div style="margin-top:1.5rem;display:flex;justify-content:center;gap:0.65rem;flex-wrap:wrap">' +
        '<a href="' +
        rootLink("index.html") +
        '" class="btn btn-primary">Ir para a VeloLanding</a>' +
        '<a href="' +
        rootLink("dashboard.html") +
        '" class="btn btn-outline">Acessar meu painel</a>' +
        "</div></div></div>";
      return;
    }

    document.title =
      ((page.businessInfo && page.businessInfo.businessName) || page.name) + " | VeloLanding";

    const previewBar = isPreview
      ? '<div style="background:#06143B;color:#FFFFFF;padding:0.6rem 1rem;font-size:0.8rem;display:flex;align-items:center;justify-content:space-between;gap:1rem;flex-wrap:wrap">' +
        "<span>Modo de pré-visualização (" +
        (page.status === "PUBLISHED" ? "Publicada" : "Rascunho") +
        ")</span>" +
        '<a href="' +
        rootLink("editor.html?id=" + encodeURIComponent(page.id)) +
        '" class="btn btn-primary btn-sm">Voltar para o editor</a>' +
        "</div>"
      : "";

    root.innerHTML = previewBar + Renderer.renderLandingPageHTML(page, { isPreview });
    Renderer.bindLandingPageEvents(root, page, { isPreview });
  });
})();

