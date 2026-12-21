import {
  type ComponentProps,
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
} from "react";
import { createPortal } from "react-dom";

import { AnimatePresence, motion } from "motion/react";

import { X } from "@/components/common/icons";
import { cn } from "@/utils/cn";

const SPRING = {
  type: "spring",
  stiffness: 340,
  damping: 34,
  mass: 0.9,
} as const;

const SheetContext = createContext<{ close: () => void } | null>(null);

function useSheetClose() {
  const context = useContext(SheetContext);
  if (!context) throw new Error("Sheet components must be used inside <Sheet>");
  return context.close;
}

export function Sheet({
  open,
  onOpenChange,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}) {
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const close = useCallback(() => onOpenChange(false), [onOpenChange]);

  useEffect(() => {
    if (!open) {
      returnFocusRef.current?.focus?.();
      return;
    }
    returnFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, close]);

  return createPortal(
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-50">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={close}
            className="absolute inset-0 bg-[#0b1220]/45 backdrop-blur-[2px]"
          />
          <SheetContext.Provider value={{ close }}>
            {children}
          </SheetContext.Provider>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body
  );
}

type SheetContentProps = {
  className?: string;
  children?: ReactNode;
  side?: "right" | "left";
  width?: string;
};

export function SheetContent({
  className,
  children,
  side = "right",
  width = "max-w-[520px]",
}: SheetContentProps) {
  const close = useSheetClose();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => panelRef.current?.focus(), 30);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <motion.div
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      tabIndex={-1}
      initial={{ x: "100%" }}
      animate={{ x: 0 }}
      exit={{ x: "100%" }}
      transition={SPRING}
      className={cn(
        "border-border bg-surface shadow-pop absolute inset-y-4 flex w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-[24px] border outline-none",
        side === "right" ? "right-4" : "left-4",
        width,
        className
      )}
    >
      {children}
      <button
        type="button"
        onClick={close}
        aria-label="Close"
        className="border-border text-muted-foreground hover:bg-surface-hover hover:text-foreground absolute top-4 right-4 grid size-9 place-items-center rounded-full border transition-colors"
      >
        <X className="size-[18px]" />
      </button>
    </motion.div>
  );
}

export function SheetHeader({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "border-border-strong border-b border-dashed px-6 py-4 pr-16",
        className
      )}
      {...props}
    />
  );
}

export function SheetTitle({ className, ...props }: ComponentProps<"h2">) {
  return (
    <h2
      className={cn("text-[19px] font-semibold tracking-[-0.02em]", className)}
      {...props}
    />
  );
}

export function SheetDescription({ className, ...props }: ComponentProps<"p">) {
  return (
    <p
      className={cn("text-muted-foreground mt-1 text-[12.5px]", className)}
      {...props}
    />
  );
}

export function SheetBody({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("flex-1 overflow-y-auto px-6 py-5", className)}
      {...props}
    />
  );
}

export function SheetFooter({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "border-border-strong border-t border-dashed px-6 py-3",
        className
      )}
      {...props}
    />
  );
}
