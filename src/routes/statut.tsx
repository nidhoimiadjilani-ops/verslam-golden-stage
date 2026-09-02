import { createFileRoute, Link } from "@tanstack/react-router";
import { Crown, Check, Lock, Timer, Sparkles } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useSlam } from "@/lib/slamStore";
import { usePremiumAccess, FEATURE_LABELS } from "@/lib/premiumFeatures";

export const Route = createFileRoute("/statut")({
  head: () => ({
    meta: [
      { title: "Mon statut Premium — VerSlam" },
      {
        name: "description",
        content:
          "Suis ton essai gratuit VerSlam : jours restants, plan actif et fonctionnalités débloquées dans l'Atelier et la Scène.",
      },
      { property: "og:title", content: "Mon statut Premium — VerSlam" },
      {
        property: "og:description",
        content: "Jours d'essai restants et fonctionnalités Premium activées sur ton compte VerSlam.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: StatusPage,
});

const TRIAL_DAYS = 7;

function StatusPage() {
  const { currentUser } = useSlam();
  const access = usePremiumAccess();

  if (!currentUser) {
    return (
      <main className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="text-2xl font-bold">Connexion requise</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Connecte-toi pour voir ton statut Premium.
        </p>
        <Button asChild className="mt-5 bg-accent-gradient text-accent-foreground">
          <Link to="/auth">Se connecter</Link>
        </Button>
      </main>
    );
  }

  const label =
    access.source === "artist"
      ? "Artiste Premium"
      : access.source === "fan"
        ? "Premium Autres"
        : access.source === "trial"
          ? "Essai gratuit"
          : "Compte gratuit";

  const pct = access.trialActive
    ? Math.min(100, Math.round((access.trialDaysLeft / TRIAL_DAYS) * 100))
    : 0;

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <header>
        <h1 className="text-3xl font-bold md:text-4xl">Mon statut</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Ce que ton compte débloque en ce moment sur VerSlam.
        </p>
      </header>

      <Card
        className={`mt-6 border-2 p-6 ${
          access.active ? "border-accent/40 shadow-glow" : "border-border"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className={`grid h-11 w-11 place-items-center rounded-full ${
                access.active ? "bg-accent/15 text-accent" : "bg-muted text-muted-foreground"
              }`}
            >
              {access.active ? <Crown className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
            </span>
            <div>
              <div className="text-lg font-semibold">{label}</div>
              <div className="text-xs text-muted-foreground">
                {access.source === "trial"
                  ? "Toutes les fonctions de création sont ouvertes pendant l'essai."
                  : access.active
                    ? "Abonnement actif."
                    : "Aucun avantage Premium actif."}
              </div>
            </div>
          </div>
          {!access.premiumArtist && !access.premiumFan && (
            <Button asChild className="bg-accent-gradient text-accent-foreground">
              <Link to="/premium">
                <Sparkles className="mr-2 h-4 w-4" /> Choisir un plan
              </Link>
            </Button>
          )}
        </div>

        {access.source === "trial" && (
          <div className="mt-5 rounded-xl border border-accent/30 bg-accent/5 p-4">
            <div className="flex items-center justify-between text-sm font-semibold">
              <span className="inline-flex items-center gap-2">
                <Timer className="h-4 w-4 text-accent" /> Essai Premium
              </span>
              <span className="text-accent">
                {access.trialDaysLeft} jour{access.trialDaysLeft > 1 ? "s" : ""} restant
                {access.trialDaysLeft > 1 ? "s" : ""}
              </span>
            </div>
            <Progress value={pct} className="mt-3 h-2" />
            {access.trialEndsAt && (
              <p className="mt-2 text-xs text-muted-foreground">
                Fin de l'essai le{" "}
                {new Date(access.trialEndsAt).toLocaleDateString("fr-FR", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
                .
              </p>
            )}
          </div>
        )}

        {!access.active && (
          <p className="mt-5 rounded-xl border border-dashed border-border bg-muted/40 p-4 text-sm text-muted-foreground">
            Ton essai gratuit de 7 jours est terminé. Les fonctions de création avancées sont
            désormais verrouillées.
          </p>
        )}
      </Card>

      <h2 className="mt-8 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
        Fonctionnalités
      </h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {FEATURE_LABELS.map((f) => {
          const on = access.can(f.key);
          return (
            <div
              key={f.key}
              className={`flex items-start gap-3 rounded-xl border p-4 ${
                on ? "border-emerald-500/30 bg-emerald-500/5" : "border-border bg-card opacity-70"
              }`}
            >
              <span
                className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full ${
                  on ? "bg-emerald-500/15 text-emerald-500" : "bg-muted text-muted-foreground"
                }`}
              >
                {on ? <Check className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
              </span>
              <div className="min-w-0">
                <div className="text-sm font-semibold">{f.label}</div>
                <div className="text-xs text-muted-foreground">{f.hint}</div>
                {!on && (
                  <Link to="/premium" className="mt-1 inline-block text-xs text-accent underline">
                    Débloquer
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </main>
  );
}
