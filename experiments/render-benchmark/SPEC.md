# Page every app must render

One storefront category page at `GET /`, rendered on demand by the Worker on every request. Do not prerender it and do not cache it: the experiment measures the render.

## Data and styles

- Import `shared/products.json` (60 products) as a module. No fetch, KV, D1 or other I/O.
- Inline `shared/styles.css` in a `<style>` element in `<head>`. Add no other CSS.
- No images, fonts or third-party requests.

## Markup, in document order

```html
<header class="site-header">
  <a class="logo" href="/">Chemichemi Goods</a>
  <nav class="site-nav"> six <a href="/c/{slug}">{Category}</a>, one per category:
       Kitchen, Outdoors, Office, Audio, Travel, Fitness </nav>
  <button class="cart" type="button">Cart (<span data-testid="cart-count">0</span>)</button>
</header>
<nav class="breadcrumb" aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li><li>All products</li></ol></nav>
<main>
  <div class="toolbar">
    <h1>All products</h1>
    <button type="button" data-testid="sort">Sort by price: low to high</button>
  </div>
  <div class="grid">
    <!-- one per product, in products.json order -->
    <article class="card" data-testid="card" data-price="{priceCents}">
      <div class="thumb"></div>
      <span class="category">{category}</span>
      <h2>{name}</h2>
      <div class="rating" aria-label="{rating} out of 5">
        five <span class="star"></span>, the first {rating} also have class "on"
        <span>({reviews})</span>
      </div>
      <span class="price">${priceCents / 100, two decimals}</span>
      <p class="description">{description}</p>
      <ul class="tags"> one <li> per tag </ul>
      <button class="add" type="button" data-testid="add-{id}" (disabled when not inStock)>
        Add to cart | Out of stock
      </button>
    </article>
  </div>
</main>
<footer class="site-footer"> four columns (Shop, Help, Company, Legal), each <div><h3>…</h3><ul> five <li><a href="#">…</a></li></ul></div> </footer>
```

Build the page from components the way the framework's docs recommend (layout, header, product card, rating, footer). Text values must be escaped by the framework's normal mechanism.

## Behaviour

- Clicking an enabled "Add to cart" button adds 1 to the number in `[data-testid=cart-count]`. The count is shared state between the card and the header.
- Clicking `[data-testid=sort]` reorders the cards in the DOM by price, ascending on the first click and descending on the second, and updates the button label ("Sort by price: high to low" after the first click).
- Both must work as soon as the page has loaded, with no other user action first.

## Rules that keep the comparison fair

- Use the framework's latest stable release (or the newest release candidate if no stable release of the current major exists) and its official Cloudflare Workers adapter or documented Workers setup.
- Production build, default optimisation settings, idiomatic code. No benchmark-specific tricks such as hand-concatenated HTML strings or caching the rendered page.
- `wrangler.jsonc` with `"compatibility_date": "2026-11-17"`.
- `npm run build` builds for production. `npm run preview` serves the production build in local workerd through Wrangler on the port in the `PORT` environment variable (default 8787), with no file watching or dev-mode code.
- `node ../../shared/verify.mjs http://localhost:<port>/` must pass.
- Write a short `NOTES.md`: exact package versions, how the page is rendered, how interactivity is wired, and anything that did not work as documented.
