import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, G, Path } from "react-native-svg";
import { useApp } from "./session";

export const colors = {
  ink: "#1c2925", muted: "#66726c", line: "#e8ece8", control: "#a9b5af", paper: "#ffffff", ground: "#f6f7f5",
  brand: "#183e34", tint: "#e8f0eb", onBrand: "#d1dfd7", accent: "#c6ad76", success: "#34714f", bad: "#a3231f",
};

/** The bar at the top of every screen. */
export const headerLook = {
  headerStyle: { backgroundColor: colors.ground }, headerShadowVisible: false,
  headerTintColor: colors.brand, headerTitleStyle: { color: colors.ink, fontWeight: "700", fontSize: 20 },
} as const;

/** The tab bar of both layouts. */
export function useTabLook() {
  const { bottom } = useSafeAreaInsets();
  return {
    ...headerLook, tabBarActiveTintColor: colors.brand, tabBarInactiveTintColor: colors.muted,
    // Taller than the default, which cuts off the bottom of Arabic letters.
    tabBarStyle: { backgroundColor: colors.paper, borderTopColor: colors.line, height: 60 + bottom, paddingTop: 4 },
    tabBarLabelStyle: { fontSize: 11, lineHeight: 18, fontWeight: "600" },
  } as const;
}

export function Button({ label, icon, onPress, busy, disabled, kind = "main" }: {
  label: string; icon?: ReactNode; onPress: () => void; busy?: boolean; disabled?: boolean; kind?: "main" | "accent" | "outline" | "plain" | "danger" | "onHero";
}) {
  const color = disabled ? colors.muted : kind === "main" || kind === "onHero" ? "#fff" : kind === "danger" ? colors.bad : kind === "accent" ? colors.brand : colors.brand;
  return (
    <Pressable accessibilityRole="button" disabled={busy || disabled} onPress={onPress}
      style={({ pressed }) => [styles.button, kind === "main" && styles.main, kind === "accent" && { backgroundColor: colors.accent }, kind === "outline" && styles.outline, disabled && styles.disabled, (pressed || busy) && { opacity: 0.6 }]}>
      {busy ? <ActivityIndicator color={color} /> : <>{icon}<Text style={[styles.buttonText, { color }]}>{label}</Text></>}
    </Pressable>
  );
}

/** The app's symbol and name. */
export function Brand() {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginTop: 32 }}>
      <Svg width={48} height={48} viewBox="0 0 100 100">
        <Path fill={colors.brand} d="M22 0h56a22 22 0 0 1 22 22v56a22 22 0 0 1-22 22H22A22 22 0 0 1 0 78V22A22 22 0 0 1 22 0z" />
        <G transform="rotate(-12 50 50)">
          <Path fill={colors.accent} d="M21 23H79a9 9 0 0 1 9 9V42a8 8 0 0 0 0 16V68a9 9 0 0 1-9 9H21a9 9 0 0 1-9-9V58a8 8 0 0 0 0-16V32a9 9 0 0 1 9-9z" />
          <Path fill={colors.brand} d="M42 39.5c0-2.4 2.6-3.8 4.6-2.6l17 10.5c1.9 1.2 1.9 4 0 5.2l-17 10.5c-2 1.2-4.6-.2-4.6-2.6z" />
        </G>
      </Svg>
      <Text style={styles.percent}>Perk<Text style={{ color: colors.accent }}>Play</Text></Text>
    </View>
  );
}

/** The dark card for the most important number of a screen. */
export function Hero({ label, value, children }: { label: string; value: string; children?: ReactNode }) {
  const { lang } = useApp();
  return (
    <View style={styles.hero}>
      <View style={styles.rings}>
        <Svg width={230} height={230} viewBox="0 0 230 230" fill="none" stroke="#fff">
          <Circle cx={150} cy={50} r={60} strokeOpacity={0.14} />
          <Circle cx={150} cy={50} r={95} strokeOpacity={0.09} />
          <Circle cx={150} cy={50} r={130} strokeOpacity={0.05} />
        </Svg>
      </View>
      <Text style={[styles.heroText, { writingDirection: lang === "ar" ? "rtl" : "ltr" }]}>{label}</Text>
      <Text style={styles.heroValue}>{value}</Text>
      {children}
    </View>
  );
}

/** Text on the dark card. */
export function HeroText({ children }: { children: ReactNode }) {
  const { lang } = useApp();
  return <Text style={[styles.heroText, { writingDirection: lang === "ar" ? "rtl" : "ltr" }]}>{children}</Text>;
}

export function Pill({ children, quiet }: { children: ReactNode; quiet?: boolean }) {
  return (
    <View style={[styles.pill, quiet && { backgroundColor: colors.ground }]}>
      <Text style={[styles.pillText, quiet && { color: colors.muted }]}>{children}</Text>
    </View>
  );
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={{ gap: 4 }}>
      <Txt muted>{label}</Txt>
      <TextInput accessibilityLabel={label} style={styles.input} placeholderTextColor={colors.muted} {...props} />
    </View>
  );
}

export function Txt({ children, muted, error, title }: {
  children: ReactNode; muted?: boolean; error?: boolean; title?: boolean;
}) {
  const { lang } = useApp();
  return (
    <Text accessibilityRole={error ? "alert" : title ? "header" : undefined}
      style={[styles.text, { writingDirection: lang === "ar" ? "rtl" : "ltr" },
        muted && { color: colors.muted, fontSize: 14 }, error && { color: colors.bad }, title && styles.title]}>
      {children}
    </Text>
  );
}

/** A few options of which one is chosen. */
export function Choice<T extends string>({ label, options, value, onChange }: {
  label: string; options: { value: T; label: string }[]; value: T; onChange: (value: T) => void;
}) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ gap: 6 }}>
      <Txt muted>{label}</Txt>
      {options.map((option) => (
        <Pressable key={option.value} accessibilityRole="radio" accessibilityState={{ checked: option.value === value }} aria-checked={option.value === value}
          onPress={() => onChange(option.value)} style={[styles.option, option.value === value && styles.chosen]}>
          <View style={[styles.dot, option.value === value && styles.dotChosen]} />
          <View style={{ flex: 1 }}><Txt>{option.label}</Txt></View>
        </Pressable>
      ))}
    </View>
  );
}

export function Card({ children }: { children: ReactNode }) {
  return <View style={styles.card}>{children}</View>;
}

export function formatDay(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { timeZone: "Asia/Beirut", day: "numeric", month: "short" });
}

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ground },
  content: { padding: 16, gap: 12 },
  card: { backgroundColor: colors.paper, borderColor: colors.line, borderWidth: 1, borderRadius: 16, padding: 18, gap: 10 },
  text: { fontSize: 16, color: colors.ink },
  title: { fontSize: 18, fontWeight: "700" },
  percent: { fontSize: 28, fontWeight: "800", color: colors.brand },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  hero: { backgroundColor: colors.brand, borderRadius: 22, padding: 22, gap: 6, overflow: "hidden" },
  rings: { position: "absolute", top: 0, end: 0, pointerEvents: "none" },
  heroText: { fontSize: 14, lineHeight: 20, color: colors.onBrand },
  heroValue: { alignSelf: "flex-start", fontSize: 38, fontWeight: "700", color: "#fff" },
  tile: { width: 46, height: 46, borderRadius: 13, backgroundColor: colors.tint, alignItems: "center", justifyContent: "center" },
  pill: { alignSelf: "flex-start", backgroundColor: colors.tint, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  pillText: { fontSize: 12, fontWeight: "600", color: colors.success },
  button: { minHeight: 48, borderRadius: 10, flexDirection: "row", gap: 10, alignItems: "center", justifyContent: "center", paddingHorizontal: 16 },
  main: { backgroundColor: colors.brand },
  disabled: { backgroundColor: colors.line },
  outline: { borderColor: colors.control, borderWidth: 1 },
  buttonText: { fontSize: 16, fontWeight: "600" },
  option: { minHeight: 48, flexDirection: "row", gap: 10, alignItems: "center", borderColor: colors.control, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  chosen: { borderColor: colors.brand, backgroundColor: colors.tint },
  dot: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: colors.control },
  dotChosen: { borderColor: colors.brand, borderWidth: 6 },
  input: { backgroundColor: colors.paper, borderColor: colors.control, borderWidth: 1, borderRadius: 10, padding: 12, fontSize: 16, color: colors.ink },
});
