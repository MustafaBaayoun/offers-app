import { Stack } from "expo-router";
import { BusinessProvider } from "../../lib/business";
import { useApp } from "../../lib/session";
import { headerLook } from "../../lib/ui";

export default function BusinessLayout() {
  const { b } = useApp();
  return (
    <BusinessProvider>
      <Stack screenOptions={{ ...headerLook, headerBackButtonDisplayMode: "minimal" }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="offer" options={{ title: b.newOffer }} />
      </Stack>
    </BusinessProvider>
  );
}
