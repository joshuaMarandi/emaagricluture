"use client";

import { useActionState, useState } from "react";
import { saveContentAction } from "@/app/admin/actions";
import { Card, FormMessage, SubmitButton } from "./ui";

/**
 * Edits one content block. Simple flat objects (hero, cta) get labelled
 * fields; lists (stats, pillars, story, testimonials) use a validated JSON
 * editor so their structure stays intact.
 */
export function ContentEditor({ blockKey, title, help, value }: { blockKey: string; title: string; help: string; value: unknown }) {
  const [state, action] = useActionState(saveContentAction, undefined);
  const flat = value && typeof value === "object" && !Array.isArray(value) && Object.values(value).every((v) => typeof v === "string");
  const [fields, setFields] = useState<Record<string, string>>(flat ? (value as Record<string, string>) : {});
  const [json, setJson] = useState(JSON.stringify(value, null, 2));

  return (
    <Card title={title}>
      <p className="-mt-2 mb-4 text-sm text-muted">{help}</p>
      <form action={action} className="space-y-3">
        <input type="hidden" name="key" value={blockKey} />
        {flat ? (
          <>
            <input type="hidden" name="value" value={JSON.stringify(fields)} />
            <div className="grid gap-3 sm:grid-cols-2">
              {Object.keys(fields).map((k) => (
                <div key={k} className={fields[k].length > 60 ? "sm:col-span-2" : ""}>
                  <label className="label capitalize" htmlFor={`${blockKey}-${k}`}>
                    {k.replace(/([A-Z])/g, " $1")}
                  </label>
                  {fields[k].length > 60 ? (
                    <textarea id={`${blockKey}-${k}`} rows={2} className="field" value={fields[k]} onChange={(e) => setFields({ ...fields, [k]: e.target.value })} />
                  ) : (
                    <input id={`${blockKey}-${k}`} className="field" value={fields[k]} onChange={(e) => setFields({ ...fields, [k]: e.target.value })} />
                  )}
                </div>
              ))}
            </div>
          </>
        ) : (
          <>
            <label className="sr-only" htmlFor={`${blockKey}-json`}>
              {title} JSON
            </label>
            <textarea
              id={`${blockKey}-json`}
              name="value"
              rows={Math.min(24, json.split("\n").length + 1)}
              spellCheck={false}
              className="field font-mono text-xs leading-relaxed"
              value={json}
              onChange={(e) => setJson(e.target.value)}
            />
          </>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <SubmitButton>Save</SubmitButton>
          <SubmitButton variant="ghost" name="restore" value="1">
            Restore default
          </SubmitButton>
          <FormMessage state={state} />
        </div>
      </form>
    </Card>
  );
}
