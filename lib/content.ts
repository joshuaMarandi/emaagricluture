import "server-only";
import { getDictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";
import type { EditableContent } from "@/content/en";
import { getContentOverrides } from "@/lib/data";

/**
 * Site content = dictionary defaults, overridden per key by rows in the
 * `site_content` table (edited from /admin/content). Admin edits are written
 * in English, so they only replace the English copy.
 */
export async function getSiteContent(lang: Locale = "en"): Promise<EditableContent> {
  const defaults = getDictionary(lang).editable;
  if (lang !== "en") return defaults;
  try {
    const overrides = await getContentOverrides();
    return { ...defaults, ...(overrides as Partial<EditableContent>) };
  } catch {
    return defaults;
  }
}
