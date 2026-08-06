import { Link, useRouterState } from "@tanstack/react-router";
import { Moon, Sun, LogOut, Shield, PlusCircle, Mic2, Menu, Pencil, CalendarHeart, Disc3, Crown, Wallet, Heart, Users, GraduationCap, Film, MessageCircle, UsersRound } from "lucide-react";
import { useSlam } from "@/lib/slamStore";
import { NotificationBell } from "@/components/NotificationBell";
import { useMessenger } from "@/lib/messenger";
import { useAccountStatus } from "@/lib/accountStatus";
import { useI18n } from "@/lib/i18n";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ALL_CURRENCIES, CURRENCY_SYMBOL } from "@/lib/currency";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function Navbar() {
  const { currentUser, logout, theme, toggleTheme, state, setCurrency } = useSlam();
  const { unreadTotal } = useMessenger();
  const { trialActive, trialDaysLeft } = useAccountStatus();
  const { t } = useI18n();
  const path = useRouterState({ select: (s) => s.location.pathname });

  const link = (to: string, label: string, Icon?: typeof Mic2) => (
    <Link
      to={to}
      className={`inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium transition-colors hover:text-accent ${
        path === to ? "text-accent" : "text-foreground/80"
      }`}
    >
      {Icon && <Icon className="h-3.5 w-3.5 shrink-0" />} {t(label)}
    </Link>
  );

  const canPublish = currentUser && currentUser.role !== "fan";

  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4">
        <Link to="/" className="flex shrink-0 items-center gap-2">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-accent-gradient shadow-glow">
            <Mic2 className="h-5 w-5 text-accent-foreground" />
          </div>
          <span className="font-display text-xl font-bold tracking-tight">
            Ver<span className="text-gradient">Slam</span>
          </span>
        </Link>

        <nav className="hidden min-w-0 flex-1 items-center justify-center gap-3 text-[13px] xl:flex 2xl:gap-5 2xl:text-sm">
          {link("/", "Scène", Mic2)}
          {link("/artists", "Artistes", Users)}
          {link("/reels", "Réels", Film)}
          {link("/atelier", "Atelier", Pencil)}
          {link("/academie", "Académie", GraduationCap)}
          {link("/events", "Événements", CalendarHeart)}
          {link("/fanclubs", "Fan-clubs", UsersRound)}
          {link("/pro", "Pro", Disc3)}
          {canPublish && link("/earnings", "Gains", Wallet)}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <div className="hidden 2xl:block">
            <LanguageSwitcher />
          </div>
          <Select value={state.currency} onValueChange={(v) => setCurrency(v as never)}>
            <SelectTrigger className="hidden h-8 w-[88px] 2xl:flex" aria-label={t("Devise")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ALL_CURRENCIES.map((c) => (
                <SelectItem key={c} value={c}>
                  {c} {CURRENCY_SYMBOL[c]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="2xl:hidden" aria-label={t("Menu")}>
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[280px] bg-background/95 backdrop-blur-xl">
              <div className="mt-8 flex flex-col gap-6">
                <Link to="/atelier" className="flex items-center gap-3 rounded-xl border border-border/60 bg-card/50 px-4 py-3 text-foreground transition-colors hover:border-accent hover:bg-card">
                  <Pencil className="h-5 w-5 text-accent" />
                  <div>
                    <div className="font-semibold">{t("Atelier")}</div>
                    <div className="text-xs text-muted-foreground">{t("Prof IA, dico, correcteur")}</div>
                  </div>
                </Link>
                <div className="h-px bg-border" />
                <div className="flex flex-col gap-3">
                  {link("/", "Scène", Mic2)}
                  {link("/artists", "Artistes", Users)}
                  {link("/reels", "Réels", Film)}
                  {link("/academie", "Académie", GraduationCap)}
                  {link("/events", "Événements", CalendarHeart)}
                  {link("/fanclubs", "Fan-clubs", UsersRound)}
                  {link("/pro", "Pro — Albums", Disc3)}
                  {currentUser && link("/messages", "Messages", MessageCircle)}
                  {currentUser && link("/premium", "Premium", Crown)}
                  {canPublish && link("/publish", "Publier", PlusCircle)}
                  {canPublish && link("/earnings", "Mes gains", Wallet)}
                  {currentUser?.role === "fan" && link("/fans", "Mon espace", Heart)}
                  {currentUser?.isAdmin && link("/admin", "Admin", Shield)}
                </div>
                <div className="h-px bg-border" />
                <div>
                  <div className="mb-2 text-xs uppercase tracking-wider text-muted-foreground">{t("Langue")}</div>
                  <LanguageSwitcher full />
                </div>
                <div>
                  <div className="mb-2 text-xs uppercase tracking-wider text-muted-foreground">{t("Devise")}</div>
                  <Select value={state.currency} onValueChange={(v) => setCurrency(v as never)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {ALL_CURRENCIES.map((c) => (
                        <SelectItem key={c} value={c}>{c} {CURRENCY_SYMBOL[c]}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </SheetContent>
          </Sheet>

          <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            aria-label={t("Basculer le thème")}
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>

          {currentUser ? (
            <>
              <Link to="/messages" search={{ u: undefined }} className="relative hidden sm:block">
                <Button variant="ghost" size="icon" aria-label={t("Messages")}>
                  <MessageCircle className="h-4 w-4" />
                  {unreadTotal > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-accent px-1 text-[10px] font-bold text-accent-foreground">
                      {unreadTotal > 9 ? "9+" : unreadTotal}
                    </span>
                  )}
                </Button>
              </Link>
              {trialActive && (
                <Link to="/premium" className="hidden items-center gap-1.5 rounded-full border border-accent/40 bg-accent/10 px-2.5 py-1 text-[11px] font-semibold text-accent transition-colors hover:bg-accent/20 xl:inline-flex">
                  <Crown className="h-3 w-3" />
                  {t("Essai")} · {trialDaysLeft} j
                </Link>
              )}
              <NotificationBell />
              {canPublish && (
                <Link to="/publish" className="hidden sm:block">
                  <Button size="sm" className="bg-accent-gradient text-accent-foreground hover:opacity-90">
                    <PlusCircle className="mr-1 h-4 w-4" /> {t("Publier")}
                  </Button>
                </Link>
              )}
              {currentUser.isAdmin && (
                <Link to="/admin">
                  <Button size="icon" variant="outline" aria-label={t("Admin")}>
                    <Shield className="h-4 w-4" />
                  </Button>
                </Link>
              )}
              <Link
                to="/artists/$id"
                params={{ id: currentUser.id }}
                className="flex items-center gap-2 rounded-full border border-border bg-card px-2 py-1 text-sm hover:border-accent"
              >
                {currentUser.avatarUrl ? (
                  <img src={currentUser.avatarUrl} alt="" className="h-6 w-6 rounded-full object-cover" />
                ) : (
                  <span className="text-base">{currentUser.avatar}</span>
                )}
                <span className="hidden max-w-[100px] truncate sm:inline">{currentUser.displayName}</span>
              </Link>
              <Button variant="ghost" size="icon" onClick={() => { void logout(); }} aria-label={t("Déconnexion")}>
                <LogOut className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <Link to="/auth">
              <Button size="sm" className="bg-accent-gradient text-accent-foreground hover:opacity-90">
                {t("Connexion")}
              </Button>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}