import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AppState, Text, View, useWindowDimensions, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "../session";
import { Button, Card, Txt, colors, styles } from "../ui";

export type GameName = "bird" | "road";

export async function loadBest(game: GameName): Promise<number> {
  return Number(await AsyncStorage.getItem(`best:${game}`)) || 0;
}

/** Calls onFrame with the seconds since the last frame, while running and while the app is open. */
export function useFrames(running: boolean, onFrame: (dt: number) => void) {
  const callback = useRef(onFrame);
  useEffect(() => { callback.current = onFrame; });
  useEffect(() => {
    if (!running) return;
    let last: number | null = null;
    let id = requestAnimationFrame(function frame(now) {
      // A long pause, such as a phone call, must not become one huge step.
      if (last !== null) callback.current(Math.min((now - last) / 1000, 1 / 20));
      last = now;
      id = requestAnimationFrame(frame);
    });
    const app = AppState.addEventListener("change", () => { last = null; });
    return () => { cancelAnimationFrame(id); app.remove(); };
  }, [running]);
}

/** The largest size, in points per game unit, at which a field fits on the screen. */
export function useScale(width: number, height: number, reserved: number): number {
  const screen = useWindowDimensions();
  const insets = useSafeAreaInsets();
  // 64 is the navigation bar, 32 the side margins.
  const free = screen.height - insets.top - insets.bottom - 64 - reserved;
  return Math.max(0.1, Math.min((Math.min(screen.width, 480) - 32) / width, free / height));
}

type Phase = "ready" | "playing" | "over";

export function GameFrame({ name, phase, score, help, onStart, children, controls }: {
  name: GameName; phase: Phase; score: number; help: string; onStart: () => void; children: ReactNode; controls?: ReactNode;
}) {
  const { t } = useApp();
  const [best, setBest] = useState(0);
  const [locked, setLocked] = useState(false);

  useEffect(() => { loadBest(name).then(setBest); }, [name]);

  useEffect(() => {
    if (phase !== "over") return;
    setBest((old) => {
      if (score > old) AsyncStorage.setItem(`best:${name}`, String(score));
      return Math.max(old, score);
    });
    // The last taps of a round must not press "Play again".
    setLocked(true);
    const timer = setTimeout(() => setLocked(false), 500);
    return () => clearTimeout(timer);
  }, [phase, score, name]);

  return (
    <View style={[styles.screen, { alignItems: "center", paddingVertical: 12, gap: 12 }]}>
      <View style={[styles.row, { width: "100%", maxWidth: 480, paddingHorizontal: 16 }]}>
        <Text style={styles.percent} accessibilityLabel={`${t.score} ${score}`}>{score}</Text>
        <Txt muted>{t.best}: {best}</Txt>
      </View>
      <View>
        {children}
        {phase !== "playing" && (
          <View style={{ position: "absolute", top: 0, bottom: 0, start: 0, end: 0, justifyContent: "center", padding: 24 }}>
            <Card>
              <Txt title>{phase === "over" ? `${t.score}: ${score}` : t.ready}</Txt>
              <Txt muted>{help}</Txt>
              <Button label={phase === "over" ? t.playAgain : t.play} busy={locked} onPress={onStart} />
            </Card>
          </View>
        )}
      </View>
      {controls}
    </View>
  );
}

/**
 * Reacts the moment a finger lands. Pressable waits before onPressIn on the web, and misses quick taps
 * while the screen redraws every frame.
 */
export function TapArea({ label, disabled, onTap, style, children }: {
  label: string; disabled: boolean; onTap: () => void; style: ViewStyle | ViewStyle[]; children: ReactNode;
}) {
  return (
    <View accessible accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }}
      accessibilityActions={[{ name: "activate" }]} onAccessibilityAction={() => { if (!disabled) onTap(); }}
      onStartShouldSetResponder={() => !disabled} onResponderGrant={onTap} style={style}>
      {children}
    </View>
  );
}

/** A piece of the game, placed from the top left in every language. */
export function Piece({ x, y, width, height, color, radius = 0, rotate = 0, children }: {
  x: number; y: number; width: number; height: number; color?: string; radius?: number; rotate?: number; children?: ReactNode;
}) {
  return (
    <View style={{
      position: "absolute", left: 0, top: 0, width, height, backgroundColor: color, borderRadius: radius,
      transform: [{ translateX: x }, { translateY: y }, { rotate: `${rotate}deg` }],
    }}>
      {children}
    </View>
  );
}

export const field: ViewStyle = { direction: "ltr", overflow: "hidden", borderRadius: 12, borderWidth: 1, borderColor: colors.line };
