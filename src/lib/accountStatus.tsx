import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";

export type ProfileType = "slameur" | "chanteur" | "fan";

export interface AccountStatus {
  /** True until the first profile read for the current session resolves. */
  loading: boolean;
  userId: string | null;
  onboarded: boolean;
  profileType: ProfileType | null;
  trialEndsAt: number | null;
  /** Whole days left in the free trial, 0 once it has lapsed. */
  trialDaysLeft: number;
  trialActive: boolean;
  refresh: () => Promise<void>;
}

const Ctx = createContext<AccountStatus | null>(null);

const DAY = 86_400_000;

export function AccountStatusProvider({ children }: { children: ReactNode }) {
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [onboarded, setOnboarded] = useState(true);
  const [profileType, setProfileType] = useState<ProfileType | null>(null);
  const [trialEndsAt, setTrialEndsAt] = useState<number | null>(null);

  const read = useCallback(async (uid: string | null) => {
    if (!uid) {
      setOnboarded(true);
      setProfileType(null);
      setTrialEndsAt(null);
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from("profiles")
      .select("onboarded, profile_type, trial_ends_at")
      .eq("id", uid)
      .maybeSingle();
    setOnboarded(data ? !!data.onboarded : true);
    setProfileType((data?.profile_type as ProfileType | null) ?? null);
    setTrialEndsAt(data?.trial_ends_at ? new Date(data.trial_ends_at).getTime() : null);
    setLoading(false);
  }, []);

  useEffect(() => {
    let alive = true;
    const apply = (uid: string | null) => {
      if (!alive) return;
      setUserId(uid);
      setLoading(true);
      void read(uid);
    };
    void supabase.auth.getSession().then(({ data }) => apply(data.session?.user.id ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "TOKEN_REFRESHED" || event === "INITIAL_SESSION") return;
      apply(session?.user.id ?? null);
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, [read]);

  const value = useMemo<AccountStatus>(() => {
    const left = trialEndsAt ? Math.ceil((trialEndsAt - Date.now()) / DAY) : 0;
    return {
      loading,
      userId,
      onboarded,
      profileType,
      trialEndsAt,
      trialDaysLeft: Math.max(0, left),
      trialActive: left > 0,
      refresh: () => read(userId),
    };
  }, [loading, userId, onboarded, profileType, trialEndsAt, read]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAccountStatus(): AccountStatus {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAccountStatus must be used inside AccountStatusProvider");
  return ctx;
}
