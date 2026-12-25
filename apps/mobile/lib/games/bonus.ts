// Combos, score multipliers and second chances, shared by the games. They change the game score only, never points.
const COMBO_PER_LEVEL = 4;
const MAX_LEVEL = 10;
const BASE_SCORE = 10; // For one pipe or row. Each level adds 1, so the score stays a whole number.
const COMBO_PER_HEART = 10;
export const MAX_HEARTS = 3;
const SAFE_SECONDS = 2;
const NOTICE_SECONDS = 1.2;

export type Notice = "multiplier" | "heart" | "saved";
export type Bonus = {
  combo: number;
  longest: number;
  /** Second chances left. Each one gives back a round that would have ended. */
  hearts: number;
  /** Seconds left in which nothing can end the round, after a second chance is used. */
  safe: number;
  /** The part of the score that came from multipliers. */
  extra: number;
  notice: { kind: Notice; left: number } | null;
};

export const NO_BONUS: Bonus = { combo: 0, longest: 0, hearts: 0, safe: 0, extra: 0, notice: null };

/** How many times the combo has raised the multiplier. Each level adds 0.1, up to ×2.0. */
export function level(combo: number): number {
  return Math.min(MAX_LEVEL, Math.floor(combo / COMBO_PER_LEVEL));
}

export function multiplierText(combo: number): string {
  return `×${((BASE_SCORE + level(combo)) / BASE_SCORE).toFixed(1)}`;
}

export function addCombo(bonus: Bonus): Bonus {
  const combo = bonus.combo + 1;
  const next = { ...bonus, combo, longest: Math.max(bonus.longest, combo) };
  if (combo % COMBO_PER_HEART === 0 && bonus.hearts < MAX_HEARTS) {
    return { ...next, hearts: bonus.hearts + 1, notice: { kind: "heart", left: NOTICE_SECONDS } };
  }
  if (level(combo) > level(bonus.combo)) {
    return { ...next, notice: { kind: "multiplier", left: NOTICE_SECONDS } };
  }
  return next;
}

export function endCombo(bonus: Bonus): Bonus {
  return bonus.combo === 0 ? bonus : { ...bonus, combo: 0 };
}

/** Scores one pipe or row at the current multiplier. */
export function award<G extends { score: number; bonus: Bonus }>(game: G): G {
  const extra = level(game.bonus.combo);
  return { ...game, score: game.score + BASE_SCORE + extra, bonus: { ...game.bonus, extra: game.bonus.extra + extra } };
}

export function stepBonus(bonus: Bonus, dt: number): Bonus {
  const { notice } = bonus;
  return {
    ...bonus,
    safe: Math.max(0, bonus.safe - dt),
    notice: notice && notice.left > dt ? { ...notice, left: notice.left - dt } : null,
  };
}

/** Decides what a crash does: nothing while safe, a second chance if there is one, or the end of the round. */
export function crash<G extends { over: boolean; bonus: Bonus }>(game: G): G {
  const { bonus } = game;
  // Safety lasts until the player is clear of the obstacle, so it never runs out inside one.
  if (bonus.safe > 0) return { ...game, bonus: { ...bonus, safe: Math.max(bonus.safe, 0.3) } };
  if (bonus.hearts === 0) return { ...game, over: true };
  return {
    ...game,
    bonus: { ...bonus, combo: 0, hearts: bonus.hearts - 1, safe: SAFE_SECONDS, notice: { kind: "saved", left: NOTICE_SECONDS } },
  };
}

/** A crash in a puzzle, where time does not pass: a second chance if there is one, or the end of the round. */
export function rescue<G extends { over: boolean; bonus: Bonus }>(game: G): G {
  const next = crash(game);
  return { ...next, bonus: { ...next.bonus, safe: 0 } };
}
