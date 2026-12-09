import { component$ } from "@builder.io/qwik";

const columns = [
  { title: "Shop", links: ["New arrivals", "Bestsellers", "Sale", "Gift cards", "Collections"] },
  { title: "Help", links: ["Shipping", "Returns", "Order status", "Size guide", "Contact us"] },
  { title: "Company", links: ["About", "Careers", "Press", "Sustainability", "Stores"] },
  { title: "Legal", links: ["Terms", "Privacy", "Cookies", "Accessibility", "Imprint"] },
];

export const Footer = component$(() => {
  return (
    <footer class="site-footer">
      {columns.map((column) => (
        <div key={column.title}>
          <h3>{column.title}</h3>
          <ul>
            {column.links.map((link) => (
              <li key={link}>
                <a href="#">{link}</a>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </footer>
  );
});
