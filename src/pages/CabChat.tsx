import { useCallback, useState } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { Flag, Star } from "lucide-react";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import RequireAuth from "@/components/RequireAuth";
import ChatGate from "@/components/chat/ChatGate";
import ChatThread from "@/components/chat/ChatThread";
import { RateUserDialog } from "@/components/cab/RateUserDialog";
import { ReportDialog } from "@/components/cab/ReportDialog";
import { useCabTheme } from "@/hooks/useCabTheme";
import { supabase } from "@/integrations/supabase/client";
import { fetchProfile } from "@/lib/chat";
import { rideSummary } from "@/lib/cab";

const BACK = "/cab-conversations";

const startConversation = async (rideId: string, otherUserId: string) => {
  const call = () =>
    supabase.rpc("start_cab_conversation", { p_cab_ride_id: rideId, p_other_user_id: otherUserId });
  let result = await call();
  // Two parallel calls can race on the unique key; the second try finds the row.
  if (result.error?.code === "23505") result = await call();
  if (result.error) throw new Error(result.error.message);
  return result.data as string;
};

const loadDetails = async (conversationId: string, userId: string) => {
  const { data, error } = await supabase
    .from("cab_conversations")
    .select("id, user1_id, user2_id, cab_ride_id, cab_rides(id, user_id, origin, destination, ride_date, ride_time, seats_available, note)")
    .eq("id", conversationId)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("This chat no longer exists.");
  const peerId = data.user1_id === userId ? data.user2_id : data.user1_id;
  const ride = data.cab_rides;
  return {
    id: data.id,
    rideId: data.cab_ride_id,
    peer: { id: peerId, ...(await fetchProfile(peerId, userId)) },
    subtitle: ride ? rideSummary(ride) : "Ride no longer listed",
  };
};

type Details = Awaited<ReturnType<typeof loadDetails>>;

const Thread = ({ details, userId }: { details: Details; userId: string }) => {
  const [dialog, setDialog] = useState<"rate" | "report" | null>(null);
  const close = (open: boolean) => !open && setDialog(null);

  return (
    <>
      <ChatThread
        kind="cab"
        conversationId={details.id}
        userId={userId}
        peer={details.peer}
        subtitle={details.subtitle}
        backTo={BACK}
        menuItems={
          <>
            <DropdownMenuItem onClick={() => setDialog("rate")}>
              <Star className="mr-2 h-4 w-4" /> Rate
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setDialog("report")}>
              <Flag className="mr-2 h-4 w-4" /> Report
            </DropdownMenuItem>
          </>
        }
      />
      <RateUserDialog
        open={dialog === "rate"}
        onOpenChange={close}
        raterId={userId}
        ratedUserId={details.peer.id}
        ratedUserName={details.peer.name}
        contextType="cab_ride"
        contextId={details.rideId ?? details.id}
      />
      <ReportDialog
        open={dialog === "report"}
        onOpenChange={close}
        reporterId={userId}
        reportedUserId={details.peer.id}
        itemType="user"
        itemId={details.peer.id}
      />
    </>
  );
};

const CabChatRoute = ({ userId }: { userId: string }) => {
  const [searchParams] = useSearchParams();
  const conversationId = searchParams.get("conversation_id");
  const rideId = searchParams.get("ride_id");
  const otherUserId = searchParams.get("other_user");

  const load = useCallback(async () => {
    if (conversationId) return { redirect: null, details: await loadDetails(conversationId, userId) };
    if (rideId && otherUserId) return { redirect: await startConversation(rideId, otherUserId), details: null };
    throw new Error("No chat was selected.");
  }, [conversationId, rideId, otherUserId, userId]);

  if (!conversationId && !rideId) return <Navigate to={BACK} replace />;

  return (
    <ChatGate load={load} backTo={BACK}>
      {({ redirect, details }) =>
        details ? (
          <Thread details={details} userId={userId} />
        ) : (
          <Navigate to={`/cab-chat?conversation_id=${redirect}`} replace />
        )
      }
    </ChatGate>
  );
};

const CabChat = () => {
  useCabTheme();
  return (
    <>
      <Helmet>
        <title>Cab chat — BU_Basket</title>
      </Helmet>
      <RequireAuth message="Sign in to message riders.">
        {(user) => <CabChatRoute userId={user.id} />}
      </RequireAuth>
    </>
  );
};

export default CabChat;
