import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useSlam } from "@/lib/slamStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CalendarHeart, MapPin, Plus, Trash2, ArrowRight, Upload, Loader2, Search, Ticket } from "lucide-react";
import { ShareButton } from "@/components/ShareButton";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/events")({
  head: () => ({
    meta: [
      { title: "Événements — VerSlam" },
      { name: "description", content: "Affiches, scènes ouvertes et battles de slam. Publie ton événement." },
      { property: "og:title", content: "Événements — VerSlam" },
      { property: "og:description", content: "Scènes ouvertes, battles et festivals de slam près de chez toi." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: EventsPage,
});

function EventsPage() {
  const { state, currentUser, createEvent, deleteEvent } = useSlam();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [posterUrl, setPosterUrl] = useState("");
  const [priceEUR, setPriceEUR] = useState<string>("");
  const [uploading, setUploading] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"upcoming" | "past" | "mine" | "all">("upcoming");

  const uploadPoster = async (file: File) => {
    if (!currentUser) return;
    if (!file.type.startsWith("image/")) return toast.error("Format image requis.");
    if (file.size > 8 * 1024 * 1024) return toast.error("Image max 8 Mo.");
    setUploading(true);
    try {
      const ext = file.name.split(".").pop() || "jpg";
      const path = `${currentUser.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error: upErr } = await supabase.storage.from("event-posters").upload(path, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type,
      });
      if (upErr) throw upErr;
      const { data: signed } = await supabase.storage.from("event-posters").createSignedUrl(path, 60 * 60 * 24 * 365);
      if (signed?.signedUrl) {
        setPosterUrl(signed.signedUrl);
        toast.success("Affiche envoyée ✔");
      }
    } catch (e: any) {
      toast.error(e?.message || "Envoi impossible.");
    } finally {
      setUploading(false);
    }
  };

  const canPublish = currentUser && currentUser.role !== "fan";

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !location.trim() || !startsAt) return;
    const id = createEvent({
      title: title.trim(),
      description: description.trim(),
      location: location.trim(),
      startsAt: new Date(startsAt).getTime(),
      posterUrl: posterUrl.trim() || undefined,
      priceEUR: priceEUR.trim() ? Math.max(0, Number(priceEUR)) : undefined,
    });
    if (id) {
      toast.success("Événement publié !");
      setOpen(false);
      setTitle(""); setDescription(""); setLocation(""); setStartsAt(""); setPosterUrl(""); setPriceEUR("");
    }
  };

  const sorted = useMemo(() => {
    const now = Date.now();
    const q = query.trim().toLowerCase();
    return state.events
      .filter((ev) => {
        if (filter === "upcoming" && ev.startsAt < now) return false;
        if (filter === "past" && ev.startsAt >= now) return false;
        if (filter === "mine" && ev.authorId !== currentUser?.id) return false;
        if (!q) return true;
        return [ev.title, ev.location, ev.description].some((f) => (f ?? "").toLowerCase().includes(q));
      })
      .sort((a, b) => (filter === "past" ? b.startsAt - a.startsAt : a.startsAt - b.startsAt));
  }, [state.events, query, filter, currentUser?.id]);

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <header className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-xs font-medium text-accent">
            <CalendarHeart className="h-3.5 w-3.5" /> Agenda VerSlam
          </div>
          <h1 className="mt-3 text-3xl font-bold md:text-4xl">Événements & affiches</h1>
          <p className="mt-1 text-sm text-muted-foreground">Scènes ouvertes, battles, festivals — publiés par la communauté.</p>
        </div>
        {canPublish && (
          <Button onClick={() => setOpen((o) => !o)} className="bg-accent-gradient text-accent-foreground">
            <Plus className="mr-2 h-4 w-4" /> Publier un événement
          </Button>
        )}
      </header>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher un événement, une ville…"
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {([
            ["upcoming", "À venir"],
            ["past", "Passés"],
            ...(currentUser ? [["mine", "Les miens"] as const] : []),
            ["all", "Tous"],
          ] as const).map(([key, label]) => (
            <Button
              key={key}
              size="sm"
              variant={filter === key ? "default" : "outline"}
              className={filter === key ? "bg-accent-gradient text-accent-foreground" : ""}
              onClick={() => setFilter(key)}
            >
              {label}
            </Button>
          ))}
        </div>
      </div>

      {open && canPublish && (
        <form onSubmit={submit} className="mt-6 grid gap-3 rounded-2xl border border-border bg-card p-5 shadow-card-soft sm:grid-cols-2">
          <div className="sm:col-span-2"><Label>Titre</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} required /></div>
          <div><Label>Lieu</Label><Input value={location} onChange={(e) => setLocation(e.target.value)} required /></div>
          <div><Label>Date</Label><Input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} required /></div>
          <div>
            <Label>Prix du billet (€)</Label>
            <Input
              type="number"
              min={0}
              step="0.5"
              value={priceEUR}
              onChange={(e) => setPriceEUR(e.target.value)}
              placeholder="0 = gratuit"
            />
          </div>
          <div className="sm:col-span-2">
            <Label>Affiche</Label>
            <label className="mt-1 flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-muted/30 px-4 py-6 text-sm text-muted-foreground transition-colors hover:border-accent/60 hover:bg-accent/5">
              {uploading ? (
                <><Loader2 className="h-4 w-4 animate-spin" /> Envoi en cours…</>
              ) : posterUrl ? (
                <><Upload className="h-4 w-4 text-accent" /> Remplacer l'affiche</>
              ) : (
                <><Upload className="h-4 w-4" /> Choisir une image d'affiche (.jpg, .png, .webp)</>
              )}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                disabled={uploading}
                onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadPoster(f); }}
              />
            </label>
            <div className="mt-2 text-xs text-muted-foreground">— ou colle une URL —</div>
            <Input value={posterUrl} onChange={(e) => setPosterUrl(e.target.value)} placeholder="https://…" className="mt-1" />
            {posterUrl && <img src={posterUrl} alt="Aperçu affiche" className="mt-3 max-h-48 w-full rounded-lg object-cover" />}
          </div>
          <div className="sm:col-span-2"><Label>Description</Label><Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} /></div>
          <div className="sm:col-span-2"><Button type="submit" className="bg-accent-gradient text-accent-foreground">Publier</Button></div>
        </form>
      )}

      <div className="mt-8 grid gap-5 md:grid-cols-2">
        {sorted.length === 0 && (
          <p className="text-sm text-muted-foreground md:col-span-2">Aucun événement ne correspond à ta recherche.</p>
        )}
        {sorted.map((ev) => {
          const author = state.artists.find((a) => a.id === ev.authorId);
          const isMine = currentUser?.id === ev.authorId || currentUser?.isAdmin;
          return (
            <article key={ev.id} className="overflow-hidden rounded-2xl border border-border bg-card shadow-card-soft">
              {ev.posterUrl && <img src={ev.posterUrl} alt={ev.title} className="h-48 w-full object-cover" loading="lazy" />}
              <div className="p-5">
                <h2 className="text-xl font-bold">{ev.title}</h2>
                <div className="mt-1 flex flex-wrap gap-3 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1"><CalendarHeart className="h-3 w-3" />{new Date(ev.startsAt).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" })}</span>
                  <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{ev.location}</span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-accent/40 bg-accent/10 px-2 py-0.5 font-semibold text-accent">
                    {ev.priceEUR && ev.priceEUR > 0 ? `Billet ${ev.priceEUR} €` : "Entrée libre"}
                  </span>
                </div>
                {ev.description && <p className="mt-3 text-sm text-foreground/80">{ev.description}</p>}
                <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                  <span>par {author ? <Link to="/artists/$id" params={{ id: author.id }} className="text-accent hover:underline">{author.displayName}</Link> : "—"}</span>
                  <div className="flex items-center gap-2">
                    <ShareButton
                      path={`/events/${ev.id}`}
                      title={`${ev.title} — VerSlam`}
                      text={`${ev.title} · ${ev.location}`}
                      variant="ghost"
                      size="sm"
                    />
                    {isMine && (
                      <button onClick={() => deleteEvent(ev.id)} className="inline-flex items-center gap-1 text-destructive hover:underline">
                        <Trash2 className="h-3 w-3" /> Supprimer
                      </button>
                    )}
                    <Link to="/events/$id" params={{ id: ev.id }}>
                      <Button size="sm" className="bg-accent-gradient text-accent-foreground">
                        {ev.priceEUR && ev.priceEUR > 0 ? <Ticket className="mr-1 h-3.5 w-3.5" /> : null}
                        {ev.priceEUR && ev.priceEUR > 0 ? "Billets" : "Détails"}
                        <ArrowRight className="ml-1 h-3 w-3" />
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </main>
  );
}