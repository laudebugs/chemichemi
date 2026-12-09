import { atom } from 'nanostores';

/** Number of items in the cart, shared by the header island and the product grid island. */
export const cartCount = atom(0);

export function addToCart(): void {
  cartCount.set(cartCount.get() + 1);
}
