"use client";

import { useActionState } from "react";
import { loginAction } from "@/app/admin/actions";
import { FormMessage, SubmitButton } from "./ui";

export function LoginForm({ local }: { local: boolean }) {
  const [state, action] = useActionState(loginAction, undefined);
  return (
    <form action={action} className="mt-6 space-y-4">
      <div>
        <label htmlFor="email" className="label">
          Email
        </label>
        <input id="email" name="email" type="email" autoComplete="username" required={!local} className="field" placeholder={local ? "optional in dev mode" : "you@emaagriculture.co.tz"} />
      </div>
      <div>
        <label htmlFor="password" className="label">
          Password
        </label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="field" />
      </div>
      <FormMessage state={state} />
      <SubmitButton className="w-full">Sign in</SubmitButton>
    </form>
  );
}
