import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useSlam, type MediaType } from "@/lib/slamStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FileText, Music, Video, Crown, Upload } from "lucide-react";

export const Route = createFileRoute("/publish")({
  head: () => ({
    meta: [
      { title: "Publier — VerSlam" },
      { name: "description", content: "Publie un texte, un audio ou une vidéo de slam." },
    ],
  }),
  component: Publish,
});

const types: { id: MediaType; label: string; icon: typeof FileText; placeholder: string }[] = [
  { id: "text", label: "Texte", icon: FileText, placeholder: "Écris ton slam ici…" },
  { id: "audio", label: "Audio", icon: Music, placeholder: "URL d'un fichier audio (.mp3, .wav)" },
  { id: "video", label: "Vidéo", icon: Video, placeholder: "URL d'un fichier vidéo (.mp4, .webm)" },
];

function Publish() {
  const { currentUser, createPost } = useSlam();
  const navigate = useNavigate();
  const isSinger = currentUser?.role === "chanteur";
  const [type, setType] = useState<MediaType>(isSinger ? "audio" : "text");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [premium, setPremium] = useState(false);
  const [price, setPrice] = useState<number>(type === "text" ? 2 : 3);
  const [error, setError] = useState("");

  if (!currentUser) {
    return (
      <main className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="text-2xl font-bold">Connecte-toi pour publier</h1>
        <p className="mt-2 text-muted-foreground">Il faut un compte pour monter sur scène.</p>
        <Link to="/auth" className="mt-6 inline-block">
          <Button className="bg-accent-gradient text-accent-foreground">Connexion</Button>
        </Link>
      </main>
    );
  }

  if (currentUser.role === "fan") {
    return (
      <main className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="text-2xl font-bold">Réservé aux Slameurs</h1>
        <p className="mt-2 text-muted-foreground">
          Ton compte est en mode Fan. Tu peux soutenir les artistes et collectionner leurs œuvres.
        </p>
        <Link to="/" className="mt-6 inline-block">
          <Button className="bg-accent-gradient text-accent-foreground">Retour à la scène</Button>
        </Link>
      </main>
    );
  }

  const minPrice = type === "text" ? 2 : 3;
  const maxPrice = type === "text" ? 4 : 6;
  const safePrice = Math.min(maxPrice, Math.max(minPrice, price));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!title.trim() || !content.trim()) return setError("Titre et contenu requis.");
    const id = createPost({
      title: title.trim(),
      type,
      content: content.trim(),
      premium: premium && currentUser.isPremium,
      priceEUR: premium && currentUser.isPremium ? safePrice : undefined,
    });
    if (id) navigate({ to: "/" });
  };

  return (
    <main className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-3xl font-bold">Publier sur <span className="text-gradient">VerSlam</span></h1>
      <p className="mt-2 text-muted-foreground">Choisis le format de ton slam.</p>

      <div className={`mt-6 grid gap-3 ${isSinger ? "grid-cols-2" : "grid-cols-3"}`}>
        {types.filter((t) => !(isSinger && t.id === "text")).map((t) => {
          const Icon = t.icon;
          const active = type === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setType(t.id)}
              className={`rounded-2xl border-2 p-4 text-left transition-all ${
                active
                  ? "border-accent bg-accent/10 shadow-glow"
                  : "border-border bg-card hover:border-accent/40"
              }`}
            >
              <Icon className={`mb-2 h-5 w-5 ${active ? "text-accent" : "text-muted-foreground"}`} />
              <div className="font-semibold">{t.label}</div>
            </button>
          );
        })}
      </div>

      <form onSubmit={submit} className="mt-6 space-y-4 rounded-2xl border border-border bg-card p-6 shadow-card-soft">
        <div>
          <Label htmlFor="title">Titre</Label>
          <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Le titre de ton slam" />
        </div>
        <div>
          <Label htmlFor="content">{type === "text" ? "Texte" : "URL du média"}</Label>
          {type === "text" ? (
            <Textarea
              id="content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={types.find((t) => t.id === type)!.placeholder}
              rows={10}
              className="font-serif"
            />
          ) : (
            <Input
              id="content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={types.find((t) => t.id === type)!.placeholder}
            />
          )}
          {type !== "text" && (
            <p className="mt-2 text-xs text-muted-foreground">
              Démo : colle un lien direct vers un fichier média hébergé.
            </p>
          )}
        </div>

        <div className="rounded-xl border border-border bg-muted/30 p-4">
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={premium}
              onChange={(e) => setPremium(e.target.checked)}
              disabled={!currentUser.isPremium}
              className="mt-1 h-4 w-4 accent-[hsl(var(--accent))]"
            />
            <div className="flex-1">
              <div className="flex items-center gap-2 font-semibold">
                <Crown className="h-4 w-4 text-amber-500" /> Œuvre premium (payante)
              </div>
              {currentUser.isPremium ? (
                <p className="text-xs text-muted-foreground">
                  {type === "text"
                    ? "Première strophe gratuite, puis paiement pour lire la suite."
                    : `Aperçu de 30s gratuit, puis paiement pour la suite.`}
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Réservé aux Slameurs Premium. <Link to="/premium" className="text-accent underline">Devenir Premium</Link>
                </p>
              )}
            </div>
          </label>
          {premium && currentUser.isPremium && (
            <div className="mt-3">
              <Label>Prix ({minPrice}–{maxPrice} €)</Label>
              <Input
                type="number"
                min={minPrice}
                max={maxPrice}
                step={1}
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="max-w-[120px]"
              />
            </div>
          )}
        </div>

        {error && <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
        <Button type="submit" className="w-full bg-accent-gradient text-accent-foreground hover:opacity-90">
          <Upload className="mr-2 h-4 w-4" /> Publier
        </Button>
      </form>
    </main>
  );
}