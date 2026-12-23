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
    if (!user || !user.email) {
      return Response.json({ error: "Usuário não autenticado." }, { status: 401 });
    }

    const custRes = await fetch(
      `https://api.stripe.com/v1/customers?email=${encodeURIComponent(user.email)}&limit=1`,
      {
        headers: { Authorization: `Bearer ${secretKey}` },
      }
    );
    const custData = await custRes.json();
    let customer = custData && Array.isArray(custData.data) ? custData.data[0] : null;
    if (!customer || !customer.id) {
      const createCustRes = await fetch("https://api.stripe.com/v1/customers", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${secretKey}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          email: user.email,
          "metadata[user_id]": user.id,
        }).toString(),
      });
      const created = await createCustRes.json();
      if (!createCustRes.ok || !created.id) {
        console.error("Stripe create customer error:", created);
        return Response.json(
          { error: "Não foi possível abrir o portal de faturamento." },
          { status: 400 }
        );
      }
      customer = created;
    }

    const origin = new URL(request.url).origin;
    const params = new URLSearchParams({
      customer: customer.id,
      return_url: `${origin}/dashboard.html?aba=account`,
    });

    const portalRes = await fetch("https://api.stripe.com/v1/billing_portal/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });

    const portal = await portalRes.json();
    if (!portalRes.ok) {
      console.error("Stripe portal error:", portal);
      return Response.json(
        { error: (portal.error && portal.error.message) || "Erro ao abrir portal." },
        { status: 400 }
      );
    }

    return Response.json({ url: portal.url });
  } catch (err) {
    console.error("api/portal error:", err);
    return Response.json({ error: "Erro interno ao abrir portal de assinatura." }, { status: 500 });
  }
}
