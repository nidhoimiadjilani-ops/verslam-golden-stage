import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAccountStatus } from "@/lib/accountStatus";

export interface DirectMessage {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  readAt: number | null;
  createdAt: number;
  /** Set while the insert is still in flight (optimistic bubble). */
  pending?: boolean;
}

export interface Thread {
  conversationId: string;
  peerId: string;
  lastMessageAt: number;
  last?: DirectMessage;
  unread: number;
}

interface MessengerValue {
  ready: boolean;
  threads: Thread[];
  unreadTotal: number;
  messagesFor: (conversationId: string) => DirectMessage[];
  threadWith: (peerId: string) => Thread | undefined;
  send: (peerId: string, content: string) => Promise<void>;
  markRead: (conversationId: string) => Promise<void>;
}

const Ctx = createContext<MessengerValue | null>(null);

interface ConvRow { id: string; user_a: string; user_b: string; last_message_at: string }
interface MsgRow {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  read_at: string | null;
  created_at: string;
}

const toDM = (r: MsgRow): DirectMessage => ({
  id: r.id,
  conversationId: r.conversation_id,
  senderId: r.sender_id,
  content: r.content,
  readAt: r.read_at ? new Date(r.read_at).getTime() : null,
  createdAt: new Date(r.created_at).getTime(),
});

export function MessengerProvider({ children }: { children: ReactNode }) {
  const { userId } = useAccountStatus();
  const [convs, setConvs] = useState<ConvRow[]>([]);
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [ready, setReady] = useState(false);
  const convIds = useRef<Set<string>>(new Set());

  const load = useCallback(async (uid: string) => {
    const { data: conversations } = await supabase
      .from("conversations")
      .select("id, user_a, user_b, last_message_at")
      .or(`user_a.eq.${uid},user_b.eq.${uid}`)
      .order("last_message_at", { ascending: false });

    const list = (conversations ?? []) as ConvRow[];
    convIds.current = new Set(list.map((c) => c.id));
    setConvs(list);

    if (list.length === 0) {
      setMessages([]);
      setReady(true);
      return;
    }
    const { data: rows } = await supabase
      .from("direct_messages")
      .select("id, conversation_id, sender_id, content, read_at, created_at")
      .in("conversation_id", list.map((c) => c.id))
      .order("created_at", { ascending: true });
    setMessages(((rows ?? []) as MsgRow[]).map(toDM));
    setReady(true);
  }, []);

  useEffect(() => {
    if (!userId) {
      setConvs([]);
      setMessages([]);
      setReady(false);
      return;
    }
    void load(userId);

    const channel = supabase
      .channel(`dm:${userId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "direct_messages" },
        (payload) => {
          const row = payload.new as MsgRow;
          setMessages((prev) => {
            if (prev.some((m) => m.id === row.id)) return prev;
            // Replace the optimistic twin, if any.
            const withoutPending = prev.filter(
              (m) => !(m.pending && m.senderId === row.sender_id && m.content === row.content),
            );
            return [...withoutPending, toDM(row)].sort((a, b) => a.createdAt - b.createdAt);
          });
          if (!convIds.current.has(row.conversation_id)) void load(userId);
        },
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "direct_messages" },
        (payload) => {
          const row = payload.new as MsgRow;
          setMessages((prev) => prev.map((m) => (m.id === row.id ? toDM(row) : m)));
        },
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "conversations" },
        () => void load(userId),
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [userId, load]);

  const threads = useMemo<Thread[]>(() => {
    if (!userId) return [];
    return convs
      .map((c) => {
        const mine = messages.filter((m) => m.conversationId === c.id);
        return {
          conversationId: c.id,
          peerId: c.user_a === userId ? c.user_b : c.user_a,
          lastMessageAt: mine.length ? mine[mine.length - 1]!.createdAt : new Date(c.last_message_at).getTime(),
          last: mine[mine.length - 1],
          unread: mine.filter((m) => m.senderId !== userId && !m.readAt).length,
        };
      })
      .sort((a, b) => b.lastMessageAt - a.lastMessageAt);
  }, [convs, messages, userId]);

  const ensureConversation = useCallback(
    async (peerId: string): Promise<string> => {
      if (!userId) throw new Error("Connecte-toi pour envoyer un message.");
      const existing = convs.find((c) => c.user_a === peerId || c.user_b === peerId);
      if (existing) return existing.id;

      const { data: found } = await supabase
        .from("conversations")
        .select("id, user_a, user_b, last_message_at")
        .or(
          `and(user_a.eq.${userId},user_b.eq.${peerId}),and(user_a.eq.${peerId},user_b.eq.${userId})`,
        )
        .maybeSingle();
      if (found) {
        setConvs((prev) => (prev.some((c) => c.id === found.id) ? prev : [found as ConvRow, ...prev]));
        convIds.current.add(found.id);
        return found.id;
      }

      // The table enforces `user_a < user_b` so a pair has exactly one row.
      const [a, z] = userId < peerId ? [userId, peerId] : [peerId, userId];
      const { data: created, error } = await supabase
        .from("conversations")
        .insert({ user_a: a, user_b: z })
        .select("id, user_a, user_b, last_message_at")
        .single();
      if (error || !created) throw new Error(error?.message ?? "Conversation impossible.");
      setConvs((prev) => [created as ConvRow, ...prev]);
      convIds.current.add(created.id);
      return created.id;
    },
    [convs, userId],
  );

  const send = useCallback(
    async (peerId: string, content: string) => {
      const text = content.trim();
      if (!userId || !text) return;
      const conversationId = await ensureConversation(peerId);
      const optimisticId = `pending-${Date.now()}`;
      setMessages((prev) => [
        ...prev,
        { id: optimisticId, conversationId, senderId: userId, content: text, readAt: null, createdAt: Date.now(), pending: true },
      ]);
      const { data, error } = await supabase
        .from("direct_messages")
        .insert({ conversation_id: conversationId, sender_id: userId, content: text })
        .select("id, conversation_id, sender_id, content, read_at, created_at")
        .single();
      if (error || !data) {
        setMessages((prev) => prev.filter((m) => m.id !== optimisticId));
        throw new Error(error?.message ?? "Message non envoyé.");
      }
      setMessages((prev) => {
        const rest = prev.filter((m) => m.id !== optimisticId && m.id !== data.id);
        return [...rest, toDM(data as MsgRow)].sort((a, b) => a.createdAt - b.createdAt);
      });
    },
    [ensureConversation, userId],
  );

  const markRead = useCallback(
    async (conversationId: string) => {
      if (!userId) return;
      const targets = messages.filter(
        (m) => m.conversationId === conversationId && m.senderId !== userId && !m.readAt && !m.pending,
      );
      if (targets.length === 0) return;
      const now = Date.now();
      setMessages((prev) =>
        prev.map((m) => (targets.some((t) => t.id === m.id) ? { ...m, readAt: now } : m)),
      );
      await supabase
        .from("direct_messages")
        .update({ read_at: new Date(now).toISOString() })
        .in("id", targets.map((t) => t.id));
    },
    [messages, userId],
  );

  const value = useMemo<MessengerValue>(
    () => ({
      ready,
      threads,
      unreadTotal: threads.reduce((n, t) => n + t.unread, 0),
      messagesFor: (id: string) => messages.filter((m) => m.conversationId === id),
      threadWith: (peerId: string) => threads.find((t) => t.peerId === peerId),
      send,
      markRead,
    }),
    [ready, threads, messages, send, markRead],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useMessenger(): MessengerValue {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useMessenger must be used inside MessengerProvider");
  return ctx;
}
