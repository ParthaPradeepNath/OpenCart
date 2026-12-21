import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Navigate, useNavigate } from "react-router-dom";
import { formatCents } from "@opencart/shared";
import { LogOut, Package, Receipt, Wallet } from "@/components/icons";
import { BrandMark } from "@/components/brand";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCard } from "@/components/ui/stat-card";
import { api } from "@/lib/api";
import { isBuyer, signOut, useSession } from "@/lib/auth-client";
import { formatDate, formatNumber } from "@/lib/format";
import { FullScreenLoader } from "@/components/layout/app-shell";

type AccountOrder = {
  id: string;
  orderNo: string;
  createdAt: string;
  status: string;
  paymentStatus: string;
  itemCount: number;
  totalCents: number;
  trackingNo: string | null;
  carrier: string | null;
};

type AccountPayload = {
  user: { id: string; name: string; email: string; role: string };
  customer: { id: string; segment: string; phone: string | null; since: string; emailOptIn: boolean } | null;
  orders: AccountOrder[];
  totals: { orderCount: number; lifetimeCents: number; openCount: number };
};

export function BuyerPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: session, isPending } = useSession();
  const role = (session?.user as { role?: string } | undefined)?.role;

  const { data, isLoading } = useQuery({
    queryKey: ["account"],
    queryFn: () => api.get<AccountPayload>("/api/account"),
    enabled: !isPending && Boolean(session?.session) && isBuyer(role),
    staleTime: 30_000,
  });

  if (isPending) return <FullScreenLoader />;
  if (!session?.session) return <Navigate to="/login" replace />;
  if (!isBuyer(role)) return <Navigate to="/" replace />;

  const firstName = (session.user.name ?? "").split(" ")[0] ?? "there";

  const signOutAndLeave = async () => {
    await signOut();
    queryClient.clear();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-10 border-b border-border bg-surface/85 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-[1080px] items-center justify-between gap-4 px-4 md:px-6">
          <div className="flex items-center gap-2.5">
            <BrandMark size={28} />
            <span className="text-[14px] font-semibold tracking-[-0.01em]">OpenCart</span>
            <span className="rounded-full bg-surface-muted px-2 py-0.5 text-[10.5px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
              Buyer
            </span>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-[12.5px] font-medium leading-tight">{session.user.name}</p>
              <p className="text-[11px] leading-tight text-muted-foreground">{session.user.email}</p>
            </div>
            <Button variant="secondary" size="sm" className="h-8 gap-1.5 bg-surface" onClick={signOutAndLeave}>
              <LogOut className="size-[15px]" />
              Sign out
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[1080px] flex-col gap-5 px-4 py-6 md:px-6">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.02em]">Hi {firstName}</h1>
          <p className="mt-0.5 text-[12.5px] text-muted-foreground">
            {data?.customer ? "Your order history with this store, all in one place." : "Your buyer account is set up. Orders will show up here once they’re placed."}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {isLoading || !data ? (
            [0, 1, 2].map((index) => <Skeleton key={index} className="h-[86px] rounded-[14px]" />)
          ) : (
            <>
              <StatCard label="Orders placed" value={formatNumber(data.totals.orderCount)} icon={Receipt} tone="primary" />
              <StatCard label="Lifetime spend" value={formatCents(data.totals.lifetimeCents)} icon={Wallet} tone="success" />
              <StatCard label="In progress" value={formatNumber(data.totals.openCount)} icon={Package} tone="warning" hint="Paid, packed or shipped" />
            </>
          )}
        </div>

        <Card className="overflow-hidden p-0">
          <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
            <p className="text-[13px] font-semibold tracking-[-0.01em]">Your orders</p>
            {data?.customer ? <p className="text-[11.5px] text-muted-foreground">Customer since {formatDate(data.customer.since, { month: "short", year: "numeric" })}</p> : null}
          </div>

          {data && data.orders.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icon={<Package className="size-5" />}
                title="No orders yet"
                description="Orders you place with this store will appear here with their status and tracking."
              />
            </div>
          ) : (
          <div className="overflow-x-auto">
            <table className="flush-table card-table w-full min-w-[640px] border-collapse text-left">
              <thead>
                <tr>
                  {["Order", "Placed", "Items", "Total", "Status", "Tracking"].map((label) => (
                    <th key={label} className="px-4 py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-subtle-foreground">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, index) => (
                    <tr key={index}>
                      <td colSpan={6} className="px-4 py-2.5">
                        <Skeleton className="h-6 w-full" />
                      </td>
                    </tr>
                  ))
                ) : (
                  (data?.orders ?? []).map((order) => (
                    <tr key={order.id}>
                      <td className="px-4 py-3 text-[12.5px] font-medium tabular">{order.orderNo}</td>
                      <td className="px-4 py-3 text-[12.5px] text-muted-foreground">{formatDate(order.createdAt)}</td>
                      <td className="px-4 py-3 text-[12.5px] tabular text-muted-foreground">{order.itemCount}</td>
                      <td className="px-4 py-3 text-[12.5px] font-medium tabular">{formatCents(order.totalCents)}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="px-4 py-3 text-[12px] text-muted-foreground">
                        {order.trackingNo ? `${order.carrier ?? "Carrier"} · ${order.trackingNo}` : "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          )}
        </Card>

        {data?.customer ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Card className="p-4">
              <p className="text-[11.5px] font-medium text-muted-foreground">Contact</p>
              <p className="mt-1.5 text-[13px] font-medium">{data.user.name}</p>
              <p className="text-[12.5px] text-muted-foreground">{data.user.email}</p>
              <p className="mt-1 text-[12.5px] text-muted-foreground">{data.customer.phone ?? "No phone on file"}</p>
            </Card>
            <Card className="p-4">
              <p className="text-[11.5px] font-medium text-muted-foreground">Account</p>
              <p className="mt-1.5 text-[13px] font-medium capitalize">{data.customer.segment} customer</p>
              <p className="text-[12.5px] text-muted-foreground">
                {data.customer.emailOptIn ? "Receiving store email updates" : "Email updates paused"}
              </p>
            </Card>
          </div>
        ) : null}
      </main>
    </div>
  );
}
