"use client";

import { useActionState } from "react";
import { grantRoleAction } from "@/app/admin/actions";
import { FormMessage, SubmitButton } from "./ui";

export function RoleForm() {
  const [state, action] = useActionState(grantRoleAction, undefined);
  return (
    <form action={action} className="space-y-3">
      <p className="text-sm text-muted">Invite the person from Supabase → Authentication → Users, then give them a role here.</p>
      <div className="flex flex-wrap gap-2">
        <label className="sr-only" htmlFor="role-email">
          Email
        </label>
        <input id="role-email" name="email" type="email" required placeholder="colleague@emaagriculture.co.tz" className="field !min-h-10 max-w-xs !py-2" />
        <label className="sr-only" htmlFor="role-role">
          Role
        </label>
        <select id="role-role" name="role" className="field !min-h-10 w-32 !py-2">
          <option value="staff">Staff</option>
          <option value="admin">Admin</option>
        </select>
        <SubmitButton>Grant access</SubmitButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}
