import { Stack } from "expo-router";
import { memo, useState } from "react";
import { View } from "react-native";
import { COLUMNS, COMBO_PICKS, ROWS, TRAY, isCovered, pick, startTiles, stepTiles, type Tile } from "../../lib/games/tiles";
import { Icon } from "../../lib/games/icons";
import { GameFrame, Piece, TapArea, field, useFrames, useScale, useStage } from "../../lib/games/ui";
import { useApp } from "../../lib/session";

const TILE = 54;
const SLOT = 47;
const FIELD = { width: 360, height: 510 };
const BOARD = { x: (FIELD.width - COLUMNS * TILE) / 2, y: 20 };
const TRAY_AT = { x: (FIELD.width - TRAY * SLOT) / 2, y: BOARD.y + ROWS * TILE + 28 };

const Face = memo(function Face({ kind, size, covered }: { kind: number; size: number; covered?: boolean }) {
  return (
    <Piece x={0} y={0} width={size} height={size} color="#c9b48c" radius={size * 0.16}>
      <View style={{ height: size * 0.92, borderRadius: size * 0.16, backgroundColor: "#fffaf0", borderWidth: 1, borderColor: "#d8c7a4", alignItems: "center", justifyContent: "center" }}>
        <Icon kind={kind} size={size * 0.62} />
      </View>
      {covered && <Piece x={0} y={0} width={size} height={size} color="rgba(40,50,45,0.45)" radius={size * 0.16} />}
    </Piece>
  );
});

export default function TilesScreen() {
  const { t } = useApp();
  const { stage, finish } = useStage("tiles");
  const [game, setGame] = useState(() => startTiles(1));
  const [started, setStarted] = useState(false);
  const scale = useScale(FIELD.width, FIELD.height, 90);
  const playing = started && !game.over;
  useFrames(game.flash !== null || game.bonus.notice !== null, (dt) => setGame((g) => stepTiles(g, dt)));

  function onPick(tile: Tile) {
    const next = pick(game, tile.id);
    setGame(next);
    if (next.won) finish();
  }

  const s = (n: number) => n * scale;
  const size = s(TILE - 2);
  return (
    <>
      <Stack.Screen options={{ title: t.tilesGame }} />
      <GameFrame name="tiles" score={game.score} bonus={game.bonus} comboLeft={1 - game.idle / COMBO_PICKS} help={t.tilesHelp} stage={stage} won={game.won}
        phase={playing ? "playing" : started ? "over" : "ready"} onStart={() => { setGame(startTiles(stage)); setStarted(true); }}>
        <View style={[field, { width: s(FIELD.width), height: s(FIELD.height), backgroundColor: "#d5e8d0" }]}>
          {started && [...game.board].sort((a, b) => a.layer - b.layer || a.y - b.y).map((tile) => {
            const covered = isCovered(tile, game.board);
            return (
              <Piece key={tile.id} x={s(BOARD.x + (tile.x * TILE) / 2)} y={s(BOARD.y + (tile.y * TILE) / 2)} width={size} height={size}>
                <TapArea label={t.tileNames[tile.kind]} disabled={!playing || covered} onTap={() => onPick(tile)} style={{ width: size, height: size }}>
                  <Face kind={tile.kind} size={size} covered={covered} />
                </TapArea>
              </Piece>
            );
          })}
          <Piece x={s(TRAY_AT.x - 6)} y={s(TRAY_AT.y - 6)} width={s(TRAY * SLOT + 12)} height={s(SLOT + 12)} color="#8a6a45" radius={s(12)} />
          {Array.from({ length: TRAY }, (_, i) => (
            <Piece key={i} x={s(TRAY_AT.x + i * SLOT + 1)} y={s(TRAY_AT.y + 1)} width={s(SLOT - 2)} height={s(SLOT - 2)} color="#75583a" radius={s(8)} />
          ))}
          {game.tray.map((tile, i) => (
            <Piece key={tile.id} x={s(TRAY_AT.x + i * SLOT + 1)} y={s(TRAY_AT.y + 1)} width={s(SLOT - 2)} height={s(SLOT - 2)}>
              <Face kind={tile.kind} size={s(SLOT - 2)} />
            </Piece>
          ))}
          {/* The matched tiles rise out of the tray while they fade. */}
          {game.flash && [0, 1, 2].map((i) => (
            <Piece key={`f${i}`} x={s(TRAY_AT.x + (game.flash!.at + i) * SLOT + 1)} y={s(TRAY_AT.y - 40 + game.flash!.left * 130)}
              width={s(SLOT - 2)} height={s(SLOT - 2)} opacity={Math.min(1, game.flash!.left * 4)}>
              <Face kind={game.flash!.kind} size={s(SLOT - 2)} />
            </Piece>
          ))}
        </View>
      </GameFrame>
    </>
  );
}
