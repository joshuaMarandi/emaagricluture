"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { cn } from "@/lib/format";
import { useI18n } from "@/components/i18n/I18nProvider";

type Option = string | { value: string; label: string };

export type Field =
  | { name: string; label: string; type?: "text" | "email" | "tel" | "number"; required?: boolean; placeholder?: string; autoComplete?: string; span?: 1 | 2 }
  | { name: string; label: string; type: "textarea"; required?: boolean; placeholder?: string; rows?: number; span?: 1 | 2 }
  | { name: string; label: string; type: "select"; options: readonly Option[]; required?: boolean; span?: 1 | 2; placeholder?: string }
  | { name: string; label: string; type: "radio"; options: readonly { value: string; label: string }[]; required?: boolean; span?: 1 | 2 };

/**
 * Accessible, validated lead form. Posts JSON to /api/forms/{kind}; the server
 * re-validates with zod and returns per-field errors. Includes a honeypot.
 */
export function LeadForm({
  kind,
  fields,
  submitLabel,
  successTitle,
  successBody,
  initial = {},
}: {
  kind: "contact" | "wholesale" | "partner" | "education";
  fields: Field[];
  submitLabel?: string;
  successTitle?: string;
  successBody?: string;
  initial?: Record<string, string>;
}) {
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const { lang, t } = useI18n();
  // server validation messages are English; other languages get a translated generic hint
  const localise = (errs: Record<string, string>) =>
    lang === "en" ? errs : Object.fromEntries(Object.keys(errs).map((k) => [k, t.common.fieldError]));

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setState("sending");
    setError(null);
    setFieldErrors({});
    const fd = new FormData(e.currentTarget);
    const body: Record<string, string> = {};
    fd.forEach((v, k) => {
      if (typeof v === "string" && v !== "") body[k] = v;
    });
    try {
      const res = await fetch(`/api/forms/${kind}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFieldErrors(localise(json.fields ?? {}));
        setError(lang === "en" ? (json.error ?? t.common.genericError) : t.common.genericError);
        setState("idle");
        const first = Object.keys(json.fields ?? {})[0];
        if (first) document.getElementById(`${kind}-${first}`)?.focus();
        return;
      }
      setState("done");
    } catch {
      setError(t.common.networkError);
      setState("idle");
    }
  }

  if (state === "done") {
    return (
      <div className="card-soft p-8 text-center" role="status">
        <CheckCircle2 className="mx-auto size-12 text-leaf" aria-hidden />
        <h3 className="display mt-4 text-3xl">{successTitle ?? t.forms.successTitle}</h3>
        <p className="mt-3 text-muted">{successBody ?? t.forms.successBody}</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5 sm:grid-cols-2">
      {/* honeypot */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden" dir="ltr">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {fields.map((f) => {
        const id = `${kind}-${f.name}`;
        const err = fieldErrors[f.name];
        const common = {
          id,
          name: f.name,
          required: f.required,
          "aria-invalid": err ? true : undefined,
          "aria-describedby": err ? `${id}-err` : undefined,
          defaultValue: initial[f.name],
        };
        return (
          <div key={f.name} className={cn(f.span === 2 || f.type === "textarea" || f.type === "radio" ? "sm:col-span-2" : "")}>
            {f.type === "radio" ? (
              <fieldset>
                <legend className="label">
                  {f.label}
                  {f.required && <span className="text-gold"> *</span>}
                </legend>
                <div className="flex flex-wrap gap-2">
                  {f.options.map((o, i) => (
                    <label key={o.value} className="cursor-pointer rounded-full border border-line bg-white px-4 py-2 text-sm has-[:checked]:border-forest has-[:checked]:bg-forest has-[:checked]:text-white has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-gold">
                      <input type="radio" name={f.name} value={o.value} defaultChecked={initial[f.name] ? initial[f.name] === o.value : i === 0} className="sr-only" />
                      {o.label}
                    </label>
                  ))}
                </div>
              </fieldset>
            ) : (
              <>
                <label htmlFor={id} className="label">
                  {f.label}
                  {f.required && <span className="text-gold"> *</span>}
                </label>
                {f.type === "textarea" ? (
                  <textarea {...common} rows={f.rows ?? 5} placeholder={f.placeholder} className={cn("field resize-y", err && "!border-red-600")} />
                ) : f.type === "select" ? (
                  <select {...common} className={cn("field", err && "!border-red-600")} defaultValue={initial[f.name] ?? ""}>
                    <option value="" disabled>
                      {f.placeholder ?? t.common.select}
                    </option>
                    {f.options.map((o) => {
                      const { value, label } = typeof o === "string" ? { value: o, label: o } : o;
                      return (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      );
                    })}
                  </select>
                ) : (
                  <input
                    {...common}
                    type={f.type ?? "text"}
                    placeholder={f.placeholder}
                    autoComplete={"autoComplete" in f ? f.autoComplete : undefined}
                    className={cn("field", err && "!border-red-600")}
                  />
                )}
              </>
            )}
            {err && (
              <p id={`${id}-err`} className="mt-1.5 text-sm text-red-700">
                {err}
              </p>
            )}
          </div>
        );
      })}
      <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center">
        <button type="submit" disabled={state === "sending"} className="btn btn-primary disabled:opacity-60">
          {state === "sending" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Send className="size-4" aria-hidden />}
          {state === "sending" ? t.forms.sending : (submitLabel ?? t.forms.send)}
        </button>
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
      </div>
    </form>
  );
}
