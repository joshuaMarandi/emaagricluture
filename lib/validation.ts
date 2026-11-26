import { z } from "zod";
import { PAYMENT_METHODS } from "@/lib/data/types";
import { TZ_REGIONS } from "@/lib/delivery";

const phone = z
  .string()
  .trim()
  .min(9, "Enter a valid phone number")
  .max(20)
  .regex(/^\+?[0-9\s-]{9,20}$/, "Enter a valid phone number");
const name = z.string().trim().min(2, "Please enter your name").max(120);
const email = z.string().trim().toLowerCase().email("Enter a valid email").max(160);
const optionalEmail = z
  .union([email, z.literal("")])
  .optional()
  .transform((v) => v || null);
const text = (max: number) => z.string().trim().max(max);
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => v || null);
/** Honeypot: real users never fill this hidden field. */
const honeypot = z.string().max(0, "Spam detected").optional();

/** Tanzanian mobile number (for mobile money). */
export const tzMobile = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s-]/g, ""))
  .refine((v) => /^(\+?255|0)?[67]\d{8}$/.test(v), "Enter a Tanzanian mobile number, e.g. 0754 123 456");

export const checkoutSchema = z
  .object({
    items: z
      .array(z.object({ variantId: z.string().min(1).max(64), quantity: z.number().int().min(1).max(99) }))
      .min(1, "Your cart is empty")
      .max(50),
    customer: z.object({ name, phone, email: optionalEmail }),
    delivery: z.object({
      region: z.enum(TZ_REGIONS, { error: "Please choose a region" }),
      address: text(400).min(5, "Please enter a delivery address"),
      notes: optionalText(500),
    }),
    payment: z.object({ method: z.enum(PAYMENT_METHODS), phone: z.string().optional() }),
    website: honeypot,
  })
  .superRefine((v, ctx) => {
    if (v.payment.method !== "card") {
      const r = tzMobile.safeParse(v.payment.phone || v.customer.phone);
      if (!r.success) ctx.addIssue({ code: "custom", path: ["payment", "phone"], message: r.error.issues[0].message });
    }
  });
export type CheckoutInput = z.input<typeof checkoutSchema>;

export const contactSchema = z.object({
  name,
  email,
  phone: z.union([phone, z.literal("")]).optional(),
  subject: optionalText(160),
  message: text(4000).min(10, "Please write a little more"),
  website: honeypot,
});

export const INCOTERMS = ["EXW", "FCA", "FOB", "CFR", "CIF", "CPT", "CIP", "DAP", "DDP"] as const;
export const UNITS = ["kg", "tonnes", "containers (20ft)", "containers (40ft)", "units"] as const;
export const wholesaleSchema = z.object({
  name,
  email,
  phone: z.union([phone, z.literal("")]).optional(),
  company: text(160).min(2, "Company name is required"),
  country: text(80).min(2, "Destination country is required"),
  product: text(160).min(2, "Which product?"),
  quantity: text(80).min(1, "Approximate quantity"),
  unit: z.enum(UNITS),
  incoterms: z.enum(INCOTERMS),
  direction: z.enum(["export", "import"]),
  message: optionalText(4000),
  website: honeypot,
});

export const PARTNER_TYPES = [
  "Farmer / cooperative",
  "Buyer / importer",
  "Logistics",
  "Investor",
  "NGO / development",
  "Technology",
  "Other",
] as const;
export const partnerSchema = z.object({
  name,
  email,
  phone: z.union([phone, z.literal("")]).optional(),
  company: text(160).min(2, "Organisation is required"),
  country: optionalText(80),
  type: z.enum(PARTNER_TYPES),
  message: text(4000).min(10, "Tell us a little about the partnership"),
  website: honeypot,
});

export const PROGRAMS = [
  "Agritech basics",
  "Sustainable farming",
  "Agribusiness & market access",
  "Women in agriculture",
  "Youth farming bootcamp",
] as const;
export const AGE_GROUPS = ["15-19", "20-24", "25-35", "36+"] as const;
export const GENDERS = ["Female", "Male", "Prefer not to say"] as const;
export const educationSchema = z.object({
  name,
  phone,
  email: optionalEmail,
  region: optionalText(80),
  ageGroup: z.enum(AGE_GROUPS).optional(),
  gender: z.enum(GENDERS).optional(),
  program: z.enum(PROGRAMS),
  message: optionalText(2000),
  website: honeypot,
});

export const trackSchema = z.object({
  number: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^EMA-[A-Z0-9]{6,10}$/, "Order numbers look like EMA-7K3P9Q"),
  phone: z.string().trim().min(6, "Enter the phone number used at checkout").max(20),
});
