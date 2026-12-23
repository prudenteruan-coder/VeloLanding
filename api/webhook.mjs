import crypto from "node:crypto";

const SUPABASE_URL = "https://zxlovjpkzqbzjzrgsaio.supabase.co";

function verifyStripeSignature(payload, sigHeader, secret) {
  if (!sigHeader || !secret) return false;
  const parts = sigHeader.split(",").reduce((acc, item) => {
    const [k, v] = item.split("=");
    if (k && v) acc[k.trim()] = v.trim();
    return acc;
  }, {});

  if (!parts.t || !parts.v1) return false;
  const signedPayload = `${parts.t}.${payload}`;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(signedPayload, "utf8")
    .digest("hex");

  try {
    return crypto.timingSafeEqual(Buffer.from(expected, "hex"), Buffer.from(parts.v1, "hex"));
  } catch {
    return false;
  }
}

async function updateProfilePlan(filterQuery, patch) {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) {
    console.error("Webhook: SUPABASE_SERVICE_ROLE_KEY não configurada no Vercel.");
    return;
  }

  const headers = {
    apikey: serviceKey,
    "Content-Type": "application/json",
    Prefer: "return=minimal",
  };
  if (serviceKey.startsWith("eyJ")) {
    headers.Authorization = `Bearer ${serviceKey}`;
  }

  const res = await fetch(`${SUPABASE_URL}/rest/v1/profiles?${filterQuery}`, {
    method: "PATCH",
    headers,
    body: JSON.stringify(
      Object.assign({}, patch, {
        plan_updated_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
    ),
  });

  if (!res.ok) {
    const text = await res.text();
    console.error("Webhook Supabase update failed:", res.status, text);
  }
}

export async function POST(request) {
  try {
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    const rawBody = await request.text();
    const sig = request.headers.get("stripe-signature") || "";

    if (!verifyStripeSignature(rawBody, sig, webhookSecret)) {
      return Response.json({ error: "Assinatura inválida." }, { status: 400 });
    }

    const event = JSON.parse(rawBody);
    const obj = (event && event.data && event.data.object) || {};

    if (
      event.type === "checkout.session.completed" ||
      event.type === "checkout.session.async_payment_succeeded"
    ) {
      const userId =
        obj.client_reference_id || (obj.metadata && obj.metadata.user_id) || "";
      const isPaid =
        event.type === "checkout.session.async_payment_succeeded" ||
        obj.payment_status === "paid" ||
        obj.payment_status === "no_payment_required";
      if (userId && isPaid) {
        await updateProfilePlan(`id=eq.${encodeURIComponent(userId)}`, {
          plan: "PRO",
          plan_status: "active",
          stripe_customer_id: obj.customer || null,
          stripe_subscription_id: obj.subscription || null,
        });
      }
    } else if (
      event.type === "customer.subscription.updated" ||
      event.type === "customer.subscription.deleted"
    ) {
      const status = obj.status || "canceled";
      const isPro =
        event.type !== "customer.subscription.deleted" &&
        (status === "active" || status === "trialing");
      const userId = (obj.metadata && obj.metadata.user_id) || "";
      const filter = userId
        ? `id=eq.${encodeURIComponent(userId)}`
        : obj.customer
          ? `stripe_customer_id=eq.${encodeURIComponent(obj.customer)}`
          : "";

      if (filter) {
        await updateProfilePlan(filter, {
          plan: isPro ? "PRO" : "FREE",
          plan_status: status,
          stripe_customer_id: obj.customer || null,
          stripe_subscription_id: obj.id || null,
        });
      }
    }

    return Response.json({ received: true });
  } catch (err) {
    console.error("api/webhook error:", err);
    return Response.json({ error: "Webhook error" }, { status: 500 });
  }
}
