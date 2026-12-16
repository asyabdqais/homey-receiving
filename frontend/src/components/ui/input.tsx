import * as React from "react";
import { Eye, EyeOff } from "lucide-react";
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
          "flex h-10 w-full rounded-[8px] border border-homey-soft-border bg-homey-surface px-3 text-[15px] text-homey-dark placeholder:text-homey-muted/75 transition-colors duration-150 focus-visible:border-homey-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-homey-sage disabled:cursor-not-allowed disabled:opacity-50",
          hasError && "border-homey-danger focus-visible:border-homey-danger focus-visible:outline-homey-danger",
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
              "h-12 rounded-[8px] border border-homey-sage bg-homey-surface px-4 text-homey-dark focus-visible:border-homey-cream focus-visible:outline-homey-sage",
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
          className="absolute right-1.5 top-1/2 -translate-y-1/2 grid h-8 w-8 place-items-center rounded-[6px] text-homey-muted transition-colors duration-150 hover:bg-homey-soft-tint hover:text-homey-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-homey-sage cursor-pointer"
        >
          {terlihat ? (
            <Eye className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          ) : (
            <EyeOff className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          )}
        </button>
      </div>
    );
  }
);
PasswordInput.displayName = "PasswordInput";

export { Input, PasswordInput };
