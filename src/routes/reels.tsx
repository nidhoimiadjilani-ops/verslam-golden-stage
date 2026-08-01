import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useSlam } from "@/lib/slamStore";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Heart, Upload, Loader2, Play, Pause, Trash2, Film } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { ShareButton } from "@/components/ShareButton";
import { FollowButton } from "@/components/FollowButton";
import { RoleBadges } from "@/components/RoleBadge";

export const Route = createFileRoute("/reels")({
  head: () => ({
    meta: [
      { title: "Réels — VerSlam" },
      { name: "description", content: "Slams verticaux de 5 ou 50 secondes : le flux court de la communauté VerSlam." },
      { property: "og:title", content: "Réels — VerSlam" },
      { property: "og:description", content: "Slams verticaux de 5 ou 50 secondes, en continu." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ReelsPage,
});

type Reel = {
  id: string;
  user_id: string;
  video_path: string;
  duration_seconds: number;
  caption: string | null;
  likes_count: number;
  created_at: string;
  videoUrl?: string;
  liked?: boolean;
};

const MAX_BYTES = 50 * 1024 * 1024; // 50 MB

function ReelsPage() {
  const { currentUser, state } = useSlam();
  const [reels, setReels] = useState<Reel[]>([]);
  const [loading, setLoading] = useState(true);
  const [showUpload, setShowUpload] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("reels")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) {
      toast.error("Impossible de charger les réels");
      setLoading(false);
      return;
    }
    const withUrls: Reel[] = await Promise.all(
      (data ?? []).map(async (r) => {
        const { data: signed } = await supabase.storage
          .from("reels")
          .createSignedUrl(r.video_path, 60 * 60);
        return { ...r, videoUrl: signed?.signedUrl } as Reel;
      }),
    );
    if (currentUser) {
      const ids = withUrls.map((r) => r.id);
      if (ids.length) {
        const { data: likes } = await supabase
          .from("reel_likes")
          .select("reel_id")
          .in("reel_id", ids)
          .eq("user_id", currentUser.id);
        const set = new Set((likes ?? []).map((l) => l.reel_id));
        withUrls.forEach((r) => (r.liked = set.has(r.id)));
      }
    }
    setReels(withUrls);
    setLoading(false);
  }, [currentUser]);

  useEffect(() => {
    void load();
  }, [load]);

  const artistOf = (uid: string) => state.artists.find((a) => a.id === uid);

  const toggleLike = async (reel: Reel) => {
    if (!currentUser) {
      toast.error("Connecte-toi pour liker");
      return;
    }
    if (reel.liked) {
      await supabase.from("reel_likes").delete().eq("reel_id", reel.id).eq("user_id", currentUser.id);
    } else {
      await supabase.from("reel_likes").insert({ reel_id: reel.id, user_id: currentUser.id });
    }
    setReels((prev) =>
      prev.map((r) =>
        r.id === reel.id
          ? { ...r, liked: !reel.liked, likes_count: r.likes_count + (reel.liked ? -1 : 1) }
          : r,
      ),
    );
  };

  const deleteReel = async (reel: Reel) => {
    if (!confirm("Supprimer ce réel ?")) return;
    await supabase.storage.from("reels").remove([reel.video_path]);
    await supabase.from("reels").delete().eq("id", reel.id);
    setReels((prev) => prev.filter((r) => r.id !== reel.id));
    toast.success("Réel supprimé");
  };

  return (
    <main className="min-h-screen bg-black text-white">
      <div className="sticky top-16 z-10 flex items-center justify-between border-b border-white/10 bg-black/60 px-4 py-3 backdrop-blur">
        <h1 className="flex items-center gap-2 text-lg font-bold">
          <Film className="h-5 w-5 text-accent" /> Réels
        </h1>
        {currentUser && (
          <Button
            size="sm"
            onClick={() => setShowUpload(true)}
            className="bg-accent-gradient text-accent-foreground"
          >
            <Upload className="mr-1.5 h-4 w-4" /> Poster
          </Button>
        )}
      </div>

      {loading ? (
        <div className="grid h-[70vh] place-items-center">
          <Loader2 className="h-6 w-6 animate-spin text-accent" />
        </div>
      ) : reels.length === 0 ? (
        <div className="mx-auto max-w-md px-6 py-16 text-center">
          <Film className="mx-auto h-12 w-12 text-accent" />
          <p className="mt-4 text-lg font-semibold">Aucun réel pour l'instant</p>
          <p className="mt-1 text-sm text-white/70">Sois le premier à partager 5 ou 50 secondes de slam vertical.</p>
          {currentUser && (
            <Button onClick={() => setShowUpload(true)} className="mt-6 bg-accent-gradient text-accent-foreground">
              <Upload className="mr-2 h-4 w-4" /> Poster un réel
            </Button>
          )}
        </div>
      ) : (
        <div className="mx-auto h-[calc(100vh-8rem)] max-w-md snap-y snap-mandatory overflow-y-scroll">
          {reels.map((r) => (
            <ReelCard
              key={r.id}
              reel={r}
              artist={artistOf(r.user_id)}
              canDelete={!!currentUser && (currentUser.id === r.user_id || !!currentUser.isAdmin)}
              onLike={() => toggleLike(r)}
              onDelete={() => deleteReel(r)}
            />
          ))}
        </div>
      )}

      {showUpload && currentUser && (
        <UploadModal
          userId={currentUser.id}
          onClose={() => setShowUpload(false)}
          onDone={() => {
            setShowUpload(false);
            void load();
          }}
        />
      )}
    </main>
  );
}

function ReelCard({
  reel,
  artist,
  canDelete,
  onLike,
  onDelete,
}: {
  reel: Reel;
  artist: ReturnType<typeof useSlam>["state"]["artists"][number] | undefined;
  canDelete: boolean;
  onLike: () => void;
  onDelete: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
        } else {
          el.pause();
          setPlaying(false);
        }
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const toggle = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      el.play();
      setPlaying(true);
    } else {
      el.pause();
      setPlaying(false);
    }
  };

  return (
    <section className="relative h-[calc(100vh-8rem)] w-full snap-start snap-always">
      <video
        ref={videoRef}
        src={reel.videoUrl}
        playsInline
        loop
        muted={false}
        className="h-full w-full bg-black object-contain"
        onClick={toggle}
      />
      {!playing && (
        <button
          onClick={toggle}
          className="absolute inset-0 grid place-items-center bg-black/20"
          aria-label="Lire"
        >
          <Play className="h-14 w-14 fill-white text-white drop-shadow-lg" />
        </button>
      )}

      <div className="absolute right-3 bottom-24 flex flex-col items-center gap-4">
        <button onClick={onLike} className="grid place-items-center rounded-full bg-black/40 p-3 backdrop-blur transition hover:scale-110">
          <Heart className={`h-6 w-6 ${reel.liked ? "fill-red-500 text-red-500" : "text-white"}`} />
        </button>
        <span className="text-xs font-semibold">{reel.likes_count}</span>
        <ShareButton
          path={`/reels?r=${reel.id}`}
          title="Un réel sur VerSlam"
          text={reel.caption ?? "Regarde ce réel sur VerSlam"}
          variant="ghost"
          size="icon"
          className="rounded-full bg-black/40 text-white backdrop-blur hover:bg-black/60 hover:text-white"
        />
        {canDelete && (
          <button onClick={onDelete} className="grid place-items-center rounded-full bg-black/40 p-3 backdrop-blur">
            <Trash2 className="h-5 w-5 text-white" />
          </button>
        )}
      </div>

      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-4 pb-6">
        {artist && (
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/artists/$id"
              params={{ id: artist.id }}
              className="inline-flex items-center gap-2 text-sm font-semibold hover:text-accent"
            >
              {artist.avatarUrl ? (
                <img src={artist.avatarUrl} alt="" className="h-7 w-7 rounded-full object-cover" />
              ) : (
                <span className="text-lg">{artist.avatar}</span>
              )}
              @{artist.username || artist.displayName}
            </Link>
            <RoleBadges artist={artist} size="sm" />
            <FollowButton artistId={artist.id} />
          </div>
        )}
        {reel.caption && <p className="mt-2 line-clamp-3 text-sm text-white/90">{reel.caption}</p>}
        <p className="mt-1 text-[10px] uppercase tracking-wider text-white/50">{reel.duration_seconds}s</p>
      </div>

      {(!playing) && (
        <button onClick={toggle} className="absolute left-3 bottom-24 grid place-items-center rounded-full bg-black/40 p-3 backdrop-blur">
          <Pause className="h-5 w-5 text-white" />
        </button>
      )}
    </section>
  );
}

function UploadModal({
  userId,
  onClose,
  onDone,
}: {
  userId: string;
  onClose: () => void;
  onDone: () => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [duration, setDuration] = useState<5 | 50>(50);
  const [detectedDuration, setDetectedDuration] = useState<number | null>(null);
  const [caption, setCaption] = useState("");
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);

  const handleFile = (f: File | null) => {
    if (!f) return;
    if (f.size > MAX_BYTES) {
      toast.error("Fichier trop lourd (50 Mo max)");
      return;
    }
    if (!f.type.startsWith("video/")) {
      toast.error("Choisis un fichier vidéo");
      return;
    }
    setFile(f);
    const url = URL.createObjectURL(f);
    setPreview(url);
    const v = document.createElement("video");
    v.preload = "metadata";
    v.onloadedmetadata = () => {
      setDetectedDuration(v.duration);
      // auto-pick nearest allowed duration
      setDuration(v.duration <= 10 ? 5 : 50);
    };
    v.src = url;
  };

  const submit = async () => {
    if (!file) return;
    if (detectedDuration != null) {
      const limit = duration + 2; // small tolerance
      if (detectedDuration > limit) {
        toast.error(`Vidéo trop longue (${Math.round(detectedDuration)}s) — max ${duration}s`);
        return;
      }
    }
    setUploading(true);
    try {
      const ext = file.name.split(".").pop() || "mp4";
      const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error: upErr } = await supabase.storage.from("reels").upload(path, file, {
        contentType: file.type,
        upsert: false,
      });
      if (upErr) throw upErr;
      const { error: insErr } = await supabase.from("reels").insert({
        user_id: userId,
        video_path: path,
        duration_seconds: duration,
        caption: caption.trim() || null,
      });
      if (insErr) throw insErr;
      toast.success("Réel publié ✨");
      onDone();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Échec de l'upload");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-2xl bg-background p-5 text-foreground shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="mb-3 text-lg font-bold">Poster un réel</h2>
        <div className="flex gap-2">
          {([5, 50] as const).map((d) => (
            <button
              key={d}
              onClick={() => setDuration(d)}
              className={`flex-1 rounded-lg border px-3 py-2 text-sm font-semibold ${
                duration === d ? "border-accent bg-accent/10 text-accent" : "border-border"
              }`}
            >
              {d} secondes
            </button>
          ))}
        </div>

        <label className="mt-3 block cursor-pointer rounded-lg border-2 border-dashed border-border p-4 text-center hover:border-accent">
          <input
            type="file"
            accept="video/*"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
          />
          {preview ? (
            <video src={preview} className="mx-auto max-h-56 rounded" controls />
          ) : (
            <>
              <Upload className="mx-auto h-6 w-6 text-accent" />
              <p className="mt-2 text-sm">Choisir une vidéo (max 50 Mo)</p>
              <p className="text-xs text-muted-foreground">MP4, WebM, MOV — orientation verticale recommandée</p>
            </>
          )}
          {detectedDuration != null && (
            <p className="mt-2 text-xs text-muted-foreground">Durée détectée : {Math.round(detectedDuration)}s</p>
          )}
        </label>

        <Textarea
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="Une légende ? #slam #freestyle"
          maxLength={280}
          className="mt-3"
        />

        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} disabled={uploading}>Annuler</Button>
          <Button onClick={submit} disabled={!file || uploading} className="bg-accent-gradient text-accent-foreground">
            {uploading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Envoi…</> : "Publier"}
          </Button>
        </div>
      </div>
    </div>
  );
}