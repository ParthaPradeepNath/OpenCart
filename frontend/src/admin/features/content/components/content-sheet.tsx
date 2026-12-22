import { useEffect } from "react";
import { useForm } from "react-hook-form";

import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "notch-toast";
import { z } from "zod";

import { Button } from "@/admin/components/ui/button";
import { FieldError, Input, Label, Textarea } from "@/admin/components/ui/input";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/admin/components/ui/sheet";
import {
  type ContentItem,
  useCreateContent,
  useDeleteContent,
  useUpdateContent,
} from "@/admin/features/content/api";

const schema = z.object({
  kind: z.enum(["page", "post"]),
  title: z.string().trim().min(1, "Title is required"),
  slug: z
    .string()
    .trim()
    .min(1, "Slug is required")
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Lowercase letters, numbers and dashes"
    ),
  excerpt: z.string().trim().max(320),
  body: z.string().max(40_000),
  status: z.enum(["draft", "published"]),
});

type FormValues = z.infer<typeof schema>;

const EMPTY: FormValues = {
  kind: "page",
  title: "",
  slug: "",
  excerpt: "",
  body: "",
  status: "draft",
};

const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

export function ContentSheet({
  open,
  onOpenChange,
  item,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: ContentItem | null;
}) {
  const create = useCreateContent();
  const update = useUpdateContent(item?.id ?? "");
  const remove = useDeleteContent();
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: EMPTY,
  });
  const { register, handleSubmit, reset, watch, setValue, formState } = form;
  const slugTouched = formState.dirtyFields.slug;

  useEffect(() => {
    if (!open) return;
    reset(
      item
        ? {
            kind: item.kind,
            title: item.title,
            slug: item.slug,
            excerpt: item.excerpt,
            body: item.body,
            status: item.status,
          }
        : EMPTY
    );
  }, [open, item, reset]);

  const title = watch("title");
  useEffect(() => {
    if (!slugTouched && title) setValue("slug", slugify(title));
  }, [title, slugTouched, setValue]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      if (item) {
        await update.mutateAsync(values);
        toast.success(
          values.status === "published" ? "Published" : "Draft saved"
        );
      } else {
        await create.mutateAsync(values);
        toast.success("Content created");
      }
      onOpenChange(false);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Couldn’t save this page"
      );
    }
  });

  const pending = create.isPending || update.isPending;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent width="max-w-[640px]">
        <SheetHeader>
          <SheetTitle>{item ? "Edit content" : "New content"}</SheetTitle>
        </SheetHeader>

        <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
          <SheetBody className="space-y-4">
            <div className="border-border bg-surface-muted/60 flex items-center rounded-[9px] border p-0.5">
              {(["page", "post"] as const).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() => setValue("kind", kind)}
                  className={`h-8 flex-1 rounded-[7px] text-[12px] font-medium capitalize transition-colors ${
                    watch("kind") === kind
                      ? "bg-surface text-foreground shadow-[0_1px_2px_rgba(16,24,40,0.08)]"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {kind === "page" ? "Page" : "Blog post"}
                </button>
              ))}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                aria-invalid={Boolean(formState.errors.title)}
                {...register("title")}
              />
              <FieldError>{formState.errors.title?.message}</FieldError>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="slug">URL slug</Label>
              <Input
                id="slug"
                aria-invalid={Boolean(formState.errors.slug)}
                {...register("slug", {
                  onChange: () => setValue("slug", watch("slug")),
                })}
              />
              <FieldError>{formState.errors.slug?.message}</FieldError>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="excerpt">Excerpt</Label>
              <Textarea
                id="excerpt"
                rows={2}
                maxLength={320}
                {...register("excerpt")}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="body">Body</Label>
              <Textarea id="body" rows={12} {...register("body")} />
            </div>

            <div className="flex items-center gap-5">
              <label className="flex items-center gap-2 text-[12.5px]">
                <input
                  type="radio"
                  value="draft"
                  className="accent-[var(--primary)]"
                  {...register("status")}
                />
                Draft
              </label>
              <label className="flex items-center gap-2 text-[12.5px]">
                <input
                  type="radio"
                  value="published"
                  className="accent-[var(--primary)]"
                  {...register("status")}
                />
                Published
              </label>
            </div>
          </SheetBody>

          <SheetFooter className="flex items-center justify-between">
            {item ? (
              <Button
                variant="ghost"
                className="text-danger hover:bg-danger-soft"
                onClick={() => {
                  void remove.mutateAsync(item.id).then(() => {
                    toast.success("Deleted");
                    onOpenChange(false);
                  });
                }}
              >
                Delete
              </Button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button variant="primary" type="submit" disabled={pending}>
                {pending ? "Saving…" : item ? "Save" : "Create"}
              </Button>
            </div>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
