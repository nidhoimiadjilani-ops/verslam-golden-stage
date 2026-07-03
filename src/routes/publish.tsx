import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useSlam, type MediaType } from "@/lib/slamStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FileText, Music, Video, Image as ImageIcon, Crown, Upload, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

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
  { id: "image", label: "Image", icon: ImageIcon, placeholder: "URL d'une image (.jpg, .png, .webp)" },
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
  const [uploading, setUploading] = useState(false);
  const [uploadedName, setUploadedName] = useState<string>("");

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

  const uploadFile = async (file: File) => {
    if (!currentUser) return;
    const kind = type;
    const maxMB = kind === "audio" ? 25 : kind === "image" ? 10 : 200;
    if (file.size > maxMB * 1024 * 1024) {
      setError(`Fichier trop lourd (max ${maxMB} Mo).`);
      return;
    }
    setError("");
    setUploading(true);
    try {
      const defaultExt = kind === "audio" ? "mp3" : kind === "image" ? "jpg" : "mp4";
      const ext = file.name.split(".").pop() || defaultExt;
      const path = `${currentUser.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const bucket = "post-media";
      const { error: upErr } = await supabase.storage.from(bucket).upload(path, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type || undefined,
      });
      if (upErr) throw upErr;
      const { data: pub } = supabase.storage.from(bucket).getPublicUrl(path);
      let url = pub.publicUrl;
      // If bucket is private, fall back to signed URL (1 year)
      try {
        const head = await fetch(url, { method: "HEAD" });
        if (!head.ok) {
          const { data: signed } = await supabase.storage.from(bucket).createSignedUrl(path, 60 * 60 * 24 * 365);
          if (signed?.signedUrl) url = signed.signedUrl;
        }
      } catch {
        const { data: signed } = await supabase.storage.from(bucket).createSignedUrl(path, 60 * 60 * 24 * 365);
        if (signed?.signedUrl) url = signed.signedUrl;
      }
      setContent(url);
      setUploadedName(file.name);
      toast.success("Média envoyé ✔");
    } catch (e: any) {
      const msg = e?.message || "Envoi impossible.";
      setError(msg);
      toast.error(msg);
    } finally {
      setUploading(false);
    }
  };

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

      <div className={`mt-6 grid gap-3 ${isSinger ? "grid-cols-3" : "grid-cols-4"}`}>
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
            <>
              <label className="mt-1 flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-muted/30 px-4 py-6 text-sm text-muted-foreground transition-colors hover:border-accent/60 hover:bg-accent/5">
                {uploading ? (
                  <><Loader2 className="h-4 w-4 animate-spin" /> Envoi en cours…</>
                ) : uploadedName ? (
                  <><Upload className="h-4 w-4 text-accent" /> {uploadedName} — remplacer</>
                ) : (
                  <><Upload className="h-4 w-4" /> Choisir un fichier {type === "audio" ? "audio (.mp3, .wav, .m4a)" : type === "image" ? "image (.jpg, .png, .webp)" : "vidéo (.mp4, .webm, .mov)"}</>
                )}
                <input
                  type="file"
                  className="hidden"
                  accept={type === "audio" ? "audio/*" : type === "image" ? "image/*" : "video/*"}
                  disabled={uploading}
                  onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadFile(f); }}
                />
              </label>
              <div className="mt-3 text-xs text-muted-foreground">— ou colle une URL directe —</div>
              <Input
                id="content"
                value={content}
                onChange={(e) => { setContent(e.target.value); setUploadedName(""); }}
                placeholder={types.find((t) => t.id === type)!.placeholder}
                className="mt-1"
              />
              {content && (
                type === "audio"
                  ? <audio src={content} controls className="mt-3 w-full" />
                  : type === "image"
                    ? <img src={content} alt="Aperçu" className="mt-3 max-h-64 w-full rounded-lg object-cover" />
                    : <video src={content} controls className="mt-3 w-full max-h-64 rounded-lg" />
              )}
            </>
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
        <Button type="submit" disabled={uploading} className="w-full bg-accent-gradient text-accent-foreground hover:opacity-90">
          <Upload className="mr-2 h-4 w-4" /> Publier
        </Button>
      </form>
    </main>
  );
}