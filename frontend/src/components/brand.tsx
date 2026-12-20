import { cn } from "@/lib/cn";

export function BrandMark({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <span
      className={cn("grid shrink-0 place-items-center rounded-[10px] bg-gradient-to-br from-[#4d84ff] to-[#1f56e0] text-white shadow-[0_2px_6px_rgba(44,107,250,0.35)]", className)}
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 24 24" width={size * 0.62} height={size * 0.62} fill="none" aria-hidden>
        <path d="M5 8.5 12 5l7 3.5v7L12 19l-7-3.5v-7Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M5 8.5 12 12l7-3.5M12 12v7" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" opacity="0.75" />
      </svg>
    </span>
  );
}
