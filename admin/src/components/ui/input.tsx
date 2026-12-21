import * as React from "react";
import { cn } from "@/lib/cn";

export const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type = "text", ...props }, ref) => (
    <input
      ref={ref}
      type={type}
      className={cn(
        "h-10 w-full rounded-[10px] border border-border-strong bg-surface px-3 text-sm text-foreground placeholder:text-subtle-foreground",
        "shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition-shadow focus:border-primary/60 focus:outline-none focus:ring-4 focus:ring-primary/12",
        "aria-[invalid=true]:border-danger aria-[invalid=true]:ring-danger/15",
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = "Input";

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.ComponentProps<"textarea">>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        "min-h-24 w-full rounded-[10px] border border-border-strong bg-surface px-3 py-2.5 text-sm text-foreground placeholder:text-subtle-foreground",
        "transition-shadow focus:border-primary/60 focus:outline-none focus:ring-4 focus:ring-primary/12",
        className,
      )}
      {...props}
    />
  ),
);
Textarea.displayName = "Textarea";

export function Label({ className, ...props }: React.ComponentProps<"label">) {
  return <label className={cn("text-[13px] font-medium text-foreground", className)} {...props} />;
}

export function FieldError({ children }: { children?: React.ReactNode }) {
  if (!children) return null;
  return <p className="text-[12px] font-medium text-danger">{children}</p>;
}
