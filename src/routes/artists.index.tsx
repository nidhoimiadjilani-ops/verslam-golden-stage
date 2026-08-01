import { createFileRoute, Link } from "@tanstack/react-router";
import { useSlam } from "@/lib/slamStore";
import { RoleBadges } from "@/components/RoleBadge";
import { FollowButton } from "@/components/FollowButton";
import { ShareButton } from "@/components/ShareButton";

export const Route = createFileRoute("/artists/")({
  head: () => ({
    meta: [
      { title: "Artistes — VerSlam" },
      { name: "description", content: "Découvre tous les artistes de la communauté VerSlam." },
      { property: "og:title", content: "Artistes — VerSlam" },
      { property: "og:description", content: "Découvre tous les artistes de la communauté VerSlam." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ArtistsList,
});

function ArtistsList() {
  const { state } = useSlam();
  return (
    <main className="mx-auto max-w-5xl px-4 py-12">
      <h1 className="text-3xl font-bold">Les artistes</h1>
      <p className="mt-2 text-muted-foreground">{state.artists.length} voix sur la scène VerSlam.</p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {state.artists.map((a) => {
          const count = state.posts.filter((p) => p.authorId === a.id).length;
          return (
            <div
              key={a.id}
              className="group rounded-2xl border border-border bg-card p-5 shadow-card-soft transition-all hover:border-accent hover:shadow-glow"
            >
              <Link to="/artists/$id" params={{ id: a.id }} className="block">
                <div className="flex items-center gap-3">
                  <div className="grid h-14 w-14 place-items-center overflow-hidden rounded-2xl bg-hero text-2xl">
                    {a.avatarUrl ? (
                      <img src={a.avatarUrl} alt={a.displayName} className="h-full w-full object-cover" />
                    ) : (
                      a.avatar
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate font-bold">{a.displayName}</div>
                    <div className="truncate text-xs text-muted-foreground">@{a.username}</div>
                  </div>
                </div>
                <div className="mt-3"><RoleBadges artist={a} size="sm" /></div>
                <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">{a.bio}</p>
                <div className="mt-3 text-xs font-medium text-accent">{count} publication{count > 1 ? "s" : ""}</div>
              </Link>
              <div className="mt-4 flex items-center gap-2">
                <FollowButton artistId={a.id} />
                <ShareButton
                  path={`/artists/${a.id}`}
                  title={`${a.displayName} sur VerSlam`}
                  variant="outline"
                  size="sm"
                />
              </div>
            </div>
          );
        })}
      </div>
    </main>
  );
}