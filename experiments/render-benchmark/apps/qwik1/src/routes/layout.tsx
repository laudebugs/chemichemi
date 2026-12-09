import { component$, Slot, useContextProvider, useStore } from "@builder.io/qwik";
import { CartContext, type CartState } from "~/components/cart";
import { Footer } from "~/components/footer";
import { Header } from "~/components/header";

export default component$(() => {
  const cart = useStore<CartState>({ count: 0 });
  useContextProvider(CartContext, cart);

  return (
    <>
      <Header />
      <Slot />
      <Footer />
    </>
  );
});
