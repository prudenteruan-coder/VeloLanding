/* ==========================================================================
   UpDev — Visualizador Público de Landing Pages (pagina.html)
   Suporta ?slug=..., ?preview=ID e link compartilhável ?p=PAYLOAD
   ========================================================================== */

(function () {
  document.addEventListener("DOMContentLoaded", async function () {
    const { Store, Utils, Renderer, renderLogo } = window.DevUp;
    const root = document.getElementById("public-page-root");

    const slug = Utils.getQueryParam("slug");
    const previewId = Utils.getQueryParam("preview");
    const packed = Utils.getQueryParam("p");

    let page = null;
    let isPreview = false;

    if (packed) {
      page = Utils.decodeSharePayload(packed);
    } else if (previewId) {
      page = await Store.getPageById(previewId);
      isPreview = true;
    } else if (slug) {
      page = await Store.getPublicPageBySlug(slug);
      if (page) {
        Store.incrementPageViews(slug);
      }
    }

    if (!page) {
      document.title = "Página não encontrada | UpDev";
      root.innerHTML =
        '<div class="public-not-found">' +
        '<div class="public-not-found-card">' +
        '<div style="margin-bottom:1.25rem">' +
        renderLogo({ variant: "dark", size: "md" }) +
        "</div>" +
        '<h1 style="font-size:1.5rem;color:var(--devup-navy)">Página não encontrada</h1>' +
        '<p style="margin-top:0.65rem;font-size:0.9rem;color:var(--devup-muted)">Esta landing page pode ter sido retirada do ar, alterada de endereço ou ainda estar em modo rascunho.</p>' +
        '<div style="margin-top:1.5rem;display:flex;justify-content:center;gap:0.65rem;flex-wrap:wrap">' +
        '<a href="index.html" class="btn btn-primary">Ir para a UpDev</a>' +
        '<a href="dashboard.html" class="btn btn-outline">Acessar meu painel</a>' +
        "</div></div></div>";
      return;
    }

    document.title =
      ((page.businessInfo && page.businessInfo.businessName) || page.name) + " | UpDev";

    const previewBar = isPreview
      ? '<div style="background:#06143B;color:#FFFFFF;padding:0.6rem 1rem;font-size:0.8rem;display:flex;align-items:center;justify-content:space-between;gap:1rem;flex-wrap:wrap">' +
        "<span>Modo de pré-visualização (" +
        (page.status === "PUBLISHED" ? "Publicada" : "Rascunho") +
        ")</span>" +
        '<a href="editor.html?id=' +
        encodeURIComponent(page.id) +
        '" class="btn btn-primary btn-sm">Voltar para o editor</a>' +
        "</div>"
      : "";

    root.innerHTML = previewBar + Renderer.renderLandingPageHTML(page, { isPreview });
    Renderer.bindLandingPageEvents(root, page, { isPreview });
  });
})();

