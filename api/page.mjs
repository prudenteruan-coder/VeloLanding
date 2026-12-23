const SUPABASE_URL = "https://zxlovjpkzqbzjzrgsaio.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_5TRt25zWccMNuYfwQmDy8Q_jz4i6wg4";

const STATIC_PAGE_REDIRECTS = new Set([
  "entrar",
  "cadastro",
  "dashboard",
  "criar",
  "editor",
  "recuperar-senha",
  "privacidade",
  "termos",
]);

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function truncateText(text, maxLen) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (clean.length <= maxLen) return clean;
  return clean.slice(0, maxLen - 1).trimEnd() + "…";
}

function resolvePublicImageUrl(rawUrl, origin) {
  if (!rawUrl || typeof rawUrl !== "string") return "";
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.startsWith("data:")) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith("/assets/") || trimmed.startsWith("assets/")) {
    return origin + "/" + trimmed.replace(/^\/+/, "");
  }
  return "";
}

async function fetchPublishedPage(slug) {
  const endpoint =
    `${SUPABASE_URL}/rest/v1/landing_pages` +
    `?slug=eq.${encodeURIComponent(slug)}` +
    `&status=eq.PUBLISHED` +
    `&select=name,slug,business_info,content` +
    `&limit=1`;

  const response = await fetch(endpoint, {
    headers: {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    throw new Error(`Supabase REST status ${response.status}`);
  }

  const rows = await response.json();
  return Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
}

export async function GET(request) {
  const url = new URL(request.url);
  const rawSlug = (url.searchParams.get("slug") || "").trim().toLowerCase();

  if (STATIC_PAGE_REDIRECTS.has(rawSlug)) {
    const cleanParams = new URLSearchParams(url.searchParams);
    cleanParams.delete("slug");
    const qs = cleanParams.toString();
    return Response.redirect(new URL(`/${rawSlug}.html${qs ? "?" + qs : ""}`, url.origin), 307);
  }

  const slug = rawSlug.replace(/[^a-z0-9-]/g, "");
  const origin = url.origin;

  let page = null;
  if (slug) {
    try {
      page = await fetchPublishedPage(slug);
    } catch (err) {
      console.error("VeloLanding api/page Supabase fetch error:", err);
    }
  }

  const businessInfo = (page && page.business_info) || {};
  const content = (page && page.content) || {};

  const businessTitle = businessInfo.businessName || (page && page.name) || "";
  const pageTitle = businessTitle
    ? `${businessTitle} | VeloLanding`
    : "Página não encontrada | VeloLanding";
  const ogTitle = businessTitle || "VeloLanding — Páginas que impulsionam seus planos";
  const description = truncateText(
    content.heroSubheadline ||
      businessInfo.description ||
      "Crie sua landing page profissional de forma simples com a VeloLanding.",
    160
  );
  const ogImage = resolvePublicImageUrl(
    content.heroImageUrl || content.aboutImageUrl || "",
    origin
  );
  const canonicalUrl = slug ? `${origin}/p/${encodeURIComponent(slug)}` : origin;
  const twitterCard = ogImage ? "summary_large_image" : "summary";

  const ogImageTags = ogImage
    ? `\n  <meta property="og:image" content="${escapeHtml(ogImage)}" />` +
      `\n  <meta name="twitter:image" content="${escapeHtml(ogImage)}" />`
    : "";

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(pageTitle)}</title>
  <link rel="icon" type="image/png" href="/assets/favicon.png" />
  <meta name="description" content="${escapeHtml(description)}" />
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
  <meta property="og:type" content="website" />
  <meta property="og:locale" content="pt_BR" />
  <meta property="og:site_name" content="VeloLanding" />
  <meta property="og:title" content="${escapeHtml(ogTitle)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />${ogImageTags}
  <meta name="twitter:card" content="${twitterCard}" />
  <meta name="twitter:title" content="${escapeHtml(ogTitle)}" />
  <meta name="twitter:description" content="${escapeHtml(description)}" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Poppins:wght@600;700;800&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="/css/base.css" />
  <link rel="stylesheet" href="/css/renderer.css" />
</head>
<body>
  <div id="public-page-root"></div>

  <script defer src="/js/icons.js"></script>
  <script defer src="/js/utils.js"></script>
  <script defer src="/js/templates.js"></script>
  <script defer src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
  <script defer src="/js/supabase-config.js"></script>
  <script defer src="/js/store.js"></script>
  <script defer src="/js/renderer.js"></script>
  <script defer src="/js/public-page.js"></script>
</body>
</html>`;

  return new Response(html, {
    status: page ? 200 : 404,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": page
        ? "public, s-maxage=60, stale-while-revalidate=300"
        : "public, s-maxage=15, stale-while-revalidate=60",
    },
  });
}
