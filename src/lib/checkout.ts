import { supabase } from "@/integrations/supabase/client";

/**
 * Server-controlled checkout.
 *
 * The browser never sends an amount: `checkout_start` resolves the official
 * price from the database (post price, ticket-type price, plan price), and
 * `checkout_confirm` is the only path that grants an entitlement
 * (post unlock, ticket issuance, premium flag, book purchase).
 */
export type CheckoutKind =
  | "post"
  | "ticket"
  | "album"
  | "book"
  | "premium_artist"
  | "premium_fan";

export interface CheckoutIntent {
  kind: CheckoutKind;
  /** Post id, ticket_type id, album id, book id — null for subscription plans. */
  targetId?: string | null;
  qty?: number;
  provider?: string;
  currency?: string;
}

export interface StartedCheckout {
  paymentId: string;
  amountEUR: number;
}

const isUuid = (v: unknown): v is string =>
  typeof v === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

/** True when the target lives in the database (vs. a local demo record). */
export function isServerTarget(intent: CheckoutIntent): boolean {
  if (intent.kind === "premium_artist" || intent.kind === "premium_fan") return true;
  return isUuid(intent.targetId);
}

export async function startCheckout(intent: CheckoutIntent): Promise<StartedCheckout> {
  const { data, error } = await supabase.rpc("checkout_start", {
    _kind: intent.kind,
    _target_id: (intent.targetId ?? null) as string,
    _qty: intent.qty ?? 1,
    _provider: intent.provider ?? "card",
    _currency: intent.currency ?? "EUR",
  });
  if (error) throw new Error(error.message);
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) throw new Error("Paiement impossible à ouvrir.");
  return {
    paymentId: (row as { payment_id: string }).payment_id,
    amountEUR: Number((row as { amount_eur: number }).amount_eur),
  };
}

export async function confirmCheckout(paymentId: string, providerRef?: string) {
  const { data, error } = await supabase.rpc("checkout_confirm", {
    _payment_id: paymentId,
    _provider_ref: providerRef ?? undefined,
  });
  if (error) throw new Error(error.message);
  return data as Record<string, unknown>;
}

/** Full flow used by the payment modal. Returns the grant payload. */
export async function runCheckout(intent: CheckoutIntent, providerRef?: string) {
  const started = await startCheckout(intent);
  return {
    ...started,
    grant: await confirmCheckout(started.paymentId, providerRef),
  };
}

/** Server-gated premium body. Returns null when the caller is not entitled. */
export async function fetchPremiumBody(postId: string): Promise<string | null> {
  if (!isUuid(postId)) return null;
  const { data } = await supabase
    .from("post_premium_body")
    .select("body")
    .eq("post_id", postId)
    .maybeSingle();
  return data?.body ?? null;
}

export async function hasPostAccess(postId: string): Promise<boolean> {
  if (!isUuid(postId)) return false;
  const { data } = await supabase.rpc("has_post_access", { _post_id: postId });
  return !!data;
}
