/** Traduit les erreurs d'authentification en messages clairs et actionnables. */
export function frenchAuthError(raw: unknown): string {
  const msg = (raw instanceof Error ? raw.message : String(raw ?? "")).toLowerCase();

  if (!msg) return "Une erreur est survenue. Réessaie dans un instant.";
  if (msg.includes("invalid login credentials"))
    return "Email ou mot de passe incorrect.";
  if (msg.includes("email not confirmed"))
    return "Ton email n'est pas encore confirmé. Vérifie ta boîte de réception.";
  if (msg.includes("user already registered") || msg.includes("already been registered"))
    return "Un compte existe déjà avec cet email. Connecte-toi plutôt.";
  if (msg.includes("weak") || msg.includes("pwned"))
    return "Ce mot de passe est trop courant. Choisis-en un plus original (lettres, chiffres et symboles).";
  if (msg.includes("password should be at least") || msg.includes("password should contain"))
    return "Mot de passe trop faible : 8 caractères minimum, avec chiffres et lettres.";
  if (msg.includes("unable to validate email") || msg.includes("invalid email"))
    return "Cette adresse email n'est pas valide.";
  if (msg.includes("rate limit") || msg.includes("too many"))
    return "Trop de tentatives. Patiente une minute avant de réessayer.";
  if (msg.includes("database error"))
    return "Le service est momentanément indisponible. Réessaie dans quelques secondes.";
  if (msg.includes("signups not allowed") || msg.includes("signup is disabled"))
    return "Les inscriptions sont temporairement fermées.";
  if (msg.includes("failed to fetch") || msg.includes("network"))
    return "Connexion internet instable. Vérifie ton réseau et réessaie.";
  if (msg.includes("provider is not enabled") || msg.includes("unsupported provider"))
    return "Cette méthode de connexion n'est pas disponible pour le moment.";
  return raw instanceof Error ? raw.message : String(raw);
}

/** Validation locale avant appel réseau : évite les allers-retours inutiles. */
export function validateCredentials(email: string, password: string): string | null {
  const e = email.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)) return "Entre une adresse email valide.";
  if (password.length < 8) return "Le mot de passe doit contenir au moins 8 caractères.";
  return null;
}

export const normalizeEmail = (email: string) => email.trim().toLowerCase();
