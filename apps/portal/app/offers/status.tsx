"use client";

import { useActionState } from "react";
import { setOfferStatus } from "../actions";

export function StatusButton({ id, next, label }: { id: string; next: "live" | "paused"; label: string }) {
  const [state, action, busy] = useActionState(setOfferStatus.bind(null, id, next), null);
  return (
    <form action={action}>
      <button className="plain" disabled={busy}>{label}</button>
      {state?.error && <p className="error" role="alert">{state.error}</p>}
    </form>
  );
}
