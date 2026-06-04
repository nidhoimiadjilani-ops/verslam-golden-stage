import { createFileRoute, Link } from "@tanstack/react-router";
import { useSlam, formatTime } from "@/lib/slamStore";
import { Button } from "@/components/ui/button";
import { Shield, Trash2, EyeOff, Eye } from "lucide-react";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [{ title: "Admin — VerSlam" }],
  }),
  component: Admin,
});

function Admin() {
  const { state, currentUser, deletePost, deleteArtist, toggleHidePost } = useSlam();

  if (!currentUser?.isAdmin) {
    return (
      <main className="mx-auto max-w-md px-4 py-20 text-center">
        <Shield className="mx-auto h-10 w-10 text-muted-foreground" />
        <h1 className="mt-4 text-2xl font-bold">Accès refusé</h1>
        <p className="mt-2 text-muted-foreground">Réservé aux administrateurs.</p>
        <Link to="/auth" className="mt-6 inline-block">
          <Button className="bg-accent-gradient text-accent-foreground">Connexion admin</Button>
        </Link>
        <p className="mt-4 text-xs text-muted-foreground">admin@verslam.app / admin</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-12">
      <div className="flex items-center gap-3">
        <div className="grid h-12 w-12 place-items-center rounded-2xl bg-accent-gradient shadow-glow">
          <Shield className="h-6 w-6 text-accent-foreground" />
        </div>
        <div>
          <h1 className="text-3xl font-bold">Panneau administrateur</h1>
          <p className="text-muted-foreground">Modère la scène VerSlam.</p>
        </div>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-4">
        <Stat label="Artistes" value={state.artists.length} />
        <Stat label="Publications" value={state.posts.length} />
        <Stat label="Commentaires" value={state.comments.length} />
        <Stat label="Likes" value={state.posts.reduce((a, p) => a + p.likes.length, 0)} />
      </div>

      <section className="mt-10">
        <h2 className="mb-4 text-xl font-bold">Publications</h2>
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Titre</th>
                <th className="px-4 py-3">Auteur</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {state.posts.map((p) => {
                const a = state.artists.find((x) => x.id === p.authorId);
                return (
                  <tr key={p.id} className="border-t border-border">
                    <td className="px-4 py-3 font-medium">{p.title}</td>
                    <td className="px-4 py-3 text-muted-foreground">{a?.displayName ?? "—"}</td>
                    <td className="px-4 py-3"><span className="rounded-full bg-secondary px-2 py-0.5 text-xs">{p.type}</span></td>
                    <td className="px-4 py-3 text-muted-foreground">{formatTime(p.createdAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <Button variant="ghost" size="icon" onClick={() => toggleHidePost(p.id)}>
                        {p.hidden ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => deletePost(p.id)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="mb-4 text-xl font-bold">Artistes</h2>
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Artiste</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Publications</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {state.artists.map((a) => (
                <tr key={a.id} className="border-t border-border">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{a.avatar}</span>
                      <span className="font-medium">{a.displayName}</span>
                      {a.isAdmin && <span className="rounded-full bg-accent/20 px-2 py-0.5 text-xs text-accent">admin</span>}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{a.email}</td>
                  <td className="px-4 py-3">{state.posts.filter((p) => p.authorId === a.id).length}</td>
                  <td className="px-4 py-3 text-right">
                    {!a.isAdmin && (
                      <Button variant="ghost" size="icon" onClick={() => deleteArtist(a.id)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-card-soft">
      <div className="text-3xl font-bold text-gradient">{value}</div>
      <div className="text-sm text-muted-foreground">{label}</div>
    </div>
  );
}