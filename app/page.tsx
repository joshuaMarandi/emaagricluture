import { HeroStory } from "@/components/sections/HeroStory";
import { getDictionary } from "@/lib/i18n";

export default function Home() {
  const c = getDictionary().editable;
  return (
    <>
      <HeroStory hero={c.hero} story={c.story} />
      <div id="after-story" tabIndex={-1} className="relative z-10 -mt-[100svh] min-h-screen rounded-t-[2.5rem] bg-cream p-20 shadow-[0_-30px_60px_-30px_rgba(36,56,18,0.25)]">
        <h2 className="display text-5xl">Sections coming next</h2>
      </div>
    </>
  );
}
