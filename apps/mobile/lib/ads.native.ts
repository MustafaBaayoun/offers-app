import Constants, { ExecutionEnvironment } from "expo-constants";
import { Platform } from "react-native";
import type { AdResult } from "./ads";

// Expo Go does not contain the ads code, so ads need a development or store build.
export const adsAvailable: boolean = Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;

let ready: Promise<boolean> | null = null;

/** Asks for ad consent where the law needs it, then starts the ads code. Runs once, on the first ad. */
async function prepare(): Promise<boolean> {
  const { default: mobileAds, AdsConsent } = await import("react-native-google-mobile-ads");
  const { canRequestAds } = await AdsConsent.gatherConsent().catch(() => AdsConsent.getConsentInfo());
  if (canRequestAds) await mobileAds().initialize();
  return canRequestAds;
}

/** Loads and shows one ad. Points are added by the server after Google confirms the ad, never by this code. */
export async function watchAd(playerId: string): Promise<AdResult> {
  if (!adsAvailable) return "no_ad";
  try {
    ready ??= prepare();
    if (!(await ready)) {
      ready = null; // Ask again next time.
      return "no_ad";
    }
  } catch {
    ready = null;
    return "no_ad";
  }

  const { AdEventType, RewardedAd, RewardedAdEventType, TestIds } = await import("react-native-google-mobile-ads");
  const unit = Platform.OS === "ios"
    ? process.env.EXPO_PUBLIC_ADMOB_REWARDED_IOS
    : process.env.EXPO_PUBLIC_ADMOB_REWARDED_ANDROID;
  const ad = RewardedAd.createForAdRequest(unit && !__DEV__ ? unit : TestIds.REWARDED, {
    serverSideVerificationOptions: { userId: playerId },
  });

  return new Promise((resolve) => {
    let earned = false;
    const finish = (result: AdResult) => {
      ad.removeAllListeners();
      resolve(result);
    };
    ad.addAdEventListener(RewardedAdEventType.LOADED, () => { ad.show().catch(() => finish("no_ad")); });
    ad.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => { earned = true; });
    ad.addAdEventListener(AdEventType.CLOSED, () => finish(earned ? "earned" : "closed"));
    ad.addAdEventListener(AdEventType.ERROR, () => finish(earned ? "earned" : "no_ad"));
    ad.load();
  });
}
