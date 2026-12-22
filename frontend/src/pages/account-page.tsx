import { useState } from "react";
import { Link } from "react-router-dom";

import type { StoreCatalog } from "@opencart/shared";
import {
  formatCents,
  ORDER_STATUS_LABEL,
  type OrderStatus,
} from "@opencart/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "notch-toast";

import {
  Bell,
  HeartOutline,
  MapPin,
  Package,
  Receipt,
  Settings as SettingsIcon,
  User,
} from "@/components/common/icons";
import { useTheme } from "@/components/common/theme-provider";
import { AccountOrderDetail } from "@/features/account/components/order-detail";
import { SavedAddresses } from "@/features/account/components/saved-addresses";
import { signOut } from "@/features/auth/services/auth-service";
import { ProductCard } from "@/features/product/components/product-card";
import { useSession } from "@/hooks/use-session";
import { useWishlistIds } from "@/hooks/use-wishlist";
import { api } from "@/services/api-client";
import { cn } from "@/utils/cn";
import { isStaff } from "@/utils/session";

type AccountOrder = {
  id: string;
  orderNo: string;
  createdAt: string | null;
  status: OrderStatus;
  paymentStatus: string;
  itemCount: number;
  totalCents: number;
  trackingNo: string | null;
  carrier: string | null;
};

type AccountPayload = {
  user: {
    id: string;
    name: string;
    email: string;
    image: string | null;
    role: string;
  };
  customer: {
    id: string;
    segment: string;
    phone: string | null;
    since: string | null;
    emailOptIn: boolean;
  } | null;
  orders: AccountOrder[];
  wishlist: { productId: string }[];
  totals: { orderCount: number; lifetimeCents: number; openCount: number };
};

const SECTIONS = [
  { id: "profile", label: "My profile", Icon: User },
  { id: "orders", label: "Orders", Icon: Package },
  { id: "addresses", label: "Addresses", Icon: MapPin },
  { id: "favorites", label: "Favourites", Icon: HeartOutline },
  { id: "notifications", label: "Notifications", Icon: Bell },
  { id: "settings", label: "Settings", Icon: SettingsIcon },
];

const formatDate = (value: string | null) =>
  value
    ? new Date(value).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";

const statusTone: Record<OrderStatus, string> = {
  pending_payment: "bg-gold/15 text-gold",
  paid: "bg-accent-soft text-accent-ink",
  shipped: "bg-accent-soft text-accent-ink",
  delivered: "bg-success/12 text-success",
  cancelled: "bg-paper-deep text-subtle",
  refunded: "bg-paper-deep text-subtle",
};

function Panel({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className="border-line bg-surface scroll-mt-28 rounded-[26px] border p-6 sm:p-8"
    >
      <h2 className="display text-[24px] leading-tight">{title}</h2>
      <div className="mt-6">{children}</div>
    </section>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-subtle text-[10.5px] font-semibold tracking-[0.16em] uppercase">
        {label}
      </p>
      <p className="text-ink mt-1.5 truncate text-[13.5px]">{value}</p>
    </div>
  );
}

export function AccountPage() {
  const { data: session } = useSession();
  const { theme, setTheme } = useTheme();
  const savedIds = useWishlistIds();
  const { data, isLoading, isError } = useQuery({
    queryKey: ["account"],
    queryFn: () => api.get<AccountPayload>("/api/account"),
    retry: false,
  });
  const { data: catalog } = useQuery({
    queryKey: ["store", "catalog", "account-favorites"],
    queryFn: () => api.get<StoreCatalog>("/api/store/catalog", { limit: 100 }),
  });

  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [openOrderNo, setOpenOrderNo] = useState<string | null>(null);
  const [draft, setDraft] = useState({ name: "", phone: "", emailOptIn: true });

  const saveProfile = useMutation({
    mutationFn: (input: { name: string; phone: string; emailOptIn: boolean }) =>
      api.patch<AccountPayload>("/api/account", input),
    onSuccess: (payload) => {
      queryClient.setQueryData(["account"], payload);
      queryClient.invalidateQueries({ queryKey: ["session"] });
      setEditing(false);
      toast.success("Profile saved");
    },
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : "Couldn’t save your profile",
        { dismissible: true }
      );
    },
  });

  const startEditing = () => {
    if (!data) return;
    setDraft({
      name: data.user.name,
      phone: data.customer?.phone ?? "",
      emailOptIn: data.customer?.emailOptIn ?? true,
    });
    setEditing(true);
  };

  if (!session) {
    return (
      <div className="mx-auto max-w-[560px] px-5 py-24 text-center">
        <h1 className="display text-[34px]">Sign in to see your account</h1>
        <p className="text-muted mx-auto mt-2 max-w-[380px] text-[13px] leading-relaxed">
          Your profile, orders and favourites live behind your account.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/login"
            className="btn-primary inline-flex h-10 items-center rounded-full px-5 text-[12.5px] font-medium"
          >
            Sign in
          </Link>
          <Link
            to="/signup"
            className="btn-secondary text-ink inline-flex h-10 items-center rounded-full px-5 text-[12.5px] font-medium"
          >
            Create account
          </Link>
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="mx-auto max-w-[560px] px-5 py-24 text-center">
        <h1 className="display text-[34px]">We couldn’t load your account</h1>
        <p className="text-muted mx-auto mt-2 max-w-[400px] text-[13px] leading-relaxed">
          {isLoading
            ? "Loading your details…"
            : "Check your connection and reload the page."}
        </p>
      </div>
    );
  }

  const { user, customer, orders, totals } = data;
  const avatar =
    user.image ||
    `https://api.dicebear.com/11.x/glass/svg?animation=true&seed=${encodeURIComponent(user.email)}`;
  const byId = new Map(
    (catalog?.products ?? []).map((product) => [product.id, product])
  );
  const favorites = savedIds
    .map((id) => byId.get(id))
    .filter((product) => product !== undefined);

  const notifications = orders
    .map((order) => {
      if (order.status === "shipped") {
        return {
          orderNo: order.orderNo,
          title: `Order ${order.orderNo} is on its way`,
          detail: order.trackingNo
            ? `${order.carrier ?? "Courier"} · tracking ${order.trackingNo}`
            : "Tracking will appear here once the courier scans it.",
          date: order.createdAt,
        };
      }
      if (order.status === "delivered") {
        return {
          orderNo: order.orderNo,
          title: `Order ${order.orderNo} was delivered`,
          detail: "Open the order to start a return within 30 days.",
          date: order.createdAt,
        };
      }
      if (order.status === "pending_payment") {
        return {
          orderNo: order.orderNo,
          title: `Order ${order.orderNo} is awaiting payment`,
          detail: "Complete the payment to release it to the studio.",
          date: order.createdAt,
        };
      }
      if (order.status === "refunded") {
        return {
          orderNo: order.orderNo,
          title: `Order ${order.orderNo} was refunded`,
          detail: "Refunds land back on the original payment method.",
          date: order.createdAt,
        };
      }
      return {
        orderNo: order.orderNo,
        title: `Order ${order.orderNo} is confirmed`,
        detail: "We’ll email you as soon as it ships.",
        date: order.createdAt,
      };
    })
    .slice(0, 6);

  return (
    <div className="mx-auto max-w-[1240px] px-5 pt-10 pb-24">
      <header className="flex flex-wrap items-center gap-4">
        <img
          src={avatar}
          alt=""
          className="border-line bg-surface size-14 rounded-full border p-0.5"
        />
        <div className="min-w-0">
          <h1 className="display text-[clamp(28px,3.4vw,40px)] leading-tight">
            Your account
          </h1>
          <p className="text-subtle truncate text-[12.5px]">
            {user.name} · {user.email}
          </p>
        </div>
        <div className="ml-auto flex items-center gap-6 sm:gap-8">
          <div>
            <p className="tabular text-[19px] font-semibold">
              {totals.orderCount}
            </p>
            <p className="text-subtle text-[10px] tracking-[0.14em] uppercase">
              Orders
            </p>
          </div>
          <div>
            <p className="tabular text-[19px] font-semibold">
              {formatCents(totals.lifetimeCents)}
            </p>
            <p className="text-subtle text-[10px] tracking-[0.14em] uppercase">
              Lifetime
            </p>
          </div>
        </div>
      </header>

      <div className="mt-10 grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-8">
        <nav
          aria-label="Account sections"
          className="min-w-0 lg:sticky lg:top-24 lg:h-max"
        >
          <ul className="no-scrollbar -mx-1 flex w-full min-w-0 gap-2 overflow-x-auto px-1 lg:mx-0 lg:flex-col lg:gap-1 lg:px-0">
            {SECTIONS.map(({ id, label, Icon }) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  className="text-ink-soft hover:bg-surface hover:text-ink flex shrink-0 items-center gap-2.5 rounded-full px-3.5 py-2.5 text-[12.5px] font-medium whitespace-nowrap transition-colors lg:rounded-[12px]"
                >
                  <Icon className="text-subtle size-4" />
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="space-y-6">
          <Panel id="profile" title="My profile">
            {editing ? (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  saveProfile.mutate({
                    name: draft.name.trim(),
                    phone: draft.phone.trim(),
                    emailOptIn: draft.emailOptIn,
                  });
                }}
                className="grid gap-4"
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-subtle text-[10.5px] font-semibold tracking-[0.16em] uppercase">
                      Name
                    </span>
                    <input
                      value={draft.name}
                      onChange={(event) =>
                        setDraft((current) => ({
                          ...current,
                          name: event.target.value,
                        }))
                      }
                      required
                      minLength={2}
                      className="border-line focus:border-line-strong bg-paper mt-1.5 h-10 w-full rounded-[10px] border px-3 text-[13.5px] outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="text-subtle text-[10.5px] font-semibold tracking-[0.16em] uppercase">
                      Phone
                    </span>
                    <input
                      value={draft.phone}
                      onChange={(event) =>
                        setDraft((current) => ({
                          ...current,
                          phone: event.target.value,
                        }))
                      }
                      placeholder="Not added"
                      className="border-line focus:border-line-strong bg-paper placeholder:text-subtle mt-1.5 h-10 w-full rounded-[10px] border px-3 text-[13.5px] outline-none"
                    />
                  </label>
                </div>
                <label className="border-line bg-paper flex items-center justify-between gap-4 rounded-[12px] border px-4 py-3">
                  <span>
                    <span className="block text-[13px] font-medium">
                      Newsletter
                    </span>
                    <span className="text-subtle text-[11.5px]">
                      Order updates and the occasional new arrival.
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={draft.emailOptIn}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        emailOptIn: event.target.checked,
                      }))
                    }
                    className="accent-ink size-4"
                  />
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="submit"
                    disabled={saveProfile.isPending}
                    className="btn-primary inline-flex h-10 items-center rounded-full px-5 text-[12.5px] font-medium disabled:opacity-60"
                  >
                    {saveProfile.isPending ? "Saving…" : "Save changes"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="btn-secondary text-ink inline-flex h-10 items-center rounded-full px-5 text-[12.5px] font-medium"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Name" value={user.name} />
                  <Field label="Email" value={user.email} />
                  <Field
                    label="Account type"
                    value={isStaff(user) ? "Seller account" : "Buyer account"}
                  />
                  <Field
                    label="Customer since"
                    value={formatDate(customer?.since ?? null)}
                  />
                  <Field label="Phone" value={customer?.phone ?? "Not added"} />
                  <Field
                    label="Newsletter"
                    value={
                      customer?.emailOptIn ? "Subscribed" : "Not subscribed"
                    }
                  />
                </div>
                <button
                  type="button"
                  onClick={startEditing}
                  className="btn-secondary text-ink mt-5 inline-flex h-10 items-center rounded-full px-5 text-[12.5px] font-medium"
                >
                  Edit details
                </button>
              </>
            )}
          </Panel>

          <Panel id="addresses" title="Saved addresses">
            <SavedAddresses />
          </Panel>

          <Panel id="orders" title="Orders">
            {orders.length === 0 ? (
              <div className="border-line bg-paper rounded-[18px] border px-6 py-10 text-center">
                <Package className="text-subtle mx-auto size-6" />
                <p className="mt-3 text-[13.5px] font-medium">No orders yet</p>
                <p className="text-subtle mx-auto mt-1 max-w-[320px] text-[12px] leading-relaxed">
                  When you place an order it appears here with its status and
                  tracking.
                </p>
                <Link
                  to="/shop"
                  className="btn-primary mt-5 inline-flex h-10 items-center rounded-full px-5 text-[12.5px] font-medium"
                >
                  Browse the catalogue
                </Link>
              </div>
            ) : (
              <ul className="divide-line divide-y">
                {orders.map((order) => (
                  <li
                    key={order.id}
                    className="flex flex-wrap items-center gap-x-4 gap-y-2 py-4 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <Link
                        to={`/order/${order.orderNo}`}
                        className="text-[13.5px] font-medium hover:underline"
                      >
                        {order.orderNo}
                      </Link>
                      <p className="text-subtle text-[11.5px]">
                        {formatDate(order.createdAt)} · {order.itemCount}{" "}
                        {order.itemCount === 1 ? "item" : "items"}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-1 text-[10.5px] font-semibold tracking-[0.08em] uppercase",
                        statusTone[order.status]
                      )}
                    >
                      {ORDER_STATUS_LABEL[order.status]}
                    </span>
                    <div className="ml-auto flex items-center gap-4">
                      <p className="tabular text-[13px] font-semibold">
                        {formatCents(order.totalCents)}
                      </p>
                      <Link
                        to={`/order/${order.orderNo}`}
                        className="text-subtle hover:text-ink"
                        aria-label={`Open order ${order.orderNo}`}
                      >
                        <Receipt className="size-4" />
                      </Link>
                      <button
                        type="button"
                        onClick={() =>
                          setOpenOrderNo((current) =>
                            current === order.orderNo ? null : order.orderNo
                          )
                        }
                        aria-expanded={openOrderNo === order.orderNo}
                        className="text-subtle hover:text-ink text-[11.5px] font-medium"
                      >
                        {openOrderNo === order.orderNo
                          ? "Hide details"
                          : "Details"}
                      </button>
                    </div>
                    {openOrderNo === order.orderNo ? (
                      <div className="w-full">
                        <AccountOrderDetail
                          orderNo={order.orderNo.replace(/^#/, "")}
                        />
                      </div>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel id="favorites" title="Favourites">
            {favorites.length === 0 ? (
              <div className="border-line bg-paper rounded-[18px] border px-6 py-10 text-center">
                <HeartOutline className="text-subtle mx-auto size-6" />
                <p className="mt-3 text-[13.5px] font-medium">
                  Nothing saved yet
                </p>
                <Link
                  to="/shop"
                  className="btn-primary mt-5 inline-flex h-10 items-center rounded-full px-5 text-[12.5px] font-medium"
                >
                  Browse the catalogue
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-x-5 gap-y-8 xl:grid-cols-3">
                {favorites.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </Panel>

          <Panel id="notifications" title="Notifications">
            {notifications.length === 0 ? (
              <p className="text-subtle text-[13px]">
                Nothing needs your attention right now.
              </p>
            ) : (
              <ul className="space-y-3">
                {notifications.map((notification) => (
                  <li
                    key={notification.orderNo}
                    className="border-line bg-paper flex items-start gap-3 rounded-[16px] border px-4 py-3.5"
                  >
                    <Bell className="text-subtle mt-0.5 size-4 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium">
                        {notification.title}
                      </p>
                      <p className="text-subtle mt-0.5 text-[11.5px] leading-relaxed">
                        {notification.detail}
                      </p>
                    </div>
                    <span className="text-subtle ml-auto shrink-0 text-[11px]">
                      {formatDate(notification.date)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel id="settings" title="Settings">
            <div className="flex flex-wrap items-center gap-2">
              {(["light", "dark", "system"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setTheme(option)}
                  aria-pressed={theme === option}
                  className={cn(
                    "h-10 rounded-full border px-4 text-[12.5px] font-medium capitalize transition-colors",
                    theme === option
                      ? "border-ink bg-ink text-paper"
                      : "border-line text-ink-soft hover:border-line-strong hover:text-ink"
                  )}
                >
                  {option}
                </button>
              ))}
            </div>
            <div className="border-line-strong mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-dashed pt-5">
              <button
                type="button"
                onClick={() => void signOut()}
                className="border-danger/40 text-danger hover:bg-danger/10 h-10 rounded-full border px-4 text-[12.5px] font-medium transition-colors"
              >
                Log out
              </button>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
