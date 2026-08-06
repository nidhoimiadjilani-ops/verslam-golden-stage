import { Mic2, Heart, Crown, Shield, Music4 } from "lucide-react";
import type { Artist } from "@/lib/slamStore";

export function RoleBadges({ artist, size = "md" }: { artist: Artist; size?: "sm" | "md" }) {
  const cls = size === "sm" ? "h-3 w-3" : "h-3.5 w-3.5";
  const pad = size === "sm" ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-0.5 text-xs";
  return (
    <div className="inline-flex flex-wrap items-center gap-1">
      {artist.isAdmin && (
        <span className={`inline-flex items-center gap-1 rounded-full bg-destructive/15 text-destructive ${pad}`}>
          <Shield className={cls} /> Admin
        </span>
      )}
      {artist.role === "fan" && (
        <span className={`inline-flex items-center gap-1 rounded-full bg-pink-500/15 text-pink-500 ${pad}`}>
          <Heart className={cls} /> Autre
        </span>
      )}
      {artist.role === "chanteur" && (
        <span className={`inline-flex items-center gap-1 rounded-full bg-violet-500/15 text-violet-500 ${pad}`}>
          <Music4 className={cls} /> Chanteur
        </span>
      )}
      {(artist.role === "slameur" || !artist.role) && (
        <span className={`inline-flex items-center gap-1 rounded-full bg-accent/15 text-accent ${pad}`}>
          <Mic2 className={cls} /> Slameur
        </span>
      )}
      {artist.isPremium && (
        <span className={`inline-flex items-center gap-1 rounded-full bg-amber-500/20 text-amber-500 ${pad}`}>
          <Crown className={cls} /> Certifié
        </span>
      )}
    </div>
  );
}