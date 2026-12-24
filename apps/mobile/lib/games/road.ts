// Rules of the road-crossing game, free of any drawing code. Units are grid cells.
import { NO_BONUS, addCombo, award, crash, endCombo, stepBonus, type Bonus } from "./bonus.ts";

export const COLUMNS = 7;
export const CAR_LENGTH = 1.5;
export const COMBO_SECONDS = 1.5; // Time to reach the next new row before the combo ends.

export type Lane = { road: false } | { road: true; speed: number; spacing: number; offset: number; color: number };
export type RoadGame = {
  lanes: Lane[]; column: number; row: number; farthest: number; time: number;
  comboLeft: number; score: number; bonus: Bonus; over: boolean;
};
export type Move = "up" | "down" | "left" | "right";

const AHEAD = 14;

function addLanes(lanes: Lane[], until: number, random: () => number): Lane[] {
  const next = [...lanes];
  while (next.length < until) {
    const row = next.length;
    const recent = next.slice(-3);
    // Start on grass, and never put more than three roads in a row.
    const grass = row < 2 || (recent.length === 3 && recent.every((l) => l.road)) || random() < 0.3;
    if (grass) next.push({ road: false });
    else {
      const speed = Math.min(1.2 + row * 0.02, 2.2) + random() * 0.6;
      // Neighbouring lanes run in opposite directions. Side by side at the same speed, their cars could form a wall.
      const before = next[row - 1];
      const right = before.road ? before.speed < 0 : random() < 0.5;
      next.push({
        road: true, speed: right ? speed : -speed,
        spacing: 4.6 + random() * 1.4, offset: random() * 10, color: Math.floor(random() * 4),
      });
    }
  }
  return next;
}

export function startRoad(random = Math.random): RoadGame {
  return {
    lanes: addLanes([], AHEAD, random), column: 3, row: 0, farthest: 0, time: 0,
    comboLeft: 0, score: 0, bonus: NO_BONUS, over: false,
  };
}

/** Left edges of the cars in a lane. Cars leave on one side and come back on the other. */
export function carPositions(lane: Lane, time: number): number[] {
  if (!lane.road) return [];
  const loop = 2 * lane.spacing; // Always longer than the field plus one car.
  return [0, 1].map((i) => {
    const x = lane.offset + i * lane.spacing + lane.speed * time;
    return (((x % loop) + loop) % loop) - CAR_LENGTH;
  });
}

function isHit(game: RoadGame): boolean {
  return carPositions(game.lanes[game.row], game.time)
    .some((x) => x < game.column + 0.8 && x + CAR_LENGTH > game.column + 0.2);
}

export function stepRoad(game: RoadGame, dt: number): RoadGame {
  if (game.over) return game;
  const comboLeft = Math.max(0, game.comboLeft - dt);
  const bonus = stepBonus(game.bonus, dt);
  const next = { ...game, time: game.time + dt, comboLeft, bonus: comboLeft > 0 ? bonus : endCombo(bonus) };
  return isHit(next) ? crash(next) : next;
}

export function move(game: RoadGame, direction: Move, random = Math.random): RoadGame {
  if (game.over) return game;
  const column = game.column + (direction === "right" ? 1 : direction === "left" ? -1 : 0);
  const row = game.row + (direction === "up" ? 1 : direction === "down" ? -1 : 0);
  if (column < 0 || column >= COLUMNS || row < 0) return game;
  let next: RoadGame = { ...game, column, row, lanes: addLanes(game.lanes, row + AHEAD, random) };
  if (row > game.farthest) {
    next = award({ ...next, farthest: row, comboLeft: COMBO_SECONDS, bonus: addCombo(game.bonus) });
  }
  return isHit(next) ? crash(next) : next;
}
