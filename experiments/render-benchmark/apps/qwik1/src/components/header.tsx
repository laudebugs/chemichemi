import { component$, useContext } from "@builder.io/qwik";
import { CartContext } from "./cart";

const categories = ["Kitchen", "Outdoors", "Office", "Audio", "Travel", "Fitness"];

export const Header = component$(() => {
  const cart = useContext(CartContext);

  return (
    <header class="site-header">
      <a class="logo" href="/">
        Chemichemi Goods
      </a>
      <nav class="site-nav">
        {categories.map((category) => (
          <a key={category} href={`/c/${category.toLowerCase()}`}>
            {category}
          </a>
        ))}
      </nav>
      <button class="cart" type="button">
        Cart (<span data-testid="cart-count">{cart.count}</span>)
      </button>
    </header>
  );
});
