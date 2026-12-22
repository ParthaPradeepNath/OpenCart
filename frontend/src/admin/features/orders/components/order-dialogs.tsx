import { useEffect, useState } from "react";

import type { OrderDetail } from "@opencart/shared";
import { formatCents } from "@opencart/shared";
import { toast } from "notch-toast";

import { Button } from "@/admin/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "@/admin/components/ui/dialog";
import { FieldError, Input, Label, Textarea } from "@/admin/components/ui/input";
import { useRefundOrder, useUpdateOrderStatus } from "@/admin/features/orders/api";

const CARRIERS = ["UPS", "FedEx", "USPS", "DHL", "Royal Mail", "Local courier"];

export function ShipDialog({
  order,
  open,
  onOpenChange,
}: {
  order: OrderDetail;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [carrier, setCarrier] = useState("UPS");
  const [trackingNo, setTrackingNo] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const mutation = useUpdateOrderStatus(order.id);

  useEffect(() => {
    if (open) {
      setCarrier(order.carrier ?? "UPS");
      setTrackingNo(order.trackingNo ?? "");
      setNote("");
      setError(null);
    }
  }, [open, order.carrier, order.trackingNo]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!trackingNo.trim()) {
      setError("Add a tracking number so the customer can follow the parcel.");
      return;
    }
    try {
      await mutation.mutateAsync({
        status: "shipped",
        carrier,
        trackingNo: trackingNo.trim(),
        note: note.trim() || undefined,
      });
      toast.success(`${order.orderNo} marked as shipped`);
      onOpenChange(false);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Couldn’t update the order"
      );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>Mark {order.orderNo} as shipped</DialogTitle>
        <DialogDescription>
          The customer gets the carrier and tracking number on their order page.
        </DialogDescription>
        <form onSubmit={submit} className="mt-4 space-y-3.5">
          <div className="space-y-1.5">
            <Label htmlFor="carrier">Carrier</Label>
            <select
              id="carrier"
              value={carrier}
              onChange={(event) => setCarrier(event.target.value)}
              className="border-border-strong bg-surface focus:border-primary/60 focus:ring-primary/12 h-10 w-full rounded-[10px] border pr-8 pl-2.5 text-sm focus:ring-4 focus:outline-none"
            >
              {CARRIERS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="trackingNo">Tracking number</Label>
            <Input
              id="trackingNo"
              value={trackingNo}
              onChange={(event) => setTrackingNo(event.target.value)}
              placeholder="1Z999AA10123456784"
              aria-invalid={Boolean(error)}
            />
            <FieldError>{error}</FieldError>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="shipNote">Note (optional)</Label>
            <Textarea
              id="shipNote"
              rows={2}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Split shipment, second box follows tomorrow"
            />
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              type="submit"
              disabled={mutation.isPending}
            >
              {mutation.isPending ? "Saving…" : "Mark shipped"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function RefundDialog({
  order,
  open,
  onOpenChange,
}: {
  order: OrderDetail;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const mutation = useRefundOrder(order.id);

  useEffect(() => {
    if (open) {
      setAmount((order.totalCents / 100).toFixed(2));
      setReason("");
      setError(null);
    }
  }, [open, order.totalCents]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const cents = Math.round(Number(amount) * 100);
    if (!Number.isFinite(cents) || cents <= 0) {
      setError("Enter a refund amount.");
      return;
    }
    if (cents > order.totalCents) {
      setError(
        `Refunds can’t exceed the order total of ${formatCents(order.totalCents)}.`
      );
      return;
    }
    if (reason.trim().length < 3) {
      setError("Give a short reason — it is stored in the audit log.");
      return;
    }
    try {
      await mutation.mutateAsync({ amountCents: cents, reason: reason.trim() });
      toast.success(`Refund of ${formatCents(cents)} recorded`);
      onOpenChange(false);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Couldn’t record the refund"
      );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>Refund {order.orderNo}</DialogTitle>
        <DialogDescription>
          Paid {formatCents(order.totalCents)}. The refund is recorded with your
          name and reason; the payment provider is not charged automatically.
        </DialogDescription>
        <form onSubmit={submit} className="mt-4 space-y-3.5">
          <div className="space-y-1.5">
            <Label htmlFor="amount">Amount</Label>
            <Input
              id="amount"
              inputMode="decimal"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              aria-invalid={Boolean(error)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="reason">Reason</Label>
            <Textarea
              id="reason"
              rows={3}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Parcel arrived damaged"
              aria-invalid={Boolean(error)}
            />
            <FieldError>{error}</FieldError>
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              type="submit"
              disabled={mutation.isPending}
            >
              {mutation.isPending ? "Recording…" : "Record refund"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
