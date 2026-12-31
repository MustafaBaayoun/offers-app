import * as Application from "expo-application";
import { Platform } from "react-native";

/**
 * An id for this phone that stays the same after the app is installed again. The server scrambles it, and uses it only
 * to limit how many accounts get coupons on one phone. Null on the web, where players cannot get coupons.
 */
export async function deviceId(): Promise<string | null> {
  if (Platform.OS === "android") return Application.getAndroidId();
  if (Platform.OS === "ios") return Application.getIosIdForVendorAsync();
  return null;
}
