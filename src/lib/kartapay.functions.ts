import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const ConfigSchema = z.object({
  merchantId: z.string().max(200).default(""),
  merchantName: z.string().max(200).default(""),
  tokenUrl: z.string().max(500).default(""),
  clientId: z.string().max(300).default(""),
  clientSecret: z.string().max(500).optional(), // omitted = keep existing
  grantType: z.string().max(100).default("client_credentials"),
  apiBaseUrl: z.string().max(500).default(""),
  webhookUrl: z.string().max(500).default(""),
  webhookSecret: z.string().max(500).optional(),
});

async function assertAdmin(supabase: any, userId: string) {
  const { data, error } = await supabase.from("user_roles").select("role").eq("user_id", userId);
  if (error) throw new Error("Vérification du rôle impossible");
  if (!data?.some((r: { role: string }) => r.role === "admin")) {
    throw new Error("Accès réservé aux administrateurs");
  }
}

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

const mask = (v?: string | null) => (v ? "••••••••" + v.slice(-4) : "");

/** Read the config. Secrets are never returned in clear text. */
export const getKartapayConfig = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const db = await admin();
    const { data } = await db
      .from("kartapay_config")
      .select("*")
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();
    if (!data) return null;
    return {
      id: data.id,
      merchantId: data.merchant_id,
      merchantName: data.merchant_name,
      tokenUrl: data.token_url,
      clientId: data.client_id,
      grantType: data.grant_type,
      apiBaseUrl: data.api_base_url,
      webhookUrl: data.webhook_url,
      clientSecretMasked: mask(data.client_secret),
      webhookSecretMasked: mask(data.webhook_secret),
      hasClientSecret: Boolean(data.client_secret),
      hasWebhookSecret: Boolean(data.webhook_secret),
      updatedAt: data.updated_at,
    };
  });

export const saveKartapayConfig = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => ConfigSchema.parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const db = await admin();
    const { data: existing } = await db
      .from("kartapay_config").select("id").limit(1).maybeSingle();

    const row: Record<string, unknown> = {
      merchant_id: data.merchantId,
      merchant_name: data.merchantName,
      token_url: data.tokenUrl,
      client_id: data.clientId,
      grant_type: data.grantType || "client_credentials",
      api_base_url: data.apiBaseUrl,
      webhook_url: data.webhookUrl,
    };
    if (data.clientSecret) row.client_secret = data.clientSecret;
    if (data.webhookSecret) row.webhook_secret = data.webhookSecret;

    if (existing) {
      const { error } = await db.from("kartapay_config").update(row as any).eq("id", existing.id);
      if (error) throw new Error(error.message);
    } else {
      const { error } = await db.from("kartapay_config").insert(row as any);
      if (error) throw new Error(error.message);
    }
    return { ok: true };
  });

export const resetKartapayConfig = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const db = await admin();
    await db.from("kartapay_config").delete().neq("id", "00000000-0000-0000-0000-000000000000");
    return { ok: true };
  });

async function fetchAccessToken(cfg: {
  token_url: string; client_id: string; client_secret: string; grant_type: string;
}) {
  const body = new URLSearchParams({
    grant_type: cfg.grant_type || "client_credentials",
    client_id: cfg.client_id,
    client_secret: cfg.client_secret,
  });
  const res = await fetch(cfg.token_url, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body,
  });
  const text = await res.text();
  let parsed: any = null;
  try { parsed = JSON.parse(text); } catch { /* keep raw */ }
  if (!res.ok) {
    throw new Error(parsed?.error_description || parsed?.message || text.slice(0, 300) || `HTTP ${res.status}`);
  }
  const token = parsed?.access_token;
  if (!token) throw new Error("Réponse KartaPay sans access_token");
  return { token, expiresIn: parsed?.expires_in ?? null };
}

export const testKartapayConnection = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const db = await admin();
    const { data: cfg } = await db.from("kartapay_config").select("*").limit(1).maybeSingle();
    if (!cfg?.token_url || !cfg.client_id || !cfg.client_secret) {
      return { ok: false, message: "Configuration incomplète : URL du token, Client ID et Client Secret sont requis." };
    }
    try {
      const { expiresIn } = await fetchAccessToken(cfg as any);
      return { ok: true, message: `Connexion réussie${expiresIn ? ` (jeton valide ${expiresIn}s)` : ""}` };
    } catch (err) {
      return { ok: false, message: err instanceof Error ? err.message : String(err) };
    }
  });

const PaymentSchema = z.object({
  amount: z.number().positive().max(1_000_000),
  currency: z.string().min(3).max(8).default("EUR"),
  description: z.string().max(300).default(""),
  customerEmail: z.string().email().optional(),
});

export const createKartapayPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => PaymentSchema.parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin();
    const { data: cfg } = await db.from("kartapay_config").select("*").limit(1).maybeSingle();
    const reference = `VS-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

    let status = "pending";
    let providerId: string | null = null;
    let checkoutUrl: string | null = null;
    let raw: unknown = null;

    if (cfg?.token_url && cfg.client_id && cfg.client_secret && cfg.api_base_url) {
      try {
        const { token } = await fetchAccessToken(cfg as any);
        const res = await fetch(`${cfg.api_base_url.replace(/\/$/, "")}/payments`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            merchant_id: cfg.merchant_id,
            reference,
            amount: data.amount,
            currency: data.currency,
            description: data.description,
            customer_email: data.customerEmail,
            callback_url: cfg.webhook_url || undefined,
          }),
        });
        const text = await res.text();
        try { raw = JSON.parse(text); } catch { raw = { body: text.slice(0, 1000) }; }
        if (!res.ok) {
          status = "failed";
        } else {
          const r = raw as any;
          providerId = r?.id ?? r?.payment_id ?? r?.data?.id ?? null;
          checkoutUrl = r?.checkout_url ?? r?.payment_url ?? r?.data?.checkout_url ?? null;
          status = r?.status ?? "processing";
        }
      } catch (err) {
        status = "failed";
        raw = { error: err instanceof Error ? err.message : String(err) };
      }
    } else {
      raw = { note: "KartaPay non configuré — paiement enregistré en attente." };
    }

    const { data: inserted, error } = await db
      .from("kartapay_payments")
      .insert({
        user_id: context.userId,
        reference,
        provider_payment_id: providerId,
        amount: data.amount,
        currency: data.currency,
        description: data.description,
        customer_email: data.customerEmail ?? null,
        status,
        checkout_url: checkoutUrl,
        raw_response: raw as any,
      })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return inserted;
  });

export const listKartapayPayments = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("kartapay_payments")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const refreshKartapayPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ reference: z.string().min(1).max(120) }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin();
    const { data: payment } = await db
      .from("kartapay_payments").select("*").eq("reference", data.reference).maybeSingle();
    if (!payment) throw new Error("Paiement introuvable");
    if (payment.user_id !== context.userId) {
      await assertAdmin(context.supabase, context.userId);
    }
    const { data: cfg } = await db.from("kartapay_config").select("*").limit(1).maybeSingle();
    if (!cfg?.api_base_url || !cfg.client_secret) return payment;
    try {
      const { token } = await fetchAccessToken(cfg as any);
      const res = await fetch(
        `${cfg.api_base_url.replace(/\/$/, "")}/payments/${payment.provider_payment_id ?? payment.reference}`,
        { headers: { Authorization: `Bearer ${token}`, Accept: "application/json" } },
      );
      const text = await res.text();
      let raw: any = null;
      try { raw = JSON.parse(text); } catch { raw = { body: text.slice(0, 1000) }; }
      if (res.ok) {
        const status = raw?.status ?? raw?.data?.status ?? payment.status;
        const { data: updated } = await db
          .from("kartapay_payments")
          .update({ status, raw_response: raw })
          .eq("id", payment.id)
          .select("*")
          .single();
        return updated ?? payment;
      }
    } catch { /* keep the stored status */ }
    return payment;
  });
