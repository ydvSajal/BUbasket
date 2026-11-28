import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

interface PersonAvatarProps {
  name: string;
  src?: string | null;
  className?: string;
}

const PersonAvatar = ({ name, src, className }: PersonAvatarProps) => (
  <Avatar className={cn("h-10 w-10 shrink-0", className)}>
    {src && <AvatarImage src={src} alt="" />}
    <AvatarFallback className="bg-muted text-sm font-semibold">
      {name.charAt(0).toUpperCase()}
    </AvatarFallback>
  </Avatar>
);

export default PersonAvatar;
