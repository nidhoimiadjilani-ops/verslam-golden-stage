import { useMemo, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CreditCard, Smartphone, Wallet, Globe, Loader2, CheckCircle2 } from "lucide-react";
import { useSlam, type PaymentMethod } from "@/lib/slamStore";
import {
  ALL_CURRENCIES,
  CURRENCY_LABELS,
  convert,
  format,
  type CurrencyCode,
} from "@/lib/currency";
import { runCheckout, isServerTarget, type CheckoutIntent } from "@/lib/checkout";
import { toast } from "sonner";

const METHODS: { id: PaymentMethod; label: string; icon: typeof CreditCard; tag: string }[] = [
  { id: "card", label: "Carte bancaire", icon: CreditCard, tag: "Visa / Mastercard" },
  { id: "mtn", label: "MTN Mobile Money", icon: Smartphone, tag: "Afrique" },
  { id: "orange", label: "Orange Money", icon: Smartphone, tag: "Afrique" },
  { id: "wave", label: "Wave", icon: Smartphone, tag: "Sénégal / CI" },
  { id: "moov", label: "Moov Money", icon: Smartphone, tag: "Afrique" },
  { id: "taptapsend", label: "Tap Tap Send", icon: Wallet, tag: "Démo" },
  { id: "paypal", label: "PayPal", icon: Globe, tag: "International" },
];

export type PaymentResult = {
  currency: CurrencyCode;
  amountInCurrency: number;
  method: PaymentMethod;
  /** Present when the purchase was settled server-side. */
  paymentId?: string;
  grant?: Record<string, unknown>;
};

export function PaymentModal({
  open,
  onOpenChange,
  title,
  description,
  amountEUR,
  ctaLabel = "Payer",
  onSuccess,
  checkout,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  description?: string;
  amountEUR: number;
  ctaLabel?: string;
  onSuccess: (r: PaymentResult) => void;
  /**
   * When provided and the target exists in the database, the price and the
   * entitlement are resolved server-side — the browser never sets the amount.
   */
  checkout?: CheckoutIntent;
}) {
  const { state } = useSlam();
  const [currency, setCurrency] = useState<CurrencyCode>(state.currency);
  const [method, setMethod] = useState<PaymentMethod>("card");
  const [phase, setPhase] = useState<"form" | "processing" | "done">("form");

  const converted = useMemo(() => convert(amountEUR, "EUR", currency), [amountEUR, currency]);

  const finish = (extra?: { paymentId?: string; grant?: Record<string, unknown> }) => {
    setPhase("done");
    setTimeout(() => {
      onSuccess({ currency, amountInCurrency: converted, method, ...extra });
      setPhase("form");
      onOpenChange(false);
    }, 800);
  };

  const pay = () => {
    setPhase("processing");
    const serverSide = checkout && isServerTarget(checkout);
    if (!serverSide) {
      setTimeout(() => finish(), 1400);
      return;
    }
    void (async () => {
      try {
        const res = await runCheckout(
          { ...checkout!, provider: method, currency },
          `sim_${Date.now().toString(36)}`,
        );
        finish({ paymentId: res.paymentId, grant: res.grant });
      } catch (err) {
        setPhase("form");
        toast.error(err instanceof Error ? err.message : "Paiement refusé.");
      }
    })();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (phase === "form") onOpenChange(o); }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>

        {phase === "form" && (
          <div className="space-y-4">
            <div className="rounded-xl bg-accent/10 p-4 text-center">
              <div className="text-xs uppercase tracking-wide text-muted-foreground">Montant</div>
              <div className="mt-1 text-3xl font-bold text-gradient">{format(converted, currency)}</div>
              <div className="mt-1 text-xs text-muted-foreground">≈ {format(amountEUR, "EUR")}</div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Devise
              </label>
              <Select value={currency} onValueChange={(v) => setCurrency(v as CurrencyCode)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ALL_CURRENCIES.map((c) => (
                    <SelectItem key={c} value={c}>{CURRENCY_LABELS[c]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Méthode
              </div>
              <div className="grid grid-cols-2 gap-2">
                {METHODS.map((m) => {
                  const Icon = m.icon;
                  const active = method === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMethod(m.id)}
                      className={`flex items-center gap-2 rounded-lg border p-2.5 text-left text-xs transition-all ${
                        active
                          ? "border-accent bg-accent/10 shadow-glow"
                          : "border-border bg-card hover:border-accent/40"
                      }`}
                    >
                      <Icon className={`h-4 w-4 shrink-0 ${active ? "text-accent" : "text-muted-foreground"}`} />
                      <div className="min-w-0">
                        <div className="truncate font-semibold">{m.label}</div>
                        <div className="truncate text-[10px] text-muted-foreground">{m.tag}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <p className="rounded-md bg-muted/60 px-3 py-2 text-[11px] text-muted-foreground">
              ⚠️ Démo — aucun paiement réel n'est effectué. Les paiements réels nécessiteront l'activation de Stripe + Lovable Cloud.
            </p>
          </div>
        )}

        {phase === "processing" && (
          <div className="flex flex-col items-center gap-3 py-10">
            <Loader2 className="h-10 w-10 animate-spin text-accent" />
            <p className="text-sm text-muted-foreground">Traitement du paiement…</p>
          </div>
        )}

        {phase === "done" && (
          <div className="flex flex-col items-center gap-3 py-10">
            <CheckCircle2 className="h-12 w-12 text-emerald-500" />
            <p className="font-semibold">Paiement validé</p>
            <p className="text-xs text-muted-foreground">Merci !</p>
          </div>
        )}

        {phase === "form" && (
          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>Annuler</Button>
            <Button onClick={pay} className="bg-accent-gradient text-accent-foreground">
              {ctaLabel} · {format(converted, currency)}
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}