import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";

import {
  Bell,
  Check,
  CircleDot,
  Inbox,
  RotateCcw,
  ShoppingCart,
  Sparkles,
  Tag,
  X,
} from "@/admin/components/common/icons";
import { Button } from "@/admin/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/admin/components/ui/popover";
import {
  type AdminNotification,
  formatAge,
  type NotificationKind,
  useNotificationsStore,
} from "@/admin/stores/notifications-store";
import { cn } from "@/utils/cn";

const KIND: Record<NotificationKind, { icon: typeof Bell; tone: string }> = {
  order: { icon: ShoppingCart, tone: "bg-primary-soft text-primary" },
  stock: { icon: Tag, tone: "bg-warning-soft text-warning" },
  refund: { icon: RotateCcw, tone: "bg-danger-soft text-danger" },
  review: { icon: Sparkles, tone: "bg-success-soft text-success" },
};

type Filter = "all" | "unread";

export function NotificationsPopover() {
  const {
    items,
    markRead,
    markUnread,
    markAllRead,
    dismiss,
    clearAll,
    restore,
  } = useNotificationsStore();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const [cleared, setCleared] = useState<AdminNotification[] | null>(null);
  const reduceMotion = useReducedMotion();

  const unread = items.filter((item) => !item.read).length;
  const list = filter === "unread" ? items.filter((item) => !item.read) : items;

  const openNotification = (item: AdminNotification) => {
    markRead(item.id);
    setOpen(false);
    navigate(item.href);
  };

  const handleClearAll = () => {
    setCleared(items);
    clearAll();
  };

  const undoClear = () => {
    if (cleared) restore(cleared);
    setCleared(null);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          aria-label={
            unread > 0 ? `Notifications, ${unread} unread` : "Notifications"
          }
        >
          <Bell />
          {unread > 0 ? (
            <span className="bg-primary ring-surface absolute top-2 right-2 size-1.5 rounded-full ring-2" />
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[360px] overflow-hidden p-0">
        <div className="border-border flex items-center justify-between gap-2 border-b px-4 py-3">
          <div className="flex items-center gap-2">
            <p className="text-[13.5px] font-semibold">Notifications</p>
            {unread > 0 ? (
              <span className="bg-primary-soft text-primary rounded-[12px] px-1.5 py-0.5 text-[11px] font-semibold">
                {unread} new
              </span>
            ) : null}
          </div>
          <button
            type="button"
            onClick={markAllRead}
            disabled={unread === 0}
            className="text-muted-foreground hover:text-foreground text-[11.5px] font-medium transition-colors disabled:pointer-events-none disabled:opacity-40"
          >
            Mark all read
          </button>
        </div>

        <div className="border-border flex items-center gap-1 border-b px-3 py-1.5">
          {(["all", "unread"] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              aria-pressed={filter === key}
              className={cn(
                "rounded-[7px] px-2.5 py-1 text-[11.5px] font-medium transition-colors",
                filter === key
                  ? "bg-primary-soft text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {key === "all" ? `All ${items.length}` : `Unread ${unread}`}
            </button>
          ))}
        </div>

        <div className="max-h-[330px] overflow-y-auto">
          {list.length > 0 ? (
            <AnimatePresence initial={false}>
              {list.map((item) => {
                const { icon: Icon, tone } = KIND[item.kind];
                return (
                  <motion.div
                    key={item.id}
                    layout={!reduceMotion}
                    initial={reduceMotion ? false : { opacity: 0, x: 8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0, x: 8 }}
                    transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    className="group border-border hover:bg-surface-hover relative border-b transition-colors last:border-b-0"
                  >
                    <button
                      type="button"
                      onClick={() => openNotification(item)}
                      className="flex w-full items-start gap-3 py-3 pr-14 pl-4 text-left"
                    >
                      <span
                        className={cn(
                          "mt-0.5 grid size-7 shrink-0 place-items-center rounded-[9px]",
                          tone
                        )}
                      >
                        <Icon className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span
                          className={cn(
                            "block truncate text-[12.5px]",
                            item.read
                              ? "text-muted-foreground font-medium"
                              : "font-semibold"
                          )}
                        >
                          {item.title}
                        </span>
                        <span className="text-muted-foreground mt-0.5 block text-[11.5px] leading-relaxed">
                          {item.body}
                        </span>
                      </span>
                    </button>
                    <div className="pointer-events-none absolute top-3 right-3 flex w-[62px] items-center justify-end gap-1.5">
                      <span
                        className={cn(
                          "size-1.5 shrink-0 rounded-full transition-opacity group-hover:opacity-0",
                          item.read ? "bg-transparent" : "bg-primary"
                        )}
                      />
                      <span className="text-subtle-foreground text-[11px] transition-opacity group-hover:opacity-0">
                        {formatAge(item.minutesAgo)}
                      </span>
                      <div className="pointer-events-auto absolute inset-y-0 right-0 flex items-center gap-0.5 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
                        <RowAction
                          label={
                            item.read
                              ? `Mark “${item.title}” as unread`
                              : `Mark “${item.title}” as read`
                          }
                          onClick={() =>
                            item.read ? markUnread(item.id) : markRead(item.id)
                          }
                        >
                          {item.read ? <CircleDot /> : <Check />}
                        </RowAction>
                        <RowAction
                          label={`Dismiss “${item.title}”`}
                          onClick={() => dismiss(item.id)}
                        >
                          <X />
                        </RowAction>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          ) : (
            <div className="px-6 py-9 text-center">
              <span className="bg-surface-muted text-subtle-foreground mx-auto grid size-10 place-items-center rounded-full">
                <Inbox className="size-5" />
              </span>
              <p className="mt-3 text-[12.5px] font-semibold">
                {cleared
                  ? "Notifications cleared"
                  : filter === "unread"
                    ? "Nothing unread"
                    : "You're all caught up"}
              </p>
              <p className="text-muted-foreground mt-1 text-[11.5px]">
                New orders, low stock and refunds arrive here.
              </p>
              {cleared ? (
                <button
                  type="button"
                  onClick={undoClear}
                  className="text-primary mt-3 inline-flex items-center gap-1.5 text-[11.5px] font-medium"
                >
                  <RotateCcw className="size-3.5" /> Undo clear
                </button>
              ) : filter === "unread" ? (
                <button
                  type="button"
                  onClick={() => setFilter("all")}
                  className="text-primary mt-3 text-[11.5px] font-medium"
                >
                  View all notifications
                </button>
              ) : null}
            </div>
          )}
        </div>

        <div className="border-border flex items-center justify-between border-t px-4 py-2.5">
          <button
            type="button"
            onClick={handleClearAll}
            disabled={items.length === 0}
            className="text-muted-foreground hover:text-danger text-[11.5px] font-medium transition-colors disabled:pointer-events-none disabled:opacity-40"
          >
            Clear all
          </button>
          <Link
            to="/admin/orders"
            onClick={() => setOpen(false)}
            className="text-primary text-[12.5px] font-medium"
          >
            View all activity
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function RowAction({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="text-subtle-foreground hover:bg-surface hover:text-foreground grid size-6 place-items-center rounded-[6px] transition-colors [&_svg]:size-3.5"
    >
      {children}
    </button>
  );
}
