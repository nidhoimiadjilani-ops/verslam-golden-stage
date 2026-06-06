import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useSlam } from "@/lib/slamStore";
import { Button } from "@/components/ui/button";
import { PaymentModal } from "@/components/PaymentModal";
import { Crown, Check, Lock, BarChart3, Sparkles } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/premium")({
  head: () => ({
    meta: [
      { title: "Premium — VerSlam" },
      { name: "description", content: "Devenez Slameur Premium : monétisez vos œuvres et obtenez un badge certifié." },
    ],
  }),
  component: Premium,
});

function Premium() {
  const { currentUser, subscribePremium } = useSlam();
  const [open, setOpen] = useState(false);

  const features = [
    { icon: Lock, text: "Active le paywall sur tes œuvres (textes 2-4€, audios/vidéos 3-6€)" },
    { icon: Crown, text: "Badge ⭐ Certifié sur ton profil et tes posts" },
    { icon: BarChart3, text: "Stats détaillées : écoutes, déverrouillages, revenus" },
    { icon: Sparkles, text: "Mise en avant sur la Scène" },
    { icon: Check, text: "Retraits illimités vers ta méthode préférée" },
  ];

  if (!currentUser) {
    return (
      <main className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="text-2xl font-bold">Connexion requise</h1>
        <Link to="/auth" className="mt-4 inline-block text-accent underline">Se connecter</Link>
      </main>
    );
  }
  if (currentUser.role === "fan") {
    return (
      <main className="mx-auto max-w-md px-4 py-20 text-center">
        <Crown className="mx-auto h-10 w-10 text-muted-foreground" />
        <h1 className="mt-3 text-2xl font-bold">Réservé aux Slameurs</h1>
        <p className="mt-2 text-muted-foreground">L'abonnement Premium est dédié aux artistes.</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <header className="text-center">
        <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-500">
          <Crown className="h-3.5 w-3.5" /> Slameur Premium
        </div>
        <h1 className="mt-4 text-4xl font-bold md:text-5xl">
          Vis de ton <span className="text-gradient">slam</span>.
        </h1>
        <p className="mt-3 text-muted-foreground">
          Active la monétisation, fais grandir ta communauté, garde le contrôle.
        </p>
      </header>

      <div className="mt-10 rounded-3xl border-2 border-amber-500/30 bg-gradient-to-br from-amber-500/5 via-card to-card p-8 shadow-glow">
        <div className="flex flex-col items-center text-center">
          <Crown className="h-12 w-12 text-amber-500" />
          <div className="mt-3 text-5xl font-bold text-gradient">10 €<span className="text-xl text-muted-foreground">/mois</span></div>
          <p className="mt-1 text-xs text-muted-foreground">Annulable à tout moment</p>

          <ul className="mt-6 w-full max-w-md space-y-3 text-left">
            {features.map((f, i) => {
              const Icon = f.icon;
              return (
                <li key={i} className="flex items-start gap-3">
                  <div className="mt-0.5 grid h-7 w-7 place-items-center rounded-full bg-accent/15">
                    <Icon className="h-3.5 w-3.5 text-accent" />
                  </div>
                  <span className="text-sm">{f.text}</span>
                </li>
              );
            })}
          </ul>

          {currentUser.isPremium ? (
            <div className="mt-8 rounded-xl bg-emerald-500/15 px-6 py-4 text-emerald-600">
              <Check className="mx-auto mb-1 h-6 w-6" />
              <div className="font-semibold">Tu es déjà Premium ⭐</div>
              {currentUser.premiumSince && (
                <div className="text-xs">depuis le {new Date(currentUser.premiumSince).toLocaleDateString("fr-FR")}</div>
              )}
            </div>
          ) : (
            <Button
              onClick={() => setOpen(true)}
              size="lg"
              className="mt-8 bg-accent-gradient text-accent-foreground"
            >
              <Crown className="mr-2 h-5 w-5" /> Devenir Premium
            </Button>
          )}
        </div>
      </div>

      <p className="mt-6 text-center text-xs text-muted-foreground">
        Démo — l'abonnement n'effectue pas de prélèvement réel.
      </p>

      <PaymentModal
        open={open}
        onOpenChange={setOpen}
        title="Devenir Slameur Premium"
        description="Abonnement mensuel de 10 €. Activé immédiatement."
        amountEUR={10}
        ctaLabel="S'abonner"
        onSuccess={(r) => {
          subscribePremium(r.currency, r.amountInCurrency, r.method);
          toast.success("Bienvenue dans le club Premium ⭐");
        }}
      />
    </main>
  );
}