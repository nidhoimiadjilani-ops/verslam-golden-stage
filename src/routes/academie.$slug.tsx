import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { getLessonBySlug, LESSONS } from "@/lib/academie/lessons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowLeft, ArrowRight, Clock, GraduationCap, Play, Square, Volume2 } from "lucide-react";
import { speakSlam, isSpeechSynthesisSupported, type SpeakHandle } from "@/lib/slamSpeech";
import { speakSlamHD } from "@/lib/hdSpeech";
import { toast } from "sonner";

export const Route = createFileRoute("/academie/$slug")({
  head: ({ params }) => {
    const lesson = getLessonBySlug(params.slug);
    return {
      meta: [
        { title: lesson ? `${lesson.title} — Académie VerSlam` : "Cours — VerSlam" },
        { name: "description", content: lesson?.subtitle ?? "Cours de slam" },
      ],
    };
  },
  component: LessonPage,
});

function LessonPage() {
  const { slug } = Route.useParams();
  const lesson = getLessonBySlug(slug);
  if (!lesson) throw notFound();

  const [handle, setHandle] = useState<SpeakHandle | null>(null);
  const [playing, setPlaying] = useState<"none" | "std" | "hd">("none");

  useEffect(() => () => handle?.stop(), [handle]);

  const idx = LESSONS.findIndex((l) => l.slug === lesson.slug);
  const prev = idx > 0 ? LESSONS[idx - 1] : null;
  const next = idx < LESSONS.length - 1 ? LESSONS[idx + 1] : null;

  const play = (mode: "std" | "hd") => {
    handle?.stop();
    if (mode === "std" && !isSpeechSynthesisSupported()) {
      toast.error("Synthèse vocale non supportée sur ce navigateur");
      return;
    }
    setPlaying(mode);
    const h =
      mode === "hd"
        ? speakSlamHD(lesson.voiceExtract, {
            mode: lesson.voiceMode ?? "slam",
            onEnd: () => setPlaying("none"),
          })
        : speakSlam(lesson.voiceExtract, { onEnd: () => setPlaying("none") });
    setHandle(h);
  };

  const stop = () => {
    handle?.stop();
    setHandle(null);
    setPlaying("none");
  };

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <Link
        to="/academie"
        className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-accent"
      >
        <ArrowLeft className="h-3 w-3" /> Académie
      </Link>

      <header className="mt-4">
        <div className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-xs font-medium text-accent">
          <GraduationCap className="h-3.5 w-3.5" /> Cours {lesson.order} · {lesson.level}
        </div>
        <div className="mt-4 flex items-start gap-4">
          <div className="text-5xl">{lesson.emoji}</div>
          <div>
            <h1 className="text-3xl font-bold md:text-4xl">{lesson.title}</h1>
            <p className="mt-1 text-muted-foreground">{lesson.subtitle}</p>
            <div className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="h-3 w-3" /> {lesson.readingMinutes} min de lecture
            </div>
          </div>
        </div>
      </header>

      <p className="mt-6 font-serif text-lg leading-relaxed text-foreground/90">
        {lesson.intro}
      </p>

      <div className="mt-8 space-y-8">
        {lesson.sections.map((sec, i) => (
          <section key={i} className="border-l-2 border-accent/30 pl-5">
            <h2 className="mb-3 text-xl font-bold">{sec.heading}</h2>
            {sec.paragraphs.map((p, j) => (
              <p key={j} className="mb-3 leading-relaxed text-foreground/85">
                {p}
              </p>
            ))}
            {sec.keyPoints && (
              <ul className="mt-2 space-y-1 rounded-lg border border-border bg-card/50 p-4 text-sm">
                {sec.keyPoints.map((kp, k) => (
                  <li key={k} className="flex gap-2">
                    <span className="text-accent">▸</span> {kp}
                  </li>
                ))}
              </ul>
            )}
            {sec.example && (
              <Card className="mt-4 p-4">
                <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-accent">
                  Exemple — {sec.example.title}
                </div>
                <p className="whitespace-pre-wrap font-serif italic leading-relaxed">
                  {sec.example.body}
                </p>
              </Card>
            )}
          </section>
        ))}
      </div>

      <Card className="mt-10 border-accent/40 bg-accent/5 p-6">
        <div className="flex items-center gap-2">
          <Volume2 className="h-4 w-4 text-accent" />
          <h3 className="font-semibold">Écoute l'extrait</h3>
        </div>
        <p className="mt-3 whitespace-pre-wrap font-serif italic leading-relaxed text-foreground/90">
          {lesson.voiceExtract}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {playing === "none" ? (
            <>
              <Button size="sm" variant="outline" onClick={() => play("std")}>
                <Play className="mr-2 h-3.5 w-3.5" /> Voix navigateur
              </Button>
              <Button
                size="sm"
                onClick={() => play("hd")}
                className="bg-accent-gradient text-accent-foreground"
              >
                <Play className="mr-2 h-3.5 w-3.5" /> Voix HD (ElevenLabs)
              </Button>
            </>
          ) : (
            <Button size="sm" variant="destructive" onClick={stop}>
              <Square className="mr-2 h-3.5 w-3.5" /> Arrêter
            </Button>
          )}
        </div>
      </Card>

      <Card className="mt-6 p-5">
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          À retenir
        </h3>
        <ul className="space-y-2 text-sm">
          {lesson.toRemember.map((t, i) => (
            <li key={i} className="flex gap-2">
              <span className="text-accent">✦</span> {t}
            </li>
          ))}
        </ul>
      </Card>

      <Card className="mt-6 border-l-4 border-accent p-5">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-accent">
          Exercice
        </div>
        <h3 className="mt-1 text-lg font-bold">{lesson.exercise.title}</h3>
        <ol className="mt-3 space-y-2 text-sm">
          {lesson.exercise.steps.map((s, i) => (
            <li key={i} className="flex gap-2">
              <span className="font-mono text-accent">{i + 1}.</span> {s}
            </li>
          ))}
        </ol>
      </Card>

      <nav className="mt-10 flex items-stretch justify-between gap-3">
        {prev ? (
          <Link
            to="/academie/$slug"
            params={{ slug: prev.slug }}
            className="group flex-1 rounded-xl border border-border p-4 transition-colors hover:border-accent"
          >
            <div className="text-[10px] uppercase text-muted-foreground">Précédent</div>
            <div className="mt-1 inline-flex items-center gap-1 text-sm font-semibold group-hover:text-accent">
              <ArrowLeft className="h-3 w-3" /> {prev.title}
            </div>
          </Link>
        ) : (
          <div className="flex-1" />
        )}
        {next ? (
          <Link
            to="/academie/$slug"
            params={{ slug: next.slug }}
            className="group flex-1 rounded-xl border border-border p-4 text-right transition-colors hover:border-accent"
          >
            <div className="text-[10px] uppercase text-muted-foreground">Suivant</div>
            <div className="mt-1 inline-flex items-center gap-1 text-sm font-semibold group-hover:text-accent">
              {next.title} <ArrowRight className="h-3 w-3" />
            </div>
          </Link>
        ) : (
          <div className="flex-1" />
        )}
      </nav>
    </main>
  );
}