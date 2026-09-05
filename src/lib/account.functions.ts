import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * Privileged account operations. The underlying SQL functions live in the
 * private schema and are only reachable with the service role, so the browser
 * can never call them directly — the caller's identity is verified here first.
 */
type AdminRpc = {
  rpc: (fn: string, args: Record<string, unknown>) => Promise<{ error: { message: string } | null }>;
};

export const deleteMyAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await (supabaseAdmin as unknown as AdminRpc).rpc("svc_delete_user_account", {
      _user_id: context.userId,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const completeOnboarding = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) =>
    z.object({ profileType: z.enum(["slameur", "chanteur", "fan"]) }).parse(data),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await (supabaseAdmin as unknown as AdminRpc).rpc("svc_complete_onboarding", {
      _user_id: context.userId,
      _profile_type: data.profileType,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });
