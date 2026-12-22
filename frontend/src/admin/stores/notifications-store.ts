import { create } from "zustand";
import { persist } from "zustand/middleware";

export type NotificationKind = "order" | "stock" | "refund" | "review";

export type AdminNotification = {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  minutesAgo: number;
  href: string;
  read: boolean;
};

const SEED: AdminNotification[] = [
  {
    id: "order-10564",
    kind: "order",
    title: "New order #10564",
    body: "2 items · ₹284 · online store",
    minutesAgo: 4,
    href: "/admin/orders",
    read: false,
  },
  {
    id: "stock-monitors",
    kind: "stock",
    title: "Low stock: Studio Reference Over-Ear Monitors",
    body: "6 units left, threshold 12",
    minutesAgo: 22,
    href: "/admin/products",
    read: false,
  },
  {
    id: "refund-10481",
    kind: "refund",
    title: "Refund requested on #10481",
    body: "Customer says the parcel arrived damaged",
    minutesAgo: 58,
    href: "/admin/orders",
    read: false,
  },
  {
    id: "review-9931",
    kind: "review",
    title: "New 5-star review on #9931",
    body: "“Arrived a day early, packaging was perfect.”",
    minutesAgo: 190,
    href: "/admin/products",
    read: true,
  },
];

type NotificationsState = {
  items: AdminNotification[];
  markRead: (id: string) => void;
  markUnread: (id: string) => void;
  markAllRead: () => void;
  dismiss: (id: string) => void;
  clearAll: () => void;
  restore: (items: AdminNotification[]) => void;
  reset: () => void;
};

export const useNotificationsStore = create<NotificationsState>()(
  persist(
    (set) => ({
      items: SEED,
      markRead: (id) =>
        set((state) => ({
          items: state.items.map((item) =>
            item.id === id ? { ...item, read: true } : item
          ),
        })),
      markUnread: (id) =>
        set((state) => ({
          items: state.items.map((item) =>
            item.id === id ? { ...item, read: false } : item
          ),
        })),
      markAllRead: () =>
        set((state) => ({
          items: state.items.map((item) => ({ ...item, read: true })),
        })),
      dismiss: (id) =>
        set((state) => ({
          items: state.items.filter((item) => item.id !== id),
        })),
      clearAll: () => set({ items: [] }),
      restore: (items) => set({ items }),
      reset: () => set({ items: SEED }),
    }),
    { name: "opencart-admin-notifications" }
  )
);

export function formatAge(minutesAgo: number) {
  if (minutesAgo < 1) return "now";
  if (minutesAgo < 60) return `${Math.round(minutesAgo)}m`;
  if (minutesAgo < 1440) return `${Math.round(minutesAgo / 60)}h`;
  return `${Math.round(minutesAgo / 1440)}d`;
}
