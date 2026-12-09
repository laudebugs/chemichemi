// Deterministic product data, so every app renders byte-identical content.
import { writeFileSync } from 'node:fs';

const categories = ['Kitchen', 'Outdoors', 'Office', 'Audio', 'Travel', 'Fitness'];
const adjectives = ['Compact', 'Classic', 'Rugged', 'Featherlight', 'Modular', 'Insulated', 'Wireless', 'Foldable', 'Heavy-duty', 'Everyday'];
const nouns = ['Kettle', 'Backpack', 'Desk Lamp', 'Headphones', 'Water Bottle', 'Notebook', 'Tripod', 'Yoga Mat', 'Thermos', 'Speaker', 'Camp Stove', 'Keyboard'];
const tags = ['new', 'bestseller', 'eco', 'limited', 'gift', 'sale', 'handmade', 'refurbished'];
const sentences = [
  'Built for daily use and tested for years of wear.',
  'Ships in recycled packaging with a two-year warranty.',
  'Designed in small batches by an independent studio.',
  'Weighs less than the model it replaces and packs flat.',
  'Works with the accessories you already own.',
];

// Small linear congruential generator: fixed seed, no dependency on Math.random.
let seed = 20261209;
const next = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
const pick = (list) => list[Math.floor(next() * list.length)];

const products = Array.from({ length: 60 }, (_, index) => ({
  id: index + 1,
  name: `${pick(adjectives)} ${pick(nouns)}`,
  category: pick(categories),
  priceCents: 900 + Math.floor(next() * 24000),
  rating: 1 + Math.floor(next() * 5),
  reviews: Math.floor(next() * 900),
  tags: [pick(tags), pick(tags), pick(tags)],
  description: `${pick(sentences)} ${pick(sentences)}`,
  inStock: next() > 0.15,
}));

writeFileSync(new URL('./products.json', import.meta.url), JSON.stringify(products, null, 2) + '\n');
