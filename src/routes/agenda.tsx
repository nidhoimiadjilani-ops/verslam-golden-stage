import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { listPublicEvents, listCourseSessions } from "@/lib/events.functions";
import { MonthCalendar } from "@/components/MonthCalendar";
import { Button } from "@/components/ui/button";
import { CalendarDays, MapPin, Ticket, Settings2 } from "lucide-react";

const eventsQuery = queryOptions({ queryKey: ["public-events"], queryFn: () => listPublicEvents() });
const coursesQuery = queryOptions({ queryKey: ["course-sessions"], queryFn: () => listCourseSessions() });

export const Route = createFileRoute("/agenda")({
  head: () => ({
    meta: [
      { title: "Agenda & billetterie — VerSlam" },
      { name: "description", content: "Calendrier des scènes slam, concerts, cours Chanteur et ateliers VerSlam avec réservation en ligne." },
      { property: "og:title", content: "Agenda & billetterie — VerSlam" },
      { property: "og:description", content: "Toutes les dates, lieux et prix des événements VerSlam, avec réservation de billets." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(eventsQuery),
      context.queryClient.ensureQueryData(coursesQuery),
    ]),
  errorComponent: () => <p className="p-10 text-center text-muted-foreground">Agenda indisponible pour le moment.</p>,
  notFoundComponent: () => <p className="p-10 text-center">Introuvable.</p>,
  component: AgendaPage,
});

const fmt = (iso: string) =>
  new Date(iso).toLocaleString("fr-FR", { weekday: "short", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

function AgendaPage() {
  const { data: events } = useSuspenseQuery(eventsQuery);
  const { data: courses } = useSuspenseQuery(coursesQuery);
  const navigate = useNavigate();
  const upcoming = events.filter((e) => new Date(e.startsAt).getTime() > Date.now() - 864e5);

  const items = [
    ...events.map((e) => ({ id: `e:${e.id}`, date: e.startsAt, label: e.title, tone: "event" as const })),
    ...courses.map((c) => ({ id: `c:${c.id}`, date: c.startsAt, label: c.title, tone: c.kind })),
  ];

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="eyebrow">Agenda</div>
          <h1 className="mt-2 text-4xl">Événements & billetterie</h1>
          <p className="mt-1 text-muted-foreground">Scènes, concerts, cours Chanteur et ateliers — réserve ta place.</p>
        </div>
        <Link to="/organisation">
          <Button variant="outline"><Settings2 className="mr-2 h-4 w-4" />Gérer mes événements</Button>
        </Link>
      </div>

      <div className="mt-6">
        <MonthCalendar
          items={items}
          onSelect={(id) => {
            if (id.startsWith("e:")) navigate({ to: "/billet/$id", params: { id: id.slice(2) } });
            else document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
          }}
        />
        <div className="mt-2 flex gap-4 text-xs text-muted-foreground">
          <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-accent" />Événement</span>
          <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-primary" />Cours Chanteur</span>
          <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-secondary" />Atelier</span>
        </div>
      </div>

      <h2 className="mt-10 text-2xl">Prochains événements</h2>
      {upcoming.length === 0 && <p className="mt-3 text-sm text-muted-foreground">Aucun événement programmé pour le moment.</p>}
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {upcoming.map((e) => {
          const left = Math.max(0, e.capacity - e.seatsTaken);
          return (
            <Link key={e.id} to="/billet/$id" params={{ id: e.id }} className="group rounded-2xl border border-border bg-card p-5 transition-colors hover:border-accent/50">
              <div className="flex items-center gap-2 text-xs text-accent"><CalendarDays className="h-3.5 w-3.5" />{fmt(e.startsAt)}</div>
              <div className="mt-2 text-lg font-semibold group-hover:text-accent">{e.title}</div>
              <div className="mt-1 flex items-center gap-1 text-sm text-muted-foreground"><MapPin className="h-3.5 w-3.5" />{e.location ?? "Lieu à préciser"}</div>
              <div className="mt-4 flex items-center justify-between text-sm">
                <span className="font-semibold">{e.priceEur > 0 ? `${e.priceEur.toFixed(2)} €` : "Gratuit"}</span>
                <span className={left === 0 ? "text-destructive" : "text-muted-foreground"}>
                  <Ticket className="mr-1 inline h-3.5 w-3.5" />{left === 0 ? "Complet" : `${left} places`}
                </span>
              </div>
            </Link>
          );
        })}
      </div>

      <h2 className="mt-10 text-2xl">Cours Chanteur & Atelier</h2>
      {courses.length === 0 && <p className="mt-3 text-sm text-muted-foreground">Aucun cours programmé.</p>}
      <div className="mt-4 space-y-2">
        {courses.map((c) => (
          <div id={`c:${c.id}`} key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card p-4">
            <div>
              <div className="text-xs uppercase tracking-wide text-accent">{c.kind === "chanteur" ? "Leçon Chanteur" : "Cours Atelier"} · {c.level}</div>
              <div className="font-semibold">{c.title}</div>
              {c.description && <p className="text-sm text-muted-foreground">{c.description}</p>}
            </div>
            <div className="text-right text-sm text-muted-foreground">
              <div>{fmt(c.startsAt)}</div>
              <div>{c.durationMinutes} min · {c.location ?? "En ligne"}</div>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
