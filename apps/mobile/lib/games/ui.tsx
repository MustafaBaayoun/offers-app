import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AppState, Text, View, useWindowDimensions, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRoundPoints } from "../rounds";
import { useApp } from "../session";
import { Button, Card, Txt, colors, styles } from "../ui";
import { level, multiplierText, type Bonus } from "./bonus";

export const GAMES = ["bird", "road", "tower", "blocks", "tiles", "jars"] as const;
export type GameName = (typeof GAMES)[number];

export async function loadBest(game: GameName): Promise<number> {
  const best = await AsyncStorage.getItem(`best-score:${game}`);
  if (best !== null) return Number(best) || 0;
  // Older versions gave 1 for each pipe or row, and now it is 10.
  return Number(await AsyncStorage.getItem(`best:${game}`)) * 10 || 0;
}

/** The player's board number in a game with boards. It goes up each time finish is called, and is kept on the phone. */
export function useStage(game: GameName): { stage: number; finish: () => void } {
  const [stage, setStage] = useState(1);
  useEffect(() => { AsyncStorage.getItem(`stage:${game}`).then((saved) => setStage(Number(saved) || 1)); }, [game]);
  function finish() {
    setStage(stage + 1);
    AsyncStorage.setItem(`stage:${game}`, String(stage + 1));
  }
  return { stage, finish };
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

const HEART = "#c2304a";
const COMBO_COLORS = [colors.muted, colors.brand, "#2b6cb0", "#6b4fa0", "#b4470f"]; // From the lowest multiplier to the highest.

type Phase = "ready" | "playing" | "over";

export function GameFrame({ name, phase, score, bonus, comboLeft, help, stage, won, onStart, children, controls }: {
  name: GameName; phase: Phase; score: number; bonus: Bonus;
  /** How much of the time to keep the combo is left, from 0 to 1. Leave it out if the combo has no time limit. */
  comboLeft?: number; help: string;
  /** The next board to play, in a game with boards. */
  stage?: number;
  /** The round ended because the board was cleared. */
  won?: boolean; onStart: () => void; children: ReactNode; controls?: ReactNode;
}) {
  const { lang, t } = useApp();
  const [best, setBest] = useState(0);
  const [locked, setLocked] = useState(false);
  const earned = useRoundPoints(phase);
  const comboColor = COMBO_COLORS[Math.ceil(level(bonus.combo) / 2.5)];

  useEffect(() => { loadBest(name).then(setBest); }, [name]);

  useEffect(() => {
    if (phase !== "over") return;
    setBest((old) => {
      if (score > old) AsyncStorage.setItem(`best-score:${name}`, String(score));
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
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <Text style={styles.percent} accessibilityLabel={`${t.score} ${score}`}>{score}</Text>
          {phase === "playing" && bonus.combo > 0 && (
            <Text style={{ backgroundColor: comboColor, color: "#fff", fontWeight: "700", borderRadius: 12, overflow: "hidden", paddingHorizontal: 10, paddingVertical: 3 }}>
              {t.combo} {bonus.combo}{level(bonus.combo) > 0 ? ` · ${multiplierText(bonus.combo)}` : ""}
            </Text>
          )}
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          {bonus.hearts > 0 && (
            <Text style={{ color: HEART, fontSize: 18 }} accessibilityLabel={`${t.secondChances} ${bonus.hearts}`}>{"♥".repeat(bonus.hearts)}</Text>
          )}
          <Txt muted>{t.best}: {best}</Txt>
        </View>
      </View>
      <View>
        {children}
        {phase === "playing" && (
          <View style={{ position: "absolute", top: 0, start: 0, end: 0, alignItems: "center", pointerEvents: "none" }}>
            <View style={{ height: 6, marginTop: 8, alignSelf: "stretch", marginHorizontal: 12 }}>
              <View style={{ height: 6, borderRadius: 3, width: `${bonus.combo > 0 ? (comboLeft ?? 0) * 100 : 0}%`, backgroundColor: comboColor }} />
            </View>
            {bonus.notice && (
              <Text accessibilityLiveRegion="polite" style={{
                marginTop: 16, backgroundColor: bonus.notice.kind === "multiplier" ? comboColor : HEART, color: "#fff",
                fontSize: 20, fontWeight: "800", borderRadius: 18, overflow: "hidden", paddingHorizontal: 16, paddingVertical: 6,
              }}>
                {bonus.notice.kind === "multiplier" ? `${t.combo} ${multiplierText(bonus.combo)}` : bonus.notice.kind === "heart" ? `♥ ${t.heartEarned}` : `♥ ${t.saved}`}
              </Text>
            )}
          </View>
        )}
        {phase !== "playing" && (
          <View style={{ position: "absolute", top: 0, bottom: 0, start: 0, end: 0, justifyContent: "center", padding: 24 }}>
            <Card>
              <Txt title>{phase === "ready" ? stage ? `${t.board} ${stage}` : t.ready : won ? t.cleared : `${t.score}: ${score}`}</Txt>
              {phase === "over" && won && <Txt>{t.score}: {score}</Txt>}
              {phase === "over" && earned?.result === "granted" && (
                <Text style={{ fontSize: 18, fontWeight: "700", color: colors.brand, writingDirection: lang === "ar" ? "rtl" : "ltr" }}>{t.roundEarned(earned.points)}</Text>
              )}
              {phase === "over" && earned?.result === "too_short" && <Txt muted>{t.roundTooShort}</Txt>}
              {phase === "over" && earned?.result === "daily_limit" && <Txt muted>{t.roundsDone}</Txt>}
              {phase === "over" && earned?.result === "ad_needed" && <Txt muted>{t.adNeeded}</Txt>}
              {phase === "over" && bonus.longest > 0 && <Txt>{t.longestCombo}: {bonus.longest}</Txt>}
              {phase === "over" && bonus.extra > 0 && <Txt>{t.comboBonus}: {bonus.extra}</Txt>}
              <Txt muted>{help}</Txt>
              {phase === "ready" && <Txt muted>{t.heartHelp}</Txt>}
              <Button label={phase === "ready" ? t.play : won ? `${t.board} ${stage}` : t.playAgain} busy={locked} onPress={onStart} />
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
export function Piece({ x, y, width, height, color, radius = 0, rotate = 0, opacity = 1, children }: {
  x: number; y: number; width: number; height: number; color?: string; radius?: number; rotate?: number; opacity?: number; children?: ReactNode;
}) {
  return (
    <View style={{
      position: "absolute", left: 0, top: 0, width, height, backgroundColor: color, borderRadius: radius, opacity,
      transform: [{ translateX: x }, { translateY: y }, { rotate: `${rotate}deg` }],
    }}>
      {children}
    </View>
  );
}

export const field: ViewStyle = { direction: "ltr", overflow: "hidden", borderRadius: 16, borderWidth: 1, borderColor: colors.line };
