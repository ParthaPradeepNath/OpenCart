import { useNavigate } from "react-router-dom";
import { ArrowUpRight, ChartPie, Maximize2, Mic, Paperclip, PenLine, Send, ShieldCheck, Sparkles, TrendingUp } from "@/components/icons";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/cn";

const TOOLS = [
  { label: "SEO Writer", icon: PenLine, tone: "bg-primary-soft text-primary", key: "seo", note: "Product copy" },
  { label: "Sales Insight", icon: ChartPie, tone: "bg-violet-soft text-violet", key: "sales", note: "Explain the period" },
  { label: "Fraud Detection", icon: ShieldCheck, tone: "bg-success-soft text-success", key: "fraud", note: "Score an order" },
  { label: "ADS Insight", icon: TrendingUp, tone: "bg-warning-soft text-warning", key: "ads", note: "Channel advice" },
];

export function AiAssistant() {
  const navigate = useNavigate();
  const open = (tool?: string) => navigate(tool ? `/assistant?tool=${tool}` : "/assistant");
  return (
    <Card className="animate-rise p-5" style={{ animationDelay: "200ms" }}>
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-[15px] font-semibold tracking-[-0.01em]">AI Assistant</h3>
          <p className="mt-0.5 text-[11.5px] text-subtle-foreground">Your store, explained</p>
        </div>
        <div className="flex items-center gap-1">
          <Badge tone="violet" className="h-5">Live</Badge>
          <button
            type="button"
            onClick={() => open()}
            aria-label="Open AI Assistant"
            className="grid size-7 place-items-center rounded-[8px] text-subtle-foreground transition-colors hover:bg-surface-hover hover:text-foreground"
          >
            <Maximize2 className="size-4" />
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2.5">
        {TOOLS.map((tool) => {
          const Icon = tool.icon;
          return (
            <button
              key={tool.label}
              type="button"
              onClick={() => open()}
              className="group flex flex-col items-start gap-2.5 rounded-[12px] border border-border bg-surface-muted/40 p-3 text-left transition-all hover:-translate-y-0.5 hover:border-border-strong hover:bg-surface hover:shadow-card"
            >
              <span className={cn("grid size-8 place-items-center rounded-full", tool.tone)}>
                <Icon className="size-4" />
              </span>
              <span className="text-[12px] font-medium leading-tight">{tool.label}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex items-center gap-1.5 rounded-full border border-border bg-surface-muted/60 py-1 pl-2.5 pr-1">
        <button type="button" onClick={() => open()} aria-label="Attach a file" className="grid size-7 place-items-center rounded-full text-subtle-foreground hover:text-foreground">
          <Paperclip className="size-4" />
        </button>
        <input
          onFocus={() => open()}
          readOnly
          placeholder="Ask me anything…"
          className="h-6 min-w-0 flex-1 bg-transparent text-[12.5px] outline-none placeholder:text-subtle-foreground"
          aria-label="Ask the AI assistant"
        />
        <button type="button" onClick={() => open()} aria-label="Dictate" className="grid size-7 place-items-center rounded-full text-subtle-foreground hover:text-foreground">
          <Mic className="size-4" />
        </button>
        <button
          type="button"
          onClick={() => open()}
          aria-label="Send"
          className="grid size-8 place-items-center rounded-full bg-primary text-white transition-opacity hover:opacity-90"
        >
          <Send className="size-3.5" />
        </button>
      </div>

      <p className="mt-2.5 flex items-center gap-1.5 text-[10.5px] text-subtle-foreground">
        <Sparkles className="size-3" />
        Reads your live store data · see how in the assistant
        <ArrowUpRight className="size-3" />
      </p>
    </Card>
  );
}
