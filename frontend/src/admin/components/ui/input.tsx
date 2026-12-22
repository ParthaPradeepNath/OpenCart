import * as React from "react";

import { cn } from "@/utils/cn";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.ComponentProps<"input">
>(({ className, type = "text", ...props }, ref) => (
  <input
    ref={ref}
    type={type}
    className={cn(
      "border-border-strong bg-surface text-foreground placeholder:text-subtle-foreground h-10 w-full rounded-[10px] border px-3 text-sm",
      "focus:border-primary/60 focus:ring-primary/12 shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition-shadow focus:ring-4 focus:outline-none",
      "aria-[invalid=true]:border-danger aria-[invalid=true]:ring-danger/15",
      className
    )}
    {...props}
  />
));
Input.displayName = "Input";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.ComponentProps<"textarea">
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      "border-border-strong bg-surface text-foreground placeholder:text-subtle-foreground min-h-24 w-full rounded-[10px] border px-3 py-2.5 text-sm",
      "focus:border-primary/60 focus:ring-primary/12 transition-shadow focus:ring-4 focus:outline-none",
      className
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";

export function Label({ className, ...props }: React.ComponentProps<"label">) {
  return (
    <label
      className={cn("text-foreground text-[13px] font-medium", className)}
      {...props}
    />
  );
}

export function FieldError({ children }: { children?: React.ReactNode }) {
  if (!children) return null;
  return <p className="text-danger text-[12px] font-medium">{children}</p>;
}
