"use client";

import { useActionState, useState } from "react";
import type { Strings } from "@/lib/i18n";
import { authenticate } from "../actions";

export function LoginForm({ t }: { t: Strings }) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [state, action, busy] = useActionState(authenticate, null);
  return (
    <form action={action} className="card narrow stack">
      <h1>{mode === "login" ? t.login : t.signup}</h1>
      <input type="hidden" name="mode" value={mode} />
      <label>{t.email}<input name="email" type="email" autoComplete="email" dir="ltr" required /></label>
      <label>
        {t.password}
        <input name="password" type="password" dir="ltr" required
          autoComplete={mode === "login" ? "current-password" : "new-password"} />
      </label>
      {state?.error && <p className="error" role="alert">{state.error}</p>}
      {state?.notice && <p role="status">{state.notice}</p>}
      <button disabled={busy}>{mode === "login" ? t.login : t.signup}</button>
      <button type="button" className="plain" onClick={() => setMode(mode === "login" ? "signup" : "login")}>
        {mode === "login" ? t.noAccount : t.haveAccount}
      </button>
    </form>
  );
}
