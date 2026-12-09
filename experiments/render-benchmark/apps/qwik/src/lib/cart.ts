import { createContextId } from "@qwik.dev/core";

export interface CartStore {
  count: number;
}

/** Cart state shared by the header (which shows the count) and every product card (which adds to it). */
export const CartContext = createContextId<CartStore>("cart");
