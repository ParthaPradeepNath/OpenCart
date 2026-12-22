import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";

import { zodResolver } from "@hookform/resolvers/zod";
import type { Discount, DiscountScope, DiscountType } from "@opencart/shared";
import { DISCOUNT_SCOPES, formatCents } from "@opencart/shared";
import { toast } from "@/lib/toast";
import { z } from "zod";

import { Badge } from "@/admin/components/ui/badge";
import { Button } from "@/admin/components/ui/button";
import { DatePicker } from "@/admin/components/ui/date-picker";
import { FieldError, Input, Label } from "@/admin/components/ui/input";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/admin/components/ui/sheet";
import {
  type DiscountInput,
  useCreateDiscount,
  useDeleteDiscount,
  useUpdateDiscount,
} from "@/admin/features/discounts/api";
import { cn } from "@/utils/cn";

const schema = z.object({
  code: z
    .string()
    .trim()
    .min(3, "Use at least 3 characters")
    .max(32)
    .regex(
      /^[A-Z0-9_-]+$/,
      "Uppercase letters, numbers, dashes and underscores"
    ),
  type: z.enum(["percent", "fixed", "free_shipping"]),
  value: z.string().trim(),
  minSpend: z.string().trim(),
  usageLimit: z.string().trim(),
  perCustomerLimit: z.string().trim(),
  firstOrderOnly: z.boolean(),
  scope: z.enum(["all", "products", "categories"]),
  startsAt: z.string().min(1, "Pick a start date"),
  endsAt: z.string(),
  enabled: z.boolean(),
});

type FormValues = z.infer<typeof schema>;

const today = () => new Date().toISOString().slice(0, 10);

const EMPTY: FormValues = {
  code: "",
  type: "percent",
  value: "10",
  minSpend: "0",
  usageLimit: "",
  perCustomerLimit: "1",
  firstOrderOnly: false,
  scope: "all",
  startsAt: today(),
  endsAt: "",
  enabled: true,
};

const TYPES: { value: DiscountType; label: string }[] = [
  { value: "percent", label: "Percent off" },
  { value: "fixed", label: "Fixed amount" },
  { value: "free_shipping", label: "Free shipping" },
];

const TYPE_LABEL: Record<DiscountType, string> = {
  percent: "Percent off",
  fixed: "Fixed amount",
  free_shipping: "Free shipping",
};

function previewValue(values: FormValues) {
  if (values.type === "free_shipping") return "Free shipping";
  if (values.type === "percent") return `${Number(values.value || 0)}% off`;
  return `${formatCents(Math.round(Number(values.value || 0) * 100))} off`;
}

export function DiscountSheet({
  open,
  onOpenChange,
  discount,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  discount: Discount | null;
}) {
  const create = useCreateDiscount();
  const update = useUpdateDiscount();
  const remove = useDeleteDiscount();

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: EMPTY,
  });
  const { register, handleSubmit, reset, watch, setValue, control, formState } =
    form;
  const errors = formState.errors;

  useEffect(() => {
    if (!open) return;
    if (discount) {
      reset({
        code: discount.code,
        type: discount.type,
        value:
          discount.type === "fixed"
            ? (discount.value / 100).toFixed(2)
            : String(discount.value),
        minSpend: (discount.minSpendCents / 100).toFixed(2),
        usageLimit: discount.usageLimit ? String(discount.usageLimit) : "",
        perCustomerLimit: String(discount.perCustomerLimit),
        firstOrderOnly: discount.firstOrderOnly,
        scope: discount.scope,
        startsAt: discount.startsAt.slice(0, 10),
        endsAt: discount.endsAt ? discount.endsAt.slice(0, 10) : "",
        enabled: discount.enabled,
      });
    } else {
      reset(EMPTY);
    }
  }, [open, discount, reset]);

  const values = watch();

  const onSubmit = handleSubmit(async (form) => {
    const payload: DiscountInput = {
      code: form.code.toUpperCase(),
      type: form.type,
      value:
        form.type === "fixed"
          ? Math.round(Number(form.value || 0) * 100)
          : Number(form.value || 0),
      minSpendCents: Math.round(Number(form.minSpend || 0) * 100),
      usageLimit: form.usageLimit ? Number(form.usageLimit) : null,
      perCustomerLimit: Number(form.perCustomerLimit || 1),
      firstOrderOnly: form.firstOrderOnly,
      scope: form.scope,
      startsAt: new Date(`${form.startsAt}T00:00:00Z`).toISOString(),
      endsAt: form.endsAt
        ? new Date(`${form.endsAt}T23:59:59Z`).toISOString()
        : null,
      enabled: form.enabled,
    };

    if (form.type !== "free_shipping" && Number(form.value || 0) <= 0) {
      toast.error("Give the discount a value above zero");
      return;
    }

    try {
      if (discount) {
        await update.mutateAsync({ id: discount.id, input: payload });
        toast.success(`${payload.code} updated`);
      } else {
        await create.mutateAsync(payload);
        toast.success(`${payload.code} created`);
      }
      onOpenChange(false);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Couldn’t save the code"
      );
    }
  });

  const pending = create.isPending || update.isPending;
  const sampleTotal = 12000;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent width="max-w-[540px]">
        <SheetHeader>
          <SheetTitle>
            {discount ? `Edit ${discount.code}` : "New discount"}
          </SheetTitle>
        </SheetHeader>

        <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
          <SheetBody className="space-y-5">
            <div className="space-y-1.5">
              <Label htmlFor="code">Code</Label>
              <Input
                id="code"
                placeholder="SPRING20"
                className="tracking-wide uppercase"
                aria-invalid={Boolean(errors.code)}
                {...register("code", {
                  onChange: (event) =>
                    setValue("code", event.target.value.toUpperCase()),
                })}
              />
              <FieldError>{errors.code?.message}</FieldError>
            </div>

            <div className="space-y-1.5">
              <Label>Type</Label>
              <div className="border-border bg-surface-muted/60 grid grid-cols-3 gap-1.5 rounded-[10px] border p-0.5">
                {TYPES.map((type) => (
                  <button
                    key={type.value}
                    type="button"
                    onClick={() => setValue("type", type.value)}
                    className={cn(
                      "h-8 rounded-[8px] text-[12px] font-medium transition-colors",
                      values.type === type.value
                        ? "bg-surface text-foreground shadow-[0_1px_2px_rgba(16,24,40,0.08)]"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {type.label}
                  </button>
                ))}
              </div>
            </div>

            {values.type !== "free_shipping" ? (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="value">
                    {values.type === "percent" ? "Percent off" : "Amount off"}
                  </Label>
                  <Input
                    id="value"
                    inputMode="decimal"
                    {...register("value")}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="minSpend">Minimum spend</Label>
                  <Input
                    id="minSpend"
                    inputMode="decimal"
                    placeholder="0.00"
                    {...register("minSpend")}
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label htmlFor="minSpend">Minimum spend</Label>
                <Input
                  id="minSpend"
                  inputMode="decimal"
                  placeholder="0.00"
                  {...register("minSpend")}
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="usageLimit">Total uses</Label>
                <Input
                  id="usageLimit"
                  inputMode="numeric"
                  placeholder="Unlimited"
                  {...register("usageLimit")}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="perCustomerLimit">Per customer</Label>
                <Input
                  id="perCustomerLimit"
                  inputMode="numeric"
                  {...register("perCustomerLimit")}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="startsAt">Starts</Label>
                <Controller
                  control={control}
                  name="startsAt"
                  render={({ field }) => (
                    <DatePicker
                      id="startsAt"
                      value={field.value}
                      onChange={field.onChange}
                      invalid={Boolean(errors.startsAt)}
                      className="h-10 px-3 text-sm"
                    />
                  )}
                />
                <FieldError>{errors.startsAt?.message}</FieldError>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="endsAt">Ends</Label>
                <Controller
                  control={control}
                  name="endsAt"
                  render={({ field }) => (
                    <DatePicker
                      id="endsAt"
                      value={field.value}
                      onChange={field.onChange}
                      placeholder="No end date"
                      clearable
                      className="h-10 px-3 text-sm"
                    />
                  )}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="scope">Applies to</Label>
              <select
                id="scope"
                className="border-border-strong bg-surface focus:border-primary/60 focus:ring-primary/12 h-10 w-full rounded-[10px] border pr-8 pl-2.5 text-sm focus:ring-4 focus:outline-none"
                {...register("scope")}
              >
                {DISCOUNT_SCOPES.map((scope) => (
                  <option key={scope} value={scope}>
                    {scope === "all"
                      ? "Every product"
                      : scope === "products"
                        ? "Selected products"
                        : "Selected categories"}
                  </option>
                ))}
              </select>
              {values.scope !== "all" ? (
                <p className="text-subtle-foreground text-[11px]">
                  Product and category pickers arrive with collections; today
                  the scope is recorded for the checkout service.
                </p>
              ) : null}
            </div>

            <div className="flex items-center gap-5">
              <label className="flex items-center gap-2 text-[12.5px]">
                <input
                  type="checkbox"
                  className="border-border-strong size-4 rounded accent-[var(--primary)]"
                  {...register("firstOrderOnly")}
                />
                First order only
              </label>
              <label className="flex items-center gap-2 text-[12.5px]">
                <input
                  type="checkbox"
                  className="border-border-strong size-4 rounded accent-[var(--primary)]"
                  {...register("enabled")}
                />
                Enabled
              </label>
            </div>

            <div className="border-border-strong bg-surface-muted/50 rounded-[14px] border border-dashed p-4">
              <p className="text-subtle-foreground text-[10.5px] font-semibold tracking-[0.08em] uppercase">
                Live preview
              </p>
              <div className="mt-2.5 flex items-center gap-3">
                <span className="border-primary/40 bg-primary-soft text-primary grid min-w-[104px] place-items-center rounded-[10px] border border-dashed px-3 py-2 text-[13px] font-semibold tracking-wide">
                  {values.code || "YOURCODE"}
                </span>
                <div className="min-w-0">
                  <p className="text-[12.5px] font-medium">
                    {previewValue(values)}
                  </p>
                  <p className="text-muted-foreground text-[11.5px]">
                    {Number(values.minSpend || 0) > 0
                      ? `on orders over ${formatCents(Math.round(Number(values.minSpend) * 100))}`
                      : "on every order"}
                    {values.firstOrderOnly ? " · first order only" : ""}
                  </p>
                </div>
                <Badge
                  tone={values.enabled ? "success" : "neutral"}
                  className="ml-auto"
                >
                  {values.enabled ? "Enabled" : "Paused"}
                </Badge>
              </div>
              <div className="border-border mt-3 space-y-1 border-t pt-2.5 text-[12px]">
                <div className="text-muted-foreground flex justify-between">
                  <span>Sample cart</span>
                  <span className="tabular">{formatCents(sampleTotal)}</span>
                </div>
                <div className="flex justify-between font-medium">
                  <span>Customer pays</span>
                  <span className="tabular">
                    {formatCents(
                      Math.max(
                        0,
                        sampleTotal -
                          (values.type === "percent"
                            ? Math.round(
                                sampleTotal * (Number(values.value || 0) / 100)
                              )
                            : values.type === "fixed"
                              ? Math.round(Number(values.value || 0) * 100)
                              : 1295)
                      )
                    )}
                  </span>
                </div>
              </div>
            </div>
          </SheetBody>

          <SheetFooter
            className={cn(
              "flex items-center gap-2",
              discount ? "justify-between" : "justify-end"
            )}
          >
            {discount ? (
              <Button
                variant="ghost"
                className="text-danger hover:bg-danger-soft"
                onClick={() => {
                  void remove.mutateAsync(discount.id).then(() => {
                    toast.success(`${discount.code} deleted`);
                    onOpenChange(false);
                  });
                }}
              >
                Delete
              </Button>
            ) : null}
            <div className="flex gap-2">
              <Button variant="danger" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button variant="primary" type="submit" disabled={pending}>
                {pending
                  ? "Saving…"
                  : discount
                    ? "Save changes"
                    : "Create code"}
              </Button>
            </div>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}

export type { DiscountScope };
export { TYPE_LABEL };
