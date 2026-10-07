import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { getPublicEvent, registerForEvent, getMyRegistration } from "@/lib/events.functions";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CalendarDays, MapPin, Euro, Users, CheckCircle2, Loader2, ArrowLeft } from "lucide-react";

const eventQuery = (id: string) =>
  queryOptions({
    queryKey: ["public-event", id],
    queryFn: async () => {
      const e = await getPublicEvent({ data: { id } });
      if (!e) throw notFound();
      return e;
    },
  });

export const Route = createFileRoute("/billet/$id")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(eventQuery(params.id)),
  head: ({ loaderData }) =>
    loaderData
      ? {
          meta: [
            { title: `${loaderData.title} — Billet VerSlam` },
            { name: "description", content: (loaderData.description ?? `Réserve ta place pour ${loaderData.title}.`).slice(0, 155) },
            { property: "og:title", content: `${loaderData.title} — Billet VerSlam` },
            { property: "og:description", content: (loaderData.description ?? "Réserve ta place sur VerSlam.").slice(0, 155) },
            { property: "og:type", content: "website" },
            { name: "twitter:card", content: "summary" },
          ],
        }
      : { meta: [{ title: "Billet indisponible — VerSlam" }, { name: "robots", content: "noindex" }] },
  errorComponent: () => <p className="p-10 text-center text-muted-foreground">Billet indisponible pour le moment.</p>,
  notFoundComponent: () => (
    <div className="p-10 text-center">
      <p>Cet événement n'existe pas ou n'est plus publié.</p>
      <Link to="/agenda" className="mt-4 inline-block text-accent">Voir l'agenda</Link>
    </div>
  ),
  component: BilletPage,
});

function BilletPage() {
  const { id } = Route.useParams();
  const { data: ev } = useSuspenseQuery(eventQuery(id));
  const qc = useQueryClient();
  const register = useServerFn(registerForEvent);
  const mine = useServerFn(getMyRegistration);

  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [existing, setExisting] = useState<{ seats: number; status: string } | null>(null);
  const [form, setForm] = useState({ fullName: "", email: "", phone: "", seats: 1, message: "" });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void supabase.auth.getSession().then(async ({ data }) => {
      const u = data.session?.user;
      setSignedIn(!!u);
      if (!u) return;
      setForm((f) => ({ ...f, email: f.email || u.email || "", fullName: f.fullName || (u.user_metadata?.full_name ?? "") }));
      try { setExisting(await mine({ data: { eventId: id } })); } catch { /* ignore */ }
    });
  }, [id, mine]);

  const left = Math.max(0, ev.capacity - ev.seatsTaken);
  const past = new Date(ev.startsAt).getTime() < Date.now();
  const total = ev.priceEur * form.seats;
  const dateStr = new Date(ev.startsAt).toLocaleString("fr-FR", { dateStyle: "full", timeStyle: "short" });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await register({ data: { eventId: id, ...form, phone: form.phone || undefined, message: form.message || undefined } });
      toast.success("Inscription confirmée !");
      setExisting({ seats: form.seats, status: "confirmed" });
      await qc.invalidateQueries({ queryKey: ["public-event", id] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Inscription impossible.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <Link to="/agenda" className="inline-flex items-center text-sm text-muted-foreground hover:text-accent">
        <ArrowLeft className="mr-1 h-4 w-4" />Agenda
      </Link>
      <div className="mt-4 grid gap-8 lg:grid-cols-[1fr_380px]">
        <section>
          <div className="eyebrow">Billet</div>
          <h1 className="mt-2 text-4xl">{ev.title}</h1>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <Info icon={<CalendarDays className="h-4 w-4" />} label="Date" value={dateStr} />
            <Info icon={<MapPin className="h-4 w-4" />} label="Lieu" value={[ev.location, ev.address].filter(Boolean).join(" — ") || "À préciser"} />
            <Info icon={<Euro className="h-4 w-4" />} label="Prix" value={ev.priceEur > 0 ? `${ev.priceEur.toFixed(2)} € / place` : "Gratuit"} />
            <Info icon={<Users className="h-4 w-4" />} label="Places" value={left === 0 ? "Complet" : `${left} sur ${ev.capacity} disponibles`} />
          </div>
          <h2 className="mt-8 text-xl">Description</h2>
          <p className="mt-2 whitespace-pre-line text-muted-foreground">{ev.description || "Description à venir."}</p>
        </section>

        <aside className="h-fit rounded-2xl border border-border bg-card p-5">
          <h2 className="text-lg font-semibold">Inscription</h2>
          {existing && existing.status !== "cancelled" ? (
            <div className="mt-4 rounded-xl bg-accent/10 p-4 text-sm">
              <CheckCircle2 className="mb-2 h-5 w-5 text-accent" />
              Tu es inscrit·e pour {existing.seats} place(s). À bientôt !
            </div>
          ) : past ? (
            <p className="mt-4 text-sm text-muted-foreground">Cet événement est terminé.</p>
          ) : left === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">Complet — plus de places disponibles.</p>
          ) : signedIn === false ? (
            <div className="mt-4 text-sm">
              <p className="text-muted-foreground">Connecte-toi pour réserver ta place.</p>
              <Link to="/auth"><Button className="mt-3 w-full bg-accent-gradient text-accent-foreground">Se connecter</Button></Link>
            </div>
          ) : (
            <form onSubmit={submit} className="mt-4 space-y-3">
              <div><Label htmlFor="fn">Nom complet</Label><Input id="fn" required maxLength={100} value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></div>
              <div><Label htmlFor="em">E-mail</Label><Input id="em" type="email" required maxLength={255} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
              <div><Label htmlFor="ph">Téléphone (facultatif)</Label><Input id="ph" maxLength={30} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
              <div><Label htmlFor="se">Nombre de places</Label><Input id="se" type="number" min={1} max={Math.min(10, left)} value={form.seats} onChange={(e) => setForm({ ...form, seats: Math.max(1, Math.min(10, Number(e.target.value) || 1)) })} /></div>
              <div><Label htmlFor="ms">Message (facultatif)</Label><Textarea id="ms" maxLength={500} rows={3} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></div>
              <div className="flex justify-between border-t border-border pt-3 text-sm"><span>Total</span><span className="font-semibold">{total > 0 ? `${total.toFixed(2)} €` : "Gratuit"}</span></div>
              <Button type="submit" disabled={busy || signedIn === null} className="w-full bg-accent-gradient text-accent-foreground">
                {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Confirmer l'inscription
              </Button>
              {total > 0 && <p className="text-xs text-muted-foreground">Le règlement se fait sur place à l'entrée.</p>}
            </form>
          )}
        </aside>
      </div>
    </main>
  );
}

function Info({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-3">
      <div className="flex items-center gap-1.5 text-xs uppercase tracking-wide text-accent">{icon}{label}</div>
      <div className="mt-1 text-sm">{value}</div>
    </div>
  );
}
