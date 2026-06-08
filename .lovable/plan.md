## Objectif
Rendre l’Atelier stable et rapide, remplacer l’auth locale par l’auth backend, appliquer la migration SQL réelle avec RLS, et permettre l’envoi image/audio/vidéo sans coller d’URL.

## Plan d’implémentation

1. **Appliquer la migration backend sécurisée**
   - Créer les types et tables nécessaires : `profiles`, `user_roles`, `posts`, `comments`, `post_likes`, `favorites`, `events`, `albums`, `transactions`, `atelier_messages`, `atelier_media`.
   - Ajouter les `GRANT` requis pour chaque table publique.
   - Activer RLS partout.
   - Ajouter la fonction `has_role()` en `SECURITY DEFINER` pour éviter les récursions RLS.
   - Ajouter le trigger `handle_new_user()` : création automatique du profil, rôle choisi à l’inscription, admin automatique pour `nidhoimiadjilani@gmail.com`.
   - Créer les buckets de stockage : avatars, médias de publication, affiches d’événements, pochettes d’albums, médias Atelier.
   - Activer le temps réel sur les tables utiles : posts, commentaires, likes, events, albums, atelier messages/media.

2. **Basculer l’auth de `localStorage` vers l’auth backend**
   - Remplacer `login/signup/logout` locaux par `supabase.auth.signInWithPassword`, `signUp`, `signOut`.
   - Envoyer pendant l’inscription les métadonnées : rôle `slameur/chanteur/fan`, pseudo, nom d’artiste.
   - Charger la session avec `onAuthStateChange` et `getUser()`.
   - Recharger/invalider les données quand l’utilisateur se connecte, se déconnecte ou met à jour son profil.
   - Retirer l’usage des mots de passe stockés côté client.

3. **Profils et photo de profil**
   - Remplacer l’avatar en base64 local par un upload réel dans le bucket `avatars`.
   - Enregistrer `avatar_url` dans `profiles`.
   - Sécuriser l’upload : utilisateur connecté uniquement, formats image autorisés, taille limitée, chemin propriétaire.

4. **Publications sans URL manuelle**
   - Modifier `/publish` pour proposer un sélecteur de fichier pour audio/vidéo/image au lieu d’un champ URL.
   - Uploader le fichier dans le stockage backend puis enregistrer la publication avec le chemin généré.
   - Garder le texte uniquement pour les Slameurs.
   - Vérifier définitivement la règle : un `chanteur` ne peut jamais publier `type='text'`, ni côté UI ni via RLS.
   - Autoriser `chanteur` pour audio/vidéo.
   - Refuser `fan` pour toute publication.

5. **Flux temps réel stable**
   - Ajouter des abonnements Realtime sur posts, commentaires, likes, événements, albums et médias Atelier.
   - Nettoyer correctement les channels au démontage pour éviter les doublons et la latence.
   - Mettre à jour le cache local après insert/update/delete sans attendre un refresh manuel.
   - Ajouter des indexes sur colonnes fréquentes : `author_id`, `created_at`, `post_id`, `user_id`.

6. **Corriger les bugs de latence de l’Atelier**
   - Limiter l’historique envoyé au prof IA pour réduire les temps de réponse.
   - Valider strictement la taille des messages côté route `/api/atelier-chat`.
   - Ajouter une gestion d’erreur propre pour éviter les écrans bloqués.
   - Garder le streaming IA pour afficher les réponses progressivement.
   - Ajouter un upload image/audio/vidéo dans l’Atelier : fichier réel, stockage backend, message temps réel, aucun collage d’URL.
   - Préparer l’intégration ElevenLabs déjà connectée pour la déclamation HD, sans exposer la clé côté navigateur.

7. **Sécurisation générale**
   - Configurer les règles RLS par rôle :
     - `admin` : modération complète.
     - `slameur` : textes/audio/vidéo, événements, albums.
     - `chanteur` : audio/vidéo, événements, albums, pas de texte.
     - `fan` : lecture, likes, favoris, commentaires, achats/abonnements, pas de publication artistique.
   - Protéger les mutations via server functions authentifiées quand nécessaire.
   - Utiliser le client admin uniquement côté serveur et uniquement pour opérations de confiance.
   - Activer les réglages auth de sécurité disponibles, dont protection contre mots de passe compromis si possible.

8. **Vérifications finales**
   - Tester inscription pour Slameur, Chanteur, Fan.
   - Tester admin auto avec l’email prévu.
   - Tester login/logout/session persistante.
   - Tester upload avatar, publication audio/vidéo, interdiction texte chanteur.
   - Tester temps réel sur deux sessions.
   - Lancer les contrôles disponibles et corriger les erreurs qui apparaissent.

## Fichiers principaux à modifier
- `src/lib/slamStore.tsx` ou remplacement par un store cloud-backed.
- `src/routes/auth.tsx`
- `src/routes/publish.tsx`
- `src/routes/atelier.tsx`
- `src/routes/api/atelier-chat.ts`
- `src/components/AvatarUpload.tsx`
- `src/components/PostCard.tsx`
- `src/components/Navbar.tsx`
- `src/routes/__root.tsx`
- nouveaux fichiers `*.functions.ts` pour les opérations backend authentifiées.
- migration SQL backend.

## Remarque importante
Je vais utiliser le backend déjà connecté au projet, car il contient déjà les secrets nécessaires et l’intégration ElevenLabs connectée. Je ne mettrai aucune clé privée dans le code.