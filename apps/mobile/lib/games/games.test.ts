import assert from "node:assert/strict";
import { test } from "node:test";
import { BIRD, FIELD, PIPE, flap, startBird, stepBird, type BirdGame } from "./bird.ts";
import { NO_BONUS, addCombo, award, crash, multiplierText } from "./bonus.ts";
import { SIZE, canPlace, fits, fullLines, place, startBlocks, type BlocksGame, type Shape } from "./blocks.ts";
import { CAPACITY, isDone, restart, solve, startJars, tapJar, undo, type JarsGame } from "./jars.ts";
import { COLUMNS, carPositions, move, startRoad, stepRoad, type RoadGame } from "./road.ts";
import { TRAY, boardPlan, isCovered, pick, startTiles, type TilesGame } from "./tiles.ts";
import { FIELD as TOWER_FIELD, START_WIDTH, drop, startTower, stepTower, topFloor, type TowerGame } from "./tower.ts";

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

// Follows every useful way of flying, with at most one tap every 4 frames, and never using a second chance.
function flyOn(seed: number, pipes: number): BirdGame[] {
  let current = [startBird(seeded(seed))];
  for (let i = 0; current.length && current[0].passed < pipes; i++) {
    const next = new Map<string, BirdGame>();
    for (const game of current) {
      for (let option of [game, flap(game)]) {
        // A new source for each step gives every way of flying the same pipes.
        const random = seeded(seed * 100000 + i);
        for (let frame = 0; frame < 4; frame++) option = stepBird(option, DT, random);
        if (option.over || option.bonus.safe > 0) continue;
        const key = `${Math.round(option.y / 8)},${Math.round(option.velocity / 80)}`;
        const other = next.get(key);
        if (!other || option.bonus.combo > other.bonus.combo) next.set(key, option);
      }
    }
    current = [...next.values()];
  }
  return current;
}

test("60 pipes can be passed with nearly every star, whatever the layout", () => {
  for (let seed = 1; seed <= 20; seed++) {
    const ends = flyOn(seed, 60);
    assert.ok(ends.length, `seed ${seed} cannot be passed`);
    assert.ok(Math.max(...ends.map((g) => g.bonus.longest)) >= 20, `seed ${seed} has stars out of reach`);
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
  assert.equal(back.score, 10);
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
      if (!ahead.over && ahead.bonus.safe === 0 && !ahead.lanes[ahead.row].road) return ahead;
      for (const option of [game, ahead, move(game, "left"), move(game, "right")].map(wait)) {
        if (!option.over && option.bonus.safe === 0) next.set(`${option.row},${option.column}`, option);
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
    while (game.farthest < 100) {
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

test("every 4 steps of a combo raise the multiplier by 0.1, up to double", () => {
  assert.deepEqual([0, 3, 4, 8, 36, 40, 100].map(multiplierText), ["×1.0", "×1.0", "×1.1", "×1.2", "×1.9", "×2.0", "×2.0"]);
  const game = award({ score: 10, bonus: { ...NO_BONUS, combo: 8 } });
  assert.equal(game.score, 22);
  assert.equal(game.bonus.extra, 2);
});

test("a combo of 10 earns a second chance, which saves one crash", () => {
  let bonus = NO_BONUS;
  for (let i = 0; i < 10; i++) bonus = addCombo(bonus);
  assert.equal(bonus.hearts, 1);
  const saved = crash({ over: false, bonus });
  assert.equal(saved.over, false);
  assert.equal(saved.bonus.hearts, 0);
  assert.equal(saved.bonus.combo, 0);
  assert.equal(crash(saved).over, false, "still safe right after");
  assert.ok(crash({ over: false, bonus: { ...saved.bonus, safe: 0 } }).over);
});

test("missing a star ends the bird's combo", () => {
  let game = startBird(seeded(1));
  const pipe = { ...game.pipes[0], x: BIRD.x - PIPE.width + 0.1, gapTop: 100, gap: 300, starY: 390 };
  game = { ...game, y: 200, pipes: [pipe, ...game.pipes.slice(1)], bonus: { ...NO_BONUS, combo: 9 } };
  game = stepBird(game, DT);
  assert.equal(game.bonus.combo, 0);
  assert.equal(game.score, 10);
});

test("a saved bird bounces off the ground and keeps its score", () => {
  let game = { ...startBird(seeded(1)), score: 20, bonus: { ...NO_BONUS, hearts: 1 } };
  for (let i = 0; i < 600 && game.bonus.safe === 0; i++) game = stepBird(game, DT);
  assert.equal(game.over, false);
  assert.equal(game.score, 20);
  assert.ok(game.velocity < 0);
  for (let i = 0; i < 600 && !game.over; i++) game = stepBird(game, DT);
  assert.ok(game.over);
});

test("quick hops build a combo and waiting ends it", () => {
  let game: RoadGame = { ...startRoad(seeded(1)), lanes: Array.from({ length: 40 }, () => ({ road: false as const })) };
  for (let i = 0; i < 5; i++) game = move(game, "up");
  assert.equal(game.bonus.combo, 5);
  assert.equal(game.score, 10 + 10 + 10 + 11 + 11);
  game = move(move(game, "down"), "up");
  assert.equal(game.bonus.combo, 5, "going back over old rows adds nothing");
  for (let i = 0; i < 60 * 2; i++) game = stepRoad(game, DT);
  assert.equal(game.bonus.combo, 0);
  assert.equal(game.score, 52);
});

test("a saved chicken survives the car that hit it", () => {
  let game = startRoad(seeded(2));
  const row = game.lanes.findIndex((l) => l.road);
  game = { ...game, row, bonus: { ...NO_BONUS, hearts: 1 } };
  for (let i = 0; i < 60 * 20 && game.bonus.safe === 0; i++) game = stepRoad(game, DT);
  assert.equal(game.bonus.hearts, 0);
  while (game.bonus.safe > 0) game = stepRoad(game, DT);
  assert.equal(game.over, false);
});

// Waits until the block is about to be the given distance to the right of the top floor, and drops it there.
function dropAt(game: TowerGame, offset: number): TowerGame {
  const ready = { ...game, block: { ...game.block, x: topFloor(game).x + offset, age: 1 } };
  return drop(ready);
}

test("an uneven drop cuts the block and ends the combo", () => {
  let game = dropAt(startTower(), 0);
  assert.equal(game.bonus.combo, 1);
  game = dropAt(game, 30);
  assert.deepEqual(topFloor(game), { x: 130, width: START_WIDTH - 30, perfect: false });
  assert.deepEqual([game.scraps[0].x, game.scraps[0].width], [260, 30]);
  assert.equal(game.bonus.combo, 0);
  assert.equal(game.score, 20);
  game = dropAt(game, -30);
  assert.deepEqual(topFloor(game), { x: 130, width: START_WIDTH - 60, perfect: false });
  assert.deepEqual([game.scraps[1].x, game.scraps[1].width], [100, 30]);
});

test("perfect drops keep the tower's width, then widen it, up to the start width", () => {
  let game = dropAt(startTower(), 40);
  const widths = [];
  for (let i = 0; i < 10; i++) widths.push(topFloor(game = dropAt(game, 5)).width);
  assert.deepEqual(widths, [120, 120, 128, 136, 144, 152, 160, 160, 160, 160]);
  assert.equal(game.bonus.hearts, 1);
  assert.equal(game.floors.every((f) => f.x >= 0 && f.x + f.width <= TOWER_FIELD.width), true);
});

test("missing the tower ends the round, unless a second chance saves it", () => {
  assert.ok(dropAt(startTower(), START_WIDTH).over);
  const game = dropAt({ ...startTower(), bonus: { ...NO_BONUS, combo: 9, hearts: 1 } }, -START_WIDTH);
  assert.equal(game.over, false);
  assert.equal(game.floors.length, 1);
  assert.deepEqual([game.bonus.hearts, game.bonus.combo, game.score], [0, 0, 0]);
});

test("a double tap drops only one block", () => {
  const game = dropAt(startTower(), 0);
  assert.equal(drop(game), game);
});

// Plays with a random timing error of up to `late` seconds either way.
function playTower(seed: number, late: number, limit: number): { game: TowerGame; seconds: number } {
  const random = seeded(seed);
  let game = startTower();
  let seconds = 0;
  while (!game.over && seconds < limit) {
    const error = (random() * 2 - 1) * late;
    let last = game;
    // Follows the block until it is over the tower, then drops it early or late.
    let wait: number | null = null;
    while (wait === null || wait > 0) {
      last = game;
      game = stepTower(game, DT);
      seconds += DT;
      const { x } = topFloor(game);
      if (wait !== null) wait -= DT;
      else {
        const speed = Math.abs(game.block.x - last.block.x) / DT;
        const ahead = (x - game.block.x) * game.block.direction;
        if (ahead >= 0 && ahead <= speed * late) wait = ahead / speed + error;
      }
    }
    game = drop(game);
  }
  return { game, seconds };
}

test("steady players keep building, and sloppy ones end after a fair round", () => {
  for (let seed = 1; seed <= 20; seed++) {
    const steady = playTower(seed, 0.02, 120).game;
    assert.equal(steady.over, false, `seed ${seed}`);
    assert.ok(steady.floors.length > 50);
    const sloppy = playTower(seed, 0.12, 600);
    assert.ok(sloppy.game.over, `seed ${seed}`);
  }
  const rounds = Array.from({ length: 50 }, (_, i) => playTower(i + 1, 0.12, 600).seconds).sort((a, b) => a - b);
  assert.ok(rounds[25] >= 20, `the middle round lasts ${rounds[25]} seconds`);
});

const DOT: Shape = { cells: [[0, 0]], width: 1, height: 1, color: 1 };
const BAR: Shape = { cells: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]], width: 5, height: 1, color: 2 };
const cells = (filled: (x: number, y: number) => boolean) => Array.from({ length: SIZE * SIZE }, (_, i) => (filled(i % SIZE, Math.floor(i / SIZE)) ? 3 : 0));

test("a row and a column filled at once both clear and count as two combo steps", () => {
  const game: BlocksGame = { ...startBlocks(seeded(1)), board: cells((x, y) => (x === 2) !== (y === 5)), tray: [DOT, DOT, null] };
  assert.equal(place(game, 0, 2, 0), game, "a taken cell refuses the piece");
  const next = place(game, 0, 2, 5);
  assert.ok(next.board.every((c) => c === 0));
  assert.equal(next.bonus.combo, 2);
  assert.equal(next.score, 1 + 10 + 10);
  assert.equal(next.tray[0], null);
});

test("the block combo ends after three pieces without a line", () => {
  let game: BlocksGame = { ...startBlocks(seeded(1)), tray: [DOT, DOT, DOT], bonus: { ...NO_BONUS, combo: 5 } };
  game = place(place(game, 0, 0, 0), 1, 2, 0);
  assert.equal(game.bonus.combo, 5);
  game = place(game, 2, 4, 0);
  assert.equal(game.bonus.combo, 0);
  assert.ok(game.tray.every((s) => s !== null), "three new pieces come");
});

test("the block round ends when nothing fits, unless a second chance makes room", () => {
  const board = cells((x, y) => (x + y) % 2 === 0);
  const game: BlocksGame = { ...startBlocks(seeded(1)), board, tray: [DOT, BAR, null] };
  assert.ok(place(game, 0, 1, 0).over);
  const saved = place({ ...game, bonus: { ...NO_BONUS, hearts: 1 } }, 0, 1, 0);
  assert.equal(saved.over, false);
  assert.equal(saved.bonus.hearts, 0);
  assert.ok(canPlace(saved.board, BAR));
});

// Places each piece where it clears the most and leaves the fewest open edges, like a casual player would.
function playBlocks(seed: number, limit: number): { game: BlocksGame; moves: number } {
  const random = seeded(seed);
  let game = startBlocks(random);
  let moves = 0;
  for (; !game.over && moves < limit; moves++) {
    let best = { value: -Infinity, slot: 0, column: 0, row: 0 };
    game.tray.forEach((shape, slot) => {
      if (!shape) return;
      for (let row = 0; row < SIZE; row++) {
        for (let column = 0; column < SIZE; column++) {
          if (!fits(game.board, shape, column, row)) continue;
          const board = [...game.board];
          for (const [x, y] of shape.cells) board[(row + y) * SIZE + column + x] = 1;
          const lines = fullLines(board);
          for (const cell of lines.flat()) board[cell] = 0;
          let edges = 0;
          for (let i = 0; i < SIZE * SIZE; i++) {
            if (i % SIZE < SIZE - 1 && !board[i] !== !board[i + 1]) edges++;
            if (i < SIZE * (SIZE - 1) && !board[i] !== !board[i + SIZE]) edges++;
          }
          const value = lines.length * 6 - edges;
          if (value > best.value) best = { value, slot, column, row };
        }
      }
    });
    const next = place(game, best.slot, best.column, best.row, random);
    assert.notEqual(next, game, "a round that goes on always has a move");
    game = next;
  }
  return { game, moves };
}

test("block rounds last a few minutes and do end", () => {
  const rounds = Array.from({ length: 30 }, (_, i) => playBlocks(i + 1, 5000));
  assert.ok(rounds.every((r) => r.game.over));
  const moves = rounds.map((r) => r.moves).sort((a, b) => a - b);
  assert.ok(moves[0] >= 15 && moves[15] >= 40 && moves[15] <= 300, `${moves}`);
});

test("every tile board has threes of each kind and can be cleared", () => {
  for (let stage = 1; stage <= 12; stage++) {
    for (let seed = 1; seed <= 10; seed++) {
      let game = startTiles(stage, seeded(seed * 100 + stage));
      assert.equal(game.board.length, boardPlan(stage).tiles);
      assert.equal(new Set(game.board.map((t) => `${t.x},${t.y},${t.layer}`)).size, game.board.length);
      const count = new Map<number, number>();
      for (const { kind } of game.board) count.set(kind, (count.get(kind) ?? 0) + 1);
      assert.ok([...count.values()].every((n) => n % 3 === 0));
      game = clearTiles(game)!;
      assert.ok(game?.won, `stage ${stage}, seed ${seed}`);
    }
  }
});

// Looks for a way to clear the board, going back when the tray gets too full.
function clearTiles(start: TilesGame): TilesGame | null {
  let steps = 0;
  const search = (game: TilesGame): TilesGame | null => {
    if (game.over) return game.won ? game : null;
    if (++steps > 20000) return null;
    const inTray = (kind: number) => game.tray.filter((t) => t.kind === kind).length;
    const free = game.board.filter((t) => !isCovered(t, game.board));
    const kinds = new Map(free.map((t) => [t.id, inTray(t.kind) * 10 + free.filter((o) => o.kind === t.kind).length]));
    for (const tile of free.sort((a, b) => kinds.get(b.id)! - kinds.get(a.id)! || b.layer - a.layer)) {
      const found = search(pick({ ...game, bonus: { ...game.bonus, hearts: 0 } }, tile.id));
      if (found) return found;
    }
    return null;
  };
  return search(start);
}

test("covered tiles cannot be picked", () => {
  const game = startTiles(1, seeded(1));
  const covered = game.board.find((t) => isCovered(t, game.board))!;
  assert.equal(pick(game, covered.id), game);
});

test("a full tray ends the round, unless a second chance puts the tiles back", () => {
  const board = Array.from({ length: 9 }, (_, id) => ({ id, kind: id, x: id * 2, y: 0, layer: 0 }));
  const fill = (hearts: number) => {
    let game: TilesGame = { ...startTiles(1, seeded(1)), board, bonus: { ...NO_BONUS, hearts } };
    for (let id = 0; id < TRAY; id++) game = pick(game, id);
    return game;
  };
  assert.ok(fill(0).over);
  assert.equal(fill(0).won, false);
  const saved = fill(1);
  assert.equal(saved.over, false);
  assert.deepEqual([saved.tray.length, saved.board.length, saved.bonus.hearts], [0, 9, 0]);
});

function follow(game: JarsGame, path: [number, number][]): JarsGame {
  for (const [from, to] of path) game = tapJar(tapJar(game, from), to);
  return game;
}

test("every set of jars can be sorted, and is found quickly", () => {
  for (let stage = 1; stage <= 12; stage++) {
    for (let seed = 1; seed <= 10; seed++) {
      const game = startJars(stage, seeded(seed * 100 + stage));
      const end = follow(game, solve(game.jars)!);
      assert.ok(end.won && end.over);
      assert.ok(end.jars.every((jar) => jar.length === 0 || isDone(jar)));
      assert.ok(end.score >= 10 * (game.fewest - (game.jars.length - 2)) / CAPACITY);
    }
  }
});

test("pouring back and forth and undoing never score twice", () => {
  const jars = [[0, 1], [2, 1], [3, 2], []];
  let game: JarsGame = { ...startJars(1, seeded(1)), jars, start: jars, fewest: 6 };
  game = follow(game, [[0, 1]]);
  assert.equal(game.score, 10);
  assert.deepEqual(game.jars, [[0], [2, 1, 1], [3, 2], []]);
  game = undo(game);
  assert.deepEqual([game.jars, game.bonus.combo], [jars, 0]);
  game = follow(game, [[0, 1]]);
  assert.equal(game.score, 10);
  assert.deepEqual([restart(game).jars, restart(game).score], [jars, 0]);
});

test("jars with no useful move end the round, unless a second chance adds a jar", () => {
  const jars = [[1, 0, 1, 0], [1, 0, 1, 2], [2, 0, 2], [0, 2, 1, 3]];
  const game: JarsGame = { ...startJars(1, seeded(1)), jars, start: jars, fewest: 15 };
  assert.ok(follow(game, [[1, 2]]).over);
  const saved = follow({ ...game, bonus: { ...NO_BONUS, hearts: 1 } }, [[1, 2]]);
  assert.equal(saved.over, false);
  assert.deepEqual(saved.jars[4], []);
});
