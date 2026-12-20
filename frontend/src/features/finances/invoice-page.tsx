import { formatCents } from "@opencart/shared";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Check } from "@/components/icons";
import { BrandMark } from "@/components/brand";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate } from "@/lib/format";
import { useInvoice } from "./api";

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
        <button type="button" onClick={() => navigate("/finances/invoices")} className="inline-flex items-center gap-1.5 text-[12px] font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-3.5" />
          All invoices
        </button>
        <div className="flex items-center gap-2">
          <StatusBadge status={data.status} />
          <Button variant="secondary" size="sm" className="h-9 bg-surface" onClick={() => window.print()}>
            Print invoice
          </Button>
        </div>
      </div>

      <Card className="print-slip overflow-hidden p-7 md:p-9">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <BrandMark size={34} />
            <div>
              <p className="text-[16px] font-semibold tracking-[-0.02em]">OpenCart Store</p>
              <p className="text-[11.5px] text-muted-foreground">hello@opencart.dev · opencart.dev</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-[19px] font-semibold tracking-[-0.02em]">Invoice</p>
            <p className="text-[12.5px] font-medium text-primary tabular">{data.invoiceNo}</p>
            <p className="mt-1 text-[11.5px] text-muted-foreground">Issued {formatDate(issued)}</p>
            <p className="text-[11.5px] text-muted-foreground">Due {formatDate(due)}</p>
          </div>
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2">
          <div>
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-subtle-foreground">Billed to</p>
            <p className="mt-1.5 text-[13px] font-medium">{data.customer?.name ?? "Guest"}</p>
            <p className="text-[12px] text-muted-foreground">{data.customer?.email}</p>
            {data.order?.shippingAddress ? (
              <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
                {data.order.shippingAddress.line1}
                <br />
                {data.order.shippingAddress.city}, {data.order.shippingAddress.region} {data.order.shippingAddress.postalCode}
                <br />
                {data.order.shippingAddress.country}
              </p>
            ) : null}
          </div>
          <div className="sm:text-right">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-subtle-foreground">Order</p>
            <p className="mt-1.5 text-[13px] font-medium tabular">{data.orderNo ?? "—"}</p>
            <p className="text-[12px] text-muted-foreground">{data.order ? formatDate(data.order.createdAt) : ""}</p>
          </div>
        </div>

        <table className="mt-8 w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-border">
              <th className="pb-2 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-subtle-foreground">Item</th>
              <th className="pb-2 text-right text-[10.5px] font-semibold uppercase tracking-[0.06em] text-subtle-foreground">Qty</th>
              <th className="pb-2 text-right text-[10.5px] font-semibold uppercase tracking-[0.06em] text-subtle-foreground">Unit</th>
              <th className="pb-2 text-right text-[10.5px] font-semibold uppercase tracking-[0.06em] text-subtle-foreground">Amount</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((item) => (
              <tr key={item.id} className="border-b border-border">
                <td className="py-3">
                  <p className="text-[12.5px] font-medium">{item.name}</p>
                  <p className="text-[11px] text-subtle-foreground tabular">{item.sku}</p>
                </td>
                <td className="py-3 text-right text-[12.5px] tabular">{item.qty}</td>
                <td className="py-3 text-right text-[12.5px] text-muted-foreground tabular">{formatCents(item.unitPriceCents)}</td>
                <td className="py-3 text-right text-[12.5px] font-medium tabular">{formatCents(item.unitPriceCents * item.qty)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-5 flex justify-end">
          <dl className="w-full max-w-[280px] space-y-1.5 text-[12.5px]">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Subtotal</dt>
              <dd className="tabular">{formatCents(data.order?.subtotalCents ?? data.totalCents)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Shipping</dt>
              <dd className="tabular">{formatCents(data.order?.shippingCents ?? 0)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Tax</dt>
              <dd className="tabular">{formatCents(data.order?.taxCents ?? 0)}</dd>
            </div>
            <div className="flex justify-between border-t border-border pt-2 text-[14px] font-semibold">
              <dt>Total</dt>
              <dd className="tabular">{formatCents(data.totalCents)}</dd>
            </div>
          </dl>
        </div>

        <div className="mt-8 flex items-center gap-2 rounded-[10px] bg-surface-muted px-3 py-2 text-[11.5px] text-muted-foreground">
          <Check className="size-3.5 text-success" />
          {data.status === "paid" ? `Paid ${data.paidAt ? formatDate(data.paidAt) : ""} · card via Stripe` : "Awaiting payment"}
        </div>
      </Card>
    </div>
  );
}
