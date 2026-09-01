import { createServerFn } from "@tanstack/react-start";
import { generateText, Output } from "ai";
import { z } from "zod";
import { createLovableAiGatewayProvider } from "./ai-gateway.server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const MODEL = "google/gemini-3-flash-preview";

function getGateway() {
  const key = process.env.LOVABLE_API_KEY;
  if (!key) throw new Error("LOVABLE_API_KEY manquant côté serveur");
  return createLovableAiGatewayProvider(key);
}

const PoeticEntrySchema = z.object({
  word: z.string(),
  definition: z.string(),
  synonyms: z.array(z.string()),
  rhymes: z.array(z.string()),
  lexicalField: z.array(z.string()),
  poeticImages: z.array(z.string()),
});

export type PoeticEntry = z.infer<typeof PoeticEntrySchema>;

export const getPoeticEntry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ word: z.string().min(1).max(60) }).parse(input),
  )
  .handler(async ({ data }): Promise<PoeticEntry> => {
    const gateway = getGateway();
    const { output } = await generateText({
      model: gateway(MODEL),
      output: Output.object({ schema: PoeticEntrySchema }),
      prompt: `Tu es un dictionnaire poétique francophone EXPERT pour slameurs et rappeurs.
Mot ou expression demandé : "${data.word}"

Renvoie une entrée riche, précise et exploitable EN SCÈNE :
- "word" : le mot/expression tel quel (corrige juste la casse).
- "definition" : 1 à 2 phrases claires, registre courant + nuance poétique si pertinent.
- "synonyms" : 8 synonymes ou quasi-synonymes français réellement utilisés (variés, du soutenu au familier, sans doublons).
- "rhymes" : 10 mots français qui riment VRAIMENT à l'oreille (rimes en finale sonore identique, pas juste graphique). Mélange rimes riches et suffisantes. Pas de mots inventés.
- "lexicalField" : 10 mots/expressions du champ lexical et des associations sensorielles.
- "poeticImages" : 3 images/métaphores courtes (max 12 mots), prêtes à être posées dans un slam, utilisant le mot.

Réponds uniquement en français. Si le mot est une expression, traite-la globalement.`,
    });
    return output;
  });

const CorrectionSchema = z.object({
  correctedText: z.string(),
  changes: z.array(
    z.object({
      original: z.string(),
      corrected: z.string(),
      explanation: z.string(),
    }),
  ),
});

export type CorrectionResult = z.infer<typeof CorrectionSchema>;

export const correctText = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ text: z.string().min(1).max(5000) }).parse(input),
  )
  .handler(async ({ data }): Promise<CorrectionResult> => {
    const gateway = getGateway();
    const { output } = await generateText({
      model: gateway(MODEL),
      output: Output.object({ schema: CorrectionSchema }),
      prompt: `Tu es un correcteur orthographique, grammatical et typographique français de niveau professionnel, SPÉCIALISÉ pour le slam, le rap et la poésie orale.

Règles strictes :
1. Corrige : orthographe, accords, conjugaison, homophones (a/à, ou/où, ces/ses, sa/ça, son/sont, on/ont, ce/se, là/la, c'est/s'est/ces, leur/leurs), ponctuation manifestement fautive, majuscules en début de vers si l'auteur les utilise déjà, espaces avant ; : ! ? (espace insécable typographique française).
2. PRÉSERVE ABSOLUMENT : sauts de ligne et structure en vers, répétitions volontaires, argot, verlan, anglicismes assumés, élisions ("j'suis", "t'es", "ça va", "p'tit"), apocopes, figures de style, rimes, allitérations, ponctuation expressive (… !! ?!), majuscules d'insistance.
3. NE REFORMULE PAS, ne change pas le vocabulaire, ne "corrige" pas le style ni le registre.
4. Pour chaque correction, donne une explication TRÈS courte en français (max 12 mots).
5. Si rien à corriger : renvoie le texte tel quel et "changes" = [].
6. "correctedText" doit contenir le texte complet corrigé, avec exactement les mêmes sauts de ligne que l'original.

Texte à corriger :
"""
${data.text}
"""`,
    });
    return output;
  });

/* ---------------- Compositeur de slam ---------------- */

const SlamCompositionSchema = z.object({
  title: z.string(),
  verses: z.array(z.string()).min(1),
  refrain: z.string(),
  hasRefrain: z.boolean(),
  notes: z.string(),
});

export type SlamComposition = z.infer<typeof SlamCompositionSchema>;

export const composeSlam = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        theme: z.string().min(1).max(200),
        mood: z.string().max(60).optional(),
        withRefrain: z.boolean().default(true),
      })
      .parse(input),
  )
  .handler(async ({ data }): Promise<SlamComposition> => {
    const gateway = getGateway();
    const { output } = await generateText({
      model: gateway(MODEL),
      output: Output.object({ schema: SlamCompositionSchema }),
      prompt: `Tu es un slameur francophone reconnu, à la croisée de Grand Corps Malade, Abd al Malik et Gaël Faye.
Compose un slam original en français sur le thème : "${data.theme}".
Ambiance / ton : ${data.mood || "libre, sincère, urbain"}.
${data.withRefrain ? "AVEC un refrain CHANTÉ (mélodique, court, mémorisable, qui revient entre les couplets)." : "SANS refrain : uniquement des couplets parlés."}

Format attendu :
- "title" : titre court et fort.
- "verses" : 3 couplets de 6 à 10 vers chacun, vers courts à moyens, rimes travaillées (riches ou suffisantes), allitérations, images poétiques fortes, rythme slamé.
- "refrain" : ${data.withRefrain ? "2 à 4 vers chantés, simples et accrocheurs, à répéter entre les couplets. Marque la mélodie en ajoutant '♪ ' au début de chaque ligne du refrain." : "chaîne vide \"\""}.
- "hasRefrain" : ${data.withRefrain ? "true" : "false"}.
- "notes" : 1 à 2 phrases d'intention (rythme, débit, respirations, où poser la voix).

Tout en français. Évite les clichés. Sois sincère et incarné.`,
    });
    return output;
  });