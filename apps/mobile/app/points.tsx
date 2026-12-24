import { errorText, offerTitle } from "@offers/shared";
import { ActivityIndicator, FlatList, Text, View } from "react-native";
import { useApp } from "../lib/session";
import { supabase } from "../lib/supabase";
import { Card, Txt, colors, formatDay, styles } from "../lib/ui";
import { useList } from "../lib/useList";

type Entry = {
  id: number; amount: number; created_at: string; round_id: string | null;
  coupons: { offers: { title_en: string; title_ar: string } | null } | null;
};

export default function PointsHistory() {
  const { lang, t } = useApp();
  const { items, failed, refreshing, refresh } = useList<Entry>(() =>
    supabase
      .from("points_ledger")
      .select("id, amount, created_at, round_id, coupons(offers(title_en, title_ar))")
      .order("id", { ascending: false })
      .limit(100)
      .overrideTypes<Entry[], { merge: false }>(),
  );

  if (!items && !failed) return <ActivityIndicator style={styles.screen} />;
  return (
    <FlatList style={styles.screen} contentContainerStyle={styles.content}
      data={items ?? []} keyExtractor={(entry) => String(entry.id)} refreshing={refreshing} onRefresh={refresh}
      ListHeaderComponent={failed ? <Txt error>{errorText({}, lang)}</Txt> : <Txt muted>{t.pointsRules}</Txt>}
      ListEmptyComponent={failed ? undefined : <Txt muted>{t.noPoints}</Txt>}
      renderItem={({ item }) => (
        <Card>
          <View style={styles.row}>
            <View style={{ flex: 1, gap: 2 }}>
              <Txt>{item.round_id ? t.gameRound : item.amount > 0 ? t.watchedAd : item.coupons?.offers ? offerTitle(item.coupons.offers, lang) : t.coupons}</Txt>
              <Txt muted>{formatDay(item.created_at)}</Txt>
            </View>
            <Text style={{ fontSize: 18, fontWeight: "700", writingDirection: "ltr", color: item.amount > 0 ? colors.brand : colors.ink }}>
              {item.amount > 0 ? `+${item.amount}` : `−${-item.amount}`}
            </Text>
          </View>
        </Card>
      )}
    />
  );
}
