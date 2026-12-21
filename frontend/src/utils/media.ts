import { CATEGORY_COVERS } from "@/constants/media";

export function categoryCover(slug: string | null | undefined) {
  return slug ? (CATEGORY_COVERS[slug] ?? null) : null;
}
