import { UserPlus, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSlam } from "@/lib/slamStore";
import { toast } from "sonner";

export function FollowButton({
  artistId,
  size = "sm",
  className,
}: {
  artistId: string;
  size?: "sm" | "default" | "lg";
  className?: string;
}) {
  const { currentUser, toggleFollow } = useSlam();
  if (!currentUser || currentUser.id === artistId) return null;
  const following = (currentUser.followedArtists ?? []).includes(artistId);

  return (
    <Button
      size={size}
      variant={following ? "outline" : "default"}
      className={`${following ? "" : "bg-accent-gradient text-accent-foreground hover:opacity-90"} ${className ?? ""}`}
      onClick={() => {
        toggleFollow(artistId);
        toast.success(following ? "Désabonné" : "Abonné ✔");
      }}
    >
      {following ? <UserCheck className="mr-1 h-4 w-4" /> : <UserPlus className="mr-1 h-4 w-4" />}
      {following ? "Abonné" : "S'abonner"}
    </Button>
  );
}