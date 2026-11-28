import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";
import { Star } from "lucide-react";

interface RateUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  raterId: string;
  ratedUserId: string;
  ratedUserName: string;
  contextType: "cab_ride" | "listing";
  contextId?: string;
  onRated?: () => void;
}

export const RateUserDialog = ({
  open, onOpenChange, raterId, ratedUserId, ratedUserName,
  contextType, contextId, onRated
}: RateUserDialogProps) => {
  const [rating, setRating] = useState(0);
  const [hovered, setHovered] = useState(0);
  const [review, setReview] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (rating === 0) {
      toast({ title: "Please select a rating", variant: "destructive" });
      return;
    }
    setSubmitting(true);
    try {
      const { error } = await supabase.from("user_ratings").insert({
        rater_id: raterId,
        rated_user_id: ratedUserId,
        rating,
        review: review.trim() || null,
        context_type: contextType,
        context_id: contextId || null,
      });
      if (error) {
        if (error.code === "23505") {
          toast({ title: "Already rated", description: "You've already rated this user for this ride.", variant: "destructive" });
        } else if (error.code === "42501") {
          toast({ title: "Not yet", description: "You can rate someone after they reply to you.", variant: "destructive" });
        } else throw error;
      } else {
        toast({ title: "Rating submitted" });
        onRated?.();
        onOpenChange(false);
        setRating(0); setReview("");
      }
    } catch (err) {
      toast({ title: "Error", description: (err as Error).message, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Rate {ratedUserName}</DialogTitle>
          <DialogDescription>How was your experience?</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 mt-2">
          <div className="flex justify-center gap-1">
            {[1, 2, 3, 4, 5].map(n => (
              <button
                key={n}
                type="button"
                onMouseEnter={() => setHovered(n)}
                onMouseLeave={() => setHovered(0)}
                onClick={() => setRating(n)}
                aria-label={`${n} star${n === 1 ? "" : "s"}`}
                aria-pressed={rating === n}
                className="p-1 transition-transform hover:scale-110"
              >
                <Star
                  className={`h-8 w-8 transition-colors ${
                    n <= (hovered || rating)
                      ? "fill-primary text-primary"
                      : "text-muted-foreground/30"
                  }`}
                />
              </button>
            ))}
          </div>
          <Textarea
            placeholder="Optional review..."
            value={review}
            onChange={e => setReview(e.target.value)}
            rows={2}
            maxLength={300}
          />
          <Button
            onClick={handleSubmit}
            disabled={submitting || rating === 0}
            className="w-full"
          >
            {submitting ? "Submitting..." : "Submit Rating"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
