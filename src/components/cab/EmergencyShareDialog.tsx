import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Shield, MessageCircle, Phone } from "lucide-react";
import { toast } from "@/hooks/use-toast";

interface EmergencyShareDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  rideOrigin: string;
  rideDestination: string;
  rideDate: string;
  rideTime: string;
  riderName: string;
}

export const EmergencyShareDialog = ({
  open, onOpenChange, rideOrigin, rideDestination, rideDate, rideTime, riderName
}: EmergencyShareDialogProps) => {
  const [contactNumber, setContactNumber] = useState("");

  const shareMessage = `🚨 *Ride Safety Share — BU_Basket*\n\n` +
    `I'm sharing a cab:\n` +
    `📍 ${rideOrigin} → ${rideDestination}\n` +
    `📅 ${rideDate} at ${rideTime}\n` +
    `🧑 Riding with: ${riderName}\n\n` +
    `Shared via BU_Basket for safety 🛡️`;

  const shareViaWhatsApp = () => {
    const num = contactNumber.replace(/\D/g, "");
    if (!num || num.length < 10) {
      toast({ title: "Enter a valid phone number", variant: "destructive" });
      return;
    }
    const fullNum = num.startsWith("91") ? num : `91${num}`;
    window.open(`https://wa.me/${fullNum}?text=${encodeURIComponent(shareMessage)}`, "_blank", "noopener");
    onOpenChange(false);
  };

  const shareViaSMS = () => {
    const num = contactNumber.replace(/\D/g, "");
    if (!num || num.length < 10) {
      toast({ title: "Enter a valid phone number", variant: "destructive" });
      return;
    }
    window.open(`sms:${num}?body=${encodeURIComponent(shareMessage)}`, "_self");
    onOpenChange(false);
  };

  const shareNative = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: "My Ride Details", text: shareMessage });
        onOpenChange(false);
      } catch { /* user cancelled native share */ }
    } else {
      // Fallback: copy to clipboard
      await navigator.clipboard.writeText(shareMessage);
      toast({ title: "Copied to clipboard!" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" /> Share Ride for Safety
          </DialogTitle>
          <DialogDescription>Send your ride details to a trusted contact</DialogDescription>
        </DialogHeader>

        <div className="space-y-3 mt-2">
          {/* Ride summary */}
          <div className="rounded-lg bg-muted/50 p-3 text-xs space-y-1">
            <p><span className="font-medium">Route:</span> {rideOrigin} → {rideDestination}</p>
            <p><span className="font-medium">When:</span> {rideDate} at {rideTime}</p>
            <p><span className="font-medium">With:</span> {riderName}</p>
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">Contact number</label>
            <Input
              placeholder="+91 or 10-digit number"
              value={contactNumber}
              onChange={e => setContactNumber(e.target.value)}
              type="tel"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Button onClick={shareViaWhatsApp} variant="outline">
              <MessageCircle className="h-3.5 w-3.5 mr-1.5" /> WhatsApp
            </Button>
            <Button onClick={shareViaSMS} variant="outline">
              <Phone className="h-3.5 w-3.5 mr-1.5" /> SMS
            </Button>
          </div>

          <Button onClick={shareNative} variant="ghost" className="w-full text-xs text-muted-foreground">
            Or use device share / copy
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
