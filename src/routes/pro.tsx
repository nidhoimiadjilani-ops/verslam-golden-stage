import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useSlam } from "@/lib/slamStore";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PaymentModal } from "@/components/PaymentModal";
import { Disc3, Plus, Trash2, ShoppingBag, Check, BookOpen, Upload, Loader2 } from "lucide-react";
import { format } from "@/lib/currency";
import { convert } from "@/lib/currency";
import { toast } from "sonner";

export const Route = createFileRoute("/pro")({
  head: () => ({
    meta: [
      { title: "Pro — Albums VerSlam" },
      { name: "description", content: "Vente d'albums slam & chanson : tirages numériques par les artistes." },
    ],
  }),
  component: ProPage,
});

function ProPage() {
  const { state, currentUser, createAlbum, deleteAlbum, purchaseAlbum, hasUnlocked, createBook, deleteBook, purchaseBook } = useSlam();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [description, setDescription] = useState("");
  const [priceEUR, setPriceEUR] = useState(7);
  const [tracksText, setTracksText] = useState("");
  const [buyAlbum, setBuyAlbum] = useState<string | null>(null);

  // --- Books (PDF) ---
  const [bookOpen, setBookOpen] = useState(false);
  const [bTitle, setBTitle] = useState("");
  const [bCover, setBCover] = useState("");
  const [bDesc, setBDesc] = useState("");
  const [bPrice, setBPrice] = useState(5);
  const [bPages, setBPages] = useState<number | "">("");
  const [bFile, setBFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [buyBook, setBuyBook] = useState<string | null>(null);

  const canPublish = currentUser && currentUser.role !== "fan";
  const buyTarget = state.albums.find((a) => a.id === buyAlbum) || null;
  const bookTarget = state.books.find((b) => b.id === buyBook) || null;

  const submitBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bTitle.trim() || !bFile || !currentUser) return;
    setUploading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { toast.error("Connecte-toi pour publier un livre."); return; }
      const path = `${user.id}/${Date.now()}-${bFile.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      const { error: upErr } = await supabase.storage
        .from("books")
        .upload(path, bFile, { contentType: "application/pdf", upsert: false });
      if (upErr) { toast.error("Envoi du PDF impossible : " + upErr.message); return; }
      const { data: signed } = await supabase.storage
        .from("books")
        .createSignedUrl(path, 60 * 60 * 24 * 365);
      const pdfUrl = signed?.signedUrl;
      if (!pdfUrl) { toast.error("Lien du PDF indisponible."); return; }
      createBook({
        title: bTitle.trim(),
        coverUrl: bCover.trim() || undefined,
        description: bDesc.trim(),
        priceEUR: Math.max(1, Math.min(199, bPrice)),
        pdfUrl,
        pages: typeof bPages === "number" ? bPages : undefined,
      });
      toast.success("Livre mis en vente 📘");
      setBookOpen(false);
      setBTitle(""); setBCover(""); setBDesc(""); setBPrice(5); setBPages(""); setBFile(null);
    } finally {
      setUploading(false);
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const tracks = tracksText.split("\n").map((l) => l.trim()).filter(Boolean).map((title) => ({ title }));
    const id = createAlbum({
      title: title.trim(),
      coverUrl: coverUrl.trim() || undefined,
      description: description.trim(),
      priceEUR: Math.max(1, Math.min(99, priceEUR)),
      tracks,
    });
    if (id) {
      toast.success("Album mis en vente !");
      setOpen(false);
      setTitle(""); setCoverUrl(""); setDescription(""); setPriceEUR(7); setTracksText("");
    }
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <header className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-xs font-medium text-accent">
            <Disc3 className="h-3.5 w-3.5" /> Espace Pro
          </div>
          <h1 className="mt-3 text-3xl font-bold md:text-4xl">Albums à vendre</h1>
          <p className="mt-1 text-sm text-muted-foreground">Tirages numériques par les artistes — slam, spoken word, chanson.</p>
        </div>
        {canPublish && (
          <Button onClick={() => setOpen((o) => !o)} className="bg-accent-gradient text-accent-foreground">
            <Plus className="mr-2 h-4 w-4" /> Mettre un album en vente
          </Button>
        )}
      </header>

      {open && canPublish && (
        <form onSubmit={submit} className="mt-6 grid gap-3 rounded-2xl border border-border bg-card p-5 shadow-card-soft sm:grid-cols-2">
          <div><Label>Titre de l'album</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} required /></div>
          <div><Label>Prix (€)</Label><Input type="number" min={1} max={99} value={priceEUR} onChange={(e) => setPriceEUR(Number(e.target.value))} /></div>
          <div className="sm:col-span-2"><Label>Pochette (URL)</Label><Input value={coverUrl} onChange={(e) => setCoverUrl(e.target.value)} placeholder="https://…" /></div>
          <div className="sm:col-span-2"><Label>Description</Label><Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} /></div>
          <div className="sm:col-span-2"><Label>Tracklist (un titre par ligne)</Label><Textarea value={tracksText} onChange={(e) => setTracksText(e.target.value)} rows={4} placeholder={"Bitume & étoiles\nManifeste minuscule\n…"} /></div>
          <div className="sm:col-span-2"><Button type="submit" className="bg-accent-gradient text-accent-foreground">Publier</Button></div>
        </form>
      )}

      <Tabs defaultValue="albums" className="mt-8">
        <TabsList>
          <TabsTrigger value="albums"><Disc3 className="mr-1.5 h-4 w-4" /> Albums</TabsTrigger>
          <TabsTrigger value="books"><BookOpen className="mr-1.5 h-4 w-4" /> Livres PDF</TabsTrigger>
        </TabsList>

        <TabsContent value="albums">
      <div className="mt-4 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {state.albums.map((al) => {
          const author = state.artists.find((a) => a.id === al.authorId);
          const isMine = currentUser?.id === al.authorId || currentUser?.isAdmin;
          const owned = hasUnlocked(al.id);
          const displayed = convert(al.priceEUR, "EUR", state.currency);
          return (
            <article key={al.id} className="overflow-hidden rounded-2xl border border-border bg-card shadow-card-soft">
              {al.coverUrl && <img src={al.coverUrl} alt={al.title} className="aspect-square w-full object-cover" loading="lazy" />}
              <div className="p-5">
                <h2 className="text-lg font-bold">{al.title}</h2>
                <p className="text-xs text-muted-foreground">par {author ? <Link to="/artists/$id" params={{ id: author.id }} className="text-accent hover:underline">{author.displayName}</Link> : "—"}</p>
                {al.description && <p className="mt-2 line-clamp-2 text-sm text-foreground/80">{al.description}</p>}
                <ul className="mt-3 space-y-0.5 text-xs text-muted-foreground">
                  {al.tracks.slice(0, 4).map((t, i) => (
                    <li key={i}>{i + 1}. {t.title}{t.duration ? ` — ${t.duration}` : ""}</li>
                  ))}
                  {al.tracks.length > 4 && <li>+ {al.tracks.length - 4} autres</li>}
                </ul>
                <div className="mt-4 flex items-center justify-between">
                  <span className="text-lg font-bold text-gradient">{format(displayed, state.currency)}</span>
                  {owned ? (
                    <span className="inline-flex items-center gap-1 text-sm text-emerald-500"><Check className="h-4 w-4" /> Acquis</span>
                  ) : (
                    <Button size="sm" onClick={() => setBuyAlbum(al.id)} disabled={!currentUser} className="bg-accent-gradient text-accent-foreground">
                      <ShoppingBag className="mr-1 h-4 w-4" /> Acheter
                    </Button>
                  )}
                </div>
                {isMine && (
                  <button onClick={() => deleteAlbum(al.id)} className="mt-3 inline-flex items-center gap-1 text-xs text-destructive hover:underline">
                    <Trash2 className="h-3 w-3" /> Retirer
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
        </TabsContent>

        <TabsContent value="books">
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              Recueils, essais, carnets d'écriture — ouvert à tout le monde, artistes comme non-artistes.
            </p>
            {currentUser && (
              <Button onClick={() => setBookOpen((o) => !o)} variant="outline">
                <BookOpen className="mr-2 h-4 w-4" /> Vendre un livre PDF
              </Button>
            )}
          </div>

          {bookOpen && currentUser && (
            <form onSubmit={submitBook} className="mt-5 grid gap-3 rounded-2xl border border-border bg-card p-5 shadow-card-soft sm:grid-cols-2">
              <div><Label>Titre du livre</Label><Input value={bTitle} onChange={(e) => setBTitle(e.target.value)} required /></div>
              <div><Label>Prix (€)</Label><Input type="number" min={1} max={199} value={bPrice} onChange={(e) => setBPrice(Number(e.target.value))} /></div>
              <div><Label>Couverture (URL)</Label><Input value={bCover} onChange={(e) => setBCover(e.target.value)} placeholder="https://…" /></div>
              <div><Label>Nombre de pages</Label><Input type="number" min={1} value={bPages} onChange={(e) => setBPages(e.target.value ? Number(e.target.value) : "")} /></div>
              <div className="sm:col-span-2"><Label>Description</Label><Textarea rows={3} value={bDesc} onChange={(e) => setBDesc(e.target.value)} /></div>
              <div className="sm:col-span-2">
                <Label>Fichier PDF (max 30 Mo)</Label>
                <Input
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => {
                    const f = e.target.files?.[0] ?? null;
                    if (f && f.size > 30 * 1024 * 1024) { toast.error("PDF trop lourd (max 30 Mo)."); return; }
                    setBFile(f);
                  }}
                  required
                />
                {bFile && <p className="mt-1 text-xs text-muted-foreground">{bFile.name} — {(bFile.size / 1024 / 1024).toFixed(1)} Mo</p>}
              </div>
              <div className="sm:col-span-2">
                <Button type="submit" disabled={uploading || !bFile} className="bg-accent-gradient text-accent-foreground">
                  {uploading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Envoi…</> : <><Upload className="mr-2 h-4 w-4" /> Publier le livre</>}
                </Button>
              </div>
            </form>
          )}

          <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {state.books.length === 0 && (
              <p className="text-sm text-muted-foreground">Aucun livre en vente pour l'instant.</p>
            )}
            {state.books.map((b) => {
              const author = state.artists.find((a) => a.id === b.authorId);
              const isMine = currentUser?.id === b.authorId || currentUser?.isAdmin;
              const owned = hasUnlocked(b.id);
              const displayed = convert(b.priceEUR, "EUR", state.currency);
              return (
                <article key={b.id} className="overflow-hidden rounded-2xl border border-border bg-card shadow-card-soft">
                  {b.coverUrl ? (
                    <img src={b.coverUrl} alt={b.title} className="aspect-[3/4] w-full object-cover" loading="lazy" />
                  ) : (
                    <div className="grid aspect-[3/4] w-full place-items-center bg-secondary/60"><BookOpen className="h-10 w-10 text-muted-foreground" /></div>
                  )}
                  <div className="p-5">
                    <h2 className="text-lg font-bold">{b.title}</h2>
                    <p className="text-xs text-muted-foreground">
                      par {author ? <Link to="/artists/$id" params={{ id: author.id }} className="text-accent hover:underline">{author.displayName}</Link> : "—"}
                      {b.pages ? ` · ${b.pages} pages` : ""}
                    </p>
                    {b.description && <p className="mt-2 line-clamp-3 text-sm text-foreground/80">{b.description}</p>}
                    <div className="mt-4 flex items-center justify-between">
                      <span className="text-lg font-bold text-gradient">{format(displayed, state.currency)}</span>
                      {owned ? (
                        <a href={b.pdfUrl} target="_blank" rel="noopener noreferrer">
                          <Button size="sm" variant="outline"><Check className="mr-1 h-4 w-4" /> Lire</Button>
                        </a>
                      ) : (
                        <Button size="sm" onClick={() => setBuyBook(b.id)} disabled={!currentUser} className="bg-accent-gradient text-accent-foreground">
                          <ShoppingBag className="mr-1 h-4 w-4" /> Acheter
                        </Button>
                      )}
                    </div>
                    {isMine && (
                      <button onClick={() => deleteBook(b.id)} className="mt-3 inline-flex items-center gap-1 text-xs text-destructive hover:underline">
                        <Trash2 className="h-3 w-3" /> Retirer
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </TabsContent>
      </Tabs>

      <PaymentModal
        open={!!bookTarget}
        onOpenChange={(o) => !o && setBuyBook(null)}
        title={bookTarget ? `Acheter "${bookTarget.title}"` : ""}
        description="Livre numérique PDF — lecture immédiate après paiement."
        amountEUR={bookTarget?.priceEUR ?? 0}
        ctaLabel="Payer"
        onSuccess={(r) => {
          if (bookTarget) {
            purchaseBook(bookTarget.id, r.currency, r.amountInCurrency, r.method);
            toast.success("Livre débloqué 📘");
            setBuyBook(null);
          }
        }}
      />

      <PaymentModal
        open={!!buyTarget}
        onOpenChange={(o) => !o && setBuyAlbum(null)}
        title={buyTarget ? `Acheter "${buyTarget.title}"` : ""}
        description="Album numérique — accès immédiat après paiement."
        amountEUR={buyTarget?.priceEUR ?? 0}
        ctaLabel="Payer"
        onSuccess={(r) => {
          if (buyTarget) {
            purchaseAlbum(buyTarget.id, r.currency, r.amountInCurrency, r.method);
            toast.success("Album débloqué 🎵");
            setBuyAlbum(null);
          }
        }}
      />
    </main>
  );
}