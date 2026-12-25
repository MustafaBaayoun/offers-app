import { errorText, money, planName, type Plan } from "@offers/shared";
import { useState } from "react";
import { ActivityIndicator, RefreshControl, ScrollView, Text } from "react-native";
import { useBusiness } from "../../../lib/business";
import { latinDigits } from "../../../lib/input";
import { useApp } from "../../../lib/session";
import { supabase } from "../../../lib/supabase";
import { Button, Card, Field, Txt, formatDay, styles } from "../../../lib/ui";
import { useList } from "../../../lib/useList";

type PlanRow = { plan: Plan; price_usd: number; live_offers: number | null };
type Data = { plans: PlanRow[]; request: { id: string; plan: Plan } | null };

export default function Plans() {
  const { lang, b } = useApp();
  const { business, plan: current, reload: reloadBusiness } = useBusiness();
  const [phone, setPhone] = useState(business.phone);
  const [busy, setBusy] = useState<Plan | "cancel" | null>(null);
  const [error, setError] = useState("");
  const { items, failed, refreshing, refresh, reload } = useList<Data>(async () => {
    const [latest, plans, request] = await Promise.all([
      reloadBusiness(),
      supabase.from("business_plans").select("plan, price_usd, live_offers").order("plan").overrideTypes<PlanRow[], { merge: false }>(),
      supabase.from("business_subscriptions").select("id, plan").eq("business_id", business.id).is("starts_at", null)
        .maybeSingle().overrideTypes<{ id: string; plan: Plan }, { merge: false }>(),
    ]);
    const failure = latest.error ?? plans.error ?? request.error;
    if (failure || !plans.data) return { data: null, error: failure };
    return { data: [{ plans: plans.data, request: request.data }], error: null };
  });

  const run = async (what: Plan | "cancel", action: () => PromiseLike<{ error: { message?: string } | null }>) => {
    setBusy(what);
    setError("");
    const { error: failure } = await action();
    if (failure) setError(errorText(failure, lang));
    else await reload();
    setBusy(null);
  };

  // Saves the phone number too, because we call it to arrange the payment.
  const choose = (plan: Plan) => run(plan, async () => {
    const saved = await supabase.from("businesses").update({ phone: latinDigits(phone.trim()) }).eq("id", business.id).select("id").single();
    return saved.error ? saved : supabase.rpc("request_plan", { p_business_id: business.id, p_plan: plan });
  });

  if (!items && !failed) return <ActivityIndicator style={styles.screen} />;
  const { plans, request } = items?.[0] ?? { plans: [], request: null };
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}>
      {failed && <Txt error>{errorText({}, lang)}</Txt>}
      <Txt>{current ? `${b.currentPlan}: ${planName[current.plan]}. ${b.until} ${formatDay(current.paidUntil.toISOString())}.` : b.noPlan}</Txt>
      {request && (
        <Card>
          <Txt title>{planName[request.plan]}: {b.requested}</Txt>
          <Txt>{b.requestedHelp}</Txt>
          <Button kind="plain" label={b.cancelRequest} busy={busy === "cancel"}
            onPress={() => run("cancel", () => supabase.rpc("cancel_plan_request", { p_id: request.id }))} />
        </Card>
      )}
      {!!error && <Txt error>{error}</Txt>}
      {plans.length > 0 && <Field label={b.planPhone} value={phone} onChangeText={setPhone} keyboardType="phone-pad" autoComplete="tel" maxLength={30} />}
      {plans.map(({ plan, price_usd, live_offers }) => (
        <Card key={plan}>
          <Txt title>{planName[plan]}</Txt>
          <Text style={styles.percent}>{money(Number(price_usd), "USD", lang)}</Text>
          <Txt muted>{b.perMonth}</Txt>
          <Txt>{live_offers === null ? b.unlimited : `${b.liveOffers}: ${live_offers}`}</Txt>
          <Txt>{b.totals}</Txt>
          {plan !== "starter" && <Txt>{b.trends}</Txt>}
          {plan === "pro" && <Txt>{b.csv}</Txt>}
          <Button label={plan === request?.plan ? b.requested : plan === current?.plan ? b.renewPlan : b.choosePlan} busy={busy === plan}
            disabled={plan === request?.plan || phone.trim().length < 6} onPress={() => choose(plan)} />
        </Card>
      ))}
      <Txt muted>{b.planHelp}</Txt>
      <Txt muted>{b.planChange}</Txt>
    </ScrollView>
  );
}
