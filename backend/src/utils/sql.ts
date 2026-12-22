export function rows<T>(result: unknown): T[] {
  if (Array.isArray(result)) return result as T[];
  const value = (result as { rows?: unknown[] } | null | undefined)?.rows;
  return Array.isArray(value) ? (value as T[]) : [];
}
