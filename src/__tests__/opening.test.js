import { closedMonth, needsOpening, openMonth } from "../lib/opening";
import { ensureMonth, toV3 } from "../lib/store";
import { v2Store } from "../testFixtures";

const base = () => toV3(v2Store());
const january = () => ensureMonth(base(), "2027-01");
const same = { salary: 10000, goal: 0, amounts: { 1: 4000, 2: 500 } };

test("only a month made from now on asks to be opened, and only after another month", () => {
  expect(needsOpening(base(), "2026-12")).toBe(false);
  expect(needsOpening(january(), "2027-01")).toBe(true);
  expect(needsOpening(openMonth(january(), "2027-01", same, "2027-01"), "2027-01")).toBe(false);
  expect(needsOpening(ensureMonth({ salary: "", fixedExpenses: [], months: {} }, "2027-01"), "2027-01")).toBe(false);
});

test("the closed month", () => {
  const { balance, goal, top, over } = closedMonth(base().months["2026-12"]);
  expect([balance, goal, top.name, over.length]).toEqual([4150, 1500, "מזון", 0]);
});

test("confirming unchanged figures keeps the stored data exact", () => {
  const s = january();
  s.months["2027-01"].salary = "10000";
  const next = openMonth(s, "2027-01", same, "2027-01");
  expect(next).toEqual({ ...s, months: { ...s.months, "2027-01": { ...s.months["2027-01"], opened: true } } });
});

test("changes apply from this month on, the goal to this month only", () => {
  const s = ensureMonth(january(), "2027-02");
  const next = openMonth(s, "2027-01", { salary: 11000, goal: 900, amounts: { 1: 4200, 2: 500 } }, "2027-01");
  expect(["2026-12", "2027-01", "2027-02"].map((m) => [next.months[m].salary, next.months[m].fixedExpenses[0].amount, next.months[m].savingGoal]))
    .toEqual([[10000, 4000, 1500], [11000, 4200, 900], [11000, 4200, ""]]);
  expect([next.salary, next.fixedExpenses[0].amount, next.months["2027-02"].opened]).toEqual([11000, 4200, false]);
});
