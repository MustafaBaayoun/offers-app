import assert from "node:assert/strict";
import { test } from "node:test";
import { beirutDay, beirutTime, businessStrings, isRealDate, offerState, pickActivePlan, readOffer, salesCsv } from "./index.ts";

const offer = { title_en: " Coffee ", title_ar: "", percent: "20", points: "0", limit: "", lastDay: "2027-01-31", period: "daily" as const };
const error = (change: Partial<typeof offer>) => {
  const result = readOffer({ ...offer, ...change }, "2027-01-01");
  return "error" in result ? result.error : null;
};

test("a good offer is read, and an empty limit means no limit", () => {
  assert.deepEqual(readOffer(offer, "2027-01-31"), {
    values: {
      title_en: "Coffee", title_ar: "", period: "daily", percent_off: 20, points_price: 0, max_claims: null,
      ends_at: "2027-01-31 23:59:59 Asia/Beirut",
    },
  });
});

test("each mistake in an offer gets its own message", () => {
  assert.equal(error({ title_en: " " }), "oneTitle");
  for (const percent of ["", "0", "101", "12.5", "x"]) assert.equal(error({ percent }), "badPercent");
  for (const limit of ["0", "-1", "1.5"]) assert.equal(error({ limit }), "badLimit");
  assert.equal(error({ points: "" }), "badPoints");
  assert.equal(error({ lastDay: "31-01-2027" }), "badDay");
  assert.equal(error({ lastDay: "2026-12-31" }), "pastDay");
  assert.equal(error({ points: "5", percent: "26" }), "pointsHelp");
  assert.equal(error({ points: "5", percent: "25", limit: "10" }), null);
});

test("only real dates pass", () => {
  assert.equal(isRealDate("1995-04-30"), true);
  assert.equal(isRealDate("1995-02-30"), false);
  assert.equal(isRealDate("30-04-1995"), false);
});

test("days follow the clock in Beirut", () => {
  assert.equal(beirutDay(new Date("2026-12-31T22:30:00Z")), "2027-01-01");
  assert.equal(beirutTime(new Date("2026-12-31T22:05:00Z")), "2027-01-01 00:05");
});

test("the higher plan counts, with the renewals already paid for", () => {
  const months = [
    { plan: "pro" as const, starts_at: "2027-02-10", ends_at: "2027-03-10" },
    { plan: "pro" as const, starts_at: "2027-01-10", ends_at: "2027-02-10" },
    { plan: "starter" as const, starts_at: "2027-01-01", ends_at: "2027-02-01" },
  ];
  assert.deepEqual(pickActivePlan(months, new Date("2027-01-15")), { plan: "pro", paidUntil: new Date("2027-03-10") });
  assert.equal(pickActivePlan(months, new Date("2027-01-05"))?.plan, "starter");
  assert.equal(pickActivePlan([], new Date()), null);
});

test("an offer shows as ended or used up before its saved status", () => {
  const live = { status: "live" as const, ends_at: "2027-01-31T21:59:59Z", max_claims: 5, in_plan: true };
  assert.equal(offerState(live, 4, new Date("2027-01-01")), "live");
  assert.equal(offerState(live, 5, new Date("2027-01-01")), "usedUp");
  assert.equal(offerState({ ...live, status: "paused" }, 5, new Date("2027-01-01")), "paused");
  assert.equal(offerState(live, 5, new Date("2027-02-01")), "ended");
  assert.equal(offerState({ ...live, in_plan: false }, 5, new Date("2027-01-01")), "hidden");
  assert.equal(offerState({ ...live, in_plan: false, status: "draft" }, 0, new Date("2027-01-01")), "draft");
  assert.equal(offerState({ ...live, in_plan: false }, 0, new Date("2027-02-01")), "ended");
});

test("the spreadsheet quotes values and never runs a title as a formula", () => {
  const csv = salesCsv([{
    redeemed_at: "2027-01-01T10:00:00Z", title: '=1+1 "x"', percent_off: 20, currency: "USD", bill_amount: 40, discount_amount: 8,
  }], businessStrings.en);
  assert.equal(csv.split("\r\n")[1], `"2027-01-01 12:00","'=1+1 ""x""","20","USD","40.00","8.00","32.00"`);
});
