import products from "../../../../shared/products.json";

export type Product = (typeof products)[number];

export { products };

export const formatPrice = (priceCents: number) =>
  `$${(priceCents / 100).toFixed(2)}`;
