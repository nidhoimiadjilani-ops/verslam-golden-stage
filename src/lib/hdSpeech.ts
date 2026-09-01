// High-definition speech via ElevenLabs (server route /api/tts).
// Returns a SpeakHandle compatible with slamSpeech.ts so the UI can swap
// browser TTS <-> HD voice without changing callers.
import type { SpeakHandle } from "./slamSpeech";
import { speakSlam } from "./slamSpeech";
import { supabase } from "@/integrations/supabase/client";

async function synthesize(
  text: string,
  opts: { mode?: "slam" | "chant"; voiceId?: string; signal?: AbortSignal } = {},
): Promise<Blob | null> {
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token) return null;
    const res = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      signal: opts.signal,
      body: JSON.stringify({ text, mode: opts.mode ?? "slam", voiceId: opts.voiceId }),
    });
    if (!res.ok) return null;
    return await res.blob();
  } catch {
    return null;
  }
}

// Curated ElevenLabs voices used across the app.
// - SLAM_VOICE: warm masculine narrator, ideal for spoken slam (George).
// - FEMALE_CHANT_VOICE: expressive feminine voice with a beautiful sung timbre
//   for refrains and hooks (Lily — soft, melodic, breathy).
export const SLAM_VOICE = "JBFqnCBsd6RMkjVDRZzb"; // George
export const FEMALE_CHANT_VOICE = "pFZP5JQG7iQjIQuC4Bku"; // Lily

// Convert performance markers into punctuation ElevenLabs actually
// interprets as pauses / emphasis, instead of stripping them silently.
function cleanForTts(text: string): string {
  return text
    // Long silences
    .replace(/\[silence\]/gi, " …… ")
    .replace(/\[souffle long\]/gi, " ….. ")
    // Shorter breaths / poses
    .replace(/\[souffle( court)?\]/gi, " … ")
    // Any other bracketed performance directive → short pose
    .replace(/\[[^\]]+\]/g, " , ")
    // Rhythmic césure "//" → em dash pause
    .replace(/\s*\/\/\s*/g, " — ")
    // Musical marker
    .replace(/♪/g, "")
    // Keep emphasis words but drop the markdown syntax
    .replace(/\*\*/g, "")
    .replace(/[*_`>#]/g, "")
    // Collapse whitespace but preserve paragraph breaks
    .replace(/[ \t]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{2,}/g, "\n\n")
    .trim();
}

// Extract structure: verses (spoken) and choruses (sung), preserving order.
// A chorus is any consecutive run of lines starting with "♪".
export type CompositionSegment =
  | { kind: "verse" | "chorus"; text: string; pauseAfterMs: number };

export function parseComposition(text: string): CompositionSegment[] {
  const lines = text.split(/\r?\n/);
  const segments: CompositionSegment[] = [];
  let buf: string[] = [];
  let mode: "verse" | "chorus" | null = null;

  const flush = (nextPause: number) => {
    if (!buf.length || !mode) return;
    const raw = buf.join("\n").trim();
    if (raw) segments.push({ kind: mode, text: raw, pauseAfterMs: nextPause });
    buf = [];
  };

  for (const raw of lines) {
    const line = raw.trimEnd();
    // Skip empty structural markers
    if (/^\s*$/.test(line)) {
      flush(600);
      mode = null;
      continue;
    }
    // Skip pure heading lines like "**Refrain (chanté) :**" or "Couplet 1"
    if (/^(\*\*)?\s*(couplet|refrain|titre|pont|outro|intro)\b/i.test(line.replace(/[*_:]/g, ""))) {
      flush(500);
      mode = null;
      continue;
    }
    const isChorus = /^\s*♪/.test(line);
    const wanted: "verse" | "chorus" = isChorus ? "chorus" : "verse";
    if (mode && mode !== wanted) flush(500);
    mode = wanted;
    buf.push(line);
  }
  flush(0);
  return segments;
}

export function speakSlamHD(
  text: string,
  opts: { mode?: "slam" | "chant"; voiceId?: string; onEnd?: () => void } = {},
): SpeakHandle {
  const cleaned = cleanForTts(text).slice(0, 1900);
  let cancelled = false;
  let audio: HTMLAudioElement | null = null;
  let objectUrl: string | null = null;
  let browserHandle: SpeakHandle | null = null;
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
      const blob = await synthesize(cleaned, {
        mode: opts.mode ?? "slam",
        voiceId:
          opts.voiceId ??
          (opts.mode === "chant" ? FEMALE_CHANT_VOICE : SLAM_VOICE),
        signal: controller.signal,
      });
      if (cancelled) return;
      if (!blob) {
        // Voice server unavailable: silently use the browser voice so the
        // listener still hears the piece, with no error message.
        browserHandle = speakSlam(text, { onEnd: opts.onEnd });
        return;
      }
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
        console.warn("HD speech unavailable, using browser voice", err);
        cleanup();
        browserHandle = speakSlam(text, { onEnd: opts.onEnd });
        return;
      }
      cleanup();
      opts.onEnd?.();
    }
  })();

  return {
    stop: () => {
      cancelled = true;
      controller.abort();
      browserHandle?.stop();
      cleanup();
      opts.onEnd?.();
    },
  };
}

/** Sing/declaim a refrain with a beautiful feminine voice. */
export function speakRefrainFemale(
  text: string,
  opts: { onEnd?: () => void; voiceId?: string } = {},
): SpeakHandle {
  return speakSlamHD(text, {
    mode: "chant",
    voiceId: opts.voiceId ?? FEMALE_CHANT_VOICE,
    onEnd: opts.onEnd,
  });
}

/**
 * Play a full slam composition end-to-end, alternating slam voice for
 * verses and a female chanted voice for refrains, honoring [souffle] /
 * [silence] pauses between segments.
 */
export function speakSlamComposition(
  text: string,
  opts: { onEnd?: () => void; slamVoiceId?: string; chorusVoiceId?: string } = {},
): SpeakHandle {
  const segments = parseComposition(text);
  if (!segments.length) {
    opts.onEnd?.();
    return { stop: () => {} };
  }
  let cancelled = false;
  let current: SpeakHandle | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const playAt = (i: number) => {
    if (cancelled || i >= segments.length) {
      opts.onEnd?.();
      return;
    }
    const seg = segments[i];
    const next = () => {
      if (cancelled) return;
      timer = setTimeout(() => playAt(i + 1), seg.pauseAfterMs);
    };
    current = speakSlamHD(seg.text, {
      mode: seg.kind === "chorus" ? "chant" : "slam",
      voiceId: seg.kind === "chorus"
        ? (opts.chorusVoiceId ?? FEMALE_CHANT_VOICE)
        : (opts.slamVoiceId ?? SLAM_VOICE),
      onEnd: next,
    });
  };
  playAt(0);

  return {
    stop: () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      current?.stop();
      opts.onEnd?.();
    },
  };
}