import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient, type AuthError, type UserAttributes } from "@supabase/supabase-js";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { AppState, Platform } from "react-native";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const key = process.env.EXPO_PUBLIC_SUPABASE_KEY!;

export const supabase = createClient(url, key, {
  auth: { storage: AsyncStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, flowType: "pkce" },
});

// Phones pause timers in the background, so refresh the login only while the app is open.
if (Platform.OS !== "web") {
  AppState.addEventListener("change", (state) => {
    if (state === "active") supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}

/**
 * Sets a new password with the code from the reset email. Uses its own short-lived login,
 * so a failed change never leaves the player signed in with the old password.
 */
export async function resetPassword(email: string, token: string, password: string) {
  const { auth } = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: "password-reset" },
  });
  const verified = await auth.verifyOtp({ type: "recovery", email, token });
  if (verified.error) return verified.error;
  const { error } = await auth.updateUser({ password });
  return error?.code === "same_password" ? null : error;
}

// On the web, this hands the result of the Google window back to the app. It does nothing on phones.
WebBrowser.maybeCompleteAuthSession();

export type LoginMethods = { google: boolean; phone: boolean };

/** Which logins, besides email, are switched on in the Supabase project. */
export async function loginMethods(): Promise<LoginMethods> {
  try {
    const response = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } });
    const { external } = await response.json();
    return { google: external?.google === true, phone: external?.phone === true };
  } catch {
    return { google: false, phone: false };
  }
}

/** Opens Google's login page in the browser. Returns null when it worked or the player closed the page. */
export async function signInWithGoogle(): Promise<AuthError | { code: string } | null> {
  const redirectTo = Linking.createURL("login");
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google", options: { redirectTo, skipBrowserRedirect: true },
  });
  if (error) return error;
  try {
    const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
    if (result.type !== "success") return null;
    const params = new URL(result.url).searchParams;
    if (params.get("error") === "access_denied") return null;
    const code = params.get("code");
    if (!code) return { code: "unknown" };
    return (await supabase.auth.exchangeCodeForSession(code)).error;
  } catch {
    return { code: "unknown" };
  }
}

const channel = process.env.EXPO_PUBLIC_PHONE_CODES === "whatsapp" ? "whatsapp" : "sms";

/** Sends a login code to a phone number. New numbers get an account when the code is confirmed. */
export async function sendPhoneCode(phone: string) {
  return (await supabase.auth.signInWithOtp({ phone, options: { channel } })).error;
}

/** Sends a code that adds a phone number to the account that is logged in. */
export async function sendNewPhoneCode(phone: string) {
  // The server reads the channel, but the type of the library does not list it.
  return (await supabase.auth.updateUser({ phone, channel } as UserAttributes)).error;
}
