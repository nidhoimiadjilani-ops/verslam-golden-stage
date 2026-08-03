import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { CreditCard, Loader2, RefreshCw, Plus, Settings2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSlam } from "@/lib/slamStore";
import { createKartapayPayment, listKartapayPayments, refreshKartapayPayment } from "@/lib/kartapay.functions";

export const Route = createFileRoute("/payments")({
  head: () => ({
    meta: [
      { title: "Paiements — VerSlam" },
      { name: "description", content: "Créer un paiement KartaPay, suivre son statut et consulter l'historique des transactions VerSlam." },
      { property: "og:title", content: "Paiements — VerSlam" },
      { property: "og:description", content: "Paiements KartaPay : création, statut et historique." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PaymentsPage,
});

type Payment = {
  id: string; reference: string; amount: number; currency: string;
  description: string; status: string; created_at: string; checkout_url: string | null;
};

const STATUS_STYLES: Record<string, string> = {
  succeeded: "bg-emerald-500/15 text-emerald-500",
  processing: "bg-sky-500/15 text-sky-500",
  pending: "bg-amber-500/15 text-amber-500",
  failed: "bg-destructive/15 text-destructive",
  cancelled: "bg-muted text-muted-foreground",
  refunded: "bg-purple-500/15 text-purple-400",
};

function PaymentsPage() {
  const { currentUser } = useSlam();
  const list = useServerFn(listKartapayPayments);
  const create = useServerFn(createKartapayPayment);
  const refreshOne = useServerFn(refreshKartapayPayment);

  const [rows, setRows] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [amount, setAmount] = useState(10);
  const [currency, setCurrency] = useState("EUR");
  const [description, setDescription] = useState("");

  const load = async () => {
    try {
      const data = await list({});
      setRows((data ?? []) as unknown as Payment[]);
    } catch (err) {
      console.warn(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (currentUser) void load();
    else setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id]);

  if (!currentUser) {
    return (
      <main className="mx-auto max-w-md px-4 py-20 text-center">
        <CreditCard className="mx-auto h-10 w-10 text-muted-foreground" />
        <h1 className="mt-4 text-2xl font-bold">Paiements</h1>
        <p className="mt-2 text-muted-foreground">Connecte-toi pour créer et suivre tes paiements.</p>
        <Link to="/auth" className="mt-6 inline-block">
          <Button className="bg-accent-gradient text-accent-foreground">Connexion</Button>
        </Link>
      </main>
    );
  }

  const onCreate = async () => {
    if (amount <= 0) { toast.error("Montant invalide"); return; }
    setCreating(true);
    try {
      const p = await create({ data: { amount, currency, description } });
      toast.success(`Paiement ${(p as any).reference} créé`);
      setDescription("");
      const url = (p as any).checkout_url;
      if (url) window.open(url, "_blank", "noopener");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Création impossible");
    } finally {
      setCreating(false);
    }
  };

  const onRefresh = async (reference: string) => {
    try {
      await refreshOne({ data: { reference } });
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Statut indisponible");
    }
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <div className="flex flex-wrap items-center gap-3">
        <div className="grid h-12 w-12 place-items-center rounded-2xl bg-accent-gradient shadow-glow">
          <CreditCard className="h-6 w-6 text-accent-foreground" />
        </div>
        <div className="flex-1">
          <h1 className="text-3xl font-bold">Paiements</h1>
          <p className="text-muted-foreground">Crée un paiement, suis son statut et consulte l'historique.</p>
        </div>
        {currentUser.isAdmin && (
          <Link to="/admin/kartapay">
            <Button variant="outline" className="gap-2"><Settings2 className="h-4 w-4" /> Configuration KartaPay</Button>
          </Link>
        )}
      </div>

      <section className="mt-8 rounded-2xl border border-border bg-card p-6">
        <h2 className="text-lg font-semibold">Nouveau paiement</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-4">
          <div className="space-y-1.5">
            <Label htmlFor="p-amount">Montant</Label>
            <Input id="p-amount" type="number" min={1} step="0.01" value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="p-currency">Devise</Label>
            <Input id="p-currency" value={currency} onChange={(e) => setCurrency(e.target.value.toUpperCase().slice(0, 3))} />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="p-desc">Description</Label>
            <Input id="p-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Abonnement Premium, billet, album…" />
          </div>
        </div>
        <Button onClick={onCreate} disabled={creating} className="mt-4 gap-2 bg-accent-gradient text-accent-foreground">
          {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Créer le paiement
        </Button>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold">Historique des transactions</h2>
        {loading ? (
          <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Chargement…</p>
        ) : rows.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">Aucun paiement pour l'instant.</p>
        ) : (
          <div className="mt-3 overflow-x-auto rounded-2xl border border-border">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/60">
                <tr>
                  <th className="px-4 py-2">Référence</th>
                  <th className="px-4 py-2">Montant</th>
                  <th className="px-4 py-2">Description</th>
                  <th className="px-4 py-2">Statut</th>
                  <th className="px-4 py-2">Date</th>
                  <th className="px-4 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p.id} className="border-t border-border/60">
                    <td className="px-4 py-2 font-mono text-xs">{p.reference}</td>
                    <td className="px-4 py-2 font-semibold">{Number(p.amount).toFixed(2)} {p.currency}</td>
                    <td className="px-4 py-2 text-muted-foreground">{p.description || "—"}</td>
                    <td className="px-4 py-2">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[p.status] ?? "bg-muted"}`}>{p.status}</span>
                    </td>
                    <td className="px-4 py-2 text-xs text-muted-foreground">{new Date(p.created_at).toLocaleString("fr-FR")}</td>
                    <td className="px-4 py-2 text-right">
                      <Button size="sm" variant="ghost" onClick={() => onRefresh(p.reference)} className="gap-1">
                        <RefreshCw className="h-3.5 w-3.5" /> Statut
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
