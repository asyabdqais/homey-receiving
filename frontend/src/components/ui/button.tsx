import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-[14px] font-semibold transition-[background-color,border-color,color,transform,box-shadow] duration-150 ease-homey active:scale-[0.98] cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-homey-forest/20 disabled:pointer-events-none disabled:opacity-55",
  {
    variants: {
      variant: {
        default:
          "bg-homey-forest text-white border border-homey-forest hover:bg-homey-forest-hover hover:border-homey-forest-hover shadow-[0_1px_2px_rgba(34,78,52,0.16)]",
        loginPrimary:
          "bg-homey-forest text-white border border-homey-forest hover:bg-homey-forest-hover hover:border-homey-forest-hover shadow-[0_1px_2px_rgba(34,78,52,0.16)]",
        outline:
          "border border-homey-secondary-border bg-white text-homey-dark font-medium hover:bg-homey-soft-tint/45 hover:border-homey-sage",
        subtle:
          "border border-homey-secondary-border bg-white text-homey-dark font-medium hover:bg-homey-soft-tint/45 hover:border-homey-sage",
        dangerOutline:
          "border border-homey-danger-border bg-white text-homey-danger font-medium hover:bg-homey-danger-tint hover:border-homey-danger",
        destructive:
          "border border-homey-danger bg-homey-danger text-white hover:bg-homey-danger-hover hover:border-homey-danger-hover focus-visible:ring-homey-danger/20",
        ghost:
          "border border-transparent bg-transparent text-homey-dark font-medium hover:bg-homey-soft-tint/55",
        headerLogout:
          "border border-homey-secondary-border bg-white text-homey-dark font-medium hover:bg-homey-danger-tint hover:text-homey-danger hover:border-homey-danger-border",
      },
      size: {
        default: "h-10 px-5",
        sm: "h-8 px-3.5 text-[13px]",
        lg: "h-12 px-6 text-[15px]",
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
  isLoading?: boolean;
  loadingText?: string;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      asChild = false,
      isLoading = false,
      loadingText,
      disabled,
      children,
      ...props
    },
    ref
  ) => {
    const Comp = asChild ? Slot : "button";

    if (!asChild && loadingText !== undefined) {
      return (
        <Comp
          className={cn(
            buttonVariants({ variant, size }),
            "inline-grid place-items-center",
            className
          )}
          ref={ref}
          disabled={disabled || isLoading}
          aria-busy={isLoading || undefined}
          {...props}
        >
          <span
            aria-hidden={isLoading ? true : undefined}
            className={cn(
              "[grid-area:1/1] inline-flex items-center justify-center gap-2",
              isLoading && "invisible"
            )}
          >
            {children}
          </span>
          <span
            aria-hidden={!isLoading ? true : undefined}
            className={cn(
              "[grid-area:1/1] inline-flex items-center justify-center gap-2",
              !isLoading && "invisible"
            )}
          >
            <Loader2
              className={cn("h-4 w-4 shrink-0", isLoading && "animate-spin")}
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>{loadingText}</span>
          </span>
        </Comp>
      );
    }

    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        disabled={disabled || isLoading}
        aria-busy={isLoading || undefined}
        {...props}
      >
        {isLoading && (
          <Loader2
            className="h-4 w-4 shrink-0 animate-spin"
            strokeWidth={1.75}
            aria-hidden="true"
          />
        )}
        {children}
      </Comp>
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
