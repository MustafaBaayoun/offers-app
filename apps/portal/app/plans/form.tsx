"use client";

import { money, type Lang } from "@offers/shared";
import { useActionState } from "react";
import type { Strings } from "@/lib/i18n";
import { planName, type Plan } from "@/lib/plan-names";
import { requestPlan } from "../actions";

export type PlanRow = { plan: Plan; price_usd: number; live_offers: number | null };

export function PlansForm({ t, lang, plans, current, requested, phone }: {
  t: Strings; lang: Lang; plans: PlanRow[]; current?: Plan; requested?: Plan; phone: string;
}) {
  const [state, action, busy] = useActionState(requestPlan, null);
  return (
    <form action={action} className="stack">
      <label className="phone">
        {t.planPhone}
        <input name="phone" type="tel" dir="ltr" defaultValue={phone} minLength={6} maxLength={30} required />
      </label>
      {state?.error && <p className="error" role="alert">{state.error}</p>}
      <div className="plans">
        {plans.map(({ plan, price_usd, live_offers }) => (
          <section key={plan} className="card" aria-label={planName[plan]}>
            <h2>{planName[plan]}</h2>
            <p className="price"><b><bdi>{money(Number(price_usd), "USD", lang)}</bdi></b> {t.perMonth}</p>
            <ul>
              <li>{live_offers === null ? t.unlimited : `${t.liveOffers}: ${live_offers}`}</li>
              <li>{t.totals}</li>
              {plan !== "starter" && <li>{t.trends}</li>}
              {plan === "pro" && <li>{t.csv}</li>}
            </ul>
            <button name="plan" value={plan} disabled={busy || plan === requested}>
              {plan === requested ? t.requested : plan === current ? t.renewPlan : t.choosePlan}
            </button>
          </section>
        ))}
      </div>
    </form>
  );
}
