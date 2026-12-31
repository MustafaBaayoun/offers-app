import { errorText, offerState, offerTitle, periodLabel, type OfferStats, type Period } from "@offers/shared";
import { useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, FlatList, Text, View } from "react-native";
import { Notices, useBusiness } from "../../../lib/business";
import { useApp } from "../../../lib/session";
import { supabase } from "../../../lib/supabase";
import { Button, Card, Pill, Txt, formatDay, styles } from "../../../lib/ui";
import { useList } from "../../../lib/useList";

type Offer = {
  id: string; title_en: string; title_ar: string; percent_off: number; points_price: number; period: Period;
  ends_at: string; max_claims: number | null; status: "live" | "paused" | "draft"; added_by_admin: boolean; in_plan: boolean;
};

export default function BusinessOffers() {
  const { lang, t, b } = useApp();
  const { business, reload: reloadBusiness } = useBusiness();
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<{ id: string; text: string } | null>(null);
  const { items, failed, refreshing, refresh, reload } = useList<Offer & { used: number }>(async () => {
    const [current, offers, stats] = await Promise.all([
      reloadBusiness(),
      supabase.from("offers")
        .select("id, title_en, title_ar, percent_off, points_price, period, ends_at, max_claims, status, added_by_admin, in_plan")
        .eq("business_id", business.id)
        .order("created_at", { ascending: false })
        .overrideTypes<Offer[], { merge: false }>(),
      supabase.rpc("offer_stats", { p_business_id: business.id, p_since: "-infinity" }),
    ]);
    const error = current.error ?? offers.error ?? stats.error;
    if (error || !offers.data) return { data: null, error };
    const used = new Map((stats.data as OfferStats[]).map((row) => [row.offer_id, row.claimed]));
    return { data: offers.data.map((offer) => ({ ...offer, used: used.get(offer.id) ?? 0 })), error: null };
  });

  const setStatus = async (id: string, status: "live" | "paused") => {
    setBusy(id);
    setProblem(null);
    const { error } = await supabase.from("offers").update({ status }).eq("id", id).select("id").single();
    if (error) setProblem({ id, text: errorText(error, lang) });
    else await reload();
    setBusy(null);
  };

  if (!items && !failed) return <ActivityIndicator style={styles.screen} />;
  const now = new Date();
  return (
    <FlatList style={styles.screen} contentContainerStyle={styles.content}
      data={items ?? []} keyExtractor={(offer) => offer.id} refreshing={refreshing} onRefresh={refresh}
      ListHeaderComponent={
        <View style={{ gap: 12 }}>
          <Notices />
          {failed && <Txt error>{errorText({}, lang)}</Txt>}
          <Button label={b.newOffer} onPress={() => router.push("/business/offer")} />
        </View>
      }
      ListEmptyComponent={failed ? undefined : <Txt muted>{b.noOffers}</Txt>}
      renderItem={({ item }) => {
        const state = offerState(item, item.used, now);
        const live = item.status === "live";
        return (
          <Card>
            <View style={styles.row}>
              <View style={{ flex: 1, gap: 6 }}>
                <Txt title>{offerTitle(item, lang)}</Txt>
                <Pill quiet={state !== "live"}>{b[state]}</Pill>
              </View>
              <Text style={styles.percent}>{item.percent_off}%</Text>
            </View>
            <Txt muted>{periodLabel[lang][item.period]}</Txt>
            <Txt muted>{`${b.uses}: \u2066${item.used} / ${item.max_claims ?? "∞"}\u2069 · ${item.points_price ? `${item.points_price} ${t.points}` : b.free} · ${t.until} ${formatDay(item.ends_at)}`}</Txt>
            {state === "hidden" && <Txt muted>{b.hiddenHelp}</Txt>}
            {item.added_by_admin && <Txt muted>{b.addedByUs}</Txt>}
            {problem?.id === item.id && <Txt error>{problem.text}</Txt>}
            <View style={{ flexDirection: "row", gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Button kind="outline" label={b.edit} onPress={() => router.push({ pathname: "/business/offer", params: { id: item.id } })} />
              </View>
              {state !== "ended" && (
                <View style={{ flex: 1 }}>
                  <Button kind="outline" label={live ? b.pause : item.status === "draft" ? b.publish : b.resume} busy={busy === item.id}
                    onPress={() => setStatus(item.id, live ? "paused" : "live")} />
                </View>
              )}
            </View>
          </Card>
        );
      }}
    />
  );
}
