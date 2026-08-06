import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export const LOCALES = ["fr", "en", "es", "ar"] as const;
export type Locale = (typeof LOCALES)[number];

export const LOCALE_LABEL: Record<Locale, string> = {
  fr: "Français",
  en: "English",
  es: "Español",
  ar: "العربية",
};

export const LOCALE_FLAG: Record<Locale, string> = {
  fr: "🇫🇷",
  en: "🇬🇧",
  es: "🇪🇸",
  ar: "🇸🇦",
};

/** Keys are the French source strings used across the shell UI. */
type Dict = Record<string, string>;

const EN: Dict = {
  "Scène": "Stage",
  "Artistes": "Artists",
  "Réels": "Reels",
  "Atelier": "Studio",
  "Académie": "Academy",
  "Événements": "Events",
  "Fan-clubs": "Fan clubs",
  "Pro": "Pro",
  "Pro — Albums": "Pro — Albums",
  "Gains": "Earnings",
  "Mes gains": "My earnings",
  "Messages": "Messages",
  "Premium": "Premium",
  "Publier": "Publish",
  "Admin": "Admin",
  "Mon espace": "My space",
  "Connexion": "Sign in",
  "Déconnexion": "Sign out",
  "Devise": "Currency",
  "Langue": "Language",
  "Menu": "Menu",
  "Basculer le thème": "Toggle theme",
  "Essai": "Trial",
  "Prof IA, dico, correcteur": "AI coach, dictionary, spell-check",
};

const ES: Dict = {
  "Scène": "Escena",
  "Artistes": "Artistas",
  "Réels": "Reels",
  "Atelier": "Taller",
  "Académie": "Academia",
  "Événements": "Eventos",
  "Fan-clubs": "Clubes de fans",
  "Pro": "Pro",
  "Pro — Albums": "Pro — Álbumes",
  "Gains": "Ingresos",
  "Mes gains": "Mis ingresos",
  "Messages": "Mensajes",
  "Premium": "Premium",
  "Publier": "Publicar",
  "Admin": "Admin",
  "Mon espace": "Mi espacio",
  "Connexion": "Iniciar sesión",
  "Déconnexion": "Cerrar sesión",
  "Devise": "Moneda",
  "Langue": "Idioma",
  "Menu": "Menú",
  "Basculer le thème": "Cambiar tema",
  "Essai": "Prueba",
  "Prof IA, dico, correcteur": "Profe IA, diccionario, corrector",
};

const AR: Dict = {
  "Scène": "المسرح",
  "Artistes": "الفنانون",
  "Réels": "ريلز",
  "Atelier": "الورشة",
  "Académie": "الأكاديمية",
  "Événements": "الفعاليات",
  "Fan-clubs": "نوادي المعجبين",
  "Pro": "احترافي",
  "Pro — Albums": "احترافي — ألبومات",
  "Gains": "الأرباح",
  "Mes gains": "أرباحي",
  "Messages": "الرسائل",
  "Premium": "بريميوم",
  "Publier": "نشر",
  "Admin": "الإدارة",
  "Mon espace": "مساحتي",
  "Connexion": "تسجيل الدخول",
  "Déconnexion": "تسجيل الخروج",
  "Devise": "العملة",
  "Langue": "اللغة",
  "Menu": "القائمة",
  "Basculer le thème": "تبديل المظهر",
  "Essai": "تجربة",
  "Prof IA, dico, correcteur": "مدرّب ذكي، قاموس، مصحّح",
};

const DICTS: Record<Locale, Dict> = { fr: {}, en: EN, es: ES, ar: AR };

const STORAGE_KEY = "verslam:locale";

interface I18nCtx {
  locale: Locale;
  setLocale: (l: Locale) => void;
  /** Translate a French source string; falls back to the source itself. */
  t: (fr: string) => string;
}

const Ctx = createContext<I18nCtx | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  // Always start on "fr" so SSR output matches the first client render.
  const [locale, setLocaleState] = useState<Locale>("fr");

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY) as Locale | null;
    if (saved && (LOCALES as readonly string[]).includes(saved)) setLocaleState(saved);
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
  }, [locale]);

  const setLocale = (l: Locale) => {
    setLocaleState(l);
    try {
      localStorage.setItem(STORAGE_KEY, l);
    } catch {
      /* ignore */
    }
  };

  const t = (fr: string) => DICTS[locale][fr] ?? fr;

  return <Ctx.Provider value={{ locale, setLocale, t }}>{children}</Ctx.Provider>;
}

export function useI18n(): I18nCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useI18n must be used inside <I18nProvider>");
  return ctx;
}
