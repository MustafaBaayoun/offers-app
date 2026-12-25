import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";
import { useApp } from "./session";

export const colors = {
  ink: "#17201c", muted: "#5d6a64", line: "#d9e0dc", paper: "#ffffff", ground: "#f4f7f5", brand: "#0b6b4f", bad: "#a3231f",
};

export function Button({ label, icon, onPress, busy, disabled, kind = "main" }: {
  label: string; icon?: ReactNode; onPress: () => void; busy?: boolean; disabled?: boolean; kind?: "main" | "outline" | "plain" | "danger";
}) {
  const color = disabled ? colors.muted : kind === "main" ? "#fff" : kind === "danger" ? colors.bad : colors.brand;
  return (
    <Pressable accessibilityRole="button" disabled={busy || disabled} onPress={onPress}
      style={({ pressed }) => [styles.button, kind === "main" && styles.main, kind === "outline" && styles.outline, disabled && styles.disabled, (pressed || busy) && { opacity: 0.6 }]}>
      {busy ? <ActivityIndicator color={color} /> : <>{icon}<Text style={[styles.buttonText, { color }]}>{label}</Text></>}
    </Pressable>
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
  card: { backgroundColor: colors.paper, borderColor: colors.line, borderWidth: 1, borderRadius: 12, padding: 16, gap: 10 },
  text: { fontSize: 16, color: colors.ink },
  title: { fontSize: 20, fontWeight: "700" },
  percent: { fontSize: 28, fontWeight: "800", color: colors.brand },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  button: { minHeight: 48, borderRadius: 10, flexDirection: "row", gap: 10, alignItems: "center", justifyContent: "center", paddingHorizontal: 16 },
  main: { backgroundColor: colors.brand },
  disabled: { backgroundColor: "#dce9e3" },
  outline: { borderColor: "#a9b5af", borderWidth: 1 },
  buttonText: { fontSize: 16, fontWeight: "600" },
  option: { minHeight: 48, flexDirection: "row", gap: 10, alignItems: "center", borderColor: "#a9b5af", borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  chosen: { borderColor: colors.brand, backgroundColor: "#e8f3ee" },
  dot: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: "#a9b5af" },
  dotChosen: { borderColor: colors.brand, borderWidth: 6 },
  input: { backgroundColor: colors.paper, borderColor: "#a9b5af", borderWidth: 1, borderRadius: 10, padding: 12, fontSize: 16, color: colors.ink },
});
