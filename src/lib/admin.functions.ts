import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export interface AdminMember {
  id: string;
  displayName: string;
  username: string | null;
  profileType: string | null;
  isPremiumArtist: boolean;
  isPremiumFan: boolean;
  createdAt: string;
  roles: string[];
}

export interface AdminTicket {
  id: string;
  code: string;
  status: string;
  amountEur: number;
  buyerId: string;
  buyerName: string | null;
  eventTitle: string | null;
  createdAt: string;
}

export interface AdminEvent {
  id: string;
  title: string;
  location: string | null;
  startsAt: string;
  authorId: string;
  authorName: string | null;
  ticketsSold: number;
}

export interface AdminOverview {
  members: AdminMember[];
  tickets: AdminTicket[];
  events: AdminEvent[];
  totals: { members: number; tickets: number; events: number; revenueEur: number };
}

type AdminClient = Awaited<
  typeof import("@/integrations/supabase/client.server")
>["supabaseAdmin"];

/** Throws unless the verified caller holds the admin role. */
async function assertAdmin(
  supabase: { from: (t: string) => any },
  userId: string,
): Promise<AdminClient> {
  const { data } = await supabase.from("user_roles").select("role").eq("user_id", userId);
  const isAdmin = (data ?? []).some((r: { role: string }) => r.role === "admin");
  if (!isAdmin) throw new Error("Accès réservé aux administrateurs.");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

export const getAdminOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<AdminOverview> => {
    const admin = await assertAdmin(context.supabase, context.userId);

    const [profilesRes, rolesRes, ticketsRes, eventsRes, paymentsRes] = await Promise.all([
      admin
        .from("profiles")
        .select("id, display_name, username, profile_type, is_premium_artist, is_premium_fan, created_at")
        .order("created_at", { ascending: false })
        .limit(500),
      admin.from("user_roles").select("user_id, role"),
      admin
        .from("tickets")
        .select("id, code, status, amount_eur, buyer_id, created_at, event_id")
        .order("created_at", { ascending: false })
        .limit(300),
      admin
        .from("events")
        .select("id, title, location, starts_at, author_id")
        .order("starts_at", { ascending: false })
        .limit(200),
      admin.from("payments").select("amount_eur, status").eq("status", "paid"),
    ]);

    const profiles = profilesRes.data ?? [];
    const nameOf = new Map(profiles.map((p) => [p.id, p.display_name as string]));
    const rolesOf = new Map<string, string[]>();
    for (const r of rolesRes.data ?? []) {
      rolesOf.set(r.user_id, [...(rolesOf.get(r.user_id) ?? []), r.role as string]);
    }
    const events = eventsRes.data ?? [];
    const eventTitle = new Map(events.map((e) => [e.id, e.title as string]));
    const tickets = ticketsRes.data ?? [];
    const soldPerEvent = new Map<string, number>();
    for (const t of tickets) soldPerEvent.set(t.event_id, (soldPerEvent.get(t.event_id) ?? 0) + 1);

    return {
      members: profiles.map((p) => ({
        id: p.id,
        displayName: p.display_name,
        username: p.username,
        profileType: p.profile_type,
        isPremiumArtist: !!p.is_premium_artist,
        isPremiumFan: !!p.is_premium_fan,
        createdAt: p.created_at,
        roles: rolesOf.get(p.id) ?? [],
      })),
      tickets: tickets.map((t) => ({
        id: t.id,
        code: t.code,
        status: t.status,
        amountEur: Number(t.amount_eur),
        buyerId: t.buyer_id,
        buyerName: nameOf.get(t.buyer_id) ?? null,
        eventTitle: eventTitle.get(t.event_id) ?? null,
        createdAt: t.created_at,
      })),
      events: events.map((e) => ({
        id: e.id,
        title: e.title,
        location: e.location,
        startsAt: e.starts_at,
        authorId: e.author_id,
        authorName: nameOf.get(e.author_id) ?? null,
        ticketsSold: soldPerEvent.get(e.id) ?? 0,
      })),
      totals: {
        members: profiles.length,
        tickets: tickets.length,
        events: events.length,
        revenueEur: (paymentsRes.data ?? []).reduce((s, p) => s + Number(p.amount_eur), 0),
      },
    };
  });

export const setMemberProfileType = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) =>
    z
      .object({ userId: z.string().uuid(), profileType: z.enum(["slameur", "chanteur", "fan"]) })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    const admin = await assertAdmin(context.supabase, context.userId);
    const { error } = await admin
      .from("profiles")
      .update({ profile_type: data.profileType, onboarded: true })
      .eq("id", data.userId);
    if (error) throw new Error(error.message);
    await admin.from("user_roles").delete().eq("user_id", data.userId).neq("role", "admin");
    await admin.from("user_roles").insert({ user_id: data.userId, role: data.profileType });
    return { ok: true };
  });

export const setTicketStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) =>
    z.object({ ticketId: z.string().uuid(), status: z.enum(["valid", "used", "void"]) }).parse(data),
  )
  .handler(async ({ data, context }) => {
    const admin = await assertAdmin(context.supabase, context.userId);
    const { error } = await admin
      .from("tickets")
      .update({
        status: data.status,
        used_at: data.status === "used" ? new Date().toISOString() : null,
        validated_by: data.status === "used" ? context.userId : null,
      })
      .eq("id", data.ticketId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteAdminEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => z.object({ eventId: z.string().uuid() }).parse(data))
  .handler(async ({ data, context }) => {
    const admin = await assertAdmin(context.supabase, context.userId);
    await admin.from("tickets").delete().eq("event_id", data.eventId);
    await admin.from("ticket_types").delete().eq("event_id", data.eventId);
    const { error } = await admin.from("events").delete().eq("id", data.eventId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
