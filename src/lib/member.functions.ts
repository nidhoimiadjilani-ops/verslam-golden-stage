import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export interface MemberPayment {
  id: string;
  kind: string;
  amountEur: number;
  currency: string;
  status: string;
  createdAt: string;
}

export interface MemberTicket {
  id: string;
  code: string;
  status: string;
  amountEur: number;
  eventTitle: string | null;
  startsAt: string | null;
  createdAt: string;
}

export interface MemberInteraction {
  kind: "like" | "comment" | "favorite";
  label: string;
  createdAt: string;
  postId: string;
}

export interface MemberOverview {
  displayName: string;
  username: string | null;
  profileType: string | null;
  walletEur: number;
  currency: string;
  isPremiumArtist: boolean;
  isPremiumFan: boolean;
  trialEndsAt: string | null;
  payments: MemberPayment[];
  tickets: MemberTicket[];
  interactions: MemberInteraction[];
}

/** Everything the signed-in member sees on their own account page. */
export const getMemberOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<MemberOverview> => {
    const { supabase, userId } = context;

    const [profileRes, paymentsRes, ticketsRes, likesRes, commentsRes, favoritesRes] = await Promise.all([
      supabase
        .from("profiles")
        .select(
          "display_name, username, profile_type, preferred_currency, is_premium_artist, is_premium_fan, trial_ends_at",
        )
        .eq("id", userId)
        .maybeSingle(),
      supabase
        .from("payments")
        .select("id, kind, amount_eur, currency, status, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(100),
      supabase
        .from("tickets")
        .select("id, code, status, amount_eur, created_at, events(title, starts_at)")
        .eq("buyer_id", userId)
        .order("created_at", { ascending: false })
        .limit(100),
      supabase
        .from("post_likes")
        .select("post_id, created_at, posts(title)")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("comments")
        .select("post_id, body, created_at")
        .eq("author_id", userId)
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("favorites")
        .select("post_id, created_at, posts(title)")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

    // The wallet column is not readable through the member's own RLS role;
    // read it with the service client, strictly scoped to the caller's row.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: walletRow } = await supabaseAdmin
      .from("profiles")
      .select("wallet_balance_eur")
      .eq("id", userId)
      .maybeSingle();

    const p = profileRes.data;
    const interactions: MemberInteraction[] = [
      ...(likesRes.data ?? []).map((r) => ({
        kind: "like" as const,
        label: (r.posts as { title?: string } | null)?.title ?? "Publication",
        createdAt: r.created_at,
        postId: r.post_id,
      })),
      ...(commentsRes.data ?? []).map((r) => ({
        kind: "comment" as const,
        label: r.body.slice(0, 90),
        createdAt: r.created_at,
        postId: r.post_id,
      })),
      ...(favoritesRes.data ?? []).map((r) => ({
        kind: "favorite" as const,
        label: (r.posts as { title?: string } | null)?.title ?? "Publication",
        createdAt: r.created_at,
        postId: r.post_id,
      })),
    ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    return {
      displayName: p?.display_name ?? "Membre",
      username: p?.username ?? null,
      profileType: p?.profile_type ?? null,
      walletEur: Number(walletRow?.wallet_balance_eur ?? 0),
      currency: p?.preferred_currency ?? "EUR",
      isPremiumArtist: !!p?.is_premium_artist,
      isPremiumFan: !!p?.is_premium_fan,
      trialEndsAt: p?.trial_ends_at ?? null,
      payments: (paymentsRes.data ?? []).map((r) => ({
        id: r.id,
        kind: r.kind,
        amountEur: Number(r.amount_eur),
        currency: r.currency,
        status: r.status,
        createdAt: r.created_at,
      })),
      tickets: (ticketsRes.data ?? []).map((r) => {
        const ev = r.events as { title?: string; starts_at?: string } | null;
        return {
          id: r.id,
          code: r.code,
          status: r.status,
          amountEur: Number(r.amount_eur),
          eventTitle: ev?.title ?? null,
          startsAt: ev?.starts_at ?? null,
          createdAt: r.created_at,
        };
      }),
      interactions: interactions.slice(0, 60),
    };
  });
