import type { InputHTMLAttributes } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CAB_LOCATIONS } from "@/lib/cab";

interface LocationInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "id"> {
  id: string;
  label: string;
  value: string;
  onValueChange: (value: string) => void;
}

/** Free text with native suggestions. */
const LocationInput = ({ id, label, value, onValueChange, ...props }: LocationInputProps) => (
  <div className="space-y-1.5">
    <Label htmlFor={id}>{label}</Label>
    <Input
      id={id}
      list={`${id}-options`}
      value={value}
      onChange={(event) => onValueChange(event.target.value)}
      autoComplete="off"
      maxLength={80}
      className="text-base sm:text-sm"
      {...props}
    />
    <datalist id={`${id}-options`}>
      {CAB_LOCATIONS.map((location) => (
        <option key={location} value={location} />
      ))}
    </datalist>
  </div>
);

export default LocationInput;
