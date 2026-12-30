import Constants, { ExecutionEnvironment } from "expo-constants";
import { Platform } from "react-native";
import type { AdResult } from "./ads";

// Expo Go does not contain the ads code, so ads need a development or store build.
export const adsAvailable: boolean = Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;

// Only store builds, and test phones registered in AdMob, should use real ads: watching your own can close the account.
const realAds = !__DEV__ && process.env.EXPO_PUBLIC_REAL_ADS === "yes";
const ANDROID_UNIT = "ca-app-pub-7024550041965623/9387160454";
const ANDROID_BANNER = "ca-app-pub-7024550041965623/9132009581";

/** The banner to load. Null in a real ads build without its own banner, so that players never see test ads. */
export function bannerUnit(testUnit: string): string | null {
  if (!realAds) return testUnit;
  return (Platform.OS === "ios" ? process.env.EXPO_PUBLIC_ADMOB_BANNER_IOS : ANDROID_BANNER) || null;
}

let ready: Promise<boolean> | null = null;

/** Asks for ad consent where the law needs it, then starts the ads code. Runs once, on the first ad. */
async function prepare(): Promise<boolean> {
  const { default: mobileAds, AdsConsent } = await import("react-native-google-mobile-ads");
  const { canRequestAds } = await AdsConsent.gatherConsent().catch(() => AdsConsent.getConsentInfo());
  if (canRequestAds) await mobileAds().initialize();
  return canRequestAds;
}

export async function canShowAds(): Promise<boolean> {
  if (!adsAvailable) return false;
  ready ??= prepare();
  const allowed = await ready.catch(() => false);
  if (!allowed) ready = null; // Ask again next time.
  return allowed;
}

/** Whether the law where the player lives requires a way to change their ad choices later. */
export async function needsAdChoices(): Promise<boolean> {
  if (!adsAvailable) return false;
  try {
    const { AdsConsent, AdsConsentPrivacyOptionsRequirementStatus } = await import("react-native-google-mobile-ads");
    const info = await AdsConsent.requestInfoUpdate();
    return info.privacyOptionsRequirementStatus === AdsConsentPrivacyOptionsRequirementStatus.REQUIRED;
  } catch {
    return false;
  }
}

export async function changeAdChoices(): Promise<void> {
  const { AdsConsent } = await import("react-native-google-mobile-ads");
  await AdsConsent.showPrivacyOptionsForm();
  ready = null; // The next ad follows the new choice.
}

/** Loads and shows one ad. Points are added by the server after Google confirms the ad, never by this code. */
export async function watchAd(playerId: string): Promise<AdResult> {
  if (!(await canShowAds())) return "no_ad";

  const { AdEventType, RewardedAd, RewardedAdEventType, TestIds } = await import("react-native-google-mobile-ads");
  const unit = Platform.OS === "ios"
    ? process.env.EXPO_PUBLIC_ADMOB_REWARDED_IOS
    : ANDROID_UNIT;
  const ad = RewardedAd.createForAdRequest(unit && realAds ? unit : TestIds.REWARDED, {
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
