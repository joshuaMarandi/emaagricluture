"use client";

import { useActionState } from "react";
import { Box, Film } from "lucide-react";
import { saveHeroModeAction } from "@/app/admin/actions";
import type { HeroMode } from "@/lib/hero-mode";
import { FormMessage, SubmitButton } from "./ui";

const OPTIONS: Array<{ value: HeroMode; title: string; body: string; Icon: typeof Box }> = [
  {
    value: "3d",
    title: "3D animation",
    body: "Interactive 3D farm story. Needs a moment to load; weak phones see still pictures instead.",
    Icon: Box,
  },
  {
    value: "video",
    title: "Video",
    body: "The filmed story (farm → harvest → pack-house → export → partners), played as visitors scroll. Loads faster and works on every phone.",
    Icon: Film,
  },
];

/** Admin → Settings → Home page hero: switch between the 3D story and the video. */
export function HeroModeForm({ mode }: { mode: HeroMode }) {
  const [state, action] = useActionState(saveHeroModeAction, undefined);
  return (
    <form action={action} className="space-y-4">
      <fieldset className="grid gap-3 sm:grid-cols-2">
        <legend className="sr-only">Home page hero</legend>
        {OPTIONS.map(({ value, title, body, Icon }) => (
          <label
            key={value}
            className="flex cursor-pointer gap-3 rounded-xl border border-line p-4 transition-colors has-[:checked]:border-forest has-[:checked]:bg-leaf-100/50"
          >
            <input type="radio" name="mode" value={value} defaultChecked={mode === value} className="mt-1 size-4 accent-[#2f7d1c]" />
            <span>
              <span className="flex items-center gap-2 font-semibold text-forest-deep">
                <Icon className="size-4" aria-hidden /> {title}
              </span>
              <span className="mt-1 block text-sm leading-relaxed text-muted">{body}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton>Save</SubmitButton>
        <FormMessage state={state} />
      </div>
      <p className="text-xs text-muted">Visitors see the change within a few minutes (pages are cached for up to 5 minutes).</p>
    </form>
  );
}
