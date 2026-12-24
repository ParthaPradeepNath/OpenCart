export type ServerWishlistItem = {
  productId: string;
  slug: string;
  name: string;
  priceCents: number;
  compareAtCents: number | null;
  imageUrl: string | null;
  imageSrcSet?: string | null;
  stock: number;
  rating: number;
  categoryName: string | null;
  categorySlug: string | null;
};
