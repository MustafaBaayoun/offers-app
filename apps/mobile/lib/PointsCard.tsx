import { useRouter } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";
import { adsAvailable, watchAd } from "./ads";
import type { Points } from "./points";
import { useApp } from "./session";
import { Button, Card, Txt, styles } from "./ui";

export function PointsCard({ points, reload }: { points: Points; reload: () => Promise<Points | null> }) {
  const { session, t } = useApp();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  const watch = async () => {
    setBusy(true);
    setNotice("");
    const result = await watchAd(session!.user.id);
    if (result === "no_ad") setNotice(t.noAd);
    if (result === "closed") setNotice(t.adClosed);
    if (result === "earned") {
      setNotice(t.adChecking);
      // Google confirms the ad to our server, usually within seconds.
      let added = false;
      for (let i = 0; i < 10 && !added; i++) {
        await new Promise((resolve) => setTimeout(resolve, 2000));
        added = ((await reload())?.balance ?? 0) > points.balance;
      }
      setNotice(added ? t.adAdded : t.adLate);
    }
    setBusy(false);
  };

  return (
    <Card>
      <View style={styles.row}>
        <Txt title>{t.yourPoints}</Txt>
        <Text style={styles.percent}>{points.balance}</Text>
      </View>
      {adsAvailable && (points.ads_left > 0
        ? (
          <>
            <Txt muted>{t.adOffer(points.points_per_ad, points.ads_left)}</Txt>
            <Button label={t.watchAd} busy={busy} onPress={watch} />
          </>
        )
        : <Txt muted>{t.adsDone}</Txt>)}
      {!!notice && <Txt>{notice}</Txt>}
      <Button kind="plain" label={t.pointsHistory} onPress={() => router.push("/points")} />
    </Card>
  );
}
