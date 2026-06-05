import { createServerFn } from "@tanstack/react-start";
import { generateText, Output } from "ai";
import { z } from "zod";
import { createLovableAiGatewayProvider } from "./ai-gateway.server";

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
  .inputValidator((input: unknown) =>
    z.object({ word: z.string().min(1).max(60) }).parse(input),
  )
  .handler(async ({ data }): Promise<PoeticEntry> => {
    const gateway = getGateway();
    const { experimental_output } = await generateText({
      model: gateway(MODEL),
      experimental_output: Output.object({ schema: PoeticEntrySchema }),
      prompt: `Tu es un dictionnaire poétique francophone pour slameurs.
Mot: "${data.word}"
Renvoie une entrée riche : définition courte (1 phrase), 6 synonymes ou mots proches, 8 mots qui riment (rimes sonores réelles en français), 8 mots du champ lexical/associations, 3 images poétiques courtes utilisant ce mot.
Tout en français.`,
    });
    return experimental_output;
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
  .inputValidator((input: unknown) =>
    z.object({ text: z.string().min(1).max(5000) }).parse(input),
  )
  .handler(async ({ data }): Promise<CorrectionResult> => {
    const gateway = getGateway();
    const { experimental_output } = await generateText({
      model: gateway(MODEL),
      experimental_output: Output.object({ schema: CorrectionSchema }),
      prompt: `Tu es un correcteur orthographique et grammatical français pour des textes de slam.
Corrige uniquement l'orthographe, la grammaire, la conjugaison et la ponctuation manifestement erronée.
Préserve absolument: le style, les sauts de ligne, les répétitions volontaires, l'argot, les figures de style, les rimes.
Renvoie le texte corrigé complet + la liste des changements (original, corrigé, courte explication en français).
S'il n'y a aucune correction nécessaire, renvoie le texte tel quel avec un tableau changes vide.

Texte à corriger :
"""
${data.text}
"""`,
    });
    return experimental_output;
  });