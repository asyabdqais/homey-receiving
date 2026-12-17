import * as React from "react";
import * as LabelPrimitive from "@radix-ui/react-label";
import { cn } from "@/lib/utils";

export interface LabelProps
  extends React.ComponentPropsWithoutRef<typeof LabelPrimitive.Root> {
  requiredMark?: boolean;
  optionalText?: string;
}

const Label = React.forwardRef<
  React.ElementRef<typeof LabelPrimitive.Root>,
  LabelProps
>(({ className, children, requiredMark, optionalText, ...props }, ref) => (
  <LabelPrimitive.Root
    ref={ref}
    className={cn(
      "block text-[13.5px] font-medium text-homey-dark leading-snug",
      className
    )}
    {...props}
  >
    {children}
    {requiredMark && (
      <span className="ml-1 font-semibold text-homey-danger" aria-hidden="true">
        *
      </span>
    )}
    {optionalText && (
      <span className="ml-1 font-normal text-homey-muted">{optionalText}</span>
    )}
  </LabelPrimitive.Root>
));
Label.displayName = LabelPrimitive.Root.displayName;

export { Label };
