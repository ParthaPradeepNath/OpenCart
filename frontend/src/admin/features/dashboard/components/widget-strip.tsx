import type { PointerEvent as ReactPointerEvent } from "react";

import type { DashboardSummary } from "@opencart/shared";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "notch-toast";

import { GripVertical, X } from "@/admin/components/common/icons";
import { useUiStore } from "@/admin/stores/ui-store";
import { cn } from "@/utils/cn";

import {
  WIDGET_MAP,
  type WidgetDefinition,
  WidgetTileBody,
} from "./widget-catalog";
import { useWidgetDnd } from "./widget-dnd";

export function WidgetStrip({
  data,
  loading,
}: {
  data?: DashboardSummary;
  loading?: boolean;
}) {
  const widgetLayout = useUiStore((state) => state.widgetLayout);
  const removeWidget = useUiStore((state) => state.removeWidget);
  const { drag, beginDrag } = useWidgetDnd();

  const widgets = widgetLayout
    .map((id) => WIDGET_MAP[id])
    .filter(
      (widget): widget is WidgetDefinition => Boolean(widget) && !widget?.core
    );
  const dropActive = Boolean(
    drag?.origin === "catalog" && drag.active && !drag.widget.core
  );
  const draggingId =
    drag?.origin === "board" && drag.active ? drag.widget.id : null;

  if (widgets.length === 0 && !dropActive) return null;

  return (
    <section
      data-widget-strip
      aria-label="Your dashboard widgets"
      className={cn(
        "rounded-[16px] transition-shadow",
        dropActive && "ring-primary/15 ring-2"
      )}
    >
      {widgets.length === 0 ? (
        <div className="border-primary/50 bg-primary-soft/40 grid place-items-center rounded-[16px] border border-dashed px-6 py-7 text-center">
          <p className="text-primary text-[13px] font-medium">
            Drop to add this widget to your dashboard
          </p>
          <p className="text-muted-foreground mt-0.5 text-[11.5px]">
            It slots in with your dashboard cards — drag its handle later to
            reorder.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence initial={false} mode="popLayout">
            {widgets.map((widget, index) => (
              <WidgetTile
                key={widget.id}
                widget={widget}
                index={index}
                data={data}
                loading={loading}
                dragging={draggingId === widget.id}
                onDragStart={(event) =>
                  beginDrag(event, widget, "board", index)
                }
                onRemove={() => {
                  removeWidget(widget.id);
                  toast(`${widget.title} removed`, { duration: 2600 });
                }}
              />
            ))}
          </AnimatePresence>
        </div>
      )}
    </section>
  );
}

function WidgetTile({
  widget,
  index,
  data,
  loading,
  dragging,
  onDragStart,
  onRemove,
}: {
  widget: WidgetDefinition;
  index: number;
  data?: DashboardSummary;
  loading?: boolean;
  dragging: boolean;
  onDragStart: (event: ReactPointerEvent<HTMLButtonElement>) => void;
  onRemove: () => void;
}) {
  const Icon = widget.icon;
  return (
    <motion.div
      layout
      data-widget-tile
      data-widget-id={widget.id}
      data-widget-index={index}
      initial={{ opacity: 0, scale: 0.95, y: 8 }}
      animate={{ opacity: dragging ? 0.55 : 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.94 }}
      transition={{ type: "spring", stiffness: 420, damping: 34 }}
      className={cn(
        "group/tile border-border bg-surface shadow-card relative rounded-[16px] border transition-[border-color,box-shadow]",
        dragging
          ? "border-primary/40 ring-primary/20 ring-2"
          : "hover:border-border-strong"
      )}
    >
      <div className="flex items-start gap-2.5 px-5 pt-4">
        <span
          className={cn(
            "grid size-8 shrink-0 place-items-center rounded-[9px]",
            widget.soft,
            widget.accent
          )}
        >
          <Icon className="size-4" />
        </span>
        <div className="min-w-0 flex-1 pt-0.5">
          <p className="truncate text-[13.5px] font-semibold tracking-[-0.01em]">
            {widget.title}
          </p>
          <p className="text-subtle-foreground truncate text-[11px]">
            #{widget.tag.replace(/\s+/g, "")}
          </p>
        </div>
        <button
          type="button"
          aria-label={`Drag ${widget.title} to reorder`}
          onPointerDown={onDragStart}
          className="text-subtle-foreground hover:bg-surface-hover hover:text-foreground grid size-6 shrink-0 cursor-grab touch-none place-items-center rounded-[6px] opacity-0 transition group-hover/tile:opacity-100 focus-visible:opacity-100 focus-visible:outline-none active:cursor-grabbing"
        >
          <GripVertical className="size-4" />
        </button>
        <button
          type="button"
          data-no-drag
          aria-label={`Remove ${widget.title}`}
          onClick={onRemove}
          className="text-subtle-foreground hover:bg-danger-soft hover:text-danger grid size-6 shrink-0 place-items-center rounded-[6px] opacity-0 transition group-hover/tile:opacity-100 focus-visible:opacity-100 focus-visible:outline-none"
        >
          <X className="size-3.5" />
        </button>
      </div>

      <div className="px-5 pt-3 pb-5">
        <WidgetTileBody widgetId={widget.id} data={data} loading={loading} />
      </div>
    </motion.div>
  );
}
