import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[6px] text-[15px] font-medium transition-colors duration-150 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-homey-sage disabled:pointer-events-none disabled:opacity-40",
  {
    variants: {
      variant: {
        default:
          "bg-homey-sage text-homey-dark font-semibold border border-homey-sage hover:bg-homey-sage-hover hover:border-homey-sage-hover",
        outline:
          "border border-homey-sage bg-transparent text-homey-dark hover:bg-homey-soft-tint",
        subtle:
          "border border-homey-soft-border bg-homey-surface text-homey-dark hover:bg-homey-soft-tint",
        dangerOutline:
          "border border-homey-danger-border bg-transparent text-homey-danger hover:bg-[#f6e8e4]",
        destructive:
          "border border-homey-danger bg-homey-danger text-white font-semibold hover:bg-homey-danger-hover",
        ghost:
          "border border-transparent bg-transparent text-homey-dark hover:bg-homey-soft-tint",
        headerLogout:
          "border border-homey-cream bg-transparent text-homey-cream hover:bg-homey-surface/15",
      },
      size: {
        default: "px-4 py-2",
        sm: "px-3 py-1 text-[13px]",
        lg: "px-6 py-3.5 text-base rounded-[14px]",
        icon: "h-9 w-9 p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
