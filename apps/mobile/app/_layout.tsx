import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { View } from "react-native";
import { AppProvider, useApp } from "../lib/session";
import { headerLook } from "../lib/ui";

// Keeps the opening screen up until there is something to show, instead of a blank page.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return <AppProvider><Screens /></AppProvider>;
}

function Screens() {
  const { session, ready, needsProfile, mode, lang, t } = useApp();
  useEffect(() => { if (ready) SplashScreen.hide(); }, [ready]);
  if (!ready) return null;
  return (
    <View style={{ flex: 1, direction: lang === "ar" ? "rtl" : "ltr" }}>
      <StatusBar style="dark" />
      <Stack screenOptions={{ ...headerLook, headerBackButtonDisplayMode: "minimal" }}>
        <Stack.Protected guard={mode === "player" && !!session && !needsProfile}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="coupon/[id]" options={{ title: t.coupons }} />
          <Stack.Screen name="points" options={{ title: t.pointsHistory }} />
          <Stack.Screen name="phone" options={{ title: t.addPhone }} />
          <Stack.Screen name="game/bird" />
          <Stack.Screen name="game/road" />
          <Stack.Screen name="game/tower" />
          <Stack.Screen name="game/blocks" />
          <Stack.Screen name="game/tiles" />
          <Stack.Screen name="game/jars" />
        </Stack.Protected>
        <Stack.Protected guard={mode === "business" && !!session}>
          <Stack.Screen name="business" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={mode === "player" && !!session && needsProfile}>
          <Stack.Screen name="profile" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={!!mode && !session}>
          <Stack.Screen name="login" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={!mode}>
          <Stack.Screen name="choose" options={{ headerShown: false }} />
        </Stack.Protected>
      </Stack>
    </View>
  );
}
