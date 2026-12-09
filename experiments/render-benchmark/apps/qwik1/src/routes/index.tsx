import { component$, useComputed$, useSignal } from "@builder.io/qwik";
import type { DocumentHead } from "@builder.io/qwik-city";
import { ProductCard } from "~/components/product-card";
import { products } from "~/components/products";

type SortOrder = "none" | "ascending" | "descending";

export default component$(() => {
  const sortOrder = useSignal<SortOrder>("none");

  const visibleProducts = useComputed$(() => {
    if (sortOrder.value === "none") return products;
    const direction = sortOrder.value === "ascending" ? 1 : -1;
    return [...products].sort((a, b) => (a.priceCents - b.priceCents) * direction);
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
  title: "All products · Chemichemi Goods",
};
