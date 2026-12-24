import type { ConfigContext, ExpoConfig } from "expo/config";

// Google's public test ids. They show test ads and never earn money or points.
const TEST_ANDROID_APP = "ca-app-pub-3940256099942544~3347511713";
const TEST_IOS_APP = "ca-app-pub-3940256099942544~1458002511";

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: config.name!,
  slug: config.slug!,
  plugins: [
    ...(config.plugins ?? []),
    // Shrinking the release build removes a WorkManager class that the ads code needs, so the app crashes on opening.
    ["expo-build-properties", { android: { enableMinifyInReleaseBuilds: false } }],
    ["react-native-google-mobile-ads", {
      androidAppId: process.env.ADMOB_ANDROID_APP_ID || TEST_ANDROID_APP,
      iosAppId: process.env.ADMOB_IOS_APP_ID || TEST_IOS_APP,
      // Nothing is sent to Google before the consent step in lib/ads.native.ts.
      delayAppMeasurementInit: true,
    }],
  ],
});
