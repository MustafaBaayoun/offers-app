import { Tabs } from "expo-router";
import Svg, { Path } from "react-native-svg";
import { useApp } from "../../lib/session";
import { colors } from "../../lib/ui";

const icon = (d: string) => ({ color }: { color: unknown }) => (
  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={String(color)} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round">
    <Path d={d} />
  </Svg>
);
const play = icon("M7 4l13 8-13 8z");
const tag = icon("M3 12V3h9l9 9-9 9zM7.5 7.5h.01");
const ticket = icon("M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4zM14 6v12");
const person = icon("M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0");

export default function TabLayout() {
  const { t } = useApp();
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: colors.brand }}>
      <Tabs.Screen name="index" options={{ title: t.games, tabBarIcon: play }} />
      <Tabs.Screen name="offers" options={{ title: t.offers, tabBarIcon: tag }} />
      <Tabs.Screen name="coupons" options={{ title: t.coupons, tabBarIcon: ticket }} />
      <Tabs.Screen name="account" options={{ title: t.account, tabBarIcon: person }} />
    </Tabs>
  );
}
