import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Bell, Heart, MessageCircle, UserPlus, ShieldAlert, Users, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useSlam, formatTime, type NotificationKind } from "@/lib/slamStore";

const ICONS: Record<NotificationKind, typeof Heart> = {
  like: Heart,
  comment: MessageCircle,
  follow: UserPlus,
  message: MessageCircle,
  moderation: ShieldAlert,
  fanclub: Users,
};

export function NotificationBell() {
  const { currentUser, myNotifications, unreadNotifications, markNotificationRead, markAllNotificationsRead } = useSlam();
  const [open, setOpen] = useState(false);
  if (!currentUser) return null;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label="Notifications">
          <Bell className="h-4 w-4" />
          {unreadNotifications > 0 && (
            <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-accent px-1 text-[10px] font-bold text-accent-foreground">
              {unreadNotifications > 9 ? "9+" : unreadNotifications}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[320px] p-0">
        <div className="flex items-center justify-between border-b border-border px-3 py-2">
          <span className="text-sm font-semibold">Notifications</span>
          {unreadNotifications > 0 && (
            <button
              onClick={markAllNotificationsRead}
              className="inline-flex items-center gap-1 text-xs text-accent hover:underline"
            >
              <CheckCheck className="h-3 w-3" /> Tout lire
            </button>
          )}
        </div>
        <ScrollArea className="max-h-[340px]">
          {myNotifications.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-muted-foreground">
              Rien pour le moment. Les likes, commentaires et abonnements arrivent ici.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {myNotifications.map((n) => {
                const Icon = ICONS[n.kind] ?? Bell;
                const body = (
                  <div className={`flex gap-2 px-3 py-2.5 text-sm ${n.read ? "opacity-70" : "bg-accent/5"}`}>
                    <Icon className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                    <div className="min-w-0">
                      <p className="leading-snug">{n.text}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{formatTime(n.createdAt)}</p>
                    </div>
                  </div>
                );
                return (
                  <li key={n.id} onClick={() => markNotificationRead(n.id)}>
                    {n.link ? (
                      <Link to={n.link as never} onClick={() => setOpen(false)} className="block hover:bg-muted/50">
                        {body}
                      </Link>
                    ) : (
                      body
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}