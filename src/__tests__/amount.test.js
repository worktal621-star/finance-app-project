import { parseAmount, pressKey } from "../lib/amount";
import { cycleRange, incomeShares, money, newestFirst, suggestedCategories } from "../lib/finance";
import { putExpense, toV3 } from "../lib/store";
import { v2Store } from "../testFixtures";

const type = (keys, start = "") => keys.reduce((t, k, i) => pressKey(t, k, i === 0 && start !== ""), start);

test("amounts, sums and refunds", () => {
  expect(["250", "12.5", ".5", "-40", "250+40-12.5", "0.1+0.2", "80+"].map(parseAmount)).toEqual([250, 12.5, 0.5, -40, 277.5, 0.3, 80]);
  expect(["", "-", ".", "שלום"].map(parseAmount)).toEqual([null, null, null, null]);
  expect(parseAmount("12.345")).toBe(12.345); // an untouched stored amount is never rounded
});

test("keypad", () => {
  expect(type(["2", "5", ".", "5", "0", "9"])).toBe("25.50");
  expect(type([".", "5"])).toBe("0.5");
  expect(type(["5"], "800")).toBe("5"); // opened for editing: a digit replaces
  expect(type(["+", "4", "0"], "800")).toBe("800+40"); // and + continues
  expect(type(["+", "-", "4", "back"], "800")).toBe("800-");
});

test("formatting", () => {
  expect([money(4150), money(1350.5), money(-2400), money(0.1 + 0.2 - 0.3)]).toEqual(["₪4,150", "₪1,350.50", "-₪2,400", "₪0"]);
  expect([cycleRange("2026-12"), cycleRange("2026-03")]).toEqual(["10.12 עד 9.1", "10.3 עד 9.4"]);
});

test("the income bar adds up to 100, also when over-spent", () => {
  const sum = (s) => Math.round(Object.values(s).reduce((a, b) => a + b, 0));
  expect(incomeShares({ income: 10000, fixed: 4500, variable: 1350, goal: 1500 }).free).toBeCloseTo(26.5);
  const over = incomeShares({ income: 10000, fixed: 4500, variable: 7900, goal: 0 });
  expect([sum(over), over.free]).toEqual([100, 0]);
  expect(sum(incomeShares({ income: 0, fixed: 0, variable: 0, goal: 0 }))).toBe(0);
});

test("order and suggestions", () => {
  expect(newestFirst([{ id: 1, date: "2026-12-10" }, { id: 2 }, { id: 3, date: "2026-12-12" }, { id: 4, date: "2026-12-10" }]).map((i) => i.id)).toEqual([3, 4, 1, 2]);
  expect(suggestedCategories(v2Store().months)[0]).toBe("מזון");
});

test("moving an expense to another month and back restores the data exactly", () => {
  const store = toV3(v2Store());
  const item = store.months["2026-12"].variableExpenses[1];
  const moved = putExpense(store, { ...item, actual: 1 }, "2026-10", "2026-12");
  expect(moved.months["2026-12"].variableExpenses.map((i) => i.id)).toEqual([31, 33]);
  expect(moved.months["2026-10"].variableExpenses.map((i) => i.id)).toEqual([21, 32]);
  expect(putExpense(moved, item, "2026-12", "2026-10", 1)).toEqual(store);
});
