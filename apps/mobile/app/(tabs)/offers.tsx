import { errorText, offerTitle, periodLabel, type Period } from "@offers/shared";
import { useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, FlatList, Text, View } from "react-native";
import { AdBanner } from "../../lib/AdBanner";
import { deviceId } from "../../lib/device";
import { PointsCard } from "../../lib/PointsCard";
import { usePoints } from "../../lib/points";
import { useApp } from "../../lib/session";
import { supabase } from "../../lib/supabase";
import { Button, Card, Pill, Txt, formatDay, styles } from "../../lib/ui";
import { useList } from "../../lib/useList";

type Offer = {
  id: string; title_en: string; title_ar: string; percent_off: number; points_price: number; period: Period; ends_at: string;
  businesses: { name: string; city: string } | null;
  coupons: { id: string }[]; // the player's own, so one at most
};

export default function Offers() {
  const { lang, t } = useApp();
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<{ id: string; text: string } | null>(null);
  const { points, reload } = usePoints();
  const { items, failed, refreshing, refresh } = useList<Offer>(() => {
    const now = new Date().toISOString();
    return supabase
      .from("offers")
      .select("id, title_en, title_ar, percent_off, points_price, period, ends_at, businesses(name, city), coupons(id)")
      .eq("status", "live").lte("starts_at", now).gt("ends_at", now)
      .order("created_at", { ascending: false })
      .limit(100)
      .overrideTypes<Offer[], { merge: false }>();
  });

  const claim = async ({ id, points_price }: Offer) => {
    setBusy(id);
    setProblem(null);
    const { data, error } = await supabase.rpc("claim_offer", { p_offer_id: id, p_device: await deviceId().catch(() => null) });
    setBusy(null);
    if (error?.message === "phone_needed") router.push("/phone");
    else if (error) setProblem({ id, text: errorText(error, lang) });
    else router.push({ pathname: "/coupon/[id]", params: { id: data as string, spent: points_price } });
  };

  if (!items && !failed) return <ActivityIndicator style={styles.screen} />;
  return (
    <FlatList style={styles.screen} contentContainerStyle={styles.content}
      data={items ?? []} keyExtractor={(offer) => offer.id} refreshing={refreshing} onRefresh={() => { refresh(); reload(); }}
      ListHeaderComponent={failed ? <Txt error>{errorText({}, lang)}</Txt> : points ? <PointsCard points={points} reload={reload} /> : undefined}
      ListEmptyComponent={failed ? undefined : <Txt muted>{t.noOffers}</Txt>}
      ListFooterComponent={<AdBanner />}
      renderItem={({ item }) => {
        const taken = item.coupons.length > 0;
        const missing = points && !taken ? item.points_price - points.balance : 0;
        return (
          <Card>
            <View style={styles.row}>
              <View style={{ flex: 1, gap: 2 }}>
                <Txt title>{offerTitle(item, lang)}</Txt>
                <Txt muted>{item.businesses?.name}, {item.businesses?.city}</Txt>
              </View>
              <Text style={styles.percent}>{item.percent_off}%</Text>
            </View>
            <Pill>{periodLabel[lang][item.period]}</Pill>
            <Txt muted>{t.until} {formatDay(item.ends_at)}</Txt>
            {problem?.id === item.id && <Txt error>{problem.text}</Txt>}
            {missing > 0 && <Txt muted>{t.pointsMissing(missing)}</Txt>}
            <Button label={taken ? t.taken : `${t.claim} · ${item.points_price > 0 ? `${item.points_price} ${t.points}` : t.free}`} busy={busy === item.id} disabled={taken || missing > 0} onPress={() => claim(item)} />
          </Card>
        );
      }}
    />
  );
}
