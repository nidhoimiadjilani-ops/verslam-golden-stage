import { createFileRoute } from "@tanstack/react-router";
import { useState, useRef, useEffect } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useServerFn } from "@tanstack/react-start";
import {
  getPoeticEntry,
  correctText,
  composeSlam,
  type PoeticEntry,
  type CorrectionResult,
  type SlamComposition,
} from "@/lib/atelier.functions";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  GraduationCap,
  BookOpen,
  SpellCheck,
  Send,
  Loader2,
  Search,
  Copy,
  Sparkles,
  Mic2,
  Music,
  Volume2,
  Square,
} from "lucide-react";
import { toast } from "sonner";
import { speakSlam, isSpeechSynthesisSupported, type SpeakHandle } from "@/lib/slamSpeech";
import { speakSlamComposition } from "@/lib/hdSpeech";
import { AMBIENT_TRACKS, playAmbient, type AmbientHandle } from "@/lib/ambientTracks";
import { AtelierLessons } from "@/components/AtelierLessons";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/atelier")({
  head: () => ({
    meta: [
      { title: "Atelier — VerSlam" },
      {
        name: "description",
        content:
          "Atelier VerSlam : un prof IA, un dictionnaire poétique et un correcteur pour écrire ton slam.",
      },
      { property: "og:title", content: "Atelier — VerSlam" },
      {
        property: "og:description",
        content: "Lyra, ta professeure IA, un dictionnaire poétique et un correcteur de slam.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AtelierPage,
});

const ATELIER_TABS = [
  { id: "prof", label: "Lyra", Icon: GraduationCap },
  { id: "lecons", label: "Leçons", Icon: BookOpen },
  { id: "compose", label: "Composer", Icon: Mic2 },
  { id: "dico", label: "Dictionnaire", Icon: Search },
  { id: "correct", label: "Correcteur", Icon: SpellCheck },
] as const;

function AtelierPage() {
  const [tab, setTab] = useState<string>("prof");
  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <header className="mb-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
          <Sparkles className="h-3.5 w-3.5 text-accent" /> Atelier d'écriture IA
        </div>
        <h1 className="mt-3 text-4xl font-bold">
          L'<span className="text-gradient">atelier</span> du slameur
        </h1>
        <p className="mt-2 text-muted-foreground">
          Lyra, ta professeure IA, un dictionnaire poétique et un correcteur pour aiguiser tes mots.
        </p>
      </header>

      <Tabs value={tab} onValueChange={setTab} className="w-full">
        <div className="sticky top-16 z-30 -mx-4 mb-2 border-b border-border/60 bg-background/85 px-4 py-2 backdrop-blur-xl">
          <TabsList className="flex h-auto w-full gap-1 overflow-x-auto rounded-xl p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {ATELIER_TABS.map(({ id, label, Icon }) => (
              <TabsTrigger
                key={id}
                value={id}
                className="flex-1 shrink-0 gap-2 whitespace-nowrap px-3 py-2 text-sm data-[state=active]:bg-accent-gradient data-[state=active]:text-accent-foreground"
              >
                <Icon className="h-4 w-4" /> {label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        <TabsContent value="prof" className="mt-6">
          <ProfChat />
        </TabsContent>
        <TabsContent value="lecons" className="mt-6">
          <AtelierLessons />
        </TabsContent>
        <TabsContent value="compose" className="mt-6">
          <div className="space-y-6">
            <Compositeur />
            <SlamLive />
          </div>
        </TabsContent>
        <TabsContent value="dico" className="mt-6">
          <Dictionnaire />
        </TabsContent>
        <TabsContent value="correct" className="mt-6">
          <Correcteur />
        </TabsContent>
      </Tabs>
    </main>
  );
}

/* ---------------- Slam Live (Prof improvise + ambiance) ---------------- */

function SlamLive() {
  const fn = useServerFn(composeSlam);
  const [theme, setTheme] = useState("");
  const [mood, setMood] = useState("mélancolique");
  const [trackId, setTrackId] = useState(AMBIENT_TRACKS[0].id);
  const [withRefrain, setWithRefrain] = useState(true);
  const [loading, setLoading] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [hdVoice, setHdVoice] = useState(true);
  const [composition, setComposition] = useState<SlamComposition | null>(null);
  const speakRef = useRef<SpeakHandle | null>(null);
  const ambientRef = useRef<AmbientHandle | null>(null);

  useEffect(() => () => {
    speakRef.current?.stop();
    ambientRef.current?.stop();
  }, []);

  const stopAll = () => {
    speakRef.current?.stop();
    speakRef.current = null;
    ambientRef.current?.stop();
    ambientRef.current = null;
    setPlaying(false);
  };

  const slam = async () => {
    if (playing) { stopAll(); return; }
    if (!hdVoice && !isSpeechSynthesisSupported()) {
      toast.error("Ton navigateur ne supporte pas la synthèse vocale.");
      return;
    }
    setLoading(true);
    try {
      const t = theme.trim() || "la nuit, la voix, le verbe qui se lève";
      const res = await fn({ data: { theme: t, mood, withRefrain } });
      setComposition(res);
      // Build a full composition (verse — refrain — verse — refrain …).
      // When HD voice is on, speakSlamComposition alternates the slam voice
      // for verses and the feminine chanted voice for refrains while
      // honoring [souffle]/[silence] pauses between blocks.
      const chorusLines = res.refrain
        ? res.refrain
            .split(/\r?\n/)
            .map((l) => l.trim())
            .filter(Boolean)
            .map((l) => (l.startsWith("♪") ? l : `♪ ${l}`))
            .join("\n")
        : "";
      const compositionText = [
        res.title,
        ...res.verses.flatMap((v) =>
          res.hasRefrain && chorusLines ? [v, chorusLines] : [v],
        ),
      ].filter(Boolean).join("\n\n");

      const track = AMBIENT_TRACKS.find((x) => x.id === trackId) ?? AMBIENT_TRACKS[0];
      ambientRef.current = playAmbient(track.url, 0.18);
      setPlaying(true);
      const finish = () => {
        ambientRef.current?.stop();
        ambientRef.current = null;
        setPlaying(false);
      };
      if (hdVoice) {
        speakRef.current = speakSlamComposition(compositionText, { onEnd: finish });
      } else {
        speakRef.current = speakSlam(compositionText, { onEnd: finish });
      }
    } catch (err) {
      toast.error((err as Error).message || "Erreur du slam live");
      stopAll();
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="border-accent/40 p-5 shadow-glow">
      <div className="flex items-center gap-2 text-sm font-semibold">
        <Mic2 className="h-4 w-4 text-accent" /> Slam live de Lyra — avec mélodie
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        Lyra improvise un slam complet et le déclame sur une piste d'ambiance.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Input
          value={theme}
          onChange={(e) => setTheme(e.target.value)}
          placeholder="Thème (laisse vide pour surprise)"
          disabled={playing || loading}
        />
        <Input
          value={mood}
          onChange={(e) => setMood(e.target.value)}
          placeholder="Émotion (mélancolique, révolté…)"
          disabled={playing || loading}
        />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-1.5">
          {AMBIENT_TRACKS.map((t) => (
            <button
              key={t.id}
              type="button"
              disabled={playing || loading}
              onClick={() => setTrackId(t.id)}
              className={`rounded-full border px-3 py-1 text-xs transition-colors ${
                trackId === t.id
                  ? "border-accent bg-accent/15 text-accent"
                  : "border-border bg-card text-muted-foreground hover:border-accent/40"
              }`}
            >
              {t.emoji} {t.label}
            </button>
          ))}
        </div>
        <label className="ml-auto inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <input
            type="checkbox"
            checked={withRefrain}
            onChange={(e) => setWithRefrain(e.target.checked)}
            disabled={playing || loading}
            className="h-3.5 w-3.5 accent-[hsl(var(--accent))]"
          />
          <Music className="h-3 w-3" /> Refrain chanté
        </label>
        <label className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <input
            type="checkbox"
            checked={hdVoice}
            onChange={(e) => setHdVoice(e.target.checked)}
            disabled={playing || loading}
            className="h-3.5 w-3.5 accent-[hsl(var(--accent))]"
          />
          <Volume2 className="h-3 w-3" /> Voix HD
        </label>
      </div>
      <Button
        onClick={slam}
        disabled={loading}
        className="mt-4 w-full bg-accent-gradient text-accent-foreground"
      >
        {loading ? (
          <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Lyra écrit…</>
        ) : playing ? (
          <><Square className="mr-2 h-4 w-4" /> Arrêter</>
        ) : (
          <><Volume2 className="mr-2 h-4 w-4" /> Faire slamer Lyra</>
        )}
      </Button>
      {composition && (
        <div className="mt-4 max-h-64 overflow-y-auto rounded-xl border border-border bg-muted/30 p-4 text-sm">
          <div className="font-bold text-gradient">{composition.title}</div>
          {composition.verses.map((v, i) => (
            <div key={i} className="mt-3">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Couplet {i + 1}</div>
              <p className="whitespace-pre-line font-serif">{v}</p>
              {composition.hasRefrain && composition.refrain && (
                <p className="mt-1.5 whitespace-pre-line border-l-2 border-accent pl-2 font-serif italic text-accent">
                  ♪ {composition.refrain}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

/* ---------------- Prof Chat ---------------- */

function ProfChat() {
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const speakRef = useRef<SpeakHandle | null>(null);
  const { messages, sendMessage, status } = useChat({
    transport: new DefaultChatTransport({
      api: "/api/atelier-chat",
      headers: async (): Promise<Record<string, string>> => {
        const { data } = await supabase.auth.getSession();
        const token = data.session?.access_token;
        return token ? { Authorization: `Bearer ${token}` } : {};
      },
    }),
    onError: (e) => toast.error(e.message || "Erreur de l'IA"),
  });

  const isLoading = status === "submitted" || status === "streaming";

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, status]);

  useEffect(() => {
    return () => {
      speakRef.current?.stop();
    };
  }, []);

  const toggleSpeak = (id: string, text: string) => {
    if (speakingId === id) {
      speakRef.current?.stop();
      speakRef.current = null;
      setSpeakingId(null);
      return;
    }
    if (!isSpeechSynthesisSupported()) {
      toast.error("Ton navigateur ne supporte pas la synthèse vocale.");
      return;
    }
    speakRef.current?.stop();
    setSpeakingId(id);
    speakRef.current = speakSlam(text, {
      onEnd: () => {
        setSpeakingId((cur) => (cur === id ? null : cur));
      },
    });
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    void sendMessage({ text: input.trim() });
    setInput("");
  };

  return (
    <Card className="flex h-[60vh] flex-col overflow-hidden">
      <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto p-4">
        {messages.length === 0 && (
          <div className="mx-auto max-w-md py-8 text-center text-sm text-muted-foreground">
            <GraduationCap className="mx-auto mb-3 h-8 w-8 text-accent" />
            Pose une question à Lyra, ta prof de slam, colle un texte pour avis, ou demande un exercice.
          </div>
        )}
        {messages.map((m) => {
          const text = m.parts
            .map((p) => (p.type === "text" ? p.text : ""))
            .join("");
          const isUser = m.role === "user";
          const isSpeaking = speakingId === m.id;
          return (
            <div
              key={m.id}
              className={`flex ${isUser ? "justify-end" : "justify-start"}`}
            >
              <div className={`max-w-[85%] ${isUser ? "" : "space-y-1"}`}>
                <div
                  className={`whitespace-pre-wrap rounded-2xl px-4 py-2 text-sm ${
                    isUser
                      ? "bg-accent-gradient text-accent-foreground"
                      : "bg-muted text-foreground"
                  }`}
                >
                  {text || (isLoading ? "…" : "")}
                </div>
                {!isUser && text && (
                  <button
                    type="button"
                    onClick={() => toggleSpeak(m.id, text)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:text-accent"
                  >
                    {isSpeaking ? (
                      <>
                        <Square className="h-3 w-3" /> Arrêter
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-3 w-3" /> Déclamer
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          );
        })}
        {status === "submitted" && (
          <div className="flex justify-start">
            <div className="rounded-2xl bg-muted px-4 py-2 text-sm text-muted-foreground">
              <Loader2 className="inline h-4 w-4 animate-spin" /> Lyra réfléchit…
            </div>
          </div>
        )}
      </div>
      <form onSubmit={submit} className="flex items-end gap-2 border-t border-border p-3">
        <Textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit(e as unknown as React.FormEvent);
            }
          }}
          placeholder="Écris ta question à Lyra… (Maj+Entrée pour un saut de ligne)"
          disabled={isLoading}
          autoFocus
          rows={3}
          className="min-h-[72px] resize-y flex-1"
        />
        <Button
          type="submit"
          disabled={isLoading || !input.trim()}
          className="bg-accent-gradient text-accent-foreground self-stretch"
        >
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </Card>
  );
}

/* ---------------- Dictionnaire ---------------- */

function Dictionnaire() {
  const fetchEntry = useServerFn(getPoeticEntry);
  const [word, setWord] = useState("");
  const [entry, setEntry] = useState<PoeticEntry | null>(null);
  const [loading, setLoading] = useState(false);

  const search = async (e: React.FormEvent) => {
    e.preventDefault();
    const w = word.trim();
    if (!w) return;
    setLoading(true);
    setEntry(null);
    try {
      const res = await fetchEntry({ data: { word: w } });
      setEntry(res);
    } catch (err) {
      toast.error((err as Error).message || "Erreur du dictionnaire");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <form onSubmit={search} className="flex gap-2">
        <Input
          value={word}
          onChange={(e) => setWord(e.target.value)}
          placeholder="Cherche un mot (ex: silence, étoile, béton…)"
          autoFocus
        />
        <Button
          type="submit"
          disabled={loading || !word.trim()}
          className="bg-accent-gradient text-accent-foreground"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
        </Button>
      </form>

      {loading && (
        <p className="mt-6 text-center text-sm text-muted-foreground">
          Le dictionnaire fouille les rimes…
        </p>
      )}

      {entry && (
        <div className="mt-6 space-y-4">
          <Card className="p-5">
            <h2 className="text-2xl font-bold text-gradient">{entry.word}</h2>
            <p className="mt-1 text-muted-foreground">{entry.definition}</p>
          </Card>

          <ChipsCard title="Synonymes" items={entry.synonyms} variant="default" />
          <ChipsCard title="Rimes" items={entry.rhymes} variant="accent" />
          <ChipsCard title="Champ lexical" items={entry.lexicalField} variant="secondary" />

          <Card className="p-5">
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Images poétiques
            </h3>
            <ul className="space-y-2">
              {entry.poeticImages.map((img, i) => (
                <li
                  key={i}
                  className="border-l-2 border-accent pl-3 font-serif italic text-foreground"
                >
                  « {img} »
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}
    </div>
  );
}

function ChipsCard({
  title,
  items,
  variant,
}: {
  title: string;
  items: string[];
  variant: "default" | "accent" | "secondary";
}) {
  return (
    <Card className="p-5">
      <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </h3>
      <div className="flex flex-wrap gap-2">
        {items.map((it, i) => (
          <Badge
            key={i}
            variant={variant === "accent" ? "default" : "outline"}
            className={
              variant === "accent"
                ? "bg-accent-gradient text-accent-foreground"
                : ""
            }
          >
            {it}
          </Badge>
        ))}
      </div>
    </Card>
  );
}

/* ---------------- Correcteur ---------------- */

function Correcteur() {
  const fn = useServerFn(correctText);
  const [text, setText] = useState("");
  const [result, setResult] = useState<CorrectionResult | null>(null);
  const [loading, setLoading] = useState(false);

  const run = async () => {
    if (!text.trim()) return;
    setLoading(true);
    setResult(null);
    try {
      const res = await fn({ data: { text } });
      setResult(res);
    } catch (err) {
      toast.error((err as Error).message || "Erreur du correcteur");
    } finally {
      setLoading(false);
    }
  };

  const copy = async () => {
    if (!result) return;
    await navigator.clipboard.writeText(result.correctedText);
    toast.success("Texte corrigé copié");
  };

  return (
    <div className="space-y-4">
      <Textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={10}
        placeholder="Colle ton texte de slam ici…"
        className="font-serif"
      />
      <div className="flex justify-end">
        <Button
          onClick={run}
          disabled={loading || !text.trim()}
          className="bg-accent-gradient text-accent-foreground"
        >
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Correction…
            </>
          ) : (
            <>
              <SpellCheck className="mr-2 h-4 w-4" /> Corriger
            </>
          )}
        </Button>
      </div>

      {result && (
        <div className="space-y-4">
          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                Texte corrigé
              </h3>
              <Button size="sm" variant="outline" onClick={copy}>
                <Copy className="mr-2 h-3.5 w-3.5" /> Copier
              </Button>
            </div>
            <p className="whitespace-pre-wrap font-serif leading-relaxed">
              {result.correctedText}
            </p>
          </Card>

          <Card className="p-5">
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Changements ({result.changes.length})
            </h3>
            {result.changes.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Aucune correction — ton texte est nickel ✨
              </p>
            ) : (
              <ul className="space-y-3">
                {result.changes.map((c, i) => (
                  <li key={i} className="rounded-lg border border-border p-3 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-destructive/10 px-2 py-0.5 font-mono text-destructive line-through">
                        {c.original}
                      </span>
                      <span className="text-muted-foreground">→</span>
                      <span className="rounded bg-accent/15 px-2 py-0.5 font-mono text-accent">
                        {c.corrected}
                      </span>
                    </div>
                    <p className="mt-1 text-muted-foreground">{c.explanation}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}

/* ---------------- Compositeur ---------------- */

function Compositeur() {
  const fn = useServerFn(composeSlam);
  const [theme, setTheme] = useState("");
  const [mood, setMood] = useState("");
  const [withRefrain, setWithRefrain] = useState(true);
  const [result, setResult] = useState<SlamComposition | null>(null);
  const [loading, setLoading] = useState(false);

  const run = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!theme.trim()) return;
    setLoading(true);
    setResult(null);
    try {
      const res = await fn({ data: { theme: theme.trim(), mood: mood.trim(), withRefrain } });
      setResult(res);
    } catch (err) {
      toast.error((err as Error).message || "Erreur de composition");
    } finally {
      setLoading(false);
    }
  };

  const copy = async () => {
    if (!result) return;
    const parts: string[] = [result.title, ""];
    result.verses.forEach((v, i) => {
      parts.push(`Couplet ${i + 1}`, v, "");
      if (result.hasRefrain && result.refrain && i < result.verses.length - 1) {
        parts.push("Refrain (chanté)", result.refrain, "");
      }
    });
    if (result.hasRefrain && result.refrain) {
      parts.push("Refrain (chanté)", result.refrain);
    }
    await navigator.clipboard.writeText(parts.join("\n"));
    toast.success("Slam copié");
  };

  return (
    <div className="space-y-4">
      <form onSubmit={run} className="space-y-3">
        <Input
          value={theme}
          onChange={(e) => setTheme(e.target.value)}
          placeholder="Thème du slam (ex: l'exil, la nuit en banlieue, l'amour perdu…)"
          autoFocus
        />
        <div className="flex flex-col gap-3 sm:flex-row">
          <Input
            value={mood}
            onChange={(e) => setMood(e.target.value)}
            placeholder="Ambiance (mélancolique, révolté, lumineux…)"
            className="flex-1"
          />
          <label className="flex cursor-pointer items-center gap-2 rounded-md border border-border bg-card px-3 py-2 text-sm">
            <input
              type="checkbox"
              checked={withRefrain}
              onChange={(e) => setWithRefrain(e.target.checked)}
              className="h-4 w-4 accent-[hsl(var(--accent))]"
            />
            <Music className="h-4 w-4 text-accent" />
            Refrain chanté
          </label>
          <Button
            type="submit"
            disabled={loading || !theme.trim()}
            className="bg-accent-gradient text-accent-foreground"
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Composition…
              </>
            ) : (
              <>
                <Mic2 className="mr-2 h-4 w-4" /> Composer
              </>
            )}
          </Button>
        </div>
      </form>

      {result && (
        <Card className="space-y-5 p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold text-gradient">{result.title}</h2>
              {result.notes && (
                <p className="mt-1 text-xs italic text-muted-foreground">{result.notes}</p>
              )}
            </div>
            <Button size="sm" variant="outline" onClick={copy}>
              <Copy className="mr-2 h-3.5 w-3.5" /> Copier
            </Button>
          </div>

          {result.verses.map((verse, i) => (
            <div key={i} className="space-y-4">
              <div>
                <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Couplet {i + 1}
                </div>
                <p className="whitespace-pre-wrap font-serif leading-relaxed">{verse}</p>
              </div>
              {result.hasRefrain && result.refrain && (
                <div className="rounded-lg border-l-4 border-accent bg-accent/10 p-3">
                  <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-accent">
                    <Music className="h-3.5 w-3.5" /> Refrain (chanté)
                  </div>
                  <p className="whitespace-pre-wrap font-serif italic leading-relaxed">
                    {result.refrain}
                  </p>
                </div>
              )}
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}