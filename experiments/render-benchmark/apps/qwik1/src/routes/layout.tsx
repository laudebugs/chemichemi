import { component$, Slot, useContextProvider, useStore, useStyles$ } from "@builder.io/qwik";
import styles from "../../../../shared/styles.css?inline";
import { CartContext, type CartState } from "~/components/cart";
import { Footer } from "~/components/footer";
import { Header } from "~/components/header";

export default component$(() => {
  useStyles$(styles);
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
