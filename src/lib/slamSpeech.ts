// Browser-only speech synthesis tuned for slam declamation.
// Parses inline notation produced by the Prof IA:
//   [émotion] / [flow] / [intonation]  → adjust rate & pitch
//   [souffle], [silence], "..."         → insert pauses
//   ♪ ...                                → sung-style line (slow + higher pitch)
//   **mot**                              → emphasis (slower, louder)

type Segment = {
  text: string;
  rate: number;
  pitch: number;
  volume: number;
  pauseAfterMs: number;
};

const EMOTION: Record<string, { rate?: number; pitch?: number; volume?: number }> = {
  tendre: { rate: 0.9, pitch: 1.05, volume: 0.85 },
  intime: { rate: 0.88, pitch: 0.95, volume: 0.8 },
  grave: { rate: 0.85, pitch: 0.8 },
  solennel: { rate: 0.82, pitch: 0.85 },
  mélancolie: { rate: 0.85, pitch: 0.9 },
  melancolie: { rate: 0.85, pitch: 0.9 },
  joie: { rate: 1.05, pitch: 1.15 },
  espoir: { rate: 1.0, pitch: 1.1 },
  révolté: { rate: 1.1, pitch: 1.0, volume: 1 },
  revolte: { rate: 1.1, pitch: 1.0, volume: 1 },
  colère: { rate: 1.1, pitch: 0.95, volume: 1 },
  colere: { rate: 1.1, pitch: 0.95, volume: 1 },
};

const FLOW: Record<string, { rate?: number; pitch?: number; volume?: number }> = {
  lent: { rate: 0.8 },
  "plus lent": { rate: 0.75 },
  posé: { rate: 0.9 },
  pose: { rate: 0.9 },
  médium: { rate: 1 },
  medium: { rate: 1 },
  rapide: { rate: 1.2 },
  staccato: { rate: 1.25 },
  fluide: { rate: 1.05 },
  montée: { rate: 1.15 },
  montee: { rate: 1.15 },
  descente: { rate: 0.85 },
};

const INTONATION: Record<string, { pitch?: number; volume?: number; rate?: number }> = {
  aigu: { pitch: 1.3 },
  monte: { pitch: 1.2 },
  redescend: { pitch: 0.85 },
  chuchoté: { volume: 0.4, rate: 0.9 },
  chuchote: { volume: 0.4, rate: 0.9 },
  appuyé: { volume: 1, rate: 0.9 },
  appuye: { volume: 1, rate: 0.9 },
  crié: { volume: 1, pitch: 1.1, rate: 1.1 },
  crie: { volume: 1, pitch: 1.1, rate: 1.1 },
};

const BREATH_MS: Record<string, number> = {
  souffle: 350,
  "souffle court": 200,
  "souffle long": 700,
  silence: 900,
};

function applyDirective(
  state: { rate: number; pitch: number; volume: number },
  raw: string,
) {
  const key = raw.trim().toLowerCase();
  if (key in BREATH_MS) {
    return { pause: BREATH_MS[key] };
  }
  const tables = [EMOTION, FLOW, INTONATION];
  for (const table of tables) {
    if (key in table) {
      const v = table[key];
      if (v.rate) state.rate = v.rate;
      if (v.pitch) state.pitch = v.pitch;
      if (v.volume !== undefined) state.volume = v.volume;
      return { pause: 0 };
    }
  }
  // unknown directive: brief reflective pause
  return { pause: 120 };
}

function stripMarkers(text: string) {
  // strip ♪, leading list markers, asterisks
  return text
    .replace(/♪/g, "")
    .replace(/\*\*/g, "")
    .replace(/[*_`>#]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function parseSlamToSegments(input: string): Segment[] {
  const segments: Segment[] = [];
  // state machine over lines
  const lines = input.split(/\r?\n/);
  const state = { rate: 1, pitch: 1, volume: 0.95 };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      // blank line = section break
      if (segments.length) segments[segments.length - 1].pauseAfterMs += 500;
      continue;
    }

    // Skip pure heading lines like "Couplet 1" / "Refrain (chanté) :"
    if (/^(couplet|refrain|titre)\b/i.test(line)) {
      if (segments.length) segments[segments.length - 1].pauseAfterMs += 400;
      continue;
    }

    const isSung = line.startsWith("♪");
    const sungBoost = isSung
      ? { rate: 0.78, pitch: 1.25, volume: 0.95 }
      : null;

    // process inline tokens: [directive], "..." pauses, text fragments
    const tokenRegex = /\[([^\]]+)\]|(\.{2,})/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    const pieces: { kind: "text" | "pause"; value: string | number }[] = [];

    while ((match = tokenRegex.exec(line)) !== null) {
      if (match.index > lastIndex) {
        pieces.push({ kind: "text", value: line.slice(lastIndex, match.index) });
      }
      if (match[1] !== undefined) {
        // directive
        const eff = applyDirective(state, match[1]);
        if (eff.pause) pieces.push({ kind: "pause", value: eff.pause });
      } else if (match[2]) {
        pieces.push({ kind: "pause", value: 250 });
      }
      lastIndex = match.index + match[0].length;
    }
    if (lastIndex < line.length) {
      pieces.push({ kind: "text", value: line.slice(lastIndex) });
    }

    for (const piece of pieces) {
      if (piece.kind === "pause") {
        if (segments.length) {
          segments[segments.length - 1].pauseAfterMs += piece.value as number;
        }
        continue;
      }
      const raw = piece.value as string;
      // split by **bold** to mark emphasized words
      const parts = raw.split(/(\*\*[^*]+\*\*)/g).filter(Boolean);
      for (const part of parts) {
        const emph = part.startsWith("**") && part.endsWith("**");
        const cleaned = stripMarkers(part);
        if (!cleaned) continue;
        const rate = (sungBoost?.rate ?? state.rate) * (emph ? 0.92 : 1);
        const pitch = (sungBoost?.pitch ?? state.pitch) * (emph ? 1.05 : 1);
        const volume = Math.min(
          1,
          (sungBoost?.volume ?? state.volume) * (emph ? 1.1 : 1),
        );
        segments.push({
          text: cleaned,
          rate: clamp(rate, 0.6, 1.4),
          pitch: clamp(pitch, 0.5, 1.6),
          volume: clamp(volume, 0.1, 1),
          pauseAfterMs: 80,
        });
      }
    }
    // end-of-line breath
    if (segments.length) segments[segments.length - 1].pauseAfterMs += isSung ? 280 : 180;
  }

  return segments;
}

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function pickFrenchVoice(): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  const fr = voices.filter((v) => v.lang?.toLowerCase().startsWith("fr"));
  if (!fr.length) return voices[0];
  // prefer enhanced/Google/Amélie/Thomas voices when available
  const preferred =
    fr.find((v) => /amélie|amelie|thomas|google|natural|enhanced|premium/i.test(v.name)) ||
    fr[0];
  return preferred;
}

export type SpeakHandle = { stop: () => void };

export function speakSlam(
  text: string,
  opts: { onEnd?: () => void } = {},
): SpeakHandle {
  const synth = window.speechSynthesis;
  synth.cancel();
  const segments = parseSlamToSegments(text);
  if (!segments.length) {
    opts.onEnd?.();
    return { stop: () => synth.cancel() };
  }

  let cancelled = false;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const speakIndex = (i: number) => {
    if (cancelled || i >= segments.length) {
      opts.onEnd?.();
      return;
    }
    const seg = segments[i];
    const u = new SpeechSynthesisUtterance(seg.text);
    const voice = pickFrenchVoice();
    if (voice) u.voice = voice;
    u.lang = voice?.lang || "fr-FR";
    u.rate = seg.rate;
    u.pitch = seg.pitch;
    u.volume = seg.volume;
    u.onend = () => {
      if (cancelled) return;
      timer = setTimeout(() => speakIndex(i + 1), seg.pauseAfterMs);
    };
    u.onerror = () => {
      if (cancelled) return;
      timer = setTimeout(() => speakIndex(i + 1), 100);
    };
    synth.speak(u);
  };

  // voices load async on some browsers
  if (!synth.getVoices().length) {
    const handler = () => {
      window.speechSynthesis.removeEventListener("voiceschanged", handler);
      speakIndex(0);
    };
    window.speechSynthesis.addEventListener("voiceschanged", handler);
    // fallback
    timer = setTimeout(() => speakIndex(0), 250);
  } else {
    speakIndex(0);
  }

  return {
    stop: () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      synth.cancel();
      opts.onEnd?.();
    },
  };
}

export function isSpeechSynthesisSupported() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}