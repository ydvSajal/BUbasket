import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface FareSplitDialogProps {
  /** Free seats on the ride; the poster is added on top. */
  seats: number;
  onClose: () => void;
}

const FareSplitDialog = ({ seats, onClose }: FareSplitDialogProps) => {
  const [fare, setFare] = useState("");
  const people = seats + 1;
  const total = Number(fare);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-xs">
        <DialogHeader>
          <DialogTitle>Split the fare</DialogTitle>
          <DialogDescription>Assumes all {people} people travel.</DialogDescription>
        </DialogHeader>
        <div className="space-y-1.5">
          <Label htmlFor="fare">Total fare (₹)</Label>
          <Input id="fare" type="number" inputMode="numeric" min={0} value={fare} onChange={(e) => setFare(e.target.value)} />
        </div>
        <p className="text-2xl font-bold" aria-live="polite">
          ₹{total > 0 ? Math.ceil(total / people) : 0}
          <span className="text-sm font-normal text-muted-foreground"> each</span>
        </p>
      </DialogContent>
    </Dialog>
  );
};

export default FareSplitDialog;
