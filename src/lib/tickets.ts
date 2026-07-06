// Local ticket store with idempotency + QR validation.
// Each purchase generates unique Ticket objects. Purchases are deduped by txId
// so retries of the same "webhook" / payment callback never credit twice.

export interface Ticket {
  id: string;         // unique ticket id, becomes the QR payload
  code: string;       // short human-readable code (for manual entry)
  eventId: string;
  userId: string;
  priceEUR: number;
  txId: string;       // idempotency key — one payment = one txId
  purchasedAt: number;
  used: boolean;
  usedAt?: number;
  usedBy?: string;    // artist/admin id who scanned it
}

const key = (eventId: string) => `verslam:tickets:v2:${eventId}`;

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try { return JSON.parse(raw) as T; } catch { return fallback; }
}

export function loadTickets(eventId: string): Ticket[] {
  if (typeof window === "undefined") return [];
  return safeParse<Ticket[]>(localStorage.getItem(key(eventId)), []);
}

export function saveTickets(eventId: string, tickets: Ticket[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(key(eventId), JSON.stringify(tickets));
}

function randCode(len = 6) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < len; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

export function ticketPayload(t: Ticket): string {
  // QR payload: compact JSON. Validator parses and matches by id + eventId.
  return JSON.stringify({ v: 1, e: t.eventId, i: t.id, c: t.code });
}

export function parsePayload(raw: string): { eventId: string; id: string; code: string } | null {
  try {
    const p = JSON.parse(raw);
    if (p && typeof p === "object" && p.e && p.i && p.c) {
      return { eventId: String(p.e), id: String(p.i), code: String(p.c) };
    }
  } catch {
    // fallback: raw code only
    const code = raw.trim().toUpperCase();
    if (/^[A-Z0-9]{4,10}$/.test(code)) return { eventId: "", id: "", code };
  }
  return null;
}

/**
 * Idempotent ticket issuance. Retries with the same txId never double-issue.
 * Returns the tickets that were newly issued (or the existing ones on retry).
 */
export function issueTickets(params: {
  eventId: string;
  userId: string;
  qty: number;
  priceEUR: number;
  txId: string;
}): Ticket[] {
  const { eventId, userId, qty, priceEUR, txId } = params;
  const list = loadTickets(eventId);
  const existing = list.filter((t) => t.txId === txId);
  if (existing.length > 0) return existing; // idempotent replay
  const now = Date.now();
  const issued: Ticket[] = Array.from({ length: qty }).map((_, i) => ({
    id: `tk_${now.toString(36)}_${Math.random().toString(36).slice(2, 8)}_${i}`,
    code: randCode(6),
    eventId,
    userId,
    priceEUR,
    txId,
    purchasedAt: now,
    used: false,
  }));
  saveTickets(eventId, [...list, ...issued]);
  return issued;
}

export function userTickets(eventId: string, userId: string): Ticket[] {
  return loadTickets(eventId).filter((t) => t.userId === userId);
}

export type ValidateResult =
  | { ok: true; ticket: Ticket; message: string }
  | { ok: false; ticket?: Ticket; message: string; reason: "not_found" | "wrong_event" | "already_used" };

/** Mark a ticket as used. Idempotent-safe: second scan returns "already_used". */
export function validateTicket(eventId: string, payload: string, scannerId: string): ValidateResult {
  const parsed = parsePayload(payload);
  if (!parsed) return { ok: false, message: "Code invalide", reason: "not_found" };
  const list = loadTickets(eventId);
  const t = list.find((x) => (parsed.id && x.id === parsed.id) || x.code === parsed.code);
  if (!t) return { ok: false, message: "Billet introuvable", reason: "not_found" };
  if (parsed.eventId && parsed.eventId !== eventId) {
    return { ok: false, ticket: t, message: "Billet d'un autre événement", reason: "wrong_event" };
  }
  if (t.used) {
    return { ok: false, ticket: t, message: `Déjà validé ${t.usedAt ? new Date(t.usedAt).toLocaleString("fr-FR") : ""}`, reason: "already_used" };
  }
  t.used = true;
  t.usedAt = Date.now();
  t.usedBy = scannerId;
  saveTickets(eventId, list);
  return { ok: true, ticket: t, message: "Billet validé ✓" };
}

export function ticketStats(eventId: string) {
  const list = loadTickets(eventId);
  return {
    total: list.length,
    used: list.filter((t) => t.used).length,
    remaining: list.filter((t) => !t.used).length,
  };
}