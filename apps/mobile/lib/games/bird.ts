// Rules of the bird game, free of any drawing code. Units are points on a 360 by 560 field.
export const FIELD = { width: 360, height: 560, ground: 40 };
export const BIRD = { x: 90, radius: 14 };
export const PIPE = { width: 56, spacing: 200 };
const GRAVITY = 1500;
const FLAP = -430;
const FLOOR = FIELD.height - FIELD.ground;

export type Pipe = { x: number; gapTop: number; gap: number; passed: boolean };
export type BirdGame = { y: number; velocity: number; pipes: Pipe[]; score: number; over: boolean };

const MAX_JUMP = 130; // Largest height change between two pipes that can still be flown.

function newPipe(x: number, score: number, previousTop: number, random: () => number): Pipe {
  const gap = Math.max(130, 175 - score * 1.5);
  const low = Math.max(50, previousTop - MAX_JUMP);
  const high = Math.min(FLOOR - gap - 50, previousTop + MAX_JUMP);
  return { x, gap, gapTop: low + random() * (high - low), passed: false };
}

export function startBird(random = Math.random): BirdGame {
  const pipes: Pipe[] = [];
  for (let i = 0; i < 3; i++) {
    pipes.push(newPipe(FIELD.width + 120 + i * PIPE.spacing, 0, pipes[i - 1]?.gapTop ?? 160, random));
  }
  return { y: 230, velocity: FLAP, pipes, score: 0, over: false };
}

export function flap(game: BirdGame): BirdGame {
  return game.over ? game : { ...game, velocity: FLAP };
}

export function stepBird(game: BirdGame, dt: number, random = Math.random): BirdGame {
  if (game.over) return game;
  const velocity = Math.min(game.velocity + GRAVITY * dt, 650);
  const y = Math.max(BIRD.radius, game.y + velocity * dt);
  const speed = Math.min(210, 140 + game.score * 2);
  let score = game.score;
  let pipes = game.pipes.map((pipe) => {
    const moved = { ...pipe, x: pipe.x - speed * dt };
    if (!moved.passed && moved.x + PIPE.width < BIRD.x) {
      moved.passed = true;
      score += 1;
    }
    return moved;
  });
  if (pipes[0].x < -PIPE.width) {
    const last = pipes[pipes.length - 1];
    pipes = [...pipes.slice(1), newPipe(last.x + PIPE.spacing, score, last.gapTop, random)];
  }

  // Slightly smaller than the drawing, so near misses count as misses.
  const r = BIRD.radius - 2;
  const hitPipe = pipes.some((p) =>
    BIRD.x + r > p.x && BIRD.x - r < p.x + PIPE.width && (y - r < p.gapTop || y + r > p.gapTop + p.gap));
  return { y, velocity, pipes, score, over: hitPipe || y + BIRD.radius >= FLOOR };
}
