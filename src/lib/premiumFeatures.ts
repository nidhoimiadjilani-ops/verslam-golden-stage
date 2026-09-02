import { useAccountStatus } from "@/lib/accountStatus";
import { useSlam } from "@/lib/slamStore";

export type FeatureKey =
  | "hd_voice"
  | "ai_teacher"
  | "dictionary"
  | "paywall"
  | "stats"
  | "unlimited_lessons";

export interface PremiumAccess {
  /** Paid artist plan (10 €/mois). */
  premiumArtist: boolean;
  /** Paid listener plan (5 €/mois). */
  premiumFan: boolean;
  /** 7-day free trial still running. */
  trialActive: boolean;
  trialDaysLeft: number;
  trialEndsAt: number | null;
  /** Any premium entitlement, paid or trial. */
  active: boolean;
  source: "artist" | "fan" | "trial" | "none";
  can: (feature: FeatureKey) => boolean;
}

/** Single source of truth for premium gating across the interface. */
export function usePremiumAccess(): PremiumAccess {
  const { currentUser } = useSlam();
  const { trialActive, trialDaysLeft, trialEndsAt } = useAccountStatus();

  const premiumArtist = !!currentUser?.isPremium;
  const premiumFan = !!currentUser?.isPremiumFan;
  const active = premiumArtist || premiumFan || trialActive;
  const source: PremiumAccess["source"] = premiumArtist
    ? "artist"
    : premiumFan
      ? "fan"
      : trialActive
        ? "trial"
        : "none";

  const can = (feature: FeatureKey) => {
    switch (feature) {
      case "paywall":
      case "stats":
        // Monetisation tools stay reserved to the paid artist plan.
        return premiumArtist;
      case "hd_voice":
      case "ai_teacher":
      case "dictionary":
      case "unlimited_lessons":
        return active;
      default:
        return false;
    }
  };

  return { premiumArtist, premiumFan, trialActive, trialDaysLeft, trialEndsAt, active, source, can };
}

export const FEATURE_LABELS: { key: FeatureKey; label: string; hint: string }[] = [
  { key: "ai_teacher", label: "Lyra, la prof IA", hint: "Coaching illimité et mémorisation de ton style" },
  { key: "hd_voice", label: "Déclamation voix HD", hint: "Voix humaine ElevenLabs + refrains chantés" },
  { key: "dictionary", label: "Dictionnaire & correcteur", hint: "Rimes, expressions, orthographe sans limite" },
  { key: "unlimited_lessons", label: "Leçons express illimitées", hint: "Tout le parcours Académie dans l'Atelier" },
  { key: "paywall", label: "Paywall & monétisation", hint: "Vends tes textes, audios, vidéos et albums" },
  { key: "stats", label: "Statistiques & revenus", hint: "Écoutes, déverrouillages, gains détaillés" },
];
