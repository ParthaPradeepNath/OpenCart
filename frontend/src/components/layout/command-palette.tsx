import * as Dialog from "@radix-ui/react-dialog";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, SquareArrowOutUpRight } from "@/components/icons";
import { cn } from "@/lib/cn";
import { SEARCHABLE_PAGES } from "@/lib/nav";

export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SEARCHABLE_PAGES;
    return SEARCHABLE_PAGES.filter((page) => `${page.label} ${page.hint}`.toLowerCase().includes(q));
  }, [query]);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIndex(0);
      const timer = setTimeout(() => inputRef.current?.focus(), 20);
      return () => clearTimeout(timer);
    }
  }, [open]);

  const go = (to: string) => {
    onOpenChange(false);
    navigate(to);
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[#0b1220]/40 backdrop-blur-[3px] animate-fade-in" />
        <Dialog.Content
          aria-label="Search"
          className="fixed left-1/2 top-[12vh] z-50 w-[min(640px,92vw)] -translate-x-1/2 overflow-hidden rounded-[18px] border border-border bg-surface shadow-pop outline-none animate-pop-in"
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setActiveIndex((index) => (index + 1) % Math.max(results.length, 1));
            }
            if (event.key === "ArrowUp") {
              event.preventDefault();
              setActiveIndex((index) => (index - 1 + results.length) % Math.max(results.length, 1));
            }
            if (event.key === "Enter") {
              event.preventDefault();
              const target = results[activeIndex];
              if (target) go(target.to);
            }
          }}
        >
          <Dialog.Title className="sr-only">Search anything</Dialog.Title>
          <div className="flex items-center gap-3 border-b border-border px-4 py-3">
            <Search className="size-[18px] text-subtle-foreground" />
            <input
              ref={inputRef}
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActiveIndex(0);
              }}
              placeholder="Search anything…"
              className="h-7 flex-1 bg-transparent text-[15px] outline-none placeholder:text-subtle-foreground"
            />
            <kbd className="rounded-md border border-border bg-surface-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">ESC</kbd>
          </div>
          <div className="max-h-[52vh] overflow-y-auto p-2">
            {results.length === 0 ? (
              <p className="px-3 py-8 text-center text-[13px] text-muted-foreground">No matches for “{query}”</p>
            ) : (
              results.map((page, index) => (
                <button
                  key={page.to}
                  type="button"
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => go(page.to)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-[10px] px-3 py-2 text-left text-[13.5px] transition-colors",
                    index === activeIndex ? "bg-primary-soft text-primary" : "text-foreground hover:bg-surface-hover",
                  )}
                >
                  <span className="flex-1 font-medium">{page.label}</span>
                  <span className={cn("text-[12px]", index === activeIndex ? "text-primary/70" : "text-subtle-foreground")}>{page.hint}</span>
                  <SquareArrowOutUpRight className="size-3.5 opacity-50" />
                </button>
              ))
            )}
          </div>
          <div className="flex items-center gap-4 border-t border-border bg-surface-muted/50 px-4 py-2 text-[11px] text-subtle-foreground">
            <span>↑↓ to navigate</span>
            <span>↵ to open</span>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
