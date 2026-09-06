import { useState, type ReactNode } from "react";
import { Heart, Mic2, Music2, Check, Sparkles, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { completeOnboarding } from "@/lib/account.functions";
import { useAccountStatus, type ProfileType } from "@/lib/accountStatus";
import { useSlam } from "@/lib/slamStore";
import { Button } from "@/components/ui/button";

const CHOICES: {
  id: ProfileType;
  label: string;
  icon: typeof Mic2;
  blurb: string;
  perks: string[];
}[] = [
  {
    id: "slameur",
    label: "Slameur",
    icon: Mic2,
    blurb: "Tu écris, tu déclames, tu montes sur scène.",
    perks: ["Textes, audios et vidéos", "Paywall & portefeuille de gains", "Événements et albums Pro"],
  },
  {
    id: "chanteur",
    label: "Chanteur",
    icon: Music2,
    blurb: "Ta voix porte les refrains.",
    perks: ["Audios et vidéos", "Paywall & portefeuille de gains", "Fan-clubs payants"],
  },
  {
    id: "fan",
    label: "Autre",
    icon: Heart,
    blurb: "Tu écoutes, tu soutiens, tu collectionnes — sans publier.",
    perks: ["Soutien direct aux artistes", "Atelier & voix HD en Premium", "Billets et fan-clubs"],
  },
];

/**
 * Blocks the whole app for signed-in accounts that have not chosen a profile
 * type yet. An account is only considered active once this screen is validated.
 */
export function OnboardingGate({ children }: { children: ReactNode }) {
  const { loading, userId, onboarded, refresh } = useAccountStatus();
  const { refreshSession } = useSlam();
  const complete = useServerFn(completeOnboarding);
  const [choice, setChoice] = useState<ProfileType | null>(null);
  const [busy, setBusy] = useState(false);

  if (!userId || loading || onboarded) return <>{children}</>;

  const confirm = async () => {
    if (!choice) return;
    setBusy(true);
    try {
      await complete({ data: { profileType: choice } });
      await refresh();
      // The store caches the role read at sign-in; without this the account
      // keeps showing the default "Autre" profile after a Google/Apple signup.
      await refreshSession();
      toast.success("Bienvenue sur VerSlam — 7 jours de Premium offerts !");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Impossible de valider ton profil.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto max-w-3xl px-4 py-14">
      <div className="eyebrow">Dernière étape</div>
      <h1 className="mt-2 text-4xl md:text-5xl">Choisis ton profil</h1>
      <p className="mt-3 max-w-xl text-muted-foreground">
        Ton compte s'active dès que tu as choisi. Tu reçois automatiquement{" "}
        <span className="font-semibold text-accent">7 jours de Premium offerts</span>, sans carte bancaire.
      </p>

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {CHOICES.map((c) => {
          const active = choice === c.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setChoice(c.id)}
              aria-pressed={active}
              className={`rounded-2xl border-2 p-5 text-left transition-all ${
                active
                  ? "border-accent bg-accent/10 shadow-glow"
                  : "border-border bg-card hover:border-accent/40 hover:shadow-lift"
              }`}
            >
              <c.icon className={`h-6 w-6 ${active ? "text-accent" : "text-muted-foreground"}`} />
              <div className="mt-3 text-lg font-semibold">{c.label}</div>
              <p className="mt-1 text-xs text-muted-foreground">{c.blurb}</p>
              <ul className="mt-3 space-y-1">
                {c.perks.map((p) => (
                  <li key={p} className="flex gap-1.5 text-[11px] text-muted-foreground">
                    <Check className="mt-0.5 h-3 w-3 shrink-0 text-accent" /> {p}
                  </li>
                ))}
              </ul>
            </button>
          );
        })}
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <Button
          size="lg"
          disabled={!choice || busy}
          onClick={() => void confirm()}
          className="bg-accent-gradient text-accent-foreground hover:opacity-90"
        >
          {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
          Activer mon compte
        </Button>
        <span className="text-xs text-muted-foreground">Ce choix détermine tes fonctionnalités. Il ne te sera plus redemandé.</span>
      </div>
    </main>
  );
}
