import { Stack } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { CAR_LENGTH, COLUMNS, COMBO_SECONDS, carPositions, move, startRoad, stepRoad, type Move } from "../../lib/games/road";
import { GameFrame, Piece, TapArea, field, useFrames, useScale } from "../../lib/games/ui";
import { useApp } from "../../lib/session";
import { colors } from "../../lib/ui";

const ROWS = 9;
const BEHIND = 2; // Rows visible behind the chicken.
const CARS = ["#c8452f", "#2b6cb0", "#e0a526", "#6b4fa0"];
const ARROWS: Record<Move, string> = {
  left: "M15 5l-7 7 7 7", right: "M9 5l7 7-7 7", up: "M5 15l7-7 7 7", down: "M5 9l7 7 7-7",
};

export default function RoadScreen() {
  const { t } = useApp();
  const [game, setGame] = useState(() => startRoad());
  const [started, setStarted] = useState(false);
  const cell = useScale(COLUMNS, ROWS, 170);
  const playing = started && !game.over;
  useFrames(playing, (dt) => setGame((g) => stepRoad(g, dt)));

  const first = Math.max(0, game.row - BEHIND);
  const top = (row: number) => (ROWS - 1 - (row - first)) * cell;
  const go = (direction: Move) => setGame((g) => move(g, direction));
  const label: Record<Move, string> = { left: t.left, right: t.right, up: t.forward, down: t.back };

  return (
    <>
      <Stack.Screen options={{ title: t.roadGame }} />
      <GameFrame name="road" score={game.score} bonus={game.bonus} comboLeft={game.comboLeft / COMBO_SECONDS} help={t.roadHelp}
        phase={playing ? "playing" : started ? "over" : "ready"}
        onStart={() => { setGame(startRoad()); setStarted(true); }}
        controls={
          <View style={{ direction: "ltr", flexDirection: "row", gap: 10 }}>
            {(["left", "down", "up", "right"] as Move[]).map((direction) => (
              <TapArea key={direction} label={label[direction]} disabled={!playing} onTap={() => go(direction)}
                style={{
                  width: 72, height: 60, borderRadius: 12, alignItems: "center", justifyContent: "center",
                  backgroundColor: colors.brand, opacity: playing ? 1 : 0.4,
                }}>
                <Svg width={28} height={28} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
                  <Path d={ARROWS[direction]} />
                </Svg>
              </TapArea>
            ))}
          </View>
        }>
        <TapArea label={t.forward} disabled={!playing} onTap={() => go("up")}
          style={[field, { width: COLUMNS * cell, height: ROWS * cell, backgroundColor: "#8cc084" }]}>
          {game.lanes.slice(first, first + ROWS).map((lane, i) => {
            const row = first + i;
            return (
              <View key={row}>
                <Piece x={0} y={top(row)} width={COLUMNS * cell} height={cell + 1}
                  color={lane.road ? "#4a5350" : row % 2 ? "#8cc084" : "#97c98f"} />
                {lane.road && carPositions(lane, game.time).map((x, n) => (
                  <Piece key={n} x={x * cell} y={top(row) + cell * 0.18} width={CAR_LENGTH * cell} height={cell * 0.64}
                    color={CARS[lane.color]} radius={cell * 0.16}>
                    <Piece x={(lane.speed > 0 ? 0.85 : 0.35) * cell} y={cell * 0.08} width={cell * 0.3} height={cell * 0.48}
                      color="#dcecf2" radius={cell * 0.06} />
                  </Piece>
                ))}
              </View>
            );
          })}
          <Piece x={(game.column + 0.2) * cell} y={top(game.row) + cell * 0.2} width={cell * 0.6} height={cell * 0.6} color="#fff" radius={cell * 0.3}
            opacity={game.bonus.safe > 0 ? 0.5 : 1}>
            <Piece x={cell * 0.22} y={-cell * 0.1} width={cell * 0.16} height={cell * 0.16} color="#d9542b" radius={cell * 0.08} />
            <Piece x={cell * 0.14} y={cell * 0.14} width={cell * 0.08} height={cell * 0.08} color="#17201c" radius={cell * 0.04} />
            <Piece x={cell * 0.38} y={cell * 0.14} width={cell * 0.08} height={cell * 0.08} color="#17201c" radius={cell * 0.04} />
            <Piece x={cell * 0.24} y={cell * 0.24} width={cell * 0.12} height={cell * 0.1} color="#f2b01e" radius={cell * 0.04} />
          </Piece>
        </TapArea>
      </GameFrame>
    </>
  );
}
