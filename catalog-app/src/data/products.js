/** Deterministic catalog dataset shared by Baseline and Optimized modes. */
const CATEGORIES = ['Електроніка', 'Одяг', 'Дім', 'Спорт', 'Краса', 'Книги'];
const BRANDS = ['Nord', 'Astra', 'Lumen', 'Orbit', 'Pixel', 'Nova', 'Cedar', 'Forge'];
const ADJECTIVES = ['Compact', 'Urban', 'Pro', 'Lite', 'Max', 'Soft', 'Eco', 'Prime'];
const NOUNS = ['Lamp', 'Jacket', 'Chair', 'Bottle', 'Cream', 'Novel', 'Watch', 'Bag', 'Mat', 'Speaker'];

function mulberry32(seed) {
  let t = seed >>> 0;
  return function next() {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export const DATASET_SEED = 20261116;
export const DATASET_SIZE = 600;

export function generateProducts(size = DATASET_SIZE, seed = DATASET_SEED) {
  const rand = mulberry32(seed);
  const products = [];
  for (let i = 1; i <= size; i += 1) {
    const category = CATEGORIES[Math.floor(rand() * CATEGORIES.length)];
    const brand = BRANDS[Math.floor(rand() * BRANDS.length)];
    const name = `${ADJECTIVES[Math.floor(rand() * ADJECTIVES.length)]} ${NOUNS[Math.floor(rand() * NOUNS.length)]} ${i}`;
    const price = Math.round((12 + rand() * 480) * 100) / 100;
    const rating = Math.round((2.5 + rand() * 2.5) * 10) / 10;
    const inStock = rand() > 0.12;
    products.push({
      id: i,
      name,
      brand,
      category,
      price,
      rating,
      inStock,
      tags: [category.toLowerCase(), brand.toLowerCase(), inStock ? 'available' : 'soon'],
      description: `${brand} ${name} — адаптивний каталог, seed ${seed}.`,
    });
  }
  return products;
}

export const PRODUCTS = generateProducts();
export const CATEGORY_LIST = CATEGORIES;
