import { Stack } from "expo-router";
import { memo, useRef, useState } from "react";
import { View, type GestureResponderEvent } from "react-native";
import { COMBO_MOVES, SIZE, canPlace, fits, place, startBlocks, stepBlocks, type Shape } from "../../lib/games/blocks";
import { GameFrame, Piece, field, useFrames, useScale } from "../../lib/games/ui";
import { useApp } from "../../lib/session";

const CELL = 42;
const MARGIN = 12;
const TOP = 22; // Leaves room for the combo bar.
const FIELD = { width: SIZE * CELL + 2 * MARGIN, height: 510 };
const TRAY = { y: SIZE * CELL + TOP + MARGIN, slot: FIELD.width / 3, scale: 0.5 };
const LIFT = 46; // How far a dragged piece floats above the finger, so the hand does not hide it.
const COLORS = ["", "#e2574c", "#ef9a2e", "#37a169", "#2f86c9", "#8a63c7", "#d6609a"];

const Cell = memo(function Cell({ x, y, size, color, opacity }: { x: number; y: number; size: number; color: string; opacity?: number }) {
  return (
    <Piece x={x + size * 0.03} y={y + size * 0.03} width={size * 0.94} height={size * 0.94} color={color} radius={size * 0.16} opacity={opacity}>
      <Piece x={size * 0.12} y={size * 0.1} width={size * 0.7} height={size * 0.14} color="rgba(255,255,255,0.35)" radius={size * 0.07} />
    </Piece>
  );
});

const Board = memo(function Board({ board, scale }: { board: number[]; scale: number }) {
  const s = (n: number) => n * scale;
  return board.map((color, i) => {
    const x = s(MARGIN + (i % SIZE) * CELL);
    const y = s(TOP + Math.floor(i / SIZE) * CELL);
    return color
      ? <Cell key={i} x={x} y={y} size={s(CELL)} color={COLORS[color]} />
      : <Piece key={i} x={x + s(1)} y={y + s(1)} width={s(CELL - 2)} height={s(CELL - 2)} color="#dfe9e2" radius={s(6)} />;
  });
});

const ShapeView = memo(function ShapeView({ shape, cell, opacity }: { shape: Shape; cell: number; opacity?: number }) {
  return shape.cells.map(([x, y]) => <Cell key={`${x},${y}`} x={x * cell} y={y * cell} size={cell} color={COLORS[shape.color]} opacity={opacity} />);
});

type Drag = { slot: number; x: number; y: number };

export default function BlocksScreen() {
  const { t } = useApp();
  const [game, setGame] = useState(startBlocks);
  const [started, setStarted] = useState(false);
  const [drag, setDrag] = useState<Drag | null>(null);
  const grab = useRef<{ slot: number; x: number; y: number; pageX: number; pageY: number } | null>(null);
  const scale = useScale(FIELD.width, FIELD.height, 90);
  const playing = started && !game.over;
  useFrames(game.flash !== null || game.bonus.notice !== null, (dt) => setGame((g) => stepBlocks(g, dt)));

  const s = (n: number) => n * scale;

  function onGrant({ nativeEvent: e }: GestureResponderEvent) {
    const x = e.locationX / scale;
    const y = e.locationY / scale;
    const slot = Math.min(2, Math.max(0, Math.floor(x / TRAY.slot)));
    if (y < TRAY.y || !game.tray[slot]) return;
    grab.current = { slot, x, y, pageX: e.pageX, pageY: e.pageY };
    setDrag({ slot, x, y });
  }
  // Follows the finger by its place on the page, which stays right outside the field too.
  function follow({ nativeEvent: e }: GestureResponderEvent): Drag | null {
    const from = grab.current;
    return from && { slot: from.slot, x: from.x + (e.pageX - from.pageX) / scale, y: from.y + (e.pageY - from.pageY) / scale };
  }
  function target({ slot, x, y }: Drag) {
    const shape = game.tray[slot];
    if (!shape) return null;
    const left = x - (shape.width * CELL) / 2;
    const top = y - LIFT - shape.height * CELL;
    const column = Math.round((left - MARGIN) / CELL);
    const row = Math.round((top - TOP) / CELL);
    return { shape, left, top, column, row, ok: fits(game.board, shape, column, row) };
  }
  function onRelease(event: GestureResponderEvent) {
    const last = follow(event);
    const to = last && target(last);
    if (last && to?.ok) setGame(place(game, last.slot, to.column, to.row));
    stopDrag();
  }
  function stopDrag() {
    grab.current = null;
    setDrag(null);
  }

  const held = playing && drag ? target(drag) : null;
  return (
    <>
      <Stack.Screen options={{ title: t.blocksGame, gestureEnabled: false }} />
      <GameFrame name="blocks" score={game.score} bonus={game.bonus} comboLeft={1 - game.idle / COMBO_MOVES} help={t.blocksHelp}
        phase={playing ? "playing" : started ? "over" : "ready"} onStart={() => { stopDrag(); setGame(startBlocks()); setStarted(true); }}>
        <View accessibilityLabel={t.blocksHelp} onStartShouldSetResponder={() => playing} onResponderTerminationRequest={() => false}
          onResponderGrant={onGrant} onResponderMove={(e) => { const next = follow(e); if (next) setDrag(next); }}
          onResponderRelease={onRelease} onResponderTerminate={stopDrag}
          style={[field, { width: s(FIELD.width), height: s(FIELD.height), backgroundColor: "#f3f8f4" }]}>
          {/* Nothing inside takes touches, so the place of a touch is always measured from the field. */}
          <View style={{ pointerEvents: "none", width: s(FIELD.width), height: s(FIELD.height) }}>
            <Board board={game.board} scale={scale} />
            {held?.ok && (
              <Piece x={s(MARGIN + held.column * CELL)} y={s(TOP + held.row * CELL)} width={0} height={0}>
                <ShapeView shape={held.shape} cell={s(CELL)} opacity={0.4} />
              </Piece>
            )}
            {game.flash?.cells.map(({ index, color }) => (
              <Cell key={index} x={s(MARGIN + (index % SIZE) * CELL)} y={s(TOP + Math.floor(index / SIZE) * CELL)} size={s(CELL)}
                color={COLORS[color]} opacity={Math.min(1, game.flash!.left * 3)} />
            ))}
            {game.tray.map((shape, slot) => shape && !(held && drag?.slot === slot) && (
              <Piece key={slot} width={0} height={0} opacity={canPlace(game.board, shape) ? 1 : 0.35}
                x={s(slot * TRAY.slot + (TRAY.slot - shape.width * CELL * TRAY.scale) / 2)}
                y={s(TRAY.y + (FIELD.height - TRAY.y - shape.height * CELL * TRAY.scale) / 2)}>
                <ShapeView shape={shape} cell={s(CELL * TRAY.scale)} />
              </Piece>
            ))}
            {held && (
              <Piece x={s(held.left)} y={s(held.top)} width={0} height={0}><ShapeView shape={held.shape} cell={s(CELL)} /></Piece>
            )}
          </View>
        </View>
      </GameFrame>
    </>
  );
}
