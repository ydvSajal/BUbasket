import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ChatGateProps<T> {
  /** Must be stable (useCallback), because a new function reloads the chat. */
  load: () => Promise<T>;
  backTo: string;
  children: (data: T) => React.ReactNode;
}

/** Loading and error states shared by both chat pages. */
function ChatGate<T>({ load, backTo, children }: ChatGateProps<T>) {
  const [state, setState] = useState<{ data?: T; error?: string }>({});

  useEffect(() => {
    let active = true;
    setState({});
    load().then(
      (data) => active && setState({ data }),
      (error) => active && setState({ error: (error as Error).message }),
    );
    return () => {
      active = false;
    };
  }, [load]);

  if (state.error) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 text-center">
        <h1 className="text-xl font-semibold">Could not open this chat</h1>
        <p className="max-w-sm text-sm text-muted-foreground">{state.error}</p>
        <Button asChild variant="outline">
          <Link to={backTo}>Back to chats</Link>
        </Button>
      </div>
    );
  }

  if (state.data === undefined) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center" role="status">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        <span className="sr-only">Opening chat</span>
      </div>
    );
  }

  return <>{children(state.data)}</>;
}

export default ChatGate;
