import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { Button } from "@/components/ui/button";
import RequireAuth from "@/components/RequireAuth";
import ConversationList from "@/components/chat/ConversationList";
import CabLayout from "@/components/cab/CabLayout";

const CabConversations = () => (
  <CabLayout>
    <Helmet>
      <title>Cab chats — BU_Basket</title>
    </Helmet>
    <h1 className="mb-4 text-2xl font-bold">Chats</h1>
    <RequireAuth message="Sign in to see your ride chats.">
      {(user) => (
        <ConversationList
          kind="cab"
          userId={user.id}
          chatPath="/cab-chat"
          empty={
            <div className="rounded-xl border border-dashed py-14 text-center">
              <p className="font-semibold">No chats yet</p>
              <p className="mb-4 mt-1 text-sm text-muted-foreground">Message someone from a ride to start one.</p>
              <Button asChild>
                <Link to="/cab">Find a ride</Link>
              </Button>
            </div>
          }
        />
      )}
    </RequireAuth>
  </CabLayout>
);

export default CabConversations;
