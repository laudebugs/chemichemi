import { component$ } from "@qwik.dev/core";

const footerColumns = [
  {
    heading: "Shop",
    links: ["New arrivals", "Bestsellers", "Gift cards", "Sale", "All products"],
  },
  {
    heading: "Help",
    links: ["Shipping", "Returns", "Warranty", "Order status", "Contact us"],
  },
  {
    heading: "Company",
    links: ["About", "Careers", "Press", "Sustainability", "Stores"],
  },
  {
    heading: "Legal",
    links: ["Terms", "Privacy", "Cookies", "Accessibility", "Imprint"],
  },
];

export const Footer = component$(() => {
  return (
    <footer class="site-footer">
      {footerColumns.map((column) => (
        <div key={column.heading}>
          <h3>{column.heading}</h3>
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
