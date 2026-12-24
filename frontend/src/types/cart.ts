export type CartLine = {
  id: string;
  slug: string;
  name: string;
  priceCents: number;
  category: string | null;
  stock: number;
  imageUrl?: string | null;
  imageSrcSet?: string | null;
  qty: number;
};
