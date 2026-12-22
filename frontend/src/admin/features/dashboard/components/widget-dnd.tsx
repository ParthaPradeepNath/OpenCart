import {
  createContext,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";

import { motion } from "motion/react";
import { toast } from "@/lib/toast";

import { GripVertical } from "@/admin/components/common/icons";
import { useUiStore } from "@/admin/stores/ui-store";

import { type WidgetDefinition, WidgetPreview } from "./widget-catalog";

export type DragOrigin = "catalog" | "board";

type DragSession = {
  widget: WidgetDefinition;
  origin: DragOrigin;
  fromIndex: number;
  active: boolean;
  overBoard: boolean;
  index: number;
  startX: number;
  startY: number;
  snapshot: string[];
  cancelled: boolean;
};

type PublicDrag = {
  widget: WidgetDefinition;
  origin: DragOrigin;
  active: boolean;
};

type WidgetDndApi = {
  drag: PublicDrag | null;
  beginDrag: (
    event: ReactPointerEvent<HTMLElement>,
    widget: WidgetDefinition,
    origin: DragOrigin,
    fromIndex?: number
  ) => void;
  cancelDrag: () => void;
};

const WidgetDndContext = createContext<WidgetDndApi | null>(null);

export function useWidgetDnd() {
  const context = useContext(WidgetDndContext);
  if (!context)
    throw new Error("useWidgetDnd must be used inside WidgetDndProvider");
  return context;
}

function insertionIndex(board: HTMLElement, x: number, y: number) {
  const tiles = Array.from(
    board.querySelectorAll<HTMLElement>("[data-widget-tile]")
  );
  if (tiles.length === 0) return 0;

  let bestIndex = 0;
  let bestDistance = Number.POSITIVE_INFINITY;
  let bestRect: DOMRect | null = null;

  for (const [index, tile] of tiles.entries()) {
    const rect = tile.getBoundingClientRect();
    const dx =
      x < rect.left ? rect.left - x : x > rect.right ? x - rect.right : 0;
    const dy =
      y < rect.top ? rect.top - y : y > rect.bottom ? y - rect.bottom : 0;
    const distance = dx * dx + dy * dy;
    if (distance < bestDistance) {
      bestDistance = distance;
      bestIndex = index;
      bestRect = rect;
    }
  }

  if (!bestRect) return tiles.length;
  return x > bestRect.left + bestRect.width / 2 ? bestIndex + 1 : bestIndex;
}

export function WidgetDndProvider({ children }: { children: ReactNode }) {
  const [drag, setDrag] = useState<PublicDrag | null>(null);
  const sessionRef = useRef<DragSession | null>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const ghostRef = useRef<HTMLDivElement | null>(null);
  const endRef = useRef<((cancelled: boolean) => void) | null>(null);

  useEffect(() => {
    return () => {
      endRef.current?.(true);
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
    };
  }, []);

  const beginDrag = useCallback(
    (
      event: ReactPointerEvent<HTMLElement>,
      widget: WidgetDefinition,
      origin: DragOrigin,
      fromIndex = -1
    ) => {
      if (event.button !== 0 || sessionRef.current) return;
      if ((event.target as HTMLElement).closest("[data-no-drag]")) return;

      const session: DragSession = {
        widget,
        origin,
        fromIndex,
        active: false,
        overBoard: origin === "board",
        index: fromIndex,
        startX: event.clientX,
        startY: event.clientY,
        snapshot: [],
        cancelled: false,
      };
      sessionRef.current = session;
      pointerRef.current = { x: event.clientX, y: event.clientY };

      let frame = 0;

      const moveGhost = () => {
        if (ghostRef.current) {
          ghostRef.current.style.left = `${pointerRef.current.x}px`;
          ghostRef.current.style.top = `${pointerRef.current.y}px`;
        }
      };

      const scrollFrame = () => {
        if (!session.active) return;
        const container =
          document.getElementById("main") ?? document.scrollingElement;
        if (container) {
          const margin = 110;
          const viewport = window.innerHeight;
          const y = pointerRef.current.y;
          const speed =
            y < margin
              ? -(margin - y) / 5
              : y > viewport - margin
                ? (y - viewport + margin) / 5
                : 0;
          if (Math.abs(speed) > 0.4)
            container.scrollBy({ top: Math.max(Math.min(speed, 30), -30) });
        }
        frame = requestAnimationFrame(scrollFrame);
      };

      const activate = () => {
        session.active = true;
        session.snapshot = [...useUiStore.getState().widgetLayout];
        setDrag({ widget, origin, active: true });
        document.body.style.userSelect = "none";
        document.body.style.cursor = "grabbing";
        frame = requestAnimationFrame(scrollFrame);
      };

      const onMove = (event: PointerEvent) => {
        pointerRef.current = { x: event.clientX, y: event.clientY };
        if (!session.active) {
          if (
            Math.hypot(
              event.clientX - session.startX,
              event.clientY - session.startY
            ) < 6
          )
            return;
          activate();
        }
        moveGhost();

        const board = document.querySelector<HTMLElement>(
          "[data-widget-board]"
        );
        if (!board) return;
        const rect = board.getBoundingClientRect();
        const over =
          event.clientX >= rect.left - 8 &&
          event.clientX <= rect.right + 8 &&
          event.clientY >= rect.top - 8 &&
          event.clientY <= rect.bottom + 8;
        if (over !== session.overBoard) {
          session.overBoard = over;
          setDrag({ widget, origin, active: true });
        }
        if (!over) return;

        const index = insertionIndex(board, event.clientX, event.clientY);
        session.index = index;

        if (origin === "board") {
          const target = index > session.fromIndex ? index - 1 : index;
          if (target !== session.fromIndex) {
            useUiStore.getState().moveWidget(session.fromIndex, target);
            session.fromIndex = target;
          }
        }
      };

      const readTarget = () => {
        const board = document.querySelector<HTMLElement>(
          "[data-widget-board]"
        );
        if (!board) return null;
        const rect = board.getBoundingClientRect();
        const { x, y } = pointerRef.current;
        const over =
          x >= rect.left - 8 &&
          x <= rect.right + 8 &&
          y >= rect.top - 8 &&
          y <= rect.bottom + 8;
        return {
          over,
          index: over ? insertionIndex(board, x, y) : session.index,
        };
      };

      const onUp = () => {
        if (session.active && !session.cancelled) {
          const target = readTarget();
          if (target) {
            session.overBoard = target.over;
            session.index = target.index;
          }
          if (origin === "catalog") {
            if (session.overBoard) {
              const state = useUiStore.getState();
              if (widget.core) {
                if (state.removedCards.includes(widget.id)) {
                  state.restoreCard(widget.id);
                  toast.success(
                    `${widget.title} added back to your dashboard`,
                    { duration: 2600 }
                  );
                } else {
                  toast(`${widget.title} is already on your dashboard`);
                }
              } else if (state.widgetLayout.includes(widget.id)) {
                toast(`${widget.title} is already on your dashboard`);
              } else {
                state.addWidget(
                  widget.id,
                  Math.min(session.index, state.widgetLayout.length)
                );
                toast.success(`${widget.title} added to your dashboard`, {
                  duration: 2600,
                });
              }
            }
          } else if (!session.overBoard) {
            useUiStore.getState().setWidgetLayout(session.snapshot);
          }
        }
        endDrag();
      };

      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Escape" && session.active) {
          event.preventDefault();
          endDrag(true);
        }
      };

      const endDrag = (cancelled = false) => {
        session.cancelled = cancelled;
        if (cancelled && session.snapshot.length > 0) {
          useUiStore.getState().setWidgetLayout(session.snapshot);
        }
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onUp);
        window.removeEventListener("keydown", onKeyDown);
        cancelAnimationFrame(frame);
        document.body.style.userSelect = "";
        document.body.style.cursor = "";
        sessionRef.current = null;
        endRef.current = null;
        setDrag(null);
      };

      endRef.current = endDrag;

      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
      window.addEventListener("keydown", onKeyDown);
    },
    []
  );

  const cancelDrag = useCallback(() => {
    endRef.current?.(true);
  }, []);

  const api = useMemo<WidgetDndApi>(
    () => ({ drag, beginDrag, cancelDrag }),
    [drag, beginDrag, cancelDrag]
  );

  return (
    <WidgetDndContext.Provider value={api}>
      {children}
      {drag?.active
        ? createPortal(
            <div
              ref={ghostRef}
              className="pointer-events-none fixed z-[80]"
              style={{ left: pointerRef.current.x, top: pointerRef.current.y }}
              aria-hidden
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: "spring", stiffness: 520, damping: 34 }}
              >
                <div className="border-border bg-surface/95 shadow-pop flex w-[264px] -translate-x-1/2 -translate-y-1/2 rotate-[-3deg] items-center gap-3 rounded-[18px] border p-3 backdrop-blur">
                  <WidgetPreview widget={drag.widget} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12.5px] font-semibold">
                      {drag.widget.title}
                    </p>
                    <p className="text-muted-foreground mt-0.5 line-clamp-2 text-[11px] leading-snug">
                      {drag.widget.description}
                    </p>
                  </div>
                  <GripVertical className="text-subtle-foreground size-4 shrink-0" />
                </div>
              </motion.div>
            </div>,
            document.body
          )
        : null}
    </WidgetDndContext.Provider>
  );
}
