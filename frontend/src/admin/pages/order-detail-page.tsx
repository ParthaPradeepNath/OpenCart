import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import {
  formatCents,
  ORDER_STATUS_LABEL,
  PAYMENT_METHOD_LABEL,
} from "@opencart/shared";

import {
  ArrowLeft,
  Banknote2,
  CreditCard,
  Truck,
  Users,
} from "@/admin/components/common/icons";
import { Avatar } from "@/admin/components/ui/avatar";
import { StatusBadge } from "@/admin/components/ui/badge";
import { Button } from "@/admin/components/ui/button";
import { Card } from "@/admin/components/ui/card";
import { Skeleton } from "@/admin/components/ui/skeleton";
import {
  useCollectCash,
  useOrder,
  useUpdateOrderStatus,
} from "@/admin/features/orders/api";
import {
  RefundDialog,
  ShipDialog,
} from "@/admin/features/orders/components/order-dialogs";
import { formatDate, formatNumber } from "@/admin/utils/format";
import { toast } from "@/lib/toast";
import { cn } from "@/utils/cn";

const EVENT_TONE: Record<string, string> = {
  "order.created": "bg-primary",
  "payment.succeeded": "bg-success",
  "order.shipped": "bg-violet",
  "order.delivered": "bg-success",
  "order.refunded": "bg-warning",
  "order.cancelled": "bg-danger",
};

export function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: order, isLoading, isError, refetch } = useOrder(id);
  const updateStatus = useUpdateOrderStatus(id ?? "");
  const collectCash = useCollectCash(id ?? "");
  const [shipOpen, setShipOpen] = useState(false);
  const [refundOpen, setRefundOpen] = useState(false);

  const advance = async (status: "delivered" | "cancelled") => {
    if (!order) return;
    try {
      await updateStatus.mutateAsync({ status });
      toast.success(`${order.orderNo} marked as ${status}`);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Couldn’t update the order"
      );
    }
  };

  const collectCashNow = async () => {
    if (!order) return;
    try {
      await collectCash.mutateAsync();
      toast.success(`Cash collected for ${order.orderNo}`);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Couldn’t record the payment"
      );
    }
  };

  if (isLoading || !order) {
    return (
      <div className="flex flex-col gap-4 p-4 md:p-6">
        <Skeleton className="h-8 w-40" />
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
          <Skeleton className="h-72 rounded-[16px]" />
          <Skeleton className="h-72 rounded-[16px]" />
        </div>
        {isError ? (
          <p className="text-muted-foreground text-[13px]">
            Couldn’t load this order.{" "}
            <button
              type="button"
              onClick={() => void refetch()}
              className="text-primary font-medium hover:underline"
            >
              Retry
            </button>
          </p>
        ) : null}
      </div>
    );
  }

  const canShip = order.status === "paid";
  const canDeliver = order.status === "shipped";
  const canCancel =
    order.status === "pending_payment" || order.status === "paid";
  const canRefund =
    order.paymentStatus === "paid" ||
    order.paymentStatus === "partially_refunded";
  const canCollectCash =
    order.paymentMethod === "cod" &&
    order.paymentStatus === "pending" &&
    ["paid", "shipped", "delivered"].includes(order.status);

  return (
    <div className="flex flex-col gap-5 p-4 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <button
            type="button"
            onClick={() => navigate("/admin/orders")}
            className="text-muted-foreground hover:text-foreground mb-2 inline-flex items-center gap-1.5 text-[12px] font-medium"
          >
            <ArrowLeft className="size-3.5" />
            All orders
          </button>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="tabular text-[22px] font-semibold tracking-[-0.02em]">
              {order.orderNo}
            </h1>
            <StatusBadge
              status={order.status}
              label={ORDER_STATUS_LABEL[order.status]}
            />
            <StatusBadge status={order.paymentStatus} />
            <span className="text-subtle-foreground text-[12px]">
              {formatDate(order.createdAt)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            className="bg-surface h-9"
            onClick={() => window.print()}
          >
            Print packing slip
          </Button>
          {canCollectCash ? (
            <Button
              variant="primary"
              size="sm"
              className="h-9 gap-1.5"
              onClick={() => void collectCashNow()}
              disabled={collectCash.isPending}
            >
              <Banknote2 className="size-4" />
              Mark cash collected
            </Button>
          ) : null}
          {canRefund ? (
            <Button
              variant="secondary"
              size="sm"
              className="bg-surface h-9"
              onClick={() => setRefundOpen(true)}
            >
              Refund
            </Button>
          ) : null}
          {canCancel ? (
            <Button
              variant="ghost"
              size="sm"
              className="h-9"
              onClick={() => void advance("cancelled")}
            >
              Cancel order
            </Button>
          ) : null}
          {canDeliver ? (
            <Button
              variant="primary"
              size="sm"
              className="h-9"
              onClick={() => void advance("delivered")}
              disabled={updateStatus.isPending}
            >
              Mark delivered
            </Button>
          ) : null}
          {canShip ? (
            <Button
              variant="primary"
              size="sm"
              className="h-9 gap-1.5"
              onClick={() => setShipOpen(true)}
            >
              <Truck className="size-4" />
              Mark shipped
            </Button>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          <Card className="overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4">
              <h2 className="text-[14px] font-semibold">Items</h2>
              <span className="text-subtle-foreground text-[11.5px]">
                {formatNumber(
                  order.items.reduce((sum, item) => sum + item.qty, 0)
                )}{" "}
                units
              </span>
            </div>
            <table className="flush-table flat w-full border-collapse text-left">
              <thead>
                <tr>
                  <th className="text-subtle-foreground px-5 py-2 text-[10.5px] font-semibold tracking-[0.06em] uppercase">
                    Product
                  </th>
                  <th className="text-subtle-foreground px-3 py-2 text-[10.5px] font-semibold tracking-[0.06em] uppercase">
                    Qty
                  </th>
                  <th className="text-subtle-foreground px-3 py-2 text-[10.5px] font-semibold tracking-[0.06em] uppercase">
                    Unit
                  </th>
                  <th className="text-subtle-foreground px-5 py-2 text-[10.5px] font-semibold tracking-[0.06em] uppercase">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item) => (
                  <tr key={item.id} className="">
                    <td className="px-5 py-3">
                      <p className="text-[12.5px] font-medium">{item.name}</p>
                      <p className="text-subtle-foreground tabular text-[11px]">
                        {item.sku}
                      </p>
                    </td>
                    <td className="text-muted-foreground tabular px-3 py-3 text-[12.5px]">
                      {item.qty}
                    </td>
                    <td className="text-muted-foreground tabular px-3 py-3 text-[12.5px]">
                      {formatCents(item.unitPriceCents)}
                    </td>
                    <td className="tabular px-5 py-3 text-[12.5px] font-medium">
                      {formatCents(item.unitPriceCents * item.qty)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="border-border border-t px-5 py-4">
              <dl className="ml-auto w-full max-w-[260px] space-y-1.5 text-[12.5px]">
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Subtotal</dt>
                  <dd className="tabular">
                    {formatCents(order.subtotalCents)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Shipping</dt>
                  <dd className="tabular">
                    {order.shippingCents === 0
                      ? "Free"
                      : formatCents(order.shippingCents)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Tax</dt>
                  <dd className="tabular">{formatCents(order.taxCents)}</dd>
                </div>
                <div className="border-border flex justify-between border-t pt-2 text-[13.5px] font-semibold">
                  <dt>Total</dt>
                  <dd className="tabular">{formatCents(order.totalCents)}</dd>
                </div>
              </dl>
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="text-[14px] font-semibold">History</h2>
            <ol className="mt-4 space-y-0">
              {order.events.map((event, index) => (
                <li
                  key={event.id}
                  className="relative flex gap-3 pb-4 last:pb-0"
                >
                  {index < order.events.length - 1 ? (
                    <span className="bg-border absolute top-4 left-[5px] h-full w-px" />
                  ) : null}
                  <span
                    className={cn(
                      "ring-surface mt-1 size-[11px] shrink-0 rounded-full ring-4",
                      EVENT_TONE[event.type] ?? "bg-border-strong"
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] font-medium">{event.message}</p>
                    <p className="text-subtle-foreground text-[11px]">
                      {event.type} ·{" "}
                      {formatDate(event.createdAt, {
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <Card className="p-5">
            <h2 className="flex items-center gap-1.5 text-[14px] font-semibold">
              <Users className="text-muted-foreground size-4" />
              Customer
            </h2>
            {order.customer ? (
              <div className="mt-3 flex items-center gap-3">
                <Avatar name={order.customer.name} size={38} />
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium">
                    {order.customer.name}
                  </p>
                  <p className="text-muted-foreground truncate text-[11.5px]">
                    {order.customer.email}
                  </p>
                </div>
                <span className="bg-surface-muted text-muted-foreground ml-auto rounded-[12px] px-1.5 py-0.5 text-[10.5px] font-medium capitalize">
                  {order.customer.segment}
                </span>
              </div>
            ) : (
              <p className="text-muted-foreground mt-2 text-[12.5px]">
                Guest checkout
              </p>
            )}
          </Card>

          <Card className="p-5">
            <h2 className="flex items-center gap-1.5 text-[14px] font-semibold">
              <Truck className="text-muted-foreground size-4" />
              Shipping
            </h2>
            {order.shippingAddress ? (
              <address className="text-muted-foreground mt-3 text-[12.5px] leading-relaxed not-italic">
                {order.shippingAddress.line1}
                {order.shippingAddress.line2 ? (
                  <>, {order.shippingAddress.line2}</>
                ) : null}
                <br />
                {order.shippingAddress.city}, {order.shippingAddress.region}{" "}
                {order.shippingAddress.postalCode}
                <br />
                {order.shippingAddress.country}
              </address>
            ) : (
              <p className="text-muted-foreground mt-2 text-[12.5px]">
                No address on file
              </p>
            )}
            {order.carrier ? (
              <div className="border-border bg-surface-muted/60 mt-3 rounded-[10px] border px-3 py-2">
                <p className="text-subtle-foreground text-[11px]">Tracking</p>
                <p className="text-[12.5px] font-medium">
                  {order.carrier} ·{" "}
                  <span className="tabular">{order.trackingNo}</span>
                </p>
              </div>
            ) : null}
          </Card>

          <Card className="p-5">
            <h2 className="flex items-center gap-1.5 text-[14px] font-semibold">
              <CreditCard className="text-muted-foreground size-4" />
              Payment
            </h2>
            <div className="mt-3 space-y-2">
              <div className="flex items-center justify-between text-[12.5px]">
                <span className="text-muted-foreground">Status</span>
                <StatusBadge status={order.paymentStatus} />
              </div>
              <div className="flex items-center justify-between text-[12.5px]">
                <span className="text-muted-foreground">Method</span>
                <span>
                  {order.paymentMethod
                    ? PAYMENT_METHOD_LABEL[order.paymentMethod]
                    : "Not chosen yet"}
                </span>
              </div>
              <div className="flex items-center justify-between text-[12.5px]">
                <span className="text-muted-foreground">Channel</span>
                <span className="capitalize">
                  {order.channel.replace(/_/g, " ")}
                </span>
              </div>
              {order.invoice ? (
                <div className="flex items-center justify-between text-[12.5px]">
                  <span className="text-muted-foreground">Invoice</span>
                  <span className="tabular flex items-center gap-1.5">
                    {order.invoice.invoiceNo}
                    <StatusBadge status={order.invoice.status} />
                  </span>
                </div>
              ) : null}
              {order.transactions.map((payment) => (
                <div
                  key={payment.id}
                  className="border-border bg-surface-muted/60 rounded-[10px] border px-3 py-2"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-subtle-foreground text-[11px] tracking-[0.06em] uppercase">
                      {payment.provider}
                    </p>
                    <p className="tabular text-[12.5px] font-medium">
                      {formatCents(payment.amountCents)}
                    </p>
                  </div>
                  <p className="text-muted-foreground tabular mt-0.5 truncate text-[11px]">
                    {payment.providerRef}
                  </p>
                  <p className="text-subtle-foreground mt-0.5 text-[11px]">
                    Fee {formatCents(payment.feeCents)} · net{" "}
                    {formatCents(payment.netCents)}
                  </p>
                </div>
              ))}
              {order.transactions.length === 0 ? (
                <p className="text-muted-foreground text-[12px]">
                  No payment captured yet.
                </p>
              ) : null}
            </div>
          </Card>

          {order.notes ? (
            <Card className="p-5">
              <h2 className="text-[14px] font-semibold">Notes</h2>
              <p className="text-muted-foreground mt-2 text-[12.5px] leading-relaxed">
                {order.notes}
              </p>
            </Card>
          ) : null}

          <Link
            to="/admin/orders"
            className="text-subtle-foreground hover:text-foreground text-center text-[11.5px]"
          >
            Back to all orders
          </Link>
        </div>
      </div>

      <ShipDialog order={order} open={shipOpen} onOpenChange={setShipOpen} />
      <RefundDialog
        order={order}
        open={refundOpen}
        onOpenChange={setRefundOpen}
      />

      <div className="print-slip hidden">
        <h1 className="text-xl font-semibold">
          Packing slip · {order.orderNo}
        </h1>
        <p>{formatDate(order.createdAt)}</p>
        {order.customer ? (
          <p>
            {order.customer.name} · {order.customer.email}
          </p>
        ) : null}
        {order.shippingAddress ? (
          <p>
            {order.shippingAddress.line1}, {order.shippingAddress.city},{" "}
            {order.shippingAddress.region} {order.shippingAddress.postalCode},{" "}
            {order.shippingAddress.country}
          </p>
        ) : null}
        <table className="flush-table mt-4 w-full text-sm">
          <thead>
            <tr>
              <th className="text-left">Item</th>
              <th className="text-left">SKU</th>
              <th className="text-right">Qty</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item) => (
              <tr key={item.id}>
                <td>{item.name}</td>
                <td>{item.sku}</td>
                <td className="text-right">{item.qty}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
