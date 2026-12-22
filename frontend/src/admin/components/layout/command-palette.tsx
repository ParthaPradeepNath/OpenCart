import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import * as Dialog from "@radix-ui/react-dialog";

import { Search, SquareArrowOutUpRight } from "@/admin/components/common/icons";
import { SEARCHABLE_PAGES } from "@/admin/constants/nav";
import { cn } from "@/utils/cn";

export function CommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SEARCHABLE_PAGES;
    return SEARCHABLE_PAGES.filter((page) =>
      `${page.label} ${page.hint}`.toLowerCase().includes(q)
    );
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
        <Dialog.Overlay className="animate-fade-in fixed inset-0 z-50 bg-[#0b1220]/40 backdrop-blur-[3px]" />
        <Dialog.Content
          aria-label="Search"
          className="border-border bg-surface shadow-pop animate-pop-in fixed top-[12vh] left-1/2 z-50 w-[min(640px,92vw)] -translate-x-1/2 overflow-hidden rounded-[18px] border outline-none"
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setActiveIndex(
                (index) => (index + 1) % Math.max(results.length, 1)
              );
            }
            if (event.key === "ArrowUp") {
              event.preventDefault();
              setActiveIndex(
                (index) =>
                  (index - 1 + results.length) % Math.max(results.length, 1)
              );
            }
            if (event.key === "Enter") {
              event.preventDefault();
              const target = results[activeIndex];
              if (target) go(target.to);
            }
          }}
        >
          <Dialog.Title className="sr-only">Search anything</Dialog.Title>
          <div className="border-border flex items-center gap-3 border-b px-4 py-3">
            <Search className="text-subtle-foreground size-[18px]" />
            <input
              ref={inputRef}
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActiveIndex(0);
              }}
              placeholder="Search anything…"
              className="placeholder:text-subtle-foreground h-7 flex-1 bg-transparent text-[15px] outline-none"
            />
            <kbd className="border-border bg-surface-muted text-muted-foreground rounded-[12px] border px-1.5 py-0.5 text-[11px] font-medium">
              ESC
            </kbd>
          </div>
          <div className="max-h-[52vh] overflow-y-auto p-2">
            {results.length === 0 ? (
              <p className="text-muted-foreground px-3 py-8 text-center text-[13px]">
                No matches for “{query}”
              </p>
            ) : (
              results.map((page, index) => (
                <button
                  key={page.to}
                  type="button"
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => go(page.to)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-[10px] px-3 py-2 text-left text-[13.5px] transition-colors",
                    index === activeIndex
                      ? "bg-primary-soft text-primary"
                      : "text-foreground hover:bg-surface-hover"
                  )}
                >
                  <span className="flex-1 font-medium">{page.label}</span>
                  <span
                    className={cn(
                      "text-[12px]",
                      index === activeIndex
                        ? "text-primary/70"
                        : "text-subtle-foreground"
                    )}
                  >
                    {page.hint}
                  </span>
                  <SquareArrowOutUpRight className="size-3.5 opacity-50" />
                </button>
              ))
            )}
          </div>
          <div className="border-border bg-surface-muted/50 text-subtle-foreground flex items-center gap-4 border-t px-4 py-2 text-[11px]">
            <span>↑↓ to navigate</span>
            <span>↵ to open</span>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
