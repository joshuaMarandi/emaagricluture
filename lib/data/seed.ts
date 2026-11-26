import type { Category, Partner, Product, ProductVariant } from "./types";

/**
 * Starter catalogue based on the product range in the company profile.
 * PRICES, STOCK AND COPY ARE PLACEHOLDERS — replace them from /admin or in
 * supabase/seed.sql before launch.
 */
export const seedCategories: Category[] = [
  { id: "cat-nuts", slug: "nuts", name: "Nuts", sort: 1 },
  { id: "cat-coffee-tea", slug: "coffee-tea", name: "Coffee & Tea", sort: 2 },
  { id: "cat-spices", slug: "spices", name: "Spices & Vanilla", sort: 3 },
  { id: "cat-fruits", slug: "fruits", name: "Fruits", sort: 4 },
  { id: "cat-pantry", slug: "pantry", name: "Pantry", sort: 5 },
];

const now = "2026-11-26T08:00:00.000Z";

type SeedProduct = Omit<Product, "created_at" | "active"> & { variants: Array<Omit<ProductVariant, "product_id" | "sort">> };

const products: SeedProduct[] = [
  {
    id: "p-cashew",
    slug: "roasted-cashew-nuts",
    name: "Roasted Cashew Nuts",
    short_description: "Whole W320 cashews from Mtwara, slow-roasted and lightly salted.",
    description:
      "Grown by smallholder partners in southern Tanzania, hand-graded to W320 whole kernels and slow-roasted in small batches at our processing facility. Crunchy, buttery and perfect for snacking or cooking.",
    category_id: "cat-nuts",
    origin: "Mtwara, Tanzania",
    badge: "Bestseller",
    art: "cashew",
    featured: true,
    variants: [
      { id: "v-cashew-250", label: "250 g", weight_grams: 250, price: 12000, stock: 80, sku: "EMA-CSH-250" },
      { id: "v-cashew-500", label: "500 g", weight_grams: 500, price: 22000, stock: 60, sku: "EMA-CSH-500" },
      { id: "v-cashew-1k", label: "1 kg", weight_grams: 1000, price: 41000, stock: 25, sku: "EMA-CSH-1K" },
    ],
  },
  {
    id: "p-coffee",
    slug: "arabica-coffee-beans",
    name: "Arabica Coffee — Whole Bean",
    short_description: "Single-origin Arabica from the slopes of Kilimanjaro, medium roast.",
    description:
      "Washed Arabica grown at altitude, sun-dried and roasted to a medium profile. Notes of dark chocolate, citrus and black tea. Roasted weekly — ground option available on request.",
    category_id: "cat-coffee-tea",
    origin: "Kilimanjaro, Tanzania",
    badge: null,
    art: "coffee",
    featured: true,
    variants: [
      { id: "v-coffee-250", label: "250 g", weight_grams: 250, price: 15000, stock: 70, sku: "EMA-COF-250" },
      { id: "v-coffee-500", label: "500 g", weight_grams: 500, price: 28000, stock: 40, sku: "EMA-COF-500" },
      { id: "v-coffee-1k", label: "1 kg", weight_grams: 1000, price: 52000, stock: 15, sku: "EMA-COF-1K" },
    ],
  },
  {
    id: "p-vanilla",
    slug: "vanilla-beans",
    name: "Grade A Vanilla Beans",
    short_description: "Plump, aromatic Bourbon-type pods, cured the traditional way.",
    description:
      "Hand-pollinated, sun-cured and conditioned for months to develop a deep, creamy aroma. Ideal for baking, desserts and homemade extract.",
    category_id: "cat-spices",
    origin: "Kagera, Tanzania",
    badge: "Premium",
    art: "vanilla",
    featured: true,
    variants: [
      { id: "v-van-5", label: "5 pods", weight_grams: 20, price: 18000, stock: 50, sku: "EMA-VAN-5" },
      { id: "v-van-10", label: "10 pods", weight_grams: 40, price: 34000, stock: 30, sku: "EMA-VAN-10" },
    ],
  },
  {
    id: "p-spices",
    slug: "zanzibar-spice-blend",
    name: "Zanzibar Spice Collection",
    short_description: "Cloves, cinnamon, black pepper and cardamom — whole and fragrant.",
    description:
      "A collection of the spices that made the Swahili coast famous. Packed whole to keep their oils and aroma; grind just before use.",
    category_id: "cat-spices",
    origin: "Zanzibar & Morogoro",
    badge: null,
    art: "spices",
    featured: false,
    variants: [
      { id: "v-spice-4x50", label: "4 × 50 g", weight_grams: 200, price: 16000, stock: 45, sku: "EMA-SPC-4X50" },
      { id: "v-spice-4x100", label: "4 × 100 g", weight_grams: 400, price: 29000, stock: 20, sku: "EMA-SPC-4X100" },
    ],
  },
  {
    id: "p-tea",
    slug: "highland-black-tea",
    name: "Highland Black Tea",
    short_description: "Bright, brisk CTC black tea from the Southern Highlands.",
    description:
      "Grown on misty highland estates and processed within hours of plucking for a strong, bright cup — perfect with milk or as chai.",
    category_id: "cat-coffee-tea",
    origin: "Mufindi, Tanzania",
    badge: null,
    art: "tea",
    featured: false,
    variants: [
      { id: "v-tea-250", label: "250 g", weight_grams: 250, price: 7000, stock: 90, sku: "EMA-TEA-250" },
      { id: "v-tea-500", label: "500 g", weight_grams: 500, price: 13000, stock: 60, sku: "EMA-TEA-500" },
    ],
  },
  {
    id: "p-mango",
    slug: "dried-mango-slices",
    name: "Dried Mango Slices",
    short_description: "Sun-sweet mango, gently dried with nothing added.",
    description:
      "Ripe mangoes sliced and dried at low temperature to keep their colour, chew and natural sweetness. No added sugar or preservatives.",
    category_id: "cat-fruits",
    origin: "Morogoro, Tanzania",
    badge: "New",
    art: "dried-mango",
    featured: true,
    variants: [
      { id: "v-mango-150", label: "150 g", weight_grams: 150, price: 6500, stock: 100, sku: "EMA-MNG-150" },
      { id: "v-mango-500", label: "500 g", weight_grams: 500, price: 19000, stock: 40, sku: "EMA-MNG-500" },
    ],
  },
  {
    id: "p-avocado",
    slug: "fresh-hass-avocados",
    name: "Fresh Hass Avocados",
    short_description: "Export-grade Hass avocados, hand-picked and graded.",
    description:
      "The same export-grade fruit we ship to Europe and the Middle East, available locally. Delivered firm — ready to eat in 2–4 days.",
    category_id: "cat-fruits",
    origin: "Njombe, Tanzania",
    badge: null,
    art: "avocado",
    featured: false,
    variants: [
      { id: "v-avo-2k", label: "2 kg box", weight_grams: 2000, price: 10000, stock: 35, sku: "EMA-AVO-2K" },
      { id: "v-avo-4k", label: "4 kg box", weight_grams: 4000, price: 18000, stock: 20, sku: "EMA-AVO-4K" },
    ],
  },
  {
    id: "p-honey",
    slug: "pure-forest-honey",
    name: "Pure Forest Honey",
    short_description: "Raw honey from Tabora's miombo woodlands.",
    description:
      "Harvested by community beekeepers from wild miombo forests. Raw, unfiltered and full of character.",
    category_id: "cat-pantry",
    origin: "Tabora, Tanzania",
    badge: null,
    art: "honey",
    featured: false,
    variants: [
      { id: "v-honey-500", label: "500 g jar", weight_grams: 500, price: 14000, stock: 0, sku: "EMA-HNY-500" },
      { id: "v-honey-1k", label: "1 kg jar", weight_grams: 1000, price: 26000, stock: 12, sku: "EMA-HNY-1K" },
    ],
  },
];

export const seedProducts: Product[] = products.map(({ variants: _v, ...p }) => ({ ...p, active: true, created_at: now }));
export const seedVariants: ProductVariant[] = products.flatMap((p) =>
  p.variants.map((v, i) => ({ ...v, product_id: p.id, sort: i })),
);

/** Placeholder partners — replace with real partners (name + logo) from /admin/partners. */
export const seedPartners: Partner[] = [
  { id: "pt-1", name: "Farmer Cooperative", logo_url: null, website: null, description: "Smallholder sourcing network (placeholder)", sort: 1, active: true },
  { id: "pt-2", name: "Logistics Partner", logo_url: null, website: null, description: "Port & inland freight (placeholder)", sort: 2, active: true },
  { id: "pt-3", name: "AgriTech Partner", logo_url: null, website: null, description: "Soil sensing & advisory (placeholder)", sort: 3, active: true },
  { id: "pt-4", name: "Packaging Partner", logo_url: null, website: null, description: "Sustainable packaging (placeholder)", sort: 4, active: true },
  { id: "pt-5", name: "European Buyer", logo_url: null, website: null, description: "Fresh-produce importer (placeholder)", sort: 5, active: true },
  { id: "pt-6", name: "Middle East Buyer", logo_url: null, website: null, description: "Food distributor (placeholder)", sort: 6, active: true },
];
