import { useState } from 'preact/hooks';
import type { Product } from '../products';
import ProductCard from './ProductCard';

type SortOrder = 'unsorted' | 'ascending' | 'descending';

interface Props {
  title: string;
  products: Product[];
}

function sortByPrice(products: Product[], order: SortOrder): Product[] {
  if (order === 'unsorted') return products;
  const direction = order === 'ascending' ? 1 : -1;
  return [...products].sort((a, b) => (a.priceCents - b.priceCents) * direction);
}

/** The toolbar and the grid form one island, so the sort button can reorder the cards. */
export default function ProductGrid({ title, products }: Props) {
  const [order, setOrder] = useState<SortOrder>('unsorted');
  const nextOrder = order === 'ascending' ? 'descending' : 'ascending';
  const sortedProducts = sortByPrice(products, order);

  return (
    <>
      <div class="toolbar">
        <h1>{title}</h1>
        <button type="button" data-testid="sort" onClick={() => setOrder(nextOrder)}>
          Sort by price: {nextOrder === 'ascending' ? 'low to high' : 'high to low'}
        </button>
      </div>
      <div class="grid">
        {sortedProducts.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </>
  );
}
