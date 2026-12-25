// Rules of the block puzzle, free of any drawing code. The board is SIZE by SIZE cells, row by row, and 0 is empty.
import { NO_BONUS, addCombo, award, endCombo, rescue, stepBonus, type Bonus } from "./bonus.ts";

export const SIZE = 8;
export const COMBO_MOVES = 3; // Pieces that may be placed without a full line before the combo ends.
const FAIR_SETS = 25; // Until then, every set of three pieces can be placed in some order. Later, large pieces get more common.
const HARDEST_SETS = 75;
const RESCUED_ROWS = 3;
const FLASH_SECONDS = 0.3;

export type Shape = { cells: [x: number, y: number][]; width: number; height: number; color: number };
type Random = () => number;

// Each drawing is used in every direction it can be turned to. The weight sets how often it comes.
const DRAWINGS: { rows: string[]; weight: number }[] = [
  { rows: ["#"], weight: 2 },
  { rows: ["##"], weight: 3 },
  { rows: ["###"], weight: 4 },
  { rows: ["####"], weight: 3 },
  { rows: ["#####"], weight: 1.5 },
  { rows: ["##", "##"], weight: 4 },
  { rows: ["###", "###"], weight: 3 },
  { rows: ["###", "###", "###"], weight: 1.5 },
  { rows: ["##", "#."], weight: 3 },
  { rows: ["###", "#.."], weight: 3 },
  { rows: ["###", "..#"], weight: 3 },
  { rows: ["###", "#..", "#.."], weight: 2 },
  { rows: ["###", ".#."], weight: 3 },
  { rows: ["##.", ".##"], weight: 1.5 },
  { rows: [".##", "##."], weight: 1.5 },
];

function turn(rows: string[]): string[] {
  return Array.from(rows[0], (_, x) => rows.map((row) => row[x]).reverse().join(""));
}

export const SHAPES: { shape: Shape; weight: number }[] = DRAWINGS.flatMap(({ rows, weight }, i) => {
  const turned = [rows];
  for (let n = 0; n < 3; n++) turned.push(turn(turned[n]));
  const unique = [...new Map(turned.map((r) => [r.join("/"), r])).values()];
  return unique.map((r) => ({
    weight: weight / unique.length,
    shape: {
      cells: r.flatMap((row, y) => Array.from(row, (c, x): [number, number] | null => (c === "#" ? [x, y] : null)).filter((c) => c !== null)),
      width: r[0].length, height: r.length, color: 1 + (i % 6),
    },
  }));
});

export type BlocksGame = {
  board: number[];
  /** The three pieces on offer. A placed one leaves null. */
  tray: (Shape | null)[];
  sets: number;
  /** Pieces placed since the last full line. */
  idle: number;
  /** The cells that were just cleared, for a short flash. */
  flash: { cells: { index: number; color: number }[]; left: number } | null;
  score: number; bonus: Bonus; over: boolean;
};

export function fits(board: number[], shape: Shape, column: number, row: number): boolean {
  if (column < 0 || row < 0 || column + shape.width > SIZE || row + shape.height > SIZE) return false;
  return shape.cells.every(([x, y]) => board[(row + y) * SIZE + column + x] === 0);
}

function places(board: number[], shape: Shape): [column: number, row: number][] {
  const found: [number, number][] = [];
  for (let row = 0; row + shape.height <= SIZE; row++) {
    for (let column = 0; column + shape.width <= SIZE; column++) if (fits(board, shape, column, row)) found.push([column, row]);
  }
  return found;
}

export function canPlace(board: number[], shape: Shape): boolean {
  return places(board, shape).length > 0;
}

function put(board: number[], shape: Shape, column: number, row: number): number[] {
  const next = [...board];
  for (const [x, y] of shape.cells) next[(row + y) * SIZE + column + x] = shape.color;
  return next;
}

/** The full rows and columns, each as a list of cells. */
export function fullLines(board: number[]): number[][] {
  const lines: number[][] = [];
  for (let i = 0; i < SIZE; i++) {
    lines.push(Array.from({ length: SIZE }, (_, j) => i * SIZE + j), Array.from({ length: SIZE }, (_, j) => j * SIZE + i));
  }
  return lines.filter((line) => line.every((cell) => board[cell] !== 0));
}

function clear(board: number[], cells: Iterable<number>): number[] {
  const next = [...board];
  for (const cell of cells) next[cell] = 0;
  return next;
}

function randomShape(sets: number, random: Random): Shape {
  const hardness = Math.max(0, Math.min(1, (sets - FAIR_SETS) / (HARDEST_SETS - FAIR_SETS)));
  const weights = SHAPES.map(({ shape, weight }) => weight * shape.cells.length ** hardness);
  let left = random() * weights.reduce((sum, weight) => sum + weight, 0);
  return (SHAPES[weights.findIndex((weight) => (left -= weight) < 0)] ?? SHAPES[0]).shape;
}

// Plays the pieces out at a few random places each, which is enough to find a way when there are several.
function allFit(board: number[], shapes: Shape[], random: Random): boolean {
  if (shapes.length === 0) return true;
  return shapes.some((shape, i) => {
    const options = places(board, shape);
    const rest = shapes.filter((_, j) => j !== i);
    for (let n = 0; n < 4 && options.length; n++) {
      const [[column, row]] = options.splice(Math.floor(random() * options.length), 1);
      const next = put(board, shape, column, row);
      if (allFit(clear(next, fullLines(next).flat()), rest, random)) return true;
    }
    return false;
  });
}

function newTray(board: number[], sets: number, random: Random): Shape[] {
  let tray: Shape[] = [];
  for (let n = 0; n < 30; n++) {
    tray = [0, 1, 2].map(() => randomShape(sets, random));
    if (sets < FAIR_SETS ? allFit(board, tray, random) : tray.some((shape) => canPlace(board, shape))) break;
  }
  return tray;
}

export function startBlocks(random: Random = Math.random): BlocksGame {
  const board = Array<number>(SIZE * SIZE).fill(0);
  return { board, tray: newTray(board, 0, random), sets: 1, idle: 0, flash: null, score: 0, bonus: NO_BONUS, over: false };
}

function stuck(game: BlocksGame): boolean {
  return !game.tray.some((shape) => shape && canPlace(game.board, shape));
}

/** Places a piece with its top left corner on the given cell. Returns the same game if it does not fit. */
export function place(game: BlocksGame, slot: number, column: number, row: number, random: Random = Math.random): BlocksGame {
  const shape = game.tray[slot];
  if (game.over || !shape || !fits(game.board, shape, column, row)) return game;
  const board = put(game.board, shape, column, row);
  const lines = fullLines(board);
  const cleared = [...new Set(lines.flat())];
  let next: BlocksGame = {
    ...game, board: clear(board, cleared), tray: game.tray.map((s, i) => (i === slot ? null : s)),
    idle: lines.length ? 0 : game.idle + 1, score: game.score + shape.cells.length,
    flash: lines.length ? { cells: cleared.map((index) => ({ index, color: board[index] })), left: FLASH_SECONDS } : game.flash,
  };
  // Two lines at once count as two steps of the combo.
  for (let i = 0; i < lines.length; i++) next = award({ ...next, bonus: addCombo(next.bonus) });
  if (next.idle >= COMBO_MOVES) next = { ...next, bonus: endCombo(next.bonus) };
  if (next.tray.every((s) => s === null)) next = { ...next, tray: newTray(next.board, next.sets, random), sets: next.sets + 1 };
  if (!stuck(next)) return next;

  next = rescue(next);
  if (next.over) return next;
  // The second chance clears the fullest rows, and more of them if still nothing fits.
  const rows = Array.from({ length: SIZE }, (_, y) => Array.from({ length: SIZE }, (_, x) => y * SIZE + x));
  const filled = (cells: number[]) => cells.filter((cell) => next.board[cell] !== 0).length;
  rows.sort((a, b) => filled(b) - filled(a));
  const gone: number[] = [];
  while (rows.length && (gone.length < RESCUED_ROWS * SIZE || stuck({ ...next, board: clear(next.board, gone) }))) gone.push(...rows.shift()!);
  const flash = gone.filter((index) => next.board[index] !== 0).map((index) => ({ index, color: next.board[index] }));
  return { ...next, board: clear(next.board, gone), idle: 0, flash: { cells: flash, left: FLASH_SECONDS } };
}

export function stepBlocks(game: BlocksGame, dt: number): BlocksGame {
  const { flash } = game;
  return { ...game, bonus: stepBonus(game.bonus, dt), flash: flash && flash.left > dt ? { ...flash, left: flash.left - dt } : null };
}
