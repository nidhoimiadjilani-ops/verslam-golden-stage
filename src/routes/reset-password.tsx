import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { KeyRound } from "lucide-react";
import { toast } from "sonner";
import { frenchAuthError } from "@/lib/authErrors";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Nouveau mot de passe — VerSlam" },
      { name: "description", content: "Choisis un nouveau mot de passe pour ton compte VerSlam." },
      { property: "og:title", content: "Nouveau mot de passe — VerSlam" },
      { property: "og:description", content: "Réinitialise l'accès à ton compte VerSlam." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setReady(!!data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => setReady(!!session));
    return () => sub.subscription.unsubscribe();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) return setError("8 caractères minimum.");
    setBusy(true);
    setError("");
    try {
      const { error: err } = await supabase.auth.updateUser({ password });
      if (err) return setError(frenchAuthError(err));
      toast.success("Mot de passe mis à jour.");
      navigate({ to: "/" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-3xl border border-border bg-card p-8 shadow-card-soft">
        <div className="mb-6 flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-accent-gradient shadow-glow">
            <KeyRound className="h-6 w-6 text-accent-foreground" />
          </div>
          <h1 className="text-2xl font-bold">Nouveau mot de passe</h1>
        </div>
        {!ready ? (
          <p className="text-sm text-muted-foreground">
            Ouvre cette page depuis le lien reçu par email pour réinitialiser ton mot de passe.
          </p>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div>
              <Label htmlFor="np">Mot de passe</Label>
              <Input
                id="np"
                type="password"
                autoComplete="new-password"
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            {error && <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
            <Button type="submit" disabled={busy} className="w-full bg-accent-gradient text-accent-foreground hover:opacity-90">
              {busy ? "…" : "Enregistrer"}
            </Button>
          </form>
        )}
      </div>
    </main>
  );
}
