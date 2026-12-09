import { addToCart } from '../stores/cart';
import { formatPrice, type Product } from '../products';
import Rating from './Rating';

interface Props {
  product: Product;
}

export default function ProductCard({ product }: Props) {
  return (
    <article class="card" data-testid="card" data-price={product.priceCents}>
      <div class="thumb" />
      <span class="category">{product.category}</span>
      <h2>{product.name}</h2>
      <Rating rating={product.rating} reviews={product.reviews} />
      <span class="price">{formatPrice(product.priceCents)}</span>
      <p class="description">{product.description}</p>
      <ul class="tags">
        {product.tags.map((tag) => (
          <li>{tag}</li>
        ))}
      </ul>
      <button
        class="add"
        type="button"
        data-testid={`add-${product.id}`}
        disabled={!product.inStock}
        onClick={addToCart}
      >
        {product.inStock ? 'Add to cart' : 'Out of stock'}
      </button>
    </article>
  );
}
