import "server-only";
import type { DataDriver, NewOrder, ProductFilter, Stats } from "./driver";
import type { Category, EducationSignup, Inquiry, Order, OrderWithItems, Partner, Payment, Product, ProductVariant, ProductWithDetails } from "./types";
import { supabaseAdmin, supabaseAnon } from "@/lib/supabase/admin";
import { PRODUCT_IMAGES_BUCKET } from "@/lib/supabase/config";

const PRODUCT_SELECT = "*, category:categories(*), variants:product_variants(*), images:product_images(*)";

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

function normalise(p: ProductWithDetails): ProductWithDetails {
  return {
    ...p,
    variants: [...(p.variants ?? [])].sort((a, b) => a.sort - b.sort),
    images: [...(p.images ?? [])].sort((a, b) => a.sort - b.sort),
  };
}

/** For list queries: unwrap rows (never null). */
function rows<T>(res: { data: unknown; error: { message: string } | null }): T[] {
  if (res.error) throw new Error(res.error.message);
  return (res.data ?? []) as T[];
}

const minPrice = (p: ProductWithDetails) => Math.min(...p.variants.map((v) => v.price), Infinity);

/** Production driver backed by Supabase Postgres (see supabase/migrations). */
export const supabaseDriver: DataDriver = {
  name: "supabase",

  async listCategories() {
    return rows<Category>(await supabaseAnon().from("categories").select("*").order("sort"));
  },

  async listProducts(filter: ProductFilter = {}) {
    const client = filter.includeInactive ? supabaseAdmin() : supabaseAnon();
    let q = client.from("products").select(PRODUCT_SELECT);
    if (!filter.includeInactive) q = q.eq("active", true);
    if (filter.q) q = q.or(`name.ilike.%${filter.q.replace(/[%,()]/g, "")}%,short_description.ilike.%${filter.q.replace(/[%,()]/g, "")}%`);
    let list = (check(await q) as ProductWithDetails[]).map(normalise);
    if (filter.category) list = list.filter((p) => p.category?.slug === filter.category);
    if (filter.minPrice != null) list = list.filter((p) => minPrice(p) >= filter.minPrice!);
    if (filter.maxPrice != null) list = list.filter((p) => minPrice(p) <= filter.maxPrice!);
    switch (filter.sort) {
      case "price-asc":
        return list.sort((a, b) => minPrice(a) - minPrice(b));
      case "price-desc":
        return list.sort((a, b) => minPrice(b) - minPrice(a));
      case "newest":
        return list.sort((a, b) => b.created_at.localeCompare(a.created_at));
      default:
        return list.sort((a, b) => Number(b.featured) - Number(a.featured));
    }
  },

  async getProductBySlug(slug, includeInactive = false) {
    const client = includeInactive ? supabaseAdmin() : supabaseAnon();
    let q = client.from("products").select(PRODUCT_SELECT).eq("slug", slug);
    if (!includeInactive) q = q.eq("active", true);
    const data = check(await q.maybeSingle()) as ProductWithDetails | null;
    return data ? normalise(data) : null;
  },

  async getProductById(id) {
    const data = check(await supabaseAdmin().from("products").select(PRODUCT_SELECT).eq("id", id).maybeSingle()) as ProductWithDetails | null;
    return data ? normalise(data) : null;
  },

  async getVariants(ids) {
    if (!ids.length) return [];
    return rows<ProductVariant & { product: Product }>(await supabaseAdmin().from("product_variants").select("*, product:products(*)").in("id", ids));
  },

  async saveProduct(product, variants) {
    const db = supabaseAdmin();
    check(await db.from("products").upsert(product));
    const keep = variants.map((v) => v.id);
    const existing = check(await db.from("product_variants").select("id").eq("product_id", product.id)) as { id: string }[];
    const remove = existing.map((e) => e.id).filter((id) => !keep.includes(id));
    if (remove.length) check(await db.from("product_variants").delete().in("id", remove));
    if (variants.length) check(await db.from("product_variants").upsert(variants));
  },

  async deleteProduct(id) {
    check(await supabaseAdmin().from("products").delete().eq("id", id));
  },

  async addProductImage(image) {
    check(await supabaseAdmin().from("product_images").insert(image));
  },

  async removeProductImage(id) {
    check(await supabaseAdmin().from("product_images").delete().eq("id", id));
  },

  async uploadFile(path, file) {
    const db = supabaseAdmin();
    const { error } = await db.storage.from(PRODUCT_IMAGES_BUCKET).upload(path, file, { contentType: file.type, upsert: true });
    if (error) throw new Error(error.message);
    return db.storage.from(PRODUCT_IMAGES_BUCKET).getPublicUrl(path).data.publicUrl;
  },

  async createOrder(input: NewOrder) {
    const db = supabaseAdmin();
    const customer = check(
      await db
        .from("customers")
        .insert({
          name: input.customer.name,
          phone: input.customer.phone,
          email: input.customer.email,
          region: input.customer.region,
          address: input.customer.address,
        })
        .select("id")
        .single(),
    ) as { id: string };
    const { items, customer: _c, ...rest } = input;
    const order = check(await db.from("orders").insert({ ...rest, customer_id: customer.id }).select("*").single()) as Order;
    check(await db.from("order_items").insert(items.map((i) => ({ ...i, order_id: order.id }))));
    return order;
  },

  async getOrderByNumber(number) {
    const data = check(
      await supabaseAdmin().from("orders").select("*, items:order_items(*)").eq("number", number).maybeSingle(),
    ) as OrderWithItems | null;
    return data;
  },

  async getOrderById(id) {
    return check(
      await supabaseAdmin().from("orders").select("*, items:order_items(*)").eq("id", id).maybeSingle(),
    ) as OrderWithItems | null;
  },

  async listOrders(filter = {}) {
    let q = supabaseAdmin().from("orders").select("*").order("created_at", { ascending: false }).limit(filter.limit ?? 200);
    if (filter.status) q = q.eq("status", filter.status);
    if (filter.q) {
      const s = filter.q.replace(/[%,()]/g, "");
      q = q.or(`number.ilike.%${s}%,customer_name.ilike.%${s}%,customer_phone.ilike.%${s}%,customer_email.ilike.%${s}%`);
    }
    return check(await q) as Order[];
  },

  async updateOrderStatus(orderId, status) {
    check(await supabaseAdmin().from("orders").update({ status, updated_at: new Date().toISOString() }).eq("id", orderId));
  },

  async commitStock(orderId) {
    // atomic + idempotent, implemented in SQL (see migration: commit_order_stock)
    check(await supabaseAdmin().rpc("commit_order_stock", { p_order_id: orderId }));
  },

  async createPayment(p) {
    return check(await supabaseAdmin().from("payments").insert(p).select("*").single()) as Payment;
  },

  async getPaymentByReference(provider, reference) {
    return check(
      await supabaseAdmin().from("payments").select("*").eq("provider", provider).eq("reference", reference).maybeSingle(),
    ) as Payment | null;
  },

  async updatePayment(id, patch) {
    check(await supabaseAdmin().from("payments").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", id));
  },

  async listPaymentsForOrder(orderId) {
    return check(await supabaseAdmin().from("payments").select("*").eq("order_id", orderId).order("created_at")) as Payment[];
  },

  async createInquiry(i) {
    check(await supabaseAdmin().from("inquiries").insert(i));
  },

  async listInquiries(kind) {
    let q = supabaseAdmin().from("inquiries").select("*").order("created_at", { ascending: false }).limit(500);
    if (kind) q = q.eq("kind", kind);
    return rows<Inquiry>(await q);
  },

  async updateInquiryStatus(id, status) {
    check(await supabaseAdmin().from("inquiries").update({ status }).eq("id", id));
  },

  async createSignup(s) {
    check(await supabaseAdmin().from("education_signups").insert(s));
  },

  async listSignups() {
    return rows<EducationSignup>(await supabaseAdmin().from("education_signups").select("*").order("created_at", { ascending: false }).limit(1000));
  },

  async listPartners(includeInactive = false) {
    const client = includeInactive ? supabaseAdmin() : supabaseAnon();
    let q = client.from("partners").select("*").order("sort");
    if (!includeInactive) q = q.eq("active", true);
    return rows<Partner>(await q);
  },

  async savePartner(p) {
    check(await supabaseAdmin().from("partners").upsert(p));
  },

  async deletePartner(id) {
    check(await supabaseAdmin().from("partners").delete().eq("id", id));
  },

  async getContent() {
    const rows = check(await supabaseAnon().from("site_content").select("key, value")) as { key: string; value: unknown }[];
    return Object.fromEntries(rows.map((r) => [r.key, r.value]));
  },

  async setContent(key, value) {
    check(await supabaseAdmin().from("site_content").upsert({ key, value, updated_at: new Date().toISOString() }));
  },

  async stats(): Promise<Stats> {
    const data = check(await supabaseAdmin().rpc("admin_stats")) as Stats;
    return data;
  },
};
