import { type ChangeEvent, useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";

import { zodResolver } from "@hookform/resolvers/zod";
import type { ProductInput, ProductStatus } from "@opencart/shared";
import { centsFromInput, centsToInput } from "@opencart/shared";
import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { ProductThumb } from "@/admin/components/ui/avatar";
import { Button } from "@/admin/components/ui/button";
import {
  FieldError,
  Input,
  Label,
  Textarea,
} from "@/admin/components/ui/input";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/admin/components/ui/sheet";
import {
  useCategories,
  useCreateProduct,
  useProduct,
  useRemoveProductImage,
  useUpdateProduct,
} from "@/admin/features/products/api";
import { api } from "@/admin/services/api-client";
import { toast } from "@/lib/toast";

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const slugRe = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const formSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  slug: z
    .string()
    .trim()
    .min(1, "Slug is required")
    .regex(slugRe, "Lowercase letters, numbers and dashes"),
  sku: z.string().trim().min(1, "SKU is required"),
  price: z
    .string()
    .trim()
    .refine((value) => Number(value.replace(/,/g, "")) > 0, "Enter a price"),
  compareAt: z.string().trim(),
  cost: z.string().trim(),
  stock: z.number().int("Whole units only").min(0, "Stock can't be negative"),
  lowStockThreshold: z
    .number()
    .int("Whole units only")
    .min(0, "Threshold can't be negative"),
  categoryId: z.string(),
  status: z.enum(["draft", "active", "archived"]),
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

function Section({
  title,
  children,
  hint,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border-border border-b py-5 first:pt-0 last:border-0">
      <div className="mb-3">
        <h4 className="text-[13px] font-semibold">{title}</h4>
        {hint ? (
          <p className="text-muted-foreground mt-0.5 text-[11.5px]">{hint}</p>
        ) : null}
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
  const removeImage = useRemoveProductImage(productId ?? "");
  const queryClient = useQueryClient();
  const [slugTouched, setSlugTouched] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: EMPTY,
  });
  const { register, handleSubmit, reset, watch, setValue, formState } = form;
  const errors = formState.errors;

  useEffect(() => {
    if (open) return;
    setImageFile(null);
    setImagePreview(null);
  }, [open]);

  useEffect(
    () => () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview);
    },
    [imagePreview]
  );

  useEffect(() => {
    if (!open) return;
    setSlugTouched(isEdit);
    if (isEdit && product) {
      reset({
        name: product.name,
        slug: product.slug,
        sku: product.sku,
        price: centsToInput(product.priceCents),
        compareAt: product.compareAtCents
          ? centsToInput(product.compareAtCents)
          : "",
        cost: product.costCents ? centsToInput(product.costCents) : "",
        stock: product.stock,
        lowStockThreshold: 10,
        categoryId: product.categoryId ?? "",
        status: product.status as ProductStatus,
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
      compareAtCents: values.compareAt
        ? centsFromInput(values.compareAt)
        : null,
      costCents: values.cost ? centsFromInput(values.cost) : null,
      stock: values.stock,
      lowStockThreshold: values.lowStockThreshold,
      weightGrams: null,
      status: values.status,
      imageUrl: null,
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
      let savedId = productId;
      if (isEdit) {
        await updateProduct.mutateAsync(payload);
      } else {
        const created = await createProduct.mutateAsync(payload);
        savedId = created.id;
      }
      if (imageFile && savedId) {
        await api.upload(`/api/products/${savedId}/image`, imageFile);
        await queryClient.invalidateQueries({ queryKey: ["products"] });
        await queryClient.invalidateQueries({ queryKey: ["product", savedId] });
      }
      toast.success(isEdit ? "Product saved" : "Product created");
      onOpenChange(false);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Couldn’t save the product"
      );
    }
  });

  const pending =
    createProduct.isPending || updateProduct.isPending || removeImage.isPending;

  const pickImage = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type)) {
      toast.error("Upload a JPEG, PNG, WebP or AVIF image");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("Images must be 5 MB or smaller");
      return;
    }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const clearImage = async () => {
    if (imageFile) {
      setImageFile(null);
      setImagePreview(null);
      return;
    }
    if (!productId) return;
    try {
      await removeImage.mutateAsync();
      toast.success("Image removed");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn’t remove");
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent width="max-w-[560px]">
        <SheetHeader>
          <SheetTitle>{isEdit ? "Edit product" : "New product"}</SheetTitle>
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
                    <Input
                      id="name"
                      placeholder="Studio Reference Headphones"
                      aria-invalid={Boolean(errors.name)}
                      {...register("name")}
                    />
                    <FieldError>{errors.name?.message}</FieldError>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="slug">Slug</Label>
                      <Input
                        id="slug"
                        aria-invalid={Boolean(errors.slug)}
                        {...register("slug", {
                          onChange: () => setSlugTouched(true),
                        })}
                      />
                      <FieldError>{errors.slug?.message}</FieldError>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="sku">SKU</Label>
                      <Input
                        id="sku"
                        placeholder="AU-83009-12"
                        aria-invalid={Boolean(errors.sku)}
                        {...register("sku")}
                      />
                      <FieldError>{errors.sku?.message}</FieldError>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      rows={4}
                      placeholder="What makes this product worth buying?"
                      {...register("description")}
                    />
                  </div>
                </Section>

                <Section
                  title="Pricing"
                  hint="Amounts are stored in cents, so totals stay exact."
                >
                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="price">Price</Label>
                      <Input
                        id="price"
                        inputMode="decimal"
                        placeholder="0.00"
                        aria-invalid={Boolean(errors.price)}
                        {...register("price")}
                      />
                      <FieldError>{errors.price?.message}</FieldError>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="compareAt">Compare at</Label>
                      <Input
                        id="compareAt"
                        inputMode="decimal"
                        placeholder="Optional"
                        {...register("compareAt")}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="cost">Cost</Label>
                      <Input
                        id="cost"
                        inputMode="decimal"
                        placeholder="For profit"
                        {...register("cost")}
                      />
                    </div>
                  </div>
                </Section>

                <Section title="Inventory">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="stock">Stock</Label>
                      <Input
                        id="stock"
                        type="number"
                        min={0}
                        aria-invalid={Boolean(errors.stock)}
                        {...register("stock", { valueAsNumber: true })}
                      />
                      <FieldError>{errors.stock?.message}</FieldError>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="lowStockThreshold">
                        Low-stock alert at
                      </Label>
                      <Input
                        id="lowStockThreshold"
                        type="number"
                        min={0}
                        {...register("lowStockThreshold", {
                          valueAsNumber: true,
                        })}
                      />
                    </div>
                  </div>
                </Section>

                <Section title="Organisation">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="categoryId">Category</Label>
                      <select
                        id="categoryId"
                        className="border-border-strong bg-surface focus:border-primary/60 focus:ring-primary/12 h-10 w-full rounded-[10px] border pr-8 pl-2.5 text-sm shadow-[0_1px_2px_rgba(16,24,40,0.04)] focus:ring-4 focus:outline-none"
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
                        className="border-border-strong bg-surface focus:border-primary/60 focus:ring-primary/12 h-10 w-full rounded-[10px] border pr-8 pl-2.5 text-sm shadow-[0_1px_2px_rgba(16,24,40,0.04)] focus:ring-4 focus:outline-none"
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
                    <Input
                      id="tags"
                      placeholder="audio, wireless, sale"
                      {...register("tags")}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Image</Label>
                    <div className="flex items-center gap-3">
                      <ProductThumb
                        name={watch("name") || "Product"}
                        src={imagePreview ?? product?.imageUrl ?? null}
                        srcSet={imageFile ? null : product?.imageSrcSet}
                        size={56}
                      />
                      <div className="flex flex-col gap-1.5">
                        <div className="flex items-center gap-1.5">
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => fileInput.current?.click()}
                          >
                            {imagePreview || product?.imageUrl
                              ? "Replace image"
                              : "Upload image"}
                          </Button>
                          {imagePreview || product?.imageUrl ? (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => void clearImage()}
                            >
                              Remove
                            </Button>
                          ) : null}
                        </div>
                        <p className="text-subtle-foreground text-[11px]">
                          JPEG, PNG, WebP or AVIF — up to 5 MB.
                        </p>
                      </div>
                    </div>
                    <input
                      ref={fileInput}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      className="hidden"
                      onChange={pickImage}
                    />
                  </div>
                </Section>

                <Section title="SEO">
                  <div className="space-y-1.5">
                    <Label htmlFor="seoTitle">Title</Label>
                    <Input
                      id="seoTitle"
                      maxLength={120}
                      {...register("seoTitle")}
                    />
                    <FieldError>{errors.seoTitle?.message}</FieldError>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="seoDescription">Description</Label>
                    <Textarea
                      id="seoDescription"
                      rows={2}
                      maxLength={320}
                      {...register("seoDescription")}
                    />
                    <FieldError>{errors.seoDescription?.message}</FieldError>
                  </div>
                </Section>
              </>
            )}
          </SheetBody>

          <SheetFooter className="flex items-center justify-end gap-2">
            <Button variant="danger" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" disabled={pending}>
              {pending ? "Saving…" : isEdit ? "Save changes" : "Create product"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
