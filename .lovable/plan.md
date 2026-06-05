
# Atelier VerSlam

Nouvelle section `/atelier` regroupant 3 outils pour aider les slameurs à écrire.

## 1. Prof IA (chat)

- Onglet "Professeur" : chat conversationnel.
- Rôle système : maître de slam bienveillant — donne des conseils sur le rythme, les rimes, les figures de style, propose des exercices, commente un texte collé par l'utilisateur.
- Implémentation : `streamText` côté serveur via une route `src/routes/api/atelier-chat.ts` + `useChat` côté client (AI SDK + Lovable AI Gateway, modèle `google/gemini-3-flash-preview`).
- Historique conservé en mémoire pour la session (cohérent avec le mode "démo front" déjà choisi — pas de persistance DB).

## 2. Dictionnaire poétique

- Onglet "Dictionnaire" : champ de recherche d'un mot.
- Renvoie via une server function `getPoeticEntry` : synonymes, rimes (mots qui riment), champ lexical/associations, et 1-2 images poétiques d'exemple.
- Appel unique non-streamé (`generateText` + `Output.object` avec schéma Zod) côté Lovable AI Gateway.
- Affichage en cartes (synonymes, rimes, champ lexical, exemples).

## 3. Correcteur d'orthographe

- Onglet "Correcteur" : textarea + bouton "Corriger".
- Server function `correctText` qui renvoie : texte corrigé + liste des corrections (original → corrigé + explication courte).
- Conserve volontairement la mise en forme du slam (sauts de ligne, ponctuation expressive).
- Affichage côte-à-côte original/corrigé + liste des changements, bouton "Copier le texte corrigé".

## UI / Intégration

- Nouveau lien "Atelier" dans `Navbar.tsx` (visible pour tout le monde, pas besoin d'être connecté).
- Route `src/routes/atelier.tsx` avec `Tabs` shadcn (Professeur / Dictionnaire / Correcteur).
- Mise en page cohérente avec la charte bleu & orange existante (accent gradient, cartes, `text-gradient`).
- Mode sombre déjà géré globalement.

## Détails techniques

- Lovable AI Gateway via le helper `createLovableAiGatewayProvider` dans `src/lib/ai-gateway.server.ts` (à créer).
- Clé `LOVABLE_API_KEY` côté serveur uniquement — provisionnée via `lovable_api_key--create` si absente.
- Modèle par défaut : `google/gemini-3-flash-preview` pour les 3 outils.
- Server functions dans `src/lib/atelier.functions.ts` (dictionnaire + correcteur) ; route API streamée pour le chat.
- Gestion d'erreurs 429 / 402 affichée dans l'UI (toast).

## Fichiers touchés

- créer `src/routes/atelier.tsx`
- créer `src/routes/api/atelier-chat.ts`
- créer `src/lib/atelier.functions.ts`
- créer `src/lib/ai-gateway.server.ts`
- éditer `src/components/Navbar.tsx` (lien Atelier)
- ajouter packages : `ai`, `@ai-sdk/openai-compatible`, `@ai-sdk/react`, `zod`
