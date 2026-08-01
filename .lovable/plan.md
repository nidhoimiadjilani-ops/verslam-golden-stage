# Plan — Finalisation VerSlam

## 1. Partage et abonnement

**Bouton « Partager »** sur chaque publication (`PostCard`), chaque réel et chaque album Pro :
- Menu déroulant : Copier le lien, WhatsApp, Facebook, X, Telegram, Email.
- Utilise `navigator.share` sur mobile quand disponible, sinon le menu.
- Chaque post reçoit une URL partageable `/post/$id` (nouvelle route de détail avec `head()` + balises Open Graph pour un bel aperçu sur les réseaux).

**Bouton « S'abonner / Abonné »** sur chaque compte :
- La logique `toggleFollow` existe déjà dans le store mais n'est branchée sur aucun bouton — je l'expose sur la fiche artiste (`/artists/$id`), la liste des artistes, l'en-tête des publications et les réels.
- Compteur d'abonnés affiché sur le profil ; la page `/fans` liste déjà les artistes suivis.

## 2. Badges artistiques

Le badge actuel affiche « Slameur » pour tout non-fan. Ajout d'un badge distinct **Chanteur** (icône micro-chant, couleur dédiée) en plus de Slameur, Fan, Certifié et Admin, appliqué partout (profils, posts, réels, liste artistes, événements).

## 3. Réels connectés à la Scène

- Les réels remontent dans le flux de la Scène avec un filtre « Réels » supplémentaire, et un carrousel horizontal « Réels du moment » en haut du feed qui ouvre `/reels`.
- Inversement, chaque réel affiche l'auteur avec lien vers son profil + boutons S'abonner / Partager.

## 4. Comptes et administration

- **Accès admin pour `verslam11@gmail.com`** : mise à jour du déclencheur d'inscription en base (aujourd'hui codé uniquement pour `nidhoimiadjilani@gmail.com`) pour accepter les deux adresses, + attribution du rôle admin si le compte existe déjà.
- **Bouton « Se déconnecter »** visible dans le menu mobile et sur la page profil (aujourd'hui seulement une icône dans la barre du haut).
- **Bouton « Supprimer mon compte »** sur le profil : double confirmation, puis suppression complète (profil, rôles, publications, réels, likes, commentaires, billets, fichiers stockés, puis compte d'authentification) via une fonction serveur sécurisée.
- **Purge des comptes existants** : suppression définitive de tous les comptes réellement inscrits et de leurs données, afin que chacun puisse se réinscrire librement. Les slameurs de démonstration du flux restent en place. Cette opération est irréversible.

## 5. Lot 2 — Atelier fluide

- Refonte de la disposition : barre d'onglets sticky, scrollable horizontalement sur mobile, icônes + libellés, zone de contenu à hauteur stable (plus de saut de page).
- **Ouverture directe et rapide à l'appui** partout dans VerSlam : les onglets et panneaux s'affichent instantanément (état local, plus d'attente réseau avant affichage), squelettes de chargement au lieu d'écrans vides, préchargement des routes au survol/toucher, et retour visuel immédiat sur chaque bouton.
- Boutons d'action de l'Atelier (Déclamer, Composer, Corriger, Rimes) regroupés en barre d'action compacte et cohérente.

## 6. Lot 2 — Événements complets

- Filtres (à venir / passés / ma ville / gratuits-payants) et recherche.
- Édition et suppression d'un événement par l'organisateur.
- Liste des participants et compteur de places restantes (jauge de capacité).
- Mes billets regroupés dans un espace dédié avec QR, plus rappel « ajouter au calendrier ».
- Statistiques organisateur : billets vendus, recettes, taux de validation à l'entrée.

## 7. ElevenLabs et corrections

- Vérification de bout en bout : clé du connecteur, route `/api/tts`, voix slam (George) et voix chantée féminine (Lily), lecture par composition couplet/refrain, gestion d'erreur claire si le service répond en échec.
- Bouton stop fiable, pas de lecture fantôme lors d'un changement de page.
- Passage général sur les erreurs console/runtime et correction des bugs relevés.

## Détails techniques

- Nouvelle route `src/routes/post.$id.tsx` avec `head()` dynamique (og:title, og:description, og:image quand le média est une image).
- Nouveau composant `ShareButton` et `FollowButton` réutilisables ; `RoleBadge` étendu au rôle `chanteur`.
- Migration SQL : mise à jour de `handle_new_user` (liste d'e-mails admin), insertion du rôle admin pour `verslam11@gmail.com`, fonction `delete_own_account` en SECURITY DEFINER + fonction serveur TanStack utilisant la clé privilégiée pour supprimer l'utilisateur d'authentification.
- Purge des comptes via l'API d'administration côté serveur, avec nettoyage des buckets `avatars`, `post-media`, `reels`, `event-posters`.
- Préchargement de routes activé au niveau du routeur (`defaultPreload: "intent"`) et transitions non bloquantes pour l'ouverture instantanée des onglets.
