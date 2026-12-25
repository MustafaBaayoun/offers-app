// Rules of the color sorting game, free of any drawing code.
import { NO_BONUS, addCombo, award, endCombo, rescue, stepBonus, type Bonus } from "./bonus.ts";

export const CAPACITY = 4;
export const MAX_COLORS = 10;
const EMPTY_JARS = 2;
const SOLVER_STEPS = 4000;

type Random = () => number;
/** The colors in a jar, from the bottom up. */
export type Jar = number[];
export type JarsGame = {
  jars: Jar[]; start: Jar[]; history: Jar[][]; selected: number | null;
  /** The fewest separate layers of color so far. Only getting below it scores, so pouring back and forth does not. */
  fewest: number;
  score: number; bonus: Bonus; over: boolean; won: boolean;
};

export function colorCount(stage: number): number {
  return Math.min(MAX_COLORS, 6 + Math.floor((stage - 1) / 2));
}

function topRun(jar: Jar): number {
  let n = 0;
  while (n < jar.length && jar[jar.length - 1 - n] === jar[jar.length - 1]) n++;
  return n;
}

export function isDone(jar: Jar): boolean {
  return jar.length === CAPACITY && topRun(jar) === CAPACITY;
}

function layers(jars: Jar[]): number {
  return jars.reduce((sum, jar) => sum + jar.filter((color, i) => color !== jar[i - 1]).length, 0);
}

function canPour(from: Jar, to: Jar): boolean {
  if (from === to || from.length === 0 || to.length === CAPACITY || isDone(from)) return false;
  return to.length === 0 || to[to.length - 1] === from[from.length - 1];
}

/** Whether a pour gets anywhere. Moving a jar of one color to an empty jar changes nothing. */
function isUseful(from: Jar, to: Jar): boolean {
  return canPour(from, to) && !(to.length === 0 && topRun(from) === from.length);
}

function pour(jars: Jar[], from: number, to: number): Jar[] {
  const amount = Math.min(topRun(jars[from]), CAPACITY - jars[to].length);
  return jars.map((jar, i) =>
    i === from ? jar.slice(0, jar.length - amount) : i === to ? [...jar, ...jars[from].slice(jars[from].length - amount)] : jar);
}

function isSolved(jars: Jar[]): boolean {
  return jars.every((jar) => jar.length === 0 || isDone(jar));
}

/** Finds a way to sort the jars, as pairs of from and to, or null if there is none or it takes too long to find. */
export function solve(start: Jar[]): [number, number][] | null {
  const seen = new Set<string>();
  const stack: { jars: Jar[]; path: [number, number][] }[] = [{ jars: start, path: [] }];
  for (let steps = 0; stack.length && steps < SOLVER_STEPS; steps++) {
    const { jars, path } = stack.pop()!;
    if (isSolved(jars)) return path;
    const key = jars.map((jar) => jar.join(",")).sort().join("|");
    if (seen.has(key)) continue;
    seen.add(key);
    const options: { from: number; to: number; joins: boolean }[] = [];
    jars.forEach((from, i) => jars.forEach((to, j) => {
      if (isUseful(from, to)) options.push({ from: i, to: j, joins: to.length > 0 });
    }));
    // The last option is tried first.
    options.sort((a, b) => Number(a.joins) - Number(b.joins));
    for (const { from, to } of options) stack.push({ jars: pour(jars, from, to), path: [...path, [from, to]] });
  }
  return null;
}

function begin(jars: Jar[]): JarsGame {
  return { jars, start: jars, history: [], selected: null, fewest: layers(jars), score: 0, bonus: NO_BONUS, over: false, won: false };
}

export function startJars(stage: number, random: Random = Math.random): JarsGame {
  const colors = colorCount(stage);
  for (;;) {
    const units = Array.from({ length: colors * CAPACITY }, (_, i) => i % colors);
    for (let i = units.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [units[i], units[j]] = [units[j], units[i]];
    }
    const jars: Jar[] = Array.from({ length: colors }, (_, i) => units.slice(i * CAPACITY, (i + 1) * CAPACITY));
    for (let i = 0; i < EMPTY_JARS; i++) jars.push([]);
    if (!jars.some(isDone) && solve(jars)) return begin(jars);
  }
}

/** Chooses a jar to pour from, or pours the chosen one into this jar. */
export function tapJar(game: JarsGame, index: number): JarsGame {
  if (game.over) return game;
  const { jars, selected } = game;
  const canSelect = jars[index].length > 0 && !isDone(jars[index]);
  if (selected === null) return canSelect ? { ...game, selected: index } : game;
  if (selected === index) return { ...game, selected: null };
  if (!canPour(jars[selected], jars[index])) return { ...game, selected: canSelect ? index : null };

  let next: JarsGame = { ...game, jars: pour(jars, selected, index), history: [...game.history, jars], selected: null };
  const count = layers(next.jars);
  if (count < game.fewest) next = award({ ...next, fewest: count, bonus: addCombo(game.bonus) });
  if (isSolved(next.jars)) return { ...next, over: true, won: true };
  if (next.jars.some((from) => next.jars.some((to) => isUseful(from, to)))) return next;
  next = rescue(next);
  // The second chance adds an empty jar.
  return next.over ? next : { ...next, jars: [...next.jars, []], history: [] };
}

export function undo(game: JarsGame): JarsGame {
  if (game.over || game.history.length === 0) return game;
  return { ...game, jars: game.history[game.history.length - 1], history: game.history.slice(0, -1), selected: null, bonus: endCombo(game.bonus) };
}

/** Starts the same jars again, without the score so far. */
export function restart(game: JarsGame): JarsGame {
  return begin(game.start);
}

export function stepJars(game: JarsGame, dt: number): JarsGame {
  return { ...game, bonus: stepBonus(game.bonus, dt) };
}
