import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import { AppState, Platform } from "react-native";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const key = process.env.EXPO_PUBLIC_SUPABASE_KEY!;

export const supabase = createClient(url, key, {
  auth: { storage: AsyncStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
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
