# Plan — Activation complète de VerSlam (Atelier, Académie, Événements, pages manquantes)

## Objectif
Activer tout ce qui est déjà en place, ajouter une vraie **Académie** avec cours détaillés, enrichir l'**Atelier** (leçons + IA + voix HD), compléter la page **Événements**, et brancher les pages manquantes pour une app 100% utilisable.

---

## 1. Atelier — activation complète

- Brancher le bouton **"Écouter (voix HD)"** sur `/api/tts` (déjà créé) avec lecture streaming MP3, choix voix `slam` / `chant`, indicateur de chargement, arrêt/reprise.
- Ajouter un panneau latéral **Leçons rapides** dans `/atelier` : 8 mini-leçons détaillées (rime riche, rime suffisante, allitération, assonance, césure, métaphore filée, respiration, punchline) — texte long, exemples, exercices, bouton "Écouter la leçon".
- Correcteur, dictionnaire poétique, compositeur : déjà en place — vérifier UX et loading states.
- Historique de chat conservé en `localStorage` par utilisateur.

## 2. Nouvelle page **Académie** — `/academie`

Route publique SSR avec index + pages de cours. Cours écrits par un maître de slam (texte long, structuré).

Structure :
- `/academie` : sommaire des parcours (Débutant → Confirmé → Scène).
- `/academie/$slug` : page de cours (contenu MDX-like en TSX statique).

**8 cours complets** (600–1200 mots chacun) :
1. Les fondations du slam — histoire, esprit, différence avec rap/poésie
2. Écrire son premier texte — thème, angle, "je" sincère
3. Rimes et sonorités — riches, suffisantes, croisées, embrassées, internes
4. Rythme et scansion — pieds, syllabes, respirations
5. Figures de style essentielles — métaphore, anaphore, oxymore, hyperbole
6. Le refrain chanté — mélodie, mémorisation, contraste couplet/refrain
7. Poser sa voix — diction, débit, silences, émotions
8. Monter sur scène — trac, regard, micro, connexion public

Chaque cours : intro, sections avec sous-titres, encadrés "À retenir", exemples concrets, exercice final, bouton "Écouter un extrait (voix HD)" via `/api/tts`, lien "S'entraîner dans l'Atelier".

Ajouter lien **Académie** dans la Navbar (desktop + mobile).

## 3. Page **Événements** — fonctionnalités complètes

- Migrer de l'état local vers Supabase (table `events` déjà créée) : lecture publique, création `authenticated`, suppression owner/admin, realtime.
- Upload d'**affiche** (bucket `event-posters`, signed URL) au lieu du champ URL.
- Filtres : à venir / passés, par ville (recherche texte).
- Détail événement `/events/$id` : affiche pleine, description, date, lieu, bouton "Partager" (Web Share API), bouton "Ajouter au calendrier" (fichier `.ics` généré côté client).
- Bouton **"J'y serai"** (compteur de participants) — table `event_attendees` (user_id, event_id) avec RLS.

## 4. Publication & Scène — activation Supabase

- `/publish` : migrer vers table `posts` + upload direct dans `post-media` (image / audio / vidéo), sans URL manuelle.
- `/` (Scène) et `/artists` : lecture Supabase via `createServerFn` public read-only + realtime.
- Likes, commentaires, favoris : brancher sur tables déjà créées, mises à jour optimistes.
- Reset password : page `/reset-password`.

## 5. Pages manquantes / à finaliser

- `/premium` : offres Artiste / Fan, CTA (paiement Stripe à activer plus tard, placeholder clair pour l'instant).
- `/earnings` : dashboard gains artiste — lecture `transactions` filtré `artist_id = auth.uid()`.
- `/fans` : espace fan (favoris + posts débloqués).
- `/admin` : liste utilisateurs + rôles + modération posts (admin only via `has_role`).
- `/artists/$id` : profil complet avec posts, albums, événements de l'artiste.
- `/pro` : albums (table `albums`), upload covers.

## 6. Navigation & UX

- Navbar : ajouter **Académie**, garder le menu mobile propre.
- Footer minimal (liens Académie, Événements, Pro, CGU placeholder).
- Loading states (`Suspense`) et `errorComponent` / `notFoundComponent` sur toutes les routes avec loader.
- Meta SEO (`head()`) par route : titre + description + og.

## 7. Sécurité & stabilité

- Vérifier que tous les buckets sont **privés** avec upload restreint au dossier `auth.uid()` (déjà en place).
- Toutes les fonctions serveur écrivant en DB utilisent `requireSupabaseAuth`.
- Aucun `supabaseAdmin` importé en top-level d'un `.functions.ts`.
- Lint Supabase après migration.

---

## Fichiers principaux à créer/éditer

**Créés** :
- `src/routes/academie.index.tsx`, `src/routes/academie.$slug.tsx`
- `src/lib/academie/lessons.ts` (contenu des 8 cours)
- `src/routes/events.$id.tsx`
- `src/routes/reset-password.tsx`
- `src/lib/events.functions.ts`, `src/lib/posts.functions.ts`, `src/lib/media.functions.ts`
- Migration SQL : table `event_attendees` + policies + realtime

**Édités** :
- `src/routes/atelier.tsx` (bouton voix HD + panneau leçons)
- `src/routes/events.tsx` (Supabase + upload affiche + filtres + RSVP)
- `src/routes/publish.tsx` (upload fichier direct)
- `src/routes/index.tsx`, `src/routes/artists.index.tsx`, `src/routes/artists.$id.tsx` (lecture Supabase)
- `src/routes/premium.tsx`, `src/routes/earnings.tsx`, `src/routes/fans.tsx`, `src/routes/admin.tsx`, `src/routes/pro.tsx`
- `src/components/Navbar.tsx` (lien Académie)
- `src/lib/slamStore.tsx` (nettoyage état local remplacé par Supabase)

## Livrable
App entièrement branchée sur le backend, Académie riche en contenu, Atelier avec voix HD active, Événements complets avec RSVP et partage, toutes les pages navigables et utilisables.
