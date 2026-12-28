// Spending limits. A limit is named after an expense category, and what was used comes
// from the month's expenses in that category.
import { num } from "./finance";

export const sameCategory = (a, b) => normalize(a) === normalize(b);
const normalize = (name) => String(name ?? "").trim().replace(/\s+/g, " ").toLowerCase();

export const spentOn = (expenses, name) =>
  (expenses || []).filter((e) => sameCategory(e.category, name)).reduce((s, e) => s + num(e.actual), 0);

// Limits made before spending was automatic hold a hand-typed `spent`. It is never changed.
// It still counts (`manual`) in a month without any expense under that name, because then
// it is the only figure there is.
export function limitStatus(month) {
  return (month.categories || []).map((c) => {
    const manual = num(c.spent) !== 0 && !(month.variableExpenses || []).some((e) => sameCategory(e.category, c.name));
    const spent = manual ? num(c.spent) : spentOn(month.variableExpenses, c.name);
    const budget = num(c.budget);
    return { ...c, budget, used: spent, manual, left: budget - spent, pct: budget > 0 ? (spent / budget) * 100 : spent > 0 ? Infinity : 0 };
  });
}

// Average per month in this category, over the last three months that had any.
export function monthlyAverage(months, name, before) {
  const totals = Object.keys(months).filter((ym) => ym < before).sort().reverse()
    .map((ym) => spentOn(months[ym].variableExpenses, name)).filter((v) => v > 0).slice(0, 3);
  return totals.length ? Math.round(totals.reduce((s, v) => s + v, 0) / totals.length) : 0;
}

// Category totals of a month, largest first.
export function categoryTotals(expenses) {
  const groups = new Map();
  (expenses || []).forEach((e) => {
    const key = normalize(e.category);
    const group = groups.get(key) || { name: e.category || "ללא קטגוריה", total: 0, count: 0 };
    group.total += num(e.actual);
    group.count += 1;
    groups.set(key, group);
  });
  return [...groups.values()].sort((a, b) => b.total - a.total);
}
