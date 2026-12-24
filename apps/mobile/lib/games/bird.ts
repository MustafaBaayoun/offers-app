// Rules of the bird game, free of any drawing code. Units are points on a 360 by 560 field.
import { NO_BONUS, addCombo, award, crash, endCombo, stepBonus, type Bonus } from "./bonus.ts";

export const FIELD = { width: 360, height: 560, ground: 40 };
export const BIRD = { x: 90, radius: 14 };
export const PIPE = { width: 56, spacing: 200 };
export const STAR = 12; // Radius.
const GRAVITY = 1500;
const FLAP = -430;
const FLOOR = FIELD.height - FIELD.ground;

export type Pipe = { x: number; gapTop: number; gap: number; starY: number; caught: boolean; passed: boolean };
export type BirdGame = { y: number; velocity: number; pipes: Pipe[]; passed: number; score: number; bonus: Bonus; over: boolean };

const MAX_JUMP = 130; // Largest height change between two pipes that can still be flown.

function newPipe(x: number, passed: number, previousTop: number, random: () => number): Pipe {
  const gap = Math.max(130, 175 - passed * 1.5);
  const low = Math.max(50, previousTop - MAX_JUMP);
  const high = Math.min(FLOOR - gap - 50, previousTop + MAX_JUMP);
  const gapTop = low + random() * (high - low);
  return { x, gap, gapTop, starY: gapTop + gap * (0.25 + random() * 0.5), caught: false, passed: false };
}

export function startBird(random = Math.random): BirdGame {
  const pipes: Pipe[] = [];
  for (let i = 0; i < 3; i++) {
    pipes.push(newPipe(FIELD.width + 120 + i * PIPE.spacing, 0, pipes[i - 1]?.gapTop ?? 160, random));
  }
  return { y: 230, velocity: FLAP, pipes, passed: 0, score: 0, bonus: NO_BONUS, over: false };
}

export function flap(game: BirdGame): BirdGame {
  return game.over ? game : { ...game, velocity: FLAP };
}

export function stepBird(game: BirdGame, dt: number, random = Math.random): BirdGame {
  if (game.over) return game;
  const velocity = Math.min(game.velocity + GRAVITY * dt, 650);
  const y = Math.max(BIRD.radius, game.y + velocity * dt);
  const speed = Math.min(210, 140 + game.passed * 2);
  let next: BirdGame = { ...game, y, velocity, bonus: stepBonus(game.bonus, dt) };
  const pipes = game.pipes.map((pipe) => {
    const moved = { ...pipe, x: pipe.x - speed * dt };
    if (!moved.caught && Math.hypot(moved.x + PIPE.width / 2 - BIRD.x, moved.starY - y) < BIRD.radius + STAR) {
      moved.caught = true;
      next = { ...next, bonus: addCombo(next.bonus) };
    }
    if (!moved.passed && moved.x + PIPE.width < BIRD.x) {
      moved.passed = true;
      if (!moved.caught) next = { ...next, bonus: endCombo(next.bonus) };
      next = award({ ...next, passed: next.passed + 1 });
    }
    return moved;
  });
  if (pipes[0].x < -PIPE.width) {
    const last = pipes[pipes.length - 1];
    pipes.shift();
    pipes.push(newPipe(last.x + PIPE.spacing, next.passed, last.gapTop, random));
  }
  next = { ...next, pipes };

  // Slightly smaller than the drawing, so near misses count as misses.
  const r = BIRD.radius - 2;
  const hitPipe = pipes.some((p) =>
    BIRD.x + r > p.x && BIRD.x - r < p.x + PIPE.width && (y - r < p.gapTop || y + r > p.gapTop + p.gap));
  const hitGround = y + BIRD.radius >= FLOOR;
  if (hitPipe || hitGround) next = crash(next);
  // A bird that was saved bounces off the ground.
  return hitGround && !next.over ? { ...next, y: FLOOR - BIRD.radius, velocity: FLAP } : next;
}
