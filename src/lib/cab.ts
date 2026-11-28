import { addDays, differenceInMinutes, format, isSameDay } from "date-fns";

/** Suggested pickup and drop points around Bennett University. Users can type anything else. */
export const CAB_LOCATIONS = [
  "Bennett University Gate",
  "Pari Chowk Metro",
  "Knowledge Park II Metro",
  "Botanical Garden Metro",
  "Noida City Centre Metro",
  "Anand Vihar ISBT",
  "New Delhi Railway Station",
  "Hazrat Nizamuddin Station",
  "IGI Airport T1",
  "IGI Airport T3",
];

export interface Ride {
  id: string;
  user_id: string;
  origin: string;
  destination: string;
  ride_date: string;
  ride_time: string;
  seats_available: number;
  note: string | null;
}

export const departureOf = (ride: Pick<Ride, "ride_date" | "ride_time">) =>
  new Date(`${ride.ride_date.slice(0, 10)}T${ride.ride_time.slice(0, 5)}:00`);

/** yyyy-MM-dd in the viewer's timezone. toISOString() would give the UTC day. */
export const toDateInput = (date: Date) => format(date, "yyyy-MM-dd");

const HALF_HOUR = 30 * 60 * 1000;

/** Next half hour after `now`, rolling over to the next day when needed. */
export const nextSlot = (now: Date) => {
  const slot = new Date(Math.floor(now.getTime() / HALF_HOUR + 1) * HALF_HOUR);
  return { date: toDateInput(slot), time: format(slot, "HH:mm") };
};

export const dayLabel = (date: Date, now: Date) => {
  if (isSameDay(date, now)) return "Today";
  if (isSameDay(date, addDays(now, 1))) return "Tomorrow";
  return format(date, "EEE, d MMM");
};

export const timeUntil = (departure: Date, now: Date) => {
  const minutes = differenceInMinutes(departure, now);
  if (departure <= now) return "Departed";
  if (minutes < 60) return `in ${Math.max(minutes, 1)}m`;
  if (minutes < 24 * 60) return `in ${Math.floor(minutes / 60)}h ${minutes % 60}m`;
  return `in ${Math.floor(minutes / (24 * 60))}d`;
};

export const rideSummary = (ride: Ride) =>
  `${ride.origin} to ${ride.destination}, ${format(departureOf(ride), "EEE, d MMM, h:mm a")}`;
