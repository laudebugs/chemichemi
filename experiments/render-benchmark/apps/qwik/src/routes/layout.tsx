import { component$, Slot, useContextProvider, useStore } from "@qwik.dev/core";
import { Footer } from "~/components/footer";
import { Header } from "~/components/header";
import { CartContext, type CartStore } from "~/lib/cart";

export default component$(() => {
  const cart = useStore<CartStore>({ count: 0 });
  useContextProvider(CartContext, cart);

  return (
    <>
      <Header />
      <Slot />
      <Footer />
    </>
  );
});
