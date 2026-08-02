
# Plan — VerSlam : modération, notifications, messagerie, fan-clubs, livres

## 1. Modération admin
- Panneau Admin enrichi : onglet **Commentaires** (liste globale, recherche, suppression, masquage — un commentaire masqué reste en base mais affiche « Commentaire masqué par la modération »).
- Onglet **Signalements** : bouton « Signaler » sur chaque publication, réel et commentaire (motif : spam, haine, contenu sexuel, plagiat, autre). Les signalements arrivent dans l'admin avec statut (en attente / traité / rejeté), action rapide : masquer le contenu, supprimer, avertir ou suspendre le compte.
- Suspension de compte : un compte suspendu ne peut plus publier ni commenter.

## 2. Notifications in-app
- Cloche dans la navbar avec pastille de compteur non-lus.
- Déclencheurs : like, commentaire, nouvel abonné, nouveau message, réponse de modération, nouvelle publication d'un artiste suivi.
- Panneau déroulant : liste, marquer comme lu, tout marquer, lien direct vers le contenu concerné.
- Temps réel via le backend (mise à jour instantanée sans rechargement).

## 3. Messagerie entre utilisateurs
- Nouvel onglet **Messages** : liste des conversations, recherche d'utilisateur, fil de discussion, envoi texte + image, accusé de lecture, compteur non-lus.
- Bouton « Message » sur chaque profil artiste.
- Temps réel, avec règles d'accès strictes (seuls les deux participants voient la conversation).

## 4. Fan-clubs (privilège artiste)
- Un artiste (Slameur / Chanteur) peut créer **un fan-club** : nom, bannière, description, adhésion gratuite ou payante (prix mensuel).
- Page `/fanclubs` (annuaire) et `/fanclubs/$id` : mur de publications réservé aux membres, liste des membres, badge « Membre » sur le profil.
- Les non-artistes peuvent **rejoindre** les fan-clubs, commenter le mur et recevoir les annonces ; ils ne peuvent pas en créer.

## 5. Pro — vente de livres PDF
- Dans `/pro`, bascule **Album / Livre**. Pour un livre : upload PDF (max 30 Mo), couverture, nombre de pages, extrait gratuit (X premières pages), prix.
- Après achat : lecteur PDF intégré dans le site + téléchargement, accès contrôlé par lien signé.
- Ouvert aussi aux **non-artistes** : tout compte peut vendre un livre (les albums restent réservés aux artistes).

## 6. Vitesse, fluidité, design
- Ouverture instantanée des onglets : état local immédiat, préchargement des routes, squelettes de chargement, transitions non bloquantes, retour tactile sur chaque bouton.
- Listes virtuelles/paginées pour la Scène et les Réels, images en `lazy` + tailles fixes (plus de saut de mise en page).
- Passe de design : hiérarchie typographique, cohérence des cartes et boutons, états vides soignés, animations douces, meilleur rendu mobile.

## 7. ElevenLabs
- Vérification bout en bout : clé du connecteur, route `/api/tts`, voix slam (George) et voix chantée (Lily), composition couplet/refrain, bouton stop fiable, message d'erreur clair, plus de lecture fantôme au changement de page.

## 8. Sécurité
- RLS strictes sur toutes les nouvelles tables (notifications, messages, signalements, fan-clubs, livres), GRANTs explicites.
- Contrôles serveur pour la modération et les rôles admin (jamais côté client seul).
- Validation Zod de toutes les entrées, limites de taille de fichiers, liens signés à durée courte pour les médias payants.
- Nouveau passage du scanner de sécurité en fin de lot.

## Détails techniques
- Migration SQL : tables `comments`, `reports`, `notifications`, `conversations`, `messages`, `fan_clubs`, `fan_club_members`, `fan_club_posts`, `books`, `book_purchases`, `account_status` ; policies + GRANTs ; triggers de notification sur like/commentaire/abonnement.
- Bucket `books` (privé, liens signés) ; extraits générés côté client.
- Realtime activé sur `notifications` et `messages` uniquement.
- Nouveaux composants : `NotificationBell`, `ReportButton`, `ModerationPanel`, `MessageThread`, `FanClubCard`, `BookCard`, `PdfReader`.

Vu l'ampleur, je livrerai en 3 vagues : (1) modération + notifications + sécurité, (2) messagerie + fan-clubs, (3) livres PDF + perf/design + vérif ElevenLabs.
