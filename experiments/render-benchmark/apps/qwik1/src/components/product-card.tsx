import { component$, useContext } from "@builder.io/qwik";
import { CartContext } from "./cart";
import { formatPrice, type Product } from "./products";
import { Rating } from "./rating";

export const ProductCard = component$<{ product: Product }>(({ product }) => {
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
          <li key={index}>{tag}</li>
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
