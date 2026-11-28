import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { Eye, EyeOff, Trash2 } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import ConfirmDialog, { type Confirmation } from "@/components/ConfirmDialog";
import RequireAuth from "@/components/RequireAuth";
import CabLayout from "@/components/cab/CabLayout";
import RideCard from "@/components/cab/RideCard";
import { useNow } from "@/hooks/useNow";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { departureOf, type Ride } from "@/lib/cab";

type OwnRide = Ride & { is_active: boolean };

const OwnRides = ({ user }: { user: User }) => {
  const [rides, setRides] = useState<OwnRide[] | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const now = useNow();

  const loadRides = useCallback(async () => {
    const { data, error } = await supabase
      .from("cab_rides")
      .select("id, user_id, origin, destination, ride_date, ride_time, seats_available, note, is_active")
      .eq("user_id", user.id)
      .order("ride_date")
      .order("ride_time");
    if (error) toast({ title: "Could not load your rides", description: error.message, variant: "destructive" });
    setRides(data ?? []);
  }, [user.id]);

  useEffect(() => {
    loadRides();
  }, [loadRides]);

  const change = async (request: PromiseLike<{ error: { message: string } | null }>, success: string) => {
    const { error } = await request;
    if (error) {
      toast({ title: "Something went wrong", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: success });
    loadRides();
  };

  if (!rides) return <div className="h-40 animate-pulse rounded-xl bg-muted" role="status" aria-label="Loading rides" />;

  const upcoming = rides.filter((ride) => departureOf(ride) > now);
  const past = rides.filter((ride) => departureOf(ride) <= now).reverse();

  const list = (items: OwnRide[], isPast: boolean) =>
    items.length === 0 ? (
      <div className="rounded-xl border border-dashed py-14 text-center">
        <p className="font-semibold">{isPast ? "No past rides" : "No upcoming rides"}</p>
        {!isPast && (
          <Button asChild className="mt-4">
            <Link to="/cab?post=1">Post a ride</Link>
          </Button>
        )}
      </div>
    ) : (
      <div className="space-y-3">
        {items.map((ride) => (
          <RideCard
            key={ride.id}
            ride={ride}
            now={now}
            status={!isPast && !ride.is_active ? "Hidden" : undefined}
            actions={
              <>
                {!isPast && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      change(
                        supabase.from("cab_rides").update({ is_active: !ride.is_active }).eq("id", ride.id),
                        ride.is_active ? "Ride hidden" : "Ride visible again",
                      )
                    }
                  >
                    {ride.is_active ? <EyeOff /> : <Eye />}
                    {ride.is_active ? "Hide" : "Show"}
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:text-destructive"
                  onClick={() =>
                    setConfirmation({
                      title: "Delete this ride?",
                      description: "This cannot be undone.",
                      action: "Delete",
                      onConfirm: () => change(supabase.from("cab_rides").delete().eq("id", ride.id), "Ride deleted"),
                    })
                  }
                >
                  <Trash2 /> Delete
                </Button>
              </>
            }
          />
        ))}
      </div>
    );

  return (
    <>
      <Tabs defaultValue="upcoming">
        <TabsList className="mb-4 grid w-full grid-cols-2">
          <TabsTrigger value="upcoming">Upcoming ({upcoming.length})</TabsTrigger>
          <TabsTrigger value="past">Past ({past.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="upcoming">{list(upcoming, false)}</TabsContent>
        <TabsContent value="past">{list(past, true)}</TabsContent>
      </Tabs>
      <ConfirmDialog confirmation={confirmation} onClose={() => setConfirmation(null)} />
    </>
  );
};

const MyCabRides = () => (
  <CabLayout>
    <Helmet>
      <title>My rides — BU_Basket</title>
    </Helmet>
    <h1 className="mb-4 text-2xl font-bold">My rides</h1>
    <RequireAuth message="Sign in to manage the rides you posted.">
      {(user) => <OwnRides user={user} />}
    </RequireAuth>
  </CabLayout>
);

export default MyCabRides;
