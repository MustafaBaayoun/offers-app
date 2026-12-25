// Rules of the tower game, free of any drawing code. Units are points on a 360 by 560 field.
import { NO_BONUS, addCombo, award, crash, endCombo, stepBonus, type Bonus } from "./bonus.ts";

export const FIELD = { width: 360, height: 560, ground: 40 };
export const FLOOR_HEIGHT = 36;
export const START_WIDTH = 160;
const PERFECT = 8; // How far off a drop may be and still count as perfect.
const REGROW_COMBO = 3; // From this combo on, perfect drops make the tower wider again.
const REGROW = 8;
const VISIBLE_FLOORS = 9; // The camera starts to climb above this height.
const DROP_DELAY = 0.2; // Keeps a double tap from dropping the next block too.
const GRAVITY = 1400;

export type Floor = { x: number; width: number; perfect: boolean };
/** A cut-off piece that is falling. Its y is the height of its bottom edge above the ground. */
export type Scrap = { id: number; x: number; y: number; width: number; velocity: number; floor: number };
export type TowerGame = {
  /** From the ground up. The first one is there from the start. */
  floors: Floor[];
  /** The sliding block. It is always as wide as the top floor. */
  block: { x: number; direction: 1 | -1; age: number };
  scraps: Scrap[]; drops: number; camera: number; score: number; bonus: Bonus; over: boolean;
};

export function topFloor(game: TowerGame): Floor {
  return game.floors[game.floors.length - 1];
}

// Blocks come from the left and the right in turn, with half of the block outside the field.
function newBlock(width: number, drops: number): TowerGame["block"] {
  const fromLeft = drops % 2 === 0;
  return { x: fromLeft ? -width / 2 : FIELD.width - width / 2, direction: fromLeft ? 1 : -1, age: 0 };
}

export function startTower(): TowerGame {
  return {
    floors: [{ x: (FIELD.width - START_WIDTH) / 2, width: START_WIDTH, perfect: false }],
    block: newBlock(START_WIDTH, 0), scraps: [], drops: 0, camera: 0, score: 0, bonus: NO_BONUS, over: false,
  };
}

export function blockSpeed(floors: number): number {
  return Math.min(290, 140 + (floors - 1) * 3);
}

export function stepTower(game: TowerGame, dt: number): TowerGame {
  if (game.over) return game;
  const { width } = topFloor(game);
  let { x, direction } = game.block;
  x += direction * blockSpeed(game.floors.length) * dt;
  const low = -width / 2;
  const high = FIELD.width - width / 2;
  if (x > high) { x = 2 * high - x; direction = -1; }
  if (x < low) { x = 2 * low - x; direction = 1; }

  const target = Math.max(0, game.floors.length - VISIBLE_FLOORS) * FLOOR_HEIGHT;
  const scraps = game.scraps
    .map((s) => ({ ...s, y: s.y - s.velocity * dt, velocity: s.velocity + GRAVITY * dt }))
    .filter((s) => s.y > game.camera - FIELD.ground - FLOOR_HEIGHT);
  return {
    ...game, scraps, block: { x, direction, age: game.block.age + dt },
    camera: game.camera + (target - game.camera) * Math.min(1, dt * 8),
    bonus: stepBonus(game.bonus, dt),
  };
}

export function drop(game: TowerGame): TowerGame {
  if (game.over || game.block.age < DROP_DELAY) return game;
  const top = topFloor(game);
  const offset = game.block.x - top.x;
  const drops = game.drops + 1;
  const scrap = (x: number, width: number): Scrap =>
    ({ id: drops, x, width, y: game.floors.length * FLOOR_HEIGHT, velocity: 0, floor: game.floors.length });

  if (Math.abs(offset) <= PERFECT) {
    const bonus = addCombo(game.bonus);
    const width = bonus.combo >= REGROW_COMBO ? Math.min(START_WIDTH, top.width + REGROW) : top.width;
    const x = Math.max(0, Math.min(FIELD.width - width, top.x - (width - top.width) / 2));
    return award({ ...game, drops, bonus, floors: [...game.floors, { x, width, perfect: true }], block: newBlock(width, drops) });
  }

  const width = top.width - Math.abs(offset);
  if (width <= 0) {
    const next = crash(game);
    if (next.over) return next;
    return { ...next, drops, scraps: [...game.scraps, scrap(game.block.x, top.width)], block: newBlock(top.width, drops) };
  }
  const x = Math.max(top.x, game.block.x);
  return award({
    ...game, drops, bonus: endCombo(game.bonus),
    floors: [...game.floors, { x, width, perfect: false }],
    scraps: [...game.scraps, scrap(offset > 0 ? top.x + top.width : game.block.x, Math.abs(offset))],
    block: newBlock(width, drops),
  });
}
