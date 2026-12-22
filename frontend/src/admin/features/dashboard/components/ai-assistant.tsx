import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { AnimatePresence, motion } from "motion/react";

import {
  ArrowUp,
  ChartPie,
  Maximize2,
  Mic,
  Paperclip,
  PenLine,
  ShieldCheck,
  TrendingUp,
  X,
} from "@/admin/components/common/icons";
import { Card } from "@/admin/components/ui/card";
import { cn } from "@/utils/cn";

const TOOLS = [
  {
    label: "SEO Writer",
    icon: PenLine,
    tone: "bg-primary-soft text-primary",
    key: "seo",
  },
  {
    label: "Sales Insight",
    icon: ChartPie,
    tone: "bg-violet-soft text-violet",
    key: "sales",
  },
  {
    label: "Fraud Detection",
    icon: ShieldCheck,
    tone: "bg-success-soft text-success",
    key: "fraud",
  },
  {
    label: "ADS Insight",
    icon: TrendingUp,
    tone: "bg-warning-soft text-warning",
    key: "ads",
  },
];

const ORB_GRADIENT =
  "radial-gradient(circle at 32% 26%, #eef5ff 0%, #b4d4ff 11%, #6ba4ff 29%, #3374ef 56%, #1c47c4 82%, #17398f 100%)";

const ORB_SHADOW =
  "inset -14px -18px 30px rgba(12, 34, 94, 0.5), inset 12px 14px 24px rgba(255, 255, 255, 0.32), 0 26px 44px -18px rgba(37, 99, 235, 0.6)";

export function AiAssistant() {
  const navigate = useNavigate();
  const [showTools, setShowTools] = useState(false);
  const open = (tool?: string) =>
    navigate(tool ? `/assistant?tool=${tool}` : "/assistant");

  return (
    <Card className="animate-rise p-5" style={{ animationDelay: "200ms" }}>
      <div className="flex items-start justify-between">
        <h3 className="text-[18px] font-semibold tracking-[-0.02em]">
          AI Assistant
        </h3>
        <button
          type="button"
          onClick={() => open()}
          aria-label="Open AI Assistant"
          className="text-subtle-foreground hover:bg-surface-hover hover:text-foreground grid size-7 place-items-center rounded-[8px] transition-colors"
        >
          <Maximize2 className="size-4" />
        </button>
      </div>

      <div
        className="relative mt-1 h-[196px] overflow-hidden rounded-[16px]"
        onKeyDown={(event) => {
          if (event.key === "Escape") setShowTools(false);
        }}
      >
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 transition-opacity duration-500"
          style={{
            opacity: showTools ? 0.45 : 1,
            backgroundImage:
              "radial-gradient(circle, color-mix(in oklab, var(--muted-foreground) 26%, transparent) 1px, transparent 1px)",
            backgroundSize: "13px 13px",
            backgroundPosition: "center",
            maskImage:
              "radial-gradient(circle at 50% 48%, #000 0%, #000 24%, transparent 70%)",
            WebkitMaskImage:
              "radial-gradient(circle at 50% 48%, #000 0%, #000 24%, transparent 70%)",
          }}
        />

        <AnimatePresence initial={false}>
          {showTools ? (
            <motion.div
              key="tools"
              className="absolute inset-0"
              initial="hidden"
              animate="show"
              exit="hidden"
              variants={{
                hidden: {},
                show: {
                  transition: { staggerChildren: 0.055, delayChildren: 0.03 },
                },
              }}
            >
              <motion.button
                type="button"
                variants={{
                  hidden: { opacity: 0 },
                  show: { opacity: 1, transition: { duration: 0.2 } },
                }}
                onClick={() => setShowTools(false)}
                aria-label="Hide assistant shortcuts"
                className="text-subtle-foreground hover:bg-surface hover:text-foreground absolute top-1 right-1 z-10 grid size-6 place-items-center rounded-full transition-colors"
              >
                <X className="size-3.5" />
              </motion.button>
              <div className="grid h-full grid-cols-2 content-center gap-2 px-1">
                {TOOLS.map((tool) => {
                  const Icon = tool.icon;
                  return (
                    <motion.button
                      key={tool.key}
                      type="button"
                      onClick={() => open(tool.key)}
                      variants={{
                        hidden: { opacity: 0, y: 18, scale: 0.92 },
                        show: {
                          opacity: 1,
                          y: 0,
                          scale: 1,
                          transition: {
                            type: "spring",
                            stiffness: 420,
                            damping: 30,
                          },
                        },
                      }}
                      className="border-border bg-surface/90 hover:border-border-strong hover:bg-surface flex items-center gap-2.5 rounded-[12px] border p-2.5 text-left shadow-[0_1px_2px_rgba(16,24,40,0.03)] backdrop-blur-sm transition-colors"
                    >
                      <span
                        className={cn(
                          "grid size-7 shrink-0 place-items-center rounded-full",
                          tool.tone
                        )}
                      >
                        <Icon className="size-3.5" />
                      </span>
                      <span className="text-[11.5px] leading-tight font-medium">
                        {tool.label}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="orb"
              className="absolute inset-0 grid place-items-center"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.12 } }}
            >
              <motion.button
                type="button"
                onClick={() => setShowTools(true)}
                aria-label="Show assistant shortcuts"
                className="relative grid place-items-center rounded-full focus-visible:outline-offset-4"
                initial={{ scale: 0.86, opacity: 0 }}
                animate={{ scale: 1, opacity: 1, y: [0, -4, 0] }}
                exit={{
                  scale: 0.55,
                  opacity: 0,
                  filter: "blur(8px)",
                  transition: { duration: 0.14, ease: "easeIn" },
                }}
                transition={{
                  scale: { type: "spring", stiffness: 260, damping: 22 },
                  opacity: { duration: 0.25 },
                  y: { duration: 5, repeat: Infinity, ease: "easeInOut" },
                }}
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
              >
                <span
                  aria-hidden
                  className="bg-primary/35 absolute -bottom-4 h-4 w-20 rounded-[50%] blur-lg"
                />
                <span
                  className="relative block size-[96px] rounded-full"
                  style={{ background: ORB_GRADIENT, boxShadow: ORB_SHADOW }}
                >
                  <span
                    aria-hidden
                    className="absolute inset-0 rounded-full opacity-70"
                    style={{
                      background:
                        "radial-gradient(circle at 68% 62%, rgba(125, 211, 252, 0.65), transparent 48%)",
                    }}
                  />
                  <span
                    aria-hidden
                    className="absolute top-[16%] left-[24%] h-[26%] w-[32%] rounded-full bg-white/55 blur-[6px]"
                  />
                </span>
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="border-border bg-surface-muted mt-2 flex items-center gap-1.5 rounded-full border py-2 pr-1.5 pl-2">
        <button
          type="button"
          onClick={() => open()}
          aria-label="Attach a file"
          className="border-border bg-surface text-muted-foreground hover:text-foreground grid size-9 shrink-0 place-items-center rounded-full border shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition-colors"
        >
          <Paperclip className="size-4" />
        </button>
        <input
          onFocus={() => open()}
          readOnly
          placeholder="Ask me anything…"
          className="placeholder:text-subtle-foreground h-8 min-w-0 flex-1 bg-transparent text-[12.5px] outline-none"
          aria-label="Ask the AI assistant"
        />
        <button
          type="button"
          onClick={() => open()}
          aria-label="Dictate"
          className="border-border bg-surface text-muted-foreground hover:text-foreground grid size-9 shrink-0 place-items-center rounded-full border shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition-colors"
        >
          <Mic className="size-4" />
        </button>
        <button
          type="button"
          onClick={() => open()}
          aria-label="Send"
          className="bg-primary hover:bg-primary-hover grid size-10 shrink-0 place-items-center rounded-full text-white shadow-[0_8px_18px_-8px_rgba(44,107,250,0.9)] transition-colors"
        >
          <ArrowUp className="size-4" />
        </button>
      </div>
    </Card>
  );
}
