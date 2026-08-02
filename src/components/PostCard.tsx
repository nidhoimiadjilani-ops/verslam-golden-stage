import { Link } from "@tanstack/react-router";
import { Heart, MessageCircle, FileText, Music, Video, Image as ImageIcon, EyeOff, Trash2, Star } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useSlam, formatTime, type Post } from "@/lib/slamStore";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { RoleBadges } from "@/components/RoleBadge";
import { ShareButton } from "@/components/ShareButton";
import { FollowButton } from "@/components/FollowButton";
import { ReportButton } from "@/components/ReportButton";
import { TextPaywall, MediaPaywall } from "@/components/Paywall";

const PREVIEW_SECONDS = 30;

const typeMeta = {
  text: { icon: FileText, label: "Texte" },
  audio: { icon: Music, label: "Audio" },
  video: { icon: Video, label: "Vidéo" },
  image: { icon: ImageIcon, label: "Image" },
} as const;

export function PostCard({ post }: { post: Post }) {
  const { state, currentUser, toggleLike, addComment, deletePost, toggleHidePost, hasUnlocked, toggleFavorite } = useSlam();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");

  const author = state.artists.find((a) => a.id === post.authorId);
  const comments = state.comments.filter(
    (c) => c.postId === post.id && (!c.hidden || currentUser?.isAdmin),
  );
  const liked = currentUser ? post.likes.includes(currentUser.id) : false;
  const isFavorite = currentUser?.favorites?.includes(post.id) ?? false;
  const Icon = typeMeta[post.type].icon;
  const [timeLabel, setTimeLabel] = useState("");
  useEffect(() => {
    setTimeLabel(formatTime(post.createdAt));
    const i = setInterval(() => setTimeLabel(formatTime(post.createdAt)), 60_000);
    return () => clearInterval(i);
  }, [post.createdAt]);

  // Preview limit for media
  const mediaRef = useRef<HTMLMediaElement | null>(null);
  const [reachedPreviewEnd, setReachedPreviewEnd] = useState(false);
  const isOwner = currentUser?.id === post.authorId;
  const unlocked = hasUnlocked(post.id);
  const gateMedia = !!post.premium && !isOwner && !unlocked;
  useEffect(() => {
    setReachedPreviewEnd(false);
  }, [gateMedia, post.id]);

  const onTimeUpdate = (e: React.SyntheticEvent<HTMLMediaElement>) => {
    if (!gateMedia) return;
    const t = e.currentTarget.currentTime;
    if (t >= PREVIEW_SECONDS) {
      e.currentTarget.pause();
      setReachedPreviewEnd(true);
    }
  };

  if (post.hidden && !currentUser?.isAdmin) return null;

  return (
    <article className="group rounded-2xl border border-border bg-card shadow-card-soft transition-all hover:border-accent/40 hover:shadow-glow">
      <header className="flex items-center justify-between gap-3 p-4">
        <Link
          to="/artists/$id"
          params={{ id: post.authorId }}
          className="flex items-center gap-3"
        >
          <div className="grid h-10 w-10 place-items-center rounded-full bg-secondary text-lg">
            {author?.avatar ?? "🎤"}
          </div>
          <div>
            <div className="flex items-center gap-2 font-semibold leading-tight">
              {author?.displayName ?? "Inconnu"}
              {author && <RoleBadges artist={author} size="sm" />}
            </div>
            <div className="text-xs text-muted-foreground">
              @{author?.username}{timeLabel ? ` · ${timeLabel}` : ""}
            </div>
          </div>
        </Link>
        <div className="flex items-center gap-2">
          <FollowButton artistId={post.authorId} />
          <div className="hidden items-center gap-1 rounded-full border border-border bg-secondary/60 px-3 py-1 text-xs font-medium sm:flex">
            <Icon className="h-3.5 w-3.5 text-accent" />
            {typeMeta[post.type].label}
          </div>
        </div>
      </header>

      <div className="px-4 pb-4">
        <h3 className="mb-3 text-xl font-bold">{post.title}</h3>
        {post.type === "text" && (
          <TextPaywall post={post} />
        )}
        {post.type === "audio" && (
          <MediaPaywall
            post={post}
            trigger={{ previewSeconds: PREVIEW_SECONDS, reachedPreviewEnd }}
          >
            <div className="rounded-xl bg-hero p-4">
              <audio
                ref={(el) => { mediaRef.current = el; }}
                controls
                src={post.content}
                onTimeUpdate={onTimeUpdate}
                className="w-full"
              />
            </div>
          </MediaPaywall>
        )}
        {post.type === "video" && (
          <MediaPaywall
            post={post}
            trigger={{ previewSeconds: PREVIEW_SECONDS, reachedPreviewEnd }}
          >
            <div className="overflow-hidden rounded-xl bg-black">
              <video
                ref={(el) => { mediaRef.current = el; }}
                controls
                src={post.content}
                onTimeUpdate={onTimeUpdate}
                className="aspect-video w-full"
              />
            </div>
          </MediaPaywall>
        )}
        {post.type === "image" && (
          <MediaPaywall
            post={post}
            trigger={{ previewSeconds: PREVIEW_SECONDS, reachedPreviewEnd }}
          >
            <div className="overflow-hidden rounded-xl bg-black">
              <img
                src={post.content}
                alt={post.title}
                loading="lazy"
                className="w-full object-cover"
              />
            </div>
          </MediaPaywall>
        )}
      </div>

      <footer className="flex items-center justify-between border-t border-border/60 px-4 py-3">
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => toggleLike(post.id)}
            disabled={!currentUser}
            className={liked ? "text-accent" : ""}
          >
            <Heart className={`mr-1 h-4 w-4 ${liked ? "fill-current" : ""}`} />
            {post.likes.length}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setOpen((o) => !o)}>
            <MessageCircle className="mr-1 h-4 w-4" />
            {comments.length}
          </Button>
          {currentUser?.role === "fan" && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => toggleFavorite(post.id)}
              className={isFavorite ? "text-amber-500" : ""}
              aria-label="Favori"
            >
              <Star className={`h-4 w-4 ${isFavorite ? "fill-current" : ""}`} />
            </Button>
          )}
          <ShareButton
            path={`/post/${post.id}`}
            title={`${post.title} — VerSlam`}
            text={`${post.title} par ${author?.displayName ?? "un artiste"} sur VerSlam`}
          />
          <ReportButton targetType="post" targetId={post.id} />
        </div>
        <div className="flex items-center gap-1">
          {post.hidden && (
            <span className="text-xs text-muted-foreground">Masqué</span>
          )}
          {currentUser?.isAdmin && (
            <>
              <Button variant="ghost" size="icon" onClick={() => toggleHidePost(post.id)} aria-label="Masquer">
                <EyeOff className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" onClick={() => deletePost(post.id)} aria-label="Supprimer">
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </>
          )}
        </div>
      </footer>

      {open && (
        <div className="space-y-3 border-t border-border/60 bg-muted/30 px-4 py-4">
          {comments.length === 0 && (
            <p className="text-sm text-muted-foreground">Sois le premier à réagir.</p>
          )}
          {comments.map((c) => {
            const a = state.artists.find((x) => x.id === c.authorId);
            return (
              <div key={c.id} className="flex gap-3">
                <div className="grid h-8 w-8 place-items-center rounded-full bg-secondary text-sm">
                  {a?.avatar ?? "·"}
                </div>
                <div className={`flex-1 rounded-xl bg-card px-3 py-2 ${c.hidden ? "opacity-50" : ""}`}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-semibold">{a?.displayName ?? "Inconnu"}</div>
                    <ReportButton targetType="comment" targetId={c.id} variant="text" />
                  </div>
                  <div className="text-sm">{c.text}</div>
                </div>
              </div>
            );
          })}
          {currentUser ? (
            <div className="flex gap-2">
              <Textarea
                placeholder="Pose ton vers…"
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={2}
                className="resize-none"
              />
              <Button
                onClick={() => {
                  addComment(post.id, text);
                  setText("");
                }}
                className="bg-accent-gradient text-accent-foreground"
              >
                Envoyer
              </Button>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              <Link to="/auth" className="text-accent underline">Connecte-toi</Link> pour commenter.
            </p>
          )}
        </div>
      )}
    </article>
  );
}