"use client";

import { defaultUses, periodLabel, periods, type Lang, type Period } from "@offers/shared";
import Link from "next/link";
import { startTransition, useActionState, useRef } from "react";
import type { Strings } from "@/lib/i18n";
import { saveOffer, type FormState } from "../actions";

type Offer = {
  id: string; title_en: string; title_ar: string; percent_off: number; points_price: number;
  period: Period; last_day: string; max_claims: number;
};

// Adds an offer, or edits the given one and then goes back to the list.
export function OfferForm({ t, lang, businessId, today, offer, backTo }: {
  t: Strings; lang: Lang; businessId: string; today: string; offer?: Offer; backTo?: string;
}) {
  const form = useRef<HTMLFormElement>(null);
  const [state, action, busy] = useActionState(async (_: FormState, data: FormData) => {
    const result = await saveOffer(businessId, offer?.id ?? null, backTo ?? null, data);
    if (!result?.error) form.current?.reset();
    return result;
  }, null);
  return (
    // Submitted by hand, because a form action would clear the fields when saving fails.
    <form ref={form} className="card stack" onSubmit={(e) => {
      e.preventDefault();
      const data = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
      startTransition(() => action(data));
    }}>
      <div className="pair">
        <label>{t.titleEn}<input name="title_en" maxLength={100} dir="ltr" defaultValue={offer?.title_en} /></label>
        <label>{t.titleAr}<input name="title_ar" maxLength={100} dir="rtl" defaultValue={offer?.title_ar} /></label>
      </div>
      <div className="pair">
        <label>{t.percent}<input name="percent" type="number" min={1} max={100} required defaultValue={offer?.percent_off} /></label>
        <label>{t.ends}<input name="ends" type="date" min={today} required defaultValue={offer?.last_day} /></label>
        <label>{t.limit}<input name="limit" type="number" min={1} max={1000000} required defaultValue={offer?.max_claims ?? defaultUses} /></label>
        <label>{t.pointsPrice}<input name="points" type="number" min={0} max={1000000} defaultValue={offer?.points_price ?? 0} required /></label>
      </div>
      <label>
        {t.period}
        <select name="period" defaultValue={offer?.period ?? "seasonal"}>
          {periods.map((p) => <option key={p} value={p}>{periodLabel[lang][p]}</option>)}
        </select>
      </label>
      <p className="muted">{t.limitHelp} {t.pointsHelp} {offer && t.editHelp}</p>
      {state?.error && <p className="error" role="alert">{state.error}</p>}
      <div className="buttons">
        {offer ? (
          <>
            <button disabled={busy}>{t.save}</button>
            <Link href={backTo!}>{t.cancel}</Link>
          </>
        ) : (
          <>
            <button disabled={busy}>{t.publish}</button>
            <button name="intent" value="draft" className="quiet" disabled={busy}>{t.saveDraft}</button>
          </>
        )}
      </div>
    </form>
  );
}
