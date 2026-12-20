import { ChartColumn, ChartPie, LayoutDashboard, TrendingUp, Users } from "@/components/icons";
import type { ComponentType, SVGProps } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/cn";
import { useUiStore } from "@/lib/ui-store";
import { toast } from "notch-toast";

type Widget = {
  id: string;
  title: string;
  description: string;
  tag: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  tone: string;
};

const WIDGETS: Widget[] = [
  { id: "visitors-device", title: "Visitors by Device", description: "Track how customers access your store across mobile, desktop and tablet.", tag: "Audience Insights", icon: ChartPie, tone: "bg-primary-soft text-primary" },
  { id: "dashboard-overview", title: "Dashboard Overview", description: "View key business metrics and performance trends in one place.", tag: "Performance", icon: LayoutDashboard, tone: "bg-violet-soft text-violet" },
  { id: "orders-performance", title: "Orders Performance", description: "Monitor order volume, fulfilment status and sales activity in real time.", tag: "Operations", icon: ChartColumn, tone: "bg-success-soft text-success" },
  { id: "trend-analysis", title: "Trend Analysis", description: "Group customers by behaviour and demographics for targeted marketing.", tag: "Strategy", icon: TrendingUp, tone: "bg-warning-soft text-warning" },
  { id: "customer-segments", title: "Customer Segmentation", description: "Compare retailers, distributors and wholesalers by revenue and repeat rate.", tag: "Audience", icon: Users, tone: "bg-primary-soft text-primary" },
];

export function AddWidgetSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { selectedWidgets, toggleWidget } = useUiStore();

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent width="max-w-[480px]">
        <SheetHeader>
          <SheetTitle>Add Widget</SheetTitle>
          <SheetDescription>Saved to your dashboard layout. Drag-and-drop arrives in a later release.</SheetDescription>
        </SheetHeader>

        <SheetBody className="space-y-2.5">
          {WIDGETS.map((widget) => {
            const Icon = widget.icon;
            const selected = selectedWidgets.includes(widget.id);
            return (
              <div
                key={widget.id}
                className={cn(
                  "flex gap-3.5 rounded-[14px] border p-3.5 transition-colors",
                  selected ? "border-primary/40 bg-primary-soft/40" : "border-border hover:border-border-strong",
                )}
              >
                <span className={cn("grid size-14 shrink-0 place-items-center rounded-[12px] border border-border bg-surface", widget.tone)}>
                  <Icon className="size-6" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-semibold">{widget.title}</p>
                  <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted-foreground">{widget.description}</p>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <Badge tone={selected ? "info" : "neutral"}>#{widget.tag.replace(/\s+/g, "")}</Badge>
                    <Button
                      size="sm"
                      variant={selected ? "soft" : "primary"}
                      className="h-7 rounded-full px-3.5 text-[11.5px]"
                      onClick={() => {
                        toggleWidget(widget.id);
                        toast.success(selected ? `${widget.title} removed` : `${widget.title} added`, { duration: 2600 });
                      }}
                    >
                      {selected ? "Remove" : "Select"}
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </SheetBody>

        <SheetFooter>
          <Button variant="primary" className="w-full" onClick={() => onOpenChange(false)}>
            Done — {selectedWidgets.length} selected
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
