import assert from "node:assert/strict";
import { test } from "node:test";
import { latinDigits, lebaneseMobile, readBill } from "./input.ts";

test("Lebanese mobile numbers work however they are typed", () => {
  for (const typed of ["03 123 456", "3123456", "+961 3 123 456", "00961 3 123456", "+961 03 123 456", "٠٣١٢٣٤٥٦"]) {
    assert.equal(lebaneseMobile(typed), "+9613123456", typed);
  }
  assert.equal(lebaneseMobile("70-123-456"), "+96170123456");
  assert.equal(lebaneseMobile("81 123 456"), "+96181123456");
});

test("other numbers are refused", () => {
  for (const typed of ["", "01 123 456", "03 12", "70 123 4567", "+33 6 12 34 56 78", "+1 650 555 1234"]) {
    assert.equal(lebaneseMobile(typed), null, typed);
  }
});

test("Arabic digits become Latin ones", () => {
  assert.equal(latinDigits("٠١٢٣٤٥٦٧٨٩ ۰۱۲۳۴۵۶۷۸۹"), "0123456789 0123456789");
});

test("bill totals work with Arabic digits and separators", () => {
  const usd: [string, number | null][] = [
    ["40", 40], ["12.5", 12.5], ["12,50", 12.5], ["1,234", 1234], ["1,234.50", 1234.5], ["١٢٫٥", 12.5], ["١٬٢٣٤", 1234],
    ["", null], ["0", null], ["-5", null], ["1,2345", null], ["1.234", null], ["12.5.0", null], ["1e3", null],
  ];
  for (const [typed, amount] of usd) assert.equal(readBill(typed, "USD"), amount, typed);
  const lbp: [string, number | null][] = [
    ["1500000", 1500000], ["1,500,000", 1500000], ["1.500.000", 1500000], ["١٬٥٠٠٬٠٠٠", 1500000], ["12.5", null], ["15,00", null],
  ];
  for (const [typed, amount] of lbp) assert.equal(readBill(typed, "LBP"), amount, typed);
});
