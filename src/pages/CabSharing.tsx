import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { Ban, Calculator, Flag, MessageCircle, MoreVertical, Phone, RefreshCw, Share2, Shield } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import ConfirmDialog, { type Confirmation } from "@/components/ConfirmDialog";
import RequireAuth from "@/components/RequireAuth";
import CabLayout from "@/components/cab/CabLayout";
import RideCard from "@/components/cab/RideCard";
import LocationInput from "@/components/cab/LocationInput";
import PostRideDialog from "@/components/cab/PostRideDialog";
import FareSplitDialog from "@/components/cab/FareSplitDialog";
import { ReportDialog } from "@/components/cab/ReportDialog";
import { EmergencyShareDialog } from "@/components/cab/EmergencyShareDialog";
import { useBlockedUsers } from "@/hooks/useBlockedUsers";
import { useNow } from "@/hooks/useNow";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { dayLabel, departureOf, rideSummary, toDateInput, type Ride } from "@/lib/cab";

interface ListedRide extends Ride {
  user_name: string;
  user_avatar: string | null;
  contact_number: string | null;
  rating_avg?: number | null;
  rating_count?: number;
}

const shareOnWhatsApp = (ride: ListedRide) => {
  const text = `Cab share on BU_Basket: ${rideSummary(ride)}. ${window.location.origin}/cab`;
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
};

const RideBoard = ({ user }: { user: User }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [rides, setRides] = useState<ListedRide[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [day, setDay] = useState("");
  const [fareSeats, setFareSeats] = useState<number | null>(null);
  const [reportRide, setReportRide] = useState<ListedRide | null>(null);
  const [safetyRide, setSafetyRide] = useState<ListedRide | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const { blockedIds, blockUser } = useBlockedUsers(user.id);
  const now = useNow();

  const loadRides = useCallback(async () => {
    setStatus("loading");
    const { data, error } = await supabase.rpc("get_cab_rides");
    if (error) {
      console.error("Error fetching rides:", error);
      setStatus("failed");
      return;
    }
    setRides(data as ListedRide[]);
    setStatus("ready");
  }, []);

  useEffect(() => {
    loadRides();
  }, [loadRides]);

  const removeRide = async (rideId: string) => {
    const { error } = await supabase.from("cab_rides").update({ is_active: false }).eq("id", rideId);
    if (error) {
      toast({ title: "Could not remove ride", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Ride hidden", description: "You can show it again from My rides." });
    loadRides();
  };

  const today = toDateInput(now);
  const tomorrow = toDateInput(new Date(now.getTime() + 24 * 60 * 60 * 1000));
  const matches = (place: string, query: string) => place.toLowerCase().includes(query.trim().toLowerCase());
  const upcoming = rides.filter((ride) => !blockedIds.includes(ride.user_id) && departureOf(ride) > now);
  const visible = upcoming.filter(
    (ride) => matches(ride.origin, from) && matches(ride.destination, to) && (!day || ride.ride_date === day),
  );
  const groups = visible.reduce<Map<string, ListedRide[]>>((map, ride) => {
    const label = dayLabel(departureOf(ride), now);
    return map.set(label, [...(map.get(label) ?? []), ride]);
  }, new Map());
  const filtering = !!(from || to || day);
  const clearFilters = () => {
    setFrom("");
    setTo("");
    setDay("");
  };

  const actionsFor = (ride: ListedRide) => {
    if (ride.user_id === user.id) {
      return (
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            setConfirmation({
              title: "Hide this ride?",
              description: "Others will no longer see it.",
              action: "Hide ride",
              onConfirm: () => removeRide(ride.id),
            })
          }
        >
          Hide
        </Button>
      );
    }
    return (
      <>
        <Button asChild size="sm" className="font-semibold">
          <Link to={`/cab-chat?ride_id=${ride.id}&other_user=${ride.user_id}`}>
            <MessageCircle /> Message
          </Link>
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="icon" className="h-9 w-9" aria-label="More options">
              <MoreVertical />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {ride.contact_number && (
              <DropdownMenuItem asChild>
                <a href={`tel:${ride.contact_number}`}>
                  <Phone className="mr-2 h-4 w-4" /> Call
                </a>
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onClick={() => shareOnWhatsApp(ride)}>
              <Share2 className="mr-2 h-4 w-4" /> Share on WhatsApp
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setFareSeats(ride.seats_available)}>
              <Calculator className="mr-2 h-4 w-4" /> Split fare
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setSafetyRide(ride)}>
              <Shield className="mr-2 h-4 w-4" /> Send to a trusted contact
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setReportRide(ride)}>
              <Flag className="mr-2 h-4 w-4" /> Report
            </DropdownMenuItem>
            <DropdownMenuItem
              className="text-destructive focus:text-destructive"
              onClick={() =>
                setConfirmation({
                  title: `Block ${ride.user_name}?`,
                  description: "You won't see each other's rides or messages. You can unblock them from your profile.",
                  action: "Block",
                  onConfirm: () => blockUser(ride.user_id),
                })
              }
            >
              <Ban className="mr-2 h-4 w-4" /> Block
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </>
    );
  };

  return (
    <>
      <h1 className="sr-only">Available rides</h1>

      <section aria-label="Search rides" className="space-y-3 rounded-xl border bg-card p-4">
        <div className="grid grid-cols-2 gap-3">
          <LocationInput id="search-from" label="From" value={from} onValueChange={setFrom} placeholder="Anywhere" />
          <LocationInput id="search-to" label="To" value={to} onValueChange={setTo} placeholder="Anywhere" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {[
            { label: "Any day", value: "" },
            { label: "Today", value: today },
            { label: "Tomorrow", value: tomorrow },
          ].map((option) => (
            <Button
              key={option.label}
              size="sm"
              variant={day === option.value ? "default" : "outline"}
              aria-pressed={day === option.value}
              onClick={() => setDay(option.value)}
            >
              {option.label}
            </Button>
          ))}
          <Input
            type="date"
            aria-label="Travel date"
            min={today}
            value={day}
            onChange={(event) => setDay(event.target.value)}
            className="h-9 min-w-[9.5rem] flex-1 sm:flex-none"
          />
        </div>
      </section>

      <div className="my-4 flex items-center justify-between">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {status === "ready" && `${visible.length} ride${visible.length === 1 ? "" : "s"}`}
        </p>
        <Button variant="ghost" size="sm" onClick={loadRides} disabled={status === "loading"}>
          <RefreshCw className={status === "loading" ? "animate-spin" : ""} /> Refresh
        </Button>
      </div>

      {status === "loading" && rides.length === 0 ? (
        <div className="space-y-3" role="status" aria-label="Loading rides">
          {[1, 2, 3].map((row) => (
            <div key={row} className="h-40 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      ) : status === "failed" ? (
        <div className="py-16 text-center">
          <p className="mb-4 text-sm text-muted-foreground">Could not load rides. Check your connection.</p>
          <Button variant="outline" onClick={loadRides}>Try again</Button>
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-xl border border-dashed py-14 text-center">
          <p className="font-semibold">{filtering ? "No rides match your search" : "No upcoming rides"}</p>
          <p className="mb-4 mt-1 text-sm text-muted-foreground">Post yours and let others join you.</p>
          <div className="flex justify-center gap-2">
            {filtering && <Button variant="outline" onClick={clearFilters}>Clear search</Button>}
            <Button onClick={() => setSearchParams({ post: "1" })}>Post a ride</Button>
          </div>
        </div>
      ) : (
        [...groups].map(([label, group]) => (
          <section key={label} className="mb-6">
            <h2 className="mb-2 text-sm font-bold uppercase tracking-wide">{label}</h2>
            <div className="space-y-3">
              {group.map((ride) => (
                <RideCard
                  key={ride.id}
                  ride={ride}
                  now={now}
                  poster={{
                    name: ride.user_id === user.id ? "You" : ride.user_name,
                    avatar: ride.user_avatar,
                    rating: ride.rating_avg ?? null,
                    ratingCount: ride.rating_count ?? 0,
                  }}
                  actions={actionsFor(ride)}
                />
              ))}
            </div>
          </section>
        ))
      )}

      <p className="mt-8 text-center text-xs text-muted-foreground">
        Meet in a public place and tell someone your plans before you travel.
      </p>

      <PostRideDialog
        open={searchParams.get("post") === "1"}
        userId={user.id}
        onOpenChange={(open) => setSearchParams(open ? { post: "1" } : {}, { replace: true })}
        onPosted={loadRides}
      />
      {fareSeats !== null && <FareSplitDialog seats={fareSeats} onClose={() => setFareSeats(null)} />}
      {reportRide && (
        <ReportDialog
          open
          onOpenChange={(open) => !open && setReportRide(null)}
          reporterId={user.id}
          reportedUserId={reportRide.user_id}
          itemType="cab_ride"
          itemId={reportRide.id}
        />
      )}
      {safetyRide && (
        <EmergencyShareDialog
          open
          onOpenChange={(open) => !open && setSafetyRide(null)}
          rideOrigin={safetyRide.origin}
          rideDestination={safetyRide.destination}
          rideDate={dayLabel(departureOf(safetyRide), now)}
          rideTime={safetyRide.ride_time.slice(0, 5)}
          riderName={safetyRide.user_name}
        />
      )}
      <ConfirmDialog confirmation={confirmation} onClose={() => setConfirmation(null)} />
    </>
  );
};

const CabSharing = () => (
  <CabLayout>
    <Helmet>
      <title>Cab Pool — BU_Basket</title>
      <meta name="description" content="Find students heading your way and share the cab fare." />
    </Helmet>
    <RequireAuth message="Rides and phone numbers are visible to signed-in students only.">
      {(user) => <RideBoard user={user} />}
    </RequireAuth>
  </CabLayout>
);

export default CabSharing;
