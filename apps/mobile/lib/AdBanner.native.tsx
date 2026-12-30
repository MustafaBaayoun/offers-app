import { useEffect, useState } from "react";
import { View } from "react-native";
import { bannerUnit, canShowAds } from "./ads";
import { useApp } from "./session";
import { Txt, colors } from "./ui";

type Ads = typeof import("react-native-google-mobile-ads");

/** One banner for the end of a list. The space and line above keep it away from buttons, as AdMob asks. */
export function AdBanner() {
  const { t } = useApp();
  const [ads, setAds] = useState<Ads | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let shown = true;
    (async () => {
      if (!(await canShowAds())) return;
      const library = await import("react-native-google-mobile-ads");
      if (shown) setAds(library);
    })().catch(() => {});
    return () => { shown = false; };
  }, []);

  const unit = ads && bannerUnit(ads.TestIds.BANNER);
  if (!ads || !unit) return null;
  return (
    <View style={[{ alignItems: "center" }, loaded && { marginTop: 24, paddingTop: 12, gap: 8, borderTopWidth: 1, borderColor: colors.line }]}>
      {loaded && <Txt muted>{t.ad}</Txt>}
      <ads.BannerAd unitId={unit} size={ads.BannerAdSize.BANNER} onAdLoaded={() => setLoaded(true)} />
    </View>
  );
}
