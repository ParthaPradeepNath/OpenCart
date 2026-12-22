import { useNavigate, useParams } from "react-router-dom";

import { formatCents } from "@opencart/shared";

import { BrandMark } from "@/components/common/brand";
import { ArrowLeft } from "@/admin/components/common/icons";
import { StatusBadge } from "@/admin/components/ui/badge";
import { Button } from "@/admin/components/ui/button";
import { Card } from "@/admin/components/ui/card";
import { Skeleton } from "@/admin/components/ui/skeleton";
import { useInvoice } from "@/admin/features/finances/api";
import { formatDate } from "@/admin/utils/format";

export function InvoicePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data, isLoading } = useInvoice(id);

  if (isLoading || !data) {
    return (
      <div className="mx-auto w-full max-w-[820px] p-4 md:p-6">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="mt-4 h-[520px] rounded-[16px]" />
      </div>
    );
  }

  const issued = data.issuedAt;
  const due = data.dueAt ?? issued;

  return (
    <div className="mx-auto flex w-full max-w-[860px] flex-col gap-4 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate("/admin/finances/invoices")}
          className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-[12px] font-medium"
        >
          <ArrowLeft className="size-3.5" />
          All invoices
        </button>
        <div className="flex items-center gap-2">
          <StatusBadge status={data.status} />
          <Button
            variant="secondary"
            size="sm"
            className="bg-surface h-9"
            onClick={() => window.print()}
          >
            Print invoice
          </Button>
        </div>
      </div>

      <Card className="print-slip overflow-hidden p-7 md:p-9">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <BrandMark size={34} />
            <div>
              <p className="text-[16px] font-semibold tracking-[-0.02em]">
                OpenCart Store
              </p>
              <p className="text-muted-foreground text-[11.5px]">
                hello@opencart.dev · opencart.dev
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-[19px] font-semibold tracking-[-0.02em]">
              Invoice
            </p>
            <p className="text-primary tabular text-[12.5px] font-medium">
              {data.invoiceNo}
            </p>
            <p className="text-muted-foreground mt-1 text-[11.5px]">
              Issued {formatDate(issued)}
            </p>
            <p className="text-muted-foreground text-[11.5px]">
              Due {formatDate(due)}
            </p>
          </div>
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2">
          <div>
            <p className="text-subtle-foreground text-[10.5px] font-semibold tracking-[0.08em] uppercase">
              Billed to
            </p>
            <p className="mt-1.5 text-[13px] font-medium">
              {data.customer?.name ?? "Guest"}
            </p>
            <p className="text-muted-foreground text-[12px]">
              {data.customer?.email}
            </p>
            {data.order?.shippingAddress ? (
              <p className="text-muted-foreground mt-1 text-[12px] leading-relaxed">
                {data.order.shippingAddress.line1}
                <br />
                {data.order.shippingAddress.city},{" "}
                {data.order.shippingAddress.region}{" "}
                {data.order.shippingAddress.postalCode}
                <br />
                {data.order.shippingAddress.country}
              </p>
            ) : null}
          </div>
          <div className="sm:text-right">
            <p className="text-subtle-foreground text-[10.5px] font-semibold tracking-[0.08em] uppercase">
              Order
            </p>
            <p className="tabular mt-1.5 text-[13px] font-medium">
              {data.orderNo ?? "—"}
            </p>
            <p className="text-muted-foreground text-[12px]">
              {data.order ? formatDate(data.order.createdAt) : ""}
            </p>
          </div>
        </div>

        <table className="flush-table no-hover mt-8 w-full border-collapse text-left">
          <thead>
            <tr>
              <th className="text-subtle-foreground pb-2 text-[10.5px] font-semibold tracking-[0.06em] uppercase">
                Item
              </th>
              <th className="text-subtle-foreground pb-2 text-right text-[10.5px] font-semibold tracking-[0.06em] uppercase">
                Qty
              </th>
              <th className="text-subtle-foreground pb-2 text-right text-[10.5px] font-semibold tracking-[0.06em] uppercase">
                Unit
              </th>
              <th className="text-subtle-foreground pb-2 text-right text-[10.5px] font-semibold tracking-[0.06em] uppercase">
                Amount
              </th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((item) => (
              <tr key={item.id}>
                <td className="py-3">
                  <p className="text-[12.5px] font-medium">{item.name}</p>
                  <p className="text-subtle-foreground tabular text-[11px]">
                    {item.sku}
                  </p>
                </td>
                <td className="tabular py-3 text-right text-[12.5px]">
                  {item.qty}
                </td>
                <td className="text-muted-foreground tabular py-3 text-right text-[12.5px]">
                  {formatCents(item.unitPriceCents)}
                </td>
                <td className="tabular py-3 text-right text-[12.5px] font-medium">
                  {formatCents(item.unitPriceCents * item.qty)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-5 flex justify-end">
          <dl className="w-full max-w-[280px] space-y-1.5 text-[12.5px]">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Subtotal</dt>
              <dd className="tabular">
                {formatCents(data.order?.subtotalCents ?? data.totalCents)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Shipping</dt>
              <dd className="tabular">
                {formatCents(data.order?.shippingCents ?? 0)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Tax</dt>
              <dd className="tabular">
                {formatCents(data.order?.taxCents ?? 0)}
              </dd>
            </div>
            <div className="border-border flex justify-between border-t pt-2 text-[14px] font-semibold">
              <dt>Total</dt>
              <dd className="tabular">{formatCents(data.totalCents)}</dd>
            </div>
          </dl>
        </div>

        <div className="text-muted-foreground mt-8 flex items-center justify-between text-[11.5px]">
          <span className="tabular">
            {data.paidAt ? formatDate(data.paidAt) : ""}
          </span>
          <span className="text-foreground font-medium">
            {data.status === "paid" ? "Paid" : "Awaiting payment"}
          </span>
        </div>
      </Card>
    </div>
  );
}
