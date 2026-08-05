import { createFileRoute, Link, useSearch } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { MessageCircle, Send, Search, Check, CheckCheck, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useSlam, formatTime, type Artist } from "@/lib/slamStore";
import { useMessenger } from "@/lib/messenger";

export const Route = createFileRoute("/messages")({
  validateSearch: (s: Record<string, unknown>) => ({ u: typeof s.u === "string" ? s.u : undefined }),
  head: () => ({
    meta: [
      { title: "Messages — VerSlam" },
      { name: "description", content: "Discute en direct avec les slameurs, chanteurs et fans de VerSlam." },
      { property: "og:title", content: "Messages — VerSlam" },
      { property: "og:description", content: "Messagerie privée en temps réel entre membres de la communauté VerSlam." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MessagesPage,
});

function MessagesPage() {
  const { state, currentUser } = useSlam();
  const { ready, threads, messagesFor, threadWith, send, markRead } = useMessenger();
  const search = useSearch({ from: "/messages" });
  const [active, setActive] = useState<string | null>(search.u ?? null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [q, setQ] = useState("");
  const bottom = useRef<HTMLDivElement>(null);

  const thread = active ? threadWith(active) : undefined;
  const conversation = useMemo(
    () => (thread ? messagesFor(thread.conversationId) : []),
    [thread, messagesFor],
  );

  useEffect(() => {
    if (thread && thread.unread > 0) void markRead(thread.conversationId);
  }, [thread, conversation.length, markRead]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [conversation.length]);

  if (!currentUser) {
    return (
      <main className="mx-auto max-w-md px-4 py-20 text-center">
        <MessageCircle className="mx-auto h-10 w-10 text-muted-foreground" />
        <h1 className="mt-4 text-3xl">Messagerie</h1>
        <p className="mt-2 text-muted-foreground">Connecte-toi pour discuter avec la communauté.</p>
        <Link to="/auth" className="mt-6 inline-block">
          <Button className="bg-accent-gradient text-accent-foreground">Connexion</Button>
        </Link>
      </main>
    );
  }

  const people: Artist[] = state.artists
    .filter((a) => a.id !== currentUser.id && !a.suspended)
    .filter(
      (a) =>
        !q.trim() ||
        a.displayName.toLowerCase().includes(q.toLowerCase()) ||
        a.username.toLowerCase().includes(q.toLowerCase()),
    );

  const other = state.artists.find((a) => a.id === active);

  const submit = async () => {
    if (!active || !draft.trim() || sending) return;
    const text = draft;
    setDraft("");
    setSending(true);
    try {
      await send(active, text);
    } catch (e) {
      setDraft(text);
      toast.error(e instanceof Error ? e.message : "Message non envoyé.");
    } finally {
      setSending(false);
    }
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <div className="eyebrow">En direct</div>
      <h1 className="mt-1 text-4xl">Messages</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Discussions privées entre membres VerSlam, synchronisées en temps réel.
      </p>

      <div className="mt-6 grid gap-4 md:grid-cols-[280px_1fr]">
        <aside className="rounded-2xl border border-border bg-card p-3 shadow-card-soft">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Chercher un membre…" className="pl-8" />
          </div>

          {threads.length > 0 && (
            <>
              <div className="mt-4 eyebrow">Conversations</div>
              <ul className="mt-2 space-y-1">
                {threads.map((t) => {
                  const a = state.artists.find((x) => x.id === t.peerId);
                  return (
                    <li key={t.conversationId}>
                      <button
                        onClick={() => setActive(t.peerId)}
                        className={`flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left text-sm transition-colors ${
                          active === t.peerId ? "bg-accent/10 text-accent" : "hover:bg-muted/60"
                        }`}
                      >
                        <Avatar a={a} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">{a?.displayName ?? "Membre"}</span>
                          <span className="block truncate text-xs text-muted-foreground">{t.last?.content}</span>
                        </span>
                        {t.unread > 0 && (
                          <span className="rounded-full bg-accent px-1.5 text-[10px] font-bold text-accent-foreground">
                            {t.unread}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          )}

          <div className="mt-4 eyebrow">Membres</div>
          <ul className="mt-2 max-h-[320px] space-y-1 overflow-y-auto">
            {people.map((a) => (
              <li key={a.id}>
                <button
                  onClick={() => setActive(a.id)}
                  className={`flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left text-sm transition-colors ${
                    active === a.id ? "bg-accent/10 text-accent" : "hover:bg-muted/60"
                  }`}
                >
                  <Avatar a={a} />
                  <span className="truncate">{a.displayName}</span>
                </button>
              </li>
            ))}
          </ul>
        </aside>

        <section className="flex min-h-[420px] flex-col rounded-2xl border border-border bg-card shadow-card-soft">
          {!other ? (
            <div className="grid flex-1 place-items-center p-8 text-center text-sm text-muted-foreground">
              Choisis un membre pour démarrer la conversation.
            </div>
          ) : (
            <>
              <header className="flex items-center gap-2 border-b border-border px-4 py-3">
                <Avatar a={other} />
                <Link to="/artists/$id" params={{ id: other.id }} className="font-semibold hover:text-accent">
                  {other.displayName}
                </Link>
                <span className="ml-auto inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> temps réel
                </span>
              </header>
              <div className="flex-1 space-y-2 overflow-y-auto p-4">
                {!ready && (
                  <p className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" /> Chargement…
                  </p>
                )}
                {ready && conversation.length === 0 && (
                  <p className="text-center text-sm text-muted-foreground">Aucun message. Lance le premier vers.</p>
                )}
                {conversation.map((m) => {
                  const mine = m.senderId === currentUser.id;
                  return (
                    <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                      <div
                        className={`max-w-[75%] rounded-2xl px-3 py-2 text-sm ${
                          mine ? "bg-accent-gradient text-accent-foreground" : "bg-muted"
                        } ${m.pending ? "opacity-60" : ""}`}
                      >
                        <p className="whitespace-pre-wrap break-words">{m.content}</p>
                        <p
                          className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${
                            mine ? "text-accent-foreground/70" : "text-muted-foreground"
                          }`}
                        >
                          {formatTime(m.createdAt)}
                          {mine &&
                            (m.pending ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : m.readAt ? (
                              <CheckCheck className="h-3 w-3" />
                            ) : (
                              <Check className="h-3 w-3" />
                            ))}
                        </p>
                      </div>
                    </div>
                  );
                })}
                <div ref={bottom} />
              </div>
              <div className="flex items-end gap-2 border-t border-border p-3">
                <Textarea
                  rows={2}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      void submit();
                    }
                  }}
                  placeholder="Écris ton message…"
                  className="resize-none"
                />
                <Button
                  onClick={() => void submit()}
                  disabled={!draft.trim() || sending}
                  className="bg-accent-gradient text-accent-foreground"
                  aria-label="Envoyer"
                >
                  {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </Button>
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  );
}

function Avatar({ a }: { a?: Artist }) {
  if (!a) return <span className="text-base">👤</span>;
  return a.avatarUrl ? (
    <img src={a.avatarUrl} alt="" className="h-7 w-7 shrink-0 rounded-full object-cover" />
  ) : (
    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-secondary text-sm">{a.avatar}</span>
  );
}
