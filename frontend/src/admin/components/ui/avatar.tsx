import { initials } from "@/admin/utils/format";
import { cn } from "@/utils/cn";

const TONES = [
  "from-[#5b8cff] to-[#2c6bfa]",
  "from-[#34c27d] to-[#0f9d58]",
  "from-[#f6a94a] to-[#e08a2e]",
  "from-[#a48bff] to-[#7c5cfc]",
  "from-[#f57d9a] to-[#e5484d]",
  "from-[#4ac2d8] to-[#2196ad]",
];

function toneFor(seed: string) {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1)
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return TONES[hash % TONES.length] as string;
}

export function Avatar({
  name,
  src,
  size = 36,
  className,
  rounded = "full",
}: {
  name: string;
  src?: string | null;
  size?: number;
  className?: string;
  rounded?: "full" | "lg";
}) {
  return (
    <span
      className={cn(
        "inline-grid place-items-center overflow-hidden bg-gradient-to-br text-white",
        rounded === "full" ? "rounded-full" : "rounded-[10px]",
        toneFor(name),
        className
      )}
      style={{ width: size, height: size, fontSize: Math.max(10, size * 0.36) }}
      aria-hidden
    >
      {src ? (
        <img src={src} alt="" className="size-full object-cover" />
      ) : (
        <span className="font-semibold tracking-wide">{initials(name)}</span>
      )}
    </span>
  );
}

export function ProductThumb({
  name,
  src,
  srcSet,
  size = 36,
}: {
  name: string;
  src?: string | null;
  srcSet?: string | null;
  size?: number;
}) {
  return (
    <span
      className="border-border bg-surface-muted inline-grid shrink-0 place-items-center overflow-hidden rounded-[10px] border"
      style={{ width: size, height: size }}
    >
      {src ? (
        <img
          src={src}
          srcSet={srcSet ?? undefined}
          sizes={`${size * 2}px`}
          alt=""
          loading="lazy"
          className="size-full object-cover"
        />
      ) : (
        <span
          className={cn(
            "grid size-full place-items-center bg-gradient-to-br text-[11px] font-semibold text-white/95",
            toneFor(name)
          )}
        >
          {initials(name).slice(0, 2)}
        </span>
      )}
    </span>
  );
}
