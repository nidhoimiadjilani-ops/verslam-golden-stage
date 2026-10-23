import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  getAdminOverview,
  setMemberProfileType,
  setTicketStatus,
  deleteAdminEvent,
  type AdminOverview,
} from "@/lib/admin.functions";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Shield, Loader2, Users, Ticket, CalendarDays, Trash2 } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EventsManager } from "@/components/EventsManager";
import { CoursesManager } from "@/components/CoursesManager";
import { GraduationCap, CalendarRange } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/administration")({
  head: () => ({
    meta: [
      { title: "Administration — VerSlam" },
      { name: "description", content: "Gestion des profils, billets, événements et membres de VerSlam." },
      { property: "og:title", content: "Administration — VerSlam" },
      { property: "og:description", content: "Console d'administration réservée à l'équipe VerSlam." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdministrationPage,
});

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });

function AdministrationPage() {
  const load = useServerFn(getAdminOverview);
  const changeProfile = useServerFn(setMemberProfileType);
  const changeTicket = useServerFn(setTicketStatus);
  const removeEvent = useServerFn(deleteAdminEvent);

  const [data, setData] = useState<AdminOverview | null>(null);
  const [state, setState] = useState<"loading" | "denied" | "ready">("loading");

  const refresh = useCallback(async () => {
    const { data: session } = await supabase.auth.getSession();
    if (!session.session) return setState("denied");
    try {
      setData(await load({}));
      setState("ready");
    } catch {
      setState("denied");
    }
  }, [load]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  if (state === "denied") {
    return (
      <main className="mx-auto max-w-md px-4 py-20 text-center">
        <Shield className="mx-auto h-10 w-10 text-muted-foreground" />
        <h1 className="mt-4 text-2xl font-bold">Accès refusé</h1>
        <p className="mt-2 text-muted-foreground">Cette console est réservée aux administrateurs.</p>
        <Link to="/auth" className="mt-6 inline-block">
          <Button className="bg-accent-gradient text-accent-foreground">Connexion</Button>
        </Link>
      </main>
    );
  }

  if (!data) {
    return (
      <main className="flex justify-center px-4 py-24 text-muted-foreground">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Chargement…
      </main>
    );
  }

  const act = async (fn: () => Promise<unknown>, ok: string) => {
    try {
      await fn();
      toast.success(ok);
      await refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Action impossible.");
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <div className="eyebrow">Console</div>
      <h1 className="mt-2 text-4xl">Administration</h1>

      <div className="mt-6 grid gap-4 sm:grid-cols-4">
        {[
          { label: "Membres", value: data.totals.members },
          { label: "Billets", value: data.totals.tickets },
          { label: "Événements", value: data.totals.events },
          { label: "Recettes", value: `${data.totals.revenueEur.toFixed(2)} €` },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl border border-border bg-card p-4">
            <div className="text-2xl font-semibold">{s.value}</div>
            <div className="text-xs text-muted-foreground">{s.label}</div>
          </div>
        ))}
      </div>

      <Tabs defaultValue="membres" className="mt-8">
        <TabsList className="flex h-auto flex-wrap">
          <TabsTrigger value="membres"><Users className="mr-1 h-4 w-4" />Membres & profils</TabsTrigger>
          <TabsTrigger value="billets"><Ticket className="mr-1 h-4 w-4" />Billets</TabsTrigger>
          <TabsTrigger value="events"><CalendarDays className="mr-1 h-4 w-4" />Événements</TabsTrigger>
          <TabsTrigger value="agenda"><CalendarRange className="mr-1 h-4 w-4" />Agenda & réservations</TabsTrigger>
          <TabsTrigger value="cours"><GraduationCap className="mr-1 h-4 w-4" />Cours & calendrier</TabsTrigger>
        </TabsList>

        <TabsContent value="membres" className="mt-4 space-y-2">
          {data.members.map((m) => (
            <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
              <div>
                <div className="font-semibold">{m.displayName}</div>
                <div className="text-xs text-muted-foreground">
                  {m.username ? `@${m.username} · ` : ""}inscrit le {fmtDate(m.createdAt)}
                  {m.roles.includes("admin") ? " · admin" : ""}
                  {m.isPremiumArtist || m.isPremiumFan ? " · premium" : ""}
                </div>
              </div>
              <Select
                value={m.profileType ?? undefined}
                onValueChange={(v) =>
                  void act(
                    () => changeProfile({ data: { userId: m.id, profileType: v as "slameur" | "chanteur" | "fan" } }),
                    "Profil mis à jour",
                  )
                }
              >
                <SelectTrigger className="w-40"><SelectValue placeholder="Profil" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="slameur">Slameur</SelectItem>
                  <SelectItem value="chanteur">Chanteur</SelectItem>
                  <SelectItem value="fan">Autre</SelectItem>
                </SelectContent>
              </Select>
            </div>
          ))}
        </TabsContent>

        <TabsContent value="billets" className="mt-4 space-y-2">
          {data.tickets.length === 0 && <p className="text-sm text-muted-foreground">Aucun billet émis.</p>}
          {data.tickets.map((t) => (
            <div key={t.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
              <div>
                <div className="font-semibold">{t.eventTitle ?? "Événement"}</div>
                <div className="text-xs text-muted-foreground">
                  {t.code} · {t.buyerName ?? "Membre"} · {t.amountEur.toFixed(2)} € · {fmtDate(t.createdAt)}
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant={t.status === "used" ? "secondary" : "outline"}
                  onClick={() => void act(() => changeTicket({ data: { ticketId: t.id, status: "used" } }), "Billet marqué utilisé")}
                >
                  Utilisé
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void act(() => changeTicket({ data: { ticketId: t.id, status: "valid" } }), "Billet réactivé")}
                >
                  Valide
                </Button>
              </div>
            </div>
          ))}
        </TabsContent>

        <TabsContent value="events" className="mt-4 space-y-2">
          {data.events.length === 0 && <p className="text-sm text-muted-foreground">Aucun événement.</p>}
          {data.events.map((e) => (
            <div key={e.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
              <div>
                <div className="font-semibold">{e.title}</div>
                <div className="text-xs text-muted-foreground">
                  {fmtDate(e.startsAt)} · {e.location ?? "Lieu à préciser"} · {e.authorName ?? "Organisateur"} · {e.ticketsSold} billet(s)
                </div>
              </div>
              <Button
                size="sm"
                variant="destructive"
                onClick={() => void act(() => removeEvent({ data: { eventId: e.id } }), "Événement supprimé")}
              >
                <Trash2 className="mr-1 h-4 w-4" /> Supprimer
              </Button>
            </div>
          ))}
        </TabsContent>
        <TabsContent value="agenda" className="mt-4"><EventsManager /></TabsContent>
        <TabsContent value="cours" className="mt-4"><CoursesManager /></TabsContent>
      </Tabs>
    </main>
  );
}
