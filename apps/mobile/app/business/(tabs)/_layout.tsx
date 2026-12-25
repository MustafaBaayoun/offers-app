import { Tabs } from "expo-router";
import { useBusiness } from "../../../lib/business";
import { useApp } from "../../../lib/session";
import { card, chart, person, scan, tag } from "../../../lib/tabIcons";
import { colors } from "../../../lib/ui";

export default function BusinessTabs() {
  const { t, b } = useApp();
  const { business } = useBusiness();
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: colors.brand }}>
      <Tabs.Screen name="index" options={{ title: b.dashboard, headerTitle: business.name, tabBarIcon: chart }} />
      <Tabs.Screen name="offers" options={{ title: b.offers, tabBarIcon: tag }} />
      <Tabs.Screen name="redeem" options={{ title: b.redeem, tabBarIcon: scan }} />
      <Tabs.Screen name="plans" options={{ title: b.plans, tabBarIcon: card }} />
      <Tabs.Screen name="account" options={{ title: t.account, tabBarIcon: person }} />
    </Tabs>
  );
}
