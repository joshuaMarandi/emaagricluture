import { db } from "@/lib/data";
import { Card } from "@/components/admin/ui";
import { PartnerForm } from "@/components/admin/PartnerForm";
import { deletePartnerAction } from "@/app/admin/actions";

export const metadata = { title: "Partners" };

export default async function PartnersAdmin() {
  const partners = await db().listPartners(true);
  return (
    <div className="space-y-6">
      <h1 className="font-display text-4xl text-forest-deep">Partners</h1>
      <Card title="Add a partner">
        <PartnerForm />
      </Card>
      <div className="space-y-4">
        {partners.map((p) => (
          <Card key={p.id}>
            <PartnerForm partner={p} />
            <form action={deletePartnerAction} className="mt-3 border-t border-line pt-3">
              <input type="hidden" name="id" value={p.id} />
              <button className="text-sm font-medium text-red-700 hover:underline">Delete {p.name}</button>
            </form>
          </Card>
        ))}
      </div>
    </div>
  );
}
