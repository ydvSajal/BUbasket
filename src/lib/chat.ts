import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

/** Marketplace and cab chat share one shape; only the tables differ. */
export type ChatKind = "cab" | "market";

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  created_at: string;
  read_at: string | null;
}

export interface ConversationSummary {
  id: string;
  peerId: string;
  context: string;
  lastMessage: string | null;
  lastAt: string;
  lastFromMe: boolean;
  unread: number;
}

// Both message tables have identical columns, so one table type covers both.
const messagesTable = (kind: ChatKind) =>
  (kind === "cab" ? "cab_messages" : "messages") as "cab_messages";
const conversationsTable = (kind: ChatKind) =>
  (kind === "cab" ? "cab_conversations" : "conversations") as "cab_conversations";

// Reusing a channel name while the old one is still closing throws, so each effect gets its own.
const channelName = (prefix: string) => `${prefix}:${Math.random().toString(36).slice(2)}`;

// ponytail: newest 200 only, add paging when a chat actually grows past that.
const HISTORY_LIMIT = 200;

const mergeMessages = (current: Message[], incoming: Message[]) => {
  const byId = new Map(current.map((message) => [message.id, message]));
  incoming.forEach((message) => byId.set(message.id, message));
  return [...byId.values()].sort((a, b) => a.created_at.localeCompare(b.created_at));
};

export const markRead = async (kind: ChatKind, conversationId: string, userId: string) => {
  const { error } = await supabase
    .from(messagesTable(kind))
    .update({ read_at: new Date().toISOString() })
    .eq("conversation_id", conversationId)
    .neq("sender_id", userId)
    .is("read_at", null);
  if (error) throw error;
};

/** Deleting the conversation removes its messages through the foreign key cascade. */
export const deleteConversation = async (kind: ChatKind, conversationId: string) => {
  const { data, error } = await supabase
    .from(conversationsTable(kind))
    .delete()
    .eq("id", conversationId)
    .select("id");
  if (error) throw error;
  if (!data?.length) throw new Error("This chat could not be deleted.");
};

export const fetchProfile = async (profileId: string, userId: string) => {
  const { data } = await supabase.rpc("get_safe_profile", {
    profile_user_id: profileId,
    requesting_user_id: userId,
  });
  return {
    name: data?.[0]?.display_name || "Student",
    avatar: data?.[0]?.avatar_url ?? null,
  };
};

export const useMessages = (kind: ChatKind, conversationId: string, userId: string) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setMessages([]);
    setLoading(true);
    setError(null);

    const receive = (incoming: Message[]) => {
      if (!active) return;
      setMessages((current) => mergeMessages(current, incoming));
      if (incoming.some((m) => m.sender_id !== userId && !m.read_at)) {
        markRead(kind, conversationId, userId).catch(console.error);
      }
    };

    const load = async () => {
      const { data, error: loadError } = await supabase
        .from(messagesTable(kind))
        .select("*")
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: false })
        .limit(HISTORY_LIMIT);
      if (!active) return;
      if (loadError) setError(loadError.message);
      else receive(data as Message[]);
      setLoading(false);
    };

    // Reload once subscribed so nothing sent in between is lost.
    const channel = supabase
      .channel(channelName(`${kind}-thread:${conversationId}`))
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: messagesTable(kind), filter: `conversation_id=eq.${conversationId}` },
        (payload) => receive([payload.new as Message]),
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") load();
      });
    load();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [kind, conversationId, userId]);

  const send = useCallback(
    async (content: string) => {
      const { data, error: sendError } = await supabase
        .from(messagesTable(kind))
        .insert({ conversation_id: conversationId, sender_id: userId, content })
        .select()
        .single();
      if (sendError) throw sendError;
      // Show it straight away; the realtime echo is merged by id.
      setMessages((current) => mergeMessages(current, [data as Message]));
    },
    [kind, conversationId, userId],
  );

  return { messages, loading, error, send };
};

export const useUnreadCount = (kind: ChatKind, userId: string | undefined) => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!userId) {
      setCount(0);
      return;
    }
    // Row level security already limits this to the user's own conversations.
    const load = async () => {
      const { count: unread } = await supabase
        .from(messagesTable(kind))
        .select("id", { count: "exact", head: true })
        .neq("sender_id", userId)
        .is("read_at", null);
      setCount(unread ?? 0);
    };
    load();
    const channel = supabase
      .channel(channelName(`${kind}-unread`))
      .on("postgres_changes", { event: "*", schema: "public", table: messagesTable(kind) }, load)
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [kind, userId]);

  return count;
};

interface ConversationRow {
  id: string;
  updated_at: string;
  user1_id?: string;
  user2_id?: string;
  buyer_id?: string;
  seller_id?: string;
  cab_rides?: { origin: string; destination: string } | null;
  listings?: { title: string; price: number | null } | null;
  messages: Pick<Message, "content" | "created_at" | "sender_id">[];
}

const describe = (kind: ChatKind, row: ConversationRow) => {
  if (kind === "cab") {
    return row.cab_rides ? `${row.cab_rides.origin} to ${row.cab_rides.destination}` : "Ride no longer listed";
  }
  if (!row.listings) return "Listing removed";
  return row.listings.price == null ? row.listings.title : `${row.listings.title}, ₹${row.listings.price}`;
};

export const fetchConversations = async (kind: ChatKind, userId: string): Promise<ConversationSummary[]> => {
  const columns =
    kind === "cab"
      ? "id, updated_at, user1_id, user2_id, cab_rides(origin, destination), messages:cab_messages(content, created_at, sender_id)"
      : "id, updated_at, buyer_id, seller_id, listings(title, price), messages(content, created_at, sender_id)";

  const [conversations, unread] = await Promise.all([
    supabase
      .from(conversationsTable(kind))
      .select(columns)
      .order("created_at", { referencedTable: "messages", ascending: false })
      .limit(1, { referencedTable: "messages" }),
    supabase
      .from(messagesTable(kind))
      .select("conversation_id")
      .neq("sender_id", userId)
      .is("read_at", null),
  ]);
  if (conversations.error) throw conversations.error;
  if (unread.error) throw unread.error;

  return (conversations.data as unknown as ConversationRow[])
    .map((row) => {
      const [last] = row.messages;
      const first = kind === "cab" ? row.user1_id : row.buyer_id;
      const second = kind === "cab" ? row.user2_id : row.seller_id;
      return {
        id: row.id,
        peerId: (first === userId ? second : first) as string,
        context: describe(kind, row),
        lastMessage: last?.content ?? null,
        lastAt: last?.created_at ?? row.updated_at,
        lastFromMe: last?.sender_id === userId,
        unread: unread.data.filter((m) => m.conversation_id === row.id).length,
      };
    })
    .sort((a, b) => b.lastAt.localeCompare(a.lastAt));
};
