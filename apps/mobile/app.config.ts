import type { ConfigContext, ExpoConfig } from "expo/config";

// PerkPlay in AdMob. The app id only names the app. lib/ads.native.ts decides between real and test ads.
const ANDROID_APP = "ca-app-pub-7024550041965623~6657055332";
// Google's public test id, until there is an iOS app in AdMob.
const TEST_IOS_APP = "ca-app-pub-3940256099942544~1458002511";

// With only one of the two ids, the app would ask for real ads as the wrong app, or show test ads to players.
if (!process.env.ADMOB_IOS_APP_ID !== !process.env.EXPO_PUBLIC_ADMOB_REWARDED_IOS) {
  throw new Error("Set both ADMOB_IOS_APP_ID and EXPO_PUBLIC_ADMOB_REWARDED_IOS, or neither.");
}

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: config.name!,
  slug: config.slug!,
  plugins: [
    ...(config.plugins ?? []),
    // Shrinking the release build removes a WorkManager class that the ads code needs, so the app crashes on opening.
    ["expo-build-properties", { android: { enableMinifyInReleaseBuilds: false } }],
    ["react-native-google-mobile-ads", {
      androidAppId: ANDROID_APP,
      iosAppId: process.env.ADMOB_IOS_APP_ID || TEST_IOS_APP,
      // Nothing is sent to Google before the consent step in lib/ads.native.ts.
      delayAppMeasurementInit: true,
    }],
  ],
});
