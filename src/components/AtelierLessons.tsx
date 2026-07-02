import { useEffect, useMemo, useState } from "react";
import { LESSONS } from "@/lib/academie/lessons";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Check, ChevronLeft, ChevronRight, Sparkles, Volume2, Square, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { speakSlamHD } from "@/lib/hdSpeech";
import type { SpeakHandle } from "@/lib/slamSpeech";

const STORAGE_KEY = "verslam:atelier:progress:v1";

type Progress = Record<string, { done: boolean; note?: string }>;

function loadProgress(): Progress {
  if (typeof window === "undefined") return {};
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}"); } catch { return {}; }
}
function saveProgress(p: Progress) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
}

export function AtelierLessons() {
  const [progress, setProgress] = useState<Progress>({});
  const [current, setCurrent] = useState(0);
  const [note, setNote] = useState("");
  const [speaking, setSpeaking] = useState(false);
  const [speakLoading, setSpeakLoading] = useState(false);
  const [handle, setHandle] = useState<SpeakHandle | null>(null);

  useEffect(() => { setProgress(loadProgress()); }, []);
  useEffect(() => () => { handle?.stop(); }, [handle]);

  const lessons = LESSONS;
  const lesson = lessons[current];
  const done = !!progress[lesson.slug]?.done;
  const totalDone = Object.values(progress).filter((v) => v.done).length;
  const pct = Math.round((totalDone / lessons.length) * 100);

  useEffect(() => {
    setNote(progress[lesson.slug]?.note ?? "");
  }, [current, lesson.slug, progress]);

  const toggleDone = () => {
    const next = { ...progress, [lesson.slug]: { done: !done, note } };
    setProgress(next);
    saveProgress(next);
    if (!done) toast.success("Leçon validée ✨");
  };

  const saveNote = () => {
    const next = { ...progress, [lesson.slug]: { ...(progress[lesson.slug] ?? { done: false }), note } };
    setProgress(next);
    saveProgress(next);
    toast.success("Exercice enregistré");
  };

  const listen = async () => {
    if (speaking) { handle?.stop(); setHandle(null); setSpeaking(false); return; }
    setSpeakLoading(true);
    try {
      const h = speakSlamHD(lesson.voiceExtract, {
        onEnd: () => { setSpeaking(false); setHandle(null); },
      });
      setHandle(h);
      setSpeaking(true);
    } catch (e) {
      toast.error((e as Error).message || "Voix indisponible");
    } finally { setSpeakLoading(false); }
  };

  const go = (delta: number) => {
    const n = Math.max(0, Math.min(lessons.length - 1, current + delta));
    setCurrent(n);
    handle?.stop(); setHandle(null); setSpeaking(false);
  };

  const levelColor: Record<string, string> = {
    Débutant: "bg-emerald-500/15 text-emerald-500 border-emerald-500/30",
    Intermédiaire: "bg-sky-500/15 text-sky-500 border-sky-500/30",
    Confirmé: "bg-amber-500/15 text-amber-500 border-amber-500/30",
  };

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5"><Sparkles className="h-3.5 w-3.5 text-accent" /> Progression</span>
          <span>{totalDone}/{lessons.length} leçons — {pct}%</span>
        </div>
        <Progress value={pct} className="mt-2" />
        <div className="mt-3 flex flex-wrap gap-1.5">
          {lessons.map((l, i) => {
            const d = !!progress[l.slug]?.done;
            const active = i === current;
            return (
              <button
                key={l.slug}
                onClick={() => setCurrent(i)}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] transition-colors ${
                  active ? "border-accent bg-accent/15 text-accent" :
                  d ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-500" :
                  "border-border bg-card text-muted-foreground hover:border-accent/40"
                }`}
              >
                {d && <Check className="h-3 w-3" />} {l.emoji} {i + 1}. {l.title}
              </button>
            );
          })}
        </div>
      </Card>

      <Card className="p-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className={levelColor[lesson.level]}>{lesson.level}</Badge>
          <span className="text-xs text-muted-foreground">Leçon {current + 1}/{lessons.length} · {lesson.readingMinutes} min</span>
          {done && <Badge className="ml-auto bg-emerald-500 text-white">Validée</Badge>}
        </div>
        <h2 className="mt-2 text-2xl font-bold">
          <span className="mr-2">{lesson.emoji}</span>{lesson.title}
        </h2>
        <p className="text-sm text-muted-foreground">{lesson.subtitle}</p>

        <p className="mt-4 font-serif italic text-foreground/90">{lesson.intro}</p>

        <div className="mt-5 space-y-5">
          {lesson.sections.map((s, i) => (
            <section key={i}>
              <h3 className="text-sm font-bold uppercase tracking-wide text-accent">{s.heading}</h3>
              <div className="mt-2 space-y-2 text-sm leading-relaxed">
                {s.paragraphs.map((p, j) => <p key={j}>{p}</p>)}
              </div>
              {s.keyPoints && (
                <ul className="mt-3 space-y-1 rounded-lg border border-accent/30 bg-accent/5 p-3 text-xs">
                  {s.keyPoints.map((k, j) => (
                    <li key={j} className="flex gap-2"><Check className="h-3.5 w-3.5 shrink-0 text-accent" /> {k}</li>
                  ))}
                </ul>
              )}
              {s.example && (
                <div className="mt-3 rounded-lg border-l-2 border-accent bg-muted/40 p-3 font-serif text-sm italic">
                  <div className="mb-1 text-[10px] font-sans font-bold uppercase not-italic tracking-wider text-muted-foreground">{s.example.title}</div>
                  <div className="whitespace-pre-line">{s.example.body}</div>
                </div>
              )}
            </section>
          ))}
        </div>

        <div className="mt-5 rounded-xl border border-accent/30 bg-accent/5 p-4">
          <div className="text-xs font-bold uppercase tracking-wider text-accent">À retenir</div>
          <ul className="mt-2 space-y-1 text-sm">
            {lesson.toRemember.map((k, i) => (
              <li key={i} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" /> {k}</li>
            ))}
          </ul>
        </div>

        <div className="mt-4 rounded-xl border border-border bg-card p-4">
          <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Extrait à écouter</div>
          <p className="mt-1 whitespace-pre-line font-serif text-sm italic">« {lesson.voiceExtract} »</p>
          <Button size="sm" variant="outline" className="mt-2" onClick={listen} disabled={speakLoading}>
            {speakLoading ? <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" /> : speaking ? <Square className="mr-2 h-3.5 w-3.5" /> : <Volume2 className="mr-2 h-3.5 w-3.5" />}
            {speaking ? "Arrêter" : "Écouter (voix HD)"}
          </Button>
        </div>

        <div className="mt-4 rounded-xl border border-border bg-muted/30 p-4">
          <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Exercice — {lesson.exercise.title}</div>
          <ol className="mt-2 space-y-1 text-sm">
            {lesson.exercise.steps.map((s, i) => (
              <li key={i} className="flex gap-2">
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-accent text-[10px] font-bold text-accent-foreground">{i + 1}</span>
                {s}
              </li>
            ))}
          </ol>
          <Textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Écris ta réponse à l'exercice ici…"
            rows={5}
            className="mt-3 font-serif"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={saveNote} disabled={!note.trim()}>Enregistrer</Button>
            <Button size="sm" onClick={toggleDone} className={done ? "" : "bg-accent-gradient text-accent-foreground"}>
              {done ? "Marquer à refaire" : "✓ Valider la leçon"}
            </Button>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between">
          <Button variant="ghost" size="sm" onClick={() => go(-1)} disabled={current === 0}>
            <ChevronLeft className="mr-1 h-4 w-4" /> Précédente
          </Button>
          <Button variant="ghost" size="sm" onClick={() => go(1)} disabled={current === lessons.length - 1}>
            Suivante <ChevronRight className="ml-1 h-4 w-4" />
          </Button>
        </div>
      </Card>
    </div>
  );
}