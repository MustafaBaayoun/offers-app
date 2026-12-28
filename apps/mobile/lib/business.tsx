import { errorText, pickActivePlan, type ActivePlan, type Business, type PlanMonth } from "@offers/shared";
import { createContext, use, useCallback, useEffect, useState, type ReactNode } from "react";
import { ActivityIndicator, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BusinessForm } from "./BusinessForm";
import { useApp } from "./session";
import { supabase } from "./supabase";
import { Button, Card, Txt, colors, styles } from "./ui";

type State = { business: Business; plan: ActivePlan | null };
type Loaded = { data: State | null; error: { message?: string } | null };
type Value = State & { reload: () => Promise<Loaded> };
const BusinessContext = createContext<Value | null>(null);

/** The business of the person who is logged in, and its plan. Without a business, data is null. */
async function load(): Promise<Loaded> {
  const member = await supabase
    .from("business_members")
    .select("businesses(id, name, category, city, phone, status)")
    .limit(1)
    .maybeSingle()
    .overrideTypes<{ businesses: Business }, { merge: false }>();
  if (member.error || !member.data) return { data: null, error: member.error };
  const business = member.data.businesses;
  const now = new Date();
  const months = await supabase
    .from("business_subscriptions")
    .select("plan, starts_at, ends_at")
    .eq("business_id", business.id)
    .gt("ends_at", now.toISOString())
    .order("plan", { ascending: false })
    .order("ends_at", { ascending: false })
    .overrideTypes<PlanMonth[], { merge: false }>();
  if (months.error) return { data: null, error: months.error };
  return { data: { business, plan: pickActivePlan(months.data, now) }, error: null };
}

/** Shows the business screens once the business is known, or the form that registers one. */
export function BusinessProvider({ children }: { children: ReactNode }) {
  const { lang, t, setMode } = useApp();
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  const reload = useCallback(async () => {
    const next = await load();
    // A failed refresh keeps the last known business, so nobody lands on the registration form by mistake.
    setLoaded((last) => (next.error && last?.data ? last : next));
    return next;
  }, []);
  useEffect(() => { reload(); }, [reload]);

  if (loaded?.data) return <BusinessContext value={{ ...loaded.data, reload }}>{children}</BusinessContext>;
  if (!loaded) return <ActivityIndicator style={styles.screen} />;
  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        {loaded.error ? (
          <Card>
            <Txt error>{errorText(loaded.error, lang)}</Txt>
            <Button label={t.retry} onPress={() => { setLoaded(null); reload(); }} />
          </Card>
        ) : <BusinessForm onSaved={reload} />}
        <Button kind="plain" label={t.toPlayer} onPress={() => setMode("player")} />
        <Button kind="plain" label={t.logout} onPress={() => supabase.auth.signOut({ scope: "local" })} />
      </ScrollView>
    </SafeAreaView>
  );
}

export function useBusiness(): Value {
  const value = use(BusinessContext);
  if (!value) throw new Error("useBusiness needs BusinessProvider");
  return value;
}

/** What the business needs to do, or wait for, before players see its offers. */
export function Notices() {
  const { b } = useApp();
  const { business, plan } = useBusiness();
  const notices = [
    business.status === "pending" && b.pending,
    business.status === "blocked" && b.blocked,
    business.status !== "blocked" && !plan && b.noPlanBanner,
  ].filter((notice) => notice !== false);
  return notices.map((notice) => (
    <View key={notice} style={{ backgroundColor: "#faf5e8", borderColor: colors.accent, borderWidth: 1, borderRadius: 16, padding: 14 }}>
      <Txt>{notice}</Txt>
    </View>
  ));
}

export function Heading({ children }: { children: ReactNode }) {
  return <View style={{ marginTop: 8, borderBottomColor: colors.line, borderBottomWidth: 1, paddingBottom: 6 }}><Txt title>{children}</Txt></View>;
}
