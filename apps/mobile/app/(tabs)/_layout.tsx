import { Tabs } from "expo-router";
import { useApp } from "../../lib/session";
import { person, play, tag, ticket } from "../../lib/tabIcons";
import { colors } from "../../lib/ui";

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
