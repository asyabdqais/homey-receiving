import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[8px] text-[14px] font-medium transition-[background-color,border-color,color,transform] duration-150 ease-homey active:scale-[0.98] cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-homey-dark disabled:pointer-events-none disabled:opacity-45",
  {
    variants: {
      variant: {
        default:
          "bg-homey-dark text-homey-surface border border-homey-dark hover:bg-[#233126] hover:border-[#233126]",
        loginPrimary:
          "bg-homey-sage text-homey-dark font-semibold border border-homey-sage hover:bg-homey-soft-tint hover:border-homey-soft-tint focus-visible:outline-homey-cream",
        outline:
          "border border-homey-soft-border bg-homey-surface text-homey-dark hover:bg-homey-soft-tint hover:border-homey-sage",
        subtle:
          "border border-homey-soft-border bg-homey-surface text-homey-dark hover:bg-homey-soft-tint",
        dangerOutline:
          "border border-homey-danger-border bg-homey-surface text-homey-danger hover:bg-[#f6e8e4] hover:border-homey-danger",
        destructive:
          "border border-homey-danger bg-homey-danger text-homey-surface font-medium hover:bg-homey-danger-hover hover:border-homey-danger-hover",
        ghost:
          "border border-transparent bg-transparent text-homey-dark hover:bg-homey-soft-tint",
        headerLogout:
          "border border-homey-cream/40 bg-transparent text-homey-cream hover:border-homey-cream/70 hover:bg-homey-surface/10 focus-visible:outline-homey-cream",
      },
      size: {
        default: "h-10 px-4",
        sm: "h-8 px-3 text-[13px]",
        lg: "h-12 px-6 text-[15px] rounded-[8px]",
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
