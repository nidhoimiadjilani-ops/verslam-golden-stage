// Centralized TTS engine registry (server side).
// Adding a new engine = adding one entry to ENGINES. Nothing else changes.

export type TtsMode = "slam" | "chant";

export interface TtsRequest {
  text: string;
  mode: TtsMode;
  /** ElevenLabs voice id, when the caller pinned one. */
  voiceId?: string;
}

export interface TtsEngine {
  id: string;
  label: string;
  /** Returns an mp3 stream/response or throws. */
  synthesize: (req: TtsRequest, signal: AbortSignal) => Promise<Response>;
  isConfigured: () => boolean;
}

const ELEVEN_SLAM = "JBFqnCBsd6RMkjVDRZzb"; // George
const ELEVEN_CHANT = "pFZP5JQG7iQjIQuC4Bku"; // Lily

const KOKORO_BASE =
  process.env.KOKORO_BASE_URL ??
  "https://kokoro-fastapi-cpu-production-01cd.up.railway.app";

export const ENGINES: Record<string, TtsEngine> = {
  elevenlabs: {
    id: "elevenlabs",
    label: "ElevenLabs",
    isConfigured: () => Boolean(process.env.ELEVENLABS_API_KEY),
    synthesize: async ({ text, mode, voiceId }, signal) => {
      const apiKey = process.env.ELEVENLABS_API_KEY;
      if (!apiKey) throw new Error("ElevenLabs not configured");
      const isChant = mode === "chant";
      const voice = voiceId || (isChant ? ELEVEN_CHANT : ELEVEN_SLAM);
      const voice_settings = isChant
        ? { stability: 0.35, similarity_boost: 0.85, style: 0.75, use_speaker_boost: true, speed: 0.9 }
        : { stability: 0.45, similarity_boost: 0.8, style: 0.55, use_speaker_boost: true, speed: 0.95 };
      const res = await fetch(
        `https://api.elevenlabs.io/v1/text-to-speech/${voice}/stream?output_format=mp3_44100_128`,
        {
          method: "POST",
          signal,
          headers: { "xi-api-key": apiKey, "Content-Type": "application/json" },
          body: JSON.stringify({ text, model_id: "eleven_multilingual_v2", voice_settings }),
        },
      );
      if (!res.ok || !res.body) {
        throw new Error(`ElevenLabs ${res.status}: ${(await res.text().catch(() => "")).slice(0, 200)}`);
      }
      return res;
    },
  },

  kokoro: {
    id: "kokoro",
    label: "Kokoro TTS",
    isConfigured: () => Boolean(KOKORO_BASE),
    synthesize: async ({ text, mode }, signal) => {
      const apiKey = process.env.KOKORO_API_KEY;
      const res = await fetch(`${KOKORO_BASE.replace(/\/$/, "")}/v1/audio/speech`, {
        method: "POST",
        signal,
        headers: {
          "Content-Type": "application/json",
          ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
        },
        body: JSON.stringify({
          model: "kokoro",
          input: text,
          // Feminine sung timbre for refrains, warm masculine narrator for slam.
          voice: mode === "chant" ? "af_heart" : "am_michael",
          response_format: "mp3",
          speed: mode === "chant" ? 0.9 : 0.95,
        }),
      });
      if (!res.ok || !res.body) {
        throw new Error(`Kokoro ${res.status}: ${(await res.text().catch(() => "")).slice(0, 200)}`);
      }
      return res;
    },
  },
};

export const DEFAULT_ORDER = ["elevenlabs", "kokoro"];

/** In-memory circuit breaker: an engine that just failed is skipped for a cooldown. */
const failures: Record<string, { until: number; reason: string }> = {};
const COOLDOWN_MS = 60_000;

export function markFailure(id: string, reason: string) {
  failures[id] = { until: Date.now() + COOLDOWN_MS, reason };
}
export function markSuccess(id: string) {
  delete failures[id];
}
export function isCoolingDown(id: string) {
  const f = failures[id];
  return Boolean(f && f.until > Date.now());
}
export function healthSnapshot() {
  return Object.fromEntries(
    Object.keys(ENGINES).map((id) => [
      id,
      { healthy: !isCoolingDown(id), reason: failures[id]?.reason ?? null },
    ]),
  );
}
