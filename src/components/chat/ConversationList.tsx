import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { formatDistanceToNowStrict } from "date-fns";
import { Ban, CheckCheck, MoreVertical, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import ConfirmDialog, { type Confirmation } from "@/components/ConfirmDialog";
import PersonAvatar from "@/components/PersonAvatar";
import { useBlockedUsers } from "@/hooks/useBlockedUsers";
import { toast } from "@/hooks/use-toast";
import {
  deleteConversation,
  fetchConversations,
  fetchProfile,
  markRead,
  useUnreadCount,
  type ChatKind,
  type ConversationSummary,
} from "@/lib/chat";

type Conversation = ConversationSummary & { name: string; avatar: string | null };

interface ConversationListProps {
  kind: ChatKind;
  userId: string;
  chatPath: string;
  empty: ReactNode;
}

const ConversationList = ({ kind, userId, chatPath, empty }: ConversationListProps) => {
  const [conversations, setConversations] = useState<Conversation[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const { blockedIds, blockUser } = useBlockedUsers(userId);
  const unreadTotal = useUnreadCount(kind, userId);

  const load = useCallback(async () => {
    try {
      const summaries = await fetchConversations(kind, userId);
      const withPeople = await Promise.all(
        summaries.map(async (summary) => ({ ...summary, ...(await fetchProfile(summary.peerId, userId)) })),
      );
      setConversations(withPeople);
      setFailed(false);
    } catch (error) {
      console.error(error);
      setFailed(true);
    }
  }, [kind, userId]);

  // Reload when the unread total changes so previews stay current.
  useEffect(() => {
    load();
  }, [load, unreadTotal]);

  const run = async (action: () => Promise<unknown>, failure: string) => {
    try {
      await action();
      await load();
    } catch (error) {
      toast({ title: failure, description: (error as Error).message, variant: "destructive" });
    }
  };

  if (failed) {
    return (
      <div className="py-16 text-center">
        <p className="mb-4 text-sm text-muted-foreground">Could not load your chats.</p>
        <Button variant="outline" onClick={load}>Try again</Button>
      </div>
    );
  }

  if (!conversations) {
    return (
      <div className="space-y-2" role="status" aria-label="Loading chats">
        {[1, 2, 3].map((row) => (
          <div key={row} className="h-[72px] animate-pulse rounded-xl bg-muted" />
        ))}
      </div>
    );
  }

  const visible = conversations.filter((conversation) => !blockedIds.includes(conversation.peerId));
  if (visible.length === 0) return <>{empty}</>;

  return (
    <>
      <ul className="divide-y rounded-xl border bg-card">
        {visible.map((conversation) => (
          <li key={conversation.id} className="flex items-center gap-1 pr-2">
            <Link
              to={`${chatPath}?conversation_id=${conversation.id}`}
              className="flex min-w-0 flex-1 items-center gap-3 p-3 hover:bg-muted/50"
            >
              <PersonAvatar name={conversation.name} src={conversation.avatar} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="truncate font-semibold">{conversation.name}</p>
                  <p className="shrink-0 text-xs text-muted-foreground">
                    {formatDistanceToNowStrict(new Date(conversation.lastAt), { addSuffix: true })}
                  </p>
                </div>
                <p className="truncate text-xs text-muted-foreground">{conversation.context}</p>
                <p className={`truncate text-sm ${conversation.unread ? "font-semibold" : "text-muted-foreground"}`}>
                  {conversation.lastMessage
                    ? `${conversation.lastFromMe ? "You: " : ""}${conversation.lastMessage}`
                    : "No messages yet"}
                </p>
              </div>
              {conversation.unread > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-bold text-primary-foreground">
                  {conversation.unread}
                  <span className="sr-only"> unread</span>
                </span>
              )}
            </Link>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label={`Options for chat with ${conversation.name}`}>
                  <MoreVertical />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {conversation.unread > 0 && (
                  <DropdownMenuItem
                    onClick={() => run(() => markRead(kind, conversation.id, userId), "Could not mark as read")}
                  >
                    <CheckCheck className="mr-2 h-4 w-4" /> Mark as read
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem
                  onClick={() =>
                    setConfirmation({
                      title: `Block ${conversation.name}?`,
                      description: "Neither of you can send messages. You can unblock them from your profile.",
                      action: "Block",
                      onConfirm: () => blockUser(conversation.peerId),
                    })
                  }
                >
                  <Ban className="mr-2 h-4 w-4" /> Block
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="text-destructive focus:text-destructive"
                  onClick={() =>
                    setConfirmation({
                      title: "Delete this chat?",
                      description: "All messages are removed for both of you. This cannot be undone.",
                      action: "Delete",
                      onConfirm: () => run(() => deleteConversation(kind, conversation.id), "Could not delete chat"),
                    })
                  }
                >
                  <Trash2 className="mr-2 h-4 w-4" /> Delete chat
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </li>
        ))}
      </ul>
      <ConfirmDialog confirmation={confirmation} onClose={() => setConfirmation(null)} />
    </>
  );
};

export default ConversationList;
