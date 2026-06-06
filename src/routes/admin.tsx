import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useSlam, formatTime, type PaymentMethod } from "@/lib/slamStore";
import { Button } from "@/components/ui/button";
import { Shield, Trash2, EyeOff, Eye, Wallet, ArrowDownToLine, Crown } from "lucide-react";
import { format, convert, ALL_CURRENCIES, CURRENCY_LABELS, type CurrencyCode } from "@/lib/currency";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RoleBadges } from "@/components/RoleBadge";
import { toast } from "sonner";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [{ title: "Admin — VerSlam" }],
  }),
  component: Admin,
});

function Admin() {
  const { state, currentUser, deletePost, deleteArtist, toggleHidePost, withdraw } = useSlam();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState<number>(10);
  const [currency, setCurrency] = useState<CurrencyCode>(state.currency);
  const [method, setMethod] = useState<PaymentMethod>("card");

  if (!currentUser?.isAdmin) {
    return (
      <main className="mx-auto max-w-md px-4 py-20 text-center">
        <Shield className="mx-auto h-10 w-10 text-muted-foreground" />
        <h1 className="mt-4 text-2xl font-bold">Accès refusé</h1>
        <p className="mt-2 text-muted-foreground">Réservé aux administrateurs.</p>
        <Link to="/auth" className="mt-6 inline-block">
          <Button className="bg-accent-gradient text-accent-foreground">Connexion admin</Button>
        </Link>
        <p className="mt-4 text-xs text-muted-foreground">admin@verslam.app / admin</p>
      </main>
    );
  }

  const subTx = state.transactions.filter((t) => t.kind === "subscription");

  const submit = () => {
    const eur = convert(amount, currency, "EUR");
    if (eur > state.platformWalletEUR) { toast.error("Solde plateforme insuffisant"); return; }
    if (withdraw("platform", eur, currency, method)) {
      toast.success(`Retrait plateforme de ${format(amount, currency)}`);
      setOpen(false);
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-12">
      <div className="flex items-center gap-3">
        <div className="grid h-12 w-12 place-items-center rounded-2xl bg-accent-gradient shadow-glow">
          <Shield className="h-6 w-6 text-accent-foreground" />
        </div>
        <div>
          <h1 className="text-3xl font-bold">Panneau administrateur</h1>
          <p className="text-muted-foreground">Modère la scène et gère le compte plateforme.</p>
        </div>
      </div>

      <section className="mt-8 rounded-2xl border-2 border-amber-500/30 bg-gradient-to-br from-amber-500/5 to-card p-6 shadow-glow">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-amber-500">
              <Crown className="h-3.5 w-3.5" /> Compte plateforme
            </div>
            <div className="mt-2 text-4xl font-bold text-gradient">
              {format(convert(state.platformWalletEUR, "EUR", state.currency), state.currency)}
            </div>
            <div className="mt-1 text-xs text-muted-foreground">
              ≈ {format(state.platformWalletEUR, "EUR")} · {subTx.length} abonnement{subTx.length > 1 ? "s" : ""} encaissé{subTx.length > 1 ? "s" : ""}
            </div>
          </div>
          <Button
            onClick={() => setOpen(true)}
            disabled={state.platformWalletEUR <= 0}
            className="bg-accent-gradient text-accent-foreground"
          >
            <ArrowDownToLine className="mr-2 h-4 w-4" /> Retirer
          </Button>
        </div>
      </section>

      <div className="mt-8 grid gap-4 sm:grid-cols-4">
        <Stat label="Artistes" value={state.artists.length} />
        <Stat label="Publications" value={state.posts.length} />
        <Stat label="Commentaires" value={state.comments.length} />
        <Stat label="Likes" value={state.posts.reduce((a, p) => a + p.likes.length, 0)} />
      </div>

      <section className="mt-10">
        <h2 className="mb-4 text-xl font-bold">Publications</h2>
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Titre</th>
                <th className="px-4 py-3">Auteur</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {state.posts.map((p) => {
                const a = state.artists.find((x) => x.id === p.authorId);
                return (
                  <tr key={p.id} className="border-t border-border">
                    <td className="px-4 py-3 font-medium">{p.title}</td>
                    <td className="px-4 py-3 text-muted-foreground">{a?.displayName ?? "—"}</td>
                    <td className="px-4 py-3"><span className="rounded-full bg-secondary px-2 py-0.5 text-xs">{p.type}</span></td>
                    <td className="px-4 py-3 text-muted-foreground">{formatTime(p.createdAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <Button variant="ghost" size="icon" onClick={() => toggleHidePost(p.id)}>
                        {p.hidden ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => deletePost(p.id)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="mb-4 text-xl font-bold">Artistes</h2>
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Artiste</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Publications</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {state.artists.map((a) => (
                <tr key={a.id} className="border-t border-border">
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-lg">{a.avatar}</span>
                      <span className="font-medium">{a.displayName}</span>
                      <RoleBadges artist={a} size="sm" />
                    </div>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{a.email}</td>
                  <td className="px-4 py-3">{state.posts.filter((p) => p.authorId === a.id).length}</td>
                  <td className="px-4 py-3 text-right">
                    {!a.isAdmin && (
                      <Button variant="ghost" size="icon" onClick={() => deleteArtist(a.id)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Retrait plateforme</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Devise</Label>
              <Select value={currency} onValueChange={(v) => setCurrency(v as CurrencyCode)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ALL_CURRENCIES.map((c) => <SelectItem key={c} value={c}>{CURRENCY_LABELS[c]}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Montant ({currency})</Label>
              <Input type="number" min={1} value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
              <p className="mt-1 text-xs text-muted-foreground">
                ≈ {format(convert(amount, currency, "EUR"), "EUR")} / solde {format(state.platformWalletEUR, "EUR")}
              </p>
            </div>
            <div>
              <Label>Méthode</Label>
              <Select value={method} onValueChange={(v) => setMethod(v as PaymentMethod)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="card">Virement / Carte</SelectItem>
                  <SelectItem value="paypal">PayPal</SelectItem>
                  <SelectItem value="taptapsend">Tap Tap Send</SelectItem>
                  <SelectItem value="mtn">MTN Mobile Money</SelectItem>
                  <SelectItem value="orange">Orange Money</SelectItem>
                  <SelectItem value="wave">Wave</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <p className="rounded-md bg-muted/60 px-3 py-2 text-[11px] text-muted-foreground">
              Démo — aucun virement réel. Compte cible configuré : nidhoimiadjilani@gmail.com.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Annuler</Button>
            <Button onClick={submit} className="bg-accent-gradient text-accent-foreground">Confirmer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-card-soft">
      <div className="text-3xl font-bold text-gradient">{value}</div>
      <div className="text-sm text-muted-foreground">{label}</div>
    </div>
  );
}