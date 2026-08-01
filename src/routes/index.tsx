import { createFileRoute } from "@tanstack/react-router";
import { Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Mic2, Sparkles, Users, Film } from "lucide-react";
import { useSlam, type MediaType } from "@/lib/slamStore";
import { PostCard } from "@/components/PostCard";
import { ReelsStrip } from "@/components/ReelsStrip";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "VerSlam — Scène du slam" },
      { name: "description", content: "Découvre les derniers textes, audios et vidéos de la communauté VerSlam." },
      { property: "og:title", content: "VerSlam — Scène du slam" },
      { property: "og:description", content: "Textes, audios, vidéos et réels : la scène ouverte du slam." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { state, currentUser } = useSlam();
  const [filter, setFilter] = useState<"all" | MediaType>("all");

  const posts = useMemo(() => {
    return [...state.posts]
      .filter((p) => (filter === "all" ? true : p.type === filter))
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [state.posts, filter]);

  const filters: { id: "all" | MediaType; label: string }[] = [
    { id: "all", label: "Tout" },
    { id: "text", label: "Textes" },
    { id: "audio", label: "Audios" },
    { id: "video", label: "Vidéos" },
    { id: "image", label: "Images" },
  ];

  return (
    <main>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-hero opacity-90" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_30%,oklch(0.78_0.18_65/0.4),transparent_60%)]" />
        <div className="relative mx-auto max-w-6xl px-4 py-20 md:py-28">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-white backdrop-blur">
            <Sparkles className="h-3.5 w-3.5" /> Nouvelle scène ouverte
          </div>
          <h1 className="mt-6 max-w-3xl text-5xl font-bold leading-[1.05] text-white md:text-7xl">
            Le slam <span className="text-gradient">en direct</span>,<br />des mots qui claquent.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-white/80">
            VerSlam est la scène ouverte du slam : publie tes textes, audios et vidéos,
            soutiens les artistes, fais vibrer la communauté.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            {currentUser ? (
              <Link to="/publish">
                <Button size="lg" className="bg-accent-gradient text-accent-foreground hover:opacity-90">
                  <Mic2 className="mr-2 h-5 w-5" /> Publier un slam
                </Button>
              </Link>
            ) : (
              <Link to="/auth">
                <Button size="lg" className="bg-accent-gradient text-accent-foreground hover:opacity-90">
                  Rejoindre la scène
                </Button>
              </Link>
            )}
            <Link to="/artists">
              <Button size="lg" variant="outline" className="border-white/30 bg-white/10 text-white hover:bg-white/20">
                <Users className="mr-2 h-5 w-5" /> Voir les artistes
              </Button>
            </Link>
            <Link to="/reels">
              <Button size="lg" variant="outline" className="border-white/30 bg-white/10 text-white hover:bg-white/20">
                <Film className="mr-2 h-5 w-5" /> Réels
              </Button>
            </Link>
          </div>

          <div className="mt-12 grid max-w-2xl grid-cols-3 gap-6 text-white">
            <Stat n={state.artists.length} label="artistes" />
            <Stat n={state.posts.length} label="publications" />
            <Stat n={state.posts.reduce((a, p) => a + p.likes.length, 0)} label="cœurs" />
          </div>
        </div>
      </section>

      {/* Feed */}
      <section className="mx-auto max-w-3xl px-4 py-12">
        <ReelsStrip />
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-bold">Sur la scène</h2>
          <div className="flex flex-wrap gap-1 rounded-full border border-border bg-card p-1">
            {filters.map((f) => (
              <button
                key={f.id}
                onClick={() => setFilter(f.id)}
                className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                  filter === f.id
                    ? "bg-accent-gradient text-accent-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-5">
          {posts.length === 0 && (
            <p className="rounded-xl border border-dashed border-border p-10 text-center text-muted-foreground">
              Aucune publication pour ce filtre.
            </p>
          )}
          {posts.map((p) => (
            <PostCard key={p.id} post={p} />
          ))}
        </div>
      </section>
    </main>
  );
}

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <div>
      <div className="text-3xl font-bold">{n}</div>
      <div className="text-sm text-white/70">{label}</div>
    </div>
  );
}
