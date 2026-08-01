import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Film, Heart, ArrowRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useSlam } from "@/lib/slamStore";
import { Button } from "@/components/ui/button";

type StripReel = {
  id: string;
  user_id: string;
  video_path: string;
  caption: string | null;
  likes_count: number;
  duration_seconds: number;
  videoUrl?: string;
};

/** Horizontal preview of the newest reels, shown on the main stage feed. */
export function ReelsStrip() {
  const { state } = useSlam();
  const [reels, setReels] = useState<StripReel[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("reels")
        .select("id,user_id,video_path,caption,likes_count,duration_seconds")
        .order("created_at", { ascending: false })
        .limit(8);
      if (!data?.length || cancelled) return;
      const withUrls = await Promise.all(
        data.map(async (r) => {
          const { data: signed } = await supabase.storage
            .from("reels")
            .createSignedUrl(r.video_path, 60 * 60);
          return { ...r, videoUrl: signed?.signedUrl } as StripReel;
        }),
      );
      if (!cancelled) setReels(withUrls);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!reels.length) return null;

  return (
    <section className="mb-8">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="inline-flex items-center gap-2 text-lg font-bold">
          <Film className="h-4 w-4 text-accent" /> Réels du moment
        </h2>
        <Link to="/reels">
          <Button size="sm" variant="ghost" className="text-accent">
            Tout voir <ArrowRight className="ml-1 h-3.5 w-3.5" />
          </Button>
        </Link>
      </div>
      <div className="flex snap-x gap-3 overflow-x-auto pb-2">
        {reels.map((r) => {
          const artist = state.artists.find((a) => a.id === r.user_id);
          return (
            <Link
              key={r.id}
              to="/reels"
              className="relative h-52 w-32 shrink-0 snap-start overflow-hidden rounded-xl border border-border bg-black transition-transform hover:scale-[1.03]"
            >
              <video
                src={r.videoUrl}
                muted
                playsInline
                preload="metadata"
                className="h-full w-full object-cover opacity-90"
                onMouseEnter={(e) => void e.currentTarget.play().catch(() => {})}
                onMouseLeave={(e) => e.currentTarget.pause()}
              />
              <span className="absolute right-1.5 top-1.5 rounded-full bg-black/60 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                {r.duration_seconds}s
              </span>
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-2">
                <div className="truncate text-[11px] font-semibold text-white">
                  @{artist?.username ?? "artiste"}
                </div>
                <div className="mt-0.5 inline-flex items-center gap-1 text-[10px] text-white/80">
                  <Heart className="h-3 w-3" /> {r.likes_count}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}