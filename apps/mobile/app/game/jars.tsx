import { Stack } from "expo-router";
import { memo, useState } from "react";
import { View } from "react-native";
import { ICON_COLORS, Icon } from "../../lib/games/icons";
import { CAPACITY, isDone, restart, startJars, stepJars, tapJar, undo, type Jar } from "../../lib/games/jars";
import { GameFrame, Piece, TapArea, field, useFrames, useScale, useStage } from "../../lib/games/ui";
import { useApp } from "../../lib/session";
import { Button } from "../../lib/ui";

const FIELD = { width: 360, height: 460 };
const JAR = { width: 42, unit: 36, glass: 3, neck: 12 };
const JAR_HEIGHT = CAPACITY * JAR.unit + JAR.neck + JAR.glass;
const ROW_Y = [48, 262];

const JarView = memo(function JarView({ jar, scale, selected }: { jar: Jar; scale: number; selected: boolean }) {
  const s = (n: number) => n * scale;
  const done = isDone(jar);
  return (
    <>
      <View style={{
        width: s(JAR.width), height: s(JAR_HEIGHT), overflow: "hidden", backgroundColor: "rgba(255,255,255,0.75)",
        borderWidth: s(JAR.glass), borderTopWidth: 0, borderColor: selected ? "#17201c" : "#8fa3ae",
        borderBottomLeftRadius: s(14), borderBottomRightRadius: s(14),
      }}>
        {jar.map((color, i) => (
          <View key={i} style={{
            position: "absolute", left: 0, right: 0, bottom: s(i * JAR.unit), height: s(JAR.unit) + 1,
            backgroundColor: ICON_COLORS[color], alignItems: "center", justifyContent: "center",
          }}>
            <Icon kind={color} size={s(18)} color="rgba(255,255,255,0.8)" />
          </View>
        ))}
      </View>
      <Piece x={s(-3)} y={s(done ? -8 : -4)} width={s(JAR.width + 6)} height={s(done ? 14 : 6)} radius={s(3)} color={done ? "#b98a4e" : selected ? "#17201c" : "#8fa3ae"} />
    </>
  );
});

export default function JarsScreen() {
  const { t } = useApp();
  const { stage, finish } = useStage("jars");
  const [game, setGame] = useState(() => startJars(1));
  const [started, setStarted] = useState(false);
  const scale = useScale(FIELD.width, FIELD.height, 150);
  const playing = started && !game.over;
  useFrames(playing && game.bonus.notice !== null, (dt) => setGame((g) => stepJars(g, dt)));

  function onTap(index: number) {
    const next = tapJar(game, index);
    setGame(next);
    if (next.won) finish();
  }

  const s = (n: number) => n * scale;
  const columns = Math.ceil(game.jars.length / 2);
  return (
    <>
      <Stack.Screen options={{ title: t.jarsGame }} />
      <GameFrame name="jars" score={game.score} bonus={game.bonus} help={t.jarsHelp} stage={stage} won={game.won}
        phase={playing ? "playing" : started ? "over" : "ready"} onStart={() => { setGame(startJars(stage)); setStarted(true); }}
        controls={
          <View style={{ flexDirection: "row", gap: 12, opacity: playing ? 1 : 0.4 }}>
            <Button kind="outline" label={t.undo} onPress={() => { if (playing) setGame(undo); }} />
            <Button kind="outline" label={t.restart} onPress={() => { if (playing) setGame(restart); }} />
          </View>
        }>
        <View style={[field, { width: s(FIELD.width), height: s(FIELD.height), backgroundColor: "#e6eef5" }]}>
          {started && game.jars.map((jar, i) => {
            const row = i < columns ? 0 : 1;
            const count = row ? game.jars.length - columns : columns;
            const step = FIELD.width / count;
            const selected = game.selected === i;
            const x = (i - row * columns + 0.5) * step - JAR.width / 2;
            return (
              <Piece key={i} x={s(x - 4)} y={s(ROW_Y[row] - 14)} width={s(JAR.width + 8)} height={s(JAR_HEIGHT + 22)}>
                <TapArea label={`${t.jar} ${i + 1}: ${jar.map((c) => t.colorNames[c]).reverse().join(", ") || t.empty}`} disabled={!playing} onTap={() => onTap(i)}
                  style={{ width: s(JAR.width + 8), height: s(JAR_HEIGHT + 22) }}>
                  <Piece x={s(4)} y={s(selected ? 0 : 14)} width={s(JAR.width)} height={s(JAR_HEIGHT)}><JarView jar={jar} scale={scale} selected={selected} /></Piece>
                </TapArea>
              </Piece>
            );
          })}
        </View>
      </GameFrame>
    </>
  );
}
