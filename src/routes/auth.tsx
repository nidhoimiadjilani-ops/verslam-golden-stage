import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useSlam } from "@/lib/slamStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Mic2 } from "lucide-react";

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
  const { login, signup, currentUser } = useSlam();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState("");

  if (currentUser) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <p>Tu es déjà connecté·e en tant que {currentUser.displayName}.</p>
        <Link to="/" className="mt-4 inline-block text-accent underline">Retour à la scène</Link>
      </div>
    );
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (mode === "login") {
      const id = login(email, password);
      if (!id) return setError("Identifiants invalides.");
    } else {
      if (!username || !displayName) return setError("Tous les champs sont requis.");
      const id = signup({ email, password, username, displayName });
      if (!id) return setError("Cet email est déjà utilisé.");
    }
    navigate({ to: "/" });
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
          <Button type="submit" className="w-full bg-accent-gradient text-accent-foreground hover:opacity-90">
            {mode === "login" ? "Se connecter" : "Créer mon compte"}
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

        {mode === "login" && (
          <div className="mt-6 rounded-xl bg-muted p-3 text-xs text-muted-foreground">
            <p className="font-semibold text-foreground">Comptes démo :</p>
            <p>admin@verslam.app / admin</p>
            <p>lila@verslam.app / lila</p>
          </div>
        )}
      </div>
    </main>
  );
}