import assert from "node:assert/strict";
import { test } from "node:test";
import { BIRD, FIELD, PIPE, flap, startBird, stepBird } from "./bird.ts";
import { COLUMNS, carPositions, move, startRoad, stepRoad, type RoadGame } from "./road.ts";

function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}
const DT = 1 / 60;

test("the bird falls to the ground without taps", () => {
  let game = startBird(seeded(1));
  for (let i = 0; i < 600 && !game.over; i++) game = stepBird(game, DT);
  assert.ok(game.over);
  assert.equal(game.score, 0);
});

test("a careful player can pass 60 pipes, whatever the layout", () => {
  for (let seed = 1; seed <= 20; seed++) {
    const random = seeded(seed);
    let game = startBird(random);
    for (let i = 0; i < 60 * 200 && !game.over && game.score < 60; i++) {
      const next = game.pipes.find((p) => p.x + PIPE.width > BIRD.x - BIRD.radius)!;
      if (game.velocity > -200 && game.y > next.gapTop + next.gap - 32) game = flap(game);
      game = stepBird(game, DT, random);
    }
    assert.equal(game.score, 60, `seed ${seed}`);
  }
});

test("the bird cannot fly over the pipes", () => {
  let game = startBird(seeded(3));
  for (let i = 0; i < 600 && !game.over; i++) game = stepBird(flap(game), DT);
  assert.ok(game.over);
  assert.ok(game.y >= BIRD.radius && game.y < FIELD.height);
});

test("the chicken stays on the field and scores only new rows", () => {
  let game = { ...startRoad(seeded(1)), lanes: Array.from({ length: 20 }, () => ({ road: false as const })) };
  for (let i = 0; i < 10; i++) game = { ...game, ...move(game, "left") } as typeof game;
  assert.equal(game.column, 0);
  assert.equal(move(game, "down").row, 0);
  const back = move(move(move(game, "up"), "down"), "up");
  assert.equal(back.score, 1);
});

test("cars wrap around and never overlap", () => {
  const { lanes } = startRoad(seeded(5));
  for (const lane of lanes) {
    for (let t = 0; t < 60; t += 0.1) {
      const cars = carPositions(lane, t).sort((a, b) => a - b);
      for (let i = 1; i < cars.length; i++) assert.ok(cars[i] - cars[i - 1] > 1.5);
    }
  }
});

// Looks for a way from one grass row to the next, with at most one hop every 0.1 seconds.
function crossRoads(from: RoadGame, random: () => number, tries = 60): RoadGame | null {
  const wait = (g: RoadGame) => {
    for (let i = 0; i < 6; i++) g = stepRoad(g, DT);
    return g;
  };
  let current = [from];
  for (let i = 0; i < tries && current.length; i++) {
    const next = new Map<string, RoadGame>();
    for (const game of current) {
      const ahead = move(game, "up", random);
      if (!ahead.over && !ahead.lanes[ahead.row].road) return ahead;
      for (const option of [game, ahead, move(game, "left"), move(game, "right")].map(wait)) {
        if (!option.over) next.set(`${option.row},${option.column}`, option);
      }
    }
    current = [...next.values()];
  }
  return null;
}

test("every stretch of road can be crossed within a few seconds", () => {
  for (let seed = 1; seed <= 20; seed++) {
    const random = seeded(seed);
    let game = startRoad(random);
    while (game.score < 100) {
      const crossed = crossRoads(game, random);
      assert.ok(crossed, `seed ${seed} is stuck at row ${game.row}`);
      game = crossed;
    }
  }
});

test("a parked chicken on a road gets hit", () => {
  let game = startRoad(seeded(2));
  const row = game.lanes.findIndex((l) => l.road);
  game = { ...game, row, column: Math.floor(COLUMNS / 2) };
  for (let i = 0; i < 60 * 20 && !game.over; i++) game = stepRoad(game, DT);
  assert.ok(game.over);
});
