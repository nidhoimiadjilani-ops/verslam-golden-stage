import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useSlam, type Role } from "@/lib/slamStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Mic2, Heart, Crown, Check, Music2 } from "lucide-react";
import { AvatarUpload } from "@/components/AvatarUpload";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Connexion — VerSlam" },
      { name: "description", content: "Connecte-toi ou crée un compte pour publier sur VerSlam." },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { login, signup, currentUser, uploadAvatar } = useSlam();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [role, setRole] = useState<Role>("slameur");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (currentUser) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <p>Tu es déjà connecté·e en tant que {currentUser.displayName}.</p>
        <Link to="/" className="mt-4 inline-block text-accent underline">Retour à la scène</Link>
      </div>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "login") {
        const r = await login(email, password);
        if (r.error) return setError(r.error);
      } else {
        if (!username || !displayName) return setError("Tous les champs sont requis.");
        const r = await signup({ email, password, username, displayName, role });
        if (r.error) return setError(r.error);
        if (photoFile) await uploadAvatar(photoFile);
      }
      navigate({ to: "/" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="relative mx-auto flex min-h-[calc(100vh-4rem)] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-3xl border border-border bg-card p-8 shadow-card-soft">
        <div className="mb-6 flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-accent-gradient shadow-glow">
            <Mic2 className="h-6 w-6 text-accent-foreground" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">
              {mode === "login" ? "Re-bienvenue" : "Monte sur scène"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {mode === "login" ? "Connecte-toi à VerSlam." : "Crée ton compte artiste."}
            </p>
          </div>
        </div>

        <form onSubmit={submit} className="space-y-4">
          {mode === "signup" && (
            <>
              <div className="flex justify-center">
                <AvatarUpload
                  value={photoPreview}
                  onChange={(v) => setPhotoPreview(v)}
                  onFile={(f) => setPhotoFile(f)}
                  fallback={role === "fan" ? "💜" : "🎤"}
                />
              </div>
              <div>
                <Label>Je suis…</Label>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setRole("slameur")}
                    className={`rounded-xl border-2 p-3 text-left transition-all ${
                      role === "slameur" ? "border-accent bg-accent/10 shadow-glow" : "border-border bg-card hover:border-accent/40"
                    }`}
                  >
                    <Mic2 className={`mb-1 h-5 w-5 ${role === "slameur" ? "text-accent" : "text-muted-foreground"}`} />
                    <div className="text-sm font-bold">Slameur</div>
                    <div className="mt-1 text-[10px] text-muted-foreground">
                      Textes, audios, vidéos. Monétisation.
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole("chanteur")}
                    className={`rounded-xl border-2 p-3 text-left transition-all ${
                      role === "chanteur" ? "border-accent bg-accent/10 shadow-glow" : "border-border bg-card hover:border-accent/40"
                    }`}
                  >
                    <Music2 className={`mb-1 h-5 w-5 ${role === "chanteur" ? "text-accent" : "text-muted-foreground"}`} />
                    <div className="text-sm font-bold">Chanteur</div>
                    <div className="mt-1 text-[10px] text-muted-foreground">
                      Audios & vidéos uniquement. Monétisation.
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole("fan")}
                    className={`rounded-xl border-2 p-3 text-left transition-all ${
                      role === "fan" ? "border-pink-500 bg-pink-500/10 shadow-glow" : "border-border bg-card hover:border-accent/40"
                    }`}
                  >
                    <Heart className={`mb-1 h-5 w-5 ${role === "fan" ? "text-pink-500" : "text-muted-foreground"}`} />
                    <div className="text-sm font-bold">Fan</div>
                    <div className="mt-1 text-[10px] text-muted-foreground">
                      Soutiens, collectionne, Atelier premium 5€/mois.
                    </div>
                  </button>
                </div>
                {role === "fan" && (
                  <ul className="mt-2 space-y-0.5 text-[10px] text-muted-foreground">
                    <li className="flex gap-1"><Crown className="h-3 w-3 text-amber-500" />Prof IA personnalisé, voix HD, dico illimité (Premium 5€/mois)</li>
                  </ul>
                )}
                {role !== "fan" && (
                  <ul className="mt-2 space-y-0.5 text-[10px] text-muted-foreground">
                    <li className="flex gap-1"><Check className="h-3 w-3 text-accent" />Wallet earnings + Premium 10€/mois (badge ⭐, paywall)</li>
                    <li className="flex gap-1"><Check className="h-3 w-3 text-accent" />Création d'événements et d'albums Pro</li>
                  </ul>
                )}
              </div>
              <div>
                <Label htmlFor="dn">Nom d'artiste</Label>
                <Input id="dn" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Lila Verbe" required />
              </div>
              <div>
                <Label htmlFor="un">Pseudo</Label>
                <Input id="un" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="lila.verbe" required />
              </div>
            </>
          )}
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div>
            <Label htmlFor="pwd">Mot de passe</Label>
            <Input id="pwd" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          {error && <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
          <Button type="submit" disabled={busy} className="w-full bg-accent-gradient text-accent-foreground hover:opacity-90">
            {busy ? "…" : mode === "login" ? "Se connecter" : "Créer mon compte"}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          {mode === "login" ? "Pas encore de compte ?" : "Déjà inscrit·e ?"}{" "}
          <button
            type="button"
            onClick={() => setMode(mode === "login" ? "signup" : "login")}
            className="font-semibold text-accent hover:underline"
          >
            {mode === "login" ? "Inscription" : "Connexion"}
          </button>
        </p>

      </div>
    </main>
  );
}