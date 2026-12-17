"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { randomUUID } from "crypto";
import { z } from "zod";
import { db } from "@/lib/data";
import { ORDER_STATUSES, type ProductArtKey } from "@/lib/data/types";
import { getAdmin, LOCAL_ADMIN_COOKIE, localAdminEnabled, localPassword, requireAdmin, signLocalSession } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { safeEqual } from "@/lib/payments/crypto";
import { rateLimit } from "@/lib/rate-limit";
import { CheckoutError, createManualOrder, setOrderStatus } from "@/lib/orders";
import { manualOrderSchema } from "@/lib/validation";
import { normalizeShipping, shippingSchema, ZONE_IDS } from "@/lib/shipping";
import { SHIPPING_KEY } from "@/lib/shipping-store";
import { HERO_MODE_KEY, isHeroMode } from "@/lib/hero-mode";
import { TZ_REGIONS } from "@/lib/delivery";
import { getDictionary } from "@/lib/i18n";

export type ActionState = { ok?: boolean; error?: string; message?: string } | undefined;

/* ---------------------------------- auth ---------------------------------- */

export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const rl = await rateLimit("admin-login", 8, 15 * 60_000);
  if (!rl.ok) return { error: `Too many attempts. Try again in ${Math.ceil(rl.retryAfter / 60)} min.` };
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (localAdminEnabled()) {
    if (!safeEqual(password, localPassword())) return { error: "Incorrect password." };
    (await cookies()).set(LOCAL_ADMIN_COOKIE, signLocalSession(email || "admin@local"), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 12 * 60 * 60,
    });
    redirect("/admin");
  }

  const supabase = await supabaseServer();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: "Invalid email or password." };
  if (!(await getAdmin())) {
    await supabase.auth.signOut();
    return { error: "This account does not have admin access." };
  }
  redirect("/admin");
}

export async function logoutAction() {
  (await cookies()).delete(LOCAL_ADMIN_COOKIE);
  if (!localAdminEnabled()) {
    try {
      await (await supabaseServer()).auth.signOut();
    } catch {
      /* not configured */
    }
  }
  redirect("/admin/login");
}

/* --------------------------------- orders --------------------------------- */

export async function updateOrderStatusAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = z.object({ orderId: z.string().min(1), status: z.enum(ORDER_STATUSES) }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Invalid status" };
  try {
    await setOrderStatus(parsed.data.orderId, parsed.data.status);
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath("/admin", "layout");
  return { ok: true, message: `Order marked ${parsed.data.status}.` };
}

/** Record an order taken by phone / WhatsApp / in person. Payload is JSON from the order builder. */
export async function createManualOrderAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  let raw: unknown;
  try {
    raw = JSON.parse(String(formData.get("payload") ?? ""));
  } catch {
    return { error: "Could not read the form. Refresh and try again." };
  }
  const parsed = manualOrderSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join(" · ") };
  let orderId: string;
  try {
    orderId = (await createManualOrder(parsed.data)).id;
  } catch (e) {
    if (e instanceof CheckoutError) return { error: e.message };
    const msg = (e as Error).message ?? "";
    if (/payment_method_check|channel/.test(msg))
      return { error: "The database needs the manual-orders update: run supabase/migrations/20261215000000_manual_orders.sql in the Supabase SQL editor." };
    console.error("[admin] manual order failed", e);
    return { error: "Could not save the order: " + msg };
  }
  revalidatePath("/admin", "layout");
  redirect(`/admin/orders/${orderId}`);
}

/* -------------------------------- shipping -------------------------------- */

export async function saveShippingAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const num = (k: string) => String(formData.get(k) ?? "").replace(/[,\s]/g, "");
  const candidate = {
    freeThreshold: num("freeThreshold") || "0",
    regions: Object.fromEntries(TZ_REGIONS.map((r) => [r, num(`region:${r}`)])),
    zones: Object.fromEntries(ZONE_IDS.map((id) => [id, { enabled: formData.get(`zone:${id}:enabled`) === "on", fee: num(`zone:${id}:fee`) || "0" }])),
  };
  const parsed = shippingSchema.safeParse(candidate);
  if (!parsed.success) return { error: "Prices must be whole numbers in TZS (no decimals). Check: " + parsed.error.issues.map((i) => i.path.join(" ")).join(", ") };
  await db().setContent(SHIPPING_KEY, normalizeShipping(parsed.data));
  revalidatePath("/", "layout");
  return { ok: true, message: "Shipping prices saved — checkout uses them immediately." };
}

export async function saveHeroModeAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const mode = formData.get("mode");
  if (!isHeroMode(mode)) return { error: "Choose 3D animation or Video." };
  await db().setContent(HERO_MODE_KEY, { mode });
  revalidatePath("/", "layout");
  return { ok: true, message: mode === "video" ? "Home page now shows the video." : "Home page now shows the 3D animation." };
}

/* -------------------------------- products -------------------------------- */

const ART_KEYS = ["cashew", "coffee", "avocado", "spices", "tea", "vanilla", "dried-mango", "honey", "generic"] as const satisfies readonly ProductArtKey[];

const variantSchema = z.object({
  id: z.string().min(1).max(64),
  label: z.string().trim().min(1, "Variant label required").max(60),
  weight_grams: z.coerce.number().int().min(0).max(1_000_000).nullable().catch(null),
  price: z.coerce.number().int("Price must be whole shillings").min(0).max(100_000_000),
  stock: z.coerce.number().int().min(0).max(1_000_000),
  sku: z.string().trim().max(60).nullable().transform((v) => v || null),
});

const productSchema = z.object({
  id: z.string().max(64).optional(),
  name: z.string().trim().min(2).max(120),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug: lowercase letters, numbers and dashes"),
  short_description: z.string().trim().max(240),
  description: z.string().trim().max(5000),
  category_id: z.string().max(64).nullable().transform((v) => v || null),
  origin: z.string().trim().max(120).nullable().transform((v) => v || null),
  badge: z.string().trim().max(30).nullable().transform((v) => v || null),
  art: z.enum(ART_KEYS),
  featured: z.boolean(),
  active: z.boolean(),
  variants: z.array(variantSchema).min(1, "Add at least one size / variant").max(20),
});

export async function saveProductAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  let variants: unknown = [];
  try {
    variants = JSON.parse(String(formData.get("variants") ?? "[]"));
  } catch {
    return { error: "Invalid variants" };
  }
  const parsed = productSchema.safeParse({
    id: formData.get("id") || undefined,
    name: formData.get("name"),
    slug: formData.get("slug"),
    short_description: formData.get("short_description") ?? "",
    description: formData.get("description") ?? "",
    category_id: formData.get("category_id") || null,
    origin: formData.get("origin") || null,
    badge: formData.get("badge") || null,
    art: formData.get("art") || "generic",
    featured: formData.get("featured") === "on",
    active: formData.get("active") === "on",
    variants,
  });
  if (!parsed.success) return { error: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join(" · ") };
  const { variants: vs, ...p } = parsed.data;
  const id = p.id || randomUUID();
  const existing = await db().getProductBySlug(p.slug, true);
  if (existing && existing.id !== id) return { error: "Another product already uses this slug." };
  const current = p.id ? await db().getProductById(p.id) : null;
  try {
    await db().saveProduct(
      { ...p, id, created_at: current?.created_at },
      vs.map((v, i) => ({ ...v, id: v.id.startsWith("new-") ? randomUUID() : v.id, product_id: id, sort: i })),
    );
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath("/", "layout");
  if (!p.id) redirect(`/admin/products/${id}?created=1`);
  return { ok: true, message: "Product saved." };
}

export async function deleteProductAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (id) await db().deleteProduct(id);
  revalidatePath("/", "layout");
  redirect("/admin/products");
}

const IMAGE_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" };

export async function uploadProductImageAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const productId = String(formData.get("productId") ?? "");
  const file = formData.get("file");
  const alt = String(formData.get("alt") ?? "").slice(0, 160);
  if (!productId || !(file instanceof File) || file.size === 0) return { error: "Choose an image to upload." };
  const ext = IMAGE_TYPES[file.type];
  if (!ext) return { error: "Use a JPG, PNG, WebP or AVIF image." };
  if (file.size > 5 * 1024 * 1024) return { error: "Images must be under 5 MB." };
  const product = await db().getProductById(productId);
  if (!product) return { error: "Product not found." };
  try {
    const url = await db().uploadFile(`products/${productId}/${randomUUID()}.${ext}`, file);
    await db().addProductImage({ product_id: productId, url, alt: alt || product.name, sort: product.images.length });
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "Image uploaded." };
}

export async function deleteProductImageAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("imageId") ?? "");
  if (id) await db().removeProductImage(id);
  revalidatePath("/", "layout");
}

/* ------------------------------- inquiries -------------------------------- */

export async function updateInquiryStatusAction(formData: FormData) {
  await requireAdmin();
  const parsed = z.object({ id: z.string().min(1), status: z.enum(["new", "in_progress", "closed"]) }).safeParse(Object.fromEntries(formData));
  if (parsed.success) await db().updateInquiryStatus(parsed.data.id, parsed.data.status);
  revalidatePath("/admin/inquiries");
}

/* -------------------------------- partners -------------------------------- */

const partnerSchema = z.object({
  id: z.string().max(64).optional(),
  name: z.string().trim().min(2).max(120),
  website: z
    .union([z.string().trim().url(), z.literal("")])
    .optional()
    .transform((v) => v || null),
  description: z
    .string()
    .trim()
    .max(240)
    .optional()
    .transform((v) => v || null),
  sort: z.coerce.number().int().min(0).max(999),
  active: z.boolean(),
});

export async function savePartnerAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = partnerSchema.safeParse({
    id: formData.get("id") || undefined,
    name: formData.get("name"),
    website: formData.get("website") ?? "",
    description: formData.get("description") ?? "",
    sort: formData.get("sort") ?? 0,
    active: formData.get("active") === "on",
  });
  if (!parsed.success) return { error: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join(" · ") };
  const id = parsed.data.id || randomUUID();
  const existing = (await db().listPartners(true)).find((p) => p.id === id);
  let logo_url = existing?.logo_url ?? null;
  const file = formData.get("logo");
  if (file instanceof File && file.size > 0) {
    const ext = IMAGE_TYPES[file.type] ?? (file.type === "image/svg+xml" ? "svg" : null);
    if (!ext) return { error: "Logo must be JPG, PNG, WebP, AVIF or SVG." };
    if (file.size > 2 * 1024 * 1024) return { error: "Logo must be under 2 MB." };
    logo_url = await db().uploadFile(`partners/${id}.${ext}`, file);
  }
  await db().savePartner({ ...parsed.data, id, logo_url });
  revalidatePath("/", "layout");
  return { ok: true, message: "Partner saved." };
}

export async function deletePartnerAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (id) await db().deletePartner(id);
  revalidatePath("/", "layout");
}

/* --------------------------------- content -------------------------------- */

const contentSchemas = {
  hero: z.object({
    eyebrow: z.string().max(80),
    title: z.string().min(2).max(80),
    subtitle: z.string().max(240),
    primaryCta: z.string().max(40),
    secondaryCta: z.string().max(40),
  }),
  stats: z.array(z.object({ value: z.string().max(20), label: z.string().max(60) })).min(1).max(6),
  cta: z.object({ title: z.string().max(160), body: z.string().max(300) }),
  story: z
    .array(z.object({ key: z.string(), label: z.string().max(20), title: z.string().max(80), body: z.string().max(200) }))
    .length(5),
  pillars: z
    .array(
      z.object({
        key: z.string(),
        title: z.string().max(60),
        lead: z.string().max(300),
        points: z.array(z.object({ title: z.string().max(60), body: z.string().max(300) })).min(1).max(6),
      }),
    )
    .min(1)
    .max(4),
  testimonials: z.array(z.object({ quote: z.string().max(400), name: z.string().max(80), org: z.string().max(120) })).max(6),
} as const;
export type ContentKey = keyof typeof contentSchemas;

export async function saveContentAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const key = String(formData.get("key")) as ContentKey;
  const schema = contentSchemas[key];
  if (!schema) return { error: "Unknown content block" };
  if (formData.get("restore") === "1") {
    await db().setContent(key, getDictionary().editable[key]);
    revalidatePath("/", "layout");
    return { ok: true, message: "Restored the default text." };
  }
  let value: unknown;
  try {
    value = JSON.parse(String(formData.get("value") ?? ""));
  } catch {
    return { error: "That isn't valid JSON — check commas and quotes." };
  }
  const parsed = schema.safeParse(value);
  if (!parsed.success) return { error: parsed.error.issues.map((i) => `${i.path.join(".") || key}: ${i.message}`).join(" · ") };
  await db().setContent(key, parsed.data);
  revalidatePath("/", "layout");
  return { ok: true, message: "Saved — the live site is updated." };
}

/* ------------------------------ admin users ------------------------------- */

/** Grant a Supabase user admin/staff access by email (Supabase mode only). */
export async function grantRoleAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const me = await requireAdmin();
  if (me.mode !== "supabase" || me.role !== "admin") return { error: "Only admins can manage roles (Supabase mode)." };
  const parsed = z.object({ email: z.string().email(), role: z.enum(["admin", "staff"]) }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Enter a valid email." };
  const admin = supabaseAdmin();
  const { data } = await admin.auth.admin.listUsers({ perPage: 1000 });
  const user = data.users.find((u) => u.email?.toLowerCase() === parsed.data.email.toLowerCase());
  if (!user) return { error: "No user with that email. Invite them from Supabase → Authentication first." };
  const { error } = await admin.from("user_roles").upsert({ user_id: user.id, role: parsed.data.role });
  if (error) return { error: error.message };
  return { ok: true, message: `${parsed.data.email} is now ${parsed.data.role}.` };
}
