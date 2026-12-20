import type { ProductInput, ProductStatus } from "@opencart/shared";
import { centsFromInput, centsToInput } from "@opencart/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label, Textarea } from "@/components/ui/input";
import { Sheet, SheetBody, SheetContent, SheetFooter, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { cn } from "@/lib/cn";
import { toast } from "notch-toast";
import { useCategories, useCreateProduct, useProduct, useUpdateProduct } from "./api";

const slugRe = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const formSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  slug: z.string().trim().min(1, "Slug is required").regex(slugRe, "Lowercase letters, numbers and dashes"),
  sku: z.string().trim().min(1, "SKU is required"),
  price: z.string().trim().refine((value) => Number(value.replace(/,/g, "")) > 0, "Enter a price"),
  compareAt: z.string().trim(),
  cost: z.string().trim(),
  stock: z.number().int("Whole units only").min(0, "Stock can't be negative"),
  lowStockThreshold: z.number().int("Whole units only").min(0, "Threshold can't be negative"),
  categoryId: z.string(),
  status: z.enum(["draft", "active", "archived"]),
  imageUrl: z.string().trim(),
  tags: z.string().trim(),
  description: z.string(),
  seoTitle: z.string().trim().max(120),
  seoDescription: z.string().trim().max(320),
});

type FormValues = z.infer<typeof formSchema>;

const EMPTY: FormValues = {
  name: "",
  slug: "",
  sku: "",
  price: "",
  compareAt: "",
  cost: "",
  stock: 0,
  lowStockThreshold: 10,
  categoryId: "",
  status: "draft",
  imageUrl: "",
  tags: "",
  description: "",
  seoTitle: "",
  seoDescription: "",
};

const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

function Section({ title, children, hint }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="border-b border-border py-5 first:pt-0 last:border-0">
      <div className="mb-3">
        <h4 className="text-[13px] font-semibold">{title}</h4>
        {hint ? <p className="mt-0.5 text-[11.5px] text-muted-foreground">{hint}</p> : null}
      </div>
      <div className="space-y-3.5">{children}</div>
    </section>
  );
}

export function ProductFormSheet({
  open,
  onOpenChange,
  productId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  productId: string | null;
}) {
  const isEdit = Boolean(productId);
  const { data: categories } = useCategories();
  const { data: product, isLoading } = useProduct(productId);
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct(productId ?? "");
  const [slugTouched, setSlugTouched] = useState(false);

  const form = useForm<FormValues>({ resolver: zodResolver(formSchema), defaultValues: EMPTY });
  const { register, handleSubmit, reset, watch, setValue, formState } = form;
  const errors = formState.errors;

  useEffect(() => {
    if (!open) return;
    setSlugTouched(isEdit);
    if (isEdit && product) {
      reset({
        name: product.name,
        slug: product.slug,
        sku: product.sku,
        price: centsToInput(product.priceCents),
        compareAt: product.compareAtCents ? centsToInput(product.compareAtCents) : "",
        cost: product.costCents ? centsToInput(product.costCents) : "",
        stock: product.stock,
        lowStockThreshold: 10,
        categoryId: product.categoryId ?? "",
        status: product.status as ProductStatus,
        imageUrl: product.imageUrl ?? "",
        tags: (product.tags ?? []).join(", "),
        description: product.description ?? "",
        seoTitle: product.seoTitle ?? "",
        seoDescription: product.seoDescription ?? "",
      });
    }
    if (!isEdit) reset(EMPTY);
  }, [open, isEdit, product, reset]);

  const name = watch("name");
  useEffect(() => {
    if (!slugTouched && name) setValue("slug", slugify(name));
  }, [name, slugTouched, setValue]);

  const onSubmit = handleSubmit(async (values) => {
    const payload: ProductInput = {
      name: values.name,
      slug: values.slug,
      sku: values.sku,
      description: values.description,
      categoryId: values.categoryId || null,
      priceCents: centsFromInput(values.price),
      compareAtCents: values.compareAt ? centsFromInput(values.compareAt) : null,
      costCents: values.cost ? centsFromInput(values.cost) : null,
      stock: values.stock,
      lowStockThreshold: values.lowStockThreshold,
      weightGrams: null,
      status: values.status,
      imageUrl: values.imageUrl || null,
      tags: values.tags
        ? values.tags
            .split(",")
            .map((tag) => tag.trim())
            .filter(Boolean)
            .slice(0, 20)
        : [],
      seoTitle: values.seoTitle || null,
      seoDescription: values.seoDescription || null,
    };

    try {
      if (isEdit) {
        await updateProduct.mutateAsync(payload);
        toast.success("Product saved");
      } else {
        await createProduct.mutateAsync(payload);
        toast.success("Product created");
      }
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn’t save the product");
    }
  });

  const pending = createProduct.isPending || updateProduct.isPending;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent width="max-w-[560px]">
        <SheetHeader>
          <SheetTitle>{isEdit ? "Edit product" : "New product"}</SheetTitle>
          <SheetDescription>
            {isEdit ? "Changes go live on the storefront when the product is active." : "Draft products stay hidden from shoppers until you publish."}
          </SheetDescription>
        </SheetHeader>

        <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
          <SheetBody>
            {isEdit && isLoading ? (
              <div className="space-y-3">
                <div className="skeleton h-10 rounded-[10px]" />
                <div className="skeleton h-10 rounded-[10px]" />
                <div className="skeleton h-24 rounded-[10px]" />
              </div>
            ) : (
              <>
                <Section title="Basics">
                  <div className="space-y-1.5">
                    <Label htmlFor="name">Name</Label>
                    <Input id="name" placeholder="Studio Reference Headphones" aria-invalid={Boolean(errors.name)} {...register("name")} />
                    <FieldError>{errors.name?.message}</FieldError>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="slug">Slug</Label>
                      <Input
                        id="slug"
                        aria-invalid={Boolean(errors.slug)}
                        {...register("slug", { onChange: () => setSlugTouched(true) })}
                      />
                      <FieldError>{errors.slug?.message}</FieldError>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="sku">SKU</Label>
                      <Input id="sku" placeholder="AU-83009-12" aria-invalid={Boolean(errors.sku)} {...register("sku")} />
                      <FieldError>{errors.sku?.message}</FieldError>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="description">Description</Label>
                    <Textarea id="description" rows={4} placeholder="What makes this product worth buying?" {...register("description")} />
                  </div>
                </Section>

                <Section title="Pricing" hint="Amounts are stored in cents, so totals stay exact.">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="price">Price</Label>
                      <Input id="price" inputMode="decimal" placeholder="0.00" aria-invalid={Boolean(errors.price)} {...register("price")} />
                      <FieldError>{errors.price?.message}</FieldError>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="compareAt">Compare at</Label>
                      <Input id="compareAt" inputMode="decimal" placeholder="Optional" {...register("compareAt")} />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="cost">Cost</Label>
                      <Input id="cost" inputMode="decimal" placeholder="For profit" {...register("cost")} />
                    </div>
                  </div>
                </Section>

                <Section title="Inventory">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="stock">Stock</Label>
                      <Input id="stock" type="number" min={0} aria-invalid={Boolean(errors.stock)} {...register("stock", { valueAsNumber: true })} />
                      <FieldError>{errors.stock?.message}</FieldError>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="lowStockThreshold">Low-stock alert at</Label>
                      <Input id="lowStockThreshold" type="number" min={0} {...register("lowStockThreshold", { valueAsNumber: true })} />
                    </div>
                  </div>
                </Section>

                <Section title="Organisation">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="categoryId">Category</Label>
                      <select
                        id="categoryId"
                        className="h-10 w-full rounded-[10px] border border-border-strong bg-surface px-2.5 text-sm shadow-[0_1px_2px_rgba(16,24,40,0.04)] focus:border-primary/60 focus:outline-none focus:ring-4 focus:ring-primary/12"
                        {...register("categoryId")}
                      >
                        <option value="">No category</option>
                        {(categories ?? []).map((category) => (
                          <option key={category.id} value={category.id}>
                            {category.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="status">Status</Label>
                      <select
                        id="status"
                        className="h-10 w-full rounded-[10px] border border-border-strong bg-surface px-2.5 text-sm shadow-[0_1px_2px_rgba(16,24,40,0.04)] focus:border-primary/60 focus:outline-none focus:ring-4 focus:ring-primary/12"
                        {...register("status")}
                      >
                        <option value="draft">Draft</option>
                        <option value="active">Active</option>
                        <option value="archived">Archived</option>
                      </select>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="tags">Tags</Label>
                    <Input id="tags" placeholder="audio, wireless, sale" {...register("tags")} />
                    <p className="text-[11px] text-subtle-foreground">Comma separated. Used for filters and collections.</p>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="imageUrl">Image URL</Label>
                    <Input id="imageUrl" placeholder="https://…" {...register("imageUrl")} />
                  </div>
                </Section>

                <Section title="SEO" hint="Shown in search results and social previews.">
                  <div className="space-y-1.5">
                    <Label htmlFor="seoTitle">Title</Label>
                    <Input id="seoTitle" maxLength={120} {...register("seoTitle")} />
                    <FieldError>{errors.seoTitle?.message}</FieldError>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="seoDescription">Description</Label>
                    <Textarea id="seoDescription" rows={2} maxLength={320} {...register("seoDescription")} />
                    <FieldError>{errors.seoDescription?.message}</FieldError>
                  </div>
                </Section>
              </>
            )}
          </SheetBody>

          <SheetFooter className={cn("flex items-center justify-between gap-2")}>
            <span className="text-[11px] text-subtle-foreground">Saved to your catalog immediately.</span>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button variant="primary" type="submit" disabled={pending}>
                {pending ? "Saving…" : isEdit ? "Save changes" : "Create product"}
              </Button>
            </div>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
