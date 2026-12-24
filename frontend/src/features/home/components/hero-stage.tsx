import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";

import { animate, cubicBezier, motion, useReducedMotion } from "motion/react";

export type ShowcaseItem = {
  id: string;
  name: string;
  price: string;
  href: string;
  imageUrl: string | null;
  imageSrcSet: string | null;
  tone: { from: string; to: string };
};

// Every card keeps a fixed slot on the canvas — only the "camera" (the canvas
// transform) ever moves, so focus changes read as pans, not reshuffles.
type StageCard = ShowcaseItem & { x: number; y: number; w: number; h: number };

const CARD_W = 620;
const CARD_H = 780;
const COL_PITCH = 700;
const ROW_PITCH = 880;
const COLUMNS = 6;
const MAX_CARDS = 18;
// A hand-placed stagger: each column starts at a slightly different height.
const COLUMN_OFFSETS = [40, 300, 130, 420, 60, 350];

const FOCUS_INTERVAL_MS = 4600;
const START_SLOT = 3;
// Never hop to a card bordering the current one — a focus change should be a
// real flight (roughly two column pitches away or more).
const MIN_HOP_DISTANCE = 1450;

const hopDistance = (a: StageCard, b: StageCard) =>
  Math.hypot(a.x + a.w / 2 - b.x - b.w / 2, a.y + a.h / 2 - b.y - b.h / 2);

const clamp = (min: number, value: number, max: number) =>
  Math.min(max, Math.max(min, value));

// ── Camera model ─────────────────────────────────────────────────────────────
// The camera is (lookAt, zoom): the canvas point under the viewport center and
// the scale it renders at. Every frame derives the css transform from those
// two, so the look-at point travels a mathematically straight line while the
// zoom breathes — animating translate and scale as separate channels instead
// made the view veer sideways whenever the zoom dipped.
//
// The look-at glides on one S-curve (slow, fast middle, slow) while the zoom
// follows a sin² bell: zero velocity at both ends, deepest exactly mid-flight.
const flightPanEase = cubicBezier(0.65, 0, 0.35, 1);
const flightDurationFor = (distance: number) =>
  clamp(1.35, 0.95 + distance / 1050, 2.7);
const flightZoomOutFor = (distance: number) =>
  clamp(0.68, 0.86 - distance * 0.00006, 0.86);

function shuffled(length: number): number[] {
  const order = Array.from({ length }, (_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const swap = order[i]!;
    order[i] = order[j]!;
    order[j] = swap;
  }
  return order;
}

function ProductCardBody({ item }: { item: ShowcaseItem }) {
  return (
    <div className="border-line bg-surface flex h-full w-full flex-col rounded-[28px] border p-3">
      <div className="border-line bg-sunk relative min-h-0 flex-1 overflow-hidden rounded-[20px] border">
        {item.imageUrl ? (
          <img
            src={item.imageUrl}
            srcSet={item.imageSrcSet ?? undefined}
            sizes="(min-width: 1024px) 300px, 50vw"
            alt={item.name}
            className="h-full w-full object-cover"
            decoding="async"
            draggable={false}
          />
        ) : (
          <div
            className="h-full w-full"
            style={{
              backgroundImage: `linear-gradient(150deg, ${item.tone.from}, ${item.tone.to})`,
            }}
          />
        )}
      </div>
      <div className="flex shrink-0 items-center justify-between gap-4 px-2 pt-4 pb-1">
        <p className="text-muted truncate text-[24px] leading-none tracking-[-0.01em]">
          {item.name}
        </p>
        <span className="text-subtle shrink-0 font-mono text-[16px] tracking-[0.1em] uppercase">
          {item.price}
        </span>
      </div>
    </div>
  );
}

export function HeroStage({
  items,
  className,
}: {
  items: ShowcaseItem[];
  className?: string;
}) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState({ w: 0, h: 0 });
  const [active, setActive] = useState(START_SLOT);
  const [prevActive, setPrevActive] = useState(START_SLOT);
  const [hovered, setHovered] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  // False until the first focus change: the camera must render already settled
  // on page load — any mount-time tween reads as the camera lurching into place.
  const [engaged, setEngaged] = useState(false);
  const queueRef = useRef<number[]>([]);
  const lastPickRef = useRef(START_SLOT);
  const shownRef = useRef(START_SLOT);
  const flightRef = useRef<ReturnType<typeof animate> | null>(null);
  const reducedMotion = useReducedMotion();

  const { cards, canvasW, canvasH } = useMemo(() => {
    const pool = items.slice(0, MAX_CARDS);
    const placed: StageCard[] = pool.map((item, index) => {
      const column = index % COLUMNS;
      const row = Math.floor(index / COLUMNS);
      return {
        ...item,
        x: 60 + column * COL_PITCH,
        y: 40 + row * ROW_PITCH + (COLUMN_OFFSETS[column] ?? 0),
        w: CARD_W,
        h: CARD_H,
      };
    });
    return {
      cards: placed,
      canvasW: 120 + (COLUMNS - 1) * COL_PITCH + CARD_W,
      canvasH:
        80 +
        (Math.max(1, Math.ceil(placed.length / COLUMNS)) - 1) * ROW_PITCH +
        Math.max(...COLUMN_OFFSETS) +
        CARD_H +
        80,
    };
  }, [items]);

  const startSlot = Math.min(START_SLOT, Math.max(cards.length - 1, 0));

  useEffect(() => {
    setActive(startSlot);
    setPrevActive(startSlot);
    lastPickRef.current = startSlot;
    shownRef.current = startSlot;
    queueRef.current = [];
  }, [startSlot]);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const measure = () =>
      setViewport({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (reducedMotion || paused || cards.length < 2) return;
    const timer = setInterval(() => {
      if (queueRef.current.length === 0) {
        queueRef.current = shuffled(cards.length);
      }
      const current = lastPickRef.current;
      // First queued card that is far enough away; when the cycle's tail only
      // holds nearby cards, take the farthest of them instead of stalling.
      let pickAt = queueRef.current.findIndex(
        (i) => hopDistance(cards[i]!, cards[current]!) >= MIN_HOP_DISTANCE
      );
      if (pickAt === -1) {
        pickAt = queueRef.current.reduce(
          (best, i, k, queue) =>
            hopDistance(cards[i]!, cards[current]!) >
            hopDistance(cards[queue[best]!]!, cards[current]!)
              ? k
              : best,
          0
        );
      }
      const next = queueRef.current.splice(pickAt, 1)[0] ?? current;
      setPrevActive(current);
      lastPickRef.current = next;
      setEngaged(true);
      setActive(next);
    }, FOCUS_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [reducedMotion, paused, cards]);

  const measured = viewport.w > 0 && viewport.h > 0;
  const scale = measured
    ? clamp(0.5, Math.min(viewport.w / 1080, viewport.h / 1000), 0.9)
    : 0.7;
  const focus = cards[active];
  const prevFocus = cards[prevActive];
  // Estimated flight length (used only for the highlight timing below — the
  // flight itself measures its true start from the live transform).
  const estimatedDistance =
    focus && prevFocus
      ? Math.hypot(
          (focus.x + focus.w / 2 - prevFocus.x - prevFocus.w / 2) * scale,
          (focus.y + focus.h / 2 - prevFocus.y - prevFocus.h / 2) * scale
        )
      : 0;
  // The incoming card lights up only as the camera descends onto it.
  const focusDelay =
    !reducedMotion && engaged ? flightDurationFor(estimatedDistance) * 0.65 : 0;

  useLayoutEffect(() => {
    const el = canvasRef.current;
    if (!el || !measured || !focus) return;
    const setCamera = (lookX: number, lookY: number, s: number) => {
      el.style.transform = `translate(${viewport.w / 2 - lookX * s}px, ${viewport.h / 2 - lookY * s}px) scale(${s})`;
    };
    const targetX = focus.x + focus.w / 2;
    const targetY = focus.y + focus.h / 2;

    flightRef.current?.stop();
    if (!engaged || reducedMotion || shownRef.current === active) {
      // First paint, reduced motion, or a viewport resize: settle instantly.
      setCamera(targetX, targetY, scale);
    } else {
      // Recover the current camera from the live transform (matrix is
      // [s 0 0 s tx ty] because translate is applied before scale).
      const computed = getComputedStyle(el).transform;
      const matrix = computed !== "none" ? new DOMMatrix(computed) : null;
      const fromScale = matrix ? matrix.a : scale;
      const fromX = matrix ? (viewport.w / 2 - matrix.e) / fromScale : targetX;
      const fromY = matrix ? (viewport.h / 2 - matrix.f) / fromScale : targetY;

      const distance = Math.hypot(
        (targetX - fromX) * scale,
        (targetY - fromY) * scale
      );
      const duration = flightDurationFor(distance);
      const zoomDepth = scale * (1 - flightZoomOutFor(distance));

      flightRef.current = animate(0, 1, {
        duration,
        ease: "linear",
        onUpdate: (t) => {
          const pan = flightPanEase(t);
          const dip = Math.sin(Math.PI * t) ** 2;
          setCamera(
            fromX + (targetX - fromX) * pan,
            fromY + (targetY - fromY) * pan,
            fromScale + (scale - fromScale) * pan - zoomDepth * dip
          );
        },
      });
    }
    shownRef.current = active;
  }, [
    active,
    focus,
    measured,
    scale,
    viewport.w,
    viewport.h,
    engaged,
    reducedMotion,
  ]);

  useEffect(() => () => flightRef.current?.stop(), []);

  return (
    <div
      ref={viewportRef}
      className={`stage-edge-fade relative overflow-hidden ${className ?? ""}`}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => {
        setPaused(false);
        setHovered(null);
      }}
    >
      {measured && (
        <div
          ref={canvasRef}
          className="absolute top-0 left-0 will-change-transform"
          style={{ width: canvasW, height: canvasH, transformOrigin: "0 0" }}
        >
          <div
            aria-hidden
            className="absolute -inset-[1600px] bg-[radial-gradient(circle,var(--color-line)_1px,transparent_1px)] bg-[size:26px_26px] opacity-60"
          />
          {cards.map((card, index) => {
            const isFocused = index === active;
            const isLifted = isFocused || (!reducedMotion && hovered === index);
            return (
              <motion.div
                key={card.id}
                className={`border-line bg-surface absolute overflow-hidden rounded-[26px] border transition-shadow duration-500 ${
                  isFocused ? "shadow-lift" : "shadow-soft"
                }`}
                style={{
                  left: card.x,
                  top: card.y,
                  width: card.w,
                  height: card.h,
                  zIndex: isFocused ? 10 : hovered === index ? 5 : 1,
                }}
                initial={false}
                animate={{
                  opacity: reducedMotion || isLifted ? 1 : 0.3,
                  scale: !reducedMotion && isFocused ? 1.06 : 1,
                }}
                transition={{
                  opacity: {
                    duration: 0.9,
                    ease: "easeInOut",
                    delay: isFocused ? focusDelay : 0,
                  },
                  scale: {
                    type: "spring",
                    stiffness: 170,
                    damping: 26,
                    delay: isFocused ? focusDelay : 0,
                  },
                }}
                onPointerEnter={() => setHovered(index)}
                onPointerLeave={() =>
                  setHovered((prev) => (prev === index ? null : prev))
                }
              >
                <Link
                  to={card.href}
                  className="relative block h-full w-full"
                  tabIndex={-1}
                >
                  <ProductCardBody item={card} />
                </Link>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
