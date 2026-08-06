import { createFileRoute, Link } from "@tanstack/react-router";
import { useSlam } from "@/lib/slamStore";
import { PostCard } from "@/components/PostCard";
import { Heart, Star, Users } from "lucide-react";

export const Route = createFileRoute("/fans")({
  head: () => ({ meta: [{ title: "Mon espace Autres — VerSlam" }] }),
  component: FansPage,
});

function FansPage() {
  const { currentUser, state } = useSlam();

  if (!currentUser) {
    return (
      <main className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="text-2xl font-bold">Connexion requise</h1>
        <Link to="/auth" className="mt-4 inline-block text-accent underline">Se connecter</Link>
      </main>
    );
  }

  const favoritesIds = currentUser.favorites ?? [];
  const followed = currentUser.followedArtists ?? [];
  const favPosts = state.posts.filter((p) => favoritesIds.includes(p.id));
  const followedArtists = state.artists.filter((a) => followed.includes(a.id));

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <header className="mb-8 flex items-center gap-3">
        <div className="grid h-12 w-12 place-items-center rounded-2xl bg-pink-500/20 text-pink-500">
          <Heart className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-3xl font-bold">Mon espace Autres</h1>
          <p className="text-sm text-muted-foreground">Tes favoris et tes artistes suivis.</p>
        </div>
      </header>

      <section className="mb-10">
        <h2 className="mb-3 flex items-center gap-2 text-xl font-bold">
          <Users className="h-5 w-5 text-accent" /> Artistes suivis ({followedArtists.length})
        </h2>
        {followedArtists.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            Tu ne suis aucun artiste. <Link to="/artists" className="text-accent underline">Explore la scène</Link>.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {followedArtists.map((a) => (
              <Link
                key={a.id}
                to="/artists/$id"
                params={{ id: a.id }}
                className="flex items-center gap-3 rounded-xl border border-border bg-card p-3 hover:border-accent"
              >
                <div className="grid h-10 w-10 place-items-center rounded-full bg-secondary text-lg">{a.avatar}</div>
                <div className="min-w-0">
                  <div className="truncate font-semibold">{a.displayName}</div>
                  <div className="truncate text-xs text-muted-foreground">@{a.username}</div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 flex items-center gap-2 text-xl font-bold">
          <Star className="h-5 w-5 text-amber-500" /> Mes favoris ({favPosts.length})
        </h2>
        {favPosts.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            Pas encore de favori. Clique sur l'étoile d'une publication pour la sauvegarder.
          </p>
        ) : (
          <div className="space-y-5">
            {favPosts.map((p) => <PostCard key={p.id} post={p} />)}
          </div>
        )}
      </section>
    </main>
  );
}