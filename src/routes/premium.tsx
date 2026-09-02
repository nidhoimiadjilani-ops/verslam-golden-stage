import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useSlam } from "@/lib/slamStore";
import { Button } from "@/components/ui/button";
import { PaymentModal } from "@/components/PaymentModal";
import { Crown, Check, Lock, BarChart3, Sparkles, Heart, Volume2, BookOpen, Brain } from "lucide-react";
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
  const { currentUser, subscribePremium, subscribePremiumFan } = useSlam();
  const [openArtist, setOpenArtist] = useState(false);
  const [openFan, setOpenFan] = useState(false);

  if (!currentUser) {
    return (
      <main className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="text-2xl font-bold">Connexion requise</h1>
        <Link to="/auth" className="mt-4 inline-block text-accent underline">Se connecter</Link>
      </main>
    );
  }

  const isArtist = currentUser.role !== "fan";
  const isFan = currentUser.role === "fan";

  const artistFeatures = [
    { icon: Lock, text: "Active le paywall (textes 2-4€, audios/vidéos 3-6€)" },
    { icon: Crown, text: "Badge ⭐ Certifié sur ton profil et tes posts" },
    { icon: BarChart3, text: "Stats détaillées : écoutes, déverrouillages, revenus" },
    { icon: Sparkles, text: "Mise en avant sur la Scène" },
    { icon: Check, text: "Retraits illimités vers ta méthode préférée" },
  ];
  const fanFeatures = [
    { icon: Brain, text: "Prof IA personnalisé : mémorise ton niveau et ton style" },
    { icon: Volume2, text: "Déclamation HD : voix premium + ambiance synchronisée" },
    { icon: BookOpen, text: "Dictionnaire poétique & correcteur illimités" },
    { icon: Sparkles, text: "Cours adaptatifs hebdomadaires" },
    { icon: Heart, text: "Soutiens directement les artistes que tu suis" },
  ];

  return (
    <main className="mx-auto max-w-5xl px-4 py-12">
      <header className="text-center">
        <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-500">
          <Crown className="h-3.5 w-3.5" /> VerSlam Premium
        </div>
        <h1 className="mt-4 text-4xl font-bold md:text-5xl">
          Va plus loin sur <span className="text-gradient">VerSlam</span>.
        </h1>
        <p className="mt-3 text-muted-foreground">Deux plans, deux façons de vivre le slam.</p>
      </header>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {/* Artist plan */}
        <div className={`rounded-3xl border-2 p-8 shadow-card-soft ${isArtist ? "border-amber-500/30 bg-gradient-to-br from-amber-500/5 via-card to-card shadow-glow" : "border-border bg-card opacity-70"}`}>
          <Crown className="h-10 w-10 text-amber-500" />
          <h2 className="mt-3 text-2xl font-bold">Slameur / Chanteur Premium</h2>
          <div className="mt-2 text-4xl font-bold text-gradient">10 €<span className="text-base text-muted-foreground">/mois</span></div>
          <ul className="mt-5 space-y-2 text-sm">
            {artistFeatures.map((f, i) => {
              const Icon = f.icon;
              return (
                <li key={i} className="flex items-start gap-2">
                  <Icon className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  <span>{f.text}</span>
                </li>
              );
            })}
          </ul>
          {!isArtist ? (
            <p className="mt-6 text-xs text-muted-foreground">Réservé aux artistes (Slameur / Chanteur).</p>
          ) : currentUser.isPremium ? (
            <div className="mt-6 rounded-xl bg-emerald-500/15 px-4 py-3 text-sm text-emerald-600">
              <Check className="mb-1 h-5 w-5" /> Premium actif depuis le {currentUser.premiumSince ? new Date(currentUser.premiumSince).toLocaleDateString("fr-FR") : ""}
            </div>
          ) : (
            <Button onClick={() => setOpenArtist(true)} className="mt-6 w-full bg-accent-gradient text-accent-foreground">
              <Crown className="mr-2 h-4 w-4" /> Devenir Artiste Premium
            </Button>
          )}
        </div>

        {/* Fan plan */}
        <div className={`rounded-3xl border-2 p-8 shadow-card-soft ${isFan ? "border-pink-500/40 bg-gradient-to-br from-pink-500/5 via-card to-card shadow-glow" : "border-border bg-card opacity-70"}`}>
          <Heart className="h-10 w-10 text-pink-500" />
          <h2 className="mt-3 text-2xl font-bold">Premium Autres</h2>
          <div className="mt-2 text-4xl font-bold text-gradient">5 €<span className="text-base text-muted-foreground">/mois</span></div>
          <ul className="mt-5 space-y-2 text-sm">
            {fanFeatures.map((f, i) => {
              const Icon = f.icon;
              return (
                <li key={i} className="flex items-start gap-2">
                  <Icon className="mt-0.5 h-4 w-4 shrink-0 text-pink-500" />
                  <span>{f.text}</span>
                </li>
              );
            })}
          </ul>
          {!isFan ? (
            <p className="mt-6 text-xs text-muted-foreground">Réservé aux comptes « Autre ».</p>
          ) : currentUser.isPremiumFan ? (
            <div className="mt-6 rounded-xl bg-emerald-500/15 px-4 py-3 text-sm text-emerald-600">
              <Check className="mb-1 h-5 w-5" /> Premium Autres actif depuis le {currentUser.premiumFanSince ? new Date(currentUser.premiumFanSince).toLocaleDateString("fr-FR") : ""}
            </div>
          ) : (
            <Button onClick={() => setOpenFan(true)} className="mt-6 w-full bg-pink-500 text-white hover:bg-pink-600">
              <Heart className="mr-2 h-4 w-4" /> Passer en Premium Autres
            </Button>
          )}
        </div>
      </div>

      <p className="mt-6 text-center text-xs text-muted-foreground">
        Démo — aucun prélèvement réel n'est effectué.
      </p>

      <PaymentModal
        open={openArtist}
        onOpenChange={setOpenArtist}
        title="Devenir Artiste Premium"
        description="Abonnement mensuel de 10 €. Activé immédiatement."
        amountEUR={10}
        ctaLabel="S'abonner"
        checkout={{ kind: "premium_artist" }}
        onSuccess={(r) => {
          subscribePremium(r.currency, r.amountInCurrency, r.method);
          toast.success("Bienvenue dans le club Artiste Premium ⭐");
        }}
      />
      <PaymentModal
        open={openFan}
        onOpenChange={setOpenFan}
        title="Passer en Premium Autres"
        description="Abonnement mensuel de 5 €. Accès Atelier premium immédiat."
        amountEUR={5}
        ctaLabel="S'abonner"
        checkout={{ kind: "premium_fan" }}
        onSuccess={(r) => {
          subscribePremiumFan(r.currency, r.amountInCurrency, r.method);
          toast.success("Bienvenue dans le Premium Autres 💜");
        }}
      />
    </main>
  );
}