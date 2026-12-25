import { getStrings } from "@/lib/i18n";
import { planName, type Plan } from "@/lib/plan-names";
import { activePlan, dayFormat } from "@/lib/plans";
import { requireBusiness, supabase } from "@/lib/supabase";
import { cancelPlanRequest } from "../actions";
import { PlansForm, type PlanRow } from "./form";

export default async function PlansPage() {
  const business = await requireBusiness();
  const { lang, t } = await getStrings();
  const client = await supabase();
  const [current, plans, request] = await Promise.all([
    activePlan(business.id),
    client.from("business_plans").select("plan, price_usd, live_offers").order("plan"),
    client.from("business_subscriptions").select("id, plan")
      .eq("business_id", business.id).is("starts_at", null).maybeSingle(),
  ]);
  if (plans.error || request.error) throw new Error((plans.error ?? request.error)!.message);
  const requested = request.data?.plan as Plan | undefined;
  return (
    <>
      <h1>{t.plans}</h1>
      <p className="muted">
        {current
          ? <>{t.currentPlan}: <strong>{planName[current.plan]}</strong>. {t.until} <bdi>{dayFormat.format(current.paidUntil)}</bdi>.</>
          : t.noPlan}
      </p>
      {request.data && (
        <div className="banner">
          <strong>{planName[requested!]}: {t.requested}.</strong> {t.requestedHelp}
          <form action={cancelPlanRequest.bind(null, request.data.id)}>
            <button className="plain">{t.cancelRequest}</button>
          </form>
        </div>
      )}
      <PlansForm t={t} lang={lang} plans={plans.data as PlanRow[]} current={current?.plan} requested={requested}
        phone={business.phone} />
      <p className="muted notes">{t.planHelp}<br />{t.planChange}</p>
    </>
  );
}
