const unsplash = (id: string, width = 900, height = 675) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}&h=${height}&q=75`;

export const CATEGORY_COVERS: Record<string, string> = {
  audio: unsplash("1505740420928-5e560c06d30e"),
  wearables: unsplash("1523275335684-37898b6baf30"),
  "phones-tablets": unsplash("1511707171634-5f897ff02aa9"),
  computing: unsplash("1496181133206-80ce9b88a853"),
  gaming: unsplash("1606144042614-b2417e99c4e3"),
  "home-living": unsplash("1507473885765-e6ed057f782c"),
};

export function categoryCover(slug: string | null | undefined) {
  return slug ? CATEGORY_COVERS[slug] ?? null : null;
}

export const WORKSPACE_SHOT = unsplash("1497366811353-6870744d04b2");
export const LIVING_SHOT = unsplash("1507473885765-e6ed057f782c");
