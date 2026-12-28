import { calcAutoEstimate, currentBillingMonth, formatMonthLabel, num, resolveSystemCategory } from "../lib/finance";
import { v2Store } from "../testFixtures";

test("the billing month runs from the 10th to the 9th", () => {
  expect(currentBillingMonth(new Date(2026, 11, 9, 23, 59))).toBe("2026-11");
  expect(currentBillingMonth(new Date(2026, 11, 10))).toBe("2026-12");
  expect(currentBillingMonth(new Date(2027, 0, 9))).toBe("2026-12");
  expect(currentBillingMonth(new Date(2027, 0, 10))).toBe("2027-01");
});

test("labels, numbers and categories", () => {
  expect(formatMonthLabel("2026-12")).toBe("דצמבר 2026");
  expect([num("12.5"), num(""), num(undefined), num(-3)]).toEqual([12.5, 0, 0, -3]);
  expect(resolveSystemCategory("מזון לבית")).toBe("מזון");
  expect(resolveSystemCategory("סופר")).toBe("אחר");
});

// Pins today's behaviour: the average is per purchase, not per month (1050).
// Changing it is a separate decision, planned for stage 4.
test("the automatic estimate is unchanged", () => {
  expect(calcAutoEstimate({ category: "מזון" }, v2Store().months, "2026-12")).toBe(1050);
  expect(calcAutoEstimate({ category: "מזון", estimatedManual: true, estimated: 70 }, v2Store().months, "2026-12")).toBe(70);
  expect(calcAutoEstimate({ category: "בריאות" }, v2Store().months, "2026-12")).toBe(0);
});
