import { useState } from "react";

import { FileText, Plus, Search } from "@/admin/components/common/icons";
import { StatusBadge } from "@/admin/components/ui/badge";
import { Button } from "@/admin/components/ui/button";
import { Card } from "@/admin/components/ui/card";
import { EmptyState } from "@/admin/components/ui/empty-state";
import { Input } from "@/admin/components/ui/input";
import { Skeleton } from "@/admin/components/ui/skeleton";
import { type ContentItem, useContent } from "@/admin/features/content/api";
import { ContentSheet } from "@/admin/features/content/components/content-sheet";
import { cn } from "@/utils/cn";
import { formatDate } from "@/admin/utils/format";

const TABS = [
  { value: "all", label: "All" },
  { value: "page", label: "Pages" },
  { value: "post", label: "Blog posts" },
];

export function ContentPage() {
  const [kind, setKind] = useState("all");
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ContentItem | null>(null);

  const { data: items, isLoading } = useContent({
    kind,
    status,
    q: search || undefined,
  });

  const openNew = () => {
    setEditing(null);
    setOpen(true);
  };

  return (
    <div className="flex flex-col gap-5 p-4 md:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.02em]">
            Content
          </h1>
        </div>
        <Button
          variant="primary"
          size="sm"
          className="h-9 gap-1.5"
          onClick={openNew}
        >
          <Plus className="size-4" />
          New content
        </Button>
      </div>

      <Card className="overflow-visible border-0 bg-transparent shadow-none">
        <div className="flex flex-wrap items-center gap-2 py-3">
          <div className="relative w-full max-w-[240px]">
            <Search className="text-subtle-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search titles"
              className="h-9 pl-9"
              aria-label="Search content"
            />
          </div>
          <div className="border-border bg-surface-muted/60 flex items-center rounded-[9px] border p-0.5">
            {TABS.map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setKind(tab.value)}
                className={cn(
                  "h-7 rounded-[7px] px-2.5 text-[12px] font-medium transition-colors",
                  kind === tab.value
                    ? "bg-surface text-foreground shadow-[0_1px_2px_rgba(16,24,40,0.08)]"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            aria-label="Filter by status"
            className="border-border-strong bg-surface focus:border-primary/60 h-9 rounded-[9px] border pr-8 pl-2.5 text-[12.5px] focus:outline-none"
          >
            <option value="all">Any status</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>
          <span className="text-subtle-foreground ml-auto text-[11.5px]">
            <span className="text-foreground tabular font-medium">
              {items?.length ?? 0}
            </span>{" "}
            items
          </span>
        </div>

        {isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-14 rounded-[10px]" />
            ))}
          </div>
        ) : (items ?? []).length === 0 ? (
          <div className="p-4">
            <EmptyState
              icon={<FileText className="size-5" />}
              title="Nothing here yet"
              description="Write your about page, shipping policy or first blog post."
              action={
                <Button variant="primary" size="sm" onClick={openNew}>
                  <Plus className="size-4" /> New content
                </Button>
              }
            />
          </div>
        ) : (
          <ul className="divide-border divide-y">
            {(items ?? []).map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => {
                    setEditing(item);
                    setOpen(true);
                  }}
                  className="flex w-full items-center gap-4 px-4 py-3.5 text-left transition-colors"
                >
                  <span className="bg-surface-muted text-muted-foreground grid size-9 shrink-0 place-items-center rounded-[9px]">
                    <FileText className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-[13px] font-medium">
                        {item.title}
                      </span>
                      <span className="bg-surface-muted text-subtle-foreground rounded-[12px] px-1.5 py-0.5 text-[10px] font-medium tracking-[0.04em] uppercase">
                        {item.kind === "post" ? "Post" : "Page"}
                      </span>
                    </span>
                    <span className="text-subtle-foreground mt-0.5 block truncate text-[11.5px]">
                      /{item.slug}
                    </span>
                  </span>
                  <span className="text-subtle-foreground hidden text-[11.5px] sm:block">
                    {item.publishedAt
                      ? `Published ${formatDate(item.publishedAt, { year: undefined })}`
                      : `Edited ${formatDate(item.updatedAt, { year: undefined })}`}
                  </span>
                  <StatusBadge status={item.status} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <ContentSheet open={open} onOpenChange={setOpen} item={editing} />
    </div>
  );
}
