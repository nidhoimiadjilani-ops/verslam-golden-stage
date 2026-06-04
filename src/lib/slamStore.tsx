import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type MediaType = "text" | "audio" | "video";

export interface Artist {
  id: string;
  username: string;
  email: string;
  password: string;
  displayName: string;
  bio: string;
  avatar: string;
  isAdmin?: boolean;
}

export interface Comment {
  id: string;
  postId: string;
  authorId: string;
  text: string;
  createdAt: number;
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
}

interface State {
  artists: Artist[];
  posts: Post[];
  comments: Comment[];
  currentUserId: string | null;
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
  },
  {
    id: "u_lila",
    username: "lila.verbe",
    email: "lila@verslam.app",
    password: "lila",
    displayName: "Lila Verbe",
    bio: "Slameuse parisienne. Mots qui mordent, voix qui caresse.",
    avatar: "🌙",
  },
  {
    id: "u_kael",
    username: "kael.echo",
    email: "kael@verslam.app",
    password: "kael",
    displayName: "Kaël Écho",
    bio: "Spoken word, jazz et béton armé.",
    avatar: "🔥",
  },
  {
    id: "u_nour",
    username: "nour.flux",
    email: "nour@verslam.app",
    password: "nour",
    displayName: "Nour Flux",
    bio: "Poésie liquide. Chaque mot, une vague.",
    avatar: "🌊",
  },
];

const seedPosts: Post[] = [
  {
    id: "p1",
    authorId: "u_lila",
    title: "Bitume & étoiles",
    type: "text",
    content:
      "Sur le bitume mouillé je compte les étoiles tombées,\nchaque réverbère un poème, chaque passant une virgule.\nLa ville respire en alexandrins cassés,\net moi je slamme entre deux feux rouges.",
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 2,
    likes: ["u_kael", "u_nour"],
  },
  {
    id: "p2",
    authorId: "u_kael",
    title: "Respire (live au Sax)",
    type: "audio",
    content: "https://cdn.pixabay.com/download/audio/2022/03/15/audio_1a86fda6c0.mp3",
    createdAt: Date.now() - 1000 * 60 * 60 * 24,
    likes: ["u_lila"],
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
];

const seedComments: Comment[] = [
  { id: "c1", postId: "p1", authorId: "u_kael", text: "Ce passage sur les feux rouges 🔥", createdAt: Date.now() - 3600_000 },
  { id: "c2", postId: "p3", authorId: "u_lila", text: "L'image finale me hante.", createdAt: Date.now() - 1800_000 },
];

const defaultState: State = {
  artists: seedArtists,
  posts: seedPosts,
  comments: seedComments,
  currentUserId: null,
};

function load(): State {
  if (typeof window === "undefined") return defaultState;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultState;
    return { ...defaultState, ...JSON.parse(raw) };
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
  signup: (data: { username: string; email: string; password: string; displayName: string }) => string | null;
  login: (email: string, password: string) => string | null;
  logout: () => void;
  createPost: (data: { title: string; type: MediaType; content: string }) => string | null;
  toggleLike: (postId: string) => void;
  addComment: (postId: string, text: string) => void;
  deletePost: (postId: string) => void;
  toggleHidePost: (postId: string) => void;
  deleteArtist: (artistId: string) => void;
  updateProfile: (data: Partial<Pick<Artist, "displayName" | "bio" | "avatar">>) => void;
  theme: "light" | "dark";
  toggleTheme: () => void;
}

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

  const ctx: Ctx = {
    state,
    currentUser,
    theme,
    toggleTheme: () => setTheme((t) => (t === "dark" ? "light" : "dark")),
    signup: ({ username, email, password, displayName }) => {
      if (state.artists.some((a) => a.email === email)) return null;
      const id = "u_" + Math.random().toString(36).slice(2, 9);
      const avatars = ["✨", "🎙️", "🌌", "⚡", "🪐", "🕊️", "🎭", "💎"];
      const newArtist: Artist = {
        id,
        username,
        email,
        password,
        displayName,
        bio: "Nouveau·elle slameur·euse sur VerSlam.",
        avatar: avatars[Math.floor(Math.random() * avatars.length)],
      };
      setState((s) => ({ ...s, artists: [...s.artists, newArtist], currentUserId: id }));
      return id;
    },
    login: (email, password) => {
      const a = state.artists.find((x) => x.email === email && x.password === password);
      if (!a) return null;
      setState((s) => ({ ...s, currentUserId: a.id }));
      return a.id;
    },
    logout: () => setState((s) => ({ ...s, currentUserId: null })),
    createPost: ({ title, type, content }) => {
      if (!state.currentUserId) return null;
      const id = "p_" + Math.random().toString(36).slice(2, 9);
      const post: Post = {
        id,
        authorId: state.currentUserId,
        title,
        type,
        content,
        createdAt: Date.now(),
        likes: [],
      };
      setState((s) => ({ ...s, posts: [post, ...s.posts] }));
      return id;
    },
    toggleLike: (postId) => {
      if (!state.currentUserId) return;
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