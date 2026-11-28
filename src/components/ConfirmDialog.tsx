import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { buttonVariants } from "@/components/ui/button";

export interface Confirmation {
  title: string;
  description: string;
  action: string;
  onConfirm: () => void | Promise<unknown>;
}

interface ConfirmDialogProps {
  confirmation: Confirmation | null;
  onClose: () => void;
}

/** One confirmation dialog for every destructive action. */
const ConfirmDialog = ({ confirmation, onClose }: ConfirmDialogProps) => (
  <AlertDialog open={!!confirmation} onOpenChange={(open) => !open && onClose()}>
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>{confirmation?.title}</AlertDialogTitle>
        <AlertDialogDescription>{confirmation?.description}</AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>Cancel</AlertDialogCancel>
        <AlertDialogAction
          className={buttonVariants({ variant: "destructive" })}
          onClick={() => confirmation?.onConfirm()}
        >
          {confirmation?.action}
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
);

export default ConfirmDialog;
