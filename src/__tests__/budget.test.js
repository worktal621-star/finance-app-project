import { categoryTotals, limitStatus, monthlyAverage, spentOn } from "../lib/budget";
import { cycleLength, dailyBalance, dayInCycle, forecastBalance, progress, usualByDay } from "../lib/cycle";
import { generateInsights } from "../lib/insights";

const e = (category, actual, date) => ({ category, actual, date });
const months = {
  "2026-09": { variableExpenses: [e("בילויים", 300, "2026-09-12T09:00:00"), e("בילויים", 500, "2026-10-05T09:00:00")] },
  "2026-10": { variableExpenses: [e("דלק", 100, "2026-10-12T09:00:00")] },
  "2026-11": { variableExpenses: [e("בילויים", 400, "2026-11-12T09:00:00")] },
};
const limit = (fields) => ({ id: 1, name: "בילויים", budget: 800, spent: 0, ...fields });

test("a limit counts the expenses in its category", () => {
  const month = { categories: [limit()], variableExpenses: [e(" בילויים ", 250), e("בילויים", 150.5), e("בילויים ילדים", 90), e("מזון", 70)] };
  expect(limitStatus(month)[0]).toMatchObject({ used: 400.5, left: 399.5, manual: false });
});

test("an old hand-typed amount shows only while the month has no such expense", () => {
  const categories = [limit({ spent: 420 })];
  expect(limitStatus({ categories, variableExpenses: [] })[0]).toMatchObject({ used: 420, manual: true });
  expect(limitStatus({ categories, variableExpenses: [e("בילויים", 50)] })[0]).toMatchObject({ used: 50, manual: false });
});

test("averages are per month and skip months without the category", () => {
  expect(monthlyAverage(months, "בילויים", "2026-12")).toBe(600);
  expect(spentOn(months["2026-09"].variableExpenses, "בילויים")).toBe(800);
  expect(categoryTotals([e("מזון", 5), e("דלק", 9), e("מזון ", 6)]).map((c) => c.total)).toEqual([11, 9]);
});

test("days of the billing cycle", () => {
  expect([cycleLength("2026-12"), cycleLength("2027-02"), cycleLength("2026-11")]).toEqual([31, 28, 30]);
  expect(["2026-12-10T00:10:00", "2027-01-09T23:00:00", "2027-01-10T08:00:00", "2026-12-01T08:00:00", undefined].map((d) => dayInCycle(d, "2026-12"))).toEqual([1, 31, 31, 1, 1]);
  expect(progress("2026-12", "2026-12", new Date(2026, 11, 28))).toEqual({ day: 19, days: 31, current: true });
  expect(progress("2026-11", "2026-12").day).toBe(30);
});

test("forecast: same pace to the end, only for a running month past its first days", () => {
  const money = { income: 10000, fixed: 4000, variable: 1000 };
  expect(forecastBalance(money, { day: 10, days: 30, current: true })).toBe(3000);
  expect(forecastBalance(money, { day: 5, days: 30, current: true })).toBeNull();
  expect(forecastBalance(money, { day: 30, days: 30, current: false })).toBeNull();
  expect(forecastBalance({ ...money, income: 0 }, { day: 10, days: 30, current: true })).toBeNull();
});

test("the balance line ends at the real balance, whatever the dates", () => {
  const month = { variableExpenses: [e("א", 100, "2026-12-12T08:00:00"), e("א", 50, "2027-02-01T08:00:00"), e("א", 25)] };
  const line = dailyBalance(month, "2026-12", { income: 1000, fixed: 200 }, 19);
  expect([line.length, line[0], line[19]]).toEqual([20, 800, 625]);
});

test("the usual amount compares the same days", () => {
  expect(usualByDay(months, "2026-12", 10)).toBeCloseTo((300 + 100 + 400) / 3);
  expect(usualByDay(months, "2026-12", 31)).toBeCloseTo((800 + 100 + 400) / 3);
  expect(usualByDay({}, "2026-12", 10)).toBeNull();
});

test("insights", () => {
  const base = { income: 10000, balance: 4000, goal: 500, variable: 1000, expenses: [e("בילויים", 700), e("מזון", 300)], limits: [], usual: null, progress: { day: 15, days: 30, current: true } };
  const ids = (change) => generateInsights({ ...base, ...change }).map((i) => i.id);
  expect(ids({})).toEqual(["top"]);
  expect(ids({ usual: 500 })).toEqual(["more", "top"]);
  expect(ids({ usual: 2000 })).toEqual(["less", "top"]);
  expect(ids({ limits: [{ id: 1, name: "בילויים", budget: 800, used: 700, left: 100 }] })).toEqual(["pace-1", "top"]);
  expect(ids({ balance: -100 })).toEqual(["over", "top"]);
  expect(ids({ goal: 0 })).toEqual(["top", "save"]);
});
