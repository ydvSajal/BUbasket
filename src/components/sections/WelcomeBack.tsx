import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { ShoppingBag, MessageCircle, Plus } from "lucide-react";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

const WelcomeBack = () => {
  const { user } = useAuth();
  const [displayName, setDisplayName] = useState<string>('Student');
  
  useEffect(() => {
    const fetchDisplayName = async () => {
      if (!user?.id) return;
      
      try {
        const { data, error } = await supabase.rpc('get_safe_profile', {
          profile_user_id: user.id,
          requesting_user_id: user.id
        });
        
        if (!error && data && data.length > 0 && data[0].display_name) {
          setDisplayName(data[0].display_name);
        } else {
          // Fallback to email username
          setDisplayName(user.email?.split('@')[0] || 'Student');
        }
      } catch (error) {
        console.warn('Error fetching profile:', error);
        // Fallback to email username
        setDisplayName(user.email?.split('@')[0] || 'Student');
      }
    };

    fetchDisplayName();
  }, [user]);
  
  if (!user) return null;

  return (
    <section className="mx-auto max-w-6xl px-4 pb-20">
      <div className="rounded-3xl border bg-card px-6 py-12 text-center">
        <h2 className="text-3xl font-bold tracking-tight">
          Welcome back, <span className="text-gradient-primary">{displayName}</span>
        </h2>
        <p className="mt-2 text-muted-foreground">Ready to explore what's available on campus today?</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button asChild variant="hero" size="lg">
            <Link to="/listings">
              <ShoppingBag /> Browse items
            </Link>
          </Button>
          <Button asChild variant="successGradient" size="lg">
            <Link to="/sell">
              <Plus /> Sell something
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="rounded-full">
            <Link to="/conversations">
              <MessageCircle /> Messages
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
};

export default WelcomeBack;
