import { component$, useComputed$, useSignal } from "@qwik.dev/core";
import type { DocumentHead } from "@qwik.dev/router";
import { ProductCard } from "~/components/product-card";
import { allProducts } from "~/lib/products";

type SortOrder = "unsorted" | "ascending" | "descending";

export default component$(() => {
  const sortOrder = useSignal<SortOrder>("unsorted");

  const visibleProducts = useComputed$(() => {
    if (sortOrder.value === "unsorted") return allProducts;
    const direction = sortOrder.value === "ascending" ? 1 : -1;
    return [...allProducts].sort((a, b) => (a.priceCents - b.priceCents) * direction);
  });

  const nextSortLabel =
    sortOrder.value === "ascending"
      ? "Sort by price: high to low"
      : "Sort by price: low to high";

  return (
    <>
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <ol>
          <li>
            <a href="/">Home</a>
          </li>
          <li>All products</li>
        </ol>
      </nav>
      <main>
        <div class="toolbar">
          <h1>All products</h1>
          <button
            type="button"
            data-testid="sort"
            onClick$={() => {
              sortOrder.value = sortOrder.value === "ascending" ? "descending" : "ascending";
            }}
          >
            {nextSortLabel}
          </button>
        </div>
        <div class="grid">
          {visibleProducts.value.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </main>
    </>
  );
});

export const head: DocumentHead = {
  title: "All products | Chemichemi Goods",
};
