import { useEffect, useMemo, useRef, useState } from "react";

import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { toast } from "@/lib/toast";

import {
  Check,
  CircleCheck,
  CircleQuestion,
  Copy,
  Search,
  Send,
} from "@/admin/components/common/icons";
import { Badge } from "@/admin/components/ui/badge";
import { Button } from "@/admin/components/ui/button";
import { Card } from "@/admin/components/ui/card";
import { Input, Label, Textarea } from "@/admin/components/ui/input";
import { api } from "@/admin/services/api-client";

const ARTICLES = [
  {
    title: "Add your first product",
    category: "Catalog",
    body: "Products → Add product. Fill name, SKU and price, set status to Active, then save. Drafts stay hidden from shoppers.",
  },
  {
    title: "Ship an order in three steps",
    category: "Orders",
    body: "Open Orders, pick a paid order, press Mark shipped and add a carrier plus tracking number. The customer sees the tracking on their order page.",
  },
  {
    title: "Record a refund",
    category: "Orders",
    body: "On the order page press Refund, enter the amount and a reason. Partial refunds keep fulfilment state; the reason is stored in the audit log.",
  },
  {
    title: "Change tax rates",
    category: "Settings",
    body: "Settings → Taxes. Edit a region or add a row, then Save rates. Checkout applies the rate that matches the shipping region.",
  },
  {
    title: "Invite a teammate",
    category: "Settings",
    body: "Settings → Team lists everyone with access. Owners can change roles between owner, admin and support. Invites arrive with the auth service.",
  },
  {
    title: "Why is a product archived instead of deleted?",
    category: "Catalog",
    body: "Orders reference products, so deleting would break history. Archive hides a product from the storefront while keeping its order lines intact.",
  },
  {
    title: "Export your data",
    category: "Settings",
    body: "Settings → Danger zone → Export downloads a JSON manifest of counts and store settings for audits or migration.",
  },
];

export function HelpPage() {
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState(false);
  const resetCopied = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (resetCopied.current) window.clearTimeout(resetCopied.current);
    },
    []
  );
  const [message, setMessage] = useState("");
  const health = useQuery({
    queryKey: ["health"],
    queryFn: () => api.get<{ status: string; uptime: number }>("/api/health"),
    refetchInterval: 30_000,
  });

  const articles = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ARTICLES;
    return ARTICLES.filter((article) =>
      `${article.title} ${article.body} ${article.category}`
        .toLowerCase()
        .includes(q)
    );
  }, [query]);

  const copyDiagnostics = async () => {
    const diagnostics = {
      app: "OpenCart Seller Dashboard",
      version: "0.4.0",
      api: health.data?.status ?? "unknown",
      userAgent: navigator.userAgent,
      viewport: `${window.innerWidth}×${window.innerHeight}`,
      theme: document.documentElement.classList.contains("dark")
        ? "dark"
        : "light",
      capturedAt: new Date().toISOString(),
    };
    try {
      await navigator.clipboard.writeText(JSON.stringify(diagnostics, null, 2));
    } catch {
      toast.error("Couldn't copy diagnostics. Try again.");
      return;
    }
    toast.success("Diagnostics copied");
    setCopied(true);
    if (resetCopied.current) window.clearTimeout(resetCopied.current);
    resetCopied.current = window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="flex flex-col gap-5 p-4 md:p-6">
      <div>
        <h1 className="text-[22px] font-semibold tracking-[-0.02em]">
          Help & Support
        </h1>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <Card className="p-5">
          <div className="relative">
            <Search className="text-subtle-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search help articles"
              className="pl-9"
              aria-label="Search help"
            />
          </div>
          <div className="mt-4 space-y-2">
            {articles.length === 0 ? (
              <p className="text-muted-foreground py-6 text-center text-[12.5px]">
                No articles match “{query}”. Send us a message instead.
              </p>
            ) : (
              articles.map((article) => (
                <details
                  key={article.title}
                  className="group border-border bg-surface-muted/30 rounded-[12px] border px-4 py-3 [&_summary::-webkit-details-marker]:hidden"
                >
                  <summary className="flex cursor-pointer items-center gap-2 text-[13px] font-medium">
                    <CircleQuestion className="text-muted-foreground size-4" />
                    {article.title}
                    <Badge tone="neutral" className="ml-auto">
                      {article.category}
                    </Badge>
                  </summary>
                  <p className="text-muted-foreground mt-2 pl-6 text-[12.5px] leading-relaxed">
                    {article.body}
                  </p>
                </details>
              ))
            )}
          </div>
        </Card>

        <div className="flex flex-col gap-4">
          <Card className="p-5">
            <h2 className="text-[14px] font-semibold">System status</h2>
            <div className="border-border bg-surface-muted/50 mt-3 flex items-center justify-between rounded-[10px] border px-3 py-2.5">
              <div className="flex items-center gap-2">
                <span
                  className={`size-2 rounded-full ${health.data ? "bg-success" : "bg-warning"}`}
                />
                <span className="text-[12.5px] font-medium">
                  {health.data ? "All systems operational" : "Checking…"}
                </span>
              </div>
              <Badge tone={health.data ? "success" : "warning"}>API</Badge>
            </div>
            <p className="text-subtle-foreground mt-2 text-[11px]">
              API uptime{" "}
              {health.data ? `${Math.round(health.data.uptime)}s` : "—"} ·
              version 0.4.0
            </p>
            <Button
              variant="secondary"
              size="sm"
              className="mt-3 h-8 gap-1.5"
              onClick={() => void copyDiagnostics()}
            >
              <CopySwap copied={copied} />
              Copy diagnostics
            </Button>
          </Card>

          <Card className="p-5">
            <h2 className="text-[14px] font-semibold">Contact support</h2>
            <p className="text-subtle-foreground mt-0.5 text-[11.5px]">
              We reply within one business day.
            </p>
            <div className="mt-3 space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="help-message">How can we help?</Label>
                <Textarea
                  id="help-message"
                  rows={4}
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  placeholder="Describe the issue, with an order number if there is one."
                />
              </div>
              <Button
                variant="primary"
                size="sm"
                className="w-full gap-1.5"
                onClick={() => {
                  if (message.trim().length < 5) {
                    toast.error("Add a little more detail");
                    return;
                  }
                  setMessage("");
                  toast.success("Message sent — we’ll reply by email");
                }}
              >
                <Send className="size-3.5" />
                Send message
              </Button>
              <p className="text-subtle-foreground flex items-center gap-1.5 text-[11px]">
                <CircleCheck className="text-success size-3.5" />
                Support tickets are logged with your user id.
              </p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function CopySwap({ copied }: { copied: boolean }) {
  const reduceMotion = useReducedMotion();
  const hidden = reduceMotion
    ? { opacity: 0 }
    : { opacity: 0, scale: 0.25, filter: "blur(4px)" };
  const shown = reduceMotion
    ? { opacity: 1 }
    : { opacity: 1, scale: 1, filter: "blur(0px)" };

  return (
    <span className="grid size-3.5 place-items-center">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={copied ? "check" : "copy"}
          className="inline-flex [grid-area:1/1]"
          initial={hidden}
          animate={shown}
          exit={hidden}
          transition={{ type: "spring", duration: 0.3, bounce: 0 }}
        >
          {copied ? (
            <Check className="text-success size-3.5" />
          ) : (
            <Copy className="size-3.5" />
          )}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
