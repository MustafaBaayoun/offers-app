"use client";

import { useState, useTransition } from "react";
import type { Strings } from "@/lib/i18n";
import { authenticate, type AuthView } from "../actions";

export function LoginForm({ t }: { t: Strings }) {
  const [view, setView] = useState<AuthView>({ step: "login", email: "" });
  const [email, setEmail] = useState("");
  const [busy, startTransition] = useTransition();
  const { step } = view;
  const show = (next: AuthView["step"]) => setView({ step: next, email });
  const label = { login: t.login, signup: t.signup, confirm: t.confirmEmail, forgot: t.sendCode, reset: t.savePassword }[step];
  const byCode = step === "confirm" || step === "reset";

  return (
    <form className="card narrow stack" action={(form) => startTransition(async () => {
      const next = await authenticate(form);
      if (next) setView(next);
    })}>
      <h1>{step === "forgot" ? t.forgot : label}</h1>
      <input type="hidden" name="step" value={step} />
      {byCode ? (
        <>
          <p>{t.checkEmail} <bdi><strong>{view.email}</strong></bdi></p>
          <input type="hidden" name="email" value={view.email} />
          <label>
            {t.code6}
            <input key={step} name="code" className="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6,10}" dir="ltr" required />
          </label>
        </>
      ) : (
        <label>
          {t.email}
          <input name="email" type="email" autoComplete="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
      )}
      {(step === "login" || step === "signup" || step === "reset") && (
        <label>
          {step === "reset" ? t.newPassword : t.password}
          <input name="password" type="password" dir="ltr" required minLength={step === "login" ? undefined : 8}
            autoComplete={step === "login" ? "current-password" : "new-password"} />
        </label>
      )}
      {view.error && <p className="error" role="alert">{view.error}</p>}
      {view.notice && <p role="status">{view.notice}</p>}
      <button disabled={busy}>{label}</button>
      {byCode && (
        <>
          <button className="quiet" name="intent" value="resend" formNoValidate disabled={busy}>{t.resend}</button>
          <p className="muted">{t.codeHelp}</p>
        </>
      )}
      {step === "login" && <button type="button" className="plain" onClick={() => show("signup")}>{t.noAccount}</button>}
      {step === "login" && <button type="button" className="plain" onClick={() => show("forgot")}>{t.forgot}</button>}
      {step !== "login" && (
        <button type="button" className="plain" onClick={() => show("login")}>{step === "signup" ? t.haveAccount : t.backToLogin}</button>
      )}
    </form>
  );
}
