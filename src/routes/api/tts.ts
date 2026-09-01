import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { requireAuthenticatedUser } from "@/lib/require-auth.server";

const Schema = z.object({
  text: z.string().min(1).max(2000),
  voiceId: z.string().min(1).max(64).optional(),
  mode: z.enum(["slam", "chant"]).default("slam"),
});

const SLAM_VOICE = "JBFqnCBsd6RMkjVDRZzb"; // George
const CHANT_VOICE = "pFZP5JQG7iQjIQuC4Bku"; // Lily

export const Route = createFileRoute("/api/tts")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const auth = await requireAuthenticatedUser(request);
        if (auth instanceof Response) return auth;

        let body: unknown;
        try { body = await request.json(); } catch { return new Response("Bad JSON", { status: 400 }); }
        const parsed = Schema.safeParse(body);
        if (!parsed.success) return new Response("Invalid input", { status: 400 });
        const { text, voiceId, mode } = parsed.data;

        const apiKey = process.env['ELEVENLABS_API_KEY'];
        if (!apiKey) return new Response("TTS unavailable", { status: 503 });

        const isChant = mode === "chant";
        const voice = voiceId || (isChant ? CHANT_VOICE : SLAM_VOICE);
        const voice_settings = isChant
          ? { stability: 0.35, similarity_boost: 0.85, style: 0.75, use_speaker_boost: true, speed: 0.9 }
          : { stability: 0.45, similarity_boost: 0.8, style: 0.55, use_speaker_boost: true, speed: 0.95 };

        const upstream = await fetch(
          `https://api.elevenlabs.io/v1/text-to-speech/${voice}/stream?output_format=mp3_44100_128`,
          {
            method: "POST",
            headers: { "xi-api-key": apiKey, "Content-Type": "application/json" },
            body: JSON.stringify({ text, model_id: "eleven_multilingual_v2", voice_settings }),
          },
        );
        if (!upstream.ok || !upstream.body) {
          const detail = await upstream.text().catch(() => "");
          console.error(`[tts] ElevenLabs ${upstream.status}: ${detail.slice(0, 300)}`);
          return new Response("TTS failed", { status: 503 });
        }
        return new Response(upstream.body, {
          status: 200,
          headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" },
        });
      },
    },
  },
});
