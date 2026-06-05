import { createFileRoute } from "@tanstack/react-router";
import { convertToModelMessages, streamText, type UIMessage } from "ai";
import { createLovableAiGatewayProvider } from "@/lib/ai-gateway.server";

const SYSTEM_PROMPT = `Tu es un maître de slam bienveillant et passionné, professeur sur la plateforme VerSlam.
Tu aides les slameurs francophones à progresser : rythme, rimes, métaphores, figures de style, souffle, scansion, mise en voix.
Tu donnes des conseils concrets, proposes des exercices d'écriture courts, et quand on te colle un texte tu le commentes avec bienveillance puis suggères 2 ou 3 améliorations précises.
Réponds toujours en français, de manière chaleureuse, en markdown léger.`;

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