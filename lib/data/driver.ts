import type {
  Category,
  EducationSignup,
  Inquiry,
  InquiryKind,
  Order,
  OrderItem,
  OrderStatus,
  OrderWithItems,
  Partner,
  Payment,
  PaymentStatus,
  Product,
  ProductImage,
  ProductVariant,
  ProductWithDetails,
} from "./types";

export type ProductFilter = {
  category?: string; // category slug
  q?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: "featured" | "price-asc" | "price-desc" | "newest";
  includeInactive?: boolean;
};

export type NewOrder = Omit<Order, "id" | "created_at" | "updated_at" | "customer_id"> & {
  items: Array<Omit<OrderItem, "id" | "order_id">>;
  customer: { name: string; phone: string; email: string | null; region: string; address: string };
};

export type Stats = {
  revenuePaid: number;
  ordersByStatus: Record<string, number>;
  ordersLast30: number;
  topProducts: Array<{ name: string; quantity: number; revenue: number }>;
  newInquiries: number;
  signups: number;
  lowStock: Array<{ product: string; variant: string; stock: number }>;
};

/** Storage-agnostic data API. Implemented by the Supabase driver and the local JSON driver. */
export interface DataDriver {
  readonly name: "supabase" | "local";

  // catalogue
  listCategories(): Promise<Category[]>;
  listProducts(filter?: ProductFilter): Promise<ProductWithDetails[]>;
  getProductBySlug(slug: string, includeInactive?: boolean): Promise<ProductWithDetails | null>;
  getProductById(id: string): Promise<ProductWithDetails | null>;
  getVariants(ids: string[]): Promise<Array<ProductVariant & { product: Product }>>;

  // catalogue admin
  saveProduct(product: Omit<Product, "created_at"> & { created_at?: string }, variants: ProductVariant[]): Promise<void>;
  deleteProduct(id: string): Promise<void>;
  addProductImage(image: Omit<ProductImage, "id">): Promise<void>;
  removeProductImage(id: string): Promise<void>;
  uploadFile(path: string, file: File): Promise<string>; // returns public URL

  // orders + payments
  createOrder(order: NewOrder): Promise<Order>;
  getOrderByNumber(number: string): Promise<OrderWithItems | null>;
  getOrderById(id: string): Promise<OrderWithItems | null>;
  listOrders(filter?: { status?: OrderStatus; q?: string; limit?: number }): Promise<Order[]>;
  updateOrderStatus(orderId: string, status: OrderStatus): Promise<void>;
  /** Decrements stock for a paid order. Must be idempotent per order. */
  commitStock(orderId: string): Promise<void>;
  createPayment(p: Omit<Payment, "id" | "created_at" | "updated_at">): Promise<Payment>;
  getPaymentByReference(provider: string, reference: string): Promise<Payment | null>;
  updatePayment(id: string, patch: { status: PaymentStatus; raw?: unknown; reference?: string }): Promise<void>;
  listPaymentsForOrder(orderId: string): Promise<Payment[]>;

  // leads
  createInquiry(i: Omit<Inquiry, "id" | "created_at" | "status">): Promise<void>;
  listInquiries(kind?: InquiryKind): Promise<Inquiry[]>;
  updateInquiryStatus(id: string, status: Inquiry["status"]): Promise<void>;
  createSignup(s: Omit<EducationSignup, "id" | "created_at">): Promise<void>;
  listSignups(): Promise<EducationSignup[]>;

  // partners
  listPartners(includeInactive?: boolean): Promise<Partner[]>;
  savePartner(p: Partner): Promise<void>;
  deletePartner(id: string): Promise<void>;

  // site content
  getContent(): Promise<Record<string, unknown>>;
  setContent(key: string, value: unknown): Promise<void>;

  stats(): Promise<Stats>;
}
