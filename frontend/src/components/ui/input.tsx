import * as React from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
  pill?: boolean;
  leftIcon?: React.ReactNode;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = "text", hasError, pill = false, leftIcon, ...props }, ref) => {
    const field = (
      <input
        type={type}
        ref={ref}
        aria-invalid={hasError ? true : undefined}
        className={cn(
          "flex h-10 w-full border border-homey-input-border bg-white px-3.5 text-[14.5px] text-homey-dark placeholder:text-homey-muted/75 transition-[border-color,box-shadow] duration-150 focus-visible:border-homey-forest focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-homey-forest/20 disabled:cursor-not-allowed disabled:opacity-55",
          pill ? "h-12 rounded-full px-4" : "rounded-xl",
          leftIcon && (pill ? "pl-11" : "pl-10"),
          hasError &&
            "border-homey-danger bg-homey-danger-tint/35 focus-visible:border-homey-danger focus-visible:ring-homey-danger/20",
          className
        )}
        {...props}
      />
    );

    if (!leftIcon) return field;

    return (
      <div className="relative w-full">
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute top-1/2 -translate-y-1/2 text-homey-muted",
            pill ? "left-4" : "left-3.5"
          )}
        >
          {leftIcon}
        </span>
        {field}
      </div>
    );
  }
);
Input.displayName = "Input";

export interface PasswordInputProps extends Omit<InputProps, "type"> {
  variantStyle?: "default" | "login";
}

const PasswordInput = React.forwardRef<HTMLInputElement, PasswordInputProps>(
  (
    {
      className,
      hasError,
      pill,
      leftIcon,
      variantStyle = "default",
      ...props
    },
    ref
  ) => {
    const [terlihat, setTerlihat] = React.useState(false);
    const isPill = pill ?? variantStyle === "login";

    return (
      <div className="relative w-full">
        {leftIcon && (
          <span
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute top-1/2 z-10 -translate-y-1/2 text-homey-muted",
              isPill ? "left-4" : "left-3.5"
            )}
          >
            {leftIcon}
          </span>
        )}
        <Input
          ref={ref}
          type={terlihat ? "text" : "password"}
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          hasError={hasError}
          pill={isPill}
          className={cn(
            "pr-11",
            leftIcon && (isPill ? "pl-11" : "pl-10"),
            className
          )}
          {...props}
        />
        <button
          type="button"
          onClick={() => setTerlihat((prev) => !prev)}
          aria-label={terlihat ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
          aria-pressed={terlihat}
          className={cn(
            "absolute top-1/2 -translate-y-1/2 grid h-8 w-8 place-items-center rounded-full text-homey-muted transition-colors duration-150 hover:bg-homey-soft-tint/60 hover:text-homey-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-homey-forest/30 cursor-pointer",
            isPill ? "right-2" : "right-1.5"
          )}
        >
          {terlihat ? (
            <Eye className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
          ) : (
            <EyeOff className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
          )}
        </button>
      </div>
    );
  }
);
PasswordInput.displayName = "PasswordInput";

export { Input, PasswordInput };
