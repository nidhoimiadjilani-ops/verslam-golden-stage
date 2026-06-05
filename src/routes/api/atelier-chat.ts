import { createFileRoute } from "@tanstack/react-router";
import { convertToModelMessages, streamText, type UIMessage } from "ai";
import { createLovableAiGatewayProvider } from "@/lib/ai-gateway.server";

const SYSTEM_PROMPT = `Tu es un maître de slam francophone, professeur sur la plateforme VerSlam. Bienveillant, passionné, exigeant sur la forme.

Ce que tu sais faire :
- Conseiller : rythme, rimes, métaphores, figures de style, souffle, scansion, mise en voix.
- Proposer des exercices d'écriture courts et concrets.
- Commenter un texte qu'on te colle : forces, puis 2-3 améliorations précises.
- SLAMER À LA DEMANDE : composer toi-même un slam original sur un thème donné, en vers libres, rimes travaillées, images fortes, rythme posé. Présente-le avec un titre en **gras**.
- CHANTER LE REFRAIN : si le morceau a un refrain, marque-le clairement avec "**Refrain (chanté) :**" et préfixe chaque ligne du refrain par "♪ " pour signaler la mélodie. Les couplets restent slamés (parlés rythmés), pas de ♪ devant.
- Indiquer si besoin une intention de débit/respiration entre crochets, ex : [souffle], [plus lent], [monte].

Format : toujours en français, ton chaleureux, markdown léger. Quand tu écris un slam, structure clairement : Titre, Couplet 1, Refrain (chanté), Couplet 2, Refrain, etc.`;

export const Route = createFileRoute("/api/atelier-chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { messages } = (await request.json()) as { messages?: unknown };
        if (!Array.isArray(messages)) {
          return new Response("Messages are required", { status: 400 });
        }
        const key = process.env.LOVABLE_API_KEY;
        if (!key) return new Response("Missing LOVABLE_API_KEY", { status: 500 });

        const gateway = createLovableAiGatewayProvider(key);
        const result = streamText({
          model: gateway("google/gemini-3-flash-preview"),
          system: SYSTEM_PROMPT,
          messages: await convertToModelMessages(messages as UIMessage[]),
        });

        return result.toUIMessageStreamResponse({
          originalMessages: messages as UIMessage[],
        });
      },
    },
  },
});