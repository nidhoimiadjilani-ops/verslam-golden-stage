import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useSlam } from "@/lib/slamStore";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowLeft, CalendarHeart, MapPin, Share2, Download, Check, UserPlus, UserMinus, Ticket, Minus, Plus, QrCode, ScanLine } from "lucide-react";
import { toast } from "sonner";
import { PaymentModal, type PaymentResult } from "@/components/PaymentModal";
import { format } from "@/lib/currency";
import { issueTickets, userTickets, ticketStats, type Ticket as TicketT } from "@/lib/tickets";
import { TicketQR } from "@/components/TicketQR";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/events/$id")({
  component: EventDetailPage,
});

function EventDetailPage() {
  const { id } = Route.useParams();
  const { state, currentUser } = useSlam();
  const event = state.events.find((e) => e.id === id);
  if (!event) throw notFound();

  const author = state.artists.find((a) => a.id === event.authorId);
  const priceEUR = event.priceEUR ?? 0;
  const isPaid = priceEUR > 0;

  // Attendees persist per-event in localStorage
  const storageKey = `verslam:attendees:${event.id}`;
  const [attendees, setAttendees] = useState<string[]>([]);
  const [myTicketList, setMyTicketList] = useState<TicketT[]>([]);
  const [stats, setStats] = useState(() => ticketStats(event.id));
  const [qty, setQty] = useState(1);
  const [payOpen, setPayOpen] = useState(false);
  const [showQR, setShowQR] = useState(false);
  // Official ticket category (price + quota live in the database).
  const [ticketTypeId, setTicketTypeId] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    if (!/^[0-9a-f-]{36}$/i.test(event.id)) return;
    void supabase
      .from("ticket_types")
      .select("id, price_eur")
      .eq("event_id", event.id)
      .order("price_eur", { ascending: true })
      .limit(1)
      .maybeSingle()
      .then(({ data }) => {
        if (alive) setTicketTypeId(data?.id ?? null);
      });
    return () => {
      alive = false;
    };
  }, [event.id]);
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) setAttendees(JSON.parse(raw));
    } catch {
      /* ignore */
    }
    if (currentUser) setMyTicketList(userTickets(event.id, currentUser.id));
    setStats(ticketStats(event.id));
  }, [storageKey, event.id, currentUser?.id]);

  const persist = (next: string[]) => {
    setAttendees(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  const isAttending = currentUser ? attendees.includes(currentUser.id) : false;
  const activeTickets = myTicketList.filter((t) => !t.used);
  const myTicketsCount = activeTickets.length;
  const isOrganizer = !!currentUser && (currentUser.id === event.authorId || currentUser.isAdmin);

  const toggleAttending = () => {
    if (!currentUser) {
      toast.error("Connecte-toi pour t'inscrire");
      return;
    }
    if (isAttending) {
      persist(attendees.filter((a) => a !== currentUser.id));
      toast.success("Inscription retirée");
    } else {
      if (isPaid) {
        setQty(1);
        setPayOpen(true);
        return;
      }
      persist([...attendees, currentUser.id]);
      toast.success("Tu es inscrit·e ✨");
    }
  };

  const onPaid = (r: PaymentResult) => {
    if (!currentUser) return;
    // Idempotent issuance — a retried "webhook" with the same txId never doubles.
    const txId = `tx_${event.id}_${currentUser.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    issueTickets({ eventId: event.id, userId: currentUser.id, qty, priceEUR, txId });
    persist(Array.from(new Set([...attendees, currentUser.id])));
    setMyTicketList(userTickets(event.id, currentUser.id));
    setStats(ticketStats(event.id));
    setShowQR(true);
    toast.success(
      qty > 1
        ? `${qty} billets réservés — ${format(r.amountInCurrency, r.currency)}`
        : `Billet réservé — ${format(r.amountInCurrency, r.currency)}`,
    );
  };

  const share = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    try {
      if (navigator.share) {
        await navigator.share({ title: event.title, text: event.description, url });
      } else {
        await navigator.clipboard.writeText(url);
        toast.success("Lien copié");
      }
    } catch {
      /* ignore */
    }
  };

  const downloadIcs = () => {
    const dt = (ms: number) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, "");
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//VerSlam//FR",
      "BEGIN:VEVENT",
      `UID:${event.id}@verslam`,
      `DTSTAMP:${dt(Date.now())}`,
      `DTSTART:${dt(event.startsAt)}`,
      `DTEND:${dt(event.startsAt + 2 * 60 * 60 * 1000)}`,
      `SUMMARY:${event.title.replace(/[\r\n]+/g, " ")}`,
      `LOCATION:${event.location.replace(/[\r\n]+/g, " ")}`,
      `DESCRIPTION:${event.description.replace(/[\r\n]+/g, "\\n")}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    const blob = new Blob([ics], { type: "text/calendar" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${event.title.replace(/\s+/g, "-").toLowerCase()}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const attendeeArtists = attendees
    .map((aid) => state.artists.find((a) => a.id === aid))
    .filter(Boolean);

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <Link
        to="/events"
        className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-accent"
      >
        <ArrowLeft className="h-3 w-3" /> Événements
      </Link>

      {event.posterUrl && (
        <img
          src={event.posterUrl}
          alt={event.title}
          className="mt-4 h-64 w-full rounded-2xl object-cover shadow-card-soft"
        />
      )}

      <h1 className="mt-6 text-3xl font-bold md:text-4xl">{event.title}</h1>

      <div className="mt-3 flex flex-wrap gap-4 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <CalendarHeart className="h-4 w-4 text-accent" />
          {new Date(event.startsAt).toLocaleString("fr-FR", {
            dateStyle: "full",
            timeStyle: "short",
          })}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <MapPin className="h-4 w-4 text-accent" />
          {event.location}
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-accent/10 px-2.5 py-0.5 font-semibold text-accent">
          <Ticket className="h-3.5 w-3.5" />
          {isPaid ? `${priceEUR} € / billet` : "Entrée libre"}
        </span>
      </div>

      {author && (
        <p className="mt-2 text-sm text-muted-foreground">
          Organisé par{" "}
          <Link
            to="/artists/$id"
            params={{ id: author.id }}
            className="text-accent hover:underline"
          >
            {author.displayName}
          </Link>
        </p>
      )}

      {event.description && (
        <p className="mt-6 whitespace-pre-wrap font-serif text-lg leading-relaxed">
          {event.description}
        </p>
      )}

      <div className="mt-8 flex flex-wrap gap-2">
        {isPaid && !isAttending && currentUser && (
          <div className="flex items-center gap-2 rounded-md border border-border bg-card px-2 py-1">
            <button
              type="button"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              className="grid h-7 w-7 place-items-center rounded hover:bg-accent/10"
              aria-label="Moins"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="min-w-[1.5rem] text-center text-sm font-semibold">{qty}</span>
            <button
              type="button"
              onClick={() => setQty((q) => Math.min(10, q + 1))}
              className="grid h-7 w-7 place-items-center rounded hover:bg-accent/10"
              aria-label="Plus"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
        <Button
          onClick={toggleAttending}
          className={isAttending ? "" : "bg-accent-gradient text-accent-foreground"}
          variant={isAttending ? "outline" : "default"}
        >
          {isAttending ? (
            <>
              <UserMinus className="mr-2 h-4 w-4" /> Se désinscrire
            </>
          ) : isPaid ? (
            <>
              <Ticket className="mr-2 h-4 w-4" /> Acheter {qty > 1 ? `${qty} billets` : "1 billet"} · {priceEUR * qty} €
            </>
          ) : (
            <>
              <UserPlus className="mr-2 h-4 w-4" /> Je participe
            </>
          )}
        </Button>
        <Button variant="outline" onClick={share}>
          <Share2 className="mr-2 h-4 w-4" /> Partager
        </Button>
        <Button variant="outline" onClick={downloadIcs}>
          <Download className="mr-2 h-4 w-4" /> Ajouter au calendrier
        </Button>
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(event.location)}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center rounded-md border border-border bg-background px-3 py-2 text-sm hover:border-accent"
        >
          <MapPin className="mr-2 h-4 w-4" /> Itinéraire
        </a>
      </div>

      {isOrganizer && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-lg border border-accent/30 bg-accent/5 px-4 py-3">
          <ScanLine className="h-5 w-5 text-accent" />
          <div className="flex-1 text-sm">
            <div className="font-semibold">Espace organisateur</div>
            <div className="text-xs text-muted-foreground">
              {stats.used}/{stats.total} billets validés · {stats.remaining} restants
            </div>
          </div>
          <Link
            to="/events/$id/validate"
            params={{ id: event.id }}
            className="inline-flex items-center rounded-md bg-accent-gradient px-3 py-2 text-sm font-semibold text-accent-foreground shadow-glow"
          >
            Scanner à l'entrée
          </Link>
        </div>
      )}

      {isPaid && myTicketList.length > 0 && (
        <Card className="mt-4 p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              <Ticket className="h-3.5 w-3.5" /> Mes billets ({myTicketsCount} valide{myTicketsCount > 1 ? "s" : ""})
            </h3>
            <Button size="sm" variant="outline" onClick={() => setShowQR((v) => !v)}>
              <QrCode className="mr-2 h-4 w-4" /> {showQR ? "Masquer" : "Afficher"} les QR
            </Button>
          </div>
          {showQR ? (
            <div className="flex flex-wrap justify-center gap-3">
              {myTicketList.map((t) => <TicketQR key={t.id} ticket={t} />)}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Présente le QR ou communique le code à 6 caractères à l'organisateur pour entrer.
            </p>
          )}
        </Card>
      )}

      <Card className="mt-8 p-5">
        <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          <Check className="h-3.5 w-3.5" /> Participants ({attendees.length})
        </h3>
        {attendeeArtists.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Sois le premier à t'inscrire.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {attendeeArtists.map((a) => (
              <Link
                key={a!.id}
                to="/artists/$id"
                params={{ id: a!.id }}
                className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-sm hover:border-accent"
              >
                {a!.avatarUrl ? (
                  <img src={a!.avatarUrl} alt="" className="h-5 w-5 rounded-full object-cover" />
                ) : (
                  <span>{a!.avatar}</span>
                )}
                {a!.displayName}
              </Link>
            ))}
          </div>
        )}
      </Card>

      {isPaid && (
        <PaymentModal
          open={payOpen}
          onOpenChange={setPayOpen}
          title={`Billet — ${event.title}`}
          description={`${qty} × ${priceEUR} € · ${event.location}`}
          amountEUR={priceEUR * qty}
          ctaLabel={qty > 1 ? `Payer ${qty} billets` : "Payer mon billet"}
          checkout={ticketTypeId ? { kind: "ticket", targetId: ticketTypeId, qty } : undefined}
          onSuccess={onPaid}
        />
      )}
    </main>
  );
}