import { useStore } from '@nanostores/preact';
import { cartCount } from '../stores/cart';

export default function CartCount() {
  const count = useStore(cartCount);
  return <span data-testid="cart-count">{count}</span>;
}
