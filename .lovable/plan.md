## Périmètre & cadre honnête

Cette itération reste **100% démo visuelle** (localStorage, comme aujourd'hui). Conséquences à valider :
- **Aucun paiement réel** ne sera effectué. Les boutons "Payer 3€", "S'abonner 10€/mois", "Retirer" jouent une animation et créditent/débitent un wallet fictif stocké dans le navigateur. Aucun argent ne va vers `nidhoimiadjilani@gmail.com`.
- **Tap Tap Send n'a pas d'API publique** pour encaisser dans une app tierce → impossible à intégrer, même en vrai. Je le mets uniquement comme **option visuelle** dans le sélecteur de paiement (Carte / Mobile Money / Tap Tap Send / PayPal / Orange Money…) avec un libellé "démo".
- **Convertisseur de devises** : table de taux figés en dur (EUR, USD, XOF, KMF, MAD, NGN…) — pas d'API live.
- **Droits admin** : votre email reçoit le rôle admin automatiquement à l'inscription dans le store local (vrai contrôle d'accès viendra avec Lovable Cloud).
- **Slams d'exemple** : textes originaux que j'écris, plus 2-3 extraits audio/vidéo libres de droits (Pixabay/Pexels).

Quand vous voudrez du vrai : activer Lovable Cloud + Stripe (cartes + certains mobile money selon pays via Stripe), avec Stripe Connect pour les retraits artistes. À faire dans un second temps.

---

## 1. Slam autonome du Prof + mélodie

- Nouveau bouton **"Faire slamer le Prof"** dans l'onglet Prof IA (en plus de la chat existante).
- Champs : thème, émotion (mélancolique / révolté / tendre / festif), durée (court / standard / long), case "avec refrain chanté".
- Appelle `composeSlam` (déjà existant) puis enchaîne automatiquement sur `speakSlam` avec une **piste d'ambiance** en fond, volume duck à 25% pendant la voix.
- 4 ambiances libres de droits (Pixabay) : **Jazz feutré**, **Lo-fi beat**, **Percussions africaines**, **Piano mélancolique**. Sélecteur visible sous le bouton.
- La piste démarre, boucle pendant la déclamation, fade-out à la fin. Bouton "Arrêter" coupe les deux.

## 2. Exemples sur la Scène

J'ajoute 6 nouveaux posts seed dans `slamStore.tsx` :
- 3 textes originaux (thèmes : exil, amour urbain, mère, révolte, espoir, nuit blanche)
- 2 audios Pixabay (spoken word / poésie ambient)
- 1 vidéo Pexels (silhouette / ville la nuit)

Tous attribués aux artistes seed existants (Lila, Kaël, Nour) + 2 nouveaux artistes (Yanis Onde, Maya Brûle).

## 3. Double inscription Slameur / Fan

Refonte de `/auth` (signup) avec choix initial : **Je suis Slameur·euse** | **Je suis Fan**.

Champ `role: "slameur" | "fan"` ajouté à `Artist`. Différences :

| Fonctionnalité | Slameur | Fan |
|---|---|---|
| Publier (texte/audio/vidéo) | ✅ | ❌ |
| Page profil publique avec œuvres | ✅ | Profil minimaliste |
| Wallet earnings | ✅ | ❌ |
| Abonnement Premium | ✅ (10€/mois) | ❌ |
| Suivre des artistes | ✅ | ✅ |
| Playlists favorites | ❌ | ✅ |
| Commenter / liker | ✅ | ✅ |
| Badge profil | 🎤 Slameur (+ ⭐ Certifié si Premium) | 💜 Fan |
| Soutenir un artiste (tip ponctuel) | ❌ | ✅ |

Les Fans ne voient pas le bouton "Publier" dans la Navbar.

## 4. Icônes significatives par section

Mise à jour Navbar + pages avec icônes Lucide cohérentes :
- Scène → `Mic2`
- Artistes → `Users`
- Atelier → `Pencil` (déjà)
- Publier → `Upload`
- Earnings (wallet) → `Wallet`
- Premium → `Crown`
- Admin → `ShieldCheck`
- Fan / Favoris → `Heart`
- Profil → `UserCircle`

## 5. Paywall œuvres (démo)

Sur chaque `PostCard` :
- **Texte** : affiche la 1ère strophe (jusqu'au premier double saut de ligne) puis overlay flou + bouton "Déverrouiller la suite — `prix` €". L'artiste fixe le prix (2-4€) au moment de publier.
- **Audio/Vidéo** : lecture libre pendant 30s, puis pause + overlay "Continuer — `prix` €" (3-6€).
- Modal de paiement (démo) : sélecteur méthode (Carte / Mobile Money MTN / Orange Money / Wave / Tap Tap Send / PayPal), sélecteur devise (EUR / USD / XOF / KMF / MAD / NGN / XAF) avec conversion live via table figée, bouton "Payer" → animation 1.5s → succès → contenu déverrouillé (stocké dans `unlockedPosts: string[]` par user).
- L'œuvre déverrouillée le reste pour ce user.
- Si l'auteur regarde sa propre œuvre OU si le viewer est abonné Premium-Fan (option future, pas dans cette itération) → pas de paywall.

À la publication, l'artiste choisit "Œuvre gratuite" ou "Œuvre premium" + prix dans la fourchette autorisée selon le type.

## 6. Wallet "Earnings" des artistes

Nouvelle route `/earnings` (visible uniquement pour les Slameurs). Affiche :
- Solde total (somme des paiements reçus, devise au choix)
- Historique des transactions (œuvre, acheteur, montant, date)
- Bouton **"Retirer"** → modal avec choix méthode + devise + montant → animation succès → solde décrémenté.
- Note visible : "Démo — aucune transaction réelle".

Chaque "achat" dans le paywall crédite le wallet de l'auteur (en EUR pivot) et enregistre une transaction.

## 7. Premium artiste (10€/mois)

Nouvelle route `/premium`. Carte "Devenir Slameur Premium — 10€/mois" listant :
- Activation du paywall sur ses œuvres
- Badge ⭐ Certifié sur profil et posts
- Stats détaillées des écoutes
- Mise en avant sur la Scène

Bouton "S'abonner" → modal paiement (même que paywall) → champ `isPremium: true` + `premiumSince: timestamp` sur l'artiste.
Le **paywall n'est activable que si l'artiste est Premium**. Sinon, à la publication, l'option "Œuvre premium" est désactivée avec un lien vers `/premium`.

Chaque abonnement crédite un wallet spécial **"compte plateforme"** rattaché à `nidhoimiadjilani@gmail.com`, visible uniquement par l'admin dans `/admin`.

## 8. Admin auto pour `nidhoimiadjilani@gmail.com`

Dans `signup()` du slamStore : si `email === "nidhoimiadjilani@gmail.com"`, le compte créé reçoit `isAdmin: true` automatiquement. Si l'email n'existe pas encore, seed un compte placeholder désactivé qui s'active à la première inscription avec cet email.

Page `/admin` enrichie :
- Onglet **Plateforme** : solde des abonnements Premium encaissés + historique + bouton "Retirer".
- Onglet **Utilisateurs** : liste + suppression (existant).
- Onglet **Œuvres** : modération (existant).

## 9. Convertisseur de devises

Module `src/lib/currency.ts` :
- Table figée : EUR pivot, taux pour USD, GBP, XOF, XAF, KMF, MAD, NGN, KES, ZAR, CAD.
- `convert(amount, from, to)` + `format(amount, currency)`.
- Sélecteur de devise globale dans la Navbar (icône `Globe`), persisté en localStorage.

---

## Fichiers à créer / modifier

**Créer**
- `src/lib/currency.ts` — conversion + formatage
- `src/lib/ambientTracks.ts` — URLs des 4 pistes Pixabay + helpers play/duck/stop
- `src/components/Paywall.tsx` — overlay paywall (texte/média)
- `src/components/PaymentModal.tsx` — modal démo (méthode + devise + animation)
- `src/components/RoleBadge.tsx` — badges Slameur / Fan / Certifié / Admin
- `src/routes/earnings.tsx` — wallet artiste
- `src/routes/premium.tsx` — page abonnement Premium
- `src/routes/fans.tsx` — page d'accueil Fan (favoris, artistes suivis)

**Modifier**
- `src/lib/slamStore.tsx` — `role`, `isPremium`, `wallet`, `transactions`, `unlockedPosts`, `platformWallet`, `followedArtists`, `favorites`, admin auto sur email cible, prix sur posts, 6 seeds supplémentaires + 2 artistes
- `src/routes/auth.tsx` — switcher Slameur/Fan en signup
- `src/routes/publish.tsx` — option Premium + prix (réservée aux Premium)
- `src/components/PostCard.tsx` — intégration Paywall (texte tronqué, timer 30s média)
- `src/components/Navbar.tsx` — icônes par section + entrées conditionnelles (Earnings/Premium pour Slameur, Favoris pour Fan, Admin) + sélecteur devise
- `src/routes/atelier.tsx` — bouton "Faire slamer le Prof" + sélecteur ambiance + ducking
- `src/routes/admin.tsx` — onglet Plateforme avec wallet et retraits
- `src/routes/index.tsx` — afficher badges Premium/Certifié sur les cartes

Aucune dépendance npm nouvelle. Aucune migration. Pas de Cloud activé.

---

## Ce qui n'est PAS dans cette itération (volontairement)

- Vrais paiements / Stripe / mobile money réel
- Vrais retraits / Stripe Connect
- Vraie auth sécurisée (Lovable Cloud)
- Persistence multi-device (tout reste en localStorage de chaque navigateur)
- Conversion de devises temps réel
- Support multi-langue

Dites "go" pour implémenter, ou indiquez ce qu'il faut ajuster.