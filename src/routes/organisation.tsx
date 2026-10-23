import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  listManagedEvents,
  saveEvent,
  deleteManagedEvent,
  setRegistrationStatus,
  type ManagedEvent,
} from "@/lib/events.functions";
import { supabase } from "@/integrations/supabase/client";
import { MonthCalendar } from "@/components/MonthCalendar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Loader2, Plus, Pencil, Trash2, Users, ExternalLink, Shield } from "lucide-react";

export const Route = createFileRoute("/organisation")({
  head: () => ({
    meta: [
      { title: "Gestion des événements — VerSlam" },
      { name: "description", content: "Crée et gère tes événements VerSlam : dates, lieux, prix, capacité et réservations." },
      { property: "og:title", content: "Gestion des événements — VerSlam" },
      { property: "og:description", content: "Espace organisateur et administrateur pour les événements VerSlam." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: OrganisationPage,
});

type Form = {
  id?: string;
  title: string;
  description: string;
  location: string;
  address: string;
  startsAt: string;
  endsAt: string;
  priceEur: number;
  capacity: number;
  isPublished: boolean;
};

const empty: Form = { title: "", description: "", location: "", address: "", startsAt: "", endsAt: "", priceEur: 0, capacity: 100, isPublished: true };
const toLocal = (iso: string | null) => (iso ? new Date(new Date(iso).getTime() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16) : "");

export function EventsManager() {
  const load = useServerFn(listManagedEvents);
  const save = useServerFn(saveEvent);
  const remove = useServerFn(deleteManagedEvent);
  const setStatus = useServerFn(setRegistrationStatus);
  const [state, setState] = useState<"loading" | "signedout" | "denied" | "ready">("loading");
  const [data, setData] = useState<{ isAdmin: boolean; events: ManagedEvent[] }>({ isAdmin: false, events: [] });
  const [form, setForm] = useState<Form | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const { data: s } = await supabase.auth.getSession();
    if (!s.session) return setState("signedout");
    try {
      const r = await load();
      if (!r.canOrganize) return setState("denied");
      setData(r);
      setState("ready");
    } catch {
      setState("denied");
    }
  }, [load]);

  useEffect(() => { void refresh(); }, [refresh]);

  if (state === "loading") return <div className="flex justify-center py-16 text-muted-foreground"><Loader2 className="mr-2 h-5 w-5 animate-spin" />Chargement…</div>;
  if (state === "signedout") return <div className="py-16 text-center"><p>Connecte-toi pour gérer tes événements.</p><Link to="/auth"><Button className="mt-4">Connexion</Button></Link></div>;
  if (state === "denied") return <div className="py-16 text-center text-muted-foreground"><Shield className="mx-auto mb-3 h-8 w-8" />Réservé aux artistes organisateurs et aux administrateurs.</div>;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setBusy(true);
    try {
      await save({ data: form });
      toast.success(form.id ? "Événement mis à jour" : "Événement créé");
      setForm(null);
      await refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Enregistrement impossible");
    } finally { setBusy(false); }
  };

  const act = async (fn: () => Promise<unknown>, ok: string) => {
    try { await fn(); toast.success(ok); await refresh(); } catch (e) { toast.error(e instanceof Error ? e.message : "Action impossible"); }
  };

  return (
    <div className="space-y-6">
      <MonthCalendar
        items={data.events.map((e) => ({ id: e.id, date: e.startsAt, label: e.title }))}
        onSelect={(id) => setOpen(id)}
      />
      <div className="flex justify-between">
        <h2 className="text-2xl">{data.isAdmin ? "Tous les événements" : "Mes événements"}</h2>
        <Button onClick={() => setForm({ ...empty })} className="bg-accent-gradient text-accent-foreground"><Plus className="mr-1 h-4 w-4" />Nouvel événement</Button>
      </div>

      {form && (
        <form onSubmit={submit} className="grid gap-3 rounded-2xl border border-accent/40 bg-card p-5 sm:grid-cols-2">
          <div className="sm:col-span-2"><Label>Titre</Label><Input required maxLength={150} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
          <div className="sm:col-span-2"><Label>Description</Label><Textarea rows={4} maxLength={5000} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          <div><Label>Lieu</Label><Input maxLength={150} value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></div>
          <div><Label>Adresse</Label><Input maxLength={300} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
          <div><Label>Début</Label><Input type="datetime-local" required value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} /></div>
          <div><Label>Fin (facultatif)</Label><Input type="datetime-local" value={form.endsAt} onChange={(e) => setForm({ ...form, endsAt: e.target.value })} /></div>
          <div><Label>Prix (€)</Label><Input type="number" min={0} step="0.5" value={form.priceEur} onChange={(e) => setForm({ ...form, priceEur: Number(e.target.value) || 0 })} /></div>
          <div><Label>Capacité</Label><Input type="number" min={1} value={form.capacity} onChange={(e) => setForm({ ...form, capacity: Math.max(1, Number(e.target.value) || 1) })} /></div>
          <label className="flex items-center gap-2 text-sm"><Switch checked={form.isPublished} onCheckedChange={(v) => setForm({ ...form, isPublished: v })} />Publié</label>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <Button type="button" variant="outline" onClick={() => setForm(null)}>Annuler</Button>
            <Button type="submit" disabled={busy}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Enregistrer</Button>
          </div>
        </form>
      )}

      {data.events.length === 0 && <p className="text-sm text-muted-foreground">Aucun événement pour le moment.</p>}
      <div className="space-y-3">
        {data.events.map((e) => (
          <div key={e.id} className="rounded-2xl border border-border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-semibold">{e.title} {!e.isPublished && <span className="ml-1 text-xs text-muted-foreground">(brouillon)</span>}</div>
                <div className="text-xs text-muted-foreground">
                  {new Date(e.startsAt).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" })} · {e.location ?? "Lieu à préciser"} · {e.priceEur > 0 ? `${e.priceEur.toFixed(2)} €` : "Gratuit"} · {e.seatsTaken}/{e.capacity} places
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => setOpen(open === e.id ? null : e.id)}><Users className="mr-1 h-4 w-4" />Réservations ({e.registrations.length})</Button>
                <Link to="/billet/$id" params={{ id: e.id }}><Button size="sm" variant="ghost" aria-label="Voir la page"><ExternalLink className="h-4 w-4" /></Button></Link>
                <Button size="sm" variant="ghost" aria-label="Modifier" onClick={() => setForm({ id: e.id, title: e.title, description: e.description ?? "", location: e.location ?? "", address: e.address ?? "", startsAt: toLocal(e.startsAt), endsAt: toLocal(e.endsAt), priceEur: e.priceEur, capacity: e.capacity, isPublished: e.isPublished })}><Pencil className="h-4 w-4" /></Button>
                <Button size="sm" variant="ghost" aria-label="Supprimer" onClick={() => { if (confirm("Supprimer cet événement ?")) void act(() => remove({ data: { id: e.id } }), "Événement supprimé"); }}><Trash2 className="h-4 w-4 text-destructive" /></Button>
              </div>
            </div>
            {open === e.id && (
              <div className="mt-3 space-y-2 border-t border-border pt-3">
                {e.registrations.length === 0 && <p className="text-sm text-muted-foreground">Aucune réservation.</p>}
                {e.registrations.map((r) => (
                  <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <div><span className="font-medium">{r.fullName}</span> · {r.email}{r.phone ? ` · ${r.phone}` : ""} · {r.seats} place(s)</div>
                    <div className="flex gap-1">
                      {(["confirmed", "attended", "cancelled"] as const).map((s) => (
                        <Button key={s} size="sm" variant={r.status === s ? "default" : "outline"} onClick={() => void act(() => setStatus({ data: { id: r.id, status: s } }), "Statut mis à jour")}>
                          {s === "confirmed" ? "Confirmé" : s === "attended" ? "Présent" : "Annulé"}
                        </Button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function OrganisationPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <div className="eyebrow">Organisateur</div>
      <h1 className="mt-2 mb-6 text-4xl">Gestion des événements</h1>
      <EventsManager />
    </main>
  );
}
