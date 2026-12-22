import { useState } from "react";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";

import { Download, Globe, Store, Users } from "@/admin/components/common/icons";
import { Badge } from "@/admin/components/ui/badge";
import { Button } from "@/admin/components/ui/button";
import { Card } from "@/admin/components/ui/card";
import { Input, Label } from "@/admin/components/ui/input";
import { Switch } from "@/admin/components/ui/switch";
import { api } from "@/admin/services/api-client";
import { type AdminUser, useSession } from "@/services/auth-client";
import { cn } from "@/utils/cn";
import { formatDate } from "@/admin/utils/format";

type Settings = {
  store: {
    name: string;
    email: string;
    phone: string;
    currency: string;
    region: string;
    timezone: string;
    domain: string;
    customDomain: string;
    guestCheckout: boolean;
    termsCheckbox: boolean;
    paymentProvider: string;
    paymentMode: string;
  };
  notifications: {
    newOrder: boolean;
    lowStock: boolean;
    refund: boolean;
    weeklyDigest: boolean;
  };
  taxes: { region: string; rate: number }[];
};

type TeamMember = {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
};
type AuditRow = {
  id: string;
  actorName: string | null;
  action: string;
  summary: string;
  createdAt: string;
};

const SECTIONS = [
  { key: "store", label: "Store profile" },
  { key: "notifications", label: "Notifications" },
  { key: "taxes", label: "Taxes" },
  { key: "team", label: "Team" },
  { key: "activity", label: "Activity log" },
  { key: "danger", label: "Danger zone" },
];

export function SettingsPage() {
  const client = useQueryClient();
  const { data: session } = useSession();
  const me = session?.user as AdminUser | undefined;
  const isOwner = me?.role === "owner";
  const [section, setSection] = useState("store");

  const settings = useQuery({
    queryKey: ["settings"],
    queryFn: () => api.get<Settings>("/api/settings"),
  });
  const team = useQuery({
    queryKey: ["team"],
    queryFn: () => api.get<{ items: TeamMember[] }>("/api/team"),
    select: (data) => data.items,
  });
  const audit = useQuery({
    queryKey: ["audit"],
    queryFn: () =>
      api.get<{ items: AuditRow[] }>("/api/audit", { page: 1, pageSize: 30 }),
    select: (data) => data.items,
    enabled: section === "activity",
  });

  const save = useMutation({
    mutationFn: (input: { section: string; values: unknown }) =>
      api.patch<Settings>("/api/settings", input),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["settings"] });
      toast.success("Settings saved");
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Couldn’t save"),
  });

  const setRole = useMutation({
    mutationFn: ({ id, role }: { id: string; role: string }) =>
      api.patch(`/api/team/${id}`, { role }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["team"] });
      toast.success("Role updated");
    },
    onError: (error) =>
      toast.error(
        error instanceof Error ? error.message : "Couldn’t update the role"
      ),
  });

  const [taxes, setTaxes] = useState<Settings["taxes"] | null>(null);
  const taxRows = taxes ?? settings.data?.taxes ?? [];

  const store = settings.data?.store;
  const notifications = settings.data?.notifications;

  const saveStoreField = (field: string, value: string | boolean) => {
    if (!store) return;
    save.mutate({ section: "store", values: { ...store, [field]: value } });
  };

  return (
    <div className="flex flex-col gap-5 p-4 md:p-6">
      <div>
        <h1 className="text-[22px] font-semibold tracking-[-0.02em]">
          Settings
        </h1>
      </div>

      <div className="border-border flex flex-wrap gap-1 border-b pb-2">
        {SECTIONS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setSection(item.key)}
            className={cn(
              "h-8 rounded-[8px] px-3 text-[12.5px] font-medium transition-colors",
              section === item.key
                ? "bg-primary-soft text-primary"
                : "text-muted-foreground hover:bg-surface-hover hover:text-foreground"
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {section === "store" && store ? (
        <div className="grid gap-4 xl:grid-cols-2">
          <Card className="p-5">
            <h2 className="flex items-center gap-1.5 text-[14px] font-semibold">
              <Store className="text-muted-foreground size-4" />
              Store profile
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {[
                { key: "name", label: "Store name" },
                { key: "email", label: "Contact email" },
                { key: "phone", label: "Phone" },
                { key: "domain", label: "Default domain" },
                { key: "customDomain", label: "Custom domain" },
              ].map((field) => (
                <div key={field.key} className="space-y-1.5">
                  <Label htmlFor={field.key}>{field.label}</Label>
                  <Input
                    id={field.key}
                    defaultValue={String(
                      store[field.key as keyof typeof store] ?? ""
                    )}
                    onBlur={(event) => {
                      if (
                        event.target.value !==
                        String(store[field.key as keyof typeof store] ?? "")
                      )
                        saveStoreField(field.key, event.target.value);
                    }}
                  />
                </div>
              ))}
              <div className="space-y-1.5">
                <Label htmlFor="currency">Currency</Label>
                <Input
                  id="currency"
                  defaultValue={store.currency}
                  onBlur={(event) =>
                    saveStoreField("currency", event.target.value.toUpperCase())
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="timezone">Time zone</Label>
                <Input
                  id="timezone"
                  defaultValue={store.timezone}
                  onBlur={(event) =>
                    saveStoreField("timezone", event.target.value)
                  }
                />
              </div>
            </div>
          </Card>

          <div className="flex flex-col gap-4">
            <Card className="p-5">
              <h2 className="flex items-center gap-1.5 text-[14px] font-semibold">
                <Globe className="text-muted-foreground size-4" />
                Checkout
              </h2>
              <div className="mt-3 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[12.5px] font-medium">Guest checkout</p>
                    <p className="text-subtle-foreground text-[11px]">
                      Let shoppers buy without an account.
                    </p>
                  </div>
                  <Switch
                    checked={store.guestCheckout}
                    onCheckedChange={(checked) =>
                      saveStoreField("guestCheckout", checked)
                    }
                    aria-label="Guest checkout"
                  />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[12.5px] font-medium">Terms checkbox</p>
                    <p className="text-subtle-foreground text-[11px]">
                      Require agreement before paying.
                    </p>
                  </div>
                  <Switch
                    checked={store.termsCheckbox}
                    onCheckedChange={(checked) =>
                      saveStoreField("termsCheckbox", checked)
                    }
                    aria-label="Terms checkbox"
                  />
                </div>
              </div>
            </Card>

            <Card className="p-5">
              <h2 className="text-[14px] font-semibold">Payments</h2>
              <div className="mt-3 flex items-center justify-between">
                <div>
                  <p className="text-[12.5px] font-medium">Stripe</p>
                  <p className="text-subtle-foreground text-[11px]">
                    Connected · cards, Apple Pay, Google Pay
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge
                    tone={store.paymentMode === "live" ? "success" : "warning"}
                    className="capitalize"
                  >
                    {store.paymentMode}
                  </Badge>
                  <Switch
                    checked={store.paymentMode === "live"}
                    aria-label="Live payments"
                    onCheckedChange={(checked) =>
                      saveStoreField("paymentMode", checked ? "live" : "test")
                    }
                  />
                </div>
              </div>
            </Card>
          </div>
        </div>
      ) : null}

      {section === "notifications" && notifications ? (
        <Card className="max-w-[560px] p-5">
          <h2 className="text-[14px] font-semibold">Email notifications</h2>
          <div className="mt-4 space-y-3.5">
            {[
              {
                key: "newOrder",
                label: "New order",
                description: "Send an email when an order is paid.",
              },
              {
                key: "lowStock",
                label: "Low stock",
                description: "Warn when a product drops under its threshold.",
              },
              {
                key: "refund",
                label: "Refund",
                description: "Confirm when a refund is recorded.",
              },
              {
                key: "weeklyDigest",
                label: "Weekly digest",
                description: "Monday summary of sales and traffic.",
              },
            ].map((item) => (
              <div
                key={item.key}
                className="flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-[12.5px] font-medium">{item.label}</p>
                  <p className="text-subtle-foreground text-[11px]">
                    {item.description}
                  </p>
                </div>
                <Switch
                  checked={Boolean(
                    notifications[item.key as keyof typeof notifications]
                  )}
                  aria-label={item.label}
                  onCheckedChange={(checked) =>
                    save.mutate({
                      section: "notifications",
                      values: { ...notifications, [item.key]: checked },
                    })
                  }
                />
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      {section === "taxes" ? (
        <Card className="max-w-[560px] p-5">
          <h2 className="text-[14px] font-semibold">Tax rates</h2>
          <p className="text-subtle-foreground mt-0.5 text-[11.5px]">
            Applied at checkout per shipping region.
          </p>
          <div className="mt-4 space-y-2">
            {taxRows.map((row, index) => (
              <div
                key={`${row.region}-${index}`}
                className="flex items-center gap-2"
              >
                <Input
                  value={row.region}
                  onChange={(event) => {
                    const next = [...taxRows];
                    next[index] = { ...row, region: event.target.value };
                    setTaxes(next);
                  }}
                  aria-label="Region"
                />
                <div className="relative w-28">
                  <Input
                    type="number"
                    value={row.rate}
                    onChange={(event) => {
                      const next = [...taxRows];
                      next[index] = {
                        ...row,
                        rate: Number(event.target.value),
                      };
                      setTaxes(next);
                    }}
                    aria-label="Rate"
                  />
                  <span className="text-subtle-foreground pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[12px]">
                    %
                  </span>
                </div>
                <Button
                  variant="ghost"
                  size="iconSm"
                  aria-label="Remove rate"
                  onClick={() =>
                    setTaxes(taxRows.filter((_, i) => i !== index))
                  }
                >
                  ×
                </Button>
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setTaxes([...taxRows, { region: "", rate: 0 }])}
            >
              Add rate
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() =>
                save.mutate({
                  section: "taxes",
                  values: taxRows.filter((row) => row.region.trim()),
                })
              }
            >
              Save rates
            </Button>
          </div>
        </Card>
      ) : null}

      {section === "team" ? (
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4">
            <h2 className="flex items-center gap-1.5 text-[14px] font-semibold">
              <Users className="text-muted-foreground size-4" />
              Team
            </h2>
            <span className="text-subtle-foreground text-[11.5px]">
              Owner sees all · admin · support: orders and customers only
            </span>
          </div>
          <table className="flush-table flat w-full border-collapse text-left">
            <tbody>
              {(team.data ?? []).map((member) => (
                <tr key={member.id}>
                  <td className="px-5 py-3">
                    <p className="text-[12.5px] font-medium">{member.name}</p>
                    <p className="text-subtle-foreground text-[11px]">
                      {member.email}
                    </p>
                  </td>
                  <td className="text-subtle-foreground px-5 py-3 text-[11.5px]">
                    Joined {formatDate(member.createdAt, { year: undefined })}
                  </td>
                  <td className="px-5 py-3">
                    <select
                      value={member.role}
                      disabled={!isOwner}
                      onChange={(event) =>
                        setRole.mutate({
                          id: member.id,
                          role: event.target.value,
                        })
                      }
                      aria-label={`Role for ${member.name}`}
                      className="border-border-strong bg-surface focus:border-primary/60 h-8 rounded-[8px] border pr-8 pl-2 text-[12px] capitalize focus:outline-none disabled:opacity-60"
                    >
                      <option value="owner">Owner</option>
                      <option value="admin">Admin</option>
                      <option value="support">Support</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ) : null}

      {section === "activity" ? (
        <Card className="overflow-hidden">
          <div className="px-5 py-4">
            <h2 className="text-[14px] font-semibold">Activity log</h2>
            <p className="text-subtle-foreground mt-0.5 text-[11.5px]">
              Every write action, with who and when.
            </p>
          </div>
          <ul className="divide-border divide-y">
            {(audit.data ?? []).map((row) => (
              <li key={row.id} className="flex items-center gap-3 px-5 py-2.5">
                <span className="bg-primary size-1.5 rounded-full" />
                <p className="flex-1 text-[12.5px]">{row.summary}</p>
                <span className="text-subtle-foreground text-[11px]">
                  {row.actorName ?? "System"}
                </span>
                <span className="text-subtle-foreground tabular text-[11px]">
                  {formatDate(row.createdAt, {
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </span>
              </li>
            ))}
            {audit.data?.length === 0 ? (
              <li className="text-muted-foreground px-5 py-6 text-[12.5px]">
                No activity recorded yet.
              </li>
            ) : null}
          </ul>
        </Card>
      ) : null}

      {section === "danger" ? (
        <Card className="border-danger/30 max-w-[560px] p-5">
          <h2 className="text-danger text-[14px] font-semibold">Danger zone</h2>
          <div className="mt-3 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[12.5px] font-medium">Export all data</p>
                <p className="text-subtle-foreground text-[11px]">
                  Manifest of counts and settings for a privacy or migration
                  request.
                </p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                className="h-8 gap-1.5"
                onClick={() => {
                  void api.get("/api/settings/export").then((payload) => {
                    const blob = new Blob([JSON.stringify(payload, null, 2)], {
                      type: "application/json",
                    });
                    const url = URL.createObjectURL(blob);
                    const link = document.createElement("a");
                    link.href = url;
                    link.download = `opencart-export-${new Date().toISOString().slice(0, 10)}.json`;
                    link.click();
                    URL.revokeObjectURL(url);
                    toast.success("Export downloaded");
                  });
                }}
              >
                <Download className="size-3.5" />
                Export
              </Button>
            </div>
            <div className="border-border flex items-center justify-between gap-3 border-t pt-3">
              <div>
                <p className="text-[12.5px] font-medium">Close shop</p>
                <p className="text-subtle-foreground text-[11px]">
                  Pauses the storefront. Nothing is deleted.
                </p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                className="text-danger h-8"
                onClick={() =>
                  toast.info("Closing the shop ships with the storefront")
                }
              >
                Close shop
              </Button>
            </div>
          </div>
        </Card>
      ) : null}

      {settings.isLoading ? (
        <p className="text-muted-foreground text-[12.5px]">Loading settings…</p>
      ) : null}
    </div>
  );
}
