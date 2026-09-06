import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getMemberOverview, type MemberOverview } from "@/lib/member.functions";
import { supabase } from "@/integrations/supabase/client";
import { Wallet, Ticket, Receipt, Heart, MessageSquare, Star, Loader2, Crown } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/membre")({
  head: () => ({
    meta: [
      { title: "Mon espace membre — VerSlam" },
      { name: "description", content: "Ta monnaie, tes achats, tes billets et tes interactions sur VerSlam." },
      { property: "og:title", content: "Mon espace membre — VerSlam" },
      { property: "og:description", content: "Monnaie, historique d'achats, billets et interactions." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MemberPage,
});

const KIND_LABEL: Record<string, string> = {
  post: "Texte premium",
  ticket: "Billet",
  album: "Album",
  book: "Livre",
  premium_artist: "Abonnement artiste",
  premium_fan: "Abonnement premium",
};

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });

function MemberPage() {
  const load = useServerFn(getMemberOverview);
  const [data, setData] = useState<MemberOverview | null>(null);
  const [state, setState] = useState<"loading" | "anon" | "ready" | "error">("loading");

  useEffect(() => {
    let alive = true;
    void (async () => {
      const { data: session } = await supabase.auth.getSession();
      if (!session.session) {
        if (alive) setState("anon");
        return;
      }
      try {
        const res = await load({});
        if (!alive) return;
        setData(res);
        setState("ready");
      } catch {
        if (alive) setState("error");
      }
    })();
    return () => {
      alive = false;
    };
  }, [load]);

  if (state === "anon") {
    return (
      <main className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="text-3xl">Espace membre</h1>
        <p className="mt-3 text-muted-foreground">Connecte-toi pour voir ta monnaie, tes achats et tes billets.</p>
        <Link to="/auth" className="mt-6 inline-block">
          <Button className="bg-accent-gradient text-accent-foreground">Se connecter</Button>
        </Link>
      </main>
    );
  }

  if (state !== "ready" || !data) {
    return (
      <main className="mx-auto flex max-w-md items-center justify-center px-4 py-24 text-muted-foreground">
        {state === "error" ? (
          "Impossible de charger ton espace membre."
        ) : (
          <>
            <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Chargement…
          </>
        )}
      </main>
    );
  }

  const trialLeft = data.trialEndsAt
    ? Math.max(0, Math.ceil((new Date(data.trialEndsAt).getTime() - Date.now()) / 86_400_000))
    : 0;

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <div className="eyebrow">Espace membre</div>
      <h1 className="mt-2 text-4xl">{data.displayName}</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {data.username ? `@${data.username} · ` : ""}
        {data.profileType === "fan" ? "Autre" : data.profileType ?? "Profil à choisir"}
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-5">
          <Wallet className="h-5 w-5 text-accent" />
          <div className="mt-2 text-2xl font-semibold">{data.walletEur.toFixed(2)} €</div>
          <div className="text-xs text-muted-foreground">Ma monnaie</div>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5">
          <Receipt className="h-5 w-5 text-accent" />
          <div className="mt-2 text-2xl font-semibold">{data.payments.length}</div>
          <div className="text-xs text-muted-foreground">Achats enregistrés</div>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5">
          <Crown className="h-5 w-5 text-amber-500" />
          <div className="mt-2 text-2xl font-semibold">
            {data.isPremiumArtist || data.isPremiumFan ? "Premium" : trialLeft > 0 ? `${trialLeft} j` : "Standard"}
          </div>
          <div className="text-xs text-muted-foreground">
            {data.isPremiumArtist || data.isPremiumFan ? "Abonnement actif" : "Essai Premium restant"}
          </div>
        </div>
      </div>

      <section className="mt-10">
        <h2 className="flex items-center gap-2 text-xl"><Ticket className="h-5 w-5 text-accent" /> Mes billets</h2>
        {data.tickets.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">Aucun billet acheté pour l'instant.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {data.tickets.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card p-4">
                <div>
                  <div className="font-semibold">{t.eventTitle ?? "Événement"}</div>
                  <div className="text-xs text-muted-foreground">
                    Code {t.code} · {t.startsAt ? fmtDate(t.startsAt) : fmtDate(t.createdAt)}
                  </div>
                </div>
                <span className="rounded-full border border-border px-3 py-1 text-xs">
                  {t.status === "used" ? "Utilisé" : t.status === "valid" ? "Valide" : t.status} · {t.amountEur.toFixed(2)} €
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-10">
        <h2 className="flex items-center gap-2 text-xl"><Receipt className="h-5 w-5 text-accent" /> Historique des achats</h2>
        {data.payments.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">Aucun achat pour l'instant.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {data.payments.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card p-4">
                <div>
                  <div className="font-semibold">{KIND_LABEL[p.kind] ?? p.kind}</div>
                  <div className="text-xs text-muted-foreground">{fmtDate(p.createdAt)}</div>
                </div>
                <span className="text-sm">
                  {p.amountEur.toFixed(2)} {p.currency} ·{" "}
                  <span className={p.status === "paid" ? "text-accent" : "text-muted-foreground"}>
                    {p.status === "paid" ? "payé" : p.status === "pending" ? "en attente" : p.status}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-10">
        <h2 className="flex items-center gap-2 text-xl"><Heart className="h-5 w-5 text-accent" /> Mes interactions</h2>
        {data.interactions.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">Aucune interaction enregistrée.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {data.interactions.map((i, idx) => (
              <li key={`${i.kind}-${i.postId}-${idx}`} className="flex items-center gap-3 rounded-xl border border-border bg-card p-3 text-sm">
                {i.kind === "like" ? (
                  <Heart className="h-4 w-4 shrink-0 text-pink-500" />
                ) : i.kind === "comment" ? (
                  <MessageSquare className="h-4 w-4 shrink-0 text-accent" />
                ) : (
                  <Star className="h-4 w-4 shrink-0 text-amber-500" />
                )}
                <span className="flex-1 truncate">{i.label}</span>
                <span className="text-xs text-muted-foreground">{fmtDate(i.createdAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
