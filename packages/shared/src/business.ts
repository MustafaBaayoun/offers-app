import type { BusinessStrings } from "./business-strings.ts";
import type { Currency, Period } from "./index.ts";

export type Plan = "starter" | "growth" | "pro";
export const planName: Record<Plan, string> = { starter: "Starter", growth: "Growth", pro: "Pro" };

export type Business = {
  id: string; name: string; category: string; city: string; phone: string;
  status: "pending" | "approved" | "blocked";
};

const beirut = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Beirut", hourCycle: "h23",
  year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
});

/** The day in Beirut as YYYY-MM-DD. Built from parts, because phones and browsers order dates differently. */
export function beirutDay(date: Date): string {
  const part = beirutParts(date);
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function beirutTime(date: Date): string {
  const part = beirutParts(date);
  return `${beirutDay(date)} ${part("hour")}:${part("minute")}`;
}

function beirutParts(date: Date) {
  const parts = beirut.formatToParts(date);
  return (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)!.value;
}

export type PlanMonth = { plan: Plan; starts_at: string; ends_at: string };
export type ActivePlan = { plan: Plan; paidUntil: Date };

/**
 * Same rule as active_plan in the database: when paid months overlap, the higher plan counts.
 * Needs the months that have not ended, highest plan first, then latest end first.
 */
export function pickActivePlan(months: PlanMonth[], now: Date): ActivePlan | null {
  const active = months.find((month) => new Date(month.starts_at) <= now);
  if (!active) return null;
  // The first row of this plan ends last, so renewals already paid for are included.
  const last = months.find((month) => month.plan === active.plan)!;
  return { plan: active.plan, paidUntil: new Date(last.ends_at) };
}

/** The number of uses that a new offer starts with. A business can change it. */
export const defaultUses = 500;

/** What someone typed into the offer form. */
export type OfferInput = {
  title_en: string; title_ar: string; percent: string; points: string; limit: string; lastDay: string; period: Period;
};

/** Checks the offer form. Returns the values to save, or the name of the message to show. */
export function readOffer(input: OfferInput, today: string) {
  const fail = (error: keyof BusinessStrings) => ({ error });
  const title_en = input.title_en.trim();
  const title_ar = input.title_ar.trim();
  const whole = (text: string, min: number, max: number) => {
    const value = Number(text);
    return text.trim() && Number.isInteger(value) && value >= min && value <= max ? value : null;
  };
  const percent_off = whole(input.percent, 1, 100);
  const points_price = whole(input.points, 0, 1_000_000);
  const max_claims = whole(input.limit, 1, 1_000_000);
  if (!title_en && !title_ar) return fail("oneTitle");
  if (percent_off === null) return fail("badPercent");
  if (!isRealDate(input.lastDay)) return fail("badDay");
  if (input.lastDay < today) return fail("pastDay");
  if (max_claims === null) return fail("badLimit");
  if (points_price === null) return fail("badPoints");
  if (points_price > 0 && percent_off > 25) return fail("pointsHelp");
  return {
    values: {
      title_en, title_ar, period: input.period, percent_off, points_price, max_claims,
      // Postgres applies Beirut's own clock changes; the offer runs to the end of the chosen day.
      ends_at: `${input.lastDay} 23:59:59 Asia/Beirut`,
    },
  };
}

export function isRealDate(value: string): boolean {
  const date = new Date(`${value}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

export type OfferState = "live" | "paused" | "draft" | "ended" | "usedUp" | "hidden";

/** Whether the business's plan has room for the offer. The database works it out as a column of offers. */
export type InPlan = { in_plan: boolean };

export function offerState(
  offer: { status: "live" | "paused" | "draft"; ends_at: string; max_claims: number } & InPlan, used: number, now: Date,
): OfferState {
  if (new Date(offer.ends_at) <= now) return "ended";
  if (offer.status === "live" && !offer.in_plan) return "hidden";
  return offer.status === "live" && used >= offer.max_claims ? "usedUp" : offer.status;
}

export type OfferStats = {
  offer_id: string; claimed: number; redeemed: number;
  sales_usd: number; discount_usd: number; sales_lbp: number; discount_lbp: number;
};

/** Offers with the most redeemed coupons first. */
export function bestFirst(stats: OfferStats[]): OfferStats[] {
  return [...stats].sort((a, b) => b.redeemed - a.redeemed || b.claimed - a.claimed);
}

export type Sale = {
  redeemed_at: string; title: string; percent_off: number; currency: Currency; bill_amount: number; discount_amount: number;
};

/** A spreadsheet of every sale. The mark at the start makes Excel read Arabic correctly. */
export function salesCsv(sales: Sale[], t: BusinessStrings): string {
  // Quotes every value, and stops a spreadsheet from running an offer title as a formula.
  const cell = (value: unknown) => {
    const text = String(value);
    return `"${(/^[=+\-@\t\r]/.test(text) ? `'${text}` : text).replaceAll('"', '""')}"`;
  };
  const lines: unknown[][] = [[t.date, t.offer, t.percent, t.currency, t.bill, t.discount, t.sales]];
  for (const sale of sales) {
    const digits = sale.currency === "LBP" ? 0 : 2;
    lines.push([
      beirutTime(new Date(sale.redeemed_at)), sale.title, sale.percent_off, sale.currency,
      Number(sale.bill_amount).toFixed(digits), Number(sale.discount_amount).toFixed(digits),
      (sale.bill_amount - sale.discount_amount).toFixed(digits),
    ]);
  }
  return "\ufeff" + lines.map((line) => line.map(cell).join(",")).join("\r\n");
}
