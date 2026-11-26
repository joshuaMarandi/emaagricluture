import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/data";
import { ProductEditor } from "@/components/admin/ProductEditor";
import { ImageManager } from "@/components/admin/ImageManager";
import { Card } from "@/components/admin/ui";
import { deleteProductAction } from "@/app/admin/actions";

export const metadata = { title: "Edit product" };

export default async function EditProduct({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const [product, categories] = await Promise.all([db().getProductById(id), db().listCategories()]);
  if (!product) notFound();
  return (
    <div className="space-y-6">
      <Link href="/admin/products" className="text-sm text-muted hover:text-forest-deep">
        ← Products
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-4xl text-forest-deep">{product.name}</h1>
        <Link href={`/shop/${product.slug}`} target="_blank" className="text-sm font-semibold text-forest">
          View in shop ↗
        </Link>
      </div>
      {sp.created && <p className="rounded-xl bg-leaf-50 px-4 py-2 text-sm text-forest-deep">Product created. Add photos below.</p>}
      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <ProductEditor categories={categories} product={product} />
        <div className="space-y-6">
          <ImageManager product={product} />
          <Card title="Danger zone">
            <form action={deleteProductAction}>
              <input type="hidden" name="id" value={product.id} />
              <p className="text-sm text-muted">Deleting removes the product and its variants. Past orders keep their line items. To hide it temporarily, untick “Active” instead.</p>
              <button className="btn mt-3 !min-h-10 border border-red-200 bg-red-50 !px-4 text-sm text-red-700 hover:bg-red-100">Delete product</button>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
