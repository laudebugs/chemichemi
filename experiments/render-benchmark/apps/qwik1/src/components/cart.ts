import { createContextId } from "@builder.io/qwik";

export interface CartState {
  count: number;
}

/** The cart is shared between the header (which shows the count) and every product card. */
export const CartContext = createContextId<CartState>("cart");
