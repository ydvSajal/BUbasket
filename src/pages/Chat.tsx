import { useCallback } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import RequireAuth from "@/components/RequireAuth";
import ChatGate from "@/components/chat/ChatGate";
import ChatThread from "@/components/chat/ChatThread";
import { supabase } from "@/integrations/supabase/client";
import { fetchProfile } from "@/lib/chat";

const BACK = "/conversations";

const findOrCreate = async (listingId: string, buyerId: string) => {
  const { data: listing, error: listingError } = await supabase
    .from("listings")
    .select("seller_id")
    .eq("id", listingId)
    .maybeSingle();
  if (listingError) throw listingError;
  if (!listing) throw new Error("This listing no longer exists.");
  if (listing.seller_id === buyerId) throw new Error("This is your own listing.");

  const find = () =>
    supabase
      .from("conversations")
      .select("id")
      .eq("listing_id", listingId)
      .eq("buyer_id", buyerId)
      .eq("seller_id", listing.seller_id)
      .maybeSingle();

  const existing = await find();
  if (existing.error) throw existing.error;
  if (existing.data) return existing.data.id;

  const created = await supabase
    .from("conversations")
    .insert({ listing_id: listingId, buyer_id: buyerId, seller_id: listing.seller_id })
    .select("id")
    .single();
  if (!created.error) return created.data.id;
  // Two parallel requests can race on the unique key; the other one won.
  if (created.error.code === "23505") {
    const winner = await find();
    if (winner.data) return winner.data.id;
  }
  if (created.error.code === "42501") throw new Error("You can't message this seller.");
  throw new Error(created.error.message);
};

const loadDetails = async (conversationId: string, userId: string) => {
  const { data, error } = await supabase
    .from("conversations")
    .select("id, buyer_id, seller_id, listings(title, price)")
    .eq("id", conversationId)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("This chat no longer exists.");
  const isSeller = data.seller_id === userId;
  const peerId = isSeller ? data.buyer_id : data.seller_id;
  const listing = data.listings;
  const item = listing
    ? [listing.title, listing.price == null ? null : `₹${listing.price}`].filter(Boolean).join(", ")
    : "Listing removed";
  return {
    id: data.id,
    peer: { id: peerId, ...(await fetchProfile(peerId, userId)) },
    subtitle: `${isSeller ? "Buyer" : "Seller"} · ${item}`,
  };
};

const ChatRoute = ({ userId }: { userId: string }) => {
  const [searchParams] = useSearchParams();
  const conversationId = searchParams.get("conversation_id");
  const listingId = searchParams.get("listing_id");

  const load = useCallback(async () => {
    if (conversationId) return { redirect: null, details: await loadDetails(conversationId, userId) };
    if (listingId) return { redirect: await findOrCreate(listingId, userId), details: null };
    throw new Error("No chat was selected.");
  }, [conversationId, listingId, userId]);

  if (!conversationId && !listingId) return <Navigate to={BACK} replace />;

  return (
    <ChatGate load={load} backTo={BACK}>
      {({ redirect, details }) =>
        details ? (
          <ChatThread
            kind="market"
            conversationId={details.id}
            userId={userId}
            peer={details.peer}
            subtitle={details.subtitle}
            backTo={BACK}
          />
        ) : (
          <Navigate to={`/chat?conversation_id=${redirect}`} replace />
        )
      }
    </ChatGate>
  );
};

const Chat = () => (
  <>
    <Helmet>
      <title>Chat — BU_Basket</title>
    </Helmet>
    <RequireAuth message="Sign in to message buyers and sellers.">
      {(user) => <ChatRoute userId={user.id} />}
    </RequireAuth>
  </>
);

export default Chat;
