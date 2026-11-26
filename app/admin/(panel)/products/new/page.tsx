import Link from "next/link";
import { db } from "@/lib/data";
import { ProductEditor } from "@/components/admin/ProductEditor";

export const metadata = { title: "New product" };

export default async function NewProduct() {
  const categories = await db().listCategories();
  return (
    <div className="space-y-6">
      <Link href="/admin/products" className="text-sm text-muted hover:text-forest-deep">
        ← Products
      </Link>
      <h1 className="font-display text-4xl text-forest-deep">New product</h1>
      <ProductEditor categories={categories} />
    </div>
  );
}
