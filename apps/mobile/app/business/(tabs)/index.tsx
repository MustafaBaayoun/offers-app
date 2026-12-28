import { bestFirst, errorText, money, offerTitle, type OfferStats } from "@offers/shared";
import { useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, RefreshControl, ScrollView, Text, View } from "react-native";
import { Heading, Notices, useBusiness } from "../../../lib/business";
import { shareSales } from "../../../lib/sales";
import { useApp } from "../../../lib/session";
import { supabase } from "../../../lib/supabase";
import { Button, Card, Hero, HeroText, Txt, colors, styles } from "../../../lib/ui";
import { useList } from "../../../lib/useList";

type Week = { week: string; redeemed: number; sales_usd: number; sales_lbp: number };
type Report = { stats: OfferStats[]; titles: Map<string, { title_en: string; title_ar: string }>; weeks: Week[] | null };

export default function Dashboard() {
  const { lang, t, b } = useApp();
  const { business, plan, reload } = useBusiness();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { items, failed, refreshing, refresh } = useList<Report>(async () => {
    const current = await reload();
    if (current.error) return { data: null, error: current.error };
    const since = new Date();
    since.setDate(since.getDate() - 30);
    const paid = current.data?.plan?.plan;
    const [stats, offers, weeks] = await Promise.all([
      supabase.rpc("offer_stats", { p_business_id: business.id, p_since: since.toISOString() }),
      supabase.from("offers").select("id, title_en, title_ar").eq("business_id", business.id),
      paid === "growth" || paid === "pro" ? supabase.rpc("weekly_sales", { p_business_id: business.id }) : null,
    ]);
    const failure = stats.error ?? offers.error ?? weeks?.error;
    if (failure) return { data: null, error: failure };
    return {
      data: [{
        stats: bestFirst(stats.data as OfferStats[]),
        titles: new Map(offers.data!.map((offer) => [offer.id, offer])),
        weeks: weeks && (weeks.data as Week[]),
      }],
      error: null,
    };
  });
  const report = items?.[0];

  const share = async () => {
    setBusy(true);
    setError("");
    const failure = await shareSales(business.id, lang);
    if (failure) setError(errorText(failure, lang));
    setBusy(false);
  };

  if (!report && !failed) return <ActivityIndicator style={styles.screen} />;
  const sum = (key: Exclude<keyof OfferStats, "offer_id">) => report!.stats.reduce((total, row) => total + Number(row[key]), 0);
  const both = (usd: number, lbp: number) => (lbp > 0 ? `${money(usd, "USD", lang)}\n${money(lbp, "LBP", lang)}` : money(usd, "USD", lang));
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}>
      <Notices />
      {failed && <Txt error>{errorText({}, lang)}</Txt>}
      {report && (
        <>
          <Txt muted>{b.last30}. {b.salesNote}</Txt>
          <Hero label={b.sales} value={both(sum("sales_usd"), sum("sales_lbp"))}>
            <HeroText>{b.discounts}: {both(sum("discount_usd"), sum("discount_lbp")).split("\n").map((part) => `\u2068${part}\u2069`).join(" + ")}</HeroText>
          </Hero>
          <View style={{ flexDirection: "row", gap: 12 }}>
            <Total label={b.claimed} value={String(sum("claimed"))} />
            <Total label={b.redeemed} value={String(sum("redeemed"))} />
          </View>
          {plan?.plan === "pro" && <Button kind="outline" label={b.csv} busy={busy} onPress={share} />}
          {!!error && <Txt error>{error}</Txt>}
          {!report.weeks && (
            <Card>
              <Txt muted>{b.bestOffers}</Txt>
              <Button kind="plain" label={b.seePlans} onPress={() => router.navigate("/business/plans")} />
            </Card>
          )}
          {report.weeks && (
            <>
              <Heading>{b.byOffer}</Heading>
              {report.stats.length === 0 && <Txt muted>{b.noOffers}</Txt>}
              {report.stats.map((row) => {
                const offer = report.titles.get(row.offer_id);
                return (
                  <Row key={row.offer_id} title={offer ? offerTitle(offer, lang) : ""}
                    detail={`${b.claimed}: ${row.claimed} · ${b.redeemed}: ${row.redeemed}`}
                    value={both(Number(row.sales_usd), Number(row.sales_lbp))} />
                );
              })}
              <Heading>{b.byWeek}</Heading>
              {report.weeks.map((week) => (
                <Row key={week.week} title={`\u2066${week.week}\u2069`} detail={`${b.redeemed}: ${week.redeemed}`}
                  value={both(Number(week.sales_usd), Number(week.sales_lbp))} />
              ))}
            </>
          )}
        </>
      )}
    </ScrollView>
  );
}

function Total({ label, value }: { label: string; value: string }) {
  return (
    <View style={[styles.card, { flex: 1 }]}>
      <Txt muted>{label}</Txt>
      <Text style={{ alignSelf: "flex-start", fontSize: 20, fontWeight: "800", color: colors.ink }}>{value}</Text>
    </View>
  );
}

function Row({ title, detail, value }: { title: string; detail: string; value: string }) {
  return (
    <View style={styles.row}>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt>{title}</Txt>
        <Txt muted>{detail}</Txt>
      </View>
      <Text style={{ fontSize: 16, fontWeight: "700", color: colors.ink }}>{value}</Text>
    </View>
  );
}
