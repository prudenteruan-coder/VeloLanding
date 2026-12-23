/* ==========================================================================
   VeloLanding — Utilitários, Validação, Segurança (XSS), Imagens e Links
   ========================================================================== */

(function () {
  window.DevUp = window.DevUp || {};

  const RESERVED_SLUGS = new Set([
    "api",
    "admin",
    "dashboard",
    "entrar",
    "cadastro",
    "login",
    "register",
    "privacidade",
    "termos",
    "recuperar-senha",
    "redefinir-senha",
    "preview",
    "p",
    "uploads",
    "velolanding",
    "suporte",
    "criar",
    "editor",
    "pagina",
  ]);

  function escapeHtml(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function slugify(input) {
    return String(input || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60);
  }

  function validateSlugFormat(slug) {
    if (!slug || slug.length < 3) {
      return { valid: false, error: "O endereço deve ter pelo menos 3 caracteres." };
    }
    if (slug.length > 60) {
      return { valid: false, error: "O endereço deve ter no máximo 60 caracteres." };
    }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      return {
        valid: false,
        error: "Use apenas letras minúsculas, números e hífens (sem espaços ou acentos).",
      };
    }
    if (RESERVED_SLUGS.has(slug)) {
      return { valid: false, error: "Este endereço é reservado pelo sistema. Escolha outro." };
    }
    return { valid: true };
  }

  function sanitizeUrl(url) {
    if (!url) return null;
    const trimmed = String(url).trim();
    if (!trimmed) return null;
    if (
      trimmed.startsWith("assets/") ||
      trimmed.startsWith("./assets/") ||
      trimmed.startsWith("/assets/")
    ) {
      const cleanAsset = trimmed.replace(/^\.?\//, "");
      return window.location.protocol === "file:" ? cleanAsset : "/" + cleanAsset;
    }
    try {
      const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : "https://" + trimmed;
      const parsed = new URL(candidate);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return parsed.toString();
      }
      return null;
    } catch {
      return null;
    }
  }

  function sanitizeImageUrl(url) {
    if (!url) return null;
    const trimmed = String(url).trim();
    if (!trimmed) return null;
    if (
      trimmed.startsWith("assets/") ||
      trimmed.startsWith("./assets/") ||
      trimmed.startsWith("/assets/")
    ) {
      const cleanAsset = trimmed.replace(/^\.?\//, "");
      return window.location.protocol === "file:" ? cleanAsset : "/" + cleanAsset;
    }
    if (/^data:image\/(png|jpeg|jpg|webp);base64,[a-zA-Z0-9+/=]+$/.test(trimmed)) {
      return trimmed;
    }
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return parsed.toString();
      }
      return null;
    } catch {
      return null;
    }
  }

  function buildWhatsAppLink(phone, message) {
    if (!phone) return null;
    const digits = String(phone).replace(/\D/g, "");
    if (digits.length < 10) return null;
    const withCountry = digits.length <= 11 ? "55" + digits : digits;
    const encoded = encodeURIComponent(
      (message && String(message).trim()) || "Olá! Gostaria de mais informações."
    );
    return "https://wa.me/" + withCountry + "?text=" + encoded;
  }

  function isColorDark(hex) {
    const clean = String(hex || "").replace("#", "");
    if (clean.length !== 6) return false;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance < 0.45;
  }

  function formatDate(iso) {
    if (!iso) return "";
    try {
      return new Intl.DateTimeFormat("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  }

  function generateId(prefix) {
    return (prefix || "id") + "_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  function showToast(message, type) {
    let container = document.getElementById("devup-toast-container");
    if (!container) {
      container = document.createElement("div");
      container.id = "devup-toast-container";
      container.className = "toast-container";
      container.setAttribute("aria-live", "polite");
      document.body.appendChild(container);
    }
    const toast = document.createElement("div");
    toast.className = "toast " + (type ? "toast--" + type : "");
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(function () {
      toast.style.opacity = "0";
      toast.style.transition = "opacity 0.2s ease";
      setTimeout(function () {
        toast.remove();
      }, 220);
    }, 3400);
  }

  async function copyToClipboard(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // fallback abaixo
    }
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    ta.remove();
    return ok;
  }

  function compressImageToBlob(file, maxWidth, quality) {
    return new Promise(function (resolve, reject) {
      if (!file) {
        reject(new Error("Nenhum arquivo selecionado."));
        return;
      }
      const allowed = ["image/png", "image/jpeg", "image/webp"];
      if (!allowed.includes(file.type)) {
        reject(new Error("Formato não suportado. Envie uma imagem PNG, JPG ou WebP."));
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        reject(new Error("A imagem deve ter no máximo 5 MB."));
        return;
      }

      const reader = new FileReader();
      reader.onerror = function () {
        reject(new Error("Não foi possível ler o arquivo de imagem."));
      };
      reader.onload = function (ev) {
        const img = new Image();
        img.onerror = function () {
          reject(new Error("Arquivo de imagem inválido."));
        };
        img.onload = function () {
          const limit = maxWidth || 1200;
          let width = img.width;
          let height = img.height;
          if (width > limit) {
            height = Math.round((height * limit) / width);
            width = limit;
          }
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, width, height);
          const outMime =
            file.type === "image/png"
              ? "image/png"
              : file.type === "image/webp"
                ? "image/webp"
                : "image/jpeg";
          const ext = outMime === "image/png" ? "png" : outMime === "image/webp" ? "webp" : "jpg";
          canvas.toBlob(
            function (blob) {
              if (!blob) {
                reject(new Error("Não foi possível processar a imagem."));
                return;
              }
              resolve({ blob, contentType: outMime, extension: ext });
            },
            outMime,
            quality || 0.82
          );
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function compressImageFile(file, maxWidth, quality) {
    return new Promise(function (resolve, reject) {
      if (!file) {
        reject(new Error("Nenhum arquivo selecionado."));
        return;
      }
      const allowed = ["image/png", "image/jpeg", "image/webp"];
      if (!allowed.includes(file.type)) {
        reject(new Error("Formato não suportado. Envie uma imagem PNG, JPG ou WebP."));
        return;
      }
      if (file.size > 3 * 1024 * 1024) {
        reject(new Error("A imagem deve ter no máximo 3 MB."));
        return;
      }

      const reader = new FileReader();
      reader.onerror = function () {
        reject(new Error("Não foi possível ler o arquivo de imagem."));
      };
      reader.onload = function (ev) {
        const img = new Image();
        img.onerror = function () {
          reject(new Error("Arquivo de imagem inválido."));
        };
        img.onload = function () {
          const limit = maxWidth || 1080;
          let width = img.width;
          let height = img.height;
          if (width > limit) {
            height = Math.round((height * limit) / width);
            width = limit;
          }
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, width, height);
          const outMime = file.type === "image/png" ? "image/png" : "image/jpeg";
          const dataUrl = canvas.toDataURL(outMime, quality || 0.8);
          resolve(dataUrl);
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  // Codificação segura em Base64URL para gerar links compartilháveis sem banco de dados
  function encodeSharePayload(page) {
    const cleanContent = JSON.parse(JSON.stringify(page.content || {}));
    // Evita colocar imagens DataURL gigantes na URL compartilhável
    if (cleanContent.heroImageUrl && cleanContent.heroImageUrl.startsWith("data:")) {
      cleanContent.heroImageUrl = "";
    }
    if (cleanContent.aboutImageUrl && cleanContent.aboutImageUrl.startsWith("data:")) {
      cleanContent.aboutImageUrl = "";
    }
    const compact = {
      n: page.name,
      s: page.slug,
      t: page.templateId,
      b: page.businessInfo,
      c: cleanContent,
      th: page.theme,
    };
    const json = JSON.stringify(compact);
    const bytes = new TextEncoder().encode(json);
    let binary = "";
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function decodeSharePayload(encoded) {
    try {
      const padded = encoded.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((encoded.length + 3) % 4);
      const binary = atob(padded);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      const json = new TextDecoder().decode(bytes);
      const d = JSON.parse(json);
      if (!d || !d.t || !d.b || !d.c || !d.th) return null;
      return {
        id: "shared",
        name: d.n || d.b.businessName || "Página VeloLanding",
        slug: d.s || "pagina",
        templateId: d.t,
        status: "PUBLISHED",
        businessInfo: d.b,
        content: d.c,
        theme: d.th,
        isSharedSnapshot: true,
      };
    } catch {
      return null;
    }
  }

  // Hash SHA-256 usando Web Crypto API com fallback em JavaScript puro (funciona também em file://)
  function fallbackHash(str) {
    let h1 = 0xdeadbeef ^ str.length;
    let h2 = 0x41c6ce57 ^ str.length;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (
      "fb_" +
      (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, "0") +
      "_" +
      str.length.toString(16)
    );
  }

  async function hashSecret(input) {
    const salted = "devup_salt_v1::" + String(input);
    if (window.crypto && window.crypto.subtle) {
      try {
        const data = new TextEncoder().encode(salted);
        const digest = await window.crypto.subtle.digest("SHA-256", data);
        return Array.from(new Uint8Array(digest))
          .map(function (b) {
            return b.toString(16).padStart(2, "0");
          })
          .join("");
      } catch {
        return fallbackHash(salted);
      }
    }
    return fallbackHash(salted);
  }

  function getBaseUrl() {
    if (window.location.protocol === "file:") {
      return window.location.href.replace(/[^/]*$/, "");
    }
    return window.location.origin + "/";
  }

  function getPublicPageUrl(slug) {
    const clean = encodeURIComponent(slug || "");
    if (window.location.protocol === "file:") {
      return getBaseUrl() + "pagina.html?slug=" + clean;
    }
    return window.location.origin + "/p/" + clean;
  }

  function getPublicPageHref(page) {
    if (!page) return "/index.html";
    if (page.status === "PUBLISHED") {
      if (window.location.protocol === "file:") {
        return "pagina.html?slug=" + encodeURIComponent(page.slug);
      }
      return "/p/" + encodeURIComponent(page.slug);
    }
    return "pagina.html?preview=" + encodeURIComponent(page.id);
  }

  function detectUserCurrency() {
    try {
      const tz = (Intl.DateTimeFormat().resolvedOptions().timeZone || "").toLowerCase();
      const brZones = [
        "america/sao_paulo",
        "america/fortaleza",
        "america/recife",
        "america/bahia",
        "america/belem",
        "america/manaus",
        "america/cuiaba",
        "america/campo_grande",
        "america/porto_velho",
        "america/boa_vista",
        "america/rio_branco",
        "america/maceio",
        "america/araguaina",
        "america/santarem",
        "america/noronha",
        "america/eirunepe",
      ];
      if (tz.startsWith("brazil/") || brZones.includes(tz)) {
        return "brl";
      }
      const langs =
        navigator.languages && navigator.languages.length
          ? navigator.languages
          : [navigator.language || ""];
      if (
        langs.some(function (l) {
          return String(l).toLowerCase().startsWith("pt-br");
        })
      ) {
        return "brl";
      }
    } catch {
      return "brl";
    }
    return "usd";
  }

  const MALE_A_NAMES = new Set([
    "caua",
    "kaua",
    "luca",
    "joshua",
    "noa",
    "ezra",
    "akira",
    "mustafa",
    "jeova",
    "djavan",
    "misha",
    "nikola",
    "borja",
    "elija",
    "sasha",
  ]);

  const FEMALE_NON_A_NAMES = new Set([
    "beatriz",
    "alice",
    "raquel",
    "ester",
    "esther",
    "isabel",
    "isabelle",
    "isabele",
    "izabel",
    "ruth",
    "rute",
    "ines",
    "inez",
    "iris",
    "isis",
    "thais",
    "tais",
    "lais",
    "lilian",
    "vivian",
    "mirian",
    "miriam",
    "karen",
    "kellen",
    "ellen",
    "helen",
    "evelyn",
    "evelin",
    "emily",
    "emilly",
    "nicole",
    "simone",
    "simoni",
    "denise",
    "gisele",
    "giselle",
    "michele",
    "michelle",
    "carol",
    "karol",
    "stephanie",
    "stefany",
    "tiffany",
    "jenifer",
    "jennifer",
    "ingrid",
    "astrid",
    "edith",
    "judith",
    "cleide",
    "neide",
    "gleice",
    "joyce",
    "joice",
    "luise",
    "louise",
    "eloise",
    "heloise",
    "monique",
    "dominique",
    "lis",
    "liz",
    "carmen",
    "carmem",
    "suelen",
    "suellen",
    "ketlen",
    "kelly",
    "kely",
    "roseli",
    "rosely",
    "sueli",
    "suely",
    "marli",
    "marly",
    "shirley",
    "kimberly",
    "ashley",
    "chloe",
    "zoe",
    "naomi",
    "noemi",
    "yasmim",
    "yasmin",
    "iasmin",
    "jasmin",
    "lourdes",
    "mercedes",
    "dolores",
    "socorro",
    "conceicao",
    "natalie",
    "nathalie",
    "valerie",
    "melanie",
    "sophie",
    "julie",
    "marie",
    "claire",
    "camille",
    "maite",
    "mayte",
    "sarah",
    "hannah",
    "deborah",
    "abigail",
    "mabel",
    "nair",
    "ivone",
    "ione",
    "irene",
    "marlene",
    "arlene",
    "darlene",
    "dafne",
    "daphne",
    "penelope",
    "tamiris",
    "thamiris",
    "thamyris",
    "damaris",
    "lauren",
    "megan",
    "nancy",
    "lucy",
    "gabi",
    "gaby",
    "mari",
    "tati",
    "vivi",
    "nati",
    "naty",
    "pati",
    "kati",
  ]);

  function getWelcomeGreeting(fullName) {
    const rawFirst = String(fullName || "").trim().split(/\s+/)[0] || "";
    const first = rawFirst
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z]/g, "");

    if (!first) return "Bem-vindo(a)";
    if (MALE_A_NAMES.has(first)) return "Bem-vindo";
    if (FEMALE_NON_A_NAMES.has(first)) return "Bem-vinda";
    if (
      first.endsWith("a") ||
      (/(ane|ine|ele|elle|ice|ete|ette|ilde)$/.test(first) &&
        !["geovane", "giovane", "giovani", "jeovane"].includes(first))
    ) {
      return "Bem-vinda";
    }
    return "Bem-vindo";
  }

  function getQueryParam(name) {
    return new URLSearchParams(window.location.search).get(name);
  }

  // Feedback tátil (onda/ripple) global ao clicar em qualquer botão .btn
  if (typeof document !== "undefined") {
    document.addEventListener("pointerdown", function (e) {
      const btn = e.target && e.target.closest ? e.target.closest(".btn") : null;
      if (!btn || btn.disabled) return;
      const rect = btn.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      const ripple = document.createElement("span");
      ripple.className = "btn-ripple";
      ripple.style.width = size + "px";
      ripple.style.height = size + "px";
      ripple.style.left = e.clientX - rect.left - size / 2 + "px";
      ripple.style.top = e.clientY - rect.top - size / 2 + "px";
      btn.appendChild(ripple);
      window.setTimeout(function () {
        ripple.remove();
      }, 520);
    });
  }

  window.DevUp.Utils = {
    escapeHtml,
    slugify,
    validateSlugFormat,
    sanitizeUrl,
    sanitizeImageUrl,
    buildWhatsAppLink,
    isColorDark,
    formatDate,
    generateId,
    showToast,
    copyToClipboard,
    compressImageFile,
    compressImageToBlob,
    encodeSharePayload,
    decodeSharePayload,
    hashSecret,
    getBaseUrl,
    getPublicPageUrl,
    getPublicPageHref,
    detectUserCurrency,
    getWelcomeGreeting,
    getQueryParam,
  };
})();

