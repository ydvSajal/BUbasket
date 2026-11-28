import type { ReactNode } from "react";
import { Link, NavLink } from "react-router-dom";
import { Car, ClipboardList, MessageCircle, Plus, Search, ShoppingBasket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useCabTheme } from "@/hooks/useCabTheme";
import { useUnreadCount } from "@/lib/chat";

const LINKS = [
  { to: "/cab", label: "Rides", icon: Search },
  { to: "/cab-conversations", label: "Chats", icon: MessageCircle },
  { to: "/my-cab-rides", label: "My rides", icon: ClipboardList },
];

const UnreadDot = ({ count }: { count: number }) =>
  count > 0 ? (
    <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
      {count > 99 ? "99+" : count}
      <span className="sr-only"> unread messages</span>
    </span>
  ) : null;

/** Header on large screens, bottom tab bar on phones. */
const CabLayout = ({ children }: { children: ReactNode }) => {
  useCabTheme();
  const { user } = useAuth();
  const unread = useUnreadCount("cab", user?.id);

  return (
    <div className="flex min-h-[100dvh] flex-col bg-background">
      <header className="sticky top-0 z-40 bg-foreground text-background">
        <div className="mx-auto flex h-14 max-w-3xl items-center gap-6 px-4">
          <Link to="/cab" className="flex items-center gap-2 text-lg font-bold">
            <span className="rounded-md bg-primary p-1 text-primary-foreground">
              <Car className="h-4 w-4" />
            </span>
            CabPool
          </Link>
          <nav className="hidden items-center gap-5 text-sm font-medium sm:flex">
            {LINKS.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                end
                className={({ isActive }) =>
                  `relative py-1 ${isActive ? "border-b-2 border-primary" : "opacity-70 hover:opacity-100"}`
                }
              >
                {label}
                {to === "/cab-conversations" && <UnreadDot count={unread} />}
              </NavLink>
            ))}
          </nav>
          <Link to="/" className="ml-auto flex items-center gap-1.5 text-sm opacity-70 hover:opacity-100">
            <ShoppingBasket className="h-4 w-4" />
            Marketplace
          </Link>
          <Button asChild size="sm" className="hidden sm:inline-flex">
            <Link to="/cab?post=1">
              <Plus /> Post ride
            </Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-28 pt-5 sm:pb-12">{children}</main>

      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t bg-card pb-[env(safe-area-inset-bottom)] sm:hidden">
        {LINKS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 py-2.5 text-xs font-medium ${
                isActive ? "text-foreground" : "text-muted-foreground"
              }`
            }
          >
            <span className="relative">
              <Icon className="h-5 w-5" />
              {to === "/cab-conversations" && <UnreadDot count={unread} />}
            </span>
            {label}
          </NavLink>
        ))}
        <Link to="/cab?post=1" className="flex flex-col items-center gap-1 py-2.5 text-xs font-semibold">
          <span className="rounded-full bg-primary px-3 text-primary-foreground">
            <Plus className="h-5 w-5" />
          </span>
          Post
        </Link>
      </nav>
    </div>
  );
};

export default CabLayout;
