import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import {
  ENGINES, DEFAULT_ORDER, markFailure, markSuccess, isCoolingDown, healthSnapshot,
} from "@/lib/tts/engines.server";

const Schema = z.object({
  text: z.string().min(1).max(2000),
  voiceId: z.string().min(1).max(64).optional(),
  mode: z.enum(["slam", "chant"]).default("slam"),
  /** Admin settings, forwarded by the client ttsService. */
  primary: z.string().min(1).max(32).default("elevenlabs"),
  fallback: z.boolean().default(true),
  timeoutMs: z.number().int().min(1000).max(60000).default(8000),
});

export const Route = createFileRoute("/api/tts")({
  server: {
    handlers: {
      GET: async () =>
        new Response(JSON.stringify({ engines: Object.keys(ENGINES), health: healthSnapshot() }), {
          headers: { "Content-Type": "application/json" },
        }),
      POST: async ({ request }) => {
        let body: unknown;
        try { body = await request.json(); } catch { return new Response("Bad JSON", { status: 400 }); }
        const parsed = Schema.safeParse(body);
        if (!parsed.success) return new Response("Invalid input", { status: 400 });
        const { text, voiceId, mode, primary, fallback, timeoutMs } = parsed.data;

        // Order: chosen primary first, then the rest (only if fallback is on).
        const order = fallback
          ? [primary, ...DEFAULT_ORDER.filter((id) => id !== primary)]
          : [primary];

        // Engines cooling down are tried last, so recovery happens automatically
        // once the cooldown expires — the primary comes back on its own.
        const candidates = [
          ...order.filter((id) => ENGINES[id] && !isCoolingDown(id)),
          ...order.filter((id) => ENGINES[id] && isCoolingDown(id)),
        ];

        const errors: string[] = [];
        for (const id of candidates) {
          const engine = ENGINES[id];
          if (!engine.isConfigured()) { errors.push(`${id}: not configured`); continue; }
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), timeoutMs);
          try {
            const upstream = await engine.synthesize({ text, mode, voiceId }, ctrl.signal);
            clearTimeout(timer);
            markSuccess(id);
            console.log(`[tts] engine=${id} mode=${mode} chars=${text.length} ok`);
            return new Response(upstream.body, {
              status: 200,
              headers: {
                "Content-Type": "audio/mpeg",
                "Cache-Control": "no-store",
                "X-TTS-Engine": id,
                "X-TTS-Fallback": id === primary ? "0" : "1",
              },
            });
          } catch (err) {
            clearTimeout(timer);
            const reason = err instanceof Error ? err.message : String(err);
            markFailure(id, reason);
            errors.push(`${id}: ${reason}`);
            console.warn(`[tts] engine=${id} failed -> ${reason}`);
          }
        }

        console.error(`[tts] all engines failed: ${errors.join(" | ")}`);
        // 503 + header: the client silently falls back to browser speech,
        // the listener never sees an error.
        return new Response(JSON.stringify({ errors }), {
          status: 503,
          headers: { "Content-Type": "application/json", "X-TTS-Engine": "none" },
        });
      },
    },
  },
});
