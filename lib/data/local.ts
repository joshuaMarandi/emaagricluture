import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";
import type { DataDriver, NewOrder, ProductFilter, Stats } from "./driver";
import type {
  Category,
  Customer,
  EducationSignup,
  Inquiry,
  Order,
  OrderItem,
  Partner,
  Payment,
  Product,
  ProductImage,
  ProductVariant,
  ProductWithDetails,
} from "./types";
import { seedCategories, seedPartners, seedProducts, seedVariants } from "./seed";

/**
 * LOCAL DEVELOPMENT DRIVER — used automatically when Supabase env vars are not set.
 * Persists to .data/db.json so you can test the full shop/checkout/admin flow
 * without any external services. Not for production (single process, no locking).
 */
type DB = {
  categories: Category[];
  products: Product[];
  variants: ProductVariant[];
  images: ProductImage[];
  customers: Customer[];
  orders: Order[];
  orderItems: OrderItem[];
  payments: Payment[];
  inquiries: Inquiry[];
  signups: EducationSignup[];
  partners: Partner[];
  content: Record<string, unknown>;
  stockCommitted: string[];
};

const DIR = path.join(process.cwd(), ".data");
const FILE = path.join(DIR, "db.json");

const g = globalThis as unknown as { __emaLocalDb?: DB; __emaLocalDbWrite?: Promise<void> };

async function load(): Promise<DB> {
  if (g.__emaLocalDb) return g.__emaLocalDb;
  try {
    g.__emaLocalDb = JSON.parse(await fs.readFile(FILE, "utf8")) as DB;
  } catch {
    g.__emaLocalDb = {
      categories: seedCategories,
      products: seedProducts,
      variants: seedVariants,
      images: [],
      customers: [],
      orders: [],
      orderItems: [],
      payments: [],
      inquiries: [],
      signups: [],
      partners: seedPartners,
      content: {},
      stockCommitted: [],
    };
    await save();
  }
  return g.__emaLocalDb!;
}

async function save() {
  const db = g.__emaLocalDb!;
  const write = async () => {
    await fs.mkdir(DIR, { recursive: true });
    await fs.writeFile(FILE, JSON.stringify(db, null, 2));
  };
  g.__emaLocalDbWrite = (g.__emaLocalDbWrite ?? Promise.resolve()).then(write, write);
  await g.__emaLocalDbWrite;
}

const nowIso = () => new Date().toISOString();

function detail(db: DB, p: Product): ProductWithDetails {
  return {
    ...p,
    category: db.categories.find((c) => c.id === p.category_id) ?? null,
    variants: db.variants.filter((v) => v.product_id === p.id).sort((a, b) => a.sort - b.sort),
    images: db.images.filter((i) => i.product_id === p.id).sort((a, b) => a.sort - b.sort),
  };
}

const minPrice = (p: ProductWithDetails) => Math.min(...p.variants.map((v) => v.price), Infinity);

export const localDriver: DataDriver = {
  name: "local",

  async listCategories() {
    return [...(await load()).categories].sort((a, b) => a.sort - b.sort);
  },

  async listProducts(filter: ProductFilter = {}) {
    const db = await load();
    let list = db.products.filter((p) => filter.includeInactive || p.active).map((p) => detail(db, p));
    if (filter.category) list = list.filter((p) => p.category?.slug === filter.category);
    if (filter.q) {
      const q = filter.q.toLowerCase();
      list = list.filter((p) => `${p.name} ${p.short_description} ${p.origin ?? ""}`.toLowerCase().includes(q));
    }
    if (filter.minPrice != null) list = list.filter((p) => minPrice(p) >= filter.minPrice!);
    if (filter.maxPrice != null) list = list.filter((p) => minPrice(p) <= filter.maxPrice!);
    switch (filter.sort) {
      case "price-asc":
        list.sort((a, b) => minPrice(a) - minPrice(b));
        break;
      case "price-desc":
        list.sort((a, b) => minPrice(b) - minPrice(a));
        break;
      case "newest":
        list.sort((a, b) => b.created_at.localeCompare(a.created_at));
        break;
      default:
        list.sort((a, b) => Number(b.featured) - Number(a.featured));
    }
    return list;
  },

  async getProductBySlug(slug, includeInactive = false) {
    const db = await load();
    const p = db.products.find((x) => x.slug === slug && (includeInactive || x.active));
    return p ? detail(db, p) : null;
  },

  async getProductById(id) {
    const db = await load();
    const p = db.products.find((x) => x.id === id);
    return p ? detail(db, p) : null;
  },

  async getVariants(ids) {
    const db = await load();
    return db.variants
      .filter((v) => ids.includes(v.id))
      .map((v) => ({ ...v, product: db.products.find((p) => p.id === v.product_id)! }))
      .filter((v) => v.product);
  },

  async saveProduct(product, variants) {
    const db = await load();
    const existing = db.products.findIndex((p) => p.id === product.id);
    const row: Product = { ...product, created_at: product.created_at ?? nowIso() };
    if (existing >= 0) db.products[existing] = { ...db.products[existing], ...row };
    else db.products.push(row);
    db.variants = db.variants.filter((v) => v.product_id !== product.id).concat(variants);
    await save();
  },

  async deleteProduct(id) {
    const db = await load();
    db.products = db.products.filter((p) => p.id !== id);
    db.variants = db.variants.filter((v) => v.product_id !== id);
    db.images = db.images.filter((i) => i.product_id !== id);
    await save();
  },

  async addProductImage(image) {
    const db = await load();
    db.images.push({ ...image, id: randomUUID() });
    await save();
  },

  async removeProductImage(id) {
    const db = await load();
    db.images = db.images.filter((i) => i.id !== id);
    await save();
  },

  async uploadFile(rel, file) {
    const dest = path.join(process.cwd(), "public", "uploads", rel);
    await fs.mkdir(path.dirname(dest), { recursive: true });
    await fs.writeFile(dest, Buffer.from(await file.arrayBuffer()));
    return `/uploads/${rel.replace(/\\/g, "/")}`;
  },

  async createOrder(input: NewOrder) {
    const db = await load();
    const customer: Customer = {
      id: randomUUID(),
      name: input.customer.name,
      phone: input.customer.phone,
      email: input.customer.email,
      region: input.customer.region,
      address: input.customer.address,
      created_at: nowIso(),
    };
    db.customers.push(customer);
    const { items, customer: _c, ...rest } = input;
    const order: Order = { ...rest, id: randomUUID(), customer_id: customer.id, created_at: nowIso(), updated_at: nowIso() };
    db.orders.push(order);
    for (const it of items) db.orderItems.push({ ...it, id: randomUUID(), order_id: order.id });
    await save();
    return order;
  },

  async getOrderByNumber(number) {
    const db = await load();
    const o = db.orders.find((x) => x.number === number);
    return o ? { ...o, items: db.orderItems.filter((i) => i.order_id === o.id) } : null;
  },

  async getOrderById(id) {
    const db = await load();
    const o = db.orders.find((x) => x.id === id);
    return o ? { ...o, items: db.orderItems.filter((i) => i.order_id === o.id) } : null;
  },

  async listOrders(filter = {}) {
    const db = await load();
    let list = [...db.orders];
    if (filter.status) list = list.filter((o) => o.status === filter.status);
    if (filter.q) {
      const q = filter.q.toLowerCase();
      list = list.filter((o) => `${o.number} ${o.customer_name} ${o.customer_phone} ${o.customer_email ?? ""}`.toLowerCase().includes(q));
    }
    list.sort((a, b) => b.created_at.localeCompare(a.created_at));
    return list.slice(0, filter.limit ?? 200);
  },

  async updateOrderStatus(orderId, status) {
    const db = await load();
    const o = db.orders.find((x) => x.id === orderId);
    if (o) {
      o.status = status;
      o.updated_at = nowIso();
      await save();
    }
  },

  async commitStock(orderId) {
    const db = await load();
    if (db.stockCommitted.includes(orderId)) return;
    for (const it of db.orderItems.filter((i) => i.order_id === orderId)) {
      const v = db.variants.find((x) => x.id === it.variant_id);
      if (v) v.stock = Math.max(0, v.stock - it.quantity);
    }
    db.stockCommitted.push(orderId);
    await save();
  },

  async createPayment(p) {
    const db = await load();
    const row: Payment = { ...p, id: randomUUID(), created_at: nowIso(), updated_at: nowIso() };
    db.payments.push(row);
    await save();
    return row;
  },

  async getPaymentByReference(provider, reference) {
    const db = await load();
    return db.payments.find((p) => p.provider === provider && p.reference === reference) ?? null;
  },

  async updatePayment(id, patch) {
    const db = await load();
    const p = db.payments.find((x) => x.id === id);
    if (p) {
      Object.assign(p, patch, { updated_at: nowIso() });
      await save();
    }
  },

  async listPaymentsForOrder(orderId) {
    return (await load()).payments.filter((p) => p.order_id === orderId);
  },

  async createInquiry(i) {
    const db = await load();
    db.inquiries.push({ ...i, id: randomUUID(), status: "new", created_at: nowIso() });
    await save();
  },

  async listInquiries(kind) {
    const db = await load();
    return db.inquiries.filter((i) => !kind || i.kind === kind).sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  async updateInquiryStatus(id, status) {
    const db = await load();
    const i = db.inquiries.find((x) => x.id === id);
    if (i) {
      i.status = status;
      await save();
    }
  },

  async createSignup(s) {
    const db = await load();
    db.signups.push({ ...s, id: randomUUID(), created_at: nowIso() });
    await save();
  },

  async listSignups() {
    return [...(await load()).signups].sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  async listPartners(includeInactive = false) {
    return (await load()).partners.filter((p) => includeInactive || p.active).sort((a, b) => a.sort - b.sort);
  },

  async savePartner(p) {
    const db = await load();
    const i = db.partners.findIndex((x) => x.id === p.id);
    if (i >= 0) db.partners[i] = p;
    else db.partners.push(p);
    await save();
  },

  async deletePartner(id) {
    const db = await load();
    db.partners = db.partners.filter((p) => p.id !== id);
    await save();
  },

  async getContent() {
    return (await load()).content;
  },

  async setContent(key, value) {
    const db = await load();
    db.content[key] = value;
    await save();
  },

  async stats(): Promise<Stats> {
    const db = await load();
    const paidStatuses = new Set(["paid", "processing", "shipped", "delivered"]);
    const paid = db.orders.filter((o) => paidStatuses.has(o.status));
    const byStatus: Record<string, number> = {};
    for (const o of db.orders) byStatus[o.status] = (byStatus[o.status] ?? 0) + 1;
    const since = Date.now() - 30 * 864e5;
    const top = new Map<string, { name: string; quantity: number; revenue: number }>();
    for (const it of db.orderItems.filter((i) => paid.some((o) => o.id === i.order_id))) {
      const t = top.get(it.product_name) ?? { name: it.product_name, quantity: 0, revenue: 0 };
      t.quantity += it.quantity;
      t.revenue += it.line_total;
      top.set(it.product_name, t);
    }
    return {
      revenuePaid: paid.reduce((n, o) => n + o.total, 0),
      ordersByStatus: byStatus,
      ordersLast30: db.orders.filter((o) => Date.parse(o.created_at) > since).length,
      topProducts: [...top.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 5),
      newInquiries: db.inquiries.filter((i) => i.status === "new").length,
      signups: db.signups.length,
      lowStock: db.variants
        .filter((v) => v.stock <= 10)
        .map((v) => ({ product: db.products.find((p) => p.id === v.product_id)?.name ?? "?", variant: v.label, stock: v.stock }))
        .sort((a, b) => a.stock - b.stock)
        .slice(0, 8),
    };
  },
};
