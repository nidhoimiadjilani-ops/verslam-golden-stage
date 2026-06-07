## Objectif
Finaliser la Navbar, activer Lovable Cloud (auth + DB + storage + sessions), introduire 3 rôles à l'inscription (Slameur / Chanteur / Fan), premium Fan 5€ avec avantages Atelier, onglets Événements et Pro, et photo de profil.

> Note: tu as fourni une URL Supabase manuelle, mais tu as choisi "Activer Lovable Cloud". Lovable Cloud crée et gère son propre projet Supabase — l'URL `snmhiapuhzkqejxumgef` ne sera donc pas utilisée. Si tu veux absolument ce projet précis, dis-le et on bascule sur la connexion manuelle.

## 1. Backend — Lovable Cloud
- Activer Cloud (auth email/password + Google par défaut).
- Migration SQL (avec GRANTS + RLS + has_role) :
  - enum `app_role` = `admin | slameur | chanteur | fan`
  - `profiles` (id, display_name, username, avatar_url, bio, role, is_premium_fan, premium_until)
  - `user_roles` (id, user_id, role) + fonction `has_role`
  - `posts` (kind: text/audio/video, title, body, media_url, price_eur, paywall_after_stanza, author_id)
  - `events` (title, description, poster_url, location, starts_at, author_id)
  - `pro_albums` (title, cover_url, price_eur, tracks jsonb, author_id)
  - `subscriptions` (user_id, plan: fan_premium/artist_premium, status, current_period_end)
- Storage buckets publics : `avatars`, `event-posters`, `album-covers`, `audio`, `video`.
- Trigger `handle_new_user` qui crée le profil + assigne le rôle choisi à l'inscription, et le rôle `admin` automatiquement pour `nidhoimiadjilani@gmail.com`.

## 2. Auth & inscription 3 rôles
- Page `/auth` : sélecteur visuel 3 cartes
  - **Slameur** (Mic2) : publier textes/audios/vidéos + monétisation
  - **Chanteur** (Music2) : publier audios/vidéos uniquement (pas de texte)
  - **Fan** (Heart) : suivre, soutenir, accès premium Atelier
- Métadonnée `role` passée à `signUp` puis lue par le trigger SQL.
- `requireSupabaseAuth` côté server functions; `_authenticated/route.tsx` géré par l'intégration.

## 3. Navbar finalisée
- Liens publics : Scène, Artistes, Atelier, Événements, Pro
- Liens authentifiés : Publier (Slameur/Chanteur), Mes gains, Premium
- Lien admin (Shield)
- Sélecteur de devise (déjà dans `currency.ts`) dans la Navbar desktop + drawer mobile
- Icônes Lucide pour chaque entrée
- Avatar utilisateur cliquable → profil

## 4. Premium Fan 5€/mois (démo UI)
- Page `/premium` : 2 plans (Artiste 10€, Fan 5€)
- Avantages Fan : Prof IA personnalisé mémorisant niveau + style, déclamation HD avec voix premium + ambiance, dictionnaire/correcteur illimités
- Paywall démo (PaymentModal existant) crédite `is_premium_fan` + `premium_until` dans `profiles`
- Atelier détecte `is_premium_fan` :
  - Prof IA : prompt enrichi (mémoire de session, suggestions personnalisées)
  - Déclamation : `speakSlam` reçoit `quality: "hd"` (voix lente + ambiance auto)
  - Dictionnaire : retire le rate-limit local

## 5. Événements
- Route `/events` : feed de cartes (poster, titre, lieu, date, organisateur)
- Route `/events/new` (Slameur/Chanteur/Admin) : formulaire + upload poster
- Icône `CalendarHeart`

## 6. Pro (vente d'albums)
- Route `/pro` : vitrine albums (cover, titre, prix, artiste)
- Route `/pro/new` (Slameur/Chanteur) : créer album + tracklist + cover + prix
- Achat = unlock dans `unlocks` (réutilise PaymentModal)
- Icône `Disc3`

## 7. Photo de profil
- Composant `AvatarUpload` (upload bucket `avatars`, met à jour `profiles.avatar_url`)
- Présent dans : page d'inscription (optionnel), page profil artiste, page paramètres

## Détails techniques
- Server functions sous `src/lib/*.functions.ts` avec `requireSupabaseAuth`
- Migration unique horodatée dans `supabase/migrations/`
- `slamStore.tsx` refactor : remplace localStorage par hooks React Query autour des server fns ; garde une compat pour les pages non encore migrées
- Pas d'edge functions, pas de Stripe réel (paiements = démo)

## Hors scope (à confirmer si tu veux)
- Vrai paiement Stripe/Paddle
- Email transactionnel de bienvenue
- Notifications événements
