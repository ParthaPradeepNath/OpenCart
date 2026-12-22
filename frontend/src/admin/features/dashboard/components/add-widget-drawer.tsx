import {
  type PointerEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  useCallback,
  useEffect,
  useRef,
} from "react";
import { createPortal } from "react-dom";

import { AnimatePresence, motion } from "motion/react";
import { toast } from "@/lib/toast";

import { Check, GripVertical, X } from "@/admin/components/common/icons";
import { Badge } from "@/admin/components/ui/badge";
import { useUiStore } from "@/admin/stores/ui-store";
import { cn } from "@/utils/cn";

import {
  type WidgetDefinition,
  WidgetPreview,
  WIDGETS,
} from "./widget-catalog";
import { useWidgetDnd } from "./widget-dnd";

const SPRING = {
  type: "spring",
  stiffness: 340,
  damping: 34,
  mass: 0.9,
} as const;

function WidgetCard({
  widget,
  added,
  onAdd,
  onDragStart,
}: {
  widget: WidgetDefinition;
  added: boolean;
  onAdd: () => void;
  onDragStart: (event: PointerEvent<HTMLElement>) => void;
}) {
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={
        added
          ? `${widget.title} is already on your dashboard`
          : `Drag ${widget.title} onto your dashboard, or press Enter to add it`
      }
      onPointerDown={(event) => {
        if (event.pointerType === "mouse") onDragStart(event);
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onAdd();
        }
      }}
      className={cn(
        "group bg-surface relative flex w-full gap-4 rounded-[18px] border p-3.5 text-left transition-[border-color,box-shadow,transform] duration-200 outline-none select-none",
        "hover:border-border-strong hover:shadow-card cursor-grab hover:-translate-y-px active:cursor-grabbing",
        "focus-visible:border-primary/60 focus-visible:ring-primary/25 focus-visible:ring-2",
        added ? "border-border/70 opacity-60" : "border-border"
      )}
    >
      <WidgetPreview widget={widget} />

      <div className="flex min-w-0 flex-1 flex-col">
        <p className="text-[13.5px] font-semibold tracking-[-0.01em]">
          {widget.title}
        </p>
        <p className="text-muted-foreground mt-1 line-clamp-2 text-[12px] leading-[1.55]">
          {widget.description}
        </p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <Badge tone="neutral" className="bg-surface-muted">
            #{widget.tag.replace(/\s+/g, "")}
          </Badge>
          {added ? (
            <span className="bg-surface-muted text-muted-foreground inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[11.5px] font-medium">
              <Check className="size-3.5" />
              Added
            </span>
          ) : (
            <span
              data-widget-drag
              onPointerDown={(event) => {
                event.stopPropagation();
                onDragStart(event);
              }}
              className="bg-primary text-primary-foreground inline-flex h-8 cursor-grab touch-none items-center gap-1.5 rounded-full px-3.5 text-[11.5px] font-medium shadow-[0_8px_16px_-10px_var(--primary)] transition-transform duration-200 group-hover:-translate-y-px active:cursor-grabbing"
            >
              <GripVertical className="size-3.5" />
              Drag
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export function AddWidgetDrawer({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const widgetLayout = useUiStore((state) => state.widgetLayout);
  const removedCards = useUiStore((state) => state.removedCards);
  const addWidget = useUiStore((state) => state.addWidget);
  const restoreCard = useUiStore((state) => state.restoreCard);
  const { beginDrag, cancelDrag, drag } = useWidgetDnd();
  const dragging = Boolean(drag?.origin === "catalog" && drag.active);

  const panelRef = useRef<HTMLDivElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const dragStartLayoutRef = useRef<string[] | null>(null);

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
    const timer = window.setTimeout(() => panelRef.current?.focus(), 30);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (dragging) {
        cancelDrag();
        return;
      }
      close();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, dragging, cancelDrag, close]);

  const dashboardSignature = `${widgetLayout.join(",")}|${removedCards.join(",")}`;

  useEffect(() => {
    if (dragging) {
      dragStartLayoutRef.current = [dashboardSignature];
      return;
    }
    const before = dragStartLayoutRef.current?.[0];
    if (before === undefined) return;
    dragStartLayoutRef.current = null;
    if (before !== dashboardSignature) close();
  }, [dragging, dashboardSignature, close]);

  const isOnDashboard = (widget: WidgetDefinition) =>
    widget.core
      ? !removedCards.includes(widget.id)
      : widgetLayout.includes(widget.id);

  const addFromKeyboard = (widget: WidgetDefinition) => {
    if (isOnDashboard(widget)) {
      toast(`${widget.title} is already on your dashboard`);
      return;
    }
    if (widget.core) {
      restoreCard(widget.id);
      toast.success(`${widget.title} added back to your dashboard`, {
        duration: 2600,
      });
      return;
    }
    addWidget(widget.id);
    toast.success(`${widget.title} added to your dashboard`, {
      duration: 2600,
    });
  };

  const trapFocus = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Tab" || !panelRef.current) return;
    const focusable = panelRef.current.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [tabindex="0"]'
    );
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  };

  return createPortal(
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-50">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: dragging ? 0 : 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: dragging ? 0.16 : 0.2 }}
            onClick={close}
            className={cn(
              "absolute inset-0 bg-[#0b1220]/45 backdrop-blur-[2px]",
              dragging ? "pointer-events-none" : "pointer-events-auto"
            )}
          />

          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-widget-title"
            tabIndex={-1}
            onKeyDown={trapFocus}
            initial={{ x: "100%" }}
            animate={
              dragging ? { x: "100%", opacity: 0.4 } : { x: 0, opacity: 1 }
            }
            exit={{ x: "100%", opacity: 0.4 }}
            transition={SPRING}
            className={cn(
              "border-border bg-surface shadow-pop absolute inset-y-4 right-4 flex w-[min(520px,calc(100vw-2rem))] flex-col overflow-hidden rounded-[24px] border outline-none",
              dragging ? "pointer-events-none" : "pointer-events-auto"
            )}
          >
            <div className="border-border-strong flex items-center justify-between gap-4 border-b border-dashed px-6 py-4">
              <h2
                id="add-widget-title"
                className="text-[19px] font-semibold tracking-[-0.02em]"
              >
                Add Widget
              </h2>
              <button
                type="button"
                onClick={close}
                aria-label="Close"
                className="border-border text-muted-foreground hover:bg-surface-hover hover:text-foreground grid size-9 shrink-0 place-items-center rounded-full border transition-colors"
              >
                <X className="size-[18px]" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 pt-4 pb-5">
              <div className="space-y-3">
                {WIDGETS.map((widget) => (
                  <WidgetCard
                    key={widget.id}
                    widget={widget}
                    added={isOnDashboard(widget)}
                    onAdd={() => addFromKeyboard(widget)}
                    onDragStart={(event) => beginDrag(event, widget, "catalog")}
                  />
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body
  );
}
