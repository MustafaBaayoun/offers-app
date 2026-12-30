import { errorText, offerTitle } from "@offers/shared";
import { useRouter } from "expo-router";
import { ActivityIndicator, FlatList, Text, View } from "react-native";
import { AdBanner } from "../../lib/AdBanner";
import { useApp } from "../../lib/session";
import { supabase } from "../../lib/supabase";
import { Button, Card, Txt, colors, formatDay, styles } from "../../lib/ui";
import { useList } from "../../lib/useList";

type Coupon = {
  id: string; percent_off: number; status: "active" | "redeemed"; expires_at: string;
  offers: { title_en: string; title_ar: string; businesses: { name: string } | null } | null;
};

export default function Coupons() {
  const { lang, t } = useApp();
  const router = useRouter();
  const { items, failed, refreshing, refresh } = useList<Coupon>(() =>
    supabase
      .from("coupons")
      .select("id, percent_off, status, expires_at, offers(title_en, title_ar, businesses(name))")
      .order("status")
      .order("expires_at", { ascending: false })
      .limit(100)
      .overrideTypes<Coupon[], { merge: false }>(),
  );

  if (!items && !failed) return <ActivityIndicator style={styles.screen} />;
  return (
    <FlatList style={styles.screen} contentContainerStyle={styles.content}
      data={items ?? []} keyExtractor={(coupon) => coupon.id} refreshing={refreshing} onRefresh={refresh}
      ListHeaderComponent={failed ? <Txt error>{errorText({}, lang)}</Txt> : undefined}
      ListEmptyComponent={failed ? undefined : <Txt muted>{t.noCoupons}</Txt>}
      ListFooterComponent={<AdBanner />}
      renderItem={({ item }) => {
        const usable = item.status === "active" && new Date(item.expires_at) > new Date();
        return (
          <Card>
            <View style={styles.row}>
              <View style={{ flex: 1, gap: 2 }}>
                <Txt title>{item.offers && offerTitle(item.offers, lang)}</Txt>
                <Txt muted>{item.offers?.businesses?.name}</Txt>
              </View>
              <Text style={[styles.percent, !usable && { color: colors.muted }]}>{item.percent_off}%</Text>
            </View>
            {usable
              ? <Button label={t.use} onPress={() => router.push({ pathname: "/coupon/[id]", params: { id: item.id } })} />
              : <Txt muted>{item.status === "redeemed" ? t.used : `${t.expired} · ${formatDay(item.expires_at)}`}</Txt>}
          </Card>
        );
      }}
    />
  );
}
