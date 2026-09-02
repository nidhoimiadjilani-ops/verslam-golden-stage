import { useEffect, useState } from "react";
import { Lock, Crown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSlam, type Post } from "@/lib/slamStore";
import { PaymentModal } from "@/components/PaymentModal";
import { format } from "@/lib/currency";
import { fetchPremiumBody } from "@/lib/checkout";
import { toast } from "sonner";

/** First stanza only (split on first blank line). */
export function firstStanza(text: string) {
  const idx = text.indexOf("\n\n");
  if (idx < 0) return { preview: text, hasMore: false };
  return { preview: text.slice(0, idx), hasMore: true };
}

export function TextPaywall({ post }: { post: Post }) {
  const { hasUnlocked, currentUser, purchaseUnlock } = useSlam();
  const [open, setOpen] = useState(false);
  const [serverBody, setServerBody] = useState<string | null>(null);

  const owns = currentUser?.id === post.authorId;
  const unlocked = hasUnlocked(post.id);
  const shouldGate = !!post.premium && !owns && !unlocked && !!post.priceEUR;

  // The full text of a paid post never travels to unentitled clients: it lives
  // in a protected table and is fetched only once access is granted.
  useEffect(() => {
    let alive = true;
    if (!post.premium || shouldGate) {
      setServerBody(null);
      return;
    }
    void fetchPremiumBody(post.id).then((b) => {
      if (alive) setServerBody(b);
    });
    return () => {
      alive = false;
    };
  }, [post.id, post.premium, shouldGate]);

  if (!shouldGate) {
    return (
      <p className="whitespace-pre-line font-serif text-[15px] leading-relaxed text-foreground/90">
        {serverBody ?? post.content}
      </p>
    );
  }

  const { preview } = firstStanza(post.content);
  return (
    <>
      <div className="relative">
        <p className="whitespace-pre-line font-serif text-[15px] leading-relaxed text-foreground/90">
          {preview}
        </p>
        <div className="mt-3 rounded-xl border border-dashed border-accent/40 bg-accent/5 p-4 text-center">
          <Crown className="mx-auto mb-2 h-5 w-5 text-accent" />
          <div className="text-sm font-semibold">Œuvre premium</div>
          <p className="mt-1 text-xs text-muted-foreground">
            Lis la suite pour {format(post.priceEUR!, "EUR")}.
          </p>
          <Button
            size="sm"
            className="mt-3 bg-accent-gradient text-accent-foreground"
            onClick={() => {
              if (!currentUser) {
                toast.error("Connecte-toi pour débloquer.");
                return;
              }
              setOpen(true);
            }}
          >
            <Lock className="mr-1.5 h-3.5 w-3.5" /> Déverrouiller
          </Button>
        </div>
      </div>
      <PaymentModal
        open={open}
        onOpenChange={setOpen}
        title={`Débloquer « ${post.title} »`}
        description="Le texte intégral sera disponible immédiatement."
        amountEUR={post.priceEUR!}
        ctaLabel="Débloquer"
        checkout={{ kind: "post", targetId: post.id }}
        onSuccess={(r) => {
          purchaseUnlock(post.id, r.currency, r.amountInCurrency, r.method);
          toast.success("Texte débloqué — bonne lecture !");
        }}
      />
    </>
  );
}

export function MediaPaywall({
  post,
  children,
  trigger,
}: {
  post: Post;
  children: React.ReactNode;
  trigger: { previewSeconds: number; reachedPreviewEnd: boolean };
}) {
  const { hasUnlocked, currentUser, purchaseUnlock } = useSlam();
  const [open, setOpen] = useState(false);
  const owns = currentUser?.id === post.authorId;
  const unlocked = hasUnlocked(post.id);
  const shouldGate =
    !!post.premium && !owns && !unlocked && !!post.priceEUR && trigger.reachedPreviewEnd;

  return (
    <div className="relative">
      {children}
      {!!post.premium && !owns && !unlocked && (
        <div className="mt-2 flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1 rounded-full bg-accent/15 px-2 py-0.5 text-accent">
            <Crown className="h-3 w-3" /> Premium · aperçu {trigger.previewSeconds}s
          </span>
          <span className="text-muted-foreground">{format(post.priceEUR!, "EUR")}</span>
        </div>
      )}
      {shouldGate && (
        <div className="absolute inset-0 flex flex-col items-center justify-center rounded-xl bg-background/85 backdrop-blur-md">
          <Crown className="mb-2 h-7 w-7 text-accent" />
          <p className="px-4 text-center text-sm">
            Fin de l'aperçu. Continue pour {format(post.priceEUR!, "EUR")}.
          </p>
          <Button
            className="mt-3 bg-accent-gradient text-accent-foreground"
            onClick={() => {
              if (!currentUser) {
                toast.error("Connecte-toi pour débloquer.");
                return;
              }
              setOpen(true);
            }}
          >
            <Lock className="mr-1.5 h-3.5 w-3.5" /> Déverrouiller
          </Button>
        </div>
      )}
      <PaymentModal
        open={open}
        onOpenChange={setOpen}
        title={`Débloquer « ${post.title} »`}
        description="Lecture intégrale disponible immédiatement."
        amountEUR={post.priceEUR ?? 0}
        ctaLabel="Débloquer"
        checkout={{ kind: "post", targetId: post.id }}
        onSuccess={(r) => {
          purchaseUnlock(post.id, r.currency, r.amountInCurrency, r.method);
          toast.success("Œuvre débloquée !");
        }}
      />
    </div>
  );
}