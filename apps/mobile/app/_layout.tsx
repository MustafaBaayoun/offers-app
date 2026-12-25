import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { View } from "react-native";
import { AppProvider, useApp } from "../lib/session";
import { colors } from "../lib/ui";

export default function RootLayout() {
  return <AppProvider><Screens /></AppProvider>;
}

function Screens() {
  const { session, ready, needsProfile, mode, lang, t } = useApp();
  if (!ready) return null;
  return (
    <View style={{ flex: 1, direction: lang === "ar" ? "rtl" : "ltr" }}>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerTintColor: colors.brand, headerBackButtonDisplayMode: "minimal" }}>
        <Stack.Protected guard={mode === "player" && !!session && !needsProfile}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="coupon/[id]" options={{ title: t.coupons }} />
          <Stack.Screen name="points" options={{ title: t.pointsHistory }} />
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
