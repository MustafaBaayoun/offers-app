// Rules of the tile matching game, free of any drawing code.
import { NO_BONUS, addCombo, award, endCombo, rescue, stepBonus, type Bonus } from "./bonus.ts";

export const TRAY = 7;
export const KINDS = 12;
export const COMBO_PICKS = 6; // Tiles that may be picked without a match before the combo ends.
export const COLUMNS = 6;
export const ROWS = 7;
const FLASH_SECONDS = 0.3;

type Random = () => number;
/** A tile covers 2 by 2 steps, so tiles of the next layer can lie across the corners of four others. */
export type Tile = { id: number; kind: number; x: number; y: number; layer: number };
export type TilesGame = {
  board: Tile[];
  /** The picked tiles, with the same kinds side by side. */
  tray: Tile[];
  /** Tiles picked since the last match. */
  idle: number;
  /** Three tiles that were just matched, for a short flash at their place in the tray. */
  flash: { kind: number; at: number; left: number } | null;
  score: number; bonus: Bonus; over: boolean; won: boolean;
};

/** How big a board is. Every number of tiles is a multiple of 6: pairs for the layout, and threes to match. */
export function boardPlan(stage: number): { tiles: number; layers: number; kinds: number } {
  return {
    tiles: Math.min(78, 36 + stage * 6),
    layers: Math.min(4, 3 + Math.floor(stage / 5)),
    kinds: Math.min(KINDS, 5 + Math.floor(stage / 2)),
  };
}

export function isCovered(tile: Tile, board: Tile[]): boolean {
  return board.some((other) => other.layer > tile.layer && Math.abs(other.x - tile.x) < 2 && Math.abs(other.y - tile.y) < 2);
}

function shuffle<T>(items: T[], random: Random): T[] {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

// Places come in pairs that mirror each other, so every board looks even.
function layerPairs(layer: number): { x: number; y: number }[][] {
  const shift = layer % 2;
  const columns = COLUMNS - shift;
  const rows = ROWS - shift;
  const pairs = [];
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < Math.floor(columns / 2); column++) {
      pairs.push([column, columns - 1 - column].map((c) => ({ x: c * 2 + shift, y: row * 2 + shift })));
    }
  }
  // The middle column of an odd layer mirrors from top to bottom.
  if (shift) for (let row = 0; row < rows / 2; row++) pairs.push([row, rows - 1 - row].map((r) => ({ x: columns, y: r * 2 + shift })));
  return pairs;
}

export function startTiles(stage: number, random: Random = Math.random): TilesGame {
  const { tiles, layers, kinds } = boardPlan(stage);
  const places: Omit<Tile, "kind">[] = [];
  // Upper layers are smaller. They are filled first, and the ground takes what is left.
  for (let layer = layers - 1; layer >= 0; layer--) {
    const share = layer === 0 ? (tiles - places.length) / 2 : Math.round((tiles * (layers - layer)) / (layers * (layers + 1)));
    for (const place of shuffle(layerPairs(layer), random).slice(0, share).flat()) places.push({ ...place, layer, id: places.length });
  }

  // Takes the board apart in a random order and gives out the kinds along the way, two sets of three at a time.
  // That order never needs more than 5 places in the tray, so every board can be cleared.
  let left = places.map((place): Tile => ({ ...place, kind: 0 }));
  const board: Tile[] = [];
  const sets = shuffle(Array.from({ length: tiles / 3 }, (_, i) => i % kinds), random);
  while (left.length) {
    const pair = sets.splice(0, 2);
    for (const kind of shuffle([...pair, ...pair, ...pair], random)) {
      const free = left.filter((tile) => !isCovered(tile, left));
      const tile = free[Math.floor(random() * free.length)];
      board.push({ ...tile, kind });
      left = left.filter((other) => other !== tile);
    }
  }
  board.sort((a, b) => a.id - b.id);
  return { board, tray: [], idle: 0, flash: null, score: 0, bonus: NO_BONUS, over: false, won: false };
}

/** Moves a free tile to the tray. Three of a kind disappear. */
export function pick(game: TilesGame, id: number): TilesGame {
  const tile = game.board.find((t) => t.id === id);
  if (game.over || !tile || isCovered(tile, game.board)) return game;
  const board = game.board.filter((t) => t !== tile);
  const last = game.tray.findLastIndex((t) => t.kind === tile.kind);
  const at = last < 0 ? game.tray.length : last + 1;
  const tray = [...game.tray.slice(0, at), tile, ...game.tray.slice(at)];

  if (tray.filter((t) => t.kind === tile.kind).length === 3) {
    const won = board.length === 0;
    return award({
      ...game, board, tray: tray.filter((t) => t.kind !== tile.kind), idle: 0, won, over: won,
      flash: { kind: tile.kind, at: at - 2, left: FLASH_SECONDS }, bonus: addCombo(game.bonus),
    });
  }
  const idle = game.idle + 1;
  const next = { ...game, board, tray, idle, bonus: idle >= COMBO_PICKS ? endCombo(game.bonus) : game.bonus };
  if (tray.length < TRAY) return next;
  const saved = rescue(next);
  // The second chance puts the whole tray back where it came from.
  return saved.over ? saved : { ...saved, board: [...board, ...tray], tray: [], idle: 0 };
}

export function stepTiles(game: TilesGame, dt: number): TilesGame {
  const { flash } = game;
  return { ...game, bonus: stepBonus(game.bonus, dt), flash: flash && flash.left > dt ? { ...flash, left: flash.left - dt } : null };
}
