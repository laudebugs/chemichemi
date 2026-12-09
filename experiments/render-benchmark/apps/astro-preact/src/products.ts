import products from '../../../shared/products.json';

export type Product = (typeof products)[number];

export { products };

export function formatPrice(priceCents: number): string {
  return `$${(priceCents / 100).toFixed(2)}`;
}
