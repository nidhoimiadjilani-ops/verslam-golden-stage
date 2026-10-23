import { useServerFn } from "@tanstack/react-start";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { listAllCourses, saveCourse, deleteCourse, type CourseSession } from "@/lib/events.functions";
import { MonthCalendar } from "@/components/MonthCalendar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Plus, Pencil, Trash2 } from "lucide-react";

type Level = "Débutant" | "Intermédiaire" | "Confirmé";
type Form = { id?: string; kind: "chanteur" | "atelier"; title: string; description: string; level: Level; startsAt: string; durationMinutes: number; location: string; isPublished: boolean };
const empty: Form = { kind: "chanteur", title: "", description: "", level: "Débutant", startsAt: "", durationMinutes: 60, location: "", isPublished: true };
const toLocal = (iso: string) => new Date(new Date(iso).getTime() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16);

export function CoursesManager() {
  const load = useServerFn(listAllCourses);
  const save = useServerFn(saveCourse);
  const remove = useServerFn(deleteCourse);
  const [items, setItems] = useState<CourseSession[] | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    try { setItems(await load()); } catch (e) { toast.error(e instanceof Error ? e.message : "Chargement impossible"); setItems([]); }
  }, [load]);
  useEffect(() => { void refresh(); }, [refresh]);

  if (!items) return <div className="flex justify-center py-10"><Loader2 className="h-5 w-5 animate-spin" /></div>;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setBusy(true);
    try { await save({ data: form }); toast.success("Cours enregistré"); setForm(null); await refresh(); }
    catch (err) { toast.error(err instanceof Error ? err.message : "Erreur"); }
    finally { setBusy(false); }
  };

  return (
    <div className="space-y-4">
      <MonthCalendar items={items.map((c) => ({ id: c.id, date: c.startsAt, label: c.title, tone: c.kind }))} onSelect={(id) => { const c = items.find((x) => x.id === id); if (c) setForm({ ...c, description: c.description ?? "", location: c.location ?? "", level: c.level as Level, startsAt: toLocal(c.startsAt) }); }} />
      <div className="flex justify-end"><Button onClick={() => setForm({ ...empty })}><Plus className="mr-1 h-4 w-4" />Nouveau cours</Button></div>
      {form && (
        <form onSubmit={submit} className="grid gap-3 rounded-2xl border border-accent/40 bg-card p-4 sm:grid-cols-2">
          <div><Label>Type</Label>
            <Select value={form.kind} onValueChange={(v) => setForm({ ...form, kind: v as Form["kind"] })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="chanteur">Leçon Chanteur</SelectItem><SelectItem value="atelier">Cours Atelier</SelectItem></SelectContent>
            </Select>
          </div>
          <div><Label>Niveau</Label>
            <Select value={form.level} onValueChange={(v) => setForm({ ...form, level: v as Level })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{["Débutant", "Intermédiaire", "Confirmé"].map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="sm:col-span-2"><Label>Titre</Label><Input required maxLength={150} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
          <div className="sm:col-span-2"><Label>Description</Label><Textarea rows={3} maxLength={3000} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          <div><Label>Date et heure</Label><Input type="datetime-local" required value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} /></div>
          <div><Label>Durée (min)</Label><Input type="number" min={5} max={600} value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: Number(e.target.value) || 60 })} /></div>
          <div><Label>Lieu / lien</Label><Input maxLength={150} value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></div>
          <label className="flex items-center gap-2 text-sm"><Switch checked={form.isPublished} onCheckedChange={(v) => setForm({ ...form, isPublished: v })} />Publié</label>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <Button type="button" variant="outline" onClick={() => setForm(null)}>Annuler</Button>
            <Button type="submit" disabled={busy}>Enregistrer</Button>
          </div>
        </form>
      )}
      {items.length === 0 && <p className="text-sm text-muted-foreground">Aucun cours programmé.</p>}
      {items.map((c) => (
        <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card p-3">
          <div>
            <div className="text-xs text-accent">{c.kind === "chanteur" ? "Leçon Chanteur" : "Cours Atelier"} · {c.level}{!c.isPublished && " · brouillon"}</div>
            <div className="font-semibold">{c.title}</div>
            <div className="text-xs text-muted-foreground">{new Date(c.startsAt).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" })} · {c.durationMinutes} min · {c.location ?? "En ligne"}</div>
          </div>
          <div className="flex gap-1">
            <Button size="sm" variant="ghost" aria-label="Modifier" onClick={() => setForm({ ...c, description: c.description ?? "", location: c.location ?? "", level: c.level as Level, startsAt: toLocal(c.startsAt) })}><Pencil className="h-4 w-4" /></Button>
            <Button size="sm" variant="ghost" aria-label="Supprimer" onClick={async () => { if (!confirm("Supprimer ce cours ?")) return; try { await remove({ data: { id: c.id } }); toast.success("Cours supprimé"); await refresh(); } catch (e) { toast.error(e instanceof Error ? e.message : "Erreur"); } }}><Trash2 className="h-4 w-4 text-destructive" /></Button>
          </div>
        </div>
      ))}
    </div>
  );
}
