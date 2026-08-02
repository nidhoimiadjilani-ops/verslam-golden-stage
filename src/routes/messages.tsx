import { createFileRoute, Link, useSearch } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { MessageCircle, Send, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useSlam, formatTime, type Artist } from "@/lib/slamStore";

export const Route = createFileRoute("/messages")({
  validateSearch: (s: Record<string, unknown>) => ({ u: typeof s.u === "string" ? s.u : undefined }),
  head: () => ({
    meta: [
      { title: "Messages — VerSlam" },
      { name: "description", content: "Discute en privé avec les slameurs, chanteurs et fans de VerSlam." },
      { property: "og:title", content: "Messages — VerSlam" },
      { property: "og:description", content: "Messagerie privée entre membres de la communauté VerSlam." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MessagesPage,
});

function MessagesPage() {
  const { state, currentUser, sendMessage, markThreadRead } = useSlam();
  const search = useSearch({ from: "/messages" });
  const [active, setActive] = useState<string | null>(search.u ?? null);
  const [draft, setDraft] = useState("");
  const [q, setQ] = useState("");
  const bottom = useRef<HTMLDivElement>(null);

  const threads = useMemo(() => {
    if (!currentUser) return [];
    const ids = new Set<string>();
    for (const m of state.messages) {
      if (m.from === currentUser.id) ids.add(m.to);
      else if (m.to === currentUser.id) ids.add(m.from);
    }
    return Array.from(ids)
      .map((id) => {
        const last = [...state.messages]
          .filter((m) => (m.from === id && m.to === currentUser.id) || (m.to === id && m.from === currentUser.id))
          .sort((a, b) => b.createdAt - a.createdAt)[0];
        const unread = state.messages.filter((m) => m.from === id && m.to === currentUser.id && !m.readAt).length;
        return { id, last, unread };
      })
      .sort((a, b) => (b.last?.createdAt ?? 0) - (a.last?.createdAt ?? 0));
  }, [state.messages, currentUser]);

  const conversation = useMemo(() => {
    if (!currentUser || !active) return [];
    return state.messages
      .filter((m) => (m.from === active && m.to === currentUser.id) || (m.to === active && m.from === currentUser.id))
      .sort((a, b) => a.createdAt - b.createdAt);
  }, [state.messages, currentUser, active]);

  useEffect(() => {
    if (active) markThreadRead(active);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, conversation.length]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [conversation.length]);

  if (!currentUser) {
    return (
      <main className="mx-auto max-w-md px-4 py-20 text-center">
        <MessageCircle className="mx-auto h-10 w-10 text-muted-foreground" />
        <h1 className="mt-4 text-2xl font-bold">Messagerie</h1>
        <p className="mt-2 text-muted-foreground">Connecte-toi pour discuter avec la communauté.</p>
        <Link to="/auth" className="mt-6 inline-block">
          <Button className="bg-accent-gradient text-accent-foreground">Connexion</Button>
        </Link>
      </main>
    );
  }

  const people: Artist[] = state.artists
    .filter((a) => a.id !== currentUser.id && !a.suspended)
    .filter((a) => !q.trim() || a.displayName.toLowerCase().includes(q.toLowerCase()) || a.username.toLowerCase().includes(q.toLowerCase()));

  const other = state.artists.find((a) => a.id === active);

  const send = () => {
    if (!active || !draft.trim()) return;
    if (sendMessage(active, draft)) setDraft("");
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-3xl font-bold">Messages</h1>
      <p className="mt-1 text-sm text-muted-foreground">Discussions privées entre membres VerSlam.</p>

      <div className="mt-6 grid gap-4 md:grid-cols-[280px_1fr]">
        <aside className="rounded-2xl border border-border bg-card p-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Chercher un membre…" className="pl-8" />
          </div>

          {threads.length > 0 && (
            <>
              <div className="mt-4 text-xs uppercase tracking-wider text-muted-foreground">Conversations</div>
              <ul className="mt-2 space-y-1">
                {threads.map((t) => {
                  const a = state.artists.find((x) => x.id === t.id);
                  return (
                    <li key={t.id}>
                      <button
                        onClick={() => setActive(t.id)}
                        className={`flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left text-sm transition-colors ${active === t.id ? "bg-accent/10 text-accent" : "hover:bg-muted/60"}`}
                      >
                        <Avatar a={a} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">{a?.displayName ?? "Membre"}</span>
                          <span className="block truncate text-xs text-muted-foreground">{t.last?.text}</span>
                        </span>
                        {t.unread > 0 && (
                          <span className="rounded-full bg-accent px-1.5 text-[10px] font-bold text-accent-foreground">{t.unread}</span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          )}

          <div className="mt-4 text-xs uppercase tracking-wider text-muted-foreground">Membres</div>
          <ul className="mt-2 max-h-[320px] space-y-1 overflow-y-auto">
            {people.map((a) => (
              <li key={a.id}>
                <button
                  onClick={() => setActive(a.id)}
                  className={`flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left text-sm transition-colors ${active === a.id ? "bg-accent/10 text-accent" : "hover:bg-muted/60"}`}
                >
                  <Avatar a={a} />
                  <span className="truncate">{a.displayName}</span>
                </button>
              </li>
            ))}
          </ul>
        </aside>

        <section className="flex min-h-[420px] flex-col rounded-2xl border border-border bg-card">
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
              </header>
              <div className="flex-1 space-y-2 overflow-y-auto p-4">
                {conversation.length === 0 && (
                  <p className="text-center text-sm text-muted-foreground">Aucun message. Lance le premier vers.</p>
                )}
                {conversation.map((m) => {
                  const mine = m.from === currentUser.id;
                  return (
                    <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                      <div className={`max-w-[75%] rounded-2xl px-3 py-2 text-sm ${mine ? "bg-accent-gradient text-accent-foreground" : "bg-muted"}`}>
                        <p className="whitespace-pre-wrap break-words">{m.text}</p>
                        <p className={`mt-1 text-[10px] ${mine ? "text-accent-foreground/70" : "text-muted-foreground"}`}>{formatTime(m.createdAt)}</p>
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
                    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
                  }}
                  placeholder="Écris ton message…"
                  className="resize-none"
                />
                <Button onClick={send} disabled={!draft.trim()} className="bg-accent-gradient text-accent-foreground">
                  <Send className="h-4 w-4" />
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