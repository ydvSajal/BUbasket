import { useState, type FormEvent } from "react";
import { Loader2, LocateFixed } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import LocationInput from "@/components/cab/LocationInput";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { departureOf, nextSlot, toDateInput } from "@/lib/cab";

const SEAT_OPTIONS = [1, 2, 3, 4];

const placeName = async ({ latitude, longitude }: GeolocationCoordinates) => {
  const response = await fetch(
    `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json&addressdetails=1`,
  );
  if (!response.ok) throw new Error("Reverse lookup failed");
  const { address, display_name } = await response.json();
  return (
    address?.suburb || address?.neighbourhood || display_name?.split(",").slice(0, 2).join(",") || ""
  ).slice(0, 80);
};

const PostRideForm = ({ userId, onPosted }: { userId: string; onPosted: () => void }) => {
  // Mounted each time the dialog opens, so the defaults are always current.
  const [initial] = useState(() => nextSlot(new Date()));
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [date, setDate] = useState(initial.date);
  const [time, setTime] = useState(initial.time);
  const [seats, setSeats] = useState(1);
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [locating, setLocating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [problem, setProblem] = useState("");

  const fillFromLocation = () => {
    const fail = () => {
      setLocating(false);
      toast({ title: "Could not get your location", description: "Type the pickup point instead.", variant: "destructive" });
    };
    if (!navigator.geolocation) return fail();
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          setOrigin(await placeName(coords));
          setLocating(false);
        } catch {
          fail();
        }
      },
      fail,
      { timeout: 10000 },
    );
  };

  const validate = () => {
    if (!origin.trim() || !destination.trim()) return "Add both a pickup and a drop point.";
    if (origin.trim().toLowerCase() === destination.trim().toLowerCase()) return "Pickup and drop must be different.";
    if (departureOf({ ride_date: date, ride_time: time }) <= new Date()) return "Choose a departure time in the future.";
    if (phone.trim() && !/^\+?[\d\s-]{10,15}$/.test(phone.trim())) return "Enter a valid phone number or leave it empty.";
    return "";
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const issue = validate();
    setProblem(issue);
    if (issue) return;

    setSubmitting(true);
    const { error } = await supabase.from("cab_rides").insert({
      user_id: userId,
      origin: origin.trim(),
      destination: destination.trim(),
      ride_date: date,
      ride_time: time,
      seats_available: seats,
      contact_number: phone.trim() || null,
      note: note.trim() || null,
    });
    setSubmitting(false);

    if (error) {
      setProblem(error.message);
      return;
    }
    toast({ title: "Ride posted" });
    onPosted();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div>
        <LocationInput id="post-from" label="Pickup" value={origin} onValueChange={setOrigin} placeholder="Where from?" />
        <Button type="button" variant="ghost" size="sm" className="mt-1 h-8 px-2" onClick={fillFromLocation} disabled={locating}>
          {locating ? <Loader2 className="animate-spin" /> : <LocateFixed />}
          Use my location
        </Button>
      </div>
      <LocationInput id="post-to" label="Drop" value={destination} onValueChange={setDestination} placeholder="Where to?" />

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="post-date">Date</Label>
          <Input id="post-date" type="date" min={toDateInput(new Date())} value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="post-time">Time</Label>
          <Input id="post-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
        </div>
      </div>

      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">Free seats</legend>
        <div className="grid grid-cols-4 gap-2">
          {SEAT_OPTIONS.map((option) => (
            <Button
              key={option}
              type="button"
              variant={seats === option ? "default" : "outline"}
              aria-pressed={seats === option}
              onClick={() => setSeats(option)}
            >
              {option}
            </Button>
          ))}
        </div>
      </fieldset>

      <div className="space-y-1.5">
        <Label htmlFor="post-phone">Phone (optional)</Label>
        <Input id="post-phone" type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={15} />
        <p className="text-xs text-muted-foreground">Signed-in students can see this number on your ride.</p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="post-note">Note (optional)</Label>
        <Textarea id="post-note" rows={2} maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Meeting point, luggage, fare split" />
      </div>

      {problem && (
        <p role="alert" className="text-sm font-medium text-destructive">{problem}</p>
      )}

      <Button type="submit" className="h-11 w-full text-base font-semibold" disabled={submitting}>
        {submitting && <Loader2 className="animate-spin" />}
        Post ride
      </Button>
    </form>
  );
};

interface PostRideDialogProps {
  open: boolean;
  userId: string;
  onOpenChange: (open: boolean) => void;
  onPosted: () => void;
}

const PostRideDialog = ({ open, userId, onOpenChange, onPosted }: PostRideDialogProps) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-md">
      <DialogHeader>
        <DialogTitle>Post a ride</DialogTitle>
        <DialogDescription>Others can message you to share the cab.</DialogDescription>
      </DialogHeader>
      <PostRideForm
        userId={userId}
        onPosted={() => {
          onOpenChange(false);
          onPosted();
        }}
      />
    </DialogContent>
  </Dialog>
);

export default PostRideDialog;
