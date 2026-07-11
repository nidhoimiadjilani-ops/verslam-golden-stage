import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const Schema = z.object({
  text: z.string().min(1).max(2000),
  voiceId: z.string().min(1).max(64).default("JBFqnCBsd6RMkjVDRZzb"),
  mode: z.enum(["slam", "chant"]).default("slam"),
});

export const Route = createFileRoute("/api/tts")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const apiKey = process.env.ELEVENLABS_API_KEY;
        if (!apiKey) return new Response("ElevenLabs not connected", { status: 500 });

        let body: unknown;
        try { body = await request.json(); } catch { return new Response("Bad JSON", { status: 400 }); }
        const parsed = Schema.safeParse(body);
        if (!parsed.success) return new Response("Invalid input", { status: 400 });
        const { text, voiceId, mode } = parsed.data;

        const isChant = mode === "chant";
        // Multilingual v2 respects punctuation-based pauses ("…", "—") and
        // produces a more musical, sustained tone for chanted refrains.
        const model_id = isChant ? "eleven_multilingual_v2" : "eleven_multilingual_v2";
        const voice_settings = isChant
          // Chant: softer stability + higher style = more melodic, sustained
          // vowels; slower speed = natural sung breath.
          ? { stability: 0.35, similarity_boost: 0.85, style: 0.75, use_speaker_boost: true, speed: 0.9 }
          // Slam: slightly expressive, honors ellipses and dashes for silences.
          : { stability: 0.45, similarity_boost: 0.8, style: 0.55, use_speaker_boost: true, speed: 0.95 };

        const upstream = await fetch(
          `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/stream?output_format=mp3_44100_128`,
          {
            method: "POST",
            headers: {
              "xi-api-key": apiKey,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ text, model_id, voice_settings }),
          },
        );
        if (!upstream.ok || !upstream.body) {
          const err = await upstream.text();
          return new Response(err || "TTS failed", { status: upstream.status || 502 });
        }
        return new Response(upstream.body, {
          status: 200,
          headers: {
            "Content-Type": "audio/mpeg",
            "Cache-Control": "no-store",
          },
        });
      },
    },
  },
});