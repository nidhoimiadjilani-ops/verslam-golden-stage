- Objectif

Stabiliser VerSlam de bout en bout sur Supabase : base, auth, rôles, RLS, stockage, temps réel, IA vocale ElevenLabs, et corriger tous les bugs au passage.

## 1. Base de données et migrations

Migration unique appliquée et approuvée :

- Enum `app_role` (`admin | slameur | chanteur | fan`) et `media_type` (`text | audio | video`).
- Fonction `set_updated_at()` + triggers.
- Tables `public.profiles`, `user_roles`, `posts`, `comments`, `post_likes`, `favorites`, `post_unlocks`, `events`, `albums`, `transactions`, `atelier_messages`.
- Pour chaque table publique : `GRANT` aux rôles concernés, `ENABLE ROW LEVEL SECURITY`, puis policies.
- Fonctions `has_role(uuid, app_role)` et `get_primary_role(uuid)` en `SECURITY DEFINER` (anti-récursion RLS).
- Index sur colonnes chaudes : `author_id`, `created_at`, `post_id`, `user_id`, `room`.
- Realtime activé sur `posts`, `comments`, `post_likes`, `events`, `albums`, `atelier_messages`.

## 2. Trigger admin automatique

- Trigger `handle_new_user()` sur `auth.users` :
  - crée le profil, avec ajout de photo de profil 
  - attribue le rôle envoyé en `raw_user_meta_data` (slameur/chanteur/fan),
  - attribue **admin**  à `nidhoimiadjilani@gmail.com`,
  - idempotent, n'écrase pas un profil existant.
  - Ajoute un bouton pour se déconnecter 

## 3. Auth Supabase (remplace localStorage)

- Réécriture de `src/lib/slamStore.tsx` : remplacer `users`/`currentUserId` local par session Supabase + cache en mémoire des profils.
- `onAuthStateChange` branché dans `__root.tsx`, refetch profil + rôle après `SIGNED_IN/OUT/USER_UPDATED`.
- `src/routes/auth.tsx` : `supabase.auth.signUp` (avec `data: { username, display_name, role }` + `emailRedirectTo`), `signInWithPassword`, `signOut`. Plus aucun mot de passe stocké côté client.
- Page `/reset-password` ajoutée.
- Suppression des "comptes démo" en clair.
- `supabase--configure_auth` : autoconfirm email activé (UX dev), HIBP activé, signups ouverts, pas d'anon.

## 4. Rôles et RLS par rôle

Policies appliquées :

- `profiles` : SELECT public ; INSERT/UPDATE par owner ; admin = ALL.
- `user_roles` : SELECT authentifié pour soi + admin ; mutations admin only via `has_role`.
- `posts` :
  - SELECT public si `hidden=false`,
  - INSERT par owner avec règle rôle : `fan` interdit, `chanteur` interdit si `type='text'`, `slameur` tous types, `admin` ALL,
  - UPDATE/DELETE par owner ou admin.
- `comments`, `post_likes`, `favorites`, `post_unlocks` : owner only + admin.
- `events`, `albums` : SELECT public ; mutations par owner (slameur/chanteur) + admin.
- `transactions` : SELECT pour payer/artist concerné + admin ; INSERT via server function uniquement.
- `atelier_messages` : SELECT authentifié dans sa room ; INSERT par soi ; DELETE owner+admin.

Côté UI :

- `publish.tsx` : sélecteur de type filtré selon le rôle, `fan` redirigé, `chanteur` ne voit pas l'option texte.
- `Navbar` : actions publier/atelier conditionnées au rôle.
- Toutes mutations passent par `createServerFn` + `requireSupabaseAuth` quand sensible.

## 5. Performance et temps réel

- `defaultPreloadStaleTime` déjà à 0 ; lectures via `ensureQueryData` + `useSuspenseQuery`.
- Un seul `supabase.channel` par surface (`posts-feed`, `atelier:<room>`, etc.), nettoyage `removeChannel` au démontage.
- Mise à jour optimiste sur insert/like, puis réconciliation realtime.
- Index ajoutés (cf. §1) pour réduire la latence des feeds.

## 6. Upload média sécurisé (Supabase Storage)

Buckets privés créés via outil dédié : `avatars`, `post-media`, `event-posters`, `album-covers`, `atelier-media`.

- Policies `storage.objects` : lecture authentifiée, écriture/maj/suppression uniquement dans le dossier `{auth.uid()}/...`.
- Lecture via URL signée générée côté server function (`createSignedUrl`, TTL court). Aucune URL publique exposée.
- `AvatarUpload`, `publish.tsx`, Atelier : upload direct du `File` (image/audio/vidéo) → chemin stocké en base, pas de champ URL.
- Validation taille (ex. images 5 Mo, audio 20 Mo, vidéo 100 Mo) et MIME côté client + server function.

## 7. IA vocale ElevenLabs

- Connecteur ElevenLabs déjà lié → `ELEVENLABS_API_KEY` lu côté serveur uniquement.
- Nouvelle route serveur `src/routes/api/tts.ts` (POST) :
  - validation Zod (texte ≤ 2000 chars, voix whitelist, mode `slam|chant`),
  - choisit `model_id` (`eleven_turbo_v2_5` slam, `eleven_multilingual_v2` chant),
  - règle `voice_settings` selon mode (stability/style/speed),
  - stream MP3 (`audio/mpeg`) pour latence minimale.
- `atelier.tsx` : bouton "Écouter (voix HD)" sur chaque réponse IA → `fetch` direct du stream, `new Audio(blobUrl)`, file d'attente pour éviter chevauchement.
- Réservé `fan premium` / `slameur` / `chanteur` / `admin` côté UI + vérifié dans la route (`requireSupabaseAuth` + check `profiles.is_premium_fan` ou rôle artiste).
- Atelier chat : historique tronqué (12 derniers tours) pour réduire la latence du modèle.

## 8. Tests et vérifications

- Lancer `supabase--linter` après migration, corriger les warnings RLS/SECURITY DEFINER.
- Vérifier build (auto) + parcours manuels :
  - signup des 3 rôles + admin auto,
  - login/logout/refresh,
  - upload avatar et publication audio/vidéo,
  - interdiction texte pour chanteur (UI + RLS),
  - realtime feed sur 2 onglets,
  - TTS ElevenLabs (slam + chant).
- Lecture des `server-function-logs` en cas d'erreur runtime.

## 9. Fichiers principaux touchés

- Migration SQL (nouvelle).
- `src/lib/slamStore.tsx` (refonte vers Supabase).
- `src/routes/auth.tsx`, nouvelle `src/routes/reset-password.tsx`.
- `src/routes/__root.tsx` (listener auth + invalidation).
- `src/routes/publish.tsx` (upload + filtre rôle).
- `src/routes/atelier.tsx` + `src/lib/atelier.functions.ts` (upload média, TTS).
- `src/routes/api/atelier-chat.ts` (troncature historique).
- `src/routes/api/tts.ts` (nouveau, stream ElevenLabs).
- `src/components/AvatarUpload.tsx`, `PostCard.tsx`, `Navbar.tsx`, `Paywall.tsx` (rôles + URLs signées).
- Nouveaux `*.functions.ts` : `media.functions.ts` (signed URLs + validation upload), `profile.functions.ts`.

## Sécurité globale

- Aucune clé privée dans le bundle client (uniquement `process.env` dans server fns).
- `supabaseAdmin` jamais importé en haut de module client-reachable (lazy `await import` dans handlers).
- Toutes les server fns sensibles utilisent `requireSupabaseAuth` ; `attachSupabaseAuth` déjà branché dans `src/start.ts`.
- HIBP activé, anon désactivé.

## Remarque

Pas de page démo / mots de passe en clair conservés. Si tu veux garder un accès admin de test, je créerai un compte via l'inscription normale avec ton email admin.