export type Category = { id: string; slug: string; name: string; sort: number };

export type ProductVariant = {
  id: string;
  product_id: string;
  label: string; // e.g. "250 g"
  weight_grams: number | null;
  price: number; // TZS (integer)
  stock: number;
  sku: string | null;
  sort: number;
};

export type ProductImage = { id: string; product_id: string; url: string; alt: string | null; sort: number };

/** Key into the built-in packaging illustrations used when a product has no photos yet. */
export type ProductArtKey = "cashew" | "coffee" | "avocado" | "spices" | "tea" | "vanilla" | "dried-mango" | "honey" | "generic";

export type Product = {
  id: string;
  slug: string;
  name: string;
  short_description: string;
  description: string;
  category_id: string | null;
  origin: string | null;
  badge: string | null;
  art: ProductArtKey;
  featured: boolean;
  active: boolean;
  created_at: string;
};

export type ProductWithDetails = Product & {
  category: Category | null;
  variants: ProductVariant[];
  images: ProductImage[];
};

export const ORDER_STATUSES = ["pending", "paid", "processing", "shipped", "delivered", "cancelled", "failed"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** Methods customers can pick at online checkout. */
export const PAYMENT_METHODS = ["mpesa", "tigopesa", "airtelmoney", "halopesa", "card"] as const;
/** Extra methods for orders the team records by hand (paid outside the website). */
export const OFFLINE_PAYMENT_METHODS = ["cash", "bank_transfer"] as const;
export const ALL_PAYMENT_METHODS = [...PAYMENT_METHODS, ...OFFLINE_PAYMENT_METHODS] as const;
export type PaymentMethod = (typeof ALL_PAYMENT_METHODS)[number];

/** Where an order came from. Website orders leave this unset (database default). */
export const ORDER_CHANNELS = ["website", "phone", "whatsapp", "walk_in", "email", "export", "other"] as const;
export type OrderChannel = (typeof ORDER_CHANNELS)[number];

export type Customer = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  region: string | null;
  address: string | null;
  created_at: string;
};

export type Order = {
  id: string;
  number: string;
  tracking_token: string;
  customer_id: string | null;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  delivery_region: string;
  delivery_address: string;
  notes: string | null;
  status: OrderStatus;
  payment_method: PaymentMethod;
  payment_provider: string;
  subtotal: number;
  delivery_fee: number;
  total: number;
  currency: string;
  /** Added by migration 20261215000000; absent on older rows/databases. */
  channel?: OrderChannel | null;
  created_at: string;
  updated_at: string;
};

export type OrderItem = {
  id: string;
  order_id: string;
  product_id: string | null;
  variant_id: string | null;
  product_name: string;
  variant_label: string;
  unit_price: number;
  quantity: number;
  line_total: number;
};

export type OrderWithItems = Order & { items: OrderItem[] };

export type PaymentStatus = "initiated" | "pending" | "succeeded" | "failed";

export type Payment = {
  id: string;
  order_id: string;
  provider: string;
  method: PaymentMethod;
  reference: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  raw: unknown;
  created_at: string;
  updated_at: string;
};

export type InquiryKind = "contact" | "wholesale" | "partner";
export type Inquiry = {
  id: string;
  kind: InquiryKind;
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  country: string | null;
  message: string | null;
  data: Record<string, unknown>;
  status: "new" | "in_progress" | "closed";
  created_at: string;
};

export type Partner = {
  id: string;
  name: string;
  logo_url: string | null;
  website: string | null;
  description: string | null;
  sort: number;
  active: boolean;
};

export type EducationSignup = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  region: string | null;
  age_group: string | null;
  gender: string | null;
  program: string;
  message: string | null;
  created_at: string;
};
