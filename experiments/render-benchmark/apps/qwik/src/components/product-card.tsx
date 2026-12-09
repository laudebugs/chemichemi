import { component$, useContext } from "@qwik.dev/core";
import { CartContext } from "~/lib/cart";
import { formatPrice, type Product } from "~/lib/products";
import { Rating } from "./rating";

interface ProductCardProps {
  product: Product;
}

export const ProductCard = component$<ProductCardProps>(({ product }) => {
  const cart = useContext(CartContext);

  return (
    <article class="card" data-testid="card" data-price={product.priceCents}>
      <div class="thumb"></div>
      <span class="category">{product.category}</span>
      <h2>{product.name}</h2>
      <Rating rating={product.rating} reviews={product.reviews} />
      <span class="price">{formatPrice(product.priceCents)}</span>
      <p class="description">{product.description}</p>
      <ul class="tags">
        {product.tags.map((tag, index) => (
          // Tags can repeat within a product, so the position is part of the key.
          <li key={`${index}-${tag}`}>{tag}</li>
        ))}
      </ul>
      <button
        class="add"
        type="button"
        data-testid={`add-${product.id}`}
        disabled={!product.inStock}
        onClick$={() => cart.count++}
      >
        {product.inStock ? "Add to cart" : "Out of stock"}
      </button>
    </article>
  );
});
