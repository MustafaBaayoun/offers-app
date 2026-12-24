import assert from "node:assert/strict";
import { test } from "node:test";
import { isRealDate, latinDigits, lebaneseMobile } from "./input.ts";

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

test("only real dates pass", () => {
  assert.equal(isRealDate("1995-04-30"), true);
  assert.equal(isRealDate("1995-02-30"), false);
  assert.equal(isRealDate("30-04-1995"), false);
});
