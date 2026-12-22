import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { formatCents } from "@opencart/shared";
import { toast } from "@/lib/toast";

import {
  ChartPie,
  Check,
  LoaderCircle,
  Paperclip,
  PenLine,
  Send,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "@/admin/components/common/icons";
import { Badge } from "@/admin/components/ui/badge";
import { Button } from "@/admin/components/ui/button";
import { Card } from "@/admin/components/ui/card";
import { Input, Label } from "@/admin/components/ui/input";
import {
  type AdsAnswer,
  type ChatAnswer,
  type FraudAnswer,
  type SeoAnswer,
  useAds,
  useAiFeedback,
  useAiStatus,
  useAiUsage,
  useAsk,
  useFraud,
  useSeo,
} from "@/admin/features/assistant/api";
import { useOrders } from "@/admin/features/orders/api";
import { useProducts } from "@/admin/features/products/api";
import { api } from "@/admin/services/api-client";
import { cn } from "@/utils/cn";
import { formatNumber } from "@/admin/utils/format";

type Message =
  | { role: "user"; text: string }
  | { role: "assistant"; data: ChatAnswer; feedback?: "up" | "down" };

const SUGGESTIONS = [
  "How many orders came in this week?",
  "Which product earned the most last month?",
  "What is my repeat customer rate?",
  "Which products are running low on stock?",
];

const ACTION_TONE = {
  hold: "danger",
  review: "warning",
  release: "success",
} as const;

function AnswerCard({
  message,
  onFeedback,
}: {
  message: Extract<Message, { role: "assistant" }>;
  onFeedback: (value: "up" | "down") => void;
}) {
  const { data, feedback } = message;
  return (
    <div className="border-border bg-surface rounded-[14px] border p-4">
      <div className="flex items-start gap-2.5">
        <span className="bg-primary-soft text-primary mt-0.5 grid size-7 shrink-0 place-items-center rounded-full">
          <Sparkles className="size-3.5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] leading-relaxed">{data.answer}</p>
          {data.points.length > 0 ? (
            <ul className="mt-2 space-y-1">
              {data.points.map((point) => (
                <li
                  key={point}
                  className="text-muted-foreground flex gap-1.5 text-[12.5px]"
                >
                  <span className="bg-border-strong mt-[7px] size-1 shrink-0 rounded-full" />
                  {point}
                </li>
              ))}
            </ul>
          ) : null}
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <span className="bg-surface-muted text-subtle-foreground tabular rounded-[12px] px-1.5 py-0.5 text-[10.5px]">
              {data.window.from} → {data.window.to}
            </span>
            <Link
              to={data.source_screen}
              className="text-primary text-[11px] font-medium hover:underline"
            >
              Open source data
            </Link>
            <div className="ml-auto flex items-center gap-1">
              <button
                type="button"
                aria-label="Good answer"
                onClick={() => onFeedback("up")}
                className={cn(
                  "text-subtle-foreground grid size-6 place-items-center rounded-[12px]",
                  feedback === "up" && "text-success"
                )}
              >
                <Check className="size-3.5" />
              </button>
              <button
                type="button"
                aria-label="Bad answer"
                onClick={() => onFeedback("down")}
                className={cn(
                  "text-subtle-foreground grid size-6 place-items-center rounded-[12px]",
                  feedback === "down" && "text-danger"
                )}
              >
                ×
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SeoTool() {
  const { data: products } = useProducts({ page: 1, pageSize: 40 });
  const seo = useSeo();
  const [productId, setProductId] = useState("");
  const [tone, setTone] = useState("plain");
  const [keywords, setKeywords] = useState("");
  const [result, setResult] = useState<SeoAnswer | null>(null);
  const [applying, setApplying] = useState(false);

  const run = async () => {
    if (!productId) {
      toast.error("Pick a product first");
      return;
    }
    try {
      const answer = await seo.mutateAsync({
        productId,
        tone,
        keywords: keywords
          .split(",")
          .map((value) => value.trim())
          .filter(Boolean)
          .slice(0, 8),
      });
      setResult(answer);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Couldn’t write copy"
      );
    }
  };

  const apply = async () => {
    if (!result || !productId) return;
    setApplying(true);
    try {
      await api.patch(`/api/products/${productId}`, {
        seoTitle: result.title,
        seoDescription: result.meta_description,
        description: result.copy,
      });
      toast.success("Applied to the product draft");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Couldn’t apply the copy"
      );
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <Label htmlFor="seo-product" className="text-[11.5px]">
            Product
          </Label>
          <select
            id="seo-product"
            value={productId}
            onChange={(event) => setProductId(event.target.value)}
            className="border-border-strong bg-surface focus:border-primary/60 h-9 w-full rounded-[9px] border pr-8 pl-2 text-[12px] focus:outline-none"
          >
            <option value="">Choose…</option>
            {(products?.items ?? []).map((product) => (
              <option key={product.id} value={product.id}>
                {product.name}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="seo-tone" className="text-[11.5px]">
            Tone
          </Label>
          <select
            id="seo-tone"
            value={tone}
            onChange={(event) => setTone(event.target.value)}
            className="border-border-strong bg-surface focus:border-primary/60 h-9 w-full rounded-[9px] border pr-8 pl-2 text-[12px] focus:outline-none"
          >
            <option value="plain">Plain</option>
            <option value="premium">Premium</option>
            <option value="playful">Playful</option>
            <option value="technical">Technical</option>
          </select>
        </div>
      </div>
      <Input
        value={keywords}
        onChange={(event) => setKeywords(event.target.value)}
        placeholder="Keywords, comma separated"
        aria-label="Keywords"
      />
      <Button
        variant="primary"
        size="sm"
        className="w-full gap-1.5"
        onClick={() => void run()}
        disabled={seo.isPending}
      >
        {seo.isPending ? (
          <LoaderCircle className="size-3.5 animate-spin" />
        ) : (
          <PenLine className="size-3.5" />
        )}
        {seo.isPending ? "Writing…" : "Write copy"}
      </Button>

      {result ? (
        <div className="border-border bg-surface-muted/50 space-y-2 rounded-[10px] border p-3">
          <p className="text-subtle-foreground text-[11px] tracking-[0.06em] uppercase">
            Title
          </p>
          <p className="text-[12.5px] font-medium">{result.title}</p>
          <p className="text-subtle-foreground text-[11px] tracking-[0.06em] uppercase">
            Meta description
          </p>
          <p className="text-muted-foreground text-[12px]">
            {result.meta_description}
          </p>
          <p className="text-subtle-foreground text-[11px] tracking-[0.06em] uppercase">
            Body
          </p>
          <p className="text-muted-foreground max-h-32 overflow-y-auto text-[12px] leading-relaxed">
            {result.copy}
          </p>
          <Button
            variant="secondary"
            size="sm"
            className="w-full"
            onClick={() => void apply()}
            disabled={applying}
          >
            {applying ? "Applying…" : "Fill the product fields"}
          </Button>
          <p className="text-subtle-foreground text-[10.5px]">
            You still press Save on the product.
          </p>
        </div>
      ) : null}
    </div>
  );
}

function FraudTool() {
  const { data: orders } = useOrders({ page: 1, pageSize: 12, status: "paid" });
  const fraud = useFraud();
  const [orderId, setOrderId] = useState("");
  const [result, setResult] = useState<FraudAnswer | null>(null);

  const run = async () => {
    if (!orderId) {
      toast.error("Choose an order");
      return;
    }
    try {
      setResult(await fraud.mutateAsync(orderId));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Scoring failed");
    }
  };

  return (
    <div className="space-y-3">
      <select
        value={orderId}
        onChange={(event) => setOrderId(event.target.value)}
        aria-label="Order to score"
        className="border-border-strong bg-surface focus:border-primary/60 h-9 w-full rounded-[9px] border pr-8 pl-2 text-[12px] focus:outline-none"
      >
        <option value="">Pick a paid order…</option>
        {(orders?.items ?? []).map((order) => (
          <option key={order.id} value={order.id}>
            {order.orderNo} · {formatCents(order.totalCents)} ·{" "}
            {order.customerName}
          </option>
        ))}
      </select>
      <Button
        variant="primary"
        size="sm"
        className="w-full gap-1.5"
        onClick={() => void run()}
        disabled={fraud.isPending}
      >
        {fraud.isPending ? (
          <LoaderCircle className="size-3.5 animate-spin" />
        ) : (
          <ShieldCheck className="size-3.5" />
        )}
        {fraud.isPending ? "Scoring…" : "Score risk"}
      </Button>

      {result ? (
        <div className="border-border bg-surface-muted/50 space-y-2 rounded-[10px] border p-3">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-semibold">
              {result.orderNo}
            </span>
            <Badge tone={ACTION_TONE[result.action]} className="capitalize">
              {result.action} · {result.score}/100
            </Badge>
          </div>
          <ul className="space-y-1">
            {result.reasons.map((reason) => (
              <li
                key={reason}
                className="text-muted-foreground flex gap-1.5 text-[12px]"
              >
                <span className="bg-border-strong mt-[7px] size-1 shrink-0 rounded-full" />
                {reason}
              </li>
            ))}
          </ul>
          <p className="text-subtle-foreground text-[10.5px]">
            {result.itemCount} items · account {result.customerAgeDays} days ·{" "}
            {result.ordersBefore} orders before
          </p>
        </div>
      ) : null}
    </div>
  );
}

function AdsTool() {
  const ads = useAds();
  const [preset, setPreset] = useState("30d");
  const [result, setResult] = useState<AdsAnswer | null>(null);

  return (
    <div className="space-y-3">
      <select
        value={preset}
        onChange={(event) => setPreset(event.target.value)}
        aria-label="Ads period"
        className="border-border-strong bg-surface focus:border-primary/60 h-9 w-full rounded-[9px] border pr-8 pl-2 text-[12px] focus:outline-none"
      >
        <option value="7d">Last 7 days</option>
        <option value="30d">Last 30 days</option>
        <option value="90d">Last 90 days</option>
      </select>
      <Button
        variant="primary"
        size="sm"
        className="w-full gap-1.5"
        onClick={() => {
          void ads
            .mutateAsync(preset)
            .then(setResult)
            .catch((error: unknown) =>
              toast.error(
                error instanceof Error
                  ? error.message
                  : "Couldn’t read channel data"
              )
            );
        }}
        disabled={ads.isPending}
      >
        {ads.isPending ? (
          <LoaderCircle className="size-3.5 animate-spin" />
        ) : (
          <TrendingUp className="size-3.5" />
        )}
        {ads.isPending ? "Reading…" : "Where should I spend?"}
      </Button>

      {result ? (
        <div className="border-border bg-surface-muted/50 space-y-2 rounded-[10px] border p-3">
          <p className="text-muted-foreground text-[12px] leading-relaxed">
            {result.summary}
          </p>
          <ul className="space-y-1.5">
            {result.advice.map((item) => (
              <li
                key={`${item.channel}-${item.action}`}
                className="text-[12px]"
              >
                <span className="font-medium capitalize">
                  {item.channel.replace(/_/g, " ")}
                </span>
                <span className="text-muted-foreground">
                  {" "}
                  — {item.action}. {item.why}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

export function AssistantPage() {
  const status = useAiStatus();
  const usage = useAiUsage();
  const ask = useAsk();
  const feedback = useAiFeedback();
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [attachment, setAttachment] = useState<string | null>(null);
  const [params] = useSearchParams();
  const [tool, setTool] = useState<"sales" | "seo" | "fraud" | "ads">(
    (params.get("tool") as "seo" | "fraud" | "ads" | null) ?? "sales"
  );
  const autoSent = useRef(false);

  const send = async (question: string) => {
    const text = question.trim();
    if (!text || ask.isPending) return;
    const prompt = attachment
      ? `${text}\n\nAttached CSV excerpt:\n${attachment.slice(0, 2000)}`
      : text;
    setMessages((current) => [...current, { role: "user", text }]);
    setDraft("");
    try {
      const answer = await ask.mutateAsync(prompt);
      setMessages((current) => [
        ...current,
        { role: "assistant", data: answer },
      ]);
      void usage.refetch();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "The assistant is unavailable"
      );
      setMessages((current) => current.slice(0, -1));
      setDraft(text);
    }
  };

  useEffect(() => {
    const question = params.get("q");
    if (question && !autoSent.current) {
      autoSent.current = true;
      void send(question);
    }
  }, [params, send]);

  const TOOLS = [
    { key: "sales" as const, label: "Sales Insight", icon: ChartPie },
    { key: "seo" as const, label: "SEO Writer", icon: PenLine },
    { key: "fraud" as const, label: "Fraud Detection", icon: ShieldCheck },
    { key: "ads" as const, label: "ADS Insight", icon: TrendingUp },
  ];

  return (
    <div className="flex flex-col gap-5 p-4 md:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-[22px] font-semibold tracking-[-0.02em]">
            AI Assistant
            <Badge tone="violet">
              Gemini · {status.data?.model ?? "flash"}
            </Badge>
          </h1>
        </div>
        <span className="text-subtle-foreground text-[11.5px]">
          {usage.data
            ? `${formatNumber(usage.data.messages)} questions today · ${formatNumber(usage.data.tokens)} / ${formatNumber(usage.data.cap)} tokens`
            : ""}
        </span>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card className="flex min-h-[560px] flex-col overflow-hidden">
          <div className="flex-1 space-y-3 overflow-y-auto p-5">
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <span className="bg-primary-soft text-primary grid size-12 place-items-center rounded-full">
                  <Sparkles className="size-5" />
                </span>
                <p className="mt-3 text-[14px] font-medium">
                  Ask about last month's orders
                </p>
                <p className="text-muted-foreground mt-1 max-w-sm text-[12.5px]">
                  Answers come from your own numbers. No customer names, emails
                  or payment data are sent to the model.
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                  {SUGGESTIONS.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => void send(suggestion)}
                      className="border-border bg-surface text-muted-foreground hover:border-border-strong hover:text-foreground rounded-full border px-3 py-1.5 text-[11.5px] font-medium transition-colors"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((message, index) =>
                message.role === "user" ? (
                  <div key={index} className="flex justify-end">
                    <p className="bg-primary text-primary-foreground max-w-[80%] rounded-[14px] rounded-br-[6px] px-3.5 py-2 text-[13px]">
                      {message.text}
                    </p>
                  </div>
                ) : (
                  <AnswerCard
                    key={index}
                    message={message}
                    onFeedback={(value) => {
                      feedback.mutate({
                        messageId: message.data.messageId,
                        feedback: value,
                      });
                      setMessages((current) =>
                        current.map((item, itemIndex) =>
                          itemIndex === index && item.role === "assistant"
                            ? { ...item, feedback: value }
                            : item
                        )
                      );
                      toast.success("Thanks — feedback stored");
                    }}
                  />
                )
              )
            )}
            {ask.isPending ? (
              <div className="text-muted-foreground flex items-center gap-2 text-[12px]">
                <LoaderCircle className="size-3.5 animate-spin" />
                Reading your data…
              </div>
            ) : null}
          </div>

          <div className="border-border border-t p-3">
            {attachment ? (
              <div className="bg-surface-muted text-muted-foreground mb-2 flex items-center justify-between rounded-[8px] px-2.5 py-1.5 text-[11.5px]">
                CSV attached ({attachment.length} chars)
                <button
                  type="button"
                  onClick={() => setAttachment(null)}
                  className="text-subtle-foreground hover:text-foreground"
                >
                  Remove
                </button>
              </div>
            ) : null}
            <div className="border-border bg-surface-muted/60 flex items-center gap-1.5 rounded-full border py-1 pr-1 pl-2">
              <label
                className="text-subtle-foreground hover:text-foreground grid size-8 cursor-pointer place-items-center rounded-full"
                aria-label="Attach a CSV"
              >
                <Paperclip className="size-4" />
                <input
                  type="file"
                  accept=".csv,text/csv,text/plain"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (!file) return;
                    if (file.size > 10 * 1024 * 1024) {
                      toast.error("Attachments are limited to 10 MB");
                      return;
                    }
                    void file.text().then((text) => {
                      setAttachment(text);
                      toast.success(`${file.name} attached`);
                    });
                  }}
                />
              </label>
              <input
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    void send(draft);
                  }
                }}
                placeholder="Ask me anything…"
                aria-label="Ask the assistant"
                className="placeholder:text-subtle-foreground h-8 min-w-0 flex-1 bg-transparent text-[13px] outline-none"
              />
              <button
                type="button"
                aria-label="Send"
                onClick={() => void send(draft)}
                disabled={ask.isPending || !draft.trim()}
                className="bg-primary grid size-9 place-items-center rounded-full text-white transition-opacity disabled:opacity-50"
              >
                <Send className="size-4" />
              </button>
            </div>
            <p className="text-subtle-foreground mt-2 px-1 text-[10.5px]">
              AI can make mistakes. Check the numbers.
            </p>
          </div>
        </Card>

        <div className="flex flex-col gap-4">
          <Card className="p-4">
            <div className="grid grid-cols-2 gap-1.5">
              {TOOLS.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setTool(item.key)}
                    className={cn(
                      "flex items-center gap-2 rounded-[10px] border p-2.5 text-left text-[12px] font-medium transition-colors",
                      tool === item.key
                        ? "border-primary/40 bg-primary-soft text-primary"
                        : "border-border text-muted-foreground hover:bg-surface-hover hover:text-foreground"
                    )}
                  >
                    <Icon className="size-4" />
                    {item.label}
                  </button>
                );
              })}
            </div>

            <div className="border-border mt-3 border-t pt-3">
              {tool === "sales" ? (
                <div className="space-y-2">
                  <p className="text-muted-foreground text-[12px]">
                    Ask the chat to explain what moved, then it links the screen
                    that holds the numbers.
                  </p>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="w-full"
                    onClick={() =>
                      void send(
                        "Explain what moved in the last 30 days: orders, profit and the best product. Keep it to 3 points."
                      )
                    }
                  >
                    Explain the last 30 days
                  </Button>
                </div>
              ) : null}
              {tool === "seo" ? <SeoTool /> : null}
              {tool === "fraud" ? <FraudTool /> : null}
              {tool === "ads" ? <AdsTool /> : null}
            </div>
          </Card>

          <Card className="p-4">
            <h2 className="text-[13px] font-semibold">What the model sees</h2>
            <ul className="text-muted-foreground mt-2 space-y-1 text-[11.5px]">
              <li>Dates, counts, totals, product names and IDs.</li>
              <li>Order amounts and customer age in days for fraud scoring.</li>
              <li className="text-danger">
                Never names, emails, phone numbers, addresses or card data.
              </li>
            </ul>
            <p className="text-subtle-foreground mt-2 text-[10.5px]">
              Paid tier: prompts are not used for training. Answers are logged
              for 30 days with your user id.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
