import { createFileRoute, Link } from "@tanstack/react-router";
import { LESSONS } from "@/lib/academie/lessons";
import { GraduationCap, Clock, ArrowRight } from "lucide-react";

export const Route = createFileRoute("/academie/")({
  head: () => ({
    meta: [
      { title: "Académie — VerSlam" },
      {
        name: "description",
        content:
          "Cours complets de slam : fondations, écriture, rimes, rythme, figures de style, refrain chanté, voix, scène.",
      },
    ],
  }),
  component: AcademieIndex,
});

const LEVEL_STYLES: Record<string, string> = {
  Débutant: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
  Intermédiaire: "bg-blue-500/10 text-blue-400 border-blue-500/30",
  Confirmé: "bg-accent/10 text-accent border-accent/30",
};

function AcademieIndex() {
  const grouped = {
    Débutant: LESSONS.filter((l) => l.level === "Débutant"),
    Intermédiaire: LESSONS.filter((l) => l.level === "Intermédiaire"),
    Confirmé: LESSONS.filter((l) => l.level === "Confirmé"),
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <header>
        <div className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-xs font-medium text-accent">
          <GraduationCap className="h-3.5 w-3.5" /> Académie VerSlam
        </div>
        <h1 className="mt-3 text-3xl font-bold md:text-4xl">
          Apprends le slam, <span className="text-gradient">vraiment</span>.
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground md:text-base">
          Huit cours complets, écrits par des slameurs, pour passer de la page
          blanche à la scène. Chaque leçon contient des exemples, des points
          clés, un exercice et un extrait déclamé par la voix HD.
        </p>
      </header>

      <div className="mt-10 space-y-10">
        {(["Débutant", "Intermédiaire", "Confirmé"] as const).map((lvl) => (
          <section key={lvl}>
            <div className="mb-4 flex items-baseline justify-between">
              <h2 className="text-xl font-semibold">{lvl}</h2>
              <span className="text-xs text-muted-foreground">
                {grouped[lvl].length} cours
              </span>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {grouped[lvl].map((lesson) => (
                <Link
                  key={lesson.slug}
                  to="/academie/$slug"
                  params={{ slug: lesson.slug }}
                  className="group relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card-soft transition-all hover:-translate-y-0.5 hover:border-accent/60 hover:shadow-glow"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="text-4xl leading-none">{lesson.emoji}</div>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${LEVEL_STYLES[lesson.level]}`}
                    >
                      {lesson.level}
                    </span>
                  </div>
                  <h3 className="mt-3 text-lg font-bold group-hover:text-accent">
                    {lesson.title}
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {lesson.subtitle}
                  </p>
                  <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {lesson.readingMinutes} min
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium text-accent">
                      Lire le cours <ArrowRight className="h-3 w-3" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}