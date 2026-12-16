import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = "text", hasError, ...props }, ref) => {
    return (
      <input
        type={type}
        ref={ref}
        aria-invalid={hasError ? true : undefined}
        className={cn(
          "flex w-full rounded-[6px] border border-homey-soft-border bg-homey-surface px-3 py-2.5 text-[15px] text-homey-dark placeholder:text-homey-muted/70 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-homey-sage disabled:cursor-not-allowed disabled:opacity-50",
          hasError && "border-homey-danger focus-visible:outline-homey-danger",
          className
        )}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export interface PasswordInputProps extends Omit<InputProps, "type"> {
  variantStyle?: "default" | "login";
}

const PasswordInput = React.forwardRef<HTMLInputElement, PasswordInputProps>(
  ({ className, hasError, variantStyle = "default", ...props }, ref) => {
    const [terlihat, setTerlihat] = React.useState(false);

    return (
      <div className="relative w-full">
        <Input
          ref={ref}
          type={terlihat ? "text" : "password"}
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          hasError={hasError}
          className={cn(
            "pr-11",
            variantStyle === "login" &&
              "rounded-[14px] border-2 border-homey-sage bg-homey-surface px-4 py-3 text-homey-dark",
            variantStyle === "login" && hasError && "border-[#f2a894]",
            className
          )}
          {...props}
        />
        <button
          type="button"
          onClick={() => setTerlihat((prev) => !prev)}
          aria-label={terlihat ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
          aria-pressed={terlihat}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 grid h-8 w-8 place-items-center rounded-[8px] text-homey-muted transition-colors hover:bg-homey-soft-tint focus-visible:outline focus-visible:outline-2 focus-visible:outline-homey-sage cursor-pointer"
        >
          {terlihat ? (
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          ) : (
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 9.5c2.3 4.2 5.6 6.2 9 6.2s6.7-2 9-6.2M12 15.7v3.3M7 14.5l-1.6 2.8M17 14.5l1.6 2.8" />
            </svg>
          )}
        </button>
      </div>
    );
  }
);
PasswordInput.displayName = "PasswordInput";

export { Input, PasswordInput };
