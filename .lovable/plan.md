# VerSlam — Finalisation complète

## 1. Retrait total de la vague 1
Suppression sans trace de tout ce qui a été ajouté à la vague précédente :
- Système TTS multi-moteurs : registre serveur, route `/api/tts`, service client, panneau admin « Moteur vocal », journal des générations.
- KartaPay : page de configuration admin, fonctions serveur, page `/payments`, tables et colonnes associées en base.
- La voix de Lyra revient à l'implémentation ElevenLabs directe (comme avant la vague 1), sans fallback ni réglages admin.

## 2. Messagerie privée en temps réel
- Tables `conversations` et `messages` en base, avec RLS stricte (seuls les deux participants lisent/écrivent).
- Abonnement temps réel : nouveaux messages affichés instantanément, sans rechargement.
- Compteur de non-lus mis à jour en direct dans la barre de navigation et par fil ; marquage « lu » à l'ouverture du fil.
- Indicateur d'envoi, accusé de lecture, recherche de membres.

## 3. PDF sécurisés (livres Pro)
- Fichiers stockés en privé : plus aucun lien public.
- Téléchargement via une route serveur qui vérifie l'achat, puis tamponne le PDF d'un filigrane nominatif (nom + e-mail + identifiant d'achat sur chaque page).
- Limitation d'accès : nombre de téléchargements par achat, liens temporaires à expiration courte, journalisation de chaque accès.

## 4. Billetterie événements (finalisation)
- Types de billets (standard / VIP / gratuit), quotas, dates d'ouverture et de clôture des ventes.
- Achat en ligne → billet émis en base avec QR unique signé.
- Page « Mes billets » : QR, ajout au calendrier, transfert, demande de remboursement.
- Côté organisateur : scan et validation à l'entrée, anti-double-scan, tableau de bord des ventes et des entrées, export CSV.

## 5. Paiements
- **Stripe** activé via l'intégration Lovable : abonnements Premium (artiste 10 €, fan 5 €), billets, œuvres payantes, fan-clubs payants, livres PDF.
- Webhooks pour confirmer chaque paiement, créditer les gains artistes et éviter les doubles achats.
- **PayPal** présent dans l'interface mais grisé « bientôt disponible » tant qu'il n'est pas configuré ; tout mode de paiement non configuré reste automatiquement indisponible.

## 6. Inscription : type de profil obligatoire
- Aucun compte n'est actif tant que le type de profil (Slameur / Chanteur / Fan) n'est pas choisi.
- Après connexion Google ou Apple, si le compte est nouveau, redirection forcée vers un écran « Choisis ton profil » ; le reste du site reste bloqué jusqu'à la validation.
- Les comptes déjà existants ne revoient jamais cet écran.

## 7. Essai gratuit 7 jours
- À l'inscription, essai Premium automatique de 7 jours, sans carte, adapté au type de profil (avantages artiste ou avantages fan).
- Compte à rebours visible, e-mail/notification à J-1, retour automatique en gratuit à l'expiration avec proposition d'abonnement.

## 8. Sécurité renforcée
- RLS revue table par table, aucune écriture sensible côté client (gains, rôles, statuts de paiement, essais) : uniquement côté serveur.
- Validation stricte de toutes les entrées, vérification de signature des webhooks, contrôle de propriété sur chaque action.
- Journal d'audit pour les actions sensibles (modération, paiements, rôles), limitation des tentatives de connexion et des actions répétées.

## 9. Passage complet à la base de données
Migration des données encore en local (billets, favoris, participations, progression des leçons, notifications, signalements) vers la base, pour un usage réel multi-appareils.

## Détails techniques
- Suppression des fichiers `src/lib/tts/*`, `src/routes/api/tts.ts`, `src/components/admin/TtsSettings.tsx`, `src/lib/kartapay.functions.ts`, `src/routes/admin_.kartapay.tsx`, `src/routes/payments.tsx` + migration `DROP TABLE kartapay_config, kartapay_payments`.
- Nouvelles tables : `conversations`, `messages`, `ticket_types`, `tickets`, `book_downloads`, `subscriptions` (avec `trial_ends_at`), `payments`. GRANT + RLS sur chacune ; `messages` ajouté à `supabase_realtime`.
- Stripe activé via l'intégration Lovable Payments ; checkout et webhook sur `src/routes/api/public/stripe-webhook.ts` (vérification de signature).
- Filigrane PDF via `pdf-lib` dans une route serveur ; URLs signées Supabase Storage à durée courte.
- Garde d'onboarding dans le layout racine : profil incomplet → `/auth/profil`.
