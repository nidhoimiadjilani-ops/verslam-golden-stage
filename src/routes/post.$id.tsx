import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useSlam } from "@/lib/slamStore";
import { PostCard } from "@/components/PostCard";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/post/$id")({
  head: () => ({
    meta: [
      { title: "Publication — VerSlam" },
      { name: "description", content: "Découvre ce slam sur VerSlam : texte, audio, vidéo et image de la communauté." },
      { property: "og:title", content: "Publication — VerSlam" },
      { property: "og:description", content: "Découvre ce slam sur VerSlam : texte, audio, vidéo et image de la communauté." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PostDetail,
});

function PostDetail() {
  const { id } = Route.useParams();
  const { state } = useSlam();
  const post = state.posts.find((p) => p.id === id);

  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <Link to="/" className="mb-6 inline-block">
        <Button variant="ghost" size="sm">
          <ArrowLeft className="mr-1 h-4 w-4" /> Retour à la scène
        </Button>
      </Link>
      {post ? (
        <PostCard post={post} />
      ) : (
        <div className="rounded-2xl border border-dashed border-border p-12 text-center">
          <h1 className="text-xl font-bold">Publication introuvable</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Elle a peut-être été supprimée par son auteur.
          </p>
        </div>
      )}
    </main>
  );
}