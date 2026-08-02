import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { useState } from "react";
import { Users, Lock, Send, Trash2, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { PaymentModal } from "@/components/PaymentModal";
import { useSlam, formatTime } from "@/lib/slamStore";
import { convert, format } from "@/lib/currency";

export const Route = createFileRoute("/fanclubs/$id")({
  head: () => ({
    meta: [
      { title: "Fan-club — VerSlam" },
      { name: "description", content: "Espace privé d'un artiste VerSlam : inédits, coulisses et échanges avec les membres." },
      { property: "og:title", content: "Fan-club VerSlam" },
      { property: "og:description", content: "Rejoins le cercle privé de ton artiste préféré sur VerSlam." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: FanClubPage,
});

function FanClubPage() {
  const { id } = useParams({ from: "/fanclubs/$id" });
  const { state, currentUser, joinFanClub, leaveFanClub, postToFanClub, deleteFanClub, isClubMember } = useSlam();
  const [draft, setDraft] = useState("");
  const [pay, setPay] = useState(false);

  const club = state.fanClubs.find((c) => c.id === id);
  if (!club) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="text-2xl font-bold">Fan-club introuvable</h1>
        <Link to="/fanclubs" className="mt-6 inline-block"><Button variant="outline">Retour aux fan-clubs</Button></Link>
      </main>
    );
  }

  const owner = state.artists.find((a) => a.id === club.ownerId);
  const isOwner = currentUser?.id === club.ownerId;
  const member = isClubMember(club.id);
  const posts = state.fanClubPosts.filter((p) => p.clubId === club.id).sort((a, b) => b.createdAt - a.createdAt);

  const join = () => {
    if (!currentUser) { toast.error("Connecte-toi pour rejoindre ce cercle."); return; }
    if (club.priceEUR > 0) { setPay(true); return; }
    if (joinFanClub(club.id)) toast.success(`Bienvenue dans ${club.name} 🎉`);
  };

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <Link to="/fanclubs" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-accent">
        <ArrowLeft className="h-4 w-4" /> Fan-clubs
      </Link>

      <header className="mt-4 overflow-hidden rounded-2xl border border-border bg-card shadow-card-soft">
        {club.bannerUrl && <img src={club.bannerUrl} alt={club.name} className="h-40 w-full object-cover" />}
        <div className="p-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-xs font-medium text-accent">
            <Users className="h-3.5 w-3.5" /> {club.members.length} membre{club.members.length > 1 ? "s" : ""}
          </div>
          <h1 className="mt-3 text-3xl font-bold">{club.name}</h1>
          <p className="text-sm text-muted-foreground">
            animé par{" "}
            {owner && (
              <Link to="/artists/$id" params={{ id: owner.id }} className="text-accent hover:underline">{owner.displayName}</Link>
            )}
          </p>
          <p className="mt-3 text-sm text-foreground/85">{club.description}</p>

          <div className="mt-5 flex flex-wrap gap-2">
            {!member && (
              <Button onClick={join} className="bg-accent-gradient text-accent-foreground">
                <Lock className="mr-1 h-4 w-4" />
                Rejoindre {club.priceEUR ? `— ${format(convert(club.priceEUR, "EUR", state.currency), state.currency)}` : "gratuitement"}
              </Button>
            )}
            {member && !isOwner && (
              <Button variant="outline" onClick={() => { leaveFanClub(club.id); toast("Tu as quitté le cercle."); }}>
                Quitter le cercle
              </Button>
            )}
            {(isOwner || currentUser?.isAdmin) && (
              <Button variant="outline" onClick={() => { deleteFanClub(club.id); toast("Fan-club supprimé."); }}>
                <Trash2 className="mr-1 h-4 w-4 text-destructive" /> Supprimer
              </Button>
            )}
          </div>
        </div>
      </header>

      {member ? (
        <section className="mt-8">
          <h2 className="text-xl font-bold">Le mur du cercle</h2>
          <div className="mt-3 flex items-end gap-2">
            <Textarea
              rows={3}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Partage un inédit, une pensée, une date…"
              className="resize-none"
            />
            <Button
              className="bg-accent-gradient text-accent-foreground"
              disabled={!draft.trim()}
              onClick={() => { postToFanClub(club.id, draft); setDraft(""); }}
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
          <ul className="mt-5 space-y-3">
            {posts.length === 0 && <p className="text-sm text-muted-foreground">Le mur est vide — lance la conversation.</p>}
            {posts.map((p) => {
              const a = state.artists.find((x) => x.id === p.authorId);
              return (
                <li key={p.id} className="rounded-2xl border border-border bg-card p-4">
                  <div className="flex items-center gap-2 text-sm">
                    <span>{a?.avatar ?? "👤"}</span>
                    <span className="font-semibold">{a?.displayName ?? "Membre"}</span>
                    <span className="text-xs text-muted-foreground">{formatTime(p.createdAt)}</span>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm text-foreground/90">{p.text}</p>
                </li>
              );
            })}
          </ul>
        </section>
      ) : (
        <section className="mt-8 rounded-2xl border border-dashed border-border bg-card/60 p-8 text-center">
          <Lock className="mx-auto h-8 w-8 text-muted-foreground" />
          <p className="mt-3 text-sm text-muted-foreground">
            Le mur du cercle est réservé aux membres. Rejoins-le pour lire les inédits et échanger avec l'artiste.
          </p>
        </section>
      )}

      <PaymentModal
        open={pay}
        onOpenChange={setPay}
        title={`Rejoindre ${club.name}`}
        description="Accès au cercle privé : inédits, coulisses et mur d'échanges."
        amountEUR={club.priceEUR}
        ctaLabel="Payer et rejoindre"
        onSuccess={() => {
          if (joinFanClub(club.id)) toast.success(`Bienvenue dans ${club.name} 🎉`);
          setPay(false);
        }}
      />
    </main>
  );
}