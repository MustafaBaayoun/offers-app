"use client";

import { periodLabel, periods, type Lang } from "@offers/shared";
import { useActionState } from "react";
import type { Strings } from "@/lib/i18n";
import { createOffer } from "../actions";

export function OfferForm({ t, lang }: { t: Strings; lang: Lang }) {
  const [state, action, busy] = useActionState(createOffer, null);
  return (
    <form action={action} className="card stack">
      <div className="pair">
        <label>{t.titleEn}<input name="title_en" maxLength={100} dir="ltr" /></label>
        <label>{t.titleAr}<input name="title_ar" maxLength={100} dir="rtl" /></label>
      </div>
      <div className="pair">
        <label>{t.percent}<input name="percent" type="number" min={1} max={100} required /></label>
        <label>
          {t.period}
          <select name="period">
            {periods.map((p) => <option key={p} value={p}>{periodLabel[lang][p]}</option>)}
          </select>
        </label>
        <label>{t.ends}<input name="ends" type="date" required /></label>
        <label>{t.limit}<input name="limit" type="number" min={1} max={1000000} /></label>
        <label>{t.pointsPrice}<input name="points" type="number" min={0} max={1000000} defaultValue={0} required /></label>
      </div>
      <p className="muted">{t.pointsHelp}</p>
      {state?.error && <p className="error" role="alert">{state.error}</p>}
      <div className="buttons">
        <button disabled={busy}>{t.publish}</button>
        <button name="intent" value="draft" className="quiet" disabled={busy}>{t.saveDraft}</button>
      </div>
    </form>
  );
}
