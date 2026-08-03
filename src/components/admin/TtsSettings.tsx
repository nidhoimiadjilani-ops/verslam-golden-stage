import { useEffect, useState } from "react";
import { AudioLines, Loader2, RotateCcw, CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AVAILABLE_ENGINES, DEFAULT_SETTINGS, clearTtsLogs, getTtsLogs, getTtsSettings,
  setTtsSettings, testEngine, type TtsLogEntry, type TtsSettings as Settings,
} from "@/lib/tts/ttsService";

export function TtsSettingsPanel() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [logs, setLogs] = useState<TtsLogEntry[]>([]);
  const [testing, setTesting] = useState<string | null>(null);
  const [results, setResults] = useState<Record<string, { ok: boolean; ms: number; message?: string }>>({});

  useEffect(() => {
    setSettings(getTtsSettings());
    setLogs(getTtsLogs());
    const onLogs = () => setLogs(getTtsLogs());
    window.addEventListener("verslam:tts-logs", onLogs);
    return () => window.removeEventListener("verslam:tts-logs", onLogs);
  }, []);

  const update = (patch: Partial<Settings>) => setSettings(setTtsSettings(patch));

  const runTest = async (id: string) => {
    setTesting(id);
    const r = await testEngine(id);
    setResults((prev) => ({ ...prev, [id]: r }));
    setTesting(null);
  };

  return (
    <section className="mt-8 rounded-2xl border border-border bg-card p-6">
      <div className="flex items-center gap-2">
        <AudioLines className="h-5 w-5 text-accent" />
        <h2 className="text-xl font-bold">Moteur vocal (TTS)</h2>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">
        Moteur principal, secours automatique et journal des générations.
      </p>

      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label>Moteur principal</Label>
          <Select value={settings.primary} onValueChange={(v) => update({ primary: v })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {AVAILABLE_ENGINES.map((e) => (
                <SelectItem key={e.id} value={e.id}>{e.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="tts-timeout">Délai avant basculement (ms)</Label>
          <Input
            id="tts-timeout"
            type="number"
            min={1000}
            max={60000}
            step={500}
            value={settings.timeoutMs}
            onChange={(e) => update({ timeoutMs: Math.max(1000, Number(e.target.value) || 8000) })}
          />
        </div>
        <div className="space-y-2">
          <Label>Secours automatique</Label>
          <div className="flex h-10 items-center gap-3 rounded-md border border-border px-3">
            <Switch checked={settings.fallback} onCheckedChange={(v) => update({ fallback: v })} />
            <span className="text-sm text-muted-foreground">
              {settings.fallback ? "Activé" : "Désactivé"}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {AVAILABLE_ENGINES.map((e) => {
          const r = results[e.id];
          return (
            <Button
              key={e.id}
              variant="outline"
              onClick={() => runTest(e.id)}
              disabled={testing === e.id}
              className="gap-2"
            >
              {testing === e.id ? <Loader2 className="h-4 w-4 animate-spin" />
                : r ? (r.ok ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <XCircle className="h-4 w-4 text-destructive" />)
                : null}
              Tester {e.label}
              {r && <span className="text-xs text-muted-foreground">{r.ms} ms</span>}
            </Button>
          );
        })}
        <Button variant="ghost" onClick={() => { clearTtsLogs(); setLogs([]); }} className="gap-2">
          <RotateCcw className="h-4 w-4" /> Vider le journal
        </Button>
      </div>

      {Object.entries(results).some(([, r]) => !r.ok && r.message) && (
        <ul className="mt-3 space-y-1 text-xs text-destructive">
          {Object.entries(results).filter(([, r]) => !r.ok && r.message).map(([id, r]) => (
            <li key={id}>{id} : {r.message}</li>
          ))}
        </ul>
      )}

      <div className="mt-6">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Journal des générations ({logs.length})
        </h3>
        {logs.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">Aucune génération enregistrée pour l'instant.</p>
        ) : (
          <div className="mt-2 max-h-64 overflow-y-auto rounded-xl border border-border">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-muted/80 backdrop-blur">
                <tr>
                  <th className="px-3 py-2">Heure</th>
                  <th className="px-3 py-2">Moteur utilisé</th>
                  <th className="px-3 py-2">Demandé</th>
                  <th className="px-3 py-2">Mode</th>
                  <th className="px-3 py-2">Caractères</th>
                  <th className="px-3 py-2">Durée</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((l, i) => (
                  <tr key={i} className="border-t border-border/60">
                    <td className="px-3 py-1.5">{new Date(l.at).toLocaleTimeString("fr-FR")}</td>
                    <td className="px-3 py-1.5 font-medium">
                      <span className={l.engine === l.requested ? "text-emerald-500" : "text-amber-500"}>{l.engine}</span>
                    </td>
                    <td className="px-3 py-1.5 text-muted-foreground">{l.requested}</td>
                    <td className="px-3 py-1.5">{l.mode}</td>
                    <td className="px-3 py-1.5">{l.chars}</td>
                    <td className="px-3 py-1.5">{l.ms} ms</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
