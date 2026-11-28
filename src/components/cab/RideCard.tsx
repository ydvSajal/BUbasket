import type { ReactNode } from "react";
import { format } from "date-fns";
import { Star, Users } from "lucide-react";
import PersonAvatar from "@/components/PersonAvatar";
import { departureOf, timeUntil, type Ride } from "@/lib/cab";

interface RideCardProps {
  ride: Ride;
  now: Date;
  /** Shown instead of the countdown, for example "Hidden". */
  status?: string;
  poster?: { name: string; avatar: string | null; rating: number | null; ratingCount: number };
  actions: ReactNode;
}

/** Departure time leads: it is the first thing riders compare. */
const RideCard = ({ ride, now, status, poster, actions }: RideCardProps) => {
  const departure = departureOf(ride);
  const soon = departure > now && departure.getTime() - now.getTime() < 60 * 60 * 1000;

  return (
    <article className="rounded-xl border bg-card p-4">
      <div className="flex gap-4">
        <div className="w-[4.5rem] shrink-0">
          <p className="text-2xl font-bold tabular-nums leading-tight">{format(departure, "h:mm")}</p>
          <p className="text-xs font-semibold uppercase text-muted-foreground">{format(departure, "a")}</p>
          <p
            className={`mt-1.5 inline-block rounded px-1.5 py-0.5 text-xs font-medium ${
              soon && !status ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
            }`}
          >
            {status ?? timeUntil(departure, now)}
          </p>
        </div>

        <ol className="relative min-w-0 flex-1 space-y-3 before:absolute before:bottom-3 before:left-[5px] before:top-3 before:w-px before:bg-border">
          <li className="relative flex gap-3">
            <span className="mt-1.5 h-[11px] w-[11px] shrink-0 rounded-full border-2 border-foreground bg-card" />
            <span className="break-words font-medium">
              <span className="sr-only">From </span>
              {ride.origin}
            </span>
          </li>
          <li className="relative flex gap-3">
            <span className="mt-1.5 h-[11px] w-[11px] shrink-0 rounded-sm bg-foreground" />
            <span className="break-words font-medium">
              <span className="sr-only">To </span>
              {ride.destination}
            </span>
          </li>
        </ol>
      </div>

      {ride.note && <p className="mt-3 break-words text-sm text-muted-foreground">{ride.note}</p>}

      <div className="mt-4 flex flex-wrap items-center gap-3 border-t pt-3">
        {poster && (
          <div className="flex min-w-0 items-center gap-2">
            <PersonAvatar name={poster.name} src={poster.avatar} className="h-8 w-8" />
            <span className="truncate text-sm font-medium">{poster.name}</span>
            {poster.rating != null && poster.ratingCount > 0 && (
              <span className="flex items-center gap-0.5 text-sm">
                <Star className="h-3.5 w-3.5 fill-primary text-primary" />
                {Number(poster.rating).toFixed(1)}
                <span className="text-muted-foreground">({poster.ratingCount})</span>
              </span>
            )}
          </div>
        )}
        <span className="flex items-center gap-1 text-sm text-muted-foreground">
          <Users className="h-4 w-4" />
          {ride.seats_available} seat{ride.seats_available === 1 ? "" : "s"}
        </span>
        <div className="ml-auto flex items-center gap-2">{actions}</div>
      </div>
    </article>
  );
};

export default RideCard;
