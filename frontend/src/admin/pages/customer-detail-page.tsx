import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import {
  CUSTOMER_SEGMENT_LABEL,
  CUSTOMER_SEGMENTS,
  formatCents,
} from "@opencart/shared";
import { toast } from "notch-toast";

import {
  ArrowLeft,
  CircleDollarSign,
  Inbox,
  ShieldCheck,
  Truck,
} from "@/admin/components/common/icons";
import { Avatar } from "@/admin/components/ui/avatar";
import { StatusBadge } from "@/admin/components/ui/badge";
import { Button } from "@/admin/components/ui/button";
import { Card } from "@/admin/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "@/admin/components/ui/dialog";
import { EmptyState } from "@/admin/components/ui/empty-state";
import { Label, Textarea } from "@/admin/components/ui/input";
import { Skeleton } from "@/admin/components/ui/skeleton";
import { Switch } from "@/admin/components/ui/switch";
import {
  useAnonymiseCustomer,
  useCustomer,
  useUpdateCustomer,
} from "@/admin/features/customers/api";
import { formatDate, formatNumber } from "@/admin/utils/format";

function StatTile({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <Card className="p-4">
      <p className="text-muted-foreground text-[11.5px] font-medium">{label}</p>
      <p className="tabular mt-1.5 text-[19px] font-semibold tracking-[-0.02em]">
        {value}
      </p>
      {hint ? (
        <p className="text-subtle-foreground mt-0.5 text-[11px]">{hint}</p>
      ) : null}
    </Card>
  );
}

export function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: customer, isLoading, isError } = useCustomer(id);
  const update = useUpdateCustomer(id ?? "");
  const anonymise = useAnonymiseCustomer(id ?? "");
  const [tagDraft, setTagDraft] = useState("");
  const [notes, setNotes] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    if (customer) setNotes(customer.notes ?? "");
  }, [customer]);

  if (isLoading || !customer) {
    return (
      <div className="flex flex-col gap-4 p-4 md:p-6">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-24 rounded-[16px]" />
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
          <Skeleton className="h-64 rounded-[16px]" />
          <Skeleton className="h-64 rounded-[16px]" />
        </div>
        {isError ? (
          <p className="text-muted-foreground text-[13px]">
            Couldn’t load this customer.
          </p>
        ) : null}
      </div>
    );
  }

  const addTag = async () => {
    const tag = tagDraft.trim().toLowerCase();
    if (!tag) return;
    if (customer.tags.includes(tag)) {
      setTagDraft("");
      return;
    }
    try {
      await update.mutateAsync({ tags: [...customer.tags, tag].slice(0, 20) });
      setTagDraft("");
      toast.success(`Tag “${tag}” added`);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Couldn’t add the tag"
      );
    }
  };

  const removeTag = async (tag: string) => {
    try {
      await update.mutateAsync({
        tags: customer.tags.filter((value) => value !== tag),
      });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Couldn’t remove the tag"
      );
    }
  };

  const saveNotes = async () => {
    try {
      await update.mutateAsync({ notes: notes.trim() || null });
      toast.success("Notes saved");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Couldn’t save notes"
      );
    }
  };

  return (
    <div className="flex flex-col gap-5 p-4 md:p-6">
      <div>
        <button
          type="button"
          onClick={() => navigate("/admin/customers")}
          className="text-muted-foreground hover:text-foreground mb-2 inline-flex items-center gap-1.5 text-[12px] font-medium"
        >
          <ArrowLeft className="size-3.5" />
          All customers
        </button>

        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <Avatar name={customer.name} size={52} />
            <div>
              <h1 className="text-[20px] font-semibold tracking-[-0.02em]">
                {customer.name}
              </h1>
              <p className="text-muted-foreground text-[12.5px]">
                {customer.email}
              </p>
              <p className="text-subtle-foreground mt-0.5 text-[11px]">
                Customer since {formatDate(customer.createdAt)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Label
              htmlFor="segment"
              className="text-muted-foreground text-[11.5px]"
            >
              Segment
            </Label>
            <select
              id="segment"
              value={customer.segment}
              onChange={(event) => {
                void update
                  .mutateAsync({ segment: event.target.value })
                  .then(() => toast.success("Segment updated"));
              }}
              className="border-border-strong bg-surface focus:border-primary/60 h-9 rounded-[9px] border pr-8 pl-2.5 text-[12.5px] focus:outline-none"
            >
              {CUSTOMER_SEGMENTS.map((segment) => (
                <option key={segment} value={segment}>
                  {CUSTOMER_SEGMENT_LABEL[segment]}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Orders"
          value={formatNumber(customer.stats.orderCount)}
          hint={`${customer.stats.paidOrderCount} paid`}
        />
        <StatTile
          label="Total spent"
          value={formatCents(customer.stats.spentCents)}
        />
        <StatTile
          label="Average order"
          value={formatCents(customer.stats.averageOrderCents)}
        />
        <StatTile
          label="Last order"
          value={
            customer.stats.lastOrderAt
              ? formatDate(customer.stats.lastOrderAt, { year: undefined })
              : "—"
          }
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          <Card className="overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4">
              <h2 className="text-[14px] font-semibold">Order history</h2>
              <span className="text-subtle-foreground text-[11.5px]">
                {formatNumber(customer.orders.length)} orders
              </span>
            </div>
            {customer.orders.length === 0 ? (
              <div className="px-5 pb-5">
                <EmptyState
                  icon={<Inbox className="size-5" />}
                  title="No orders yet"
                  description="Orders from this customer will show up here."
                />
              </div>
            ) : (
              <table className="flush-table flat w-full border-collapse text-left">
                <thead>
                  <tr>
                    {["Order", "Date", "Status", "Payment", "Total"].map(
                      (label) => (
                        <th
                          key={label}
                          className="text-subtle-foreground px-4 py-2 text-[10.5px] font-semibold tracking-[0.06em] uppercase"
                        >
                          {label}
                        </th>
                      )
                    )}
                  </tr>
                </thead>
                <tbody>
                  {customer.orders.slice(0, 12).map((order) => (
                    <tr key={order.id} className="">
                      <td className="px-4 py-2.5">
                        <Link
                          to={`/orders/${order.id}`}
                          className="text-primary text-[12.5px] font-semibold hover:underline"
                        >
                          {order.orderNo}
                        </Link>
                      </td>
                      <td className="text-muted-foreground tabular px-4 py-2.5 text-[12.5px]">
                        {formatDate(order.createdAt, { year: undefined })}
                      </td>
                      <td className="px-4 py-2.5">
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="px-4 py-2.5">
                        <StatusBadge status={order.paymentStatus} />
                      </td>
                      <td className="tabular px-4 py-2.5 text-[12.5px] font-medium">
                        {formatCents(order.totalCents)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-[14px] font-semibold">Notes</h2>
              <Button
                size="sm"
                variant="secondary"
                className="h-8"
                onClick={() => void saveNotes()}
                disabled={update.isPending || notes === (customer.notes ?? "")}
              >
                Save notes
              </Button>
            </div>
            <Textarea
              className="mt-3"
              rows={4}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Preferences, account agreements, delivery quirks…"
              aria-label="Customer notes"
            />
          </Card>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <Card className="p-5">
            <h2 className="flex items-center gap-1.5 text-[14px] font-semibold">
              <ShieldCheck className="text-muted-foreground size-4" />
              Preferences
            </h2>
            <div className="mt-3 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[12.5px] font-medium">Marketing email</p>
                  <p className="text-subtle-foreground text-[11px]">
                    Receipts always send; campaigns only when on.
                  </p>
                </div>
                <Switch
                  checked={customer.emailOptIn}
                  aria-label="Marketing email consent"
                  onCheckedChange={(checked) => {
                    void update
                      .mutateAsync({ emailOptIn: checked })
                      .then(() =>
                        toast.success(
                          checked ? "Consent recorded" : "Unsubscribed"
                        )
                      );
                  }}
                />
              </div>
            </div>

            <div className="border-border mt-4 border-t pt-4">
              <p className="text-[12.5px] font-medium">Tags</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {customer.tags.map((tag) => (
                  <span
                    key={tag}
                    className="bg-primary-soft text-primary inline-flex items-center gap-1 rounded-[12px] px-2 py-0.5 text-[11px] font-medium"
                  >
                    {tag}
                    <button
                      type="button"
                      onClick={() => void removeTag(tag)}
                      aria-label={`Remove ${tag}`}
                      className="text-primary/60 hover:text-primary"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
              <div className="mt-2 flex gap-1.5">
                <input
                  value={tagDraft}
                  onChange={(event) => setTagDraft(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      void addTag();
                    }
                  }}
                  placeholder="Add a tag"
                  aria-label="Add a tag"
                  className="border-border-strong bg-surface focus:border-primary/60 h-8 min-w-0 flex-1 rounded-[8px] border pr-8 pl-2.5 text-[12px] focus:outline-none"
                />
                <Button
                  size="sm"
                  variant="secondary"
                  className="h-8"
                  onClick={() => void addTag()}
                >
                  Add
                </Button>
              </div>
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="flex items-center gap-1.5 text-[14px] font-semibold">
              <Truck className="text-muted-foreground size-4" />
              Addresses
            </h2>
            {customer.addresses.length === 0 ? (
              <p className="text-muted-foreground mt-2 text-[12px]">
                No shipping address on file.
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {customer.addresses.slice(0, 3).map((address, index) => (
                  <address
                    key={`${address.postalCode}-${index}`}
                    className="border-border bg-surface-muted/60 text-muted-foreground rounded-[10px] border px-3 py-2 text-[12px] leading-relaxed not-italic"
                  >
                    {address.line1}, {address.city}, {address.region}{" "}
                    {address.postalCode}, {address.country}
                  </address>
                ))}
              </div>
            )}
          </Card>

          <Card className="p-5">
            <h2 className="flex items-center gap-1.5 text-[14px] font-semibold">
              <CircleDollarSign className="text-muted-foreground size-4" />
              Privacy
            </h2>
            {customer.anonymisedAt ? (
              <p className="text-muted-foreground mt-2 text-[12px]">
                Anonymised on {formatDate(customer.anonymisedAt)}. Orders are
                kept for accounting.
              </p>
            ) : (
              <>
                <p className="text-muted-foreground mt-2 text-[12px] leading-relaxed">
                  Anonymising removes the name, email, phone, notes and tags.
                  Order history stays for accounting.
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  className="text-danger mt-3 h-8"
                  onClick={() => setConfirmOpen(true)}
                >
                  Anonymise customer
                </Button>
              </>
            )}
          </Card>
        </div>
      </div>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogTitle>Anonymise {customer.name}?</DialogTitle>
          <DialogDescription>
            This cannot be undone. Use it only for a verified privacy request.
          </DialogDescription>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={anonymise.isPending}
              onClick={() => {
                void anonymise.mutateAsync().then(() => {
                  toast.success("Customer anonymised");
                  setConfirmOpen(false);
                });
              }}
            >
              {anonymise.isPending ? "Anonymising…" : "Anonymise"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
