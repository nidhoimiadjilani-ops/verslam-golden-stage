import { Link, useRouterState } from "@tanstack/react-router";
import { Moon, Sun, LogOut, Shield, PlusCircle, Mic2, Menu, Pencil } from "lucide-react";
import { useSlam } from "@/lib/slamStore";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

export function Navbar() {
  const { currentUser, logout, theme, toggleTheme } = useSlam();
  const path = useRouterState({ select: (s) => s.location.pathname });

  const link = (to: string, label: string) => (
    <Link
      to={to}
      className={`text-sm font-medium transition-colors hover:text-accent ${
        path === to ? "text-accent" : "text-foreground/80"
      }`}
    >
      {label}
    </Link>
  );

  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-accent-gradient shadow-glow">
            <Mic2 className="h-5 w-5 text-accent-foreground" />
          </div>
          <span className="font-display text-xl font-bold tracking-tight">
            Ver<span className="text-gradient">Slam</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          {link("/", "Scène")}
          {link("/artists", "Artistes")}
          {link("/atelier", "Atelier")}
          {currentUser && link("/publish", "Publier")}
          {currentUser?.isAdmin && link("/admin", "Admin")}
        </nav>

        <div className="flex items-center gap-2">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden" aria-label="Menu">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[280px] bg-background/95 backdrop-blur-xl">
              <div className="mt-8 flex flex-col gap-6">
                <Link to="/atelier" className="flex items-center gap-3 rounded-xl border border-border/60 bg-card/50 px-4 py-3 text-foreground transition-colors hover:border-accent hover:bg-card">
                  <Pencil className="h-5 w-5 text-accent" />
                  <div>
                    <div className="font-semibold">Atelier</div>
                    <div className="text-xs text-muted-foreground">Prof IA, dico poétique, correcteur</div>
                  </div>
                </Link>
                <div className="h-px bg-border" />
                <div className="flex flex-col gap-4">
                  {link("/", "Scène")}
                  {link("/artists", "Artistes")}
                  {currentUser && link("/publish", "Publier")}
                  {currentUser?.isAdmin && link("/admin", "Admin")}
                </div>
              </div>
            </SheetContent>
          </Sheet>

          <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            aria-label="Basculer le thème"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>

          {currentUser ? (
            <>
              <Link to="/publish" className="hidden sm:block">
                <Button size="sm" className="bg-accent-gradient text-accent-foreground hover:opacity-90">
                  <PlusCircle className="mr-1 h-4 w-4" /> Publier
                </Button>
              </Link>
              {currentUser.isAdmin && (
                <Link to="/admin">
                  <Button size="icon" variant="outline" aria-label="Admin">
                    <Shield className="h-4 w-4" />
                  </Button>
                </Link>
              )}
              <Link
                to="/artists/$id"
                params={{ id: currentUser.id }}
                className="flex items-center gap-2 rounded-full border border-border bg-card px-2 py-1 text-sm hover:border-accent"
              >
                <span className="text-base">{currentUser.avatar}</span>
                <span className="hidden max-w-[100px] truncate sm:inline">{currentUser.displayName}</span>
              </Link>
              <Button variant="ghost" size="icon" onClick={logout} aria-label="Déconnexion">
                <LogOut className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <Link to="/auth">
              <Button size="sm" className="bg-accent-gradient text-accent-foreground hover:opacity-90">
                Connexion
              </Button>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}