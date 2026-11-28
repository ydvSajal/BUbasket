import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { Flag } from "lucide-react";

const REPORT_REASONS = [
  "Spam or fake listing",
  "Inappropriate content",
  "Harassment or abuse",
  "Scam or fraud",
  "No-show for ride",
  "Other",
];

interface ReportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reporterId: string;
  reportedUserId?: string;
  itemType: "cab_ride" | "listing" | "user" | "message";
  itemId?: string;
}

export const ReportDialog = ({
  open, onOpenChange, reporterId, reportedUserId, itemType, itemId
}: ReportDialogProps) => {
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!reason) {
      toast({ title: "Please select a reason", variant: "destructive" });
      return;
    }
    setSubmitting(true);
    try {
      const { error } = await supabase.from("reports").insert({
        reporter_id: reporterId,
        reported_user_id: reportedUserId || null,
        reported_item_type: itemType,
        reported_item_id: itemId || null,
        reason,
        details: details.trim() || null,
      });
      if (error) throw error;
      toast({ title: "Report submitted", description: "We'll review this shortly. Thank you." });
      onOpenChange(false);
      setReason(""); setDetails("");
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
          <DialogTitle className="flex items-center gap-2">
            <Flag className="h-4 w-4 text-destructive" /> Report
          </DialogTitle>
          <DialogDescription>Help us keep the community safe</DialogDescription>
        </DialogHeader>
        <div className="space-y-3 mt-2">
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">Reason *</label>
            <Select value={reason} onValueChange={setReason}>
              <SelectTrigger>
                <SelectValue placeholder="Select a reason" />
              </SelectTrigger>
              <SelectContent>
                {REPORT_REASONS.map(r => (
                  <SelectItem key={r} value={r}>{r}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">Details <span className="text-muted-foreground/50">(optional)</span></label>
            <Textarea
              placeholder="Any additional info..."
              value={details}
              onChange={e => setDetails(e.target.value)}
              rows={2}
              maxLength={500}
            />
          </div>
          <Button
            onClick={handleSubmit}
            disabled={submitting || !reason}
            className="w-full bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {submitting ? "Submitting..." : "Submit Report"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
