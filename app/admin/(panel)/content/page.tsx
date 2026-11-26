import { getSiteContent } from "@/lib/content";
import { ContentEditor } from "@/components/admin/ContentEditor";

export const metadata = { title: "Site content" };

const BLOCKS = [
  { key: "hero", title: "Hero (first screen)", help: "Headline, sub-line and button labels over the 3D farm." },
  { key: "stats", title: "Impact numbers", help: "The numbers strip below the story. Replace placeholders with verified figures." },
  { key: "story", title: "3D story stages", help: "Label, headline and line for each of the 5 stages (keep the order and keys)." },
  { key: "pillars", title: "Three pillars", help: "Agritech, Sustainable Agriculture and Community Education." },
  { key: "testimonials", title: "Testimonials", help: "Use real quotes with permission." },
  { key: "cta", title: "Closing call to action", help: "The final banner on the home page." },
] as const;

export default async function ContentAdmin() {
  const content = await getSiteContent();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-4xl text-forest-deep">Site content</h1>
        <p className="mt-1 text-muted">Edit the home page text. Changes go live within a few minutes.</p>
      </div>
      {BLOCKS.map((b) => (
        <ContentEditor key={b.key} blockKey={b.key} title={b.title} help={b.help} value={content[b.key]} />
      ))}
    </div>
  );
}
