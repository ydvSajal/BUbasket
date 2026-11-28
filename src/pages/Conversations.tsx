import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import RequireAuth from "@/components/RequireAuth";
import ConversationList from "@/components/chat/ConversationList";

const Conversations = () => (
  <div className="flex min-h-screen flex-col bg-background">
    <Helmet>
      <title>Messages — BU_Basket</title>
    </Helmet>
    <Navbar />
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6">
      <h1 className="mb-4 text-2xl font-bold">Messages</h1>
      <RequireAuth message="Sign in to see your messages.">
        {(user) => (
          <ConversationList
            kind="market"
            userId={user.id}
            chatPath="/chat"
            empty={
              <div className="rounded-xl border border-dashed py-14 text-center">
                <p className="font-semibold">No messages yet</p>
                <p className="mb-4 mt-1 text-sm text-muted-foreground">Message a seller from a listing to start a chat.</p>
                <Button asChild>
                  <Link to="/listings">Browse listings</Link>
                </Button>
              </div>
            }
          />
        )}
      </RequireAuth>
    </main>
    <Footer />
  </div>
);

export default Conversations;
