// Single entry point for every voice generation in VerSlam.
// Handles engine choice, fallback, timeout and per-generation logging.

export type TtsMode = "slam" | "chant";

export interface TtsSettings {
  primary: string;
  fallback: boolean;
  timeoutMs: number;
}

export interface TtsLogEntry {
  at: number;
  engine: string;      // engine actually used ("browser" when everything failed)
  requested: string;   // engine requested as primary
  mode: TtsMode;
  chars: number;
  ok: boolean;
  ms: number;
}

export const AVAILABLE_ENGINES = [
  { id: "elevenlabs", label: "ElevenLabs" },
  { id: "kokoro", label: "Kokoro TTS" },
];

const SETTINGS_KEY = "verslam.tts.settings";
const LOG_KEY = "verslam.tts.logs";
const MAX_LOGS = 200;

export const DEFAULT_SETTINGS: TtsSettings = {
  primary: "elevenlabs",
  fallback: true,
  timeoutMs: 8000,
};

export function getTtsSettings(): TtsSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function setTtsSettings(next: Partial<TtsSettings>): TtsSettings {
  const merged = { ...getTtsSettings(), ...next };
  if (typeof window !== "undefined") {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(merged));
    window.dispatchEvent(new CustomEvent("verslam:tts-settings"));
  }
  return merged;
}

export function getTtsLogs(): TtsLogEntry[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(window.localStorage.getItem(LOG_KEY) ?? "[]") as TtsLogEntry[];
  } catch {
    return [];
  }
}

export function clearTtsLogs() {
  if (typeof window !== "undefined") window.localStorage.removeItem(LOG_KEY);
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("verslam:tts-logs"));
}

function log(entry: TtsLogEntry) {
  if (typeof window === "undefined") return;
  const logs = [entry, ...getTtsLogs()].slice(0, MAX_LOGS);
  window.localStorage.setItem(LOG_KEY, JSON.stringify(logs));
  window.dispatchEvent(new CustomEvent("verslam:tts-logs"));
}

export interface SynthResult {
  blob: Blob;
  engine: string;
}

/**
 * Generate audio through the best available engine.
 * Resolves to null when no server engine answered — callers then use the
 * browser voice so the listener never sees an error.
 */
export async function synthesize(
  text: string,
  opts: { mode?: TtsMode; voiceId?: string; signal?: AbortSignal } = {},
): Promise<SynthResult | null> {
  const settings = getTtsSettings();
  const mode: TtsMode = opts.mode ?? "slam";
  const started = Date.now();
  try {
    const res = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: opts.signal,
      body: JSON.stringify({
        text,
        mode,
        voiceId: opts.voiceId,
        primary: settings.primary,
        fallback: settings.fallback,
        timeoutMs: settings.timeoutMs,
      }),
    });
    if (!res.ok) throw new Error(`tts ${res.status}`);
    const engine = res.headers.get("X-TTS-Engine") ?? "unknown";
    const blob = await res.blob();
    log({ at: started, engine, requested: settings.primary, mode, chars: text.length, ok: true, ms: Date.now() - started });
    return { blob, engine };
  } catch (err) {
    if (opts.signal?.aborted) return null;
    log({ at: started, engine: "browser", requested: settings.primary, mode, chars: text.length, ok: false, ms: Date.now() - started });
    console.warn("[ttsService] falling back to browser voice", err);
    return null;
  }
}

/** Probe one engine without playing anything (used by the admin panel). */
export async function testEngine(engineId: string): Promise<{ ok: boolean; engine: string; ms: number; message?: string }> {
  const started = Date.now();
  try {
    const res = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: "Test de voix VerSlam.",
        mode: "slam",
        primary: engineId,
        fallback: false,
        timeoutMs: getTtsSettings().timeoutMs,
      }),
    });
    const engine = res.headers.get("X-TTS-Engine") ?? engineId;
    if (!res.ok) {
      const message = await res.text().catch(() => "");
      return { ok: false, engine, ms: Date.now() - started, message: message.slice(0, 300) };
    }
    await res.blob();
    return { ok: true, engine, ms: Date.now() - started };
  } catch (err) {
    return { ok: false, engine: engineId, ms: Date.now() - started, message: String(err) };
  }
}
