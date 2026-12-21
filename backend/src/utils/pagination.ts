import { clampNumber } from "./format";

export function readPagination(
  query: { page?: unknown; limit?: unknown },
  defaultLimit: number,
  maxLimit: number
) {
  const limit = clampNumber(query.limit, defaultLimit, 1, maxLimit);
  const page = clampNumber(query.page, 1, 1, Number.MAX_SAFE_INTEGER);
  return { limit, page, offset: (page - 1) * limit };
}
