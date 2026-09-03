import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useSlam, type Role } from "@/lib/slamStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Mic2, Heart, Crown, Check, Music2 } from "lucide-react";
import { AvatarUpload } from "@/components/AvatarUpload";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { toast } from "sonner";
import { frenchAuthError, normalizeEmail } from "@/lib/authErrors";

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
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);
  const [oauthBusy, setOauthBusy] = useState<"google" | "apple" | null>(null);

  const oauth = async (provider: "google" | "apple") => {
    setOauthBusy(provider);
    setError("");
    try {
      const result = await lovable.auth.signInWithOAuth(provider, {
        redirect_uri: window.location.origin,
      });
      if (result.error) {
        const msg = (result.error as Error).message || "Connexion impossible.";
        setError(msg);
        toast.error(msg);
      } else if (!result.redirected) {
        navigate({ to: "/" });
      }
    } catch (e: any) {
      setError(e?.message || "Connexion impossible.");
    } finally {
      setOauthBusy(null);
    }
  };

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
    setInfo("");
    setBusy(true);
    try {
      if (mode === "login") {
        const r = await login(email, password);
        if (r.error) return setError(r.error);
        toast.success("Content de te revoir !");
      } else {
        if (!username.trim() || !displayName.trim()) return setError("Nom d'artiste et pseudo sont requis.");
        const r = await signup({ email, password, username, displayName, role });
        if (r.error) return setError(r.error);
        const { data } = await supabase.auth.getSession();
        if (!data.session) {
          setInfo("Compte créé ! Ouvre l'email de confirmation qu'on vient de t'envoyer pour activer ton accès.");
          setMode("login");
          setPassword("");
          return;
        }
        if (photoFile) await uploadAvatar(photoFile);
        toast.success("Bienvenue sur VerSlam — 7 jours de Premium offerts !");
      }
      navigate({ to: "/" });
    } catch (err) {
      setError(frenchAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const resetPassword = async () => {
    const mail = normalizeEmail(email);
    if (!mail) return setError("Entre ton email pour recevoir le lien de réinitialisation.");
    setBusy(true);
    setError("");
    try {
      const { error: e } = await supabase.auth.resetPasswordForEmail(mail, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (e) setError(frenchAuthError(e));
      else setInfo("Lien de réinitialisation envoyé. Vérifie ta boîte mail.");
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
                    <div className="text-sm font-bold">Autre</div>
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
            <Input
              id="pwd"
              type="password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
            />
            {mode === "signup" && (
              <p className="mt-1 text-[11px] text-muted-foreground">
                8 caractères minimum. Évite les mots de passe trop courants.
              </p>
            )}
          </div>
          {error && <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
          {info && <p className="rounded-md bg-accent/10 px-3 py-2 text-sm text-accent">{info}</p>}
          <Button type="submit" disabled={busy} className="w-full bg-accent-gradient text-accent-foreground hover:opacity-90">
            {busy ? "…" : mode === "login" ? "Se connecter" : "Créer mon compte"}
          </Button>
          {mode === "login" && (
            <button
              type="button"
              onClick={() => void resetPassword()}
              disabled={busy}
              className="w-full text-center text-xs text-muted-foreground hover:text-accent hover:underline"
            >
              Mot de passe oublié ?
            </button>
          )}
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

        <div className="my-6 flex items-center gap-3 text-[11px] uppercase tracking-widest text-muted-foreground">
          <span className="h-px flex-1 bg-border" /> ou <span className="h-px flex-1 bg-border" />
        </div>
        <div className="grid gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={oauthBusy !== null}
            onClick={() => oauth("google")}
            className="w-full"
          >
            <svg className="mr-2 h-4 w-4" viewBox="0 0 48 48" aria-hidden>
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
              <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
            </svg>
            {oauthBusy === "google" ? "Redirection…" : "Continuer avec Google"}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={oauthBusy !== null}
            onClick={() => oauth("apple")}
            className="w-full"
          >
            <svg className="mr-2 h-4 w-4" viewBox="0 0 384 512" aria-hidden fill="currentColor">
              <path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zM256.6 68.5c15.6-18.5 24-40.7 22.4-63.6-19.8 1-43.2 13.3-58.9 30.9-14.3 15.8-25.3 36.9-22.6 61.6 22 1.7 45-9.4 59.1-28.9z"/>
            </svg>
            {oauthBusy === "apple" ? "Redirection…" : "Continuer avec Apple"}
          </Button>
        </div>

      </div>
    </main>
  );
}