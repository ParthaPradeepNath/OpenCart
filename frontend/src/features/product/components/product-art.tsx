import type { ComponentType, SVGProps } from "react";

import {
  Gamepad,
  Headphones,
  Lamp,
  Laptop,
  Phone,
  Sparkle,
  Star,
  Watch,
} from "@/components/common/icons";
import { cn } from "@/utils/cn";

type Tone = {
  glyph: ComponentType<SVGProps<SVGSVGElement>>;
  from: string;
  to: string;
  swatch: string;
};

export const TONES: Record<string, Tone> = {
  audio: {
    glyph: Headphones,
    from: "#e8eeff",
    to: "#c5d6ff",
    swatch: "#6f95ff",
  },
  wearables: {
    glyph: Watch,
    from: "#e4f5ee",
    to: "#bfe6d6",
    swatch: "#5fbf9a",
  },
  "phones-tablets": {
    glyph: Phone,
    from: "#fdeade",
    to: "#f7d1b8",
    swatch: "#e79a63",
  },
  computing: {
    glyph: Laptop,
    from: "#f0e9ff",
    to: "#dbccff",
    swatch: "#9a7cf0",
  },
  gaming: { glyph: Gamepad, from: "#e3eff6", to: "#c4dfec", swatch: "#5ea8c9" },
  "home-living": {
    glyph: Lamp,
    from: "#f5eedd",
    to: "#e8d8b8",
    swatch: "#c19a52",
  },
  default: {
    glyph: Sparkle,
    from: "#f0ece3",
    to: "#ded6c5",
    swatch: "#a39a86",
  },
};

export function toneFor(slug: string | null | undefined): Tone {
  return (slug && TONES[slug]) || TONES.default!;
}

function hash(value: string) {
  let result = 0;
  for (let i = 0; i < value.length; i += 1)
    result = (result * 31 + value.charCodeAt(i)) % 997;
  return result;
}

export function ProductArt({
  slug,
  name,
  className,
  glyphClassName,
  showChip = true,
}: {
  slug: string | null | undefined;
  name: string;
  className?: string;
  glyphClassName?: string;
  showChip?: boolean;
}) {
  const tone = toneFor(slug);
  const Glyph = tone.glyph;
  const seed = hash(name);
  const shiftX = (seed % 7) - 3;
  const shiftY = ((seed >> 2) % 7) - 3;

  return (
    <div
      className={cn("grain relative isolate overflow-hidden", className)}
      style={{
        background: `linear-gradient(152deg, ${tone.from} 0%, ${tone.to} 100%)`,
      }}
      aria-hidden
    >
      <span
        className="absolute h-[62%] w-[62%] rounded-full bg-white/60 blur-2xl"
        style={{ left: `${18 + shiftX}%`, top: `${10 + shiftY}%` }}
      />
      <span
        className="absolute -right-[16%] -bottom-[22%] h-[70%] w-[70%] rounded-full opacity-70 blur-2xl"
        style={{
          background: `radial-gradient(circle at 30% 30%, ${tone.swatch}, transparent 68%)`,
        }}
      />
      <span className="absolute inset-4 rounded-[inherit] border border-white/35" />

      <Glyph
        strokeWidth={1.05}
        className={cn(
          "text-ink/65 absolute top-1/2 left-1/2 size-[42%] -translate-x-1/2 -translate-y-1/2 transition-transform duration-700 ease-out group-hover:scale-[1.06]",
          glyphClassName
        )}
      />

      {showChip ? (
        <span className="text-ink/65 absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white/65 px-2.5 py-1 text-[10px] font-medium tracking-[0.14em] uppercase shadow-[0_1px_2px_rgba(31,26,15,0.06)] backdrop-blur-sm">
          <span
            className="size-1.5 rounded-full"
            style={{ background: tone.swatch }}
          />
          {slug ? slug.replace(/-/g, " ") : "open cart"}
        </span>
      ) : null}
    </div>
  );
}

export function Stars({
  rating,
  className,
}: {
  rating: number;
  className?: string;
}) {
  const rounded = Math.round(rating);
  return (
    <span
      className={cn("inline-flex items-center gap-1", className)}
      aria-label={`${rating.toFixed(1)} out of 5`}
    >
      <span className="text-gold flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((value) => (
          <Star
            key={value}
            className={cn("size-3", value > rounded && "opacity-30")}
          />
        ))}
      </span>
      <span className="text-muted tabular text-[11.5px]">
        {rating.toFixed(1)}
      </span>
    </span>
  );
}
