"use client";

import { useActionState } from "react";
import type { Strings } from "@/lib/i18n";
import { createBusiness } from "../actions";

export function StartForm({ t }: { t: Strings }) {
  const [state, action, busy] = useActionState(createBusiness, null);
  return (
    <form action={action} className="card narrow stack">
      <h1>{t.startTitle}</h1>
      <label>{t.name}<input name="name" minLength={2} maxLength={80} required /></label>
      <label>{t.category}<input name="category" minLength={2} maxLength={40} required /></label>
      <label>{t.city}<input name="city" minLength={2} maxLength={60} required /></label>
      <label>{t.phone}<input name="phone" type="tel" dir="ltr" maxLength={30} /></label>
      {state?.error && <p className="error" role="alert">{state.error}</p>}
      <button disabled={busy}>{t.save}</button>
    </form>
  );
}
