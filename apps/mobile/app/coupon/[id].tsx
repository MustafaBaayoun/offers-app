import { errorText } from "@offers/shared";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";
import QRCode from "react-native-qrcode-svg";
import { useApp } from "../../lib/session";
import { supabase } from "../../lib/supabase";
import { Card, Txt, colors, styles } from "../../lib/ui";

type State = { kind: "loading" } | { kind: "code"; code: string; until: number } | { kind: "used" } | { kind: "error"; text: string };

export default function CouponScreen() {
  // "spent" is set only right after the player gets the coupon.
  const { id, spent } = useLocalSearchParams<{ id: string; spent?: string }>();
  const { lang, t } = useApp();
  const [state, setState] = useState<State>({ kind: "loading" });
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (state.kind !== "loading") return;
    let gone = false;
    supabase.rpc("show_coupon_code", { p_coupon_id: id }).single<{ code: string; code_expires_at: string }>()
      .then(({ data, error }) => {
        if (gone) return;
        setNow(Date.now());
        setState(error
          ? { kind: "error", text: errorText(error, lang) }
          : { kind: "code", code: data.code, until: Date.parse(data.code_expires_at) });
      });
    return () => { gone = true; };
  }, [state.kind, id, lang]);

  // Count down, notice when staff redeem the coupon, and fetch a new code when this one runs out.
  useEffect(() => {
    if (state.kind !== "code") return;
    let gone = false;
    const clock = setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= state.until) setState({ kind: "loading" });
    }, 1000);
    const watch = setInterval(async () => {
      const { data } = await supabase.from("coupons").select("status").eq("id", id).maybeSingle();
      if (!gone && data?.status === "redeemed") setState({ kind: "used" });
    }, 3000);
    return () => { gone = true; clearInterval(clock); clearInterval(watch); };
  }, [state, id]);

  const left = state.kind === "code" ? Math.max(0, Math.ceil((state.until - now) / 1000)) : 0;
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      {Number(spent) > 0 && <Txt>{t.pointsSpent(Number(spent))}</Txt>}
      <Card>
        {state.kind === "loading" && <ActivityIndicator />}
        {state.kind === "error" && <Txt error>{state.text}</Txt>}
        {state.kind === "used" && <Txt title>{t.redeemed}</Txt>}
        {state.kind === "code" && (
          <View style={{ alignItems: "center", gap: 16, paddingVertical: 12 }}>
            <Txt title>{t.showStaff}</Txt>
            <QRCode value={state.code} size={220} />
            <Text selectable style={{ fontSize: 28, fontWeight: "700", letterSpacing: 4, color: colors.ink }}>{state.code}</Text>
            <Txt muted>{t.newCodeIn} {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</Txt>
          </View>
        )}
      </Card>
    </ScrollView>
  );
}
