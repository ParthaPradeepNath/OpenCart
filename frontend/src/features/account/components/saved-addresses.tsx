import { useState } from "react";

import type { AddressInput, SavedAddress } from "@opencart/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "notch-toast";

import { api } from "@/services/api-client";
import { cn } from "@/utils/cn";

type AddressPayload = { items: SavedAddress[] };

const BLANK: AddressInput = {
  label: "Home",
  line1: "",
  line2: "",
  city: "",
  region: "",
  postalCode: "",
  country: "India",
  isDefault: false,
};

function toDraft(address: SavedAddress): AddressInput {
  return {
    label: address.label,
    line1: address.line1,
    line2: address.line2 ?? "",
    city: address.city,
    region: address.region,
    postalCode: address.postalCode,
    country: address.country,
    isDefault: address.isDefault,
  };
}

function summarise(address: SavedAddress) {
  return [
    address.line1,
    address.line2,
    address.city,
    address.region,
    address.postalCode,
  ]
    .filter(Boolean)
    .join(", ");
}

export function SavedAddresses() {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [draft, setDraft] = useState<AddressInput>(BLANK);

  const { data, isLoading } = useQuery({
    queryKey: ["account", "addresses"],
    queryFn: () => api.get<AddressPayload>("/api/account/addresses"),
    retry: false,
  });

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["account", "addresses"] });

  const save = useMutation({
    mutationFn: (input: AddressInput) =>
      editing && editing !== "new"
        ? api.patch<AddressPayload>(`/api/account/addresses/${editing}`, input)
        : api.post<AddressPayload>("/api/account/addresses", input),
    onSuccess: () => {
      void invalidate();
      setEditing(null);
      toast.success("Address saved");
    },
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : "Couldn't save the address",
        { dismissible: true }
      );
    },
  });

  const remove = useMutation({
    mutationFn: (id: string) =>
      api.del<AddressPayload>(`/api/account/addresses/${id}`),
    onSuccess: () => {
      void invalidate();
      toast.success("Address removed");
    },
  });

  const makeDefault = useMutation({
    mutationFn: (id: string) =>
      api.patch<AddressPayload>(`/api/account/addresses/${id}`, {
        isDefault: true,
      }),
    onSuccess: () => void invalidate(),
  });

  const items = data?.items ?? [];

  const startNew = () => {
    setDraft({ ...BLANK, isDefault: items.length === 0 });
    setEditing("new");
  };

  const startEdit = (address: SavedAddress) => {
    setDraft(toDraft(address));
    setEditing(address.id);
  };

  const set =
    (field: keyof AddressInput) =>
    (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const value = event.target.value;
      setDraft((current) => ({ ...current, [field]: value }));
    };

  return (
    <div className="space-y-5">
      {isLoading ? (
        <p className="text-subtle text-[13px]">Loading addresses…</p>
      ) : items.length === 0 && editing === null ? (
        <div className="border-line bg-paper rounded-[18px] border px-6 py-8 text-center">
          <p className="text-[13.5px] font-medium">No saved addresses</p>
          <p className="text-subtle mx-auto mt-1 max-w-[320px] text-[12px] leading-relaxed">
            Save the places you ship to and checkout fills them in for you.
          </p>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {items.map((address) => (
            <li
              key={address.id}
              className={cn(
                "border-line bg-paper rounded-[16px] border p-4",
                address.isDefault && "border-line-strong"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-[13px] font-semibold">{address.label}</p>
                {address.isDefault ? (
                  <span className="bg-accent-soft text-accent-ink rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-[0.08em] uppercase">
                    Default
                  </span>
                ) : null}
              </div>
              <p className="text-subtle mt-1.5 text-[12px] leading-relaxed">
                {summarise(address)}
              </p>
              <p className="text-subtle mt-1 text-[11.5px]">
                {address.country}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-3 text-[11.5px] font-medium">
                <button
                  type="button"
                  onClick={() => startEdit(address)}
                  className="text-ink-soft hover:text-ink underline-offset-2 hover:underline"
                >
                  Edit
                </button>
                {!address.isDefault ? (
                  <button
                    type="button"
                    onClick={() => makeDefault.mutate(address.id)}
                    className="text-ink-soft hover:text-ink underline-offset-2 hover:underline"
                  >
                    Make default
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => remove.mutate(address.id)}
                  className="text-subtle hover:text-danger underline-offset-2 hover:underline"
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing === null ? (
        <button
          type="button"
          onClick={startNew}
          className="btn-secondary text-ink inline-flex h-10 items-center rounded-full px-5 text-[12.5px] font-medium"
        >
          Add an address
        </button>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            save.mutate({
              ...draft,
              line2: draft.line2?.trim() ? draft.line2.trim() : undefined,
            });
          }}
          className="border-line bg-paper grid gap-3 rounded-[18px] border p-4 sm:grid-cols-2"
        >
          {(
            [
              { key: "label", label: "Label", span: false },
              { key: "line1", label: "Street address", span: true },
              { key: "line2", label: "Apartment, landmark", span: true },
              { key: "city", label: "City", span: false },
              { key: "region", label: "State", span: false },
              { key: "postalCode", label: "PIN code", span: false },
            ] as const
          ).map((field) => (
            <label
              key={field.key}
              className={field.span ? "block sm:col-span-2" : "block"}
            >
              <span className="text-subtle text-[10.5px] font-semibold tracking-[0.16em] uppercase">
                {field.label}
              </span>
              <input
                value={draft[field.key] ?? ""}
                onChange={set(field.key)}
                required={field.key !== "line2" && field.key !== "label"}
                className="border-line focus:border-line-strong bg-surface mt-1.5 h-10 w-full rounded-[10px] border px-3 text-[13.5px] outline-none"
              />
            </label>
          ))}
          <label className="border-line flex items-center gap-2 rounded-[10px] border px-3 py-2 text-[12.5px] sm:col-span-2">
            <input
              type="checkbox"
              checked={draft.isDefault}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  isDefault: event.target.checked,
                }))
              }
              className="accent-ink size-4"
            />
            Use this address by default at checkout
          </label>
          <div className="flex items-center gap-2 sm:col-span-2">
            <button
              type="submit"
              disabled={save.isPending}
              className="btn-primary inline-flex h-10 items-center rounded-full px-5 text-[12.5px] font-medium disabled:opacity-60"
            >
              {save.isPending ? "Saving…" : "Save address"}
            </button>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="btn-secondary text-ink inline-flex h-10 items-center rounded-full px-5 text-[12.5px] font-medium"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
