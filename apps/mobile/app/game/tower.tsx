import { Stack } from "expo-router";
import { memo, useState } from "react";
import { FIELD, FLOOR_HEIGHT, drop, startTower, stepTower, topFloor } from "../../lib/games/tower";
import { GameFrame, Piece, TapArea, field, useFrames, useScale } from "../../lib/games/ui";
import { useApp } from "../../lib/session";

const COLORS = ["#c8452f", "#d9772b", "#e0a526", "#2f8f63", "#2b6cb0", "#6b4fa0"];
const WINDOW = { width: 12, height: 14, spacing: 24 };
const SHOWN = 16; // Floors to draw, enough to fill the field.

// Does not redraw while only its place changes, so many floors stay cheap.
const Block = memo(function Block({ width, floor, scale, perfect }: { width: number; floor: number; scale: number; perfect?: boolean }) {
  const s = (n: number) => n * scale;
  const windows = Math.floor((width - 8) / WINDOW.spacing);
  const start = (width - windows * WINDOW.spacing + WINDOW.spacing - WINDOW.width) / 2;
  return (
    <Piece x={0} y={0} width={s(width)} height={s(FLOOR_HEIGHT)} color={COLORS[Math.floor(floor / 2) % COLORS.length]} radius={s(3)}>
      {Array.from({ length: Math.max(0, windows) }, (_, i) => (
        <Piece key={i} x={s(start + i * WINDOW.spacing)} y={s(13)} width={s(WINDOW.width)} height={s(WINDOW.height)} color="#fff4cf" radius={s(2)} />
      ))}
      <Piece x={0} y={0} width={s(width)} height={s(5)} color={perfect ? "#ffd84d" : "rgba(0,0,0,0.18)"} radius={s(2)} />
    </Piece>
  );
});

export default function TowerScreen() {
  const { t } = useApp();
  const [game, setGame] = useState(startTower);
  const [started, setStarted] = useState(false);
  const scale = useScale(FIELD.width, FIELD.height, 90);
  const playing = started && !game.over;
  useFrames(playing, (dt) => setGame((g) => stepTower(g, dt)));

  const s = (n: number) => n * scale;
  // Takes the height of a bottom edge above the ground.
  const top = (height: number) => s(FIELD.height - FIELD.ground - FLOOR_HEIGHT - height + game.camera);
  const first = Math.max(0, game.floors.length - SHOWN);
  const { width } = topFloor(game);
  return (
    <>
      <Stack.Screen options={{ title: t.towerGame }} />
      <GameFrame name="tower" score={game.score} bonus={game.bonus} help={t.towerHelp} phase={playing ? "playing" : started ? "over" : "ready"}
        onStart={() => { setGame(startTower()); setStarted(true); }}>
        <TapArea label={t.towerHelp} disabled={!playing} onTap={() => setGame(drop)}
          style={[field, { width: s(FIELD.width), height: s(FIELD.height), backgroundColor: "#cfe9f3" }]}>
          <Piece x={0} y={top(-FLOOR_HEIGHT)} width={s(FIELD.width)} height={s(FIELD.ground)} color="#8cc084" />
          {game.floors.slice(first).map((floor, i) => (
            <Piece key={first + i} x={s(floor.x)} y={top((first + i) * FLOOR_HEIGHT)} width={s(floor.width)} height={s(FLOOR_HEIGHT)}>
              <Block width={floor.width} floor={first + i} scale={scale} perfect={floor.perfect} />
            </Piece>
          ))}
          {game.scraps.map((scrap) => (
            <Piece key={`s${scrap.id}`} x={s(scrap.x)} y={top(scrap.y)} width={s(scrap.width)} height={s(FLOOR_HEIGHT)} opacity={0.7}>
              <Block width={scrap.width} floor={scrap.floor} scale={scale} />
            </Piece>
          ))}
          <Piece x={s(game.block.x)} y={top(game.floors.length * FLOOR_HEIGHT)} width={s(width)} height={s(FLOOR_HEIGHT)}
            opacity={game.bonus.safe > 0 ? 0.5 : 1}>
            <Block width={width} floor={game.floors.length} scale={scale} />
          </Piece>
        </TapArea>
      </GameFrame>
    </>
  );
}
