export function statusOf(row: {
  enabled: boolean;
  startsAt: Date;
  endsAt: Date | null;
}): string {
  if (!row.enabled) return "disabled";
  const now = Date.now();
  if (new Date(row.startsAt).getTime() > now) return "scheduled";
  if (row.endsAt && new Date(row.endsAt).getTime() < now) return "expired";
  return "active";
}
