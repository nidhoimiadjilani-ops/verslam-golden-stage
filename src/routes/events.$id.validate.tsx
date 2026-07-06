import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { useSlam } from "@/lib/slamStore";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Camera, CameraOff, CheckCircle2, XCircle, AlertTriangle, ScanLine } from "lucide-react";
import { loadTickets, validateTicket, ticketStats, type ValidateResult, type Ticket } from "@/lib/tickets";
import { toast } from "sonner";

export const Route = createFileRoute("/events/$id/validate")({
  component: ValidatePage,
});

function ValidatePage() {
  const { id } = Route.useParams();
  const { state, currentUser } = useSlam();
  const event = state.events.find((e) => e.id === id);
  if (!event) throw notFound();

  const canValidate = !!currentUser && (currentUser.id === event.authorId || currentUser.isAdmin);

  const [scanning, setScanning] = useState(false);
  const [manual, setManual] = useState("");
  const [last, setLast] = useState<ValidateResult | null>(null);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [stats, setStats] = useState(() => ticketStats(id));
  const readerRef = useRef<HTMLDivElement>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const lockRef = useRef<string | null>(null);

  const refresh = () => {
    setTickets(loadTickets(id));
    setStats(ticketStats(id));
  };
  useEffect(refresh, [id]);

  const handleResult = (payload: string) => {
    if (!currentUser) return;
    if (lockRef.current === payload) return;
    lockRef.current = payload;
    setTimeout(() => { if (lockRef.current === payload) lockRef.current = null; }, 2500);
    const r = validateTicket(id, payload, currentUser.id);
    setLast(r);
    refresh();
    if (r.ok) toast.success(r.message);
    else toast.error(r.message);
  };

  const startScan = async () => {
    if (!readerRef.current) return;
    try {
      const scanner = new Html5Qrcode(readerRef.current.id);
      scannerRef.current = scanner;
      await scanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (decoded) => handleResult(decoded),
        () => {},
      );
      setScanning(true);
    } catch (e: any) {
      toast.error("Caméra indisponible — utilise la saisie manuelle.");
      console.error(e);
    }
  };

  const stopScan = async () => {
    try {
      await scannerRef.current?.stop();
      await scannerRef.current?.clear();
    } catch { /* ignore */ }
    scannerRef.current = null;
    setScanning(false);
  };

  useEffect(() => () => { void stopScan(); }, []);

  if (!canValidate) {
    return (
      <main className="mx-auto max-w-lg px-4 py-16 text-center">
        <AlertTriangle className="mx-auto mb-3 h-10 w-10 text-amber-500" />
        <h1 className="text-xl font-bold">Accès réservé</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Seul l'organisateur de l'événement ou un admin peut valider les billets.
        </p>
        <Link to="/events/$id" params={{ id }} className="mt-4 inline-block text-accent underline">
          Retour à l'événement
        </Link>
      </main>
    );
  }

  const submitManual = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manual.trim()) return;
    handleResult(manual.trim());
    setManual("");
  };

  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <Link to="/events/$id" params={{ id }} className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-accent">
        <ArrowLeft className="h-3 w-3" /> {event.title}
      </Link>

      <h1 className="mt-3 text-2xl font-bold">Validation des billets</h1>
      <p className="text-sm text-muted-foreground">Scan QR ou saisie du code à 6 caractères.</p>

      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        <Card className="p-3"><div className="text-xs text-muted-foreground">Émis</div><div className="text-2xl font-bold">{stats.total}</div></Card>
        <Card className="p-3"><div className="text-xs text-muted-foreground">Validés</div><div className="text-2xl font-bold text-emerald-500">{stats.used}</div></Card>
        <Card className="p-3"><div className="text-xs text-muted-foreground">Restants</div><div className="text-2xl font-bold text-accent">{stats.remaining}</div></Card>
      </div>

      <Card className="mt-4 p-4">
        <div id="qr-reader" ref={readerRef} className="mx-auto aspect-square w-full max-w-sm overflow-hidden rounded-lg bg-black/80" />
        <div className="mt-3 flex justify-center gap-2">
          {!scanning ? (
            <Button onClick={startScan} className="bg-accent-gradient text-accent-foreground">
              <Camera className="mr-2 h-4 w-4" /> Démarrer le scan
            </Button>
          ) : (
            <Button variant="outline" onClick={stopScan}>
              <CameraOff className="mr-2 h-4 w-4" /> Arrêter
            </Button>
          )}
        </div>
      </Card>

      <form onSubmit={submitManual} className="mt-4 flex gap-2">
        <Input
          value={manual}
          onChange={(e) => setManual(e.target.value.toUpperCase())}
          placeholder="Code (ex : A3F7QK)"
          className="font-mono uppercase tracking-widest"
          maxLength={10}
        />
        <Button type="submit" variant="outline">
          <ScanLine className="mr-2 h-4 w-4" /> Valider
        </Button>
      </form>

      {last && (
        <Card className={`mt-4 flex items-start gap-3 p-4 ${last.ok ? "border-emerald-500/50 bg-emerald-500/5" : "border-destructive/50 bg-destructive/5"}`}>
          {last.ok ? <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-500" /> : <XCircle className="h-6 w-6 shrink-0 text-destructive" />}
          <div className="text-sm">
            <div className="font-semibold">{last.message}</div>
            {last.ticket && (
              <div className="mt-1 text-xs text-muted-foreground">
                Code {last.ticket.code} · {last.ticket.priceEUR} € · émis {new Date(last.ticket.purchasedAt).toLocaleString("fr-FR")}
              </div>
            )}
          </div>
        </Card>
      )}

      <h2 className="mt-8 mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        Historique ({tickets.length})
      </h2>
      <div className="space-y-1.5">
        {tickets.length === 0 && <p className="text-sm text-muted-foreground">Aucun billet émis pour le moment.</p>}
        {tickets.slice().sort((a, b) => (a.used === b.used ? b.purchasedAt - a.purchasedAt : a.used ? 1 : -1)).map((t) => {
          const buyer = state.artists.find((a) => a.id === t.userId);
          return (
            <div key={t.id} className={`flex items-center justify-between rounded-md border px-3 py-2 text-xs ${t.used ? "border-border bg-muted/30 opacity-70" : "border-accent/30 bg-card"}`}>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold tracking-widest">{t.code}</span>
                <span className="text-muted-foreground">· {buyer?.displayName ?? "Anonyme"}</span>
              </div>
              <span className={t.used ? "text-muted-foreground" : "text-emerald-500 font-semibold"}>
                {t.used ? `utilisé ${t.usedAt ? new Date(t.usedAt).toLocaleTimeString("fr-FR") : ""}` : "valide"}
              </span>
            </div>
          );
        })}
      </div>
    </main>
  );
}