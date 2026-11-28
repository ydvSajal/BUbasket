import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { format, isSameDay } from "date-fns";
import { ArrowLeft, Ban, Loader2, MoreVertical, SendHorizontal, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { deleteConversation, useMessages, type ChatKind } from "@/lib/chat";
import { dayLabel } from "@/lib/cab";

interface ChatThreadProps {
  kind: ChatKind;
  conversationId: string;
  userId: string;
  peer: { id: string; name: string; avatar: string | null };
  subtitle: ReactNode;
  backTo: string;
  menuItems?: ReactNode;
}

const ChatThread = ({ kind, conversationId, userId, peer, subtitle, backTo, menuItems }: ChatThreadProps) => {
  const navigate = useNavigate();
  const { messages, loading, error, send } = useMessages(kind, conversationId, userId);
  const { isBlocked, blockUser, unblockUser } = useBlockedUsers(userId);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const blocked = isBlocked(peer.id);

  useEffect(() => {
    const list = scrollRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages.length]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const content = draft.trim();
    if (!content || sending) return;
    setSending(true);
    setDraft("");
    try {
      await send(content);
    } catch (sendError) {
      setDraft(content);
      const refused = (sendError as { code?: string }).code === "42501";
      toast({
        title: "Message not sent",
        description: refused ? "You can't message this person." : "Check your connection and try again.",
        variant: "destructive",
      });
    } finally {
      setSending(false);
    }
  };

  const removeChat = async () => {
    try {
      await deleteConversation(kind, conversationId);
      toast({ title: "Chat deleted" });
      navigate(backTo);
    } catch (deleteError) {
      toast({ title: "Could not delete chat", description: (deleteError as Error).message, variant: "destructive" });
    }
  };

  return (
    <div className="mx-auto flex h-[100dvh] w-full max-w-2xl flex-col bg-background sm:border-x">
      <header className="flex items-center gap-3 border-b px-2 py-2">
        <Button asChild variant="ghost" size="icon">
          <Link to={backTo} aria-label="Back to chats">
            <ArrowLeft />
          </Link>
        </Button>
        <PersonAvatar name={peer.name} src={peer.avatar} />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-base font-semibold">{peer.name}</h1>
          <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Chat options">
              <MoreVertical />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {menuItems}
            {blocked ? (
              <DropdownMenuItem onClick={() => unblockUser(peer.id)}>
                <Ban className="mr-2 h-4 w-4" /> Unblock
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem
                onClick={() =>
                  setConfirmation({
                    title: `Block ${peer.name}?`,
                    description: "Neither of you can send messages. You can unblock them from your profile.",
                    action: "Block",
                    onConfirm: () => blockUser(peer.id),
                  })
                }
              >
                <Ban className="mr-2 h-4 w-4" /> Block
              </DropdownMenuItem>
            )}
            <DropdownMenuItem
              className="text-destructive focus:text-destructive"
              onClick={() =>
                setConfirmation({
                  title: "Delete this chat?",
                  description: "All messages are removed for both of you. This cannot be undone.",
                  action: "Delete",
                  onConfirm: removeChat,
                })
              }
            >
              <Trash2 className="mr-2 h-4 w-4" /> Delete chat
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-4 py-4" role="log" aria-live="polite">
        {loading && messages.length === 0 ? (
          <Loader2 className="mx-auto mt-8 h-5 w-5 animate-spin text-muted-foreground" />
        ) : error ? (
          <p className="mt-8 text-center text-sm text-destructive">Could not load messages: {error}</p>
        ) : messages.length === 0 ? (
          <p className="mt-8 text-center text-sm text-muted-foreground">No messages yet. Say hello.</p>
        ) : (
          <ul className="space-y-2">
            {messages.map((message, index) => {
              const mine = message.sender_id === userId;
              const sentAt = new Date(message.created_at);
              const newDay = index === 0 || !isSameDay(sentAt, new Date(messages[index - 1].created_at));
              return (
                <li key={message.id}>
                  {newDay && (
                    <p className="py-3 text-center text-xs font-medium text-muted-foreground">
                      {dayLabel(sentAt, new Date())}
                    </p>
                  )}
                  <div
                    className={`w-fit max-w-[80%] rounded-2xl px-3.5 py-2 ${
                      mine ? "ml-auto rounded-br-sm bg-primary text-primary-foreground" : "rounded-bl-sm bg-muted"
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words text-sm">{message.content}</p>
                    <p className="mt-0.5 text-right text-[11px] opacity-70">{format(sentAt, "h:mm a")}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {blocked ? (
        <p className="border-t px-4 py-4 text-center text-sm text-muted-foreground">You blocked this person.</p>
      ) : (
        <form onSubmit={handleSubmit} className="flex gap-2 border-t p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <Input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Message"
            aria-label="Message"
            maxLength={2000}
            className="h-11 flex-1 text-base"
          />
          <Button type="submit" size="icon" className="h-11 w-11" disabled={!draft.trim() || sending} aria-label="Send">
            <SendHorizontal />
          </Button>
        </form>
      )}

      <ConfirmDialog confirmation={confirmation} onClose={() => setConfirmation(null)} />
    </div>
  );
};

export default ChatThread;
