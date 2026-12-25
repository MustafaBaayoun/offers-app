"use client";

import { useActionState } from "react";
import { confirmPlan } from "../actions";

export function ConfirmButton({ id, label }: { id: string; label: string }) {
  const [state, action, busy] = useActionState(confirmPlan.bind(null, id), null);
  return (
    <form action={action}>
      <button className="plain" disabled={busy}>{label}</button>
      {state?.error && <p className="error" role="alert">{state.error}</p>}
    </form>
  );
}
