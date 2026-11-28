import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import type { User } from "@supabase/supabase-js";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";

interface RequireAuthProps {
  message: string;
  children: (user: User) => ReactNode;
}

/** Waits for the session before deciding, so signed-in users never see a login prompt. */
const RequireAuth = ({ message, children }: RequireAuthProps) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center" role="status">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        <span className="sr-only">Loading</span>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-sm flex-col items-center justify-center gap-4 px-4 text-center">
        <h1 className="text-xl font-semibold">Sign in to continue</h1>
        <p className="text-sm text-muted-foreground">{message}</p>
        <Button asChild>
          <Link to="/login">Sign in with your college email</Link>
        </Button>
        <Link to="/" className="text-sm text-muted-foreground underline underline-offset-4">
          Back to home
        </Link>
      </div>
    );
  }

  return <>{children(user)}</>;
};

export default RequireAuth;
