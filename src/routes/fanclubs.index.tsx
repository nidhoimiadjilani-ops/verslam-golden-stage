import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Users, Plus, Lock, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useSlam } from "@/lib/slamStore";
import { convert, format } from "@/lib/currency";

export const Route = createFileRoute("/fanclubs/")({
  head: () => ({
    meta: [
      { title: "Fan-clubs — VerSlam" },
      { name: "description", content: "Rejoins les fan-clubs des slameurs et chanteurs : coulisses, inédits et lives privés." },
      { property: "og:title", content: "Fan-clubs VerSlam" },
      { property: "og:description", content: "Les cercles privés des artistes VerSlam : inédits, coulisses et échanges directs." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: FanClubsPage,
});

function FanClubsPage() {
  const { state, currentUser, createFanClub } = useSlam();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [bannerUrl, setBannerUrl] = useState("");
  const [priceEUR, setPriceEUR] = useState(3);

  const canCreate = currentUser && currentUser.role !== "fan";

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const id = createFanClub({ name, description, bannerUrl: bannerUrl.trim() || undefined, priceEUR });
    if (id) {
      toast.success("Fan-club créé 🎉");
      setOpen(false);
      setName(""); setDescription(""); setBannerUrl(""); setPriceEUR(3);
    }
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <header className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-xs font-medium text-accent">
            <Users className="h-3.5 w-3.5" /> Cercles privés
          </div>
          <h1 className="mt-3 text-3xl font-bold md:text-4xl">Fan-clubs</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Réservés aux artistes : crée ton cercle, partage tes inédits, fédère tes fans.
          </p>
        </div>
        {canCreate && (
          <Button onClick={() => setOpen((o) => !o)} className="bg-accent-gradient text-accent-foreground">
            <Plus className="mr-2 h-4 w-4" /> Créer mon fan-club
          </Button>
        )}
      </header>

      {open && canCreate && (
        <form onSubmit={submit} className="mt-6 grid gap-3 rounded-2xl border border-border bg-card p-5 shadow-card-soft sm:grid-cols-2">
          <div><Label>Nom du club</Label><Input value={name} onChange={(e) => setName(e.target.value)} required /></div>
          <div><Label>Cotisation (€, 0 = gratuit)</Label><Input type="number" min={0} max={99} value={priceEUR} onChange={(e) => setPriceEUR(Number(e.target.value))} /></div>
          <div className="sm:col-span-2"><Label>Bannière (URL)</Label><Input value={bannerUrl} onChange={(e) => setBannerUrl(e.target.value)} placeholder="https://…" /></div>
          <div className="sm:col-span-2"><Label>Description</Label><Textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} /></div>
          <div className="sm:col-span-2"><Button type="submit" className="bg-accent-gradient text-accent-foreground">Créer</Button></div>
        </form>
      )}

      <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {state.fanClubs.length === 0 && (
          <p className="text-sm text-muted-foreground">Aucun fan-club pour l'instant.</p>
        )}
        {state.fanClubs.map((c) => {
          const owner = state.artists.find((a) => a.id === c.ownerId);
          const member = currentUser && (c.ownerId === currentUser.id || c.members.includes(currentUser.id));
          return (
            <article key={c.id} className="overflow-hidden rounded-2xl border border-border bg-card shadow-card-soft transition-transform hover:-translate-y-0.5">
              {c.bannerUrl && <img src={c.bannerUrl} alt={c.name} className="h-32 w-full object-cover" loading="lazy" />}
              <div className="p-5">
                <h2 className="text-lg font-bold">{c.name}</h2>
                <p className="text-xs text-muted-foreground">par {owner?.displayName ?? "—"}</p>
                <p className="mt-2 line-clamp-2 text-sm text-foreground/80">{c.description}</p>
                <div className="mt-4 flex items-center justify-between">
                  <span className="text-sm font-semibold text-gradient">
                    {c.priceEUR ? format(convert(c.priceEUR, "EUR", state.currency), state.currency) + " / accès" : "Gratuit"}
                  </span>
                  <span className="text-xs text-muted-foreground">{c.members.length} membre{c.members.length > 1 ? "s" : ""}</span>
                </div>
                <Link to="/fanclubs/$id" params={{ id: c.id }} className="mt-4 block">
                  <Button className="w-full bg-accent-gradient text-accent-foreground">
                    {member ? <><Sparkles className="mr-1 h-4 w-4" /> Entrer</> : <><Lock className="mr-1 h-4 w-4" /> Découvrir</>}
                  </Button>
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </main>
  );
}