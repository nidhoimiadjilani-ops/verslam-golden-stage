import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export interface PublicEvent {
  id: string;
  title: string;
  description: string | null;
  location: string | null;
  address: string | null;
  startsAt: string;
  endsAt: string | null;
  priceEur: number;
  capacity: number;
  posterPath: string | null;
  authorId: string;
  seatsTaken: number;
}

export interface CourseSession {
  id: string;
  kind: "chanteur" | "atelier";
  title: string;
  description: string | null;
  level: string;
  startsAt: string;
  durationMinutes: number;
  location: string | null;
  isPublished: boolean;
}

const EVENT_COLS =
  "id, title, description, location, address, starts_at, ends_at, price_eur, capacity, poster_path, author_id";

function mapEvent(e: any, seats = 0): PublicEvent {
  return {
    id: e.id,
    title: e.title,
    description: e.description,
    location: e.location,
    address: e.address,
    startsAt: e.starts_at,
    endsAt: e.ends_at,
    priceEur: Number(e.price_eur ?? 0),
    capacity: Number(e.capacity ?? 0),
    posterPath: e.poster_path,
    authorId: e.author_id,
    seatsTaken: seats,
  };
}

function mapCourse(c: any): CourseSession {
  return {
    id: c.id,
    kind: c.kind,
    title: c.title,
    description: c.description,
    level: c.level,
    startsAt: c.starts_at,
    durationMinutes: c.duration_minutes,
    location: c.location,
    isPublished: c.is_published,
  };
}

async function seatsByEvent(ids: string[]) {
  const map = new Map<string, number>();
  if (!ids.length) return map;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await (supabaseAdmin as any)
    .from("event_registrations")
    .select("event_id, seats")
    .in("event_id", ids)
    .neq("status", "cancelled");
  for (const r of data ?? []) map.set(r.event_id, (map.get(r.event_id) ?? 0) + Number(r.seats));
  return map;
}

function publicClient() {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient(process.env["SUPABASE_URL"]!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

/* ---------- Public reads ---------- */

export const listPublicEvents = createServerFn({ method: "GET" }).handler(
  async (): Promise<PublicEvent[]> => {
    const { data, error } = await (publicClient() as any)
      .from("events")
      .select(EVENT_COLS)
      .order("starts_at", { ascending: true })
      .limit(300);
    if (error) {
      console.error(error);
      return [];
    }
    const seats = await seatsByEvent((data ?? []).map((e: any) => e.id));
    return (data ?? []).map((e: any) => mapEvent(e, seats.get(e.id) ?? 0));
  },
);

export const getPublicEvent = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data }): Promise<PublicEvent | null> => {
    const { data: e } = await (publicClient() as any)
      .from("events")
      .select(EVENT_COLS)
      .eq("id", data.id)
      .maybeSingle();
    if (!e) return null;
    const seats = await seatsByEvent([e.id]);
    return mapEvent(e, seats.get(e.id) ?? 0);
  });

export const listCourseSessions = createServerFn({ method: "GET" }).handler(
  async (): Promise<CourseSession[]> => {
    const { data, error } = await (publicClient() as any)
      .from("course_sessions")
      .select("*")
      .order("starts_at", { ascending: true })
      .limit(300);
    if (error) {
      console.error(error);
      return [];
    }
    return (data ?? []).map(mapCourse);
  },
);

/* ---------- Registration (signed-in) ---------- */

export const registerForEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        eventId: z.string().uuid(),
        fullName: z.string().trim().min(2).max(100),
        email: z.string().trim().email().max(255),
        phone: z.string().trim().max(30).optional(),
        seats: z.number().int().min(1).max(10),
        message: z.string().trim().max(500).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const admin = supabaseAdmin as any;
    const { data: ev } = await admin
      .from("events")
      .select("id, capacity, starts_at, is_published")
      .eq("id", data.eventId)
      .maybeSingle();
    if (!ev || !ev.is_published) throw new Error("Événement introuvable.");
    if (new Date(ev.starts_at).getTime() < Date.now()) throw new Error("Cet événement est déjà passé.");
    const seats = await seatsByEvent([ev.id]);
    const { data: mine } = await admin
      .from("event_registrations")
      .select("id, seats, status")
      .eq("event_id", ev.id)
      .eq("user_id", context.userId)
      .maybeSingle();
    const already = mine && mine.status !== "cancelled" ? Number(mine.seats) : 0;
    if ((seats.get(ev.id) ?? 0) - already + data.seats > ev.capacity) {
      throw new Error("Plus assez de places disponibles.");
    }
    const row = {
      event_id: ev.id,
      user_id: context.userId,
      full_name: data.fullName,
      email: data.email,
      phone: data.phone || null,
      seats: data.seats,
      message: data.message || null,
      status: "confirmed",
    };
    const { error } = await admin
      .from("event_registrations")
      .upsert(row, { onConflict: "event_id,user_id" });
    if (error) throw new Error("Inscription impossible pour le moment.");
    return { ok: true };
  });

export const getMyRegistration = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ eventId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: r } = await (context.supabase as any)
      .from("event_registrations")
      .select("seats, status, created_at")
      .eq("event_id", data.eventId)
      .eq("user_id", context.userId)
      .maybeSingle();
    return r ? { seats: Number(r.seats), status: r.status as string } : null;
  });

/* ---------- Management (admin or organizer) ---------- */

async function getRole(supabase: any, userId: string) {
  const { data } = await supabase.from("user_roles").select("role").eq("user_id", userId);
  const roles = (data ?? []).map((r: any) => r.role as string);
  return { isAdmin: roles.includes("admin"), canOrganize: roles.some((r: string) => ["admin", "slameur", "chanteur"].includes(r)) };
}

const EventInput = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(2).max(150),
  description: z.string().trim().max(5000).optional().default(""),
  location: z.string().trim().max(150).optional().default(""),
  address: z.string().trim().max(300).optional().default(""),
  startsAt: z.string().min(10),
  endsAt: z.string().optional().default(""),
  priceEur: z.number().min(0).max(10000),
  capacity: z.number().int().min(1).max(100000),
  isPublished: z.boolean().default(true),
});

export interface ManagedEvent extends PublicEvent {
  isPublished: boolean;
  registrations: {
    id: string;
    fullName: string;
    email: string;
    phone: string | null;
    seats: number;
    status: string;
    createdAt: string;
  }[];
}

export const listManagedEvents = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ isAdmin: boolean; canOrganize: boolean; events: ManagedEvent[] }> => {
    const role = await getRole(context.supabase, context.userId);
    if (!role.canOrganize) return { ...role, events: [] };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const admin = supabaseAdmin as any;
    let q = admin.from("events").select(EVENT_COLS + ", is_published").order("starts_at", { ascending: true });
    if (!role.isAdmin) q = q.eq("author_id", context.userId);
    const { data: evs } = await q.limit(300);
    const ids = (evs ?? []).map((e: any) => e.id);
    const { data: regs } = ids.length
      ? await admin.from("event_registrations").select("*").in("event_id", ids).order("created_at", { ascending: false })
      : { data: [] };
    return {
      ...role,
      events: (evs ?? []).map((e: any) => {
        const r = (regs ?? []).filter((x: any) => x.event_id === e.id);
        const taken = r.filter((x: any) => x.status !== "cancelled").reduce((s: number, x: any) => s + Number(x.seats), 0);
        return {
          ...mapEvent(e, taken),
          isPublished: e.is_published,
          registrations: r.map((x: any) => ({
            id: x.id,
            fullName: x.full_name,
            email: x.email,
            phone: x.phone,
            seats: Number(x.seats),
            status: x.status,
            createdAt: x.created_at,
          })),
        };
      }),
    };
  });

export const saveEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => EventInput.parse(d))
  .handler(async ({ data, context }) => {
    const role = await getRole(context.supabase, context.userId);
    if (!role.canOrganize) throw new Error("Réservé aux organisateurs et administrateurs.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const admin = supabaseAdmin as any;
    const row = {
      title: data.title,
      description: data.description || null,
      location: data.location || null,
      address: data.address || null,
      starts_at: new Date(data.startsAt).toISOString(),
      ends_at: data.endsAt ? new Date(data.endsAt).toISOString() : null,
      price_eur: data.priceEur,
      capacity: data.capacity,
      is_published: data.isPublished,
    };
    if (data.id) {
      const { data: ex } = await admin.from("events").select("author_id").eq("id", data.id).maybeSingle();
      if (!ex) throw new Error("Événement introuvable.");
      if (!role.isAdmin && ex.author_id !== context.userId) throw new Error("Accès refusé.");
      const { error } = await admin.from("events").update(row).eq("id", data.id);
      if (error) throw new Error(error.message);
      return { id: data.id };
    }
    const { data: ins, error } = await admin
      .from("events")
      .insert({ ...row, author_id: context.userId })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return { id: ins.id as string };
  });

export const deleteManagedEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const role = await getRole(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const admin = supabaseAdmin as any;
    const { data: ex } = await admin.from("events").select("author_id").eq("id", data.id).maybeSingle();
    if (!ex) throw new Error("Événement introuvable.");
    if (!role.isAdmin && ex.author_id !== context.userId) throw new Error("Accès refusé.");
    await admin.from("tickets").delete().eq("event_id", data.id);
    await admin.from("ticket_types").delete().eq("event_id", data.id);
    const { error } = await admin.from("events").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const setRegistrationStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ id: z.string().uuid(), status: z.enum(["confirmed", "cancelled", "attended"]) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const role = await getRole(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const admin = supabaseAdmin as any;
    const { data: reg } = await admin.from("event_registrations").select("event_id").eq("id", data.id).maybeSingle();
    if (!reg) throw new Error("Inscription introuvable.");
    const { data: ev } = await admin.from("events").select("author_id").eq("id", reg.event_id).maybeSingle();
    if (!role.isAdmin && ev?.author_id !== context.userId) throw new Error("Accès refusé.");
    const { error } = await admin.from("event_registrations").update({ status: data.status }).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/* ---------- Courses (admin only) ---------- */

const CourseInput = z.object({
  id: z.string().uuid().optional(),
  kind: z.enum(["chanteur", "atelier"]),
  title: z.string().trim().min(2).max(150),
  description: z.string().trim().max(3000).optional().default(""),
  level: z.enum(["Débutant", "Intermédiaire", "Confirmé"]),
  startsAt: z.string().min(10),
  durationMinutes: z.number().int().min(5).max(600),
  location: z.string().trim().max(150).optional().default(""),
  isPublished: z.boolean().default(true),
});

async function requireAdmin(supabase: any, userId: string) {
  const role = await getRole(supabase, userId);
  if (!role.isAdmin) throw new Error("Accès réservé aux administrateurs.");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin as any;
}

export const listAllCourses = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<CourseSession[]> => {
    const admin = await requireAdmin(context.supabase, context.userId);
    const { data } = await admin.from("course_sessions").select("*").order("starts_at", { ascending: true });
    return (data ?? []).map(mapCourse);
  });

export const saveCourse = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => CourseInput.parse(d))
  .handler(async ({ data, context }) => {
    const admin = await requireAdmin(context.supabase, context.userId);
    const row = {
      kind: data.kind,
      title: data.title,
      description: data.description || null,
      level: data.level,
      starts_at: new Date(data.startsAt).toISOString(),
      duration_minutes: data.durationMinutes,
      location: data.location || null,
      is_published: data.isPublished,
    };
    const { error } = data.id
      ? await admin.from("course_sessions").update(row).eq("id", data.id)
      : await admin.from("course_sessions").insert({ ...row, created_by: context.userId });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteCourse = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const admin = await requireAdmin(context.supabase, context.userId);
    const { error } = await admin.from("course_sessions").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
