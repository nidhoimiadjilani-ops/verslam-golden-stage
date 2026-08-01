import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useSlam } from "@/lib/slamStore";
import { PostCard } from "@/components/PostCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { AvatarUpload } from "@/components/AvatarUpload";
import { RoleBadges } from "@/components/RoleBadge";
import { FollowButton } from "@/components/FollowButton";
import { ShareButton } from "@/components/ShareButton";
import { LogOut, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";

export const Route = createFileRoute("/artists/$id")({
  component: ArtistPage,
});

function ArtistPage() {
  const { id } = Route.useParams();
  const { state, currentUser, updateProfile, uploadAvatar, logout, deleteAccount } = useSlam();
  const artist = state.artists.find((a) => a.id === id);
  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState(artist?.displayName ?? "");
  const [bio, setBio] = useState(artist?.bio ?? "");
  const [avatar, setAvatar] = useState(artist?.avatar ?? "");
  const [avatarPreview, setAvatarPreview] = useState(artist?.avatarUrl ?? "");
  const [uploading, setUploading] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);

  if (!artist) {
    return (
      <main className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="text-xl font-bold">Artiste introuvable</h1>
        <Link to="/artists" className="mt-4 inline-block text-accent underline">Voir les artistes</Link>
      </main>
    );
  }

  const posts = state.posts
    .filter((p) => p.authorId === artist.id)
    .sort((a, b) => b.createdAt - a.createdAt);
  const isMe = currentUser?.id === artist.id;
  const followers = state.artists.filter((a) => (a.followedArtists ?? []).includes(artist.id)).length;

  return (
    <main>
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-hero opacity-90" />
        <div className="relative mx-auto flex max-w-5xl flex-col gap-6 px-4 py-16 md:flex-row md:items-end">
          <div className="grid h-28 w-28 place-items-center overflow-hidden rounded-3xl border-4 border-white/30 bg-white/10 text-5xl backdrop-blur">
            {artist.avatarUrl ? (
              <img src={artist.avatarUrl} alt={artist.displayName} className="h-full w-full object-cover" />
            ) : (
              artist.avatar
            )}
          </div>
          <div className="flex-1 text-white">
            <div className="text-sm uppercase tracking-widest text-white/70">@{artist.username}</div>
            <h1 className="text-4xl font-bold md:text-5xl">{artist.displayName}</h1>
            <div className="mt-2"><RoleBadges artist={artist} /></div>
            <p className="mt-2 max-w-2xl text-white/85">{artist.bio}</p>
            <div className="mt-4 flex gap-4 text-sm text-white/80">
              <span><b className="text-white">{posts.length}</b> publications</span>
              <span><b className="text-white">{posts.reduce((a, p) => a + p.likes.length, 0)}</b> cœurs</span>
              <span><b className="text-white">{followers}</b> abonné{followers > 1 ? "s" : ""}</span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <FollowButton artistId={artist.id} size="default" />
            <ShareButton
              path={`/artists/${artist.id}`}
              title={`${artist.displayName} sur VerSlam`}
              text={`Découvre ${artist.displayName} sur VerSlam`}
              label="Partager"
              variant="outline"
              size="default"
              className="border-white/30 bg-white/10 text-white hover:bg-white/20"
            />
            {isMe && (
              <Button
                variant="outline"
                className="border-white/30 bg-white/10 text-white hover:bg-white/20"
                onClick={() => setEditing((e) => !e)}
              >
                {editing ? "Annuler" : "Modifier mon profil"}
              </Button>
            )}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-10">
        {isMe && editing && (
          <div className="mb-8 rounded-2xl border border-border bg-card p-6 shadow-card-soft">
            <h2 className="mb-4 text-lg font-bold">Mon profil</h2>
            <div className="space-y-3">
              <div className="flex items-center gap-4">
                <AvatarUpload
                  value={avatarPreview}
                  fallback={avatar || "🎤"}
                  onChange={(v) => setAvatarPreview(v)}
                  onFile={async (f) => {
                    setUploading(true);
                    const url = await uploadAvatar(f);
                    setUploading(false);
                    if (url) toast.success("Photo de profil mise à jour ✔");
                    else toast.error("Envoi impossible.");
                  }}
                />
                <p className="text-xs text-muted-foreground">
                  {uploading ? "Envoi en cours…" : "Clique pour changer ta photo (max 2 Mo)."}
                </p>
              </div>
              <div>
                <Label>Nom d'artiste</Label>
                <Input value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
              </div>
              <div>
                <Label>Avatar (emoji de secours)</Label>
                <Input value={avatar} onChange={(e) => setAvatar(e.target.value)} maxLength={4} />
              </div>
              <div>
                <Label>Bio</Label>
                <Textarea value={bio} onChange={(e) => setBio(e.target.value)} rows={3} />
              </div>
              <Button
                className="bg-accent-gradient text-accent-foreground"
                onClick={() => {
                  updateProfile({ displayName, bio, avatar });
                  setEditing(false);
                }}
              >
                Enregistrer
              </Button>
            </div>
          </div>
        )}

        {isMe && (
          <div className="mb-8 rounded-2xl border border-border bg-card p-6 shadow-card-soft">
            <h2 className="mb-1 text-lg font-bold">Mon compte</h2>
            <p className="mb-4 text-sm text-muted-foreground">
              Déconnexion ou suppression définitive de toutes tes données.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button variant="outline" onClick={() => { void logout(); }}>
                <LogOut className="mr-2 h-4 w-4" /> Se déconnecter
              </Button>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive">
                    <Trash2 className="mr-2 h-4 w-4" /> Supprimer mon compte
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Supprimer définitivement ton compte ?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Toutes tes données seront effacées sans retour possible : profil, publications,
                      réels, commentaires, likes, favoris, achats, événements et albums.
                      Écris <b>SUPPRIMER</b> pour confirmer.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <Input
                    value={confirmText}
                    onChange={(e) => setConfirmText(e.target.value)}
                    placeholder="SUPPRIMER"
                  />
                  <AlertDialogFooter>
                    <AlertDialogCancel onClick={() => setConfirmText("")}>Annuler</AlertDialogCancel>
                    <AlertDialogAction
                      disabled={confirmText.trim().toUpperCase() !== "SUPPRIMER" || deleting}
                      onClick={async (e) => {
                        e.preventDefault();
                        setDeleting(true);
                        const err = await deleteAccount();
                        setDeleting(false);
                        setConfirmText("");
                        if (err) toast.error(`Suppression impossible : ${err}`);
                        else {
                          toast.success("Compte supprimé définitivement.");
                          window.location.href = "/";
                        }
                      }}
                    >
                      {deleting ? "Suppression…" : "Supprimer définitivement"}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>
        )}

        <h2 className="mb-4 text-2xl font-bold">Publications</h2>
        <div className="space-y-5">
          {posts.length === 0 && (
            <p className="rounded-xl border border-dashed border-border p-10 text-center text-muted-foreground">
              Pas encore de publication.
            </p>
          )}
          {posts.map((p) => (
            <PostCard key={p.id} post={p} />
          ))}
        </div>
      </section>
    </main>
  );
}