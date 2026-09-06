import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { CurrencyCode } from "./currency";
import { supabase } from "@/integrations/supabase/client";
import type { Session } from "@supabase/supabase-js";
import { frenchAuthError, normalizeEmail, validateCredentials } from "./authErrors";

export type MediaType = "text" | "audio" | "video" | "image";
export type Role = "slameur" | "chanteur" | "fan";
export type PaymentMethod = "card" | "mtn" | "orange" | "wave" | "taptapsend" | "paypal" | "moov";
export type { CurrencyCode } from "./currency";

export const ADMIN_EMAIL = "nidhoimiadjilani@gmail.com";
export const ADMIN_EMAILS = ["nidhoimiadjilani@gmail.com", "verslam11@gmail.com"];

export interface Artist {
  id: string;
  username: string;
  email: string;
  password: string;
  displayName: string;
  bio: string;
  avatar: string;
  avatarUrl?: string; // uploaded photo (data URL)
  isAdmin?: boolean;
  role?: Role;
  isPremium?: boolean;
  premiumSince?: number;
  isPremiumFan?: boolean;
  premiumFanSince?: number;
  followedArtists?: string[];
  favorites?: string[];
  suspended?: boolean;
}

export interface Comment {
  id: string;
  postId: string;
  authorId: string;
  text: string;
  createdAt: number;
  hidden?: boolean;
}

export interface Post {
  id: string;
  authorId: string;
  title: string;
  type: MediaType;
  content: string; // text body or media URL
  cover?: string;
  createdAt: number;
  likes: string[]; // user ids
  hidden?: boolean;
  premium?: boolean;
  priceEUR?: number;
}

export interface SlamEvent {
  id: string;
  authorId: string;
  title: string;
  description: string;
  posterUrl?: string;
  location: string;
  startsAt: number;
  /** Ticket price per person in EUR. 0 or undefined = free event. */
  priceEUR?: number;
  createdAt: number;
}

export interface AlbumTrack {
  title: string;
  duration?: string;
}

export interface ProAlbum {
  id: string;
  authorId: string;
  title: string;
  coverUrl?: string;
  description: string;
  priceEUR: number;
  tracks: AlbumTrack[];
  createdAt: number;
}

export interface Transaction {
  id: string;
  kind: "unlock" | "subscription" | "withdraw" | "tip";
  postId?: string;
  artistId?: string;        // recipient
  payerId?: string;         // who paid
  amountEUR: number;        // pivot
  currency: CurrencyCode;   // currency shown at checkout
  amountInCurrency: number; // displayed amount
  method: PaymentMethod;
  createdAt: number;
}

export type ReportTarget = "post" | "comment" | "reel" | "user";
export interface Report {
  id: string;
  targetType: ReportTarget;
  targetId: string;
  reporterId: string;
  reason: string;
  details?: string;
  status: "pending" | "resolved" | "rejected";
  createdAt: number;
}

export type NotificationKind =
  | "like" | "comment" | "follow" | "message" | "moderation" | "fanclub";
export interface AppNotification {
  id: string;
  userId: string;      // recipient
  kind: NotificationKind;
  actorId?: string;
  text: string;
  link?: string;
  read?: boolean;
  createdAt: number;
}

export interface DirectMessage {
  id: string;
  from: string;
  to: string;
  text: string;
  createdAt: number;
  readAt?: number;
}

export interface FanClub {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  bannerUrl?: string;
  priceEUR: number;      // 0 = free club
  members: string[];
  createdAt: number;
}

export interface FanClubPost {
  id: string;
  clubId: string;
  authorId: string;
  text: string;
  createdAt: number;
}

export interface ProBook {
  id: string;
  authorId: string;
  title: string;
  coverUrl?: string;
  description: string;
  priceEUR: number;
  pdfUrl: string;
  pages?: number;
  createdAt: number;
}

interface State {
  artists: Artist[];
  posts: Post[];
  comments: Comment[];
  currentUserId: string | null;
  unlocks: Record<string, string[]>;       // userId -> postId[]
  wallets: Record<string, number>;          // artistId -> EUR balance
  platformWalletEUR: number;                // admin/platform balance
  transactions: Transaction[];
  currency: CurrencyCode;                   // global UI currency
  events: SlamEvent[];
  albums: ProAlbum[];
  reports: Report[];
  notifications: AppNotification[];
  messages: DirectMessage[];
  fanClubs: FanClub[];
  fanClubPosts: FanClubPost[];
  books: ProBook[];
}

const KEY = "verslam:state:v1";

const seedArtists: Artist[] = [
  {
    id: "u_admin",
    username: "admin",
    email: "admin@verslam.app",
    password: "admin",
    displayName: "VerSlam Crew",
    bio: "Équipe VerSlam — modération & curation.",
    avatar: "🎤",
    isAdmin: true,
    role: "slameur",
  },
  {
    id: "u_lila",
    username: "lila.verbe",
    email: "lila@verslam.app",
    password: "lila",
    displayName: "Lila Verbe",
    bio: "Slameuse parisienne. Mots qui mordent, voix qui caresse.",
    avatar: "🌙",
    role: "slameur",
    isPremium: true,
    premiumSince: Date.now() - 1000 * 60 * 60 * 24 * 30,
  },
  {
    id: "u_kael",
    username: "kael.echo",
    email: "kael@verslam.app",
    password: "kael",
    displayName: "Kaël Écho",
    bio: "Spoken word, jazz et béton armé.",
    avatar: "🔥",
    role: "slameur",
    isPremium: true,
    premiumSince: Date.now() - 1000 * 60 * 60 * 24 * 12,
  },
  {
    id: "u_nour",
    username: "nour.flux",
    email: "nour@verslam.app",
    password: "nour",
    displayName: "Nour Flux",
    bio: "Poésie liquide. Chaque mot, une vague.",
    avatar: "🌊",
    role: "slameur",
  },
  {
    id: "u_yanis",
    username: "yanis.onde",
    email: "yanis@verslam.app",
    password: "yanis",
    displayName: "Yanis Onde",
    bio: "Slam afro-méditerranéen, rythme dans le sang.",
    avatar: "⚡",
    role: "slameur",
    isPremium: true,
    premiumSince: Date.now() - 1000 * 60 * 60 * 24 * 5,
  },
  {
    id: "u_maya",
    username: "maya.brule",
    email: "maya@verslam.app",
    password: "maya",
    displayName: "Maya Brûle",
    bio: "Verbe incendie, refrains qui claquent.",
    avatar: "🪐",
    role: "slameur",
  },
  {
    id: "u_fan_sam",
    username: "sam.fan",
    email: "sam@verslam.app",
    password: "sam",
    displayName: "Sam",
    bio: "Fan de la première heure 💜",
    avatar: "💜",
    role: "fan",
  },
];

const seedPosts: Post[] = [
  {
    id: "p1",
    authorId: "u_lila",
    title: "Bitume & étoiles",
    type: "text",
    content:
      "Sur le bitume mouillé je compte les étoiles tombées,\nchaque réverbère un poème, chaque passant une virgule.\nLa ville respire en alexandrins cassés,\net moi je slamme entre deux feux rouges.\n\nMa voix s'enroule autour des néons fatigués,\nelle déshabille la nuit jusqu'à l'os du silence.\nJe ramasse les rêves tombés des balcons,\nje recouds le ciel avec du fil de sodium.\n\nEt si demain le bitume garde nos traces,\nce sera pour dire qu'on a marché debout —\nque même mouillés, on brillait quand même,\nqu'on était les étoiles qu'on cherchait partout.",
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 2,
    likes: ["u_kael", "u_nour"],
    premium: true,
    priceEUR: 3,
  },
  {
    id: "p2",
    authorId: "u_kael",
    title: "Respire (live au Sax)",
    type: "audio",
    content: "https://cdn.pixabay.com/download/audio/2022/03/15/audio_1a86fda6c0.mp3",
    createdAt: Date.now() - 1000 * 60 * 60 * 24,
    likes: ["u_lila"],
    premium: true,
    priceEUR: 4,
  },
  {
    id: "p3",
    authorId: "u_nour",
    title: "Onde courte",
    type: "video",
    content: "https://cdn.pixabay.com/video/2020/05/25/40253-424309541_tiny.mp4",
    createdAt: Date.now() - 1000 * 60 * 60 * 5,
    likes: ["u_lila", "u_kael"],
  },
  {
    id: "p4",
    authorId: "u_lila",
    title: "Manifeste minuscule",
    type: "text",
    content:
      "Je n'écris pas pour plaire,\nj'écris pour que les murs transpirent.\nChaque syllabe est un coup d'épaule\ncontre la porte du silence.",
    createdAt: Date.now() - 1000 * 60 * 30,
    likes: [],
  },
  {
    id: "p5",
    authorId: "u_yanis",
    title: "Exil au goût de figue",
    type: "text",
    content:
      "Ma valise pèse trois pays et une grand-mère,\nson parfum de figue traverse les douanes sans visa.\nJe parle quatre langues et je pleure dans la cinquième,\ncelle que personne n'enseigne — la langue du retour.\n\nLes frontières m'ont appris à plier mon nom en quatre,\nà l'enfoncer au fond du sac avec les épices.\nMais quand je slamme, mon nom déplie ses ailes,\nil prononce enfin ses voyelles à voix haute.\n\nJe suis l'exil qui a poussé en homme,\nl'olivier qui apprend à parler la pluie du Nord.\nJe ne suis ni d'ici ni de là-bas — je suis du milieu,\net le milieu, c'est là où passe la musique.",
    createdAt: Date.now() - 1000 * 60 * 60 * 8,
    likes: ["u_lila", "u_maya", "u_kael"],
    premium: true,
    priceEUR: 2,
  },
  {
    id: "p6",
    authorId: "u_maya",
    title: "Lettre à ma mère, qui ne lit pas",
    type: "text",
    content:
      "Maman, je t'écris dans la langue que tu n'as pas eue le temps d'apprendre,\ncelle des livres qu'on lit en cachette sous les draps.\nTu m'as offert tes mains pour que j'aie de quoi écrire,\net moi je t'écris des poèmes que tu ne pourras pas lire.\n\nTu as porté trois enfants et deux guerres dans le ventre,\ntu as cousu le silence pour qu'il ne nous serre pas.\nQuand je monte sur scène, c'est ta voix qui sort de moi —\nje slamme ce que tu n'as jamais eu le droit de dire.",
    createdAt: Date.now() - 1000 * 60 * 60 * 3,
    likes: ["u_lila", "u_yanis", "u_nour", "u_fan_sam"],
  },
  {
    id: "p7",
    authorId: "u_kael",
    title: "Révolte douce",
    type: "text",
    content:
      "On nous a dit baissez la voix, baissez les yeux, baissez les bras,\nalors on a baissé les armes — pour mieux lever les mots.\nNotre révolte ne casse rien, elle répare ce qui ment.\nNotre révolte n'a pas de poing, elle a une bouche pleine.\n\nOn ne brûle pas les drapeaux, on tisse les nôtres avec des phrases.\nChaque syllabe qu'on prononce est une brique qu'on ne lance pas —\non l'empile, on bâtit, on monte, on monte —\njusqu'à ce que d'en haut, on voie enfin l'horizon.",
    createdAt: Date.now() - 1000 * 60 * 60 * 18,
    likes: ["u_lila", "u_nour"],
    premium: true,
    priceEUR: 2,
  },
  {
    id: "p8",
    authorId: "u_yanis",
    title: "Souffle court (extrait studio)",
    type: "audio",
    content: "https://cdn.pixabay.com/download/audio/2023/06/29/audio_eef3b8f054.mp3",
    createdAt: Date.now() - 1000 * 60 * 60 * 30,
    likes: ["u_maya", "u_fan_sam"],
    premium: true,
    priceEUR: 5,
  },
  {
    id: "p9",
    authorId: "u_maya",
    title: "Nuit blanche, voix noire (live)",
    type: "video",
    content: "https://cdn.pixabay.com/video/2022/10/16/135607-761887906_tiny.mp4",
    createdAt: Date.now() - 1000 * 60 * 60 * 50,
    likes: ["u_lila", "u_kael", "u_yanis"],
    premium: true,
    priceEUR: 6,
  },
];

const seedComments: Comment[] = [
  { id: "c1", postId: "p1", authorId: "u_kael", text: "Ce passage sur les feux rouges 🔥", createdAt: Date.now() - 3600_000 },
  { id: "c2", postId: "p3", authorId: "u_lila", text: "L'image finale me hante.", createdAt: Date.now() - 1800_000 },
  { id: "c3", postId: "p5", authorId: "u_maya", text: "La cinquième langue 😭 magnifique.", createdAt: Date.now() - 7200_000 },
  { id: "c4", postId: "p6", authorId: "u_fan_sam", text: "J'ai pensé à ma propre mère. Merci.", createdAt: Date.now() - 5400_000 },
];

/**
 * Seed event dates MUST be module-level constants (never `Date.now()` relative):
 * a long-lived SSR worker evaluates the module once, so a relative date drifts
 * out of the "à venir" filter on the server while staying inside it on the
 * client — which produced an SSR/client hydration mismatch on /events.
 */
const SEED_EVENT_CREATED = Date.UTC(2026, 6, 1, 18, 0, 0);
const SEED_EVENT_1 = Date.UTC(2027, 2, 12, 19, 30, 0);
const SEED_EVENT_2 = Date.UTC(2027, 3, 24, 20, 0, 0);

const defaultState: State = {
  artists: seedArtists,
  posts: seedPosts,
  comments: seedComments,
  currentUserId: null,
  unlocks: {},
  wallets: {
    u_lila: 42,
    u_kael: 28,
    u_yanis: 15,
    u_maya: 7,
  },
  platformWalletEUR: 40, // 4 premium artists × 10€
  transactions: [],
  currency: "EUR",
  events: [
    {
      id: "ev_seed1",
      authorId: "u_lila",
      title: "Scène ouverte — Bitume & Étoiles",
      description: "Une nuit de slam libre, micro ouvert à tous. Entrée libre, chapeau pour les artistes.",
      posterUrl: "https://images.unsplash.com/photo-1505236858219-8359eb29e329?w=1200&q=80",
      location: "Le Sax, Paris 11e",
      startsAt: SEED_EVENT_1,
      createdAt: SEED_EVENT_CREATED,
    },
    {
      id: "ev_seed2",
      authorId: "u_kael",
      title: "Battle de slam — Souffle Court",
      description: "16 slameurs, 3 manches, un seul roi du verbe. Inscriptions sur place.",
      posterUrl: "https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?w=1200&q=80",
      location: "La Bellevilloise, Paris 20e",
      startsAt: SEED_EVENT_2,
      createdAt: SEED_EVENT_CREATED,
    },
  ],
  albums: [
    {
      id: "al_seed1",
      authorId: "u_lila",
      title: "Bitume & Étoiles — EP",
      coverUrl: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800&q=80",
      description: "5 titres enregistrés en live au Sax. Tirage numérique.",
      priceEUR: 7,
      tracks: [
        { title: "Bitume & étoiles", duration: "3:42" },
        { title: "Manifeste minuscule", duration: "2:18" },
        { title: "Néons fatigués", duration: "4:05" },
        { title: "Sodium", duration: "3:21" },
        { title: "Étoiles tombées (bonus)", duration: "5:10" },
      ],
      createdAt: Date.now() - 1000 * 60 * 60 * 48,
    },
    {
      id: "al_seed2",
      authorId: "u_yanis",
      title: "Exil — Album",
      coverUrl: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=800&q=80",
      description: "Premier album studio. 9 titres, voix, percussions, oud.",
      priceEUR: 12,
      tracks: [
        { title: "Valise à trois pays", duration: "3:55" },
        { title: "Figue", duration: "4:12" },
        { title: "Cinquième langue", duration: "3:28" },
        { title: "Olivier du Nord", duration: "4:40" },
      ],
      createdAt: Date.now() - 1000 * 60 * 60 * 24 * 3,
    },
  ],
  reports: [],
  notifications: [],
  messages: [],
  fanClubs: [
    {
      id: "fc_seed1",
      ownerId: "u_lila",
      name: "Le Cercle de Lila",
      description: "Coulisses d'écriture, brouillons inédits et lives privés chaque mois.",
      bannerUrl: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=1200&q=80",
      priceEUR: 4,
      members: [],
      createdAt: Date.now() - 1000 * 60 * 60 * 24 * 6,
    },
  ],
  fanClubPosts: [
    {
      id: "fcp_seed1",
      clubId: "fc_seed1",
      authorId: "u_lila",
      text: "Bienvenue dans le Cercle 🌙 Ici je poste mes brouillons avant tout le monde.",
      createdAt: Date.now() - 1000 * 60 * 60 * 24 * 5,
    },
  ],
  books: [],
};

function load(): State {
  if (typeof window === "undefined") return defaultState;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultState;
    const parsed = JSON.parse(raw);
    return {
      ...defaultState,
      ...parsed,
      unlocks: parsed.unlocks ?? {},
      wallets: { ...defaultState.wallets, ...(parsed.wallets ?? {}) },
      transactions: parsed.transactions ?? [],
      currency: parsed.currency ?? "EUR",
      platformWalletEUR: parsed.platformWalletEUR ?? defaultState.platformWalletEUR,
      events: parsed.events ?? defaultState.events,
      albums: parsed.albums ?? defaultState.albums,
      reports: parsed.reports ?? [],
      notifications: parsed.notifications ?? [],
      messages: parsed.messages ?? [],
      fanClubs: parsed.fanClubs ?? defaultState.fanClubs,
      fanClubPosts: parsed.fanClubPosts ?? defaultState.fanClubPosts,
      books: parsed.books ?? [],
    };
  } catch {
    return defaultState;
  }
}

function save(s: State) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, JSON.stringify(s));
}

interface Ctx {
  state: State;
  currentUser: Artist | null;
  signup: (data: { username: string; email: string; password: string; displayName: string; role: Role; avatarUrl?: string }) => Promise<{ id: string | null; error: string | null }>;
  login: (email: string, password: string) => Promise<{ id: string | null; error: string | null }>;
  logout: () => Promise<void>;
  deleteAccount: () => Promise<string | null>;
  uploadAvatar: (file: File) => Promise<string | null>;
  createPost: (data: { title: string; type: MediaType; content: string; premium?: boolean; priceEUR?: number }) => string | null;
  toggleLike: (postId: string) => void;
  addComment: (postId: string, text: string) => void;
  deletePost: (postId: string) => void;
  toggleHidePost: (postId: string) => void;
  deleteArtist: (artistId: string) => void;
  updateProfile: (data: Partial<Pick<Artist, "displayName" | "bio" | "avatar">>) => void;
  hasUnlocked: (postId: string) => boolean;
  purchaseUnlock: (postId: string, currency: CurrencyCode, amountInCurrency: number, method: PaymentMethod) => boolean;
  subscribePremium: (currency: CurrencyCode, amountInCurrency: number, method: PaymentMethod) => boolean;
  subscribePremiumFan: (currency: CurrencyCode, amountInCurrency: number, method: PaymentMethod) => boolean;
  setAvatarUrl: (dataUrl: string) => void;
  createEvent: (data: Omit<SlamEvent, "id" | "authorId" | "createdAt">) => string | null;
  deleteEvent: (id: string) => void;
  createAlbum: (data: Omit<ProAlbum, "id" | "authorId" | "createdAt">) => string | null;
  deleteAlbum: (id: string) => void;
  purchaseAlbum: (albumId: string, currency: CurrencyCode, amountInCurrency: number, method: PaymentMethod) => boolean;
  withdraw: (kind: "artist" | "platform", amountEUR: number, currency: CurrencyCode, method: PaymentMethod) => boolean;
  toggleFollow: (artistId: string) => void;
  toggleFavorite: (postId: string) => void;
  setCurrency: (c: CurrencyCode) => void;
  // --- moderation ---
  reportContent: (targetType: ReportTarget, targetId: string, reason: string, details?: string) => boolean;
  resolveReport: (id: string, status: "resolved" | "rejected") => void;
  toggleHideComment: (commentId: string) => void;
  deleteComment: (commentId: string) => void;
  toggleSuspendArtist: (artistId: string) => void;
  // --- notifications ---
  unreadNotifications: number;
  myNotifications: AppNotification[];
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  // --- messaging ---
  sendMessage: (toUserId: string, text: string) => boolean;
  markThreadRead: (otherUserId: string) => void;
  unreadMessages: number;
  // --- fan clubs ---
  createFanClub: (data: { name: string; description: string; bannerUrl?: string; priceEUR: number }) => string | null;
  deleteFanClub: (id: string) => void;
  joinFanClub: (id: string) => boolean;
  leaveFanClub: (id: string) => void;
  postToFanClub: (clubId: string, text: string) => void;
  isClubMember: (clubId: string) => boolean;
  // --- books ---
  createBook: (data: Omit<ProBook, "id" | "authorId" | "createdAt">) => string | null;
  deleteBook: (id: string) => void;
  purchaseBook: (bookId: string, currency: CurrencyCode, amountInCurrency: number, method: PaymentMethod) => boolean;
  theme: "light" | "dark";
  toggleTheme: () => void;
  /** Re-reads profile + roles for the signed-in member (after onboarding, etc.). */
  refreshSession: () => Promise<void>;
}

/** Public profile columns readable by signed-in members (wallet excluded). */
const PROFILE_COLUMNS =
  "id, username, display_name, bio, avatar_emoji, avatar_url, profile_type, is_premium_artist, premium_artist_since, is_premium_fan, premium_fan_since, onboarded, trial_started_at, trial_ends_at, created_at";

const SlamCtx = createContext<Ctx | null>(null);

export function SlamProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(defaultState);
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setState(load());
    const t = (localStorage.getItem("verslam:theme") as "light" | "dark") || "dark";
    setTheme(t);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    save(state);
  }, [state, hydrated]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    if (hydrated) localStorage.setItem("verslam:theme", theme);
  }, [theme, hydrated]);

  const currentUser = state.artists.find((a) => a.id === state.currentUserId) || null;

  const mkId = (p: string) => p + "_" + Math.random().toString(36).slice(2, 9);

  /** Push an in-app notification for a recipient (never notify yourself). */
  const pushNotification = (
    n: Omit<AppNotification, "id" | "createdAt" | "read">,
  ) => {
    if (!n.userId || n.userId === n.actorId) return;
    setState((s) => ({
      ...s,
      notifications: [
        { ...n, id: mkId("n"), createdAt: Date.now(), read: false },
        ...s.notifications,
      ].slice(0, 200),
    }));
  };

  // ---- Supabase auth integration ----
  /**
   * Load the real member directory (public columns only — the wallet balance is
   * not readable from the client) and merge it into the artist list so users can
   * find and message each other.
   */
  async function loadDirectory() {
    // Reads the public directory table (synced from profiles, financial fields
    // like the wallet balance and trial dates are never exposed there).
    const { data, error } = await supabase
      .from("directory_profiles" as "profiles")
      .select(
        "id, username, display_name, bio, avatar_emoji, avatar_url, profile_type, is_premium_artist, is_premium_fan, created_at",
      )
      .order("created_at", { ascending: false })
      .limit(200);
    if (error || !data) return;
    setState((s) => {
      const byId = new Map(s.artists.map((a) => [a.id, a]));
      for (const p of data) {
        const previous = byId.get(p.id);
        const role: Role =
          p.profile_type === "slameur" || p.profile_type === "chanteur" ? p.profile_type : "fan";
        byId.set(p.id, {
          ...(previous ?? {
            id: p.id,
            email: "",
            password: "",
            followedArtists: [],
            favorites: [],
          }),
          id: p.id,
          username: p.username || p.id.slice(0, 8),
          displayName: p.display_name || p.username || "Membre",
          bio: p.bio || previous?.bio || "",
          avatar: p.avatar_emoji || previous?.avatar || (role === "fan" ? "💜" : "🎤"),
          avatarUrl: p.avatar_url || previous?.avatarUrl,
          role,
          isPremium: !!p.is_premium_artist,
          isPremiumFan: !!p.is_premium_fan,
        } as Artist);
      }
      return { ...s, artists: Array.from(byId.values()) };
    });
  }

  async function hydrateFromSession(session: Session | null) {
    if (!session?.user) {
      setState((s) => ({ ...s, currentUserId: null }));
      return;
    }
    const uid = session.user.id;
    const email = session.user.email ?? "";
    const [{ data: profile }, { data: roles }] = await Promise.all([
      supabase.from("profiles").select(PROFILE_COLUMNS).eq("id", uid).maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", uid),
    ]);
    const roleList = (roles ?? []).map((r) => r.role as string);
    const isAdmin = roleList.includes("admin") || ADMIN_EMAILS.includes(email.toLowerCase());
    const role: Role = roleList.includes("slameur")
      ? "slameur"
      : roleList.includes("chanteur")
        ? "chanteur"
        : "fan";
    const fallbackAvatar = role === "fan" ? "💜" : "🎤";
    const artist: Artist = {
      id: uid,
      username: profile?.username || email.split("@")[0] || uid.slice(0, 8),
      email,
      password: "",
      displayName: profile?.display_name || email.split("@")[0] || "Artiste",
      bio: profile?.bio || "",
      avatar: profile?.avatar_emoji || fallbackAvatar,
      avatarUrl: profile?.avatar_url || undefined,
      isAdmin: isAdmin || undefined,
      role,
      isPremium: !!profile?.is_premium_artist,
      premiumSince: profile?.premium_artist_since ? new Date(profile.premium_artist_since).getTime() : undefined,
      isPremiumFan: !!profile?.is_premium_fan,
      premiumFanSince: profile?.premium_fan_since ? new Date(profile.premium_fan_since).getTime() : undefined,
    };
    setState((s) => {
      const previous = s.artists.find((a) => a.id === uid);
      const others = s.artists.filter((a) => a.id !== uid);
      const merged: Artist = {
        ...artist,
        followedArtists: previous?.followedArtists ?? [],
        favorites: previous?.favorites ?? [],
      };
      return { ...s, artists: [merged, ...others], currentUserId: uid };
    });
    void loadDirectory();
  }

  useEffect(() => {
    if (typeof window === "undefined") return;
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        setState((s) => ({ ...s, currentUserId: null }));
        return;
      }
      void hydrateFromSession(session);
    });
    void supabase.auth.getSession().then(({ data }) => hydrateFromSession(data.session));
    return () => sub.subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const ctx: Ctx = {
    state,
    currentUser,
    theme,
    toggleTheme: () => setTheme((t) => (t === "dark" ? "light" : "dark")),
    refreshSession: async () => {
      const { data } = await supabase.auth.getSession();
      await hydrateFromSession(data.session);
    },
    signup: async ({ username, email, password, displayName, role, avatarUrl }) => {
      const mail = normalizeEmail(email);
      const invalid = validateCredentials(mail, password);
      if (invalid) return { id: null, error: invalid };
      const redirect = typeof window !== "undefined" ? window.location.origin : undefined;
      try {
        const { data, error } = await supabase.auth.signUp({
          email: mail,
          password,
          options: {
            emailRedirectTo: redirect,
            data: {
              username: username.trim().toLowerCase().replace(/\s+/g, "."),
              display_name: displayName.trim(),
              // The database trigger reads `profile_type` to create the profile,
              // grant the matching role and start the 7-day trial.
              profile_type: role,
              role,
              avatar_url: avatarUrl,
            },
          },
        });
        if (error) return { id: null, error: frenchAuthError(error) };
        const uid = data.user?.id ?? null;
        if (data.session) await hydrateFromSession(data.session);
        return { id: uid, error: null };
      } catch (e) {
        return { id: null, error: frenchAuthError(e) };
      }
    },
    login: async (email, password) => {
      const mail = normalizeEmail(email);
      if (!mail || !password) return { id: null, error: "Renseigne ton email et ton mot de passe." };
      try {
        const { data, error } = await supabase.auth.signInWithPassword({ email: mail, password });
        if (error) return { id: null, error: frenchAuthError(error) };
        if (data.session) await hydrateFromSession(data.session);
        return { id: data.user?.id ?? null, error: null };
      } catch (e) {
        return { id: null, error: frenchAuthError(e) };
      }
    },
    logout: async () => {
      await supabase.auth.signOut();
      setState((s) => ({ ...s, currentUserId: null }));
    },
    deleteAccount: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return "Aucun compte connecté.";
      const uid = user.id;
      // Best-effort cleanup of stored media before the account is removed.
      for (const bucket of ["avatars", "post-media", "reels", "event-posters"]) {
        try {
          const { data: files } = await supabase.storage.from(bucket).list(uid);
          if (files?.length) {
            await supabase.storage
              .from(bucket)
              .remove(files.map((f) => `${uid}/${f.name}`));
          }
        } catch {
          /* bucket may not exist for this user — ignore */
        }
      }
      try {
        const { deleteMyAccount } = await import("@/lib/account.functions");
        await deleteMyAccount();
      } catch (err) {
        return err instanceof Error ? err.message : "Suppression impossible.";
      }
      await supabase.auth.signOut();
      setState((s) => ({
        ...s,
        currentUserId: null,
        artists: s.artists.filter((a) => a.id !== uid),
        posts: s.posts.filter((p) => p.authorId !== uid),
        comments: s.comments.filter((c) => c.authorId !== uid),
        events: s.events.filter((e) => e.authorId !== uid),
        albums: s.albums.filter((a) => a.authorId !== uid),
      }));
      return null;
    },
    uploadAvatar: async (file) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;
      const ext = file.name.split(".").pop()?.toLowerCase() || "png";
      const path = `${user.id}/avatar-${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("avatars").upload(path, file, {
        cacheControl: "3600",
        upsert: true,
        contentType: file.type,
      });
      if (upErr) return null;
      const { data: signed } = await supabase.storage.from("avatars").createSignedUrl(path, 60 * 60 * 24 * 365);
      const url = signed?.signedUrl ?? null;
      if (url) {
        await supabase.from("profiles").update({ avatar_url: url }).eq("id", user.id);
        setState((s) => ({
          ...s,
          artists: s.artists.map((a) => (a.id === user.id ? { ...a, avatarUrl: url } : a)),
        }));
      }
      return url;
    },
    createPost: ({ title, type, content, premium, priceEUR }) => {
      if (!state.currentUserId) return null;
      const me = state.artists.find((a) => a.id === state.currentUserId);
      if (me?.role === "fan") return null;
      const id = "p_" + Math.random().toString(36).slice(2, 9);
      const post: Post = {
        id,
        authorId: state.currentUserId,
        title,
        type,
        content,
        createdAt: Date.now(),
        likes: [],
        premium: !!premium && !!me?.isPremium,
        priceEUR: premium && me?.isPremium ? priceEUR : undefined,
      };
      setState((s) => ({ ...s, posts: [post, ...s.posts] }));
      return id;
    },
    toggleLike: (postId) => {
      if (!state.currentUserId) return;
      const post = state.posts.find((p) => p.id === postId);
      const me = currentUser;
      if (post && me && !post.likes.includes(me.id)) {
        pushNotification({
          userId: post.authorId,
          kind: "like",
          actorId: me.id,
          text: `${me.displayName} a aimé « ${post.title} »`,
          link: `/post/${post.id}`,
        });
      }
      setState((s) => ({
        ...s,
        posts: s.posts.map((p) =>
          p.id !== postId
            ? p
            : {
                ...p,
                likes: p.likes.includes(s.currentUserId!)
                  ? p.likes.filter((x) => x !== s.currentUserId)
                  : [...p.likes, s.currentUserId!],
              },
        ),
      }));
    },
    addComment: (postId, text) => {
      if (!state.currentUserId || !text.trim()) return;
      const c: Comment = {
        id: "c_" + Math.random().toString(36).slice(2, 9),
        postId,
        authorId: state.currentUserId,
        text: text.trim(),
        createdAt: Date.now(),
      };
      setState((s) => ({ ...s, comments: [...s.comments, c] }));
      const post = state.posts.find((p) => p.id === postId);
      if (post && currentUser) {
        pushNotification({
          userId: post.authorId,
          kind: "comment",
          actorId: currentUser.id,
          text: `${currentUser.displayName} a commenté « ${post.title} »`,
          link: `/post/${post.id}`,
        });
      }
    },
    deletePost: (postId) =>
      setState((s) => ({
        ...s,
        posts: s.posts.filter((p) => p.id !== postId),
        comments: s.comments.filter((c) => c.postId !== postId),
      })),
    toggleHidePost: (postId) =>
      setState((s) => ({
        ...s,
        posts: s.posts.map((p) => (p.id === postId ? { ...p, hidden: !p.hidden } : p)),
      })),
    deleteArtist: (artistId) =>
      setState((s) => ({
        ...s,
        artists: s.artists.filter((a) => a.id !== artistId),
        posts: s.posts.filter((p) => p.authorId !== artistId),
        comments: s.comments.filter((c) => c.authorId !== artistId),
      })),
    updateProfile: (data) =>
      setState((s) => ({
        ...s,
        artists: s.artists.map((a) => (a.id === s.currentUserId ? { ...a, ...data } : a)),
      })),
    hasUnlocked: (postId) => {
      if (!state.currentUserId) return false;
      return (state.unlocks[state.currentUserId] ?? []).includes(postId);
    },
    purchaseUnlock: (postId, currency, amountInCurrency, method) => {
      if (!state.currentUserId) return false;
      const post = state.posts.find((p) => p.id === postId);
      if (!post || !post.premium || !post.priceEUR) return false;
      const userId = state.currentUserId;
      const tx: Transaction = {
        id: "t_" + Math.random().toString(36).slice(2, 9),
        kind: "unlock",
        postId,
        artistId: post.authorId,
        payerId: userId,
        amountEUR: post.priceEUR,
        currency,
        amountInCurrency,
        method,
        createdAt: Date.now(),
      };
      setState((s) => ({
        ...s,
        unlocks: {
          ...s.unlocks,
          [userId]: Array.from(new Set([...(s.unlocks[userId] ?? []), postId])),
        },
        wallets: {
          ...s.wallets,
          [post.authorId]: (s.wallets[post.authorId] ?? 0) + post.priceEUR!,
        },
        transactions: [tx, ...s.transactions],
      }));
      return true;
    },
    subscribePremium: (currency, amountInCurrency, method) => {
      if (!state.currentUserId) return false;
      const me = state.artists.find((a) => a.id === state.currentUserId);
      if (!me || me.role !== "slameur") return false;
      const tx: Transaction = {
        id: "t_" + Math.random().toString(36).slice(2, 9),
        kind: "subscription",
        payerId: me.id,
        amountEUR: 10,
        currency,
        amountInCurrency,
        method,
        createdAt: Date.now(),
      };
      setState((s) => ({
        ...s,
        artists: s.artists.map((a) =>
          a.id === me.id ? { ...a, isPremium: true, premiumSince: Date.now() } : a,
        ),
        platformWalletEUR: s.platformWalletEUR + 10,
        transactions: [tx, ...s.transactions],
      }));
      return true;
    },
    withdraw: (kind, amountEUR, currency, method) => {
      if (!state.currentUserId) return false;
      const me = state.artists.find((a) => a.id === state.currentUserId);
      if (!me) return false;
      if (amountEUR <= 0) return false;
      if (kind === "artist") {
        const bal = state.wallets[me.id] ?? 0;
        if (amountEUR > bal) return false;
        const tx: Transaction = {
          id: "t_" + Math.random().toString(36).slice(2, 9),
          kind: "withdraw",
          artistId: me.id,
          amountEUR,
          currency,
          amountInCurrency: 0,
          method,
          createdAt: Date.now(),
        };
        setState((s) => ({
          ...s,
          wallets: { ...s.wallets, [me.id]: (s.wallets[me.id] ?? 0) - amountEUR },
          transactions: [tx, ...s.transactions],
        }));
        return true;
      }
      // platform withdraw
      if (!me.isAdmin) return false;
      if (amountEUR > state.platformWalletEUR) return false;
      const tx: Transaction = {
        id: "t_" + Math.random().toString(36).slice(2, 9),
        kind: "withdraw",
        amountEUR,
        currency,
        amountInCurrency: 0,
        method,
        createdAt: Date.now(),
      };
      setState((s) => ({
        ...s,
        platformWalletEUR: s.platformWalletEUR - amountEUR,
        transactions: [tx, ...s.transactions],
      }));
      return true;
    },
    toggleFollow: (artistId) => {
      if (!state.currentUserId || state.currentUserId === artistId) return;
      const alreadyFollowing = (currentUser?.followedArtists ?? []).includes(artistId);
      if (!alreadyFollowing && currentUser) {
        pushNotification({
          userId: artistId,
          kind: "follow",
          actorId: currentUser.id,
          text: `${currentUser.displayName} s'est abonné·e à toi`,
          link: `/artists/${currentUser.id}`,
        });
      }
      setState((s) => ({
        ...s,
        artists: s.artists.map((a) => {
          if (a.id !== s.currentUserId) return a;
          const list = a.followedArtists ?? [];
          return {
            ...a,
            followedArtists: list.includes(artistId)
              ? list.filter((x) => x !== artistId)
              : [...list, artistId],
          };
        }),
      }));
    },
    toggleFavorite: (postId) => {
      if (!state.currentUserId) return;
      setState((s) => ({
        ...s,
        artists: s.artists.map((a) => {
          if (a.id !== s.currentUserId) return a;
          const list = a.favorites ?? [];
          return {
            ...a,
            favorites: list.includes(postId)
              ? list.filter((x) => x !== postId)
              : [...list, postId],
          };
        }),
      }));
    },
    setCurrency: (c) => setState((s) => ({ ...s, currency: c })),
    subscribePremiumFan: (currency, amountInCurrency, method) => {
      if (!state.currentUserId) return false;
      const me = state.artists.find((a) => a.id === state.currentUserId);
      if (!me || me.role !== "fan") return false;
      const tx: Transaction = {
        id: "t_" + Math.random().toString(36).slice(2, 9),
        kind: "subscription",
        payerId: me.id,
        amountEUR: 5,
        currency,
        amountInCurrency,
        method,
        createdAt: Date.now(),
      };
      setState((s) => ({
        ...s,
        artists: s.artists.map((a) =>
          a.id === me.id ? { ...a, isPremiumFan: true, premiumFanSince: Date.now() } : a,
        ),
        platformWalletEUR: s.platformWalletEUR + 5,
        transactions: [tx, ...s.transactions],
      }));
      return true;
    },
    setAvatarUrl: (dataUrl) => {
      if (!state.currentUserId) return;
      setState((s) => ({
        ...s,
        artists: s.artists.map((a) => (a.id === s.currentUserId ? { ...a, avatarUrl: dataUrl } : a)),
      }));
    },
    createEvent: (data) => {
      if (!state.currentUserId) return null;
      const me = state.artists.find((a) => a.id === state.currentUserId);
      if (!me || me.role === "fan") return null;
      const id = "ev_" + Math.random().toString(36).slice(2, 9);
      const ev: SlamEvent = { ...data, id, authorId: me.id, createdAt: Date.now() };
      setState((s) => ({ ...s, events: [ev, ...s.events] }));
      return id;
    },
    deleteEvent: (id) =>
      setState((s) => ({ ...s, events: s.events.filter((e) => e.id !== id) })),
    createAlbum: (data) => {
      if (!state.currentUserId) return null;
      const me = state.artists.find((a) => a.id === state.currentUserId);
      if (!me || me.role === "fan") return null;
      const id = "al_" + Math.random().toString(36).slice(2, 9);
      const al: ProAlbum = { ...data, id, authorId: me.id, createdAt: Date.now() };
      setState((s) => ({ ...s, albums: [al, ...s.albums] }));
      return id;
    },
    deleteAlbum: (id) =>
      setState((s) => ({ ...s, albums: s.albums.filter((a) => a.id !== id) })),
    purchaseAlbum: (albumId, currency, amountInCurrency, method) => {
      if (!state.currentUserId) return false;
      const album = state.albums.find((a) => a.id === albumId);
      if (!album) return false;
      const userId = state.currentUserId;
      const tx: Transaction = {
        id: "t_" + Math.random().toString(36).slice(2, 9),
        kind: "unlock",
        postId: albumId,
        artistId: album.authorId,
        payerId: userId,
        amountEUR: album.priceEUR,
        currency,
        amountInCurrency,
        method,
        createdAt: Date.now(),
      };
      setState((s) => ({
        ...s,
        unlocks: {
          ...s.unlocks,
          [userId]: Array.from(new Set([...(s.unlocks[userId] ?? []), albumId])),
        },
        wallets: {
          ...s.wallets,
          [album.authorId]: (s.wallets[album.authorId] ?? 0) + album.priceEUR,
        },
        transactions: [tx, ...s.transactions],
      }));
      return true;
    },

    // ---------------- Moderation ----------------
    reportContent: (targetType, targetId, reason, details) => {
      if (!state.currentUserId || !reason.trim()) return false;
      const r: Report = {
        id: mkId("r"),
        targetType,
        targetId,
        reporterId: state.currentUserId,
        reason: reason.trim(),
        details: details?.trim() || undefined,
        status: "pending",
        createdAt: Date.now(),
      };
      setState((s) => ({ ...s, reports: [r, ...s.reports] }));
      return true;
    },
    resolveReport: (id, status) =>
      setState((s) => ({
        ...s,
        reports: s.reports.map((r) => (r.id === id ? { ...r, status } : r)),
      })),
    toggleHideComment: (commentId) =>
      setState((s) => ({
        ...s,
        comments: s.comments.map((c) =>
          c.id === commentId ? { ...c, hidden: !c.hidden } : c,
        ),
      })),
    deleteComment: (commentId) =>
      setState((s) => ({ ...s, comments: s.comments.filter((c) => c.id !== commentId) })),
    toggleSuspendArtist: (artistId) => {
      const target = state.artists.find((a) => a.id === artistId);
      setState((s) => ({
        ...s,
        artists: s.artists.map((a) =>
          a.id === artistId ? { ...a, suspended: !a.suspended } : a,
        ),
      }));
      pushNotification({
        userId: artistId,
        kind: "moderation",
        text: target?.suspended
          ? "Ton compte a été réactivé par la modération."
          : "Ton compte a été suspendu par la modération.",
      });
    },

    // ---------------- Notifications ----------------
    myNotifications: state.notifications.filter((n) => n.userId === state.currentUserId),
    unreadNotifications: state.notifications.filter(
      (n) => n.userId === state.currentUserId && !n.read,
    ).length,
    markNotificationRead: (id) =>
      setState((s) => ({
        ...s,
        notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
      })),
    markAllNotificationsRead: () =>
      setState((s) => ({
        ...s,
        notifications: s.notifications.map((n) =>
          n.userId === s.currentUserId ? { ...n, read: true } : n,
        ),
      })),

    // ---------------- Messaging ----------------
    sendMessage: (toUserId, text) => {
      if (!state.currentUserId || !text.trim() || toUserId === state.currentUserId) return false;
      if (currentUser?.suspended) return false;
      const m: DirectMessage = {
        id: mkId("m"),
        from: state.currentUserId,
        to: toUserId,
        text: text.trim().slice(0, 2000),
        createdAt: Date.now(),
      };
      setState((s) => ({ ...s, messages: [...s.messages, m] }));
      pushNotification({
        userId: toUserId,
        kind: "message",
        actorId: state.currentUserId,
        text: `${currentUser?.displayName ?? "Quelqu'un"} t'a envoyé un message`,
        link: `/messages?u=${state.currentUserId}`,
      });
      return true;
    },
    markThreadRead: (otherUserId) =>
      setState((s) => ({
        ...s,
        messages: s.messages.map((m) =>
          m.to === s.currentUserId && m.from === otherUserId && !m.readAt
            ? { ...m, readAt: Date.now() }
            : m,
        ),
      })),
    unreadMessages: state.messages.filter(
      (m) => m.to === state.currentUserId && !m.readAt,
    ).length,

    // ---------------- Fan clubs ----------------
    createFanClub: ({ name, description, bannerUrl, priceEUR }) => {
      const me = currentUser;
      if (!me || me.role === "fan") return null;
      const id = mkId("fc");
      const club: FanClub = {
        id,
        ownerId: me.id,
        name: name.trim(),
        description: description.trim(),
        bannerUrl,
        priceEUR: Math.max(0, Math.min(99, priceEUR)),
        members: [],
        createdAt: Date.now(),
      };
      setState((s) => ({ ...s, fanClubs: [club, ...s.fanClubs] }));
      return id;
    },
    deleteFanClub: (id) =>
      setState((s) => ({
        ...s,
        fanClubs: s.fanClubs.filter((c) => c.id !== id),
        fanClubPosts: s.fanClubPosts.filter((p) => p.clubId !== id),
      })),
    joinFanClub: (id) => {
      const me = currentUser;
      const club = state.fanClubs.find((c) => c.id === id);
      if (!me || !club || club.members.includes(me.id)) return false;
      setState((s) => ({
        ...s,
        fanClubs: s.fanClubs.map((c) =>
          c.id === id ? { ...c, members: [...c.members, me.id] } : c,
        ),
        wallets: club.priceEUR
          ? { ...s.wallets, [club.ownerId]: (s.wallets[club.ownerId] ?? 0) + club.priceEUR }
          : s.wallets,
      }));
      pushNotification({
        userId: club.ownerId,
        kind: "fanclub",
        actorId: me.id,
        text: `${me.displayName} a rejoint ${club.name}`,
        link: `/fanclubs/${club.id}`,
      });
      return true;
    },
    leaveFanClub: (id) =>
      setState((s) => ({
        ...s,
        fanClubs: s.fanClubs.map((c) =>
          c.id === id ? { ...c, members: c.members.filter((m) => m !== s.currentUserId) } : c,
        ),
      })),
    postToFanClub: (clubId, text) => {
      const me = currentUser;
      const club = state.fanClubs.find((c) => c.id === clubId);
      if (!me || !club || !text.trim()) return;
      const isMember = club.ownerId === me.id || club.members.includes(me.id);
      if (!isMember) return;
      const p: FanClubPost = {
        id: mkId("fcp"),
        clubId,
        authorId: me.id,
        text: text.trim(),
        createdAt: Date.now(),
      };
      setState((s) => ({ ...s, fanClubPosts: [...s.fanClubPosts, p] }));
    },
    isClubMember: (clubId) => {
      const club = state.fanClubs.find((c) => c.id === clubId);
      if (!club || !state.currentUserId) return false;
      return club.ownerId === state.currentUserId || club.members.includes(state.currentUserId);
    },

    // ---------------- Books (PDF) ----------------
    createBook: (data) => {
      if (!state.currentUserId) return null;
      const id = mkId("bk");
      const book: ProBook = { ...data, id, authorId: state.currentUserId, createdAt: Date.now() };
      setState((s) => ({ ...s, books: [book, ...s.books] }));
      return id;
    },
    deleteBook: (id) => setState((s) => ({ ...s, books: s.books.filter((b) => b.id !== id) })),
    purchaseBook: (bookId, currency, amountInCurrency, method) => {
      if (!state.currentUserId) return false;
      const book = state.books.find((b) => b.id === bookId);
      if (!book) return false;
      const userId = state.currentUserId;
      const tx: Transaction = {
        id: mkId("t"),
        kind: "unlock",
        postId: bookId,
        artistId: book.authorId,
        payerId: userId,
        amountEUR: book.priceEUR,
        currency,
        amountInCurrency,
        method,
        createdAt: Date.now(),
      };
      setState((s) => ({
        ...s,
        unlocks: {
          ...s.unlocks,
          [userId]: Array.from(new Set([...(s.unlocks[userId] ?? []), bookId])),
        },
        wallets: {
          ...s.wallets,
          [book.authorId]: (s.wallets[book.authorId] ?? 0) + book.priceEUR,
        },
        transactions: [tx, ...s.transactions],
      }));
      return true;
    },
  };

  return <SlamCtx.Provider value={ctx}>{children}</SlamCtx.Provider>;
}

export function useSlam() {
  const c = useContext(SlamCtx);
  if (!c) throw new Error("useSlam must be used within SlamProvider");
  return c;
}

export function formatTime(ts: number) {
  const diff = Date.now() - ts;
  const m = Math.floor(diff / 60000);
  if (m < 1) return "à l'instant";
  if (m < 60) return `il y a ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `il y a ${h} h`;
  const d = Math.floor(h / 24);
  return `il y a ${d} j`;
}