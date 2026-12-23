const SUPABASE_URL = "https://zxlovjpkzqbzjzrgsaio.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_5TRt25zWccMNuYfwQmDy8Q_jz4i6wg4";

async function getSupabaseUser(accessToken) {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (!res.ok) return null;
  return await res.json();
}

export async function POST(request) {
  try {
    const secretKey = process.env.STRIPE_SECRET_KEY;
    if (!secretKey) {
      return Response.json({ error: "STRIPE_SECRET_KEY não configurada." }, { status: 500 });
    }

    const authHeader = request.headers.get("authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "").trim();
    if (!token) {
      return Response.json({ error: "Sessão expirada. Faça login novamente." }, { status: 401 });
    }

    const user = await getSupabaseUser(token);
    if (!user || !user.id) {
      return Response.json({ error: "Usuário não autenticado." }, { status: 401 });
    }

    let body = {};
    try {
      body = await request.json();
    } catch {
      body = {};
    }

    const currency = String(body.currency || "brl").toLowerCase() === "usd" ? "usd" : "brl";
    const paymentMethod =
      currency === "brl" && String(body.paymentMethod || "").toLowerCase() === "pix"
        ? "pix"
        : "card";

    const origin = new URL(request.url).origin;
    let params;

    if (paymentMethod === "pix") {
      params = new URLSearchParams({
        mode: "payment",
        "allowed_payment_method_types[]": "pix",
        "line_items[0][price_data][currency]": "brl",
        "line_items[0][price_data][unit_amount]": "4999",
        "line_items[0][price_data][product_data][name]": "VeloLanding Pro — 30 dias (Pix)",
        "line_items[0][price_data][product_data][description]":
          "Acesso completo ao VeloLanding Pro por 30 dias (páginas ilimitadas e sem selo no rodapé).",
        "line_items[0][quantity]": "1",
        success_url: `${origin}/dashboard.html?aba=account&pagamento=sucesso`,
        cancel_url: `${origin}/dashboard.html?aba=account&pagamento=cancelado`,
        client_reference_id: user.id,
        customer_email: user.email || "",
        "metadata[user_id]": user.id,
        "metadata[billing_type]": "pix_30d",
      });
    } else {
      const priceId =
        currency === "usd" ? process.env.STRIPE_PRICE_ID_USD : process.env.STRIPE_PRICE_ID_BRL;

      if (!priceId) {
        return Response.json({ error: "Preço do plano Pro não configurado." }, { status: 500 });
      }

      params = new URLSearchParams({
        mode: "subscription",
        "line_items[0][price]": priceId,
        "line_items[0][quantity]": "1",
        success_url: `${origin}/dashboard.html?aba=account&pagamento=sucesso`,
        cancel_url: `${origin}/dashboard.html?aba=account&pagamento=cancelado`,
        client_reference_id: user.id,
        customer_email: user.email || "",
        "metadata[user_id]": user.id,
        "subscription_data[metadata][user_id]": user.id,
        allow_promotion_codes: "true",
      });
    }

    const stripeRes = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });

    const session = await stripeRes.json();
    if (!stripeRes.ok) {
      console.error("Stripe checkout error:", session);
      return Response.json(
        { error: (session.error && session.error.message) || "Erro ao iniciar checkout." },
        { status: 400 }
      );
    }

    return Response.json({ url: session.url, sessionId: session.id });
  } catch (err) {
    console.error("api/checkout error:", err);
    return Response.json({ error: "Erro interno ao iniciar pagamento." }, { status: 500 });
  }
}
