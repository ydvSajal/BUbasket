import { Link, NavLink, useNavigate } from "react-router-dom";
import { ShoppingBasket, LogOut, MessageCircle, User, Store, Menu, Car } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useUnreadCount } from "@/lib/chat";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useState, useEffect } from "react";
import ProfileAvatar from "@/components/profile/ProfileAvatar";

const Navbar = ({ transparent = false }: { transparent?: boolean }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const unreadCount = useUnreadCount("market", user?.id);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrollOpacity, setScrollOpacity] = useState(0);

  useEffect(() => {
    if (!transparent) return;
    const scrollParent = document.querySelector('main');
    if (!scrollParent) return;
    const onScroll = () => {
      const progress = Math.min(scrollParent.scrollTop / 300, 1);
      setScrollOpacity(progress);
    };
    scrollParent.addEventListener('scroll', onScroll, { passive: true });
    return () => scrollParent.removeEventListener('scroll', onScroll);
  }, [transparent]);

  const handleLogout = async () => {
    try {
      await logout();
      toast({
        title: "Logged out",
        description: "You've been successfully logged out.",
      });
      navigate("/");
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to log out. Please try again.",
        variant: "destructive"
      });
    }
  };

  return (
    <header
      className={`${transparent ? 'absolute' : 'sticky'} top-0 z-50 w-full transition-all duration-200 ${
        transparent
          ? scrollOpacity > 0.1
            ? 'border-b border-border/40 backdrop-blur-xl'
            : 'border-transparent'
          : 'border-b border-border/40 bg-background/60 backdrop-blur-xl supports-[backdrop-filter]:bg-background/60'
      }`}
      style={transparent ? { backgroundColor: `hsl(var(--background) / ${scrollOpacity * 0.6})` } : undefined}
    >
      <nav className="mx-auto flex h-12 md:h-14 max-w-7xl items-center justify-between px-4 md:px-6">
        <Link to="/" className="flex items-center gap-1.5 md:gap-2 group">
          <div className="relative">
            <ShoppingBasket className="h-4 w-4 md:h-5 md:w-5 text-brand transition-transform group-hover:scale-110 duration-200" aria-hidden />
            <div className="absolute inset-0 bg-brand/20 blur-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
          </div>
          <span className="text-base md:text-lg font-bold tracking-tight text-gradient-primary">BU_Basket</span>
        </Link>

        <div className="hidden items-center gap-0.5 md:flex">
          <NavLink to="/listings" className={({ isActive }) => `px-2.5 py-1.5 text-xs md:text-sm font-medium rounded-lg transition-all duration-200 ${isActive ? "text-foreground bg-accent" : "text-muted-foreground hover:text-foreground hover:bg-accent/50"}`}>Browse</NavLink>
          {user && (
            <>
              <NavLink to="/conversations" className={({ isActive }) => `relative flex items-center gap-1.5 px-2.5 py-1.5 text-xs md:text-sm font-medium rounded-lg transition-all duration-200 ${isActive ? "text-foreground bg-accent" : "text-muted-foreground hover:text-foreground hover:bg-accent/50"}`}>
                <MessageCircle className="h-3.5 w-3.5 md:h-4 md:w-4" />
                Chats
                {unreadCount > 0 && (
                  <Badge variant="destructive" className="text-[9px] md:text-[10px] px-1 py-0 min-w-[1rem] h-3.5 font-semibold">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </Badge>
                )}
              </NavLink>
              <NavLink to="/my-listings" className={({ isActive }) => `flex items-center gap-1.5 px-2.5 py-1.5 text-xs md:text-sm font-medium rounded-lg transition-all duration-200 ${isActive ? "text-foreground bg-accent" : "text-muted-foreground hover:text-foreground hover:bg-accent/50"}`}>
                <Store className="h-3.5 w-3.5 md:h-4 md:w-4" />
                My Listings
              </NavLink>
            </>
          )}
          <NavLink to="/cab" className={({ isActive }) => `flex items-center gap-1 px-2.5 py-1.5 text-xs md:text-sm font-medium rounded-lg transition-all duration-200 ${isActive ? "text-foreground bg-accent" : "text-muted-foreground hover:text-foreground hover:bg-accent/50"}`}>
            <Car className="h-3.5 w-3.5" />Cab Pool
          </NavLink>
        </div>

        <div className="flex items-center gap-1.5 md:gap-2">
          {/* Mobile Menu */}
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild className="md:hidden">
              <Button variant="ghost" size="icon" className="md:hidden hover:bg-accent h-8 w-8">
                <Menu className="h-4 w-4" />
                <span className="sr-only">Toggle menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[280px] sm:w-[320px]">
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2">
                  <ShoppingBasket className="h-5 w-5 text-brand" />
                  <span className="text-gradient-primary">BU_Basket</span>
                </SheetTitle>
              </SheetHeader>
              <nav className="mt-8 flex flex-col gap-4">
                <Link to="/listings" className="flex items-center gap-2 text-base font-medium py-2" onClick={() => setMobileMenuOpen(false)}>
                  Browse
                </Link>
                {user && (
                  <>
                    <Link to="/conversations" className="flex items-center gap-2 text-base font-medium py-2" onClick={() => setMobileMenuOpen(false)}>
                      <MessageCircle className="h-5 w-5" />
                      Chats
                      {unreadCount > 0 && (
                        <Badge variant="destructive" className="text-xs px-1.5 py-0.5 ml-auto">
                          {unreadCount > 99 ? '99+' : unreadCount}
                        </Badge>
                      )}
                    </Link>
                    <Link to="/my-listings" className="flex items-center gap-2 text-base font-medium py-2" onClick={() => setMobileMenuOpen(false)}>
                      <Store className="h-5 w-5" />
                      My Listings
                    </Link>
                    <Link to="/sell" className="flex items-center gap-2 text-base font-medium py-2" onClick={() => setMobileMenuOpen(false)}>
                      Sell Item
                    </Link>
                    <Link to="/profile" className="flex items-center gap-2 text-base font-medium py-2" onClick={() => setMobileMenuOpen(false)}>
                      <User className="h-5 w-5" />
                      Profile
                    </Link>
                    <Button variant="outline" onClick={() => { handleLogout(); setMobileMenuOpen(false); }} className="mt-4 justify-start">
                      <LogOut className="mr-2 h-4 w-4" />
                      Log out
                    </Button>
                  </>
                )}
                {!user && (
                  <>
                    <Link to="/sell" onClick={() => setMobileMenuOpen(false)}>
                      <Button variant="successGradient" className="w-full">Sell</Button>
                    </Link>
                    <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                      <Button variant="outline" className="w-full">Login</Button>
                    </Link>
                  </>
                )}
                <div className="border-t border-border/40 pt-4 mt-2">
                  <Link to="/cab" className="flex items-center gap-2 text-base font-medium py-2 text-info" onClick={() => setMobileMenuOpen(false)}>
                    <Car className="h-5 w-5" />
                    Cab Pool →
                  </Link>
                </div>
              </nav>
            </SheetContent>
          </Sheet>

          {user ? (
            <>
              <Link to="/sell" className="hidden md:block"><Button variant="successGradient" size="sm" className="font-medium shadow-lg shadow-success/20 hover:shadow-xl hover:shadow-success/30 transition-all duration-200 h-8 text-xs">Sell</Button></Link>
              
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-8 w-8 rounded-full hover:bg-accent transition-colors duration-200">
                    <ProfileAvatar size="sm" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end" forceMount>
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none">
                        {user.email?.split('@')[0]}
                      </p>
                      <p className="text-xs leading-none text-muted-foreground">
                        {user.email}
                      </p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link to="/profile" className="flex items-center">
                      <User className="mr-2 h-4 w-4" />
                      <span>Profile</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout}>
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Log out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <>
              <Link to="/sell" className="hidden md:block"><Button variant="successGradient" size="sm" className="shadow-lg shadow-success/20 hover:shadow-xl hover:shadow-success/30 transition-all duration-200 h-8 text-xs">Sell</Button></Link>
              <Link to="/login"><Button variant="outline" size="sm" className="border-border/60 hover:bg-accent transition-colors duration-200 h-8 text-xs">Login</Button></Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
};

export default Navbar;
