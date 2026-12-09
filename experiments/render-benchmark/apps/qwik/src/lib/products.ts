import products from "../../../../shared/products.json";

export interface Product {
  id: number;
  name: string;
  category: string;
  priceCents: number;
  rating: number;
  reviews: number;
  tags: string[];
  description: string;
  inStock: boolean;
}

export const allProducts: readonly Product[] = products;

export const categories = [
  "Kitchen",
  "Outdoors",
  "Office",
  "Audio",
  "Travel",
  "Fitness",
] as const;

export function formatPrice(priceCents: number): string {
  return `$${(priceCents / 100).toFixed(2)}`;
}
