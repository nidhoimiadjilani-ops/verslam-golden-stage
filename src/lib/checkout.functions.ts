import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * Server-side checkout bridge.
 *
 * The database checkout functions are executable by the service role only,
 * so the browser can no longer call them directly. These server functions
 * verify the session, then invoke the checkout with the verified user id —
 * the amount is always resolved server-side from official prices.
 */

type RpcResult = { data: unknown; error: { message: string } | null };
type Rpc = (fn: string, args: Record<string, unknown>) => Promise<RpcResult>;
type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

async function adminRpc(): Promise<Rpc> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin.rpc.bind(supabaseAdmin) as unknown as Rpc;
}

const startSchema = z.object({
  kind: z.enum(["post", "ticket", "album", "book", "premium_artist", "premium_fan"]),
  targetId: z.string().uuid().nullable(),
  qty: z.number().int().min(1).max(20),
  provider: z.string().max(30),
  currency: z.string().max(8),
});

export const checkoutStartFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) => startSchema.parse(raw))
  .handler(async ({ data, context }) => {
    const rpc = await adminRpc();
    const { data: rows, error } = await rpc("checkout_start", {
      _user_id: context.userId,
      _kind: data.kind,
      _target_id: data.targetId,
      _qty: data.qty,
      _provider: data.provider,
      _currency: data.currency,
    });
    if (error) throw new Error(error.message);
    const row = Array.isArray(rows) ? rows[0] : rows;
    if (!row) throw new Error("Paiement impossible à ouvrir.");
    const r = row as { payment_id: string; amount_eur: number };
    return { paymentId: r.payment_id, amountEUR: Number(r.amount_eur) };
  });

const confirmSchema = z.object({
  paymentId: z.string().uuid(),
  providerRef: z.string().max(200).optional(),
});

export const checkoutConfirmFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) => confirmSchema.parse(raw))
  .handler(async ({ data, context }) => {
    const rpc = await adminRpc();
    const { data: grant, error } = await rpc("checkout_confirm", {
      _user_id: context.userId,
      _payment_id: data.paymentId,
      _provider_ref: data.providerRef ?? null,
    });
    if (error) throw new Error(error.message);
    return (grant ?? {}) as Record<string, unknown>;
  });
