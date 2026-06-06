import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useSlam, type PaymentMethod } from "@/lib/slamStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Wallet, ArrowDownToLine, FileText, Music, Video, Sparkles } from "lucide-react";
import { format, convert, ALL_CURRENCIES, CURRENCY_LABELS, type CurrencyCode } from "@/lib/currency";
import { toast } from "sonner";

export const Route = createFileRoute("/earnings")({
  head: () => ({ meta: [{ title: "Earnings — VerSlam" }] }),
  component: Earnings,
});

function Earnings() {
  const { currentUser, state, withdraw } = useSlam();
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [amount, setAmount] = useState<number>(10);
  const [currency, setCurrency] = useState<CurrencyCode>(state.currency);
  const [method, setMethod] = useState<PaymentMethod>("card");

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
        <Wallet className="mx-auto h-10 w-10 text-muted-foreground" />
        <h1 className="mt-3 text-2xl font-bold">Réservé aux Slameurs</h1>
        <p className="mt-2 text-muted-foreground">L'onglet Earnings est pour les artistes.</p>
      </main>
    );
  }

  const balanceEUR = state.wallets[currentUser.id] ?? 0;
  const myTx = state.transactions.filter(
    (t) => (t.kind === "unlock" || t.kind === "tip") && t.artistId === currentUser.id,
  ).concat(state.transactions.filter((t) => t.kind === "withdraw" && t.artistId === currentUser.id));

  const submitWithdraw = () => {
    const eur = convert(amount, currency, "EUR");
    if (eur > balanceEUR) {
      toast.error("Solde insuffisant");
      return;
    }
    if (withdraw("artist", eur, currency, method)) {
      toast.success(`Retrait de ${format(amount, currency)} effectué (démo).`);
      setWithdrawOpen(false);
    }
  };

  const typeIcon = (t?: string) => {
    const p = state.posts.find((x) => x.id === t);
    if (!p) return Sparkles;
    return p.type === "audio" ? Music : p.type === "video" ? Video : FileText;
  };

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <header className="mb-6 flex items-center gap-3">
        <div className="grid h-12 w-12 place-items-center rounded-2xl bg-accent-gradient shadow-glow">
          <Wallet className="h-6 w-6 text-accent-foreground" />
        </div>
        <div>
          <h1 className="text-3xl font-bold">Mes Earnings</h1>
          <p className="text-sm text-muted-foreground">Tes paiements reçus pour tes œuvres premium.</p>
        </div>
      </header>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-5 shadow-card-soft sm:col-span-2">
          <div className="text-xs uppercase tracking-wide text-muted-foreground">Solde disponible</div>
          <div className="mt-2 text-4xl font-bold text-gradient">
            {format(convert(balanceEUR, "EUR", state.currency), state.currency)}
          </div>
          <div className="mt-1 text-xs text-muted-foreground">≈ {format(balanceEUR, "EUR")}</div>
          <Button
            onClick={() => setWithdrawOpen(true)}
            disabled={balanceEUR <= 0}
            className="mt-4 bg-accent-gradient text-accent-foreground"
          >
            <ArrowDownToLine className="mr-2 h-4 w-4" /> Retirer
          </Button>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="text-xs uppercase tracking-wide text-muted-foreground">Œuvres premium</div>
          <div className="mt-2 text-3xl font-bold">
            {state.posts.filter((p) => p.authorId === currentUser.id && p.premium).length}
          </div>
          <div className="mt-1 text-xs text-muted-foreground">en vente</div>
        </div>
      </div>

      <section className="mt-8">
        <h2 className="mb-3 text-xl font-bold">Historique</h2>
        <div className="rounded-2xl border border-border bg-card">
          {myTx.length === 0 ? (
            <p className="p-8 text-center text-sm text-muted-foreground">
              Aucune transaction pour le moment.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {myTx.map((t) => {
                const post = t.postId ? state.posts.find((p) => p.id === t.postId) : null;
                const Icon = typeIcon(t.postId);
                return (
                  <li key={t.id} className="flex items-center gap-3 p-4">
                    <div className={`grid h-9 w-9 place-items-center rounded-full ${t.kind === "withdraw" ? "bg-destructive/15 text-destructive" : "bg-accent/15 text-accent"}`}>
                      {t.kind === "withdraw" ? <ArrowDownToLine className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                    </div>
                    <div className="flex-1">
                      <div className="text-sm font-semibold">
                        {t.kind === "withdraw" ? "Retrait" : (post?.title ?? "Achat")}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {new Date(t.createdAt).toLocaleString("fr-FR")} · {t.method}
                      </div>
                    </div>
                    <div className={`text-sm font-bold ${t.kind === "withdraw" ? "text-destructive" : "text-emerald-500"}`}>
                      {t.kind === "withdraw" ? "−" : "+"}{format(t.amountEUR, "EUR")}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      <p className="mt-6 text-center text-xs text-muted-foreground">
        ⚠️ Démo — aucun argent réel. Activer Stripe + Lovable Cloud pour des retraits réels.
      </p>

      <Dialog open={withdrawOpen} onOpenChange={setWithdrawOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Retirer mes gains</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Devise</Label>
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
              <Label>Montant ({currency})</Label>
              <Input
                type="number"
                min={1}
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
              />
              <p className="mt-1 text-xs text-muted-foreground">
                ≈ {format(convert(amount, currency, "EUR"), "EUR")} / solde {format(balanceEUR, "EUR")}
              </p>
            </div>
            <div>
              <Label>Méthode de retrait</Label>
              <Select value={method} onValueChange={(v) => setMethod(v as PaymentMethod)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="card">Virement / Carte</SelectItem>
                  <SelectItem value="mtn">MTN Mobile Money</SelectItem>
                  <SelectItem value="orange">Orange Money</SelectItem>
                  <SelectItem value="wave">Wave</SelectItem>
                  <SelectItem value="moov">Moov Money</SelectItem>
                  <SelectItem value="taptapsend">Tap Tap Send</SelectItem>
                  <SelectItem value="paypal">PayPal</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setWithdrawOpen(false)}>Annuler</Button>
            <Button onClick={submitWithdraw} className="bg-accent-gradient text-accent-foreground">
              Confirmer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}