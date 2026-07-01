// High-definition speech via ElevenLabs (server route /api/tts).
// Returns a SpeakHandle compatible with slamSpeech.ts so the UI can swap
// browser TTS <-> HD voice without changing callers.
import type { SpeakHandle } from "./slamSpeech";

function cleanForTts(text: string): string {
  return text
    // strip performance directives [émotion], [souffle], etc.
    .replace(/\[[^\]]+\]/g, "")
    // strip musical marker
    .replace(/♪/g, "")
    // strip markdown emphasis
    .replace(/\*\*/g, "")
    .replace(/[*_`>#]/g, "")
    // collapse whitespace
    .replace(/[ \t]+/g, " ")
    .replace(/\n{2,}/g, "\n\n")
    .trim();
}

export function speakSlamHD(
  text: string,
  opts: { mode?: "slam" | "chant"; voiceId?: string; onEnd?: () => void } = {},
): SpeakHandle {
  const cleaned = cleanForTts(text).slice(0, 1900);
  let cancelled = false;
  let audio: HTMLAudioElement | null = null;
  let objectUrl: string | null = null;
  const controller = new AbortController();

  const cleanup = () => {
    if (audio) {
      audio.pause();
      audio.src = "";
    }
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  };

  (async () => {
    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          text: cleaned,
          mode: opts.mode ?? "slam",
          voiceId: opts.voiceId ?? "JBFqnCBsd6RMkjVDRZzb",
        }),
      });
      if (!res.ok || !res.body) throw new Error(`TTS ${res.status}`);
      const blob = await res.blob();
      if (cancelled) return;
      objectUrl = URL.createObjectURL(blob);
      audio = new Audio(objectUrl);
      audio.onended = () => {
        cleanup();
        opts.onEnd?.();
      };
      audio.onerror = () => {
        cleanup();
        opts.onEnd?.();
      };
      await audio.play();
    } catch (err) {
      if (!cancelled) {
        console.error("HD speech failed", err);
      }
      cleanup();
      opts.onEnd?.();
    }
  })();

  return {
    stop: () => {
      cancelled = true;
      controller.abort();
      cleanup();
      opts.onEnd?.();
    },
  };
}