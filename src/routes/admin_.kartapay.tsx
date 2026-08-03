import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { CreditCard, Eye, EyeOff, Loader2, RotateCcw, Save, ShieldCheck, Shield } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSlam } from "@/lib/slamStore";
import {
  getKartapayConfig, saveKartapayConfig, testKartapayConnection, resetKartapayConfig,
} from "@/lib/kartapay.functions";

export const Route = createFileRoute("/admin_/kartapay")({
  head: () => ({
    meta: [
      { title: "Configuration KartaPay — VerSlam" },
      { name: "description", content: "Paramétrage sécurisé du fournisseur de paiement KartaPay pour VerSlam." },
      { property: "og:title", content: "Configuration KartaPay — VerSlam" },
      { property: "og:description", content: "Identifiants marchand, authentification et webhooks KartaPay." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: KartapayConfigPage,
});

const EMPTY = {
  merchantId: "", merchantName: "", tokenUrl: "", clientId: "", clientSecret: "",
  grantType: "client_credentials", apiBaseUrl: "", webhookUrl: "", webhookSecret: "",
};

function KartapayConfigPage() {
  const { currentUser } = useSlam();
  const load = useServerFn(getKartapayConfig);
  const save = useServerFn(saveKartapayConfig);
  const test = useServerFn(testKartapayConnection);
  const reset = useServerFn(resetKartapayConfig);

  const [form, setForm] = useState({ ...EMPTY });
  const [masked, setMasked] = useState({ clientSecret: "", webhookSecret: "" });
  const [showSecret, setShowSecret] = useState(false);
  const [showWebhookSecret, setShowWebhookSecret] = useState(false);
  const [busy, setBusy] = useState<"load" | "save" | "test" | "reset" | null>("load");
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  const refresh = async () => {
    try {
      const cfg = await load({});
      if (cfg) {
        setForm({
          merchantId: cfg.merchantId, merchantName: cfg.merchantName, tokenUrl: cfg.tokenUrl,
          clientId: cfg.clientId, clientSecret: "", grantType: cfg.grantType,
          apiBaseUrl: cfg.apiBaseUrl, webhookUrl: cfg.webhookUrl, webhookSecret: "",
        });
        setMasked({ clientSecret: cfg.clientSecretMasked, webhookSecret: cfg.webhookSecretMasked });
      }
    } catch (err) {
      console.warn(err);
    } finally {
      setBusy(null);
    }
  };

  useEffect(() => {
    if (currentUser?.isAdmin) void refresh();
    else setBusy(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.isAdmin]);

  if (!currentUser?.isAdmin) {
    return (
      <main className="mx-auto max-w-md px-4 py-20 text-center">
        <Shield className="mx-auto h-10 w-10 text-muted-foreground" />
        <h1 className="mt-4 text-2xl font-bold">Accès refusé</h1>
        <p className="mt-2 text-muted-foreground">Cette configuration est réservée aux administrateurs.</p>
        <Link to="/auth" className="mt-6 inline-block">
          <Button className="bg-accent-gradient text-accent-foreground">Connexion admin</Button>
        </Link>
      </main>
    );
  }

  const set = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const onSave = async () => {
    setBusy("save");
    try {
      await save({ data: { ...form, clientSecret: form.clientSecret || undefined, webhookSecret: form.webhookSecret || undefined } });
      toast.success("Configuration enregistrée");
      setForm((f) => ({ ...f, clientSecret: "", webhookSecret: "" }));
      await refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Enregistrement impossible");
    } finally {
      setBusy(null);
    }
  };

  const onTest = async () => {
    setBusy("test");
    setResult(null);
    try {
      const r = await test({});
      setResult(r);
      r.ok ? toast.success(r.message) : toast.error(r.message);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Test impossible";
      setResult({ ok: false, message });
      toast.error(message);
    } finally {
      setBusy(null);
    }
  };

  const onReset = async () => {
    setBusy("reset");
    try {
      await reset({});
      setForm({ ...EMPTY });
      setMasked({ clientSecret: "", webhookSecret: "" });
      setResult(null);
      toast.success("Configuration réinitialisée");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Réinitialisation impossible");
    } finally {
      setBusy(null);
    }
  };

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <div className="flex items-center gap-3">
        <div className="grid h-12 w-12 place-items-center rounded-2xl bg-accent-gradient shadow-glow">
          <CreditCard className="h-6 w-6 text-accent-foreground" />
        </div>
        <div>
          <h1 className="text-3xl font-bold">Configuration KartaPay</h1>
          <p className="text-muted-foreground">Identifiants marchand, authentification et webhooks.</p>
        </div>
      </div>

      <div className="mt-8 space-y-6">
        <Card title="Informations du marchand">
          <Field label="Merchant ID" value={form.merchantId} onChange={set("merchantId")} placeholder="mrc_..." />
          <Field label="Nom du marchand" value={form.merchantName} onChange={set("merchantName")} placeholder="VerSlam" />
        </Card>

        <Card title="Authentification">
          <Field label="Token URL" value={form.tokenUrl} onChange={set("tokenUrl")} placeholder="https://api.kartapay.com/oauth/token" />
          <Field label="Client ID" value={form.clientId} onChange={set("clientId")} />
          <div className="space-y-1.5">
            <Label htmlFor="clientSecret">Client Secret</Label>
            <div className="flex gap-2">
              <Input
                id="clientSecret"
                type={showSecret ? "text" : "password"}
                value={form.clientSecret}
                onChange={set("clientSecret")}
                placeholder={masked.clientSecret || "Saisir le secret"}
                autoComplete="off"
              />
              <Button type="button" variant="outline" size="icon" onClick={() => setShowSecret((v) => !v)} aria-label={showSecret ? "Masquer" : "Afficher"}>
                {showSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              {masked.clientSecret
                ? `Secret enregistré (${masked.clientSecret}). Laisse vide pour le conserver.`
                : "Le secret est stocké côté serveur et n'est jamais réaffiché en clair."}
            </p>
          </div>
          <Field label="Grant Type" value={form.grantType} onChange={set("grantType")} />
        </Card>

        <Card title="API">
          <Field label="API Base URL" value={form.apiBaseUrl} onChange={set("apiBaseUrl")} placeholder="https://api.kartapay.com/v1" />
        </Card>

        <Card title="Webhooks">
          <Field label="Webhook URL" value={form.webhookUrl} onChange={set("webhookUrl")} placeholder="https://verslam.app/api/public/kartapay-webhook" />
          <div className="space-y-1.5">
            <Label htmlFor="webhookSecret">Webhook Secret</Label>
            <div className="flex gap-2">
              <Input
                id="webhookSecret"
                type={showWebhookSecret ? "text" : "password"}
                value={form.webhookSecret}
                onChange={set("webhookSecret")}
                placeholder={masked.webhookSecret || "Saisir le secret"}
                autoComplete="off"
              />
              <Button type="button" variant="outline" size="icon" onClick={() => setShowWebhookSecret((v) => !v)} aria-label={showWebhookSecret ? "Masquer" : "Afficher"}>
                {showWebhookSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
            </div>
          </div>
        </Card>

        {result && (
          <div className={`flex items-center gap-2 rounded-xl border p-3 text-sm ${result.ok ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-500" : "border-destructive/40 bg-destructive/10 text-destructive"}`}>
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span className="break-words">{result.message}</span>
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <Button onClick={onTest} variant="outline" disabled={busy !== null} className="gap-2">
            {busy === "test" ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
            Tester la connexion
          </Button>
          <Button onClick={onSave} disabled={busy !== null} className="gap-2 bg-accent-gradient text-accent-foreground">
            {busy === "save" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Enregistrer
          </Button>
          <Button onClick={onReset} variant="ghost" disabled={busy !== null} className="gap-2 text-destructive">
            {busy === "reset" ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
            Réinitialiser
          </Button>
          <Link to="/payments" className="ml-auto">
            <Button variant="secondary" className="gap-2"><CreditCard className="h-4 w-4" /> Paiements</Button>
          </Link>
        </div>
      </div>
    </main>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-6">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

function Field({ label, ...props }: { label: string } & React.ComponentProps<typeof Input>) {
  const id = label.toLowerCase().replace(/[^a-z]+/g, "-");
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} {...props} />
    </div>
  );
}
